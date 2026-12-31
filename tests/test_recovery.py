"""Startup, tracker and runtime recovery without a real camera or router."""
import asyncio
import importlib.util
import sys
import unittest
from pathlib import Path
from runpy import run_path
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock, patch

ROOT = Path(__file__).parents[1] / "custom_components/reolink_direct"
recovery = run_path(str(ROOT / "recovery.py"))


class RecoveryTests(unittest.IsolatedAsyncioTestCase):
    async def test_one_attempt(self):
        state = recovery["Connection"]()
        state.failed("setup", TimeoutError())
        self.assertEqual(state.failure, "setup_timeout")
        self.assertFalse(state.observe("home", "home"))
        self.assertTrue(state.observe("not_home", "home"))
        self.assertFalse(state.observe("not_home", "home"))
        state.success()
        self.assertFalse(state.observe("not_home", "home"))
        self.assertIsNotNone(state.last_ok)
        self.assertIsNone(state.failure)


class Coordinator:
    def __init__(self, hass, logger, *, name, config_entry, update_interval):
        self.hass = hass
        self.config_entry = config_entry
        self.update_interval = update_interval


class Entity:
    def __init__(self, coordinator):
        self.coordinator = coordinator


class RuntimeTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.entry = NS(title="Küche", entry_id="entry", unique_id="uid", data={"host": "camera"},
                        state=NS(value="setup_in_progress"), disabled_by=None,
                        async_create_background_task=lambda hass, coro, name: asyncio.create_task(coro))
        self.hass = NS(data={}, bus=Mock(), config=NS(language="de"), config_entries=Mock())
        self.hass.config_entries.async_entries.return_value = [self.entry]
        self.store = Mock(async_load=AsyncMock(return_value={"entry": "2025-01-01T10:00:00+00:00"}))
        registry = NS(async_get=lambda hass: None, async_entries_for_config_entry=lambda *_: [
            NS(model="Reolink Argus 3 Pro")])
        modules = {
            "homeassistant": NS(), "homeassistant.helpers": NS(device_registry=registry),
            "homeassistant.const": NS(EVENT_STATE_CHANGED="changed"),
            "homeassistant.core": NS(callback=lambda f: f),
            "homeassistant.helpers.storage": NS(Store=Mock(return_value=self.store)),
            "homeassistant.components": NS(webhook=Mock()),
            "homeassistant.exceptions": NS(ConfigEntryAuthFailed=PermissionError, ConfigEntryNotReady=OSError),
            "homeassistant.helpers.device_registry": NS(DeviceInfo=dict),
            "homeassistant.helpers.update_coordinator": NS(
                DataUpdateCoordinator=Coordinator, CoordinatorEntity=Entity, UpdateFailed=RuntimeError),
            "reolink_aio": NS(), "reolink_aio.api": NS(Host=Mock()),
            "reolink_aio.enums": NS(ConnectionEnum=Mock()),
            "reolink_aio.exceptions": NS(CredentialsInvalidError=PermissionError,
                                         ReolinkError=OSError, ReolinkConnectionError=ConnectionError),
        }
        self.enterContext(patch.dict(sys.modules, modules))
        spec = importlib.util.spec_from_file_location("recovery_test", ROOT / "__init__.py")
        self.component = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = self.component
        spec.loader.exec_module(self.component)
        self.host = NS(model="Argus 3 Pro", sw_version="1", channels=[0], is_battery=True,
                       camera_model=lambda ch: "Argus 3 Pro", supported=lambda *_: False,
                       sleeping=Mock(return_value=False), get_states=AsyncMock(), logout=AsyncMock(),
                       get_host_data=AsyncMock(), ai_supported_types=lambda ch: ["people"])
        await self.component.setup_recovery(self.hass, self.component.DOMAIN)
        self.co = self.coordinator()
        self.link = self.co.link
        self.entry.runtime_data = self.co

    def coordinator(self):
        co = self.component.CameraCoordinator(self.hass, self.entry, self.host)
        co.direct_events = True
        co.async_set_updated_data = Mock()
        return co

    def tracker(self, ip="camera", old="not_home", domain="device_tracker"):
        new = NS(domain=domain, state="home", attributes={"ip": ip})
        previous = NS(state=old, attributes={"ip": ip})
        self.hass.bus.async_listen.call_args.args[1](NS(data={"old_state": previous, "new_state": new}))

    async def initialize(self):
        await self.component.initialize(self.hass, self.entry, self.host, self.link,
                                        (OSError,), PermissionError)

    async def test_return_and_authentication(self):
        async def offline():
            self.tracker("other")
            self.tracker(domain="sensor")
            self.tracker(old="home")
            self.assertFalse(self.link.wake.is_set())
            self.tracker()
            self.tracker()

        self.host.get_host_data.side_effect = [TimeoutError(), None, PermissionError()]
        self.host.logout.side_effect = offline
        async with asyncio.timeout(1):
            await self.initialize()
        self.assertEqual(self.host.get_host_data.await_count, 2)
        self.assertIsNone(self.link.failure)
        with self.assertRaises(PermissionError):
            await self.initialize()
        self.assertEqual(self.host.get_host_data.await_count, 3)
        self.host.logout.assert_awaited_once()
        self.hass.bus.async_listen.assert_called_once()

    async def test_return_after_setup_window_and_restart_keeps_identity(self):
        entity = self.component.CameraEntity
        before = entity(self.co, 0, "people", None)
        self.host.get_host_data.side_effect = [TimeoutError("secret"), TimeoutError(), None]
        async with asyncio.timeout(1):
            with patch.dict(self.component.initialize.__globals__, {"SETUP_DELAY": 0}), self.assertRaises(TimeoutError):
                await self.initialize()
        self.assertEqual(self.host.get_host_data.await_count, 2)
        self.entry.state.value = "setup_retry"
        report = self.link.report(self.entry)
        self.assertEqual(report["last_ok"], "2025-01-01T10:00:00+00:00")
        self.assertNotIn("secret", str(report))
        self.assertEqual(report["failure"], "setup_timeout")
        self.tracker(None)
        self.tracker("other")
        self.hass.config_entries.async_schedule_reload.assert_not_called()
        self.tracker()
        self.tracker()
        self.hass.config_entries.async_schedule_reload.assert_called_once_with("entry")
        self.entry.state.value = "setup_in_progress"
        after_co = self.coordinator()
        self.assertIs(after_co.link, self.link)
        await self.initialize()
        after = entity(after_co, 0, "people", None)
        self.assertEqual(before._attr_unique_id, after._attr_unique_id)
        self.assertEqual(before._attr_device_info["identifiers"], after._attr_device_info["identifiers"])
        self.assertIsNone(self.link.failure)
        self.assertEqual(self.store.async_delay_save.call_args.args[0](), {"entry": self.link.last_ok})

    async def test_ha_retry_does_not_repeat_the_setup_window(self):
        self.host.get_host_data.side_effect = TimeoutError()
        with patch.dict(self.component.initialize.__globals__, {"SETUP_DELAY": 0}):
            for _ in range(2):
                with self.assertRaises(TimeoutError):
                    await self.initialize()
        self.assertEqual(self.host.get_host_data.await_count, 3)
        self.host.logout.assert_awaited_once()
        self.entry.state.value = "setup_retry"
        self.entry.disabled_by = "user"
        self.tracker()
        self.entry.disabled_by = None
        self.link.argus = False
        self.tracker()
        self.hass.config_entries.async_schedule_reload.assert_not_called()

    async def test_push_auth_failure_does_not_retry_or_query_recordings(self):
        await self.initialize()
        self.entry.state.value = "loaded"
        self.host.camera_model = lambda ch: "Argus 4"
        self.host.baichuan = NS(send=AsyncMock(side_effect=PermissionError("private")))
        self.co.alarm_index.check = AsyncMock()
        with self.assertRaises(PermissionError):
            await self.co._async_update_data()
        self.co.alarm_index.check.assert_not_called()
        self.assertEqual(self.link.failure, "auth_error")
        self.tracker()
        self.assertFalse(self.link.wake.is_set())

    async def test_poll_reuses_loaded_coordinator(self):
        await self.initialize()
        self.entry.state.value = "loaded"
        self.co.async_request_refresh = AsyncMock()
        self.host.get_states.side_effect = TimeoutError()
        with self.assertRaises(RuntimeError):
            await self.co._async_update_data()
        self.assertEqual(self.link.failure, "poll_timeout")
        self.assertIsNotNone(self.link.retry)
        self.tracker()
        self.tracker()
        await asyncio.sleep(0)
        self.co.async_request_refresh.assert_awaited_once()
        self.hass.config_entries.async_schedule_reload.assert_not_called()
        self.host.get_host_data.assert_awaited_once()

    async def test_failed_router_retry_keeps_backoff_even_during_scans(self):
        await self.initialize()
        self.entry.state.value = "loaded"
        index = self.co.alarm_index
        fetch = AsyncMock(side_effect=ConnectionError())
        with patch.dict(index.check.__globals__, {"read_index": fetch}):
            index.start(self.entry)
            try:
                await asyncio.sleep(0)
                self.tracker()
                await asyncio.sleep(0)
                self.assertEqual(index.status(0)["interval"], 40)
                self.tracker()
                index.last[0] -= 15  # A snapshot scan after the normal nine-second limit.
                await index.check(0)
                await asyncio.sleep(0)
                self.assertEqual(fetch.await_count, 2)
                self.assertIsNotNone(self.link.retry)
            finally:
                await index.stop()
        self.assertIsNone(self.link.retry)

    async def test_invalid_credentials_stop_index_and_start_reauth_once(self):
        await self.initialize()
        self.entry.state.value = "loaded"
        self.entry.async_start_reauth = Mock()
        index = self.co.alarm_index
        fetch = AsyncMock(side_effect=PermissionError("private"))
        with patch.dict(index.check.__globals__, {"read_index": fetch}):
            index.start(self.entry)
            try:
                await asyncio.sleep(0)
                self.tracker()
                self.assertEqual(self.link.failure, "auth_error")
                self.assertFalse(index.status(0)["running"])
                self.entry.async_start_reauth.assert_called_once_with(self.hass)
                self.assertFalse(self.link.wake.is_set())
                self.assertIsNone(self.link.retry)
            finally:
                await index.stop()

    async def test_sleep_is_not_a_success_and_auth_never_retries(self):
        await self.initialize()
        self.entry.state.value = "loaded"
        self.host.sleeping.return_value = True
        previous = self.link.last_ok
        self.co.alarm_index.check = AsyncMock()
        await self.co._async_update_data()
        self.assertTrue(self.link.report(self.entry)["sleeping"])
        self.assertEqual(self.link.last_ok, previous)
        self.co.alarm_index.check.assert_not_called()
        self.host.get_states.side_effect = PermissionError("private")
        with self.assertRaises(PermissionError):
            await self.co._async_update_data()
        self.assertEqual(self.link.failure, "auth_error")
        self.assertNotIn("private", str(self.link.report(self.entry)))
        self.tracker()
        self.assertFalse(self.link.wake.is_set())

    async def test_router_advances_existing_index_task_only_once(self):
        await self.initialize()
        self.entry.state.value = "loaded"
        index = self.co.alarm_index
        started = asyncio.Event()
        release = asyncio.Event()

        async def read(*args, **kwargs):
            if fetch.await_count == 1:
                raise TimeoutError("private")
            started.set()
            await release.wait()
            return {}, "files", 0

        fetch = AsyncMock(side_effect=read)
        with patch.dict(index.check.__globals__, {"read_index": fetch}):
            index.start(self.entry)
            try:
                await asyncio.sleep(0)
                self.assertEqual(self.link.failure, "events_timeout")
                self.assertIsNotNone(self.link.retry)
                self.assertEqual(index.status(0)["interval"], 20)
                await self.co._async_update_data()
                self.assertEqual(self.link.failure, "events_timeout")
                self.tracker()
                self.tracker()
                await asyncio.wait_for(started.wait(), 1)
                await self.co._async_update_data()
                self.tracker()
                self.assertEqual(fetch.await_count, 2)
                self.assertIsNone(self.link.retry)
                release.set()
                await asyncio.sleep(0)
                self.assertIsNone(self.link.failure)
                self.assertEqual(index.status(0)["interval"], 10)
            finally:
                await index.stop()
        self.tracker()
        self.assertFalse(index.watchers)
        self.hass.config_entries.async_schedule_reload.assert_not_called()
        self.host.get_host_data.assert_awaited_once()
