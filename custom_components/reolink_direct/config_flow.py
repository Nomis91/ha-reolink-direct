"""Local setup."""
from ipaddress import IPv4Address, IPv4Network

import voluptuous as vol
from homeassistant import config_entries
from homeassistant.components import webhook
from homeassistant.helpers.selector import (
    SelectSelector, SelectSelectorConfig, SelectSelectorMode,
    TextSelector, TextSelectorConfig, TextSelectorType,
)
from reolink_aio.exceptions import CredentialsInvalidError, ReolinkError

from . import DOMAIN, connect
from .discovery import discover

LAN = tuple(map(IPv4Network, ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")))


class DirectFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1
    cameras = None

    async def async_step_user(self, user_input=None):
        if self.cameras is None:
            try:
                self.cameras = await discover(self.hass)
            except (OSError, TimeoutError, ReolinkError):
                self.cameras = {}
        entries = {item.entry_id: item for item in self._async_current_entries()}
        errors = {}
        if user_input is not None:
            uid = user_input.get("camera") or user_input.get("uid", "").strip()
            uid = uid.upper()
            address = self.cameras.get(uid) or user_input.get("host", "").strip()
            try:
                ip = IPv4Address(address)
                if not uid or not any(ip in network for network in LAN):
                    raise ValueError
            except ValueError:
                errors["base"] = "invalid_host"
            else:
                await self.async_set_unique_id(uid)
                self._abort_if_unique_id_configured()
                source = entries.get(user_input.get("credentials"))
                auth = source.data if source else user_input
                if not auth.get("password"):
                    errors["base"] = "invalid_auth"
                else:
                    data = {"transport": user_input["transport"], "host": str(ip), "uid": uid, "username": auth["username"],
                            "password": auth["password"], "webhook_id": webhook.async_generate_id()}
                    error, title = await self._validate_connection(data)
                    if error:
                        errors["base"] = error
                    else:
                        return self.async_create_entry(title=title, data=data)

        fields = {}
        if self.cameras:
            fields[vol.Optional("camera")] = vol.In({uid: f"{ip} ({uid})" for uid, ip in self.cameras.items()})
        fields.update(self._transport("auto"))
        fields[vol.Optional("host")] = str
        fields[vol.Optional("uid")] = str
        if entries:
            fields[vol.Optional("credentials")] = vol.In({key: value.title for key, value in entries.items()})
        fields[vol.Required("username", default="admin")] = str
        fields[vol.Optional("password")] = TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD))
        return self.async_show_form(step_id="user", data_schema=vol.Schema(fields), errors=errors)

    @staticmethod
    def _transport(default):
        selector = SelectSelector(
            SelectSelectorConfig(options=["auto", "tcp", "udp"], translation_key="transport", mode=SelectSelectorMode.DROPDOWN)
        )
        return {vol.Required("transport", default=default): selector}

    @staticmethod
    async def _validate_connection(data):
        host = connect(data)
        try:
            await host.get_host_data()
            if not host.channels or host.uid.upper() != data["uid"]:
                return "cannot_connect", None
            return None, host.camera_name(host.channels[0]) or data["host"]
        except CredentialsInvalidError:
            return "invalid_auth", None
        except (ReolinkError, OSError, TimeoutError):
            return "cannot_connect", None
        finally:
            await host.logout()

    async def async_step_reconfigure(self, user_input=None):
        """Keep the original camera identity, options and webhook on connection changes."""
        entry = self._get_reconfigure_entry()
        data = entry.data
        errors = {}
        if user_input is not None:
            try:
                ip = IPv4Address(user_input["host"].strip())
                if not any(ip in network for network in LAN):
                    raise ValueError
            except ValueError:
                errors["base"] = "invalid_host"
            else:
                changes = {**user_input, "host": str(ip)}
                if not changes.get("password"):
                    changes.pop("password", None)
                error, _ = await self._validate_connection({**data, **changes})
                if not error:
                    return self.async_update_reload_and_abort(entry, data_updates=changes)
                errors["base"] = error

        fields = self._transport(data.get("transport", "auto"))
        fields[vol.Required("host", default=data["host"])] = str
        fields[vol.Required("username", default=data["username"])] = str
        fields[vol.Optional("password")] = TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD))
        return self.async_show_form(step_id="reconfigure", data_schema=vol.Schema(fields), errors=errors)
