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
        self.library_error = type("ReolinkError", (Exception,), {})
        self.credentials_error = type("CredentialsInvalidError", (self.library_error,), {})
        modules["reolink_aio.exceptions"] = SimpleNamespace(
            ReolinkError=self.library_error, CredentialsInvalidError=self.credentials_error,
        )
        modules["camera_test"].DOMAIN = "rd"
        modules["camera_test.vision"].load_model = Mock()
        modules["camera_test.vision"].detect = Mock()
        modules["camera_test.recognition"] = ModuleType("camera_test.recognition")
        stats = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct/recognition.py"
        tripwire = stats.with_name("tripwire.py")
        modules["camera_test.tripwire"] = ModuleType("camera_test.tripwire")
        exec(compile(tripwire.read_text("utf8"), str(tripwire), "exec"), modules["camera_test.tripwire"].__dict__)
        masks = stats.with_name("exclusions.py")
        modules["camera_test.exclusions"] = ModuleType("camera_test.exclusions")
        exec(compile(masks.read_text("utf8"), str(masks), "exec"), modules["camera_test.exclusions"].__dict__)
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
        coordinator = SimpleNamespace(hass=self.hass, host=self.host, config_entry=SimpleNamespace(entry_id="test", data={}))
        self.first = module.Scanner(coordinator, 0)
        self.second = module.Scanner(coordinator, 1)

    async def test_line_events_from_filtered_frames_and_gap(self):
        entry = self.first.coordinator.config_entry
        entry.title = "Gate"
        entry.data["crossing_lines"] = {"0": {"revision": "test", "line": {
            "enabled": True, "name": "Entrance", "side_a": "Street", "side_b": "Yard",
            "points": [[.1, .5], [.9, .5]], "classes": [0], "max_gap": 30,
        }}}
        self.hass.bus = Mock()

        # Windows can give consecutive mock snapshots the same monotonic tick.
        ticks = iter(range(0, 100, 5))

        async def frame(y):
            self.hass.async_add_executor_job.return_value = [(0, .9, .5, y)]
            with patch.dict(self.first.scan.__globals__, {"monotonic": Mock(return_value=next(ticks))}):
                await self.first.scan()

        for y in (.4, .49, .51, .6, .6, .4):
            await frame(y)
        with patch.object(self.first, "snapshot", new=AsyncMock(return_value=None)), self.assertLogs("camera_test.scanner"):
            await self.first.scan(automatic=True)
        await frame(.6)
        region = {"name": "Mask", "enabled": True, "classes": [0],
                  "points": [[0, 0], [1, 0], [1, .5], [0, .5]]}
        entry.data["local_exclusions"] = {"0": {"regions": [region]}}
        await frame(.4)
        await frame(.6)

        events = self.hass.bus.async_fire.call_args_list
        self.assertEqual(len(events), 2)
        for event, direction, start, end in zip(events, ("a_to_b", "b_to_a"), ("Street", "Yard"), ("Yard", "Street")):
            name, data = event.args
            self.assertEqual(name, "rd_line_crossed")
            self.assertTrue(data["timestamp"].endswith("+00:00"))
            self.assertEqual(data, {"entry_id": "test", "camera": "Gate", "channel": 0,
                                    "line": "Entrance", "direction": direction, "from_side": start,
                                    "to_side": end, "object_class": "person", "timestamp": data["timestamp"]})

    async def test_inference_cannot_certify_old_image_or_use_replaced_calibration(self):
        room = self.first.room = SimpleNamespace(
            config={"name": "Room"}, publish=AsyncMock(), compare=AsyncMock(),
            check=SimpleNamespace(state="unknown"),
        )
        old = room.config

        async def late_result(*args):
            room.check.state = "matching"
            room.config = {"name": "Different"}
            return [(0, .9, .5, .4)]

        self.hass.async_add_executor_job.side_effect = late_result
        await self.first.scan()
        room.publish.assert_not_awaited()
        self.assertFalse(self.first.position_verified)
        self.assertIs(self.first.position_config, old)
        self.assertIsNone(self.first.positions[0]["floor"])

    async def test_exclude_before_count_map_positions_timeline_and_confirmation(self):
        first = self.first
        coordinator = first.coordinator
        coordinator.async_update_listeners = Mock()
        first.alarm_index = SimpleNamespace(check=AsyncMock())
        first.timeline = Mock()
        first.room = SimpleNamespace(config={"mapped": True}, publish=AsyncMock(return_value=None))
        first.configure(60)
        region = {"name": "TV", "enabled": True, "classes": [0],
                  "points": [[0, 0], [.35, 0], [.35, 1], [0, 1]]}
        coordinator.config_entry.data["local_exclusions"] = {"0": {"regions": [region]}}
        await first.scan(automatic=True)
        self.assertEqual(first.objects, {"person": 1, "dog": 1, "chair": 1})
        self.assertEqual(len(first.room.publish.await_args.args[0]), 3)
        self.assertEqual([p["image_x_pct"] for p in first.positions if p["type"]=="person"], [50])
        first.timeline.image.assert_called_once_with(0, first.objects, True)
        self.assertIsNotNone(first.person_expiry)
        region["points"] = [[0, 0], [1, 0], [1, 1], [0, 1]]
        await first.scan(automatic=True)
        self.assertNotIn("person", first.objects)
        self.assertIsNone(first.person_expiry)
        self.assertEqual(len(first.positions), 2)
        await self.second.scan()
        self.assertEqual(self.second.objects["person"], 2)
        region["enabled"] = False
        await first.scan()
        self.assertEqual(first.objects["person"], 2)

    async def test_timeline_manual_counts_and_scheduled_timeout(self):
        timeline = self.first.timeline = Mock()
        await self.first.scan()
        timeline.image.assert_called_once_with(0, self.first.objects, False)
        self.assertEqual(self.first.objects["person"], 2)
        self.first.configure(60)
        self.first.coordinator.config_entry.title = "test"
        with patch.object(self.first, "snapshot", new=AsyncMock(side_effect=TimeoutError())):
            await self.first.scan(automatic=True)
        self.assertIsInstance(timeline.gap.call_args.args[2], TimeoutError)
        timeline.image.assert_called_once()

    async def test_load_test_has_no_sensor_or_timer_side_effects(self):
        with patch.object(self.first, "snapshot", new=AsyncMock(return_value=b"frame")), patch.dict(
            self.first.measure_load.__globals__, {"monotonic": Mock(side_effect=[0, 2, 7, 30])}
        ):
            result = await self.first.measure_load()
        self.assertEqual(result, {"capture": 2, "wait": 5, "analysis": 23, "total": 30})
        self.send.assert_not_called()
        self.timer.assert_not_called()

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
            "camera_test": SimpleNamespace(CameraEntity=type("CameraEntity", (), {
                "extra_state_attributes": {"calculation_source": "combined"},
            })),
            "camera_test.origin": ModuleType("camera_test.origin"),
            "camera_test.vision_entity": SimpleNamespace(VisionResult=type("VisionResult", (), {})),
            "homeassistant.components.binary_sensor": SimpleNamespace(
                BinarySensorEntity=type("BinarySensorEntity", (), {}),
                BinarySensorDeviceClass=SimpleNamespace(MOTION="motion", OCCUPANCY="occupancy", PROBLEM="problem"),
            ),
        }
        origin = path.with_name("origin.py")
        exec(compile(origin.read_text("utf8"), str(origin), "exec"), stubs["camera_test.origin"].__dict__)
        with patch.dict(sys.modules, stubs):
            exec(compile(path.read_text("utf8"), str(path), "exec"), module.__dict__)
        coordinator = self.first.coordinator
        coordinator.direct_events = True
        coordinator.alarm_source = {}
        coordinator.last_alarm = {}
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
            self.assertEqual(sensor.extra_state_attributes["active_source"], "local")
            self.assertEqual(sensor.extra_state_attributes["calculation_source"], "combined")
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

    async def test_adaptive_period_includes_wait_and_shared_analysis(self):
        self.first.configure(10)
        self.second.configure(30)
        self.first.observe(32.2, 20)
        self.assertEqual(self.first.effective_interval, 43)
        self.second.observe(39, 25)
        self.assertEqual(self.first.effective_interval, 55)
        self.assertEqual(self.second.effective_interval, 55)
        self.first.auto_interval = False
        self.assertEqual(self.first.effective_interval, 10)
        self.assertEqual(self.second.effective_interval, 55)
        self.first.configure(0)
        self.assertEqual(self.first.effective_interval, 0)
        self.assertEqual(self.second.effective_interval, 49)
        self.second.observe(20, 15)
        self.assertEqual(self.second.effective_interval, 45)
        self.second.configure(300)
        self.assertEqual(self.second.effective_interval, 300)
        await self.second.stop()
        self.assertNotIn(self.second, self.first.group)

    async def test_scan_reschedules_using_measured_wall_time(self):
        self.first.configure(10)
        with patch.dict(self.first.scan.__globals__, {"monotonic": Mock(side_effect=[
            0, 0, 0, 1, 1, 12, 32, 32
        ])}):
            await self.first.scan()
        self.assertEqual(self.first.effective_interval, 42)
        self.assertEqual(self.timer.call_args.args[1], 10)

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

    async def test_transient_snapshot_retries_once_without_publishing_failure(self):
        for failure in (None, TimeoutError(), self.library_error(), ConnectionError()):
            self.host.get_snapshot.reset_mock()
            self.host.get_snapshot.side_effect = [failure, b"fresh"]
            with patch("asyncio.sleep", new=AsyncMock()):
                await self.first.scan()
            self.assertEqual(self.host.get_snapshot.await_count, 2)
            self.assertEqual(self.send.call_args.args[-1], 2)
        self.host.get_snapshot.reset_mock()
        self.host.get_snapshot.side_effect = self.credentials_error()
        with self.assertRaises(self.credentials_error):
            await self.first.snapshot()
        self.assertEqual(self.host.get_snapshot.await_count, 1)

    async def test_preview_waits_for_scan_and_parallel_reads_share_one_image(self):
        release = asyncio.Event()
        async def read(channel, stream):
            await release.wait()
            return b"one"
        self.host.get_snapshot.side_effect = read
        scan = asyncio.create_task(self.first.scan())
        await asyncio.sleep(0)
        preview = asyncio.create_task(self.first.annotated_frame(local=False))
        other = asyncio.create_task(self.first.snapshot())
        await asyncio.sleep(0)
        release.set()
        await scan
        self.assertEqual(await other, b"one")
        self.assertEqual((await preview)[0], b"one")
        self.assertEqual(self.host.get_snapshot.await_count, 2)
        await self.first.snapshot("sub")
        self.assertEqual(self.host.get_snapshot.await_count, 3)

    async def test_missed_interval_does_not_clear_or_extend_previous_result(self):
        self.first.coordinator.config_entry.title = "Test"
        self.first.configure(60)
        await self.first.scan()
        self.send.reset_mock()
        self.host.get_snapshot.side_effect = [None, None]
        with patch("asyncio.sleep", new=AsyncMock()), self.assertLogs("camera_test.scanner"):
            await self.first.run(None)
        self.send.assert_not_called()
        self.assertEqual(self.first.objects["person"], 2)
        self.assertEqual(self.timer.call_args.args[2], self.first.run)
        self.assertFalse(self.first.busy)

    async def test_index_and_capture_are_serialized_per_channel(self):
        lock = asyncio.Lock()
        self.first.alarm_index = SimpleNamespace(locks={0:lock})
        async with lock:
            task = asyncio.create_task(self.first.snapshot())
            await asyncio.sleep(0)
            self.host.get_snapshot.assert_not_awaited()
            self.assertEqual(await self.second.snapshot(), b"frame")
        self.assertEqual(await task, b"frame")
        self.assertEqual(self.first.performance.statistics()["requests"], 1)

    async def test_timeout_retry_and_failure_statistics(self):
        self.host.get_snapshot.side_effect = [TimeoutError(), b"image", None, None]
        with patch("asyncio.sleep", new=AsyncMock()):
            self.assertEqual(await self.first.snapshot(automatic=True), b"image")
            self.assertIsNone(await self.first.snapshot())
        status = self.first.performance.statistics()
        self.assertEqual(status["retries"], 2)
        self.assertEqual(status["failures"], 1)
        self.assertEqual(status["latest"][0]["error"], "no_frame")
        self.assertEqual(status["capture"]["count"], 1)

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
