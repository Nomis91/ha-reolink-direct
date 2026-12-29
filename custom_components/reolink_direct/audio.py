"""Optional per-channel audio monitoring."""
from time import monotonic
import asyncio
from contextlib import aclosing, suppress

import logging
from urllib.parse import urlsplit

from homeassistant.components import camera, ffmpeg, stt
from homeassistant.components.binary_sensor import BinarySensorEntity
from homeassistant.components.sensor import SensorEntity
from homeassistant.core import callback
from homeassistant.helpers.event import async_call_later
from homeassistant.helpers import entity_registry as er

from . import CameraEntity
from .detection import Detector, LevelHistory, SOUND_CLASSES, Siren, matches

_LOGGER = logging.getLogger(__name__)


class Monitor:
    def __init__(self, entry, channel):
        self.entry = entry
        self.channel = channel
        options = entry.options
        self.words = options.get("words", []) if options.get("speech", True) else []
        self.alerts = [key for key, default in (("noise", True), ("call", True), ("siren", False))
                       if options.get(key, default)]
        self.kinds = [kind for kind in SOUND_CLASSES if options.get(kind, False)]
        self.alerts.extend(self.kinds)
        self.model_status = "waiting" if self.kinds else "off"
        self.sound_job = None
        self.sound_retry = 0
        self.listeners = {}
        self.history = LevelHistory()
        self.level = None
        self.task = None
        self.speech = None
        self.speech_ok = False

    @property
    def battery_feed(self):
        if self.entry.options.get("audio_source"):
            return None
        return getattr(self.entry.runtime_data, "battery_live", {}).get(self.channel)

    @property
    def allowed(self):
        live = self.battery_feed
        return live is None or (live.active and self.channel in self.entry.runtime_data.direct_audio)

    def sync_power(self):
        """Start monitoring only after the battery watchdog accepts a fresh frame."""
        if not self.allowed:
            if self.task and not self.task.done():
                self.task.cancel()
            if self.speech:
                self.speech.cancel()
            if self.sound_job and not self.sound_job.done():
                self.sound_job.cancel()
            self.speech_ok = False
            if self.level is not None:
                self.update(None)
            return
        if self.listeners and self.task is None:
            self.task = self.entry.runtime_data.hass.async_create_background_task(
                self.run(), "Reolink Direct audio"
            )
            self.task.add_done_callback(self._finished)

    def _finished(self, task):
        if self.task is task:
            self.task = None
            if task.cancelled() and self.listeners and self.allowed:
                self.sync_power()

    def update(self, level):
        self.level = level
        if level is None:
            if self.sound_job and not self.sound_job.done():
                self.sound_job.cancel()
            self.history.last_at = None
        for entity in self.listeners.values():
            entity.async_write_ha_state()

    def trigger(self, key):
        if entity := self.listeners.get(key):
            entity.pulse()

    async def transcribe(self, clip):
        hass = self.entry.runtime_data.hass
        engine = self.entry.options["engine"]
        record = er.async_get(hass).async_get(engine)
        if not record or record.platform != "wyoming":
            raise ConnectionError
        provider = stt.async_get_speech_to_text_entity(hass, engine)
        if not provider:
            raise ConnectionError

        language = self.entry.options["language"]
        if language not in provider.supported_languages:
            language = next((code for code in provider.supported_languages
                             if code.split("-")[0] == language), language)

        async def chunks():
            for offset in range(0, len(clip), 3200):
                yield clip[offset:offset + 3200]

        metadata = stt.SpeechMetadata(
            language=language, format=stt.AudioFormats("wav"),
            codec=stt.AudioCodecs("pcm"), bit_rate=stt.AudioBitRates(16),
            sample_rate=stt.AudioSampleRates(16000), channel=stt.AudioChannels(1),
        )
        async with asyncio.timeout(25):
            result = await provider.internal_async_process_audio_stream(metadata, chunks())
        if result.result != stt.SpeechResultState.SUCCESS:
            raise ConnectionError
        if not self.speech_ok:
            self.speech_ok = True
            self.update(self.level)
        for word in matches(result.text or "", self.words):
            self.trigger("word_" + word)

    async def recognize(self, clip):
        try:
            await self.transcribe(clip)
        except Exception:
            self.speech_ok = False
            self.update(self.level)
            _LOGGER.warning("Lokale Spracherkennung fehlgeschlagen (Kanal %s)", self.channel)

    async def frames(self):
        coordinator = self.entry.runtime_data
        host = coordinator.host
        options = self.entry.options
        if not options.get("audio_source") and self.channel in getattr(coordinator, "direct_audio", {}):
            async with aclosing(coordinator.direct_audio[self.channel].frames()) as direct:
                async for frame in direct:
                    yield frame
            return
        if source := options.get("audio_source"):
            url = await camera.async_get_stream_source(coordinator.hass, source)
        elif host.rtsp_enabled:
            url = await host.get_rtsp_stream_source(self.channel, stream="sub")
        else:
            raise ConnectionError
        if not url or urlsplit(url).scheme.lower() != "rtsp":
            raise ConnectionError
        binary = ffmpeg.get_ffmpeg_manager(coordinator.hass).binary
        proc = await asyncio.create_subprocess_exec(
            binary, "-nostdin", "-loglevel", "error", "-rtsp_transport", "tcp",
            "-i", url, "-map", "0:a:0", "-vn", "-ac", "1", "-ar", "16000",
            "-f", "s16le", "pipe:1", stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL,
        )
        try:
            while True:
                async with asyncio.timeout(15):
                    frame = await proc.stdout.readexactly(3200)
                yield frame
        finally:
            if proc.returncode is None:
                with suppress(ProcessLookupError):
                    proc.kill()
            await proc.communicate()

    async def read_stream(self):
        coordinator = self.entry.runtime_data
        options = self.entry.options
        siren = None
        if "siren" in self.alerts:
            siren = Siren(options.get("siren_level", -40), options.get("siren_cycles", 2))
        detector = Detector(
            options["threshold"], options["duration"],
            rise=options.get("noise_rise", 10), noise_duration=options.get("noise_duration", 2),
            speech=bool(self.words), siren=siren,
            voice_filter="call" in self.alerts and options.get("voice_filter", False),
        )
        count = 0
        classifier = None
        if self.kinds:
            from .sounds import SoundClassifier
            classifier = SoundClassifier(self)
        async with aclosing(self.frames()) as frames:
            async for frame in frames:
                if classifier:
                    classifier.feed(frame)
                level, noise, call, clip = detector.feed(frame)
                self.history.add(monotonic(), level)
                if count % 10 == 0:
                    self.update(level)
                count += 1
                if noise and "noise" in self.alerts:
                    self.trigger("noise")
                if call and "call" in self.alerts:
                    self.trigger("call")
                if detector.siren_detected:
                    self.trigger("siren")
                if clip and self.words and (self.speech is None or self.speech.done()):
                    self.speech = coordinator.hass.async_create_task(self.recognize(clip))
    async def run(self):
        while True:
            try:
                if not self.allowed:
                    return
                await self.read_stream()
            except Exception:
                self.speech_ok = False
                self.update(None)
                _LOGGER.debug("Kein Kamera-Audio auf Kanal %s", self.channel)
                await asyncio.sleep(5 if self.battery_feed else 60)

    async def stop(self):
        for task in (self.task, self.speech, self.sound_job):
            if task:
                task.cancel()
                with suppress(asyncio.CancelledError):
                    await task


