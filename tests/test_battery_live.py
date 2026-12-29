"""Battery mode decisions, watchdog behaviour and lifecycle without a camera."""
import asyncio
from pathlib import Path
from types import SimpleNamespace
import sys
import unittest
from unittest.mock import AsyncMock, Mock, patch

sys.path.append(str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"))
with patch.dict(sys.modules, {"reolink_aio.exceptions": SimpleNamespace(
    CredentialsInvalidError=type("CredentialsInvalidError", (Exception,), {}),
    ReolinkError=type("ReolinkError", (Exception,), {}),
)}):
    import power


class BatteryTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.report = {"adapterStatus":"solarPanel", "batteryPercent":72, "chargeStatus":1}
        self.host = SimpleNamespace(_battery={2:self.report}, baichuan=SimpleNamespace(
            get_battery_info=AsyncMock(), send_payload_stream=Mock()))
        self.co = SimpleNamespace(
            host=self.host, config_entry=SimpleNamespace(options={}, async_create_background_task=Mock()),
            hass=SimpleNamespace(config_entries=Mock()), async_update_listeners=Mock(),
            direct_audio={}, scanners={2:SimpleNamespace(snapshot_lock=asyncio.Lock(), alarm_index=None)}
        )
        self.live = power.BatteryLive(self.co, 2)

    def test_sources(self):
        self.assertEqual(self.live.power, ("solar","charging",72))
        self.report.update(chargeStatus=0)
        self.assertEqual(self.live.power, ("solar","discharging",72))
        self.report.update(adapterStatus="adapter", chargeStatus=2)
        self.assertEqual(self.live.power, ("adapter","full",72))
        self.report.update(adapterStatus="none", chargeStatus=0)
        self.assertEqual(self.live.power, ("battery","discharging",72))
        self.report.update(adapterStatus="unrecognized", chargeStatus=1)
        self.assertEqual(self.live.power, ("external","charging",72))
        self.report.clear()
        self.assertEqual(self.live.power, ("unknown","unknown",None))

    def test_reserve_and_hysteresis(self):
        for mode in power.MODES[1:]:
            self.assertEqual(power.permission(mode, 30, ("solar","charging",30), True), "low_battery")
            self.assertEqual(power.permission(mode, 30, ("solar","charging",34), False, True), "low_battery")
            self.assertEqual(power.permission(mode, 30, ("solar","charging",35), False, True), "running")
            self.assertEqual(power.permission(mode, 30, ("unknown","unknown",None), True), "missing_data")
        self.assertEqual(power.permission("solar_only",30,("solar","discharging",80)), "waiting_sun")
        self.assertEqual(power.permission("solar_only",30,("external","charging",80)), "waiting_sun")
        self.assertEqual(power.permission("external_only",30,("adapter","full",100)), "running")
        for mode in power.MODES[1:]:
            self.assertNotEqual(power.permission(mode,30,("battery","discharging",80)), "running")
        self.assertEqual(power.permission("until_limit",30,("battery","discharging",80),True), "running")
        self.assertEqual(power.permission("external_only",30,("battery","discharging",80),True), "waiting_power")

    async def test_no_implicit_start_and_invalid_configuration(self):
        self.live.start()
        self.co.config_entry.async_create_background_task.assert_not_called()
        self.host.baichuan.get_battery_info.assert_not_called()
        for opts in ({"mode":"bogus"},{"limit":4},{"limit":96},{"limit":False}):
            with self.assertRaises(ValueError):
                await self.live.configure(**opts)
        self.co.hass.config_entries.async_update_entry.assert_not_called()
        self.co.config_entry.options = {"battery_live":{"1":{"mode":"solar_only","limit":40}}, "other":True}
        await self.live.configure(limit=55)
        saved=self.co.hass.config_entries.async_update_entry.call_args.kwargs["options"]
        self.assertTrue(saved["other"])
        self.assertEqual(saved["battery_live"]["1"]["limit"],40)
        self.assertEqual(saved["battery_live"]["2"],{"mode":"disabled","limit":55})

    async def test_manual_refresh_stops_running_feed_on_unplug_or_error(self):
        for reason in ("waiting_power", "missing_data", "low_battery"):
            self.live.mode = "external_only"
            self.live.frame = b"current"
            self.live.status = "running"
            self.live.video = asyncio.create_task(asyncio.Event().wait())
            self.report.update(adapterStatus="adapter", chargeStatus=1, batteryPercent=80)
            self.host.baichuan.get_battery_info.side_effect = None
            if reason == "waiting_power":
                self.report.update(adapterStatus="none", chargeStatus=0)
            elif reason == "low_battery":
                self.report["batteryPercent"] = self.live.limit
            else:
                self.host.baichuan.get_battery_info.side_effect = OSError()
            with patch("asyncio.sleep", new=AsyncMock()):
                await self.live.refresh()
            self.assertIsNone(self.live.frame)
            self.assertIsNone(self.live.video)
            self.assertEqual(self.live.status, reason)

    async def test_video_probe_never_arms_and_closes_video(self):
        done = asyncio.Event()
        async def frames(*args):
            try:
                yield b"\xff\xd8frame\xff\xd9"
            finally:
                done.set()
        with patch.object(power,"video_frames",frames):
            await self.live.test_video()
            self.assertEqual(self.live.test_result, "ok")
            self.assertTrue(done.is_set())
            self.assertEqual(self.live.mode, "disabled")
            self.assertIsNone(self.live.frame)
            self.co.hass.config_entries.async_update_entry.assert_not_called()
            self.report["batteryPercent"] = 30
            await self.live.test_video()
            self.assertEqual(self.live.test_result, "low_battery")

    async def test_wake_timeout_retries_once_and_rejects_bad_credentials(self):
        bc = self.host.baichuan
        bc.get_battery_info.side_effect = [TimeoutError(), None]
        with patch("asyncio.sleep", new=AsyncMock()):
            self.assertEqual(await self.live.refresh(), ("solar", "charging", 72))
        self.assertEqual(bc.get_battery_info.await_count, 2)
        bc.get_battery_info.reset_mock()
        bc.get_battery_info.side_effect = power.CredentialsInvalidError()
        self.assertEqual(await self.live.refresh(), ("unknown", "unknown", None))
        self.assertEqual(bc.get_battery_info.await_count, 1)

    async def test_failed_read_discards_cached_power(self):
        self.host.baichuan.get_battery_info.side_effect=TimeoutError()
        with patch("asyncio.sleep", new=AsyncMock()):
            self.assertEqual(await self.live.refresh(), ("unknown","unknown",None))
        self.host.baichuan.get_battery_info.side_effect=None
        self.assertEqual(await self.live.refresh(), ("solar","charging",72))

    async def test_audio_listener_does_not_interrupt_running_video(self):
        from microphone import VideoAudio
        tap = VideoAudio()
        mic = SimpleNamespace(video_audio=tap, task=asyncio.create_task(asyncio.sleep(60)))
        self.co.direct_audio[2] = mic
        self.live.mode = "until_limit"
        self.live.last_frame = power.monotonic()
        self.live.status = "running"
        self.live.frame = b"jpeg"
        self.live.video = asyncio.create_task(asyncio.sleep(60))

        async def tick(seconds):
            self.assertTrue(self.live.active)
            self.assertIs(mic.video_audio, tap)
            self.live.closed = True

        try:
            with patch.object(self.live, "refresh", AsyncMock(return_value=self.live.power)), patch(
                "asyncio.sleep", tick
            ):
                await self.live._watch()
            self.assertTrue(tap.closed)
            self.assertIsNone(mic.video_audio)
        finally:
            mic.task.cancel()
            await asyncio.gather(mic.task, return_exceptions=True)

    async def test_live_session_stops_and_clears_last_frame_at_limit(self):
        started, stopped = asyncio.Event(), asyncio.Event()
        async def frames(*args):
            try:
                yield b"live"
                started.set()
                await asyncio.Event().wait()
            finally:
                stopped.set()
        async def wait(seconds):
            if stopped.is_set():
                self.live.closed=True
                return
            await started.wait()
            self.assertTrue(self.live.active)
            self.report["batteryPercent"] = 30
            self.assertEqual(seconds,30)
        self.live.mode="until_limit"
        with patch.object(power,"video_frames",frames),patch("asyncio.sleep",wait):
            async with asyncio.timeout(2):
                await self.live._watch()
        self.assertTrue(stopped.is_set())
        self.assertFalse(self.live.active)
        self.assertIsNone(self.live.frame)
        self.assertEqual(self.live.status,"low_battery")

    async def test_stalled_frame_stops_cleanly_and_disconnect_is_reported(self):
        self.live.mode="external_only"
        async def disconnected(*args):
            yield b"live"
            raise ConnectionError
        with patch.object(power,"video_frames",disconnected):
            await self.live._play()
        self.assertEqual(self.live.status,"video_error")
        self.assertFalse(self.live.active)
        self.assertIsNone(self.live.frame)
