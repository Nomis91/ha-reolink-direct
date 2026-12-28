"""Run with python -m unittest discover -s tests."""
from pathlib import Path
import asyncio
import importlib.util
import sys
from types import ModuleType, SimpleNamespace
import unittest
from unittest.mock import AsyncMock, Mock, patch

import numpy as np

sys.path.append(str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"))

from detection import Detector, Siren, matches


def frame(amplitude):
    return (amplitude.to_bytes(2, "little", signed=True)
            + (-amplitude).to_bytes(2, "little", signed=True)) * 800


class AudioTest(unittest.TestCase):
    def setUp(self):
        self.detector = Detector(-18, 4)
        for _ in range(10):
            self.assertEqual(self.detector.feed(frame(0)), (-96, False, False, None))

    def test_short_peak(self):
        self.assertEqual(self.detector.feed(frame(26000))[1:], (False, False, None))

    def test_call_requires_continuous_sound(self):
        for _ in range(3):
            self.assertFalse(self.detector.feed(frame(9000))[2])
        self.detector.feed(frame(0))
        for _ in range(3):
            self.assertFalse(self.detector.feed(frame(9000))[2])
        self.assertTrue(self.detector.feed(frame(9000))[2])
        self.assertFalse(self.detector.feed(frame(0))[2])

    def test_noise_and_silence(self):
        for _ in range(5):
            level, noise, call, clip = self.detector.feed(frame(1500))
        self.assertTrue(noise)
        self.assertFalse(call)
        for _ in range(7):
            clip = self.detector.feed(frame(0))[-1]
        self.assertTrue(clip.endswith(frame(0) * 7))
        self.assertIn(frame(1500) * 5, clip)

    def test_memory_bound(self):
        for _ in range(150):
            clip = self.detector.feed(frame(23000))[-1]
            self.assertLessEqual(len(self.detector.clip), 70)
            self.assertLessEqual(len(clip or b""), 224000)

    def test_words(self):
        self.assertEqual(list(matches("HILFE! Komm, bitte!", ["hilfe", "komm bitte"])), ["hilfe", "komm bitte"])
        self.assertEqual(list(matches("Nachhilfe und Hausaufgaben", ["hilfe", "haus"])), [])
        self.assertEqual(list(matches("Straße", ["strasse"])), ["strasse"])



def tone(hz, amplitude=12000):
    time = np.arange(1600) / 16000
    return (amplitude * np.sin(2 * np.pi * hz * time)).astype("<i2").tobytes()


class SoundPatterns(unittest.TestCase):
    def setUp(self):
        self.detector = Detector(-18, 4, speech=False, siren=Siren(-40, 2))

    def play(self, frequencies, amplitude=12000):
        for hz in frequencies:
            self.detector.feed(tone(hz, amplitude))
        return self.detector.siren_detected

    def test_two_tone_and_sweep(self):
        self.assertFalse(self.play([600] * 5 + [960] * 5 + [600] * 5 + [960] * 5))
        self.assertTrue(self.play([600]))
        self.assertFalse(self.play([0] * 4 + [600]))
        self.assertTrue(self.play((list(range(500, 1000, 40)) + list(range(980, 500, -40))) * 2))

    def test_negative_signals(self):
        self.assertFalse(self.play([900] * 90))
        self.assertFalse(self.play([700, 740] * 30))
        self.assertFalse(self.play([600, 920] * 20, amplitude=80))
        rng = np.random.default_rng(42)
        for _ in range(90):
            self.detector.feed(rng.integers(-16000, 16000, 1600, dtype="<i2").tobytes())
            self.assertFalse(self.detector.siren_detected)
        self.assertFalse(self.detector.history)
        self.assertFalse(self.detector.clip)

    def test_configured_noise_rise_and_duration(self):
        detector = Detector(-18, 4, rise=15, noise_duration=3, speech=False)
        for _ in range(20):
            detector.feed(tone(720, 600))
        self.assertFalse(detector.feed(tone(720, 2100))[1])
        for _ in range(2):
            self.assertFalse(detector.feed(tone(720, 4200))[1])
        self.assertTrue(detector.feed(tone(720, 4200))[1])
        self.assertFalse(detector.feed(tone(720, 600))[1])

    def test_call_voice_filter(self):
        detector = Detector(-22, 4, voice_filter=True, speech=False)
        for _ in range(6):
            self.assertFalse(detector.feed(tone(950))[2])
        detector.feed(frame(0))
        voice = (np.frombuffer(tone(240, 10500), dtype="<i2")
                 + np.frombuffer(tone(480, 6200), dtype="<i2")
                 + np.frombuffer(tone(720, 4700), dtype="<i2")).tobytes()
        for _ in range(3):
            self.assertFalse(detector.feed(voice)[2])
        self.assertTrue(detector.feed(voice)[2])

    def test_speech_independent_of_noise_settings(self):
        detector = Detector(-5, 15, rise=35, noise_duration=30)
        for _ in range(10):
            detector.feed(frame(0))
        for _ in range(3):
            _, noise, call, _ = detector.feed(tone(580))
            self.assertFalse(noise or call)
        for _ in range(7):
            clip = detector.feed(frame(0))[-1]
        self.assertIn(tone(580), clip)


class AudioPipeline(unittest.IsolatedAsyncioTestCase):
    """Send generated PCM through the stream reader without a physical microphone."""

    def setUp(self):
        names = ("audio_test", "homeassistant", "homeassistant.components",
                 "homeassistant.components.binary_sensor", "homeassistant.components.sensor",
                 "homeassistant.helpers", "homeassistant.helpers.event")
        modules = {name: ModuleType(name) for name in names}
        modules["homeassistant.core"] = SimpleNamespace(callback=lambda func: func)
        modules["audio_test"].CameraEntity = type("CameraEntity", (), {})
        modules["audio_test.detection"] = sys.modules["detection"]
        modules["homeassistant.components.binary_sensor"].BinarySensorEntity = object
        modules["homeassistant.components.sensor"].SensorEntity = object
        modules["homeassistant.helpers.event"].async_call_later = Mock()
        components = modules["homeassistant.components"]
        components.camera = SimpleNamespace(async_get_stream_source=AsyncMock(return_value="rtsp://local/source"))
        components.ffmpeg = Mock()
        components.ffmpeg.get_ffmpeg_manager.return_value.binary = "ffmpeg"
        components.stt = Mock()
        modules["homeassistant.helpers"].entity_registry = Mock()
        spec = importlib.util.spec_from_file_location(
            "audio_test.audio", Path(__file__).resolve().parents[1] / "custom_components/reolink_direct/audio.py"
        )
        audio = importlib.util.module_from_spec(spec)
        with patch.dict(sys.modules, modules):
            spec.loader.exec_module(audio)
        self.audio = audio
        self.host = SimpleNamespace(rtsp_enabled=False, get_rtsp_stream_source=AsyncMock())
        coordinator = SimpleNamespace(host=self.host, hass=SimpleNamespace(async_create_task=asyncio.create_task))
        self.entry = SimpleNamespace(runtime_data=coordinator, options={
            "threshold": -18, "duration": 4, "audio_source": "camera.room",
            "noise": False, "call": False, "siren": True,
            "words": ["hilfe"], "speech": False, "engine": "stt.local", "language": "de",
        })

    async def pump(self, monitor, data):
        reader = asyncio.StreamReader()
        reader.feed_data(data)
        reader.feed_eof()
        proc = SimpleNamespace(stdout=reader, kill=Mock(), returncode=None, communicate=AsyncMock())
        with patch("asyncio.create_subprocess_exec", AsyncMock(return_value=proc)) as start:
            with self.assertRaises(asyncio.IncompleteReadError):
                await monitor.read_stream()
        proc.kill.assert_called_once()
        proc.communicate.assert_awaited_once()
        return start.call_args.args

    async def test_external_source_and_independent_detectors(self):
        monitor = self.audio.Monitor(self.entry, 0)
        monitor.listeners = {key: Mock() for key in ("noise", "call", "siren")}
        args = await self.pump(monitor, (tone(600) * 4 + tone(940) * 4) * 3 + frame(0) * 8)
        self.assertIn("rtsp://local/source", args)
        self.host.get_rtsp_stream_source.assert_not_awaited()
        self.assertTrue(monitor.listeners["siren"].pulse.called)
        monitor.listeners["call"].pulse.assert_not_called()
        monitor.listeners["noise"].pulse.assert_not_called()
        self.assertIsNone(monitor.speech)

    async def test_no_source_does_not_start_ffmpeg(self):
        del self.entry.options["audio_source"]
        with patch("asyncio.create_subprocess_exec", AsyncMock()) as start:
            with self.assertRaises(ConnectionError):
                await self.audio.Monitor(self.entry, 0).read_stream()
            start.assert_not_awaited()

    async def test_keyword_provider_and_camera_stream(self):
        del self.entry.options["audio_source"]
        self.entry.options.update(speech=True, siren=False)
        self.host.rtsp_enabled = True
        self.host.get_rtsp_stream_source.return_value = "rtsp://local/sub"
        self.audio.er.async_get.return_value.async_get.return_value.platform = "wyoming"
        stt = self.audio.stt
        engine = stt.async_get_speech_to_text_entity.return_value
        engine.supported_languages = ["de-DE"]
        received = []

        async def transcribe(metadata, chunks):
            async for chunk in chunks:
                received.append(chunk)
            return SimpleNamespace(result=stt.SpeechResultState.SUCCESS, text="Bitte Hilfe!")

        engine.internal_async_process_audio_stream = transcribe
        monitor = self.audio.Monitor(self.entry, 0)
        monitor.listeners["word_hilfe"] = Mock()
        args = await self.pump(monitor, frame(0) * 10 + tone(500) * 4 + frame(0) * 8)
        self.assertIn("rtsp://local/sub", args)
        await monitor.speech
        self.assertTrue(monitor.speech_ok)
        self.assertIn(tone(500), b"".join(received))
        monitor.listeners["word_hilfe"].pulse.assert_called_once()
        self.assertEqual(stt.SpeechMetadata.call_args.kwargs["language"], "de-DE")

    async def test_cancel_stream(self):
        monitor = self.audio.Monitor(self.entry, 0)
        proc = SimpleNamespace(stdout=asyncio.StreamReader(), returncode=None, kill=Mock(), communicate=AsyncMock())
        with patch("asyncio.create_subprocess_exec", AsyncMock(return_value=proc)):
            monitor.task = asyncio.create_task(monitor.run())
            await asyncio.sleep(0)
            await monitor.stop()
        proc.kill.assert_called_once()
        proc.communicate.assert_awaited_once()


class LevelHistoryTest(unittest.TestCase):
    def test_peak_silence_gaps_expiry_and_isolation(self):
        from detection import LevelHistory

        history = LevelHistory()
        history.add(100.1, 0)
        history.add(100.8, -24)
        history.add(102.3, -96)
        self.assertEqual(history.snapshot(102.5)["peaks"][-3:], [0, None, -96])
        self.assertEqual(history.snapshot(102.5)["current"], -96)
        self.assertIsNone(history.snapshot(105)["current"])
        self.assertIsNone(LevelHistory().snapshot(103)["current"])
        self.assertEqual(history.snapshot(162)["peaks"], [None]*60)
        for second in range(200, 320):
            history.add(second, -12)
        self.assertEqual(len(history.samples), 60)
