"""Schedule independent local snapshot checks per camera channel."""
import asyncio
import logging
from time import monotonic

from homeassistant.core import callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_call_later

from . import DOMAIN
from .recognition import OBJECTS, Performance, object_positions, summarize
from .vision import detect, load_model

_LOGGER = logging.getLogger(__name__)


class Scanner:
    def __init__(self, coordinator, channel):
        self.coordinator = coordinator
        self.person_expiry = None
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
        self.alarm_index = None
        self.performance = Performance()
        self.objects = {}
        self.positions = []
        self.position_config = None

    @callback
    def configure(self, seconds):
        if self.cancel:
            self.cancel()
            self.cancel = None
        self.interval = seconds
        if not seconds:
            self.update_presence(False)
        if seconds and not self.busy and not self.closed:
            self.cancel = async_call_later(self.hass, seconds, self.run)

    @callback
    def update_presence(self, present):
        """Bridge sleeping camera events only while a scheduled result is fresh."""
        was_present = self.person_expiry is not None
        if self.person_expiry is not None:
            self.person_expiry()
            self.person_expiry = None
        if present and self.interval and self.alarm_index is not None and not self.closed:
            ttl = max(120, self.interval + 45)
            self.person_expiry = async_call_later(self.hass, ttl, self.expire_presence)
        if not self.closed and was_present != (self.person_expiry is not None):
            self.coordinator.async_update_listeners()

    @callback
    def expire_presence(self, now):
        self.person_expiry = None
        if not self.closed:
            self.coordinator.async_update_listeners()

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

    async def annotated_frame(self, local=True, read_events=None):
        """Read a single frame without publishing sensor or floor plan events."""
        if self.busy or self.closed:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="scan_busy")
        self.busy = True
        started = monotonic()
        try:
            async with asyncio.timeout(35):
                jpeg = await self.host.get_snapshot(self.channel, stream="main")
            if not jpeg or self.closed:
                raise ValueError("no_frame")
            # Capture the event state before waiting for model loading or other channels.
            events = read_events() if read_events else None
            if not local:
                return jpeg, None, events
            from .vision import preview_boxes

            received = begin = monotonic()
            try:
                model, lock = await self._model()
                async with lock:
                    begin = monotonic()
                    boxes = await self.hass.async_add_executor_job(
                        preview_boxes, model, jpeg, range(len(OBJECTS))
                    )
                self.performance.record(started, received, begin, monotonic())
            except Exception as exc:
                self.performance.record(started, received, begin, monotonic(), failed=True)
                _LOGGER.debug("Preview detection unavailable: %s", type(exc).__name__)
                boxes = None
            return jpeg, boxes, events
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
            async with asyncio.timeout(35):
                jpeg = await self.host.get_snapshot(self.channel, stream="main")
            if not jpeg:
                raise HomeAssistantError(
                    translation_domain=DOMAIN, translation_key="no_frame",
                )
            received = begin = monotonic()
            try:
                model, lock = await self._model()
                async with lock:
                    begin = monotonic()
                    hits = await self.hass.async_add_executor_job(
                        detect, model, jpeg, range(len(OBJECTS))
                    )
            except Exception:
                self.performance.record(started, received, begin, monotonic(), failed=True)
                raise
            self.performance.record(started, received, begin, monotonic())
            self.objects = summarize(hits)
            count = self.objects.get("person", 0)
            config = self.room.config if self.room else None
            points = await self.room.publish(hits) if config and not self.closed else None
            self.positions = object_positions(hits, points)
            self.position_config = config
        except Exception as exc:
            self.update_presence(False)
            self.objects = {}
            self.positions = []
            self.position_config = None
            if self.room and self.room.config:
                await self.room.publish()
            async_dispatcher_send(self.hass, self.signal, None)
            raise HomeAssistantError(
                translation_domain=DOMAIN, translation_key="scan_failed",
                translation_placeholders={"reason": type(exc).__name__},
            ) from exc
        else:
            if not self.closed:
                self.update_presence(count > 0)
                async_dispatcher_send(self.hass, self.signal, count)
            if self.alarm_index is not None and not self.closed:
                await self.alarm_index.check(self.channel)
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
