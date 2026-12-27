"""Local setup."""
from ipaddress import IPv4Address, IPv4Network

import voluptuous as vol
from homeassistant import config_entries
from homeassistant.components import webhook
from homeassistant.helpers.selector import TextSelector, TextSelectorConfig, TextSelectorType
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
                    host = connect(data)
                    try:
                        await host.get_host_data()
                        if not host.channels or host.uid.upper() != uid:
                            errors["base"] = "cannot_connect"
                        else:
                            return self.async_create_entry(title=host.camera_name(host.channels[0]) or address, data=data)
                    except CredentialsInvalidError:
                        errors["base"] = "invalid_auth"
                    except (ReolinkError, OSError, TimeoutError):
                        errors["base"] = "cannot_connect"
                    finally:
                        await host.logout()

        fields = {}
        if self.cameras:
            fields[vol.Optional("camera")] = vol.In({uid: f"{ip} ({uid})" for uid, ip in self.cameras.items()})
        fields[vol.Required("transport", default="auto")] = vol.In(["auto", "tcp", "udp"])
        fields[vol.Optional("host")] = str
        fields[vol.Optional("uid")] = str
        if entries:
            fields[vol.Optional("credentials")] = vol.In({key: value.title for key, value in entries.items()})
        fields[vol.Required("username", default="admin")] = str
        fields[vol.Optional("password")] = TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD))
        return self.async_show_form(step_id="user", data_schema=vol.Schema(fields), errors=errors)
