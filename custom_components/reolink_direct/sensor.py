"""Camera battery, audio and local vision sensors."""
from datetime import UTC, datetime
from typing import ClassVar

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.const import PERCENTAGE, EntityCategory
from homeassistant.core import callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.event import async_call_later

from . import CameraEntity
from .plan import attributes
from .recognition import detection_summary
from .vision_entity import VisionResult


async def async_setup_entry(hass, entry, async_add_entities):
    from .audio import Level

    coordinator = entry.runtime_data
    async_add_entities(
        entity(coordinator, channel, key, None)
        for channel in coordinator.storage_monitors
        for entity, key in ((LastRecording, "last_recording"), (StorageFree, "storage_free"))
    )
    async_add_entities(
        CameraHealth(coordinator, channel, "camera_health", None)
        for channel in coordinator.scanners
    )
    from .power import SOURCES, STATES
    async_add_entities(
        PowerReading(coordinator, ch, key, index, options)
        for ch in coordinator.battery_live
        for key, index, options in [
            ("power_input", 0, SOURCES),
            ("charge_state", 1, ("discharging", "charging", "full", "unknown")),
            ("live_status", None, STATES),
        ]
    )
    async_add_entities(
        PeopleCount(coordinator, channel, "people_count", None)
        for channel in coordinator.scanners
    )
    async_add_entities(
        DetectedObjects(coordinator, channel, "detected_objects", None)
        for channel in coordinator.scanners
    )
    async_add_entities(
        PerspectiveStatus(coordinator, channel, "camera_perspective", None)
        for channel in coordinator.scanners
    )
    async_add_entities(
        ObjectPositions(coordinator, channel, "object_positions", None)
        for channel in coordinator.scanners
    )
    async_add_entities(
        PlanMarkers(coordinator, channel, "plan_markers", None)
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


class LastRecording(CameraEntity, SensorEntity):
    _attr_device_class = SensorDeviceClass.TIMESTAMP

    @property
    def native_value(self):
        return self.coordinator.storage_monitors[self.channel].last_recording


class StorageFree(CameraEntity, SensorEntity):
    _attr_device_class = SensorDeviceClass.DATA_SIZE
    _attr_native_unit_of_measurement = "MB"
    _attr_state_class = SensorStateClass.MEASUREMENT

    @property
    def native_value(self):
        return self.coordinator.storage_monitors[self.channel].storage_free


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
            attributes["effective_interval_s"] = scanner.effective_interval
            attributes["scan_mode"] = "automatic" if scanner.auto_interval else "manual"
        return attributes

    @property
    def native_value(self):
        return self.count


class DetectedObjects(VisionResult, SensorEntity):
    """Readable summary and complete class counts for a single camera channel."""

    @property
    def native_value(self):
        if self.count is None:
            return None
        scanner = self.coordinator.scanners[self.channel]
        return detection_summary(scanner.objects, self.hass.config.language)

    @property
    def extra_state_attributes(self):
        attributes = dict(super().extra_state_attributes or {})
        if self.count is not None:
            counts = dict(self.coordinator.scanners[self.channel].objects)
            attributes.update(counts=counts, total=sum(counts.values()), people=self.count)
        return attributes


class CameraHealth(CameraEntity, SensorEntity):
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_options: ClassVar[list[str]] = ["pending", "ok", "warning", "problem"]

    @property
    def available(self):
        return True

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        signal = self.coordinator.scanners[self.channel].signal
        self.async_on_remove(async_dispatcher_connect(self.hass, signal, self._changed))

    @callback
    def _changed(self, *_):
        self.async_write_ha_state()

    @property
    def native_value(self):
        return self.coordinator.operations[self.channel].status()["state"]


class PerspectiveStatus(CameraEntity, SensorEntity):
    """Report the quality of the current mapping even between object detections."""

    _attr_device_class = SensorDeviceClass.ENUM
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_options: ClassVar[list[str]] = ["matching", "check_required", "unknown"]

    @property
    def room(self):
        return self.coordinator.scanners[self.channel].room

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.async_on_remove(async_dispatcher_connect(
            self.hass, self.room.check_signal, self.async_write_ha_state
        ))

    @property
    def native_value(self):
        return self.room.check.state

    @property
    def extra_state_attributes(self):
        return {**super().extra_state_attributes, "monitoring": self.room.check.reference is not None}


class ObjectPositions(VisionResult, SensorEntity):
    """All local detections from the latest completed scan, grouped by camera."""

    _unrecorded_attributes = frozenset({"positions"})

    @property
    def scanner(self):
        return self.coordinator.scanners[self.channel]

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.async_on_remove(async_dispatcher_connect(
            self.hass, self.scanner.room.signal, self._room_changed
        ))
        self.async_on_remove(async_dispatcher_connect(
            self.hass, self.scanner.room.check_signal, self.async_write_ha_state
        ))

    @callback
    def _room_changed(self):
        if self.count is not None and self.scanner.position_config is not self.scanner.room.config:
            self.async_write_ha_state()

    @property
    def native_value(self):
        return len(self.scanner.positions) if self.count is not None else None

    @property
    def extra_state_attributes(self):
        attributes = dict(super().extra_state_attributes or {})
        if self.count is None:
            return attributes
        scanner = self.scanner
        config = scanner.room.config
        positions = scanner.positions
        if config is not scanner.position_config:
            # Drop coordinates based on a superseded calibration immediately.
            positions = [{**item, "floor": None} for item in positions]
        check = scanner.room.check
        attributes["perspective_status"] = check.state
        attributes["perspective_enabled"] = check.reference is not None
        attributes["floor_position_reliable"] = bool(
            config and config is scanner.position_config
            and scanner.position_verified and check.state == "matching"
        )
        attributes["positions"] = positions
        if config:
            attributes["room"] = config["name"]
            attributes["coordinate_unit"] = "%" if config.get("relative") else "m"
        return attributes


class PlanMarkers(CameraEntity, SensorEntity):
    """Expire on the original capture deadline even if the camera goes offline."""

    _unrecorded_attributes = frozenset({"markers"})
    cancel = None

    @property
    def available(self):
        return True

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.scanner = self.coordinator.scanners[self.channel]
        for signal in (self.scanner.signal, self.scanner.signal + "_plan",
                       self.scanner.room.signal, self.scanner.room.check_signal):
            self.async_on_remove(async_dispatcher_connect(self.hass, signal, self.refresh))
        self.refresh()

    @callback
    def _handle_coordinator_update(self):
        self.refresh()

    @callback
    def refresh(self, *args):
        if self.cancel:
            self.cancel()
        self._attr_extra_state_attributes, delay = attributes(self.scanner, datetime.now(UTC))
        self._attr_extra_state_attributes["calculation_source"] = "local"
        self._attr_native_value = len(self._attr_extra_state_attributes["markers"])
        self.cancel = async_call_later(self.hass, delay, self.refresh) if delay else None
        self.async_write_ha_state()

    async def async_will_remove_from_hass(self):
        if self.cancel:
            self.cancel()
        await super().async_will_remove_from_hass()


class PowerReading(CameraEntity, SensorEntity):
    _attr_device_class = SensorDeviceClass.ENUM

    def __init__(self, coordinator, channel, key, index, options):
        super().__init__(coordinator, channel, key, None)
        self.index = index
        self._attr_options = list(options)

    @property
    def native_value(self):
        live = self.coordinator.battery_live[self.channel]
        return live.status if self.index is None else live.power[self.index]

    @property
    def extra_state_attributes(self):
        if self.index is not None:
            return super().extra_state_attributes
        live = self.coordinator.battery_live[self.channel]
        return {**super().extra_state_attributes, "mode": live.mode, "reserve": live.limit,
                "consecutive_failures": live.failures}
