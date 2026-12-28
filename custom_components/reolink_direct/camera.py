"""Baichuan still images."""
from homeassistant.components.camera import Camera, CameraEntityFeature
from . import CameraEntity


async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = entry.runtime_data
    async_add_entities(
        DirectCamera(coordinator, channel, stream)
        for channel in coordinator.host.channels
        for stream in ("sub", "main")
    )


class DirectCamera(CameraEntity, Camera):
    def __init__(self, coordinator, channel, stream):
        Camera.__init__(self)
        CameraEntity.__init__(self, coordinator, channel, stream, None)
        self.quality = stream
        if self.host.rtsp_enabled:
            self._attr_supported_features = CameraEntityFeature.STREAM

    async def stream_source(self):
        if self.host.rtsp_enabled:
            return await self.host.get_rtsp_stream_source(self.channel, stream=self.quality)

    async def async_camera_image(self, width=None, height=None):
        return await self.coordinator.scanners[self.channel].snapshot(self.quality)
