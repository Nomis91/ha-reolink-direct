"""Explicit snapshot request for local person detection."""
import asyncio
from homeassistant.components.button import ButtonEntity
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_send
from . import CameraEntity, DOMAIN
from .vision import load_model, count_people


async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = entry.runtime_data
    async_add_entities(
        Scan(coordinator, channel, "scan_people", "Personen jetzt prüfen")
        for channel in coordinator.host.channels if coordinator.direct_events
    )


class Scan(CameraEntity, ButtonEntity):
    _attr_icon = "mdi:account-search"

    async def async_press(self):
        lock = self.hass.data.setdefault(DOMAIN + "_vision_lock", asyncio.Lock())
        signal = f"{self.coordinator.config_entry.entry_id}_vision_{self.channel}"
        async with lock:
            try:
                key = DOMAIN + "_vision_session"
                if key not in self.hass.data:
                    directory = self.hass.config.path(".storage", "reolink_direct_models")
                    self.hass.data[key] = await self.hass.async_add_executor_job(load_model, directory)
                async with asyncio.timeout(35):
                    jpeg = await self.host.get_snapshot(self.channel, stream="main")
                if not jpeg:
                    raise HomeAssistantError("Kein Kamerabild empfangen")
                count = await self.hass.async_add_executor_job(count_people, self.hass.data[key], jpeg)
            except Exception as exc:
                async_dispatcher_send(self.hass, signal, None)
                raise HomeAssistantError(f"Bildprüfung fehlgeschlagen ({type(exc).__name__})") from exc
            async_dispatcher_send(self.hass, signal, count)
