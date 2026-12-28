"""Snapshot results expire independently of camera push signals."""
from homeassistant.core import callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.event import async_call_later
from . import CameraEntity


class VisionResult(CameraEntity):
    count = None
    cancel = None

    @property
    def available(self):
        return super().available and self.count is not None

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        signal = f"{self.coordinator.config_entry.entry_id}_vision_{self.channel}"
        self.async_on_remove(async_dispatcher_connect(self.hass, signal, self.receive))

    @callback
    def receive(self, count):
        if self.cancel:
            self.cancel()
        self.count = count
        interval = self.coordinator.scanners[self.channel].effective_interval
        ttl = max(120, interval + 45)
        self.cancel = async_call_later(self.hass, ttl, self.expire) if count is not None else None
        self.async_write_ha_state()

    @callback
    def expire(self, now):
        self.cancel = None
        self.count = None
        self.async_write_ha_state()

    async def async_will_remove_from_hass(self):
        if self.cancel:
            self.cancel()
        await super().async_will_remove_from_hass()
