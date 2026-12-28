"""Use only encoder values reported by the camera."""
from homeassistant.components.select import SelectEntity
from homeassistant.const import EntityCategory
from . import CameraEntity


async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = entry.runtime_data
    async_add_entities(
        LiveMode(coordinator, ch, "live_mode", None)
        for ch, live in coordinator.battery_live.items() if live.supported
    )
    async_add_entities(
        ScanMode(coordinator, ch, "scan_mode", None) for ch in coordinator.scanners
    )
    host = coordinator.host
    entities = []
    for channel in host.channels:
        for stream in ("main", "sub"):
            for key in ("bit_rate", "frame_rate"):
                options = getattr(host, key + "_list")(channel, stream)
                if options:
                    entities.append(Encoder(coordinator, channel, stream, key, options))
    async_add_entities(entities)


class Encoder(CameraEntity, SelectEntity):
    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator, channel, stream, key, options):
        super().__init__(coordinator, channel, f"{stream}_{key}", None)
        self.stream_name = stream
        self.setting = key
        self._attr_options = [str(option) for option in options]

    @property
    def current_option(self):
        value = getattr(self.host, self.setting)(self.channel, self.stream_name)
        return str(value) if value is not None else None

    async def async_select_option(self, option):
        await getattr(self.host, "set_" + self.setting)(self.channel, int(option), self.stream_name)
        self.coordinator.async_set_updated_data(self.host)


class LiveMode(CameraEntity, SelectEntity):
    _attr_entity_category = EntityCategory.CONFIG

    @property
    def options(self):
        from .power import MODES
        return list(MODES)

    @property
    def current_option(self):
        return self.coordinator.battery_live[self.channel].mode

    async def async_select_option(self, option):
        await self.coordinator.battery_live[self.channel].configure(mode=option)


class ScanMode(CameraEntity, SelectEntity):
    """Choose whether processing time can extend this channel's interval."""

    _attr_entity_category = EntityCategory.CONFIG
    _attr_options = ["automatic", "manual"]

    @property
    def current_option(self):
        return "automatic" if self.coordinator.scanners[self.channel].auto_interval else "manual"

    async def async_select_option(self, option):
        from .camera_controls import Catalog
        async with self.coordinator.control_lock:
            await Catalog(self.coordinator, self.channel).configure_mode(option)
