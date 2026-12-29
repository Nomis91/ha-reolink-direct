"""Exercise the actual credential repair flow with an isolated camera and HA boundary."""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import sys
from types import SimpleNamespace
import unittest
from unittest.mock import AsyncMock, Mock, patch

ROOT = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"


class Flow:
    def __init_subclass__(cls, **kwargs):
        super().__init_subclass__()

    def async_show_form(self, **kwargs):
        return kwargs


class ReauthTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        class InvalidLogin(Exception):
            pass

        self.invalid = InvalidLogin
        self.host = Mock(uid="ABC", channels=[0], get_host_data=AsyncMock(), logout=AsyncMock())
        self.connect = Mock(return_value=self.host)
        selector = SimpleNamespace(SelectSelector=object, SelectSelectorConfig=Mock(),
                                   SelectSelectorMode=Mock(), TextSelector=lambda config: config,
                                   TextSelectorConfig=SimpleNamespace, TextSelectorType=Mock(PASSWORD="password"))
        vol = SimpleNamespace(Schema=lambda fields: fields, Required=lambda name, **kw: (name, kw.get("default")))
        spec = spec_from_file_location("repair.config_flow", ROOT / "config_flow.py")
        module = module_from_spec(spec)
        with patch.dict(sys.modules, {
            "repair": SimpleNamespace(DOMAIN="reolink_direct", connect=self.connect),
            "repair.discovery": SimpleNamespace(discover=AsyncMock()),
            "voluptuous": vol, "homeassistant": SimpleNamespace(config_entries=SimpleNamespace(ConfigFlow=Flow)),
            "homeassistant.components": SimpleNamespace(webhook=Mock()),
            "homeassistant.helpers.selector": selector,
            "reolink_aio.exceptions": SimpleNamespace(CredentialsInvalidError=InvalidLogin, ReolinkError=RuntimeError),
        }):
            spec.loader.exec_module(module)
        self.flow = module.DirectFlow()
        self.entry = SimpleNamespace(title="Hall", data=dict(
            username="admin", password="old", uid="ABC", transport="udp",
            host="192.0.2.1", webhook_id="original", room_channels=[0]))
        self.flow._get_reauth_entry = Mock(return_value=self.entry)
        self.flow.async_update_reload_and_abort = Mock(return_value="done")

    async def test_initial_form_and_retry(self):
        form = await self.flow.async_step_reauth(self.entry.data)
        self.assertEqual(form["step_id"], "reauth_confirm")
        self.assertEqual(form["description_placeholders"], {"name": "Hall"})
        self.assertEqual(form["data_schema"][("password", None)].type, "password")
        self.assertIn(("username", "admin"), form["data_schema"])
        self.connect.assert_not_called()
        for password in ("", "bad"):
            self.host.get_host_data.side_effect = self.invalid()
            form = await self.flow.async_step_reauth_confirm(dict(username="admin", password=password))
            self.assertEqual(form["errors"], {"base": "invalid_auth"})
        self.host.logout.assert_awaited_once()
        self.flow.async_update_reload_and_abort.assert_not_called()

    async def test_device_mismatch_and_network_failure(self):
        for uid, exc in (("XYZ", None), (None, None), ("ABC", TimeoutError())):
            self.host.uid = uid
            self.host.get_host_data.side_effect = exc
            result = await self.flow.async_step_reauth_confirm(dict(username="admin", password="new"))
            self.assertEqual(result["errors"], {"base": "cannot_connect"})
        self.assertEqual(self.host.logout.await_count, 3)
        self.flow.async_update_reload_and_abort.assert_not_called()

    async def test_only_update_verified_credentials_even_if_unchanged(self):
        for credentials in (dict(username="viewer", password=" new "), dict(username="admin", password="old")):
            result = await self.flow.async_step_reauth_confirm({**credentials, "host": "other"})
            self.assertEqual(result, "done")
            self.connect.assert_called_with({**self.entry.data, **credentials})
            self.flow.async_update_reload_and_abort.assert_called_with(
                self.entry, data_updates=credentials, reason="reauth_successful",
                reload_even_if_entry_is_unchanged=True,
            )
        self.assertEqual(self.host.logout.await_count, 2)
