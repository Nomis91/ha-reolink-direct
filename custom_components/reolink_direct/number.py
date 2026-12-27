"""PIR sensitivity."""
from homeassistant.components.number import NumberEntity
from homeassistant.const import EntityCategory
from . import CameraEntity


async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = entry.runtime_data
    async_add_entities(
        AISensitivity(coordinator, channel, kind)
        for channel in coordinator.host.channels
        if coordinator.host.supported(channel, "ai_sensitivity")
        for kind in coordinator.host.ai_supported_types(channel)
    )
    async_add_entities(
        Sensitivity(coordinator, channel, "sensitivity", "PIR-Empfindlichkeit")
        for channel in coordinator.host.channels
        if coordinator.host.supported(channel, "PIR_sensitivity")
    )


class Sensitivity(CameraEntity, NumberEntity):
    _attr_entity_category = EntityCategory.CONFIG
    _attr_native_min_value = 1
    _attr_native_max_value = 100
    _attr_native_step = 1

    @property
    def native_value(self):
        return self.host.pir_sensitivity(self.channel) or None

    async def async_set_native_value(self, value):
        await self.host.set_pir(self.channel, sensitivity=int(value))
        self.coordinator.async_set_updated_data(self.host)


class AISensitivity(Sensitivity):
    def __init__(self, coordinator, channel, kind):
        super().__init__(coordinator, channel, f"ai_{kind}", f"KI-Empfindlichkeit {kind}")
        self.kind = kind

    @property
    def native_value(self):
        return self.host.ai_sensitivity(self.channel, self.kind)

    async def async_set_native_value(self, value):
        await self.host.set_ai_sensitivity(self.channel, int(value), self.kind)
        self.coordinator.async_set_updated_data(self.host)
