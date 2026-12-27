"""Use only encoder values reported by the camera."""
from homeassistant.components.select import SelectEntity
from homeassistant.const import EntityCategory
from . import CameraEntity


async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = entry.runtime_data
    host = coordinator.host
    entities = []
    for channel in host.channels:
        for stream in ("main", "sub"):
            for key, label in (("bit_rate", "Bitrate"), ("frame_rate", "Bildrate")):
                options = getattr(host, key + "_list")(channel, stream)
                if options:
                    entities.append(Encoder(coordinator, channel, stream, key, label, options))
    async_add_entities(entities)


class Encoder(CameraEntity, SelectEntity):
    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator, channel, stream, key, label, options):
        super().__init__(coordinator, channel, f"{stream}_{key}", f"{stream.title()} {label}")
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
