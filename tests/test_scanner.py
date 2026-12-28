"""Exercise the timer logic without a running Home Assistant installation."""
import asyncio
from pathlib import Path
from types import ModuleType, SimpleNamespace
import sys
import unittest
from unittest.mock import AsyncMock, Mock, patch


class ScanTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        modules = {}
        for name in ("camera_test", "camera_test.vision", "homeassistant.core",
                     "homeassistant.exceptions", "homeassistant.helpers.dispatcher",
                     "homeassistant.helpers.event"):
            modules[name] = ModuleType(name)
        modules["camera_test"].DOMAIN = "rd"
        modules["camera_test.vision"].load_model = Mock()
        modules["camera_test.vision"].detect = Mock()
        modules["camera_test.recognition"] = ModuleType("camera_test.recognition")
        stats = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct/recognition.py"
        exec(compile(stats.read_text(encoding="utf-8-sig"), str(stats), "exec"), modules["camera_test.recognition"].__dict__)
        modules["homeassistant.core"].callback = lambda f: f
        class TranslatedError(RuntimeError):
            def __init__(self, *, translation_domain, translation_key, translation_placeholders=None):
                super().__init__(translation_key)
                self.translation_domain = translation_domain
                self.translation_placeholders = translation_placeholders

        modules["homeassistant.exceptions"].HomeAssistantError = TranslatedError
        self.send = modules["homeassistant.helpers.dispatcher"].async_dispatcher_send = Mock()
        self.timer = modules["homeassistant.helpers.event"].async_call_later = Mock()
        module = ModuleType("camera_test.scanner")
        module.__package__ = "camera_test"
        path = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct/scanner.py"
        with patch.dict(sys.modules, modules):
            exec(compile(path.read_text(encoding="utf-8-sig"), str(path), "exec"), module.__dict__)
        self.hass = SimpleNamespace(data={"rd_vision_session": object()}, async_add_executor_job=AsyncMock(return_value=[(0,.91,.2,.3),(0,.74,.5,.5),(16,.86,.1,.4),(56,.89,.45,.72)]))
        self.host = SimpleNamespace(get_snapshot=AsyncMock(return_value=b"frame"))
        coordinator = SimpleNamespace(hass=self.hass, host=self.host, config_entry=SimpleNamespace(entry_id="test"))
        self.first = module.Scanner(coordinator, 0)
        self.second = module.Scanner(coordinator, 1)

    async def test_camera_only_keeps_event_state_without_local_inference(self):
        events = Mock(return_value={"people": True, "vehicle": False})
        jpeg, boxes, states = await self.first.annotated_frame(local=False, read_events=events)
        self.assertEqual(jpeg, b"frame")
        self.assertIsNone(boxes)
        self.assertEqual(states, {"people": True, "vehicle": False})
        events.assert_called_once_with()
        self.hass.async_add_executor_job.assert_not_awaited()
        self.send.assert_not_called()

    async def test_camera_person_bridges_alarm_until_next_result(self):
        path = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct/binary_sensor.py"
        module = ModuleType("camera_test.binary_sensor")
        module.__package__ = "camera_test"
        stubs = {
            "camera_test": SimpleNamespace(CameraEntity=type("CameraEntity", (), {})),
            "camera_test.vision_entity": SimpleNamespace(VisionResult=type("VisionResult", (), {})),
            "homeassistant.components.binary_sensor": SimpleNamespace(
                BinarySensorEntity=type("BinarySensorEntity", (), {}),
                BinarySensorDeviceClass=SimpleNamespace(MOTION="motion", OCCUPANCY="occupancy"),
            ),
        }
        with patch.dict(sys.modules, stubs):
            exec(compile(path.read_text("utf8"), str(path), "exec"), module.__dict__)
        coordinator = self.first.coordinator
        coordinator.direct_events = True
        coordinator.async_update_listeners = Mock()
        coordinator.scanners = {0: self.first, 1: self.second}
        coordinator.event_value = Mock(return_value=False)
        self.first.alarm_index = SimpleNamespace(check=AsyncMock())
        sensor = object.__new__(module.Detection)
        sensor.coordinator, sensor.channel, sensor.kind = coordinator, 0, "people"
        for seconds in (10, 30, 60, 90, 300, 3600):
            self.first.configure(seconds)
            await self.first.scan()
            self.assertTrue(sensor.is_on)
            delay, expire = self.timer.call_args_list[-2].args[1:]
            self.assertEqual(delay, max(120, seconds + 45))
            sensor.channel = 1
            self.assertFalse(sensor.is_on)
            sensor.channel = 0
            sensor.kind = "motion"
            self.assertFalse(sensor.is_on)
            sensor.kind = "people"
            expire(None)
            self.assertFalse(sensor.is_on)
        self.first.update_presence(True)
        self.first.configure(0)
        self.assertFalse(sensor.is_on)
        coordinator.event_value.return_value = True
        self.assertTrue(sensor.is_on)
        coordinator.event_value.return_value = False
        self.first.configure(120)
        self.first.update_presence(True)
        self.hass.async_add_executor_job.return_value = []
        await self.first.scan()
        self.assertFalse(sensor.is_on)
        self.first.update_presence(True)
        self.host.get_snapshot.return_value = None
        with self.assertRaises(RuntimeError):
            await self.first.scan()
        self.assertFalse(sensor.is_on)

    async def test_independent_channels_and_disable(self):
        self.first.configure(300)
        cancel = self.timer.return_value
        self.timer.return_value = Mock()
        self.second.configure(60)
        self.first.configure(0)
        cancel.assert_called_once()
        self.timer.return_value.assert_not_called()
        await self.second.run(None)
        self.host.get_snapshot.assert_awaited_once_with(1, stream="main")
        self.send.assert_called_once_with(self.hass, "test_vision_1", 2)
        self.assertEqual(self.second.objects, {"person": 2, "dog": 1, "chair": 1})
        self.assertEqual(self.second.performance.status()["samples"], 1)
        self.assertIsNone(self.first.performance.status())
        self.assertAlmostEqual(self.timer.call_args.args[1], 60, delta=1)

    async def test_failed_image_reschedules(self):
        self.first.configure(90)
        self.host.get_snapshot.return_value = None
        with self.assertRaisesRegex(RuntimeError, "scan_failed|no_frame|scan_busy"):
            await self.first.scan()
        self.send.assert_called_once_with(self.hass, "test_vision_0", None)
        self.assertEqual(self.timer.call_count, 2)

    async def test_change_during_scan_and_stop(self):
        self.first.configure(60)
        async def change(*args, **kwargs):
            self.first.configure(180)
            with self.assertRaisesRegex(RuntimeError, "scan_failed|no_frame|scan_busy"):
                await self.first.scan()
            return b"jpeg"
        self.host.get_snapshot.side_effect = change
        await self.first.scan()
        self.assertAlmostEqual(self.timer.call_args.args[1], 180, delta=1)
        await self.first.stop()
        await self.first.run(None)
        self.assertEqual(self.host.get_snapshot.await_count, 1)
