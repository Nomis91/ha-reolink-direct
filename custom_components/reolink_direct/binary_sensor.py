"""Events from the camera."""
from time import monotonic
from homeassistant.components.binary_sensor import BinarySensorEntity, BinarySensorDeviceClass
from . import CameraEntity
from .vision_entity import VisionResult

LABELS = {"people": "Person", "vehicle": "Fahrzeug", "dog_cat": "Tier", "face": "Gesicht"}


async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = entry.runtime_data
    if coordinator.direct_events:
        async_add_entities(
            Presence(coordinator, channel, "local_person", "Person im Bild")
            for channel in coordinator.host.channels
        )
    from .audio import Alert

    entities = []
    for monitor in coordinator.monitors.values():
        entities.append(Alert(monitor, "noise", "Geräusch"))
        entities.append(Alert(monitor, "call", "Lauter Ruf (Pegel)"))
        for word in monitor.words:
            entities.append(Alert(monitor, "word_" + word, "Wort " + word))
    for channel in coordinator.host.channels:
        entities.append(Detection(coordinator, channel, "motion", "Bewegung"))
        for kind in coordinator.host.ai_supported_types(channel):
            entities.append(Detection(coordinator, channel, kind, LABELS.get(kind, kind)))
    async_add_entities(entities)


class Detection(CameraEntity, BinarySensorEntity):
    _attr_device_class = BinarySensorDeviceClass.MOTION

    def __init__(self, coordinator, channel, key, name):
        super().__init__(coordinator, channel, key, name)
        self.kind = key

    @property
    def available(self):
        if self.coordinator.direct_events:
            received = self.coordinator.last_alarm.get(self.channel)
            if received is None or monotonic() - received >= 30:
                return False
        return super().available

    async def async_update(self):
        if self.coordinator.direct_events:
            await self.coordinator.request_events()
        await super().async_update()

    @property
    def is_on(self):
        if self.kind == "motion":
            return self.host.motion_detected(self.channel)
        return self.host.ai_detected(self.kind, self.channel)




class Presence(VisionResult, BinarySensorEntity):
    _attr_device_class = BinarySensorDeviceClass.OCCUPANCY

    @property
    def is_on(self):
        return None if self.count is None else self.count > 0
