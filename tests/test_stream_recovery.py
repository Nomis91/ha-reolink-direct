"""Exercise Home Assistant's stream callback without opening a socket."""
import asyncio
from pathlib import Path
import sys
from types import ModuleType, SimpleNamespace
import unittest
from unittest.mock import AsyncMock, Mock, patch


class StreamRecovery(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        module = ModuleType("test_stream.camera")
        module.__package__ = "test_stream"
        modules = {
            "test_stream": SimpleNamespace(CameraEntity=type("CameraEntity", (), {})),
            "homeassistant.components.camera": SimpleNamespace(
                Camera=type("Camera", (), {}), CameraEntityFeature=SimpleNamespace(STREAM=1)
            ),
            "homeassistant.core": SimpleNamespace(callback=lambda func: func),
        }
        path = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct/camera.py"
        with patch.dict(sys.modules, modules):
            exec(compile(path.read_text(encoding="utf-8-sig"), str(path), "exec"), module.__dict__)
        camera = self.camera = object.__new__(module.DirectCamera)
        camera.async_write_ha_state = Mock()
        camera.hass = SimpleNamespace(loop=Mock())
        camera.stream = SimpleNamespace(available=False, source="rtsp://camera/main",
                                        update_source=Mock(), async_get_image=AsyncMock(return_value=b"frame"))
        camera.reconnecting = None
        camera.last_reconnect = float("-inf")
        camera.reconnects = 0
        camera.probe_lock = asyncio.Lock()

    def test_only_one_early_retry_and_no_reconnect_after_recovery(self):
        cam = self.camera
        cam._stream_changed()
        cam._stream_changed()
        cam.hass.loop.call_later.assert_called_once_with(2, cam._retry_stream, cam.stream)
        timer = cam.reconnecting
        cam.stream.available = True
        cam._stream_changed()
        timer.cancel.assert_called_once()
        cam._retry_stream(cam.stream)
        cam.stream.update_source.assert_not_called()
        cam.stream.available = False
        cam._stream_changed()
        cam._retry_stream(cam.stream)
        cam.stream.update_source.assert_called_once_with(cam.stream.source)
        cam._stream_changed()
        self.assertIsNone(cam.reconnecting)
        self.assertEqual(cam.reconnects, 1)

    async def test_real_time_probe_requires_two_fresh_frames(self):
        cam = self.camera
        cam.async_create_stream = AsyncMock(return_value=cam.stream)
        self.assertEqual((await cam.probe_stream())["status"], "ok")
        self.assertEqual(cam.stream.async_get_image.await_count, 2)
        self.assertTrue(cam.stream.async_get_image.await_args.kwargs["wait_for_next_keyframe"])
        cam.stream.async_get_image.side_effect = [b"frame", None]
        self.assertEqual((await cam.probe_stream())["frames"], 1)
        cam.stream.async_get_image.side_effect = TimeoutError()
        self.assertEqual((await cam.probe_stream())["status"], "TimeoutError")
