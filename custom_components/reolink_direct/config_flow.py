"""Local setup."""
from ipaddress import IPv4Address, IPv4Network

import voluptuous as vol
from homeassistant import config_entries
from homeassistant.core import callback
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

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return AudioOptions()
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
        fields[vol.Required("transport", default="auto")] = SelectSelector(
            SelectSelectorConfig(options=["auto", "tcp", "udp"], translation_key="transport", mode=SelectSelectorMode.DROPDOWN)
        )
        fields[vol.Optional("host")] = str
        fields[vol.Optional("uid")] = str
        if entries:
            fields[vol.Optional("credentials")] = vol.In({key: value.title for key, value in entries.items()})
        fields[vol.Required("username", default="admin")] = str
        fields[vol.Optional("password")] = TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD))
        return self.async_show_form(step_id="user", data_schema=vol.Schema(fields), errors=errors)


class AudioOptions(config_entries.OptionsFlow):
    """Configure sound and speech independently for each camera."""

    async def async_step_init(self, user_input=None):
        from homeassistant.helpers import entity_registry as er

        options = self.config_entry.options
        registry = er.async_get(self.hass)
        engines = {
            state.entity_id: state.name for state in self.hass.states.async_all("stt")
            if (record := registry.async_get(state.entity_id)) and record.platform == "wyoming"
        }
        errors = {}
        if user_input is not None:
            if not user_input["listen"]:
                return self.async_create_entry(title="", data={"listen": False})
            words = list(dict.fromkeys(
                term.strip().casefold() for term in user_input.get("words", "").split(",")
                if term.strip()
            ))
            if words and user_input.get("engine") not in engines:
                errors["base"] = "missing_engine"
            elif len(words) > 20 or any(len(word) > 60 or not any(c.isalnum() for c in word) for word in words):
                errors["base"] = "invalid_words"
            elif not self.config_entry.runtime_data.host.rtsp_enabled:
                errors["base"] = "no_rtsp"
            else:
                return self.async_create_entry(title="", data={**user_input, "words": words})

        fields = {
            vol.Required("listen", default=options.get("listen", False)): bool,
            vol.Required("threshold", default=options.get("threshold", -18)): vol.All(vol.Coerce(int), vol.Range(min=-60, max=-1)),
            vol.Required("duration", default=options.get("duration", 4)): vol.All(vol.Coerce(int), vol.Range(min=1, max=30)),
            vol.Optional("words", default=", ".join(options.get("words", []))): str,
            vol.Required("language", default=options.get("language", "de")): SelectSelector(
                SelectSelectorConfig(options=["de", "en", "fr", "it", "es"], translation_key="speech_language", mode=SelectSelectorMode.DROPDOWN)
            ),
        }
        if engines:
            field = vol.Optional("engine", default=options["engine"]) if options.get("engine") in engines else vol.Optional("engine")
            fields[field] = vol.In(engines)
        return self.async_show_form(step_id="init", data_schema=vol.Schema(fields), errors=errors)
