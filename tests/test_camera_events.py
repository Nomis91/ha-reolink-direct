"""Regression checks for direct camera event reports and floor plan setup."""
import ast
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock

ROOT = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"


class EventsTest(unittest.TestCase):
    def setUp(self):
        module = ast.parse((ROOT / "__init__.py").read_text("utf8"))
        coordinator = next(c for c in module.body if isinstance(c, ast.ClassDef)
                           and any(getattr(m, "name", "") == "receive_alarm" for m in c.body))
        methods = [m for m in coordinator.body if getattr(m, "name", "") in
                   ("cached_states", "receive_alarm", "store_alarm", "expire_alarm", "event_value")]
        self.clock = Mock(return_value=0)
        scope = {"monotonic": self.clock}
        exec(compile(ast.Module(body=methods, type_ignores=[]), "events", "exec"), scope)
        self.host = SimpleNamespace(motion_detected=Mock(return_value=False),
            ai_detected=Mock(return_value=False), ai_supported_types=lambda ch: ["people","vehicle","dog_cat"])
        self.co = SimpleNamespace(host=self.host, direct_events=True, last_alarm={}, expiry={},
            hass=SimpleNamespace(loop=Mock()), async_set_updated_data=Mock())
        self.co.alarm_source={}
        self.co.cached_states = lambda ch: scope["cached_states"](self.co, ch)
        self.co.store_alarm=lambda *args:scope["store_alarm"](self.co,*args)
        self.co.expire_alarm = lambda ch: scope["expire_alarm"](self.co, ch)
        self.receive = lambda ch: scope["receive_alarm"](self.co, ch)
        self.value = lambda ch, kind: scope["event_value"](self.co, ch, kind)

    def test_no_replay_and_per_channel_index(self):
        scope = {"monotonic": self.clock}
        exec((ROOT / "events.py").read_text("utf8"), scope)
        scope["monotonic"] = self.clock
        index = scope["AlarmIndex"](self.co)
        self.clock.return_value = 120
        index.apply(0, {"people": 300}, 0)
        self.assertIs(self.value(0, "people"), False)
        self.assertIsNone(self.value(1, "people"))
        index.apply(0, {"people": 4}, 1)
        self.assertTrue(self.value(0, "people"))
        self.clock.return_value = 139
        index.apply(0, {"people": 23}, 1)
        self.assertEqual(self.co.last_alarm[0][0], 120)
        self.clock.return_value = 151
        self.assertFalse(self.value(0, "people"))
        index.apply(1, {}, 0)
        self.assertIsNone(self.value(1, "motion"))

    def test_motion_does_not_hide_later_person_flag(self):
        scope = {}
        exec((ROOT / "events.py").read_text("utf8"), scope)
        scope["monotonic"] = self.clock
        index = scope["AlarmIndex"](self.co)
        self.host.motion_detected.return_value = True
        self.receive(0)
        self.clock.return_value = 6
        index.apply(0, {"motion": 6, "people": 4}, 0)
        self.assertTrue(self.value(0, "people"))
        self.assertTrue(self.value(0, "motion"))
        self.clock.return_value = 14
        index.apply(0, {"motion": 14, "people": 12}, 0)
        self.assertEqual(self.co.last_alarm[0][0], 6)

    def test_idle_survives_timeout_and_no_report_stays_unknown(self):
        self.assertIsNone(self.value(0, "people"))
        self.receive(0)
        self.clock.return_value=600
        for key in ["motion", "people", "vehicle", "dog_cat"]:
            self.assertIs(self.value(0, key),False)
        self.assertIsNone(self.value(1, "people"))
        self.assertIsNone(self.value(0, "unsupported"))

    def test_motion_expiry_preserves_other_channels_and_explicit_clear(self):
        self.host.motion_detected.return_value=True
        self.host.ai_detected.side_effect=lambda key,ch:key=="people"
        self.receive(0)
        self.clock.return_value=15
        self.receive(1)
        self.clock.return_value=30
        self.co.expire_alarm(0)
        self.assertIs(self.value(0, "people"),False)
        self.assertIs(self.value(0, "motion"),False)
        self.assertTrue(self.value(1, "people"))
        self.assertIn(1,self.co.expiry)
        self.host.motion_detected.return_value=False
        self.host.ai_detected.side_effect=None
        self.receive(1)
        self.assertIs(self.value(1,"people"),False)
        self.assertFalse(self.co.expiry)

    def test_mains_camera_uses_native_value(self):
        self.co.direct_events=False
        self.host.ai_detected.return_value=True
        self.assertTrue(self.value(2,"vehicle"))
        self.host.ai_detected.assert_called_once_with("vehicle",2)