class AudioEntity(CameraEntity):
    @property
    def available(self):
        if self.key.startswith("word_") and not self.monitor.speech_ok:
            return False
        return self.monitor.level is not None

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.monitor.listeners[self.key] = self
        self.monitor.sync_power()

    async def async_will_remove_from_hass(self):
        self.monitor.listeners.pop(self.key, None)
        if not self.monitor.listeners:
            await self.monitor.stop()
            self.monitor.task = None
        await super().async_will_remove_from_hass()


class Level(AudioEntity, SensorEntity):
    _attr_native_unit_of_measurement = "dBFS"
    _attr_entity_registry_enabled_default = False

    def __init__(self, monitor, channel, key, name):
        super().__init__(monitor.entry.runtime_data, channel, key, name)
        self.monitor = monitor
        self.key = key

    @property
    def native_value(self):
        return self.monitor.level


class Alert(AudioEntity, BinarySensorEntity):
    @property
    def available(self):
        if self.key in SOUND_CLASSES and self.monitor.model_status != "ready":
            return False
        return super().available

    _attr_is_on = False
    cancel_timer = None

    def __init__(self, monitor, key, name):
        super().__init__(monitor.entry.runtime_data, monitor.channel, key, name)
        self.monitor = monitor
        self.key = key

    def pulse(self):
        if self.cancel_timer:
            self.cancel_timer()
        self.cancel_timer = async_call_later(self.hass, 5, self.reset)
        if not self._attr_is_on:
            self._attr_is_on = True
            self.async_write_ha_state()

    @callback
    def reset(self, now):
        self.cancel_timer = None
        self._attr_is_on = False
        self.async_write_ha_state()

    async def async_will_remove_from_hass(self):
        if self.cancel_timer:
            self.cancel_timer()
        await super().async_will_remove_from_hass()
