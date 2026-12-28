"""Schedule independent local snapshot checks per camera channel."""
import asyncio
import logging
from time import monotonic

from homeassistant.core import callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_call_later

from . import DOMAIN
from .vision import load_model, count_people

_LOGGER = logging.getLogger(__name__)


class Scanner:
    def __init__(self, coordinator, channel):
        self.hass = coordinator.hass
        self.host = coordinator.host
        self.channel = channel
        self.signal = f"{coordinator.config_entry.entry_id}_vision_{channel}"
        self.interval = 0
        self.cancel = None
        self.task = None
        self.busy = False
        self.closed = False
        self.room = None

    @callback
    def configure(self, seconds):
        if self.cancel:
            self.cancel()
            self.cancel = None
        self.interval = seconds
        if seconds and not self.busy and not self.closed:
            self.cancel = async_call_later(self.hass, seconds, self.run)

    async def run(self, now):
        self.cancel = None
        if self.closed or not self.interval:
            return
        if self.busy:
            # The preview will reschedule a scan whose deadline fell during inference.
            return
        self.task = asyncio.current_task()
        try:
            await self.scan()
        except HomeAssistantError as exc:
            _LOGGER.warning("Automatische Bildprüfung Kanal %s: %s", self.channel, exc)
        finally:
            self.task = None

    async def _model(self):
        key = DOMAIN + "_vision_session"
        lock = self.hass.data.setdefault(DOMAIN + "_vision_lock", asyncio.Lock())
        if key not in self.hass.data:
            async with lock:
                if key not in self.hass.data:
                    directory = self.hass.config.path(".storage", "reolink_direct_models")
                    self.hass.data[key] = await self.hass.async_add_executor_job(load_model, directory)
        return self.hass.data[key], lock

    async def annotated_frame(self, classes):
        """Read a single frame without publishing sensor or floor plan events."""
        from .vision import preview_boxes

        if self.busy or self.closed:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="scan_busy")
        self.busy = True
        try:
            async with asyncio.timeout(35):
                jpeg = await self.host.get_snapshot(self.channel, stream="main")
            if not jpeg or self.closed:
                raise ValueError("no_frame")
            try:
                model, lock = await self._model()
                async with lock:
                    boxes = await self.hass.async_add_executor_job(
                        preview_boxes, model, jpeg, list(classes)
                    )
            except Exception as exc:
                _LOGGER.debug("Preview detection unavailable: %s", type(exc).__name__)
                # A missing model must never be shown as zero detections.
                boxes = None
            return jpeg, boxes
        finally:
            self.busy = False
            if self.interval and self.cancel is None and not self.closed:
                self.configure(self.interval)

    async def scan(self):
        if self.closed or self.busy:
            raise HomeAssistantError(
                translation_domain=DOMAIN, translation_key="scan_busy",
            )
        self.busy = True
        started = monotonic()
        if self.cancel:
            self.cancel()
            self.cancel = None
        try:
            model, lock = await self._model()
            async with asyncio.timeout(35):
                jpeg = await self.host.get_snapshot(self.channel, stream="main")
            if not jpeg:
                raise HomeAssistantError(
                    translation_domain=DOMAIN, translation_key="no_frame",
                )
            async with lock:
                config = self.room.config if self.room else None
                if config:
                    from .vision import detect
                    hits = await self.hass.async_add_executor_job(
                        detect, model, jpeg, set(config["classes"]) | {0}
                    )
                    count = sum(kind == 0 for kind, *_ in hits)
                    if self.room.config is config and not self.closed:
                        await self.room.publish(hits)
                else:
                    count = await self.hass.async_add_executor_job(count_people, model, jpeg)
        except Exception as exc:
            if self.room and self.room.config:
                await self.room.publish()
            async_dispatcher_send(self.hass, self.signal, None)
            raise HomeAssistantError(
                translation_domain=DOMAIN, translation_key="scan_failed",
                translation_placeholders={"reason": type(exc).__name__},
            ) from exc
        else:
            if not self.closed:
                async_dispatcher_send(self.hass, self.signal, count)
        finally:
            self.busy = False
            if self.interval and not self.closed:
                # Skip missed deadlines instead of queueing more battery wake-ups.
                delay = max(10, self.interval - (monotonic() - started))
                self.cancel = async_call_later(self.hass, delay, self.run)

    async def stop(self):
        self.closed = True
        self.configure(0)
        if self.task:
            self.task.cancel()
            await asyncio.gather(self.task, return_exceptions=True)
