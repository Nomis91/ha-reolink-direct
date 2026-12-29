"""Battery telemetry and a guarded, per-channel live feed."""
import asyncio
from contextlib import aclosing, suppress
import logging
from time import monotonic

from reolink_aio.exceptions import CredentialsInvalidError, ReolinkError

_LOGGER = logging.getLogger(__name__)

MODES = ("disabled", "external_only", "solar_only", "until_limit")
SOURCES = ("battery", "adapter", "solar", "external", "unknown")
STATES = ("disabled", "checking", "waiting_power", "waiting_sun", "low_battery",
          "starting", "running", "missing_data", "video_error", "audio_busy", "unsupported")
POLL = 30


def reading(host, channel):
    """Distinguish a reported connector from current flow and a full battery."""
    data = (getattr(host, "_battery", None) or {}).get(channel) or {}
    percent = data.get("batteryPercent")
    if percent is None and callable(getattr(host, "battery_percentage", None)):
        percent = host.battery_percentage(channel)
    if type(percent) is not int or not 0 <= percent <= 100:
        percent = None
    status = data.get("chargeStatus")
    if status is None and data and callable(getattr(host, "battery_status", None)):
        status = host.battery_status(channel)
    charge = {0: "discharging", 1: "charging", 2: "full"}.get(status, "unknown")
    adapter = str(data.get("adapterStatus", "")).strip().lower()
    supply = str(data.get("powerSupplyStatus", "")).strip().lower()
    plug = {"adapter": "adapter", "solarpanel": "solar", "solar": "solar"}.get(adapter)
    if plug:
        source = plug
    elif adapter == "none" and charge == "discharging":
        source = "battery"
    elif charge == "charging" or supply == "normal":
        source = "external"
    else:
        source = "unknown"
    return source, charge, percent


def permission(mode, limit, power, continuing=False, depleted=False):
    """Only explicit reserve mode may keep running after external power disappears."""
    source, charge, percent = power
    if mode == "disabled":
        return "disabled"
    if mode not in MODES or percent is None or charge == "unknown":
        return "missing_data"
    if percent <= limit or (depleted and percent < limit + 5):
        return "low_battery"
    if mode == "until_limit" and continuing:
        return "running"
    if mode == "solar_only":
        if source != "solar":
            return "waiting_sun"
        return "running" if charge == "charging" else "waiting_sun"
    if source == "adapter" or source == "external" or (
        source == "solar" and charge == "charging"
    ):
        return "running"
    return "waiting_power"


