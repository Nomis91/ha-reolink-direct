"""Battery reporting."""
from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.const import PERCENTAGE
from . import CameraEntity
from .vision_entity import VisionResult


async def async_setup_entry(hass, entry, async_add_entities):
    from .audio import Level

    coordinator = entry.runtime_data
    if coordinator.direct_events:
        async_add_entities(
            PeopleCount(coordinator, channel, "people_count", "Personen im Bild")
            for channel in coordinator.host.channels
        )
    async_add_entities(
        Level(monitor, channel, "audio_level", "Audiopegel")
        for channel, monitor in coordinator.monitors.items()
    )
    async_add_entities(
        Battery(coordinator, channel, "battery", "Akku")
        for channel in coordinator.host.channels if coordinator.host.supported(channel, "battery")
    )


class Battery(CameraEntity, SensorEntity):
    _attr_device_class = SensorDeviceClass.BATTERY
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT

    @property
    def native_value(self):
        return self.host.battery_percentage(self.channel)



class PeopleCount(VisionResult, SensorEntity):
    @property
    def native_value(self):
        return self.count
