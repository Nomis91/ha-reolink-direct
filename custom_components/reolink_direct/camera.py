"""Baichuan still images."""
import asyncio
from time import monotonic

from homeassistant.components.camera import Camera, CameraEntityFeature
from homeassistant.core import callback
from . import CameraEntity


async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = entry.runtime_data
    async_add_entities(
        BatteryFeed(coordinator, ch, "battery_feed", None)
        for ch, live in coordinator.battery_live.items() if live.supported
    )
    async_add_entities(
        DirectCamera(coordinator, channel, stream)
        for channel in coordinator.host.channels
        for stream in ("sub", "main")
    )


class DirectCamera(CameraEntity, Camera):
    def __init__(self, coordinator, channel, stream):
        Camera.__init__(self)
        CameraEntity.__init__(self, coordinator, channel, stream, None)
        self.quality = stream
        if stream == "main":
            coordinator.main_cameras[channel] = self
        self.probe_lock = asyncio.Lock()
        self.reconnecting = None
        self.last_reconnect = float("-inf")
        self.reconnects = 0
        if self.host.rtsp_enabled:
            self._attr_supported_features = CameraEntityFeature.STREAM
            self.stream_options["rtsp_transport"] = "tcp"

    async def async_create_stream(self):
        """Keep HA's shared worker and signal failures to the camera entity."""
        stream = await super().async_create_stream()
        if stream is not None:
            stream.set_update_callback(self._stream_changed)
        return stream

    @callback
    def _stream_changed(self):
        """One early reconnect per minute, then leave backoff to HA."""
        self.async_write_ha_state()
        stream = self.stream
        if not stream or stream.available:
            if self.reconnecting is not None:
                self.reconnecting.cancel()
                self.reconnecting = None
            return
        if self.reconnecting is None and monotonic() - self.last_reconnect >= 60:
            self.reconnecting = self.hass.loop.call_later(2, self._retry_stream, stream)

    @callback
    def _retry_stream(self, stream):
        self.reconnecting = None
        if self.stream is not stream or stream.available:
            return
        self.last_reconnect = monotonic()
        self.reconnects += 1
        stream.update_source(stream.source)

    async def async_will_remove_from_hass(self):
        if self.reconnecting is not None:
            self.reconnecting.cancel()
            self.reconnecting = None
        if self.stream is not None:
            self.stream.set_update_callback(self.async_write_ha_state)
        await super().async_will_remove_from_hass()

    async def probe_stream(self):
        """Check two fresh keyframes through the same stream used by the dashboard."""
        if self.probe_lock.locked():
            return {"status": "busy"}
        async with self.probe_lock:
            started = monotonic()
            delays = []
            try:
                async with asyncio.timeout(25):
                    stream = await self.async_create_stream()
                    if stream is None:
                        return {"status": "unavailable"}
                    for _ in range(2):
                        begin = monotonic()
                        frame = await stream.async_get_image(
                            width=320, wait_for_next_keyframe=True
                        )
                        if not frame:
                            return {"status": "empty", "frames": len(delays)}
                        delays.append(round(1000 * (monotonic() - begin)))
            except Exception as exc:
                return {"status": type(exc).__name__, "frames": len(delays)}
            return {"status": "ok", "frames": len(delays), "ms": delays, "reconnects": self.reconnects,
                    "elapsed": round(1000 * (monotonic() - started))}

    async def stream_source(self):
        if self.host.rtsp_enabled:
            return await self.host.get_rtsp_stream_source(self.channel, stream=self.quality)

    async def async_camera_image(self, width=None, height=None):
        from .protection import protected_image
        jpeg = await self.coordinator.scanners[self.channel].snapshot(self.quality)
        return await protected_image(self.hass, self.coordinator.config_entry, self.channel, jpeg)


class BatteryFeed(CameraEntity, Camera):
    """Home Assistant MJPEG live view from a shared local Baichuan feed."""

    _attr_frame_interval = 0.5

    def __init__(self, coordinator, channel, key, name):
        Camera.__init__(self)
        CameraEntity.__init__(self, coordinator, channel, key, name)
        self.live = coordinator.battery_live[channel]

    @property
    def available(self):
        return super().available and self.live.active

    @property
    def is_streaming(self):
        return self.live.active

    async def async_camera_image(self, width=None, height=None):
        from .protection import protected_image
        frame = self.live.frame if self.live.active else None
        return await protected_image(self.hass, self.coordinator.config_entry, self.channel, frame)
