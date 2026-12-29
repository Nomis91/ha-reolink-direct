"""One private floor plan per channel for native Home Assistant picture cards."""
from homeassistant.components.image import ImageEntity
from homeassistant.core import callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.event import async_call_later
from . import CameraEntity
from .floor import setup_hint
from homeassistant.util import dt as dt_util


async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities(Plan(entry.runtime_data, channel) for channel in entry.runtime_data.scanners)


class Plan(CameraEntity, ImageEntity):
    _attr_content_type = "image/png"
    _attr_icon = "mdi:floor-plan"
    _attr_unrecorded_attributes = frozenset({"positions", "zones"})
    cancel = None

    def __init__(self, coordinator, channel):
        ImageEntity.__init__(self, coordinator.hass)
        CameraEntity.__init__(self, coordinator, channel, "room_plan", None)
        self.scanner = coordinator.scanners[channel]
        self.room = self.scanner.room
        self.initialized_at = dt_util.utcnow()

    @property
    def image_last_updated(self):
        return self.room.updated or self.initialized_at

    async def async_image(self):
        if self.room.config is None:
            return await self.hass.async_add_executor_job(setup_hint, self.hass.config.language)
        return self.room.png

    @property
    def extra_state_attributes(self):
        cfg = self.room.config
        if not cfg:
            return {**super().extra_state_attributes, "calibrated": False}
        hits = self.room.results
        zones = {z["name"]: [h["type"] for h in hits if z["name"] in h["zones"]]
                 for z in cfg["zones"]} if hits is not None else None
        relative = cfg.get("relative", False)
        return {**super().extra_state_attributes, "calibrated": True, "room": cfg["name"],
                "coordinate_unit": "%" if relative else "m",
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
            self.cancel = async_call_later(self.hass, max(120, self.scanner.effective_interval+45), self.expire)
        self.async_write_ha_state()

    async def expire(self, now):
        self.cancel = None
        await self.room.publish()

    async def async_will_remove_from_hass(self):
        if self.cancel:
            self.cancel()
        await super().async_will_remove_from_hass()
