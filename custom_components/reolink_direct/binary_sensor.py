"""Events from the camera."""
from homeassistant.components.binary_sensor import BinarySensorEntity, BinarySensorDeviceClass
from . import CameraEntity
from .vision_entity import VisionResult
from .origin import presence_origin

AI_TYPES = {"people", "vehicle", "dog_cat", "face", "animal"}


async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = entry.runtime_data
    async_add_entities(
        RecordingOverdue(coordinator, channel, "recording_overdue", None)
        for channel in coordinator.storage_monitors
    )
    async_add_entities(
        PowerFlag(coordinator, ch, key, None)
        for ch in coordinator.battery_live
        for key in ("battery_charging", "external_power", "solar_panel", "stream_active")
    )
    async_add_entities(
        Presence(coordinator, channel, "local_person", None)
        for channel in coordinator.scanners
    )
    from .audio import Alert

    entities = []
    for monitor in coordinator.monitors.values():
        for key in monitor.alerts:
            entities.append(Alert(monitor, key, None))
        for word in monitor.words:
            alert = Alert(monitor, "word_" + word, None)
            alert._attr_translation_key = "keyword"
            alert._attr_translation_placeholders = {"word": word}
            entities.append(alert)
    for channel in coordinator.host.channels:
        entities.append(Detection(coordinator, channel, "motion", None))
        for kind in coordinator.host.ai_supported_types(channel):
            entities.append(Detection(coordinator, channel, kind, None if kind in AI_TYPES else kind))
    async_add_entities(entities)


class RecordingOverdue(CameraEntity, BinarySensorEntity):
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    @property
    def is_on(self):
        return self.coordinator.storage_monitors[self.channel].overdue


class Detection(CameraEntity, BinarySensorEntity):
    _attr_device_class = BinarySensorDeviceClass.MOTION

    def __init__(self, coordinator, channel, key, name):
        super().__init__(coordinator, channel, key, name)
        self.kind = key

    @property
    def local_presence(self):
        if self.kind != "people" or not self.coordinator.direct_events:
            return False
        scanner = self.coordinator.scanners.get(self.channel)
        return scanner is not None and scanner.person_expiry is not None

    @property
    def extra_state_attributes(self):
        attributes = dict(super().extra_state_attributes or {})
        if self.coordinator.direct_events:
            attributes["event_source"] = self.coordinator.alarm_source.get(self.channel,"baichuan")
            attributes["event_received"] = self.channel in self.coordinator.last_alarm
            if self.kind == "people":
                native = self.coordinator.event_value(self.channel, self.kind)
                attributes["active_source"] = presence_origin(native, self.local_presence)
                attributes["camera_event"] = native
                attributes["local_presence"] = self.local_presence
                if self.local_presence and not native:
                    attributes["event_source"] = "local_image"
        return attributes

    async def async_update(self):
        if self.coordinator.direct_events:
            await self.coordinator.alarm_index.check(self.channel)
        await super().async_update()

    @property
    def is_on(self):
        return self.local_presence or self.coordinator.event_value(self.channel, self.kind)


class Presence(VisionResult, BinarySensorEntity):
    _attr_device_class = BinarySensorDeviceClass.OCCUPANCY

    @property
    def is_on(self):
        return None if self.count is None else self.count > 0


class PowerFlag(CameraEntity, BinarySensorEntity):
    @property
    def is_on(self):
        live = self.coordinator.battery_live[self.channel]
        source, charge, _ = live.power
        if self.flag == "stream_active":
            return live.active
        if self.flag == "battery_charging":
            return None if charge == "unknown" else charge == "charging"
        if source == "unknown":
            return None
        if self.flag == "solar_panel":
            return None if source == "external" else source == "solar"
        return source != "battery"

    def __init__(self, coordinator, channel, key, name):
        super().__init__(coordinator, channel, key, name)
        self.flag = key
        if key == "battery_charging":
            self._attr_device_class = BinarySensorDeviceClass.BATTERY_CHARGING
