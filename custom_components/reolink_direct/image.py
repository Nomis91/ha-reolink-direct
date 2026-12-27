"""One private floor plan per channel for native Home Assistant picture cards."""
from homeassistant.components.image import ImageEntity
from homeassistant.core import callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.event import async_call_later
from . import CameraEntity


async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities(Plan(entry.runtime_data, channel) for channel in entry.runtime_data.scanners)


class Plan(CameraEntity, ImageEntity):
    _attr_content_type = "image/png"
    _attr_icon = "mdi:floor-plan"
    _attr_unrecorded_attributes = frozenset({"positions", "zones"})
    cancel = None

    def __init__(self, coordinator, channel):
        ImageEntity.__init__(self, coordinator.hass)
        CameraEntity.__init__(self, coordinator, channel, "room_plan", "Grundriss")
        self.scanner = coordinator.scanners[channel]
        self.room = self.scanner.room

    @property
    def available(self):
        return super().available and self.room.png is not None

    @property
    def image_last_updated(self):
        return self.room.updated

    async def async_image(self):
        return self.room.png

    @property
    def extra_state_attributes(self):
        cfg = self.room.config
        if not cfg:
            return {}
        hits = self.room.results
        zones = {z["name"]: [h["type"] for h in hits if z["name"] in h["zones"]]
                 for z in cfg["zones"]} if hits is not None else None
        relative = cfg.get("relative", False)
        return {"room": cfg["name"], "coordinate_unit": "%" if relative else "m",
                "width_m": None if relative else cfg["width"], "depth_m": None if relative else cfg["depth"],
                "positions": hits, "zones": zones}

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.async_on_remove(async_dispatcher_connect(self.hass, self.room.signal, self.changed))

    @callback
    def changed(self):
        if self.cancel:
            self.cancel()
        self.cancel = None
        if self.room.results is not None:
            self.cancel = async_call_later(self.hass, max(120, self.scanner.interval+45), self.expire)
        self.async_write_ha_state()

    async def expire(self, now):
        self.cancel = None
        await self.room.publish()

    async def async_will_remove_from_hass(self):
        if self.cancel:
            self.cancel()
        await super().async_will_remove_from_hass()