class BatteryLive:
    """One local video connection. Only the most recent JPEG is held in RAM."""

    def __init__(self, coordinator, channel):
        self.coordinator = coordinator
        self.channel = channel
        self.host = coordinator.host
        self.task = None
        self.video = None
        self.test_result = "untested"
        self.lock = asyncio.Lock()
        self.frame = None
        self.last_frame = 0
        self.status = "disabled"
        self.depleted = False
        self.failures = 0
        self.read_failed = False
        self.closed = False
        self.last_verified = None
        self.mode = "disabled"
        self.limit = 30
        options = coordinator.config_entry.options.get("battery_live", {}).get(str(channel), {})
        if options.get("mode") in MODES:
            self.mode = options["mode"]
        limit = options.get("limit")
        if type(limit) is int and 5 <= limit <= 95:
            self.limit = limit

    @property
    def supported(self):
        bc = self.host.baichuan
        return callable(getattr(bc, "send_payload_stream", None)) and callable(
            getattr(bc, "get_battery_info", None)
        )

    @property
    def power(self):
        if self.read_failed or (
            self.mode != "disabled" and self.last_verified is not None
            and monotonic() - self.last_verified > POLL + 16
        ):
            return ("unknown", "unknown", None)
        return reading(self.host, self.channel)

    @property
    def active(self):
        return (self.status == "running" and self.frame is not None
                and monotonic() - self.last_frame < 15 and not self.closed
                and permission(self.mode, self.limit, self.power, True) == "running")

    def publish(self, status):
        self.status = status
        monitor = getattr(self.coordinator, "monitors", {}).get(self.channel)
        if monitor and monitor.battery_feed is self:
            monitor.sync_power()
        if not self.closed:
            self.coordinator.async_update_listeners()

    async def configure(self, *, mode=None, limit=None):
        async with self.lock:
            if self.closed or (mode is not None and mode not in MODES):
                raise ValueError("invalid_mode")
            if limit is not None and (type(limit) is not int or not 5 <= limit <= 95):
                raise ValueError("invalid_limit")
            entry = self.coordinator.config_entry
            mode = self.mode if mode is None else mode
            limit = self.limit if limit is None else limit
            if mode != "disabled" and not self.supported:
                raise ValueError("unsupported")
            prefs = {**entry.options.get("battery_live", {}),
                     str(self.channel): {"mode": mode, "limit": limit}}
            self.coordinator.hass.config_entries.async_update_entry(
                entry, options={**entry.options, "battery_live": prefs}
            )
            self.mode, self.limit = mode, limit
            self.failures = 0
            await self.stop()
            self.start()

    def start(self):
        if self.closed or self.mode == "disabled":
            self.publish("disabled")
            return
        if not self.supported:
            self.publish("unsupported")
            return
        self.publish("checking")
        self.task = self.coordinator.config_entry.async_create_background_task(
            self.coordinator.hass, self._watch(), f"Reolink battery {self.channel}"
        )

    async def refresh(self):
        """Read a new BatteryInfo response, including when the charge stays constant."""
        scanner = self.coordinator.scanners[self.channel]
        lock = scanner.snapshot_lock
        if scanner.alarm_index is not None and hasattr(scanner.alarm_index, 'locks'):
            lock = scanner.alarm_index.locks.setdefault(self.channel, lock)
        try:
            async with asyncio.timeout(16):
                async with lock:
                    for attempt in range(2):
                        if self.closed:
                            return ("unknown", "unknown", None)
                        try:
                            async with asyncio.timeout(7):
                                await self.host.baichuan.get_battery_info(self.channel)
                            break
                        except CredentialsInvalidError:
                            raise
                        except (ReolinkError, OSError):
                            if attempt or self.closed:
                                raise
                            await asyncio.sleep(1)
        except Exception as exc:
            self.read_failed = True
            if self.video and not self.video.done():
                await self._stop_video()
                self.publish("missing_data")
            _LOGGER.debug("Battery read failed on channel %s (%s)", self.channel, type(exc).__name__)
        else:
            self.read_failed = False
            self.last_verified = monotonic()
        if self.video and not self.video.done():
            decision = permission(self.mode, self.limit, self.power, self.status == "running", self.depleted)
            if decision != "running":
                if decision == "low_battery":
                    self.depleted = True
                await self._stop_video()
                self.publish(decision)
        self.coordinator.async_update_listeners()
        return self.power

    async def test_video(self):
        """Decode one live keyframe, close the preview, and leave the mode unchanged."""
        async with self.lock:
            if self.mode != "disabled" or self.closed or not self.supported:
                raise ValueError("unavailable")
            mic = self.coordinator.direct_audio.get(self.channel)
            if mic and mic.task and not mic.task.done():
                self.test_result = "audio_busy"
                return
            state = await self.refresh()
            allowed = permission("external_only", self.limit, state, False, self.depleted)
            if allowed != "running":
                self.test_result = allowed
                return
            self.test_result = "video_error"
            try:
                async with asyncio.timeout(13):
                    async with aclosing(video_frames(self.host, self.channel, self.coordinator.hass)) as frames:
                        jpeg = await anext(frames)
                        if jpeg and jpeg.startswith(b"\xff\xd8") and jpeg.endswith(b"\xff\xd9"):
                            self.test_result = "ok"
            except Exception as exc:
                _LOGGER.debug("Video test failed on channel %s (%s)", self.channel, type(exc).__name__)
            self.coordinator.async_update_listeners()

    async def _watch(self):
        try:
            while not self.closed and self.mode != "disabled":
                state = await self.refresh()
                continuing = self.status == "running" and self.frame is not None
                allowed = permission(self.mode, self.limit, state, continuing, self.depleted)
                if allowed == "low_battery":
                    self.depleted = True
                mic = self.coordinator.direct_audio.get(self.channel)
                if allowed == "running" and not continuing and mic and mic.task and not mic.task.done():
                    allowed = "audio_busy"
                if allowed != "running":
                    await self._stop_video()
                    self.publish(allowed)
                elif self.failures >= 3 and self.video and self.video.done():
                    await self._stop_video()
                    self.publish("video_error")
                elif not self.video or self.video.done():
                    self.depleted = False
                    self.publish("starting")
                    if mic:
                        from .microphone import VideoAudio
                        mic.video_audio = VideoAudio()
                    self.video = asyncio.create_task(self._play())
                await asyncio.sleep(POLL if self.video or self.failures < 3 else 120)
        finally:
            await self._stop_video()

    def _detach_audio(self):
        mic = self.coordinator.direct_audio.get(self.channel)
        if mic and mic.video_audio:
            mic.video_audio.close()
            mic.video_audio = None

    async def _play(self):
        mic = self.coordinator.direct_audio.get(self.channel)
        try:
            async with aclosing(video_frames(
                self.host, self.channel, self.coordinator.hass, mic.video_audio if mic else None
            )) as frames:
                while True:
                    async with asyncio.timeout(15):
                        frame = await anext(frames)
                    if permission(self.mode, self.limit, self.power, True) != "running":
                        return
                    self.last_frame = monotonic()
                    self.frame = frame
                    if self.status != "running":
                        self.failures = 0
                        self.publish("running")
        except Exception as exc:
            self.failures += 1
            _LOGGER.debug("Battery video ended on channel %s (%s)", self.channel, type(exc).__name__)
            self.publish("video_error")
        finally:
            self._detach_audio()
            self.frame = None

    async def _stop_video(self):
        if self.video:
            self.video.cancel()
            with suppress(asyncio.CancelledError):
                await self.video
            self.video = None
        self._detach_audio()
        self.frame = None

    async def stop(self):
        if self.task:
            self.task.cancel()
            with suppress(asyncio.CancelledError):
                await self.task
            self.task = None
        await self._stop_video()

    async def close(self):
        self.closed = True
        async with self.lock:
            await self.stop()


