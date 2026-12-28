"""Camera sensitivity controls."""
from homeassistant.exceptions import HomeAssistantError
from reolink_aio.exceptions import NotSupportedError
from homeassistant.components.number import NumberEntity, NumberMode, RestoreNumber
from homeassistant.const import UnitOfTime
from homeassistant.const import EntityCategory
from . import DOMAIN, CameraEntity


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
        Reserve(coordinator, ch, "battery_reserve", None)
        for ch, live in coordinator.battery_live.items() if live.supported
    )
    async_add_entities(
        Interval(coordinator, channel, "people_interval", None)
        for channel in coordinator.scanners
    )
    async_add_entities(
        AISensitivity(coordinator, channel, kind)
        for channel in coordinator.host.channels
        if coordinator.host.supported(channel, "ai_sensitivity")
        for kind in coordinator.host.ai_supported_types(channel)
        if has_ai_setting(coordinator.host, channel, kind)
    )
    async_add_entities(
        Sensitivity(coordinator, channel, "sensitivity", None)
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
        super().__init__(coordinator, channel, f"ai_{kind}", None)
        if kind not in {"people", "vehicle", "dog_cat", "face", "animal"}:
            self._attr_translation_key = "ai_other"
            self._attr_translation_placeholders = {"kind": kind}
        self.kind = kind

    @property
    def native_value(self):
        if not has_ai_setting(self.host, self.channel, self.kind):
            return None
        return self.host.ai_sensitivity(self.channel, self.kind)

    async def async_set_native_value(self, value):
        if not self.available:
            raise HomeAssistantError(
                translation_domain=DOMAIN, translation_key="ai_unavailable",
            )
        try:
            await self.host.set_ai_sensitivity(self.channel, int(value), self.kind)
        except NotSupportedError as err:
            raise HomeAssistantError(
                translation_domain=DOMAIN, translation_key="ai_unsupported",
            ) from err
        self.coordinator.async_set_updated_data(self.host)


class Interval(CameraEntity, RestoreNumber):
    """One persistent schedule per camera, even for multi-channel recorders."""

    _attr_entity_category = EntityCategory.CONFIG
    _attr_native_unit_of_measurement = UnitOfTime.SECONDS
    _attr_native_min_value = 0
    _attr_native_max_value = 86400
    _attr_native_step = 10
    _attr_mode = NumberMode.BOX
    @property
    def native_value(self):
        return self.coordinator.scanners[self.channel].interval

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        if str(self.channel) in self.coordinator.config_entry.options.get("scan_intervals", {}):
            return
        previous = await self.async_get_last_number_data()
        if previous is not None and previous.native_value is not None:
            self.coordinator.scanners[self.channel].configure(int(previous.native_value))

    async def async_set_native_value(self, value):
        if not 0 <= value <= 86400 or value % 10:
            raise HomeAssistantError(
                translation_domain=DOMAIN, translation_key="invalid_interval",
            )
        from .camera_controls import Catalog

        await Catalog(self.coordinator, self.channel).configure_interval(int(value))
        self.async_write_ha_state()


class Reserve(CameraEntity, NumberEntity):
    _attr_entity_category = EntityCategory.CONFIG
    _attr_native_min_value = 5
    _attr_native_max_value = 95
    _attr_native_step = 1
    _attr_native_unit_of_measurement = "%"

    @property
    def native_value(self):
        return self.coordinator.battery_live[self.channel].limit

    async def async_set_native_value(self, value):
        if not 5 <= value <= 95 or value != int(value):
            raise ValueError("invalid_limit")
        await self.coordinator.battery_live[self.channel].configure(limit=int(value))