class NativeIndexTests(unittest.IsolatedAsyncioTestCase):
    async def test_initial_argus_index_establishes_idle_without_replaying_old_files(self):
        from unittest.mock import AsyncMock
        scope = {}
        exec((ROOT / "events.py").read_text("utf8"), scope)
        host = SimpleNamespace(camera_model=lambda _: "Argus 3 Pro", supported=lambda *_:False,
                               ai_supported_types=lambda _: ["animal"])
        owner = SimpleNamespace(direct_events=True, last_alarm={}, host=host, store_alarm=Mock())
        scope["read_index"] = AsyncMock(return_value=({"dog_cat": 4500}, "files", 1))
        index = scope["AlarmIndex"](owner)
        index.watchers[0] = Mock()
        await index.check(0)
        scope["read_index"].assert_awaited_once_with(host, 0, 86400, file_only=True)
        owner.store_alarm.assert_called_once_with(0, {"motion":False,"animal":False}, "recording_index")

    async def test_argus_skips_push_subscription_and_refreshes_directly(self):
        from unittest.mock import AsyncMock
        scope = {}
        exec((ROOT / "events.py").read_text("utf8"), scope)
        host = SimpleNamespace(camera_model=lambda _: "Reolink Argus 3 Pro",
                               supported=lambda *_: False, ai_supported_types=lambda _: ["people"])
        owner = SimpleNamespace(direct_events=True, last_alarm={}, host=host, store_alarm=Mock(),
                                request_events=AsyncMock(side_effect=TimeoutError))
        scope["read_index"] = AsyncMock(return_value=({"people": 2}, "files", 1))
        index = scope["AlarmIndex"](owner)
        result = await index.check(0, diagnostic=True)
        owner.request_events.assert_not_awaited()
        scope["read_index"].assert_awaited_once_with(host, 0, 3600, file_only=True)
        self.assertEqual(result["status"], "ok")
        owner.store_alarm.assert_called_once()

    async def test_wake_retries_subscription_and_keeps_direct_clear(self):
        from unittest.mock import AsyncMock

        scope = {}
        exec((ROOT / "events.py").read_text("utf8"), scope)
        owner = SimpleNamespace(direct_events=True, last_alarm={}, host=Mock(), store_alarm=Mock())

        async def subscribe():
            owner.last_alarm[0] = (1, {"people": False})

        owner.request_events = AsyncMock(side_effect=subscribe)
        scope["read_index"] = AsyncMock(return_value=({"people": 2}, "files", 1))
        index = scope["AlarmIndex"](owner)
        await index.check(0)
        await index.check(0)
        owner.request_events.assert_awaited_once()
        owner.store_alarm.assert_not_called()

    async def test_old_firmware_uses_native_recording_flags(self):
        import sys
        from datetime import datetime, timedelta
        from enum import IntFlag
        from unittest.mock import AsyncMock, patch

        class Trigger(IntFlag):
            NONE = 0
            MOTION = 1
            PERSON = 2
            VEHICLE = 4

        scope = {}
        exec((ROOT / "events.py").read_text("utf8"), scope)
        now = datetime(2026, 12, 28, 10, 43)
        index = SimpleNamespace(
            search_vod_type=AsyncMock(side_effect=OSError),
            search_vod_files=AsyncMock(return_value=[
                SimpleNamespace(start_time=now-timedelta(seconds=4), triggers=Trigger.MOTION|Trigger.PERSON),
                SimpleNamespace(start_time=now-timedelta(seconds=7200), triggers=Trigger.VEHICLE),
            ]),
        )
        host = SimpleNamespace(time=lambda: now, baichuan=index)
        with patch.dict(sys.modules, {"reolink_aio.typings":SimpleNamespace(VOD_trigger=Trigger),
                                      "reolink_aio.exceptions":SimpleNamespace(
                                          ReolinkError=OSError, CredentialsInvalidError=PermissionError)}):
            recent, method, count = await scope["read_index"](host, 0, 60)
            self.assertEqual(method, "files")
            self.assertEqual(count, 2)
            self.assertEqual(recent, {"motion":4, "people":4})
            await scope["read_index"](host, 0, 60, file_only=True)
            index.search_vod_type.assert_awaited_once()


class AutomaticAlarmTests(unittest.IsolatedAsyncioTestCase):
    async def test_standalone_argus_starts_once_and_stops(self):
        import asyncio
        from unittest.mock import AsyncMock

        scope = {}
        exec((ROOT / "events.py").read_text("utf8"), scope)
        host = SimpleNamespace(channels=[0, 1], camera_model=lambda ch: ["Reolink Argus 3 Pro", "E1 Zoom"][ch])
        owner = SimpleNamespace(host=host, hass=Mock(), direct_events=False)
        index = scope["AlarmIndex"](owner)
        entry = SimpleNamespace(async_create_background_task=lambda hass, coro, name: asyncio.create_task(coro))
        index.check = AsyncMock(return_value={"status": "ok"})
        index.start(entry)
        self.assertFalse(index.watchers)
        owner.direct_events = True
        index.start(entry)
        index.start(entry)
        await asyncio.sleep(0)
        index.check.assert_awaited_once_with(0)
        self.assertTrue(index.status(0)["running"])
        self.assertEqual(index.status(0)["checks"], 1)
        self.assertEqual(index.status(0)["interval"], 10)
        index.check.assert_awaited_once_with(0)
        task = index.watchers[0]
        await index.stop()
        self.assertTrue(task.cancelled())
        self.assertFalse(index.watchers)

    async def test_retry_after_failure_then_resume_fast_schedule(self):
        import asyncio
        from unittest.mock import AsyncMock, patch

        scope = {}
        exec((ROOT / "events.py").read_text("utf8"), scope)
        index = scope["AlarmIndex"](Mock())
        index.check = AsyncMock(side_effect=[{"status":"failed"}, OSError(), {"status":"ok"}])
        scope["monotonic"] = lambda: 10
        with patch.object(asyncio, "sleep", side_effect=[None, None, asyncio.CancelledError]) as sleep:
            with self.assertRaises(asyncio.CancelledError):
                await index.watch(0)
            self.assertEqual([call.args[0] for call in sleep.await_args_list], [20, 40, 10])
