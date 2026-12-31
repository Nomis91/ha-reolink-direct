"""Recording diagnostics with a simulated Baichuan device."""
import asyncio
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
from runpy import run_path
from types import SimpleNamespace
import unittest
from unittest.mock import AsyncMock, Mock

StorageMonitor = run_path(str(Path(__file__).parents[1] /
    "custom_components/reolink_direct/storage_monitor.py"))["StorageMonitor"]


class StorageTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.api = SimpleNamespace(GetHddInfo=AsyncMock(), search_vod_files=AsyncMock(return_value=[]))
        self.host = SimpleNamespace(baichuan=self.api, timezone=lambda: timezone.utc,
            hdd_info=[dict(format=1, mount=1, size=0, capacity=500, remainSizeM=0)])
        self.coordinator = SimpleNamespace(host=self.host, battery_live={}, control_lock=asyncio.Lock(),
            playback_locks={}, media_gate=asyncio.Semaphore(2), async_update_listeners=Mock())
        self.monitor = StorageMonitor(self.coordinator, 3)

    async def test_latest_end_and_threshold(self):
        end = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(minutes=17)
        self.api.search_vod_files.return_value = [
            SimpleNamespace(start_time=t-timedelta(minutes=2), end_time=t)
            for t in (end, end-timedelta(minutes=2))]
        await self.monitor.refresh()
        self.assertIsNone(self.monitor.status()["recording_overdue"])
        self.monitor.configure(dict(mode="continuous", continuous=15, event=1440))
        state = self.monitor.status()
        json.dumps(state)
        self.assertTrue(state["recording_overdue"])
        self.assertEqual(state["last_recording"], end.replace(tzinfo=timezone.utc).isoformat())
        self.assertEqual(state["storage_free"], 0)
        self.assertEqual(self.api.search_vod_files.call_args.args[0], 3)

    async def test_no_evidence(self):
        self.monitor.configure(dict(mode="event", continuous=15, event=1440))
        self.api.GetHddInfo.side_effect = PermissionError()
        await self.monitor.refresh()
        self.assertIsNone(self.monitor.status()["storage_free"])
        self.assertIsNone(self.monitor.status()["recording_overdue"])
        self.api.search_vod_files.side_effect = TimeoutError()
        await self.monitor.refresh()
        self.assertIsNone(self.monitor.status()["last_recording"])

    async def test_successfully_searched_empty_window_is_overdue(self):
        self.monitor.configure(dict(mode="event", event=1440))
        await self.monitor.refresh()
        self.assertIs(self.monitor.overdue, True)
        self.api.search_vod_files.side_effect = PermissionError()
        await self.monitor.refresh()
        self.assertIsNone(self.monitor.overdue)

    async def test_extend_initial_empty_search_for_sparse_recordings(self):
        end = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(hours=5)
        self.api.search_vod_files.side_effect = [
            [], [SimpleNamespace(start_time=end-timedelta(seconds=12), end_time=end)], []]
        self.monitor.configure(dict(mode="continuous", continuous=15))
        await self.monitor.refresh()
        self.assertEqual(self.monitor.last_recording, end.replace(tzinfo=timezone.utc))
        await self.monitor.refresh()
        self.assertTrue(self.monitor.overdue)
        self.assertEqual(self.api.search_vod_files.await_count, 3)

    async def test_aware_files_and_missing_space(self):
        zone = timezone(timedelta(hours=2))
        self.host.timezone = lambda: zone
        end = datetime.now(zone) - timedelta(minutes=5)
        self.api.search_vod_files.return_value = [
            SimpleNamespace(start_time=end-timedelta(minutes=1), end_time=end)]
        del self.host.hdd_info[0]["remainSizeM"]
        self.monitor.configure(dict(mode="event", event=10))
        await self.monitor.refresh()
        self.assertIsNone(self.monitor.storage_free)
        self.assertFalse(self.monitor.overdue)
        self.assertEqual(self.monitor.last_recording, end.astimezone(timezone.utc))
        self.api.search_vod_files.side_effect = PermissionError()
        await self.monitor.refresh()
        self.assertIsNone(self.monitor.overdue)

    def test_bad_settings_are_atomic(self):
        for invalid in ({"mode": "bad"}, {"continuous": True}, {"event": 10081}):
            with self.assertRaises(ValueError):
                self.monitor.configure(invalid)
        self.assertEqual(self.monitor.settings, dict(mode="off", continuous=15, event=1440))

    async def test_battery_idle(self):
        self.coordinator.battery_live[3] = object()
        entry = SimpleNamespace(async_create_background_task=lambda hass, coro, name: asyncio.create_task(coro))
        self.coordinator.hass = None
        self.monitor.start(entry)
        await asyncio.sleep(0)
        await self.monitor.stop()
        self.api.GetHddInfo.assert_not_awaited()
        self.api.search_vod_files.assert_not_awaited()