def _jpeg(decoder, packets):
    """Run video decoding and thumbnail conversion away from the HA event loop."""
    from io import BytesIO
    from av import Packet

    latest = None
    for packet in packets:
        for frame in decoder.decode(Packet(packet)):
            latest = frame
    if latest is None:
        return None
    out = BytesIO()
    latest.to_image().save(out, "JPEG", quality=83)
    return out.getvalue()


def _decoder(codec):
    import av
    decoder = av.CodecContext.create({"H264": "h264", "H265": "hevc", "HEVC": "hevc"}[codec.upper()], "r")
    decoder.thread_count = 1
    decoder.skip_frame = "NONKEY"
    return decoder


async def video_frames(host, channel, hass, audio=None):
    """Pass AAC to active listeners before releasing decoded packets."""
    from reolink_aio.baichuan.media_decoder import MediaStream
    from .microphone import request

    bc = host.baichuan
    media = MediaStream()
    chunks = bc.send_payload_stream(cmd_id=3, channel=channel, body=request(channel, True))
    decoder = None
    started = False
    try:
        async with aclosing(chunks):
            async for chunk in chunks:
                started = True
                media.decode_chunk(chunk, final=False)
                keys = [media.video_frames[i] for i in media.i_frame_indices]
                del media.video_frames[:-1]
                del media.frame_us[:-1]
                media.i_frame_indices.clear()
                if audio:
                    audio.feed(media)
                media.audio_frames.clear()
                media.audio_us.clear()
                if len(getattr(media, "_keyframe_times", ())) > 32:
                    media._keyframe_times.clear()
                if keys:
                    if decoder is None:
                        decoder = await hass.async_add_executor_job(_decoder, media.video_codec)
                    jpeg = await hass.async_add_executor_job(_jpeg, decoder, keys)
                    if jpeg:
                        yield jpeg
    finally:
        if started:
            with suppress(Exception):
                async with asyncio.timeout(4):
                    await bc.send(cmd_id=4, channel=channel, body=request(channel, False))
