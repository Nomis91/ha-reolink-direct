"""Camera sensitivity controls."""
from homeassistant.exceptions import HomeAssistantError
from reolink_aio.exceptions import NotSupportedError
from homeassistant.components.number import NumberEntity
from homeassistant.const import EntityCategory
from . import CameraEntity


def has_ai_setting(host, channel, kind):
    """The public getter returns zero for both missing and real zero settings."""
    # The library checks this same cache before allowing writes.
    settings = getattr(host, "_ai_alarm_settings", {}).get(channel, {}).get(kind)
    return (
        host.supported(channel, f"ai_{kind}")
        and isinstance(settings, dict)
        and settings.get("sensitivity") is not None
    )


async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = entry.runtime_data
    async_add_entities(
        AISensitivity(coordinator, channel, kind)
        for channel in coordinator.host.channels
        if coordinator.host.supported(channel, "ai_sensitivity")
        for kind in coordinator.host.ai_supported_types(channel)
        if has_ai_setting(coordinator.host, channel, kind)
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
    _attr_native_min_value = 0

    @property
    def available(self):
        return super().available and has_ai_setting(self.host, self.channel, self.kind)

    def __init__(self, coordinator, channel, kind):
        super().__init__(coordinator, channel, f"ai_{kind}", f"KI-Empfindlichkeit {kind}")
        self.kind = kind

    @property
    def native_value(self):
        if not has_ai_setting(self.host, self.channel, self.kind):
            return None
        return self.host.ai_sensitivity(self.channel, self.kind)

    async def async_set_native_value(self, value):
        if not self.available:
            raise HomeAssistantError("KI-Empfindlichkeit ist für diese Erkennungsart nicht verfügbar.")
        try:
            await self.host.set_ai_sensitivity(self.channel, int(value), self.kind)
        except NotSupportedError as err:
            raise HomeAssistantError("Kamera unterstützt diese KI-Einstellung nicht.") from err
        self.coordinator.async_set_updated_data(self.host)
