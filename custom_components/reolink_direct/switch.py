"""Camera settings."""
from homeassistant.components.switch import SwitchEntity
from homeassistant.const import EntityCategory
from . import CameraEntity

SETTINGS = {
    "PIR": ("PIR-Sensor", "pir_enabled", "set_pir"),
    "ir_lights": ("Infrarotlicht", "ir_enabled", "set_ir_lights"),
    "power_led": ("Status-LED", "status_led_enabled", "set_status_led"),
}


async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = entry.runtime_data
    async_add_entities(
        Setting(coordinator, channel, key, label)
        for channel in coordinator.host.channels
        for key, (label, _, _) in SETTINGS.items()
        if coordinator.host.supported(channel, key)
    )


class Setting(CameraEntity, SwitchEntity):
    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator, channel, key, name):
        super().__init__(coordinator, channel, key, name)
        _, getter, setter = SETTINGS[key]
        self.read_setting = getattr(self.host, getter)
        self.write_setting = getattr(self.host, setter)

    @property
    def is_on(self):
        return self.read_setting(self.channel)

    async def _set(self, enabled):
        await self.write_setting(self.channel, enabled)
        self.coordinator.async_set_updated_data(self.host)

    async def async_turn_on(self, **kwargs):
        await self._set(True)

    async def async_turn_off(self, **kwargs):
        await self._set(False)
