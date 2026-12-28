"""Battery reporting."""
from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.const import PERCENTAGE
from . import CameraEntity
from .vision_entity import VisionResult


async def async_setup_entry(hass, entry, async_add_entities):
    from .audio import Level

    coordinator = entry.runtime_data
    async_add_entities(
        PeopleCount(coordinator, channel, "people_count", None)
        for channel in coordinator.scanners
    )
    async_add_entities(
        Level(monitor, channel, "audio_level", None)
        for channel, monitor in coordinator.monitors.items()
    )
    async_add_entities(
        Battery(coordinator, channel, "battery", None)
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
    def extra_state_attributes(self):
        attributes = dict(super().extra_state_attributes or {})
        if self.count is not None:
            scanner = self.coordinator.scanners[self.channel]
            attributes["local_objects"] = dict(scanner.objects)
            attributes["local_performance"] = scanner.performance.status()
        return attributes

    @property
    def native_value(self):
        return self.count
