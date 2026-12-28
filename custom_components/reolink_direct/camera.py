"""Baichuan still images."""
import asyncio
from time import monotonic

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
        if stream == "main":
            coordinator.main_cameras[channel] = self
        self.probe_lock = asyncio.Lock()
        if self.host.rtsp_enabled:
            self._attr_supported_features = CameraEntityFeature.STREAM
            self.stream_options["rtsp_transport"] = "tcp"

    async def probe_stream(self):
        """Check two fresh keyframes through the same stream used by the dashboard."""
        if self.probe_lock.locked():
            return {"status": "busy"}
        async with self.probe_lock:
            started = monotonic()
            delays = []
            try:
                async with asyncio.timeout(25):
                    stream = await self.async_create_stream()
                    if stream is None:
                        return {"status": "unavailable"}
                    for _ in range(2):
                        begin = monotonic()
                        frame = await stream.async_get_image(
                            width=320, wait_for_next_keyframe=True
                        )
                        if not frame:
                            return {"status": "empty", "frames": len(delays)}
                        delays.append(round(1000 * (monotonic() - begin)))
            except Exception as exc:
                return {"status": type(exc).__name__, "frames": len(delays)}
            return {"status": "ok", "frames": len(delays), "ms": delays,
                    "elapsed": round(1000 * (monotonic() - started))}

    async def stream_source(self):
        if self.host.rtsp_enabled:
            return await self.host.get_rtsp_stream_source(self.channel, stream=self.quality)

    async def async_camera_image(self, width=None, height=None):
        return await self.coordinator.scanners[self.channel].snapshot(self.quality)
