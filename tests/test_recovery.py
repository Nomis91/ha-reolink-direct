from pathlib import Path
from runpy import run_path
import unittest

recovery = run_path(str(Path(__file__).parents[1] / "custom_components/reolink_direct/recovery.py"))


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


    async def test_return_and_authentication(self):
        import sys
        from types import SimpleNamespace as NS
        from unittest.mock import AsyncMock, Mock, patch

        registry = NS(async_get=lambda hass: None, async_entries_for_config_entry=lambda *_: [])
        modules = {"homeassistant": NS(), "homeassistant.helpers": NS(device_registry=registry),
                   "homeassistant.const": NS(EVENT_STATE_CHANGED="changed"),
                   "homeassistant.core": NS(callback=lambda f: f)}
        entry = NS(title="Argus 3 Pro", entry_id="test", data={"host":"example"})
        remove = Mock()
        callbacks = []

        def listen(_, callback):
            callbacks.append(callback)
            return remove

        async def offline():
            for _ in range(2):
                callbacks[0](NS(data={"new_state":NS(domain="device_tracker",state="home",attributes={"ip":"example"})}))

        host = NS(get_host_data=AsyncMock(side_effect=[TimeoutError(),None]),logout=AsyncMock(side_effect=offline))
        args = (NS(bus=NS(async_listen=listen)), entry, host, recovery["Connection"](), (OSError,), PermissionError)
        with patch.dict(sys.modules, modules):
            await recovery["initialize"](*args)
            self.assertEqual(host.get_host_data.await_count,2)
            remove.assert_called_once()
            host.get_host_data.side_effect=PermissionError()
            with self.assertRaises(PermissionError):
                await recovery["initialize"](*args)
            self.assertEqual(host.get_host_data.await_count,3)
            host.logout.assert_awaited_once()
