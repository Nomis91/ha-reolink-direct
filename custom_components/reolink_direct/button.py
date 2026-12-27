"""Manual snapshot check independent of the automatic interval."""
from homeassistant.components.button import ButtonEntity

from . import CameraEntity


async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = entry.runtime_data
    async_add_entities(
        Scan(coordinator, channel, "scan_people", None)
        for channel in coordinator.scanners
    )


class Scan(CameraEntity, ButtonEntity):
    async def async_press(self):
        await self.coordinator.scanners[self.channel].scan()
