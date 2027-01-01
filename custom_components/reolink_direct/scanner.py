"""Schedule independent local snapshot checks per camera channel."""
import asyncio
import logging
from datetime import UTC, datetime
from math import ceil
from time import monotonic, time

from homeassistant.core import callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_call_later
from reolink_aio.exceptions import CredentialsInvalidError, ReolinkError

from . import DOMAIN
from .exclusions import channel_rules, filter_hits
from .recognition import OBJECTS, Performance, object_key, object_positions, summarize
from .tripwire import CrossingTracker, channel_line
from .vision import detect, load_model

_LOGGER = logging.getLogger(__name__)


class Scanner:
    def __init__(self, coordinator, channel):
        self.coordinator = coordinator
        self.timeline = getattr(coordinator, "timeline", None)
        self.person_expiry = None
        self.hass = coordinator.hass
        self.host = coordinator.host
        self.channel = channel
        self.signal = f"{coordinator.config_entry.entry_id}_vision_{channel}"
        self.interval = 0
        options = getattr(coordinator.config_entry, "options", {})
        self.auto_interval = options.get("scan_modes", {}).get(str(channel), "automatic") == "automatic"
        self.group = self.hass.data.setdefault(DOMAIN + "_scan_group", set())
        self.group.add(self)
        self.duration = None
        self.compute = None
        self.cancel = None
        self.task = None
        self.busy = False
        self.idle = asyncio.Event()
        self.idle.set()
        self.snapshot_lock = asyncio.Lock()
        self.pending_frames = {}
        self.closed = False
        self.room = None
        self.alarm_index = None
        self.performance = Performance()
        self.objects = {}
        self.plan_frame = None
        self.plan_failed = False
        self.positions = []
        self.position_config = None
        self.position_verified = False
        self.crossings = CrossingTracker()
        self.last_capture = None
        self.last_interval = None
        self.operations = None

    @property
    def effective_interval(self):
        """Start-to-start target, respecting the user's minimum and shared model capacity."""
        if not self.interval or not self.auto_interval:
            return self.interval
        # The model runs serially. Avoid adding the queue twice to the full cycle.
        load = sum(cam.compute or 0 for cam in self.group if cam.interval and not cam.closed)
        minimum = max(self.interval, ceil(max(self.duration or 0, load) + 10))
        return self.operations.cadence(minimum) if self.operations else minimum

    def observe(self, seconds, analysis):
        """Follow increases immediately and ease back toward shorter cycles."""
        def smooth(old, new):
            return new if old is None or new >= old else 0.75 * old + 0.25 * new

        self.duration = smooth(self.duration, seconds)
        self.compute = smooth(self.compute, analysis)

    @callback
    def configure(self, seconds):
        if self.cancel:
            self.cancel()
            self.cancel = None
        self.interval = seconds
        self.crossings.reset()
        if not seconds:
            self.update_presence(False, reason="disabled")
        if seconds and not self.busy and not self.closed:
            offset = self.operations.stagger() if self.operations else 0
            self.cancel = async_call_later(self.hass, self.effective_interval + offset, self.run)

    @callback
    def update_presence(self, present, *, reason="image", automatic=None):
        """Bridge sleeping camera events only while a scheduled result is fresh."""
        was_present = self.person_expiry is not None
        if self.person_expiry is not None:
            self.person_expiry()
            self.person_expiry = None
        if present and self.interval and self.alarm_index is not None and not self.closed:
            ttl = max(120, self.effective_interval + 45)
            self.person_expiry = async_call_later(self.hass, ttl, self.expire_presence)
        if self.timeline and not self.closed:
            self.timeline.presence(self.channel, self.person_expiry is not None, reason, automatic)
        if not self.closed and was_present != (self.person_expiry is not None):
            self.coordinator.async_update_listeners()

    @callback
    def expire_presence(self, now):
        self.person_expiry = None
        if not self.closed:
            if self.timeline:
                self.timeline.presence(self.channel, False, "hold_expired")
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
            await self.scan(automatic=True)
        except HomeAssistantError as exc:
            _LOGGER.warning("Automatische BildprÃƒÂ¼fung Kanal %s: %s", self.channel, exc)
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

    async def snapshot(self, stream="main", *, automatic=False):
        """Serialize reads per channel and share a frame with overlapping callers."""
        if self.closed:
            return None
        async with asyncio.timeout(70 if automatic else 35):
            pending = self.pending_frames.get(stream)
            if pending is not None:
                return await asyncio.shield(pending)
            pending = asyncio.get_running_loop().create_future()
            self.pending_frames[stream] = pending
            try:
                image = await self._timed_snapshot(stream, automatic)
                if image and stream == "main" and self.room and getattr(self.room, "check", None):
                    await self.room.compare(image, self.host, self.channel)
            except asyncio.CancelledError:
                pending.cancel()
                raise
            except Exception as exc:
                pending.set_exception(exc)
                pending.exception()  # The initiating caller raises directly.
                raise
            else:
                pending.set_result(image)
                return image
            finally:
                self.pending_frames.pop(stream, None)

    async def _timed_snapshot(self, stream, automatic):
        """Keep alarm searches and battery wake-ups off the same channel during a read."""
        started = acquired = monotonic()
        index = self.alarm_index
        lock = self.snapshot_lock
        if index is not None and hasattr(index, "locks"):
            lock = index.locks.setdefault(self.channel, lock)
        attempts = 0
        error = image = None
        try:
            async with lock:
                acquired = monotonic()
                for attempt in range(2):
                    if self.closed:
                        return None
                    attempts += 1
                    try:
                        # Give the next wake-up its own deadline even when the first stalls.
                        async with asyncio.timeout(33 if automatic else 17):
                            image = await self.host.get_snapshot(self.channel, stream=stream)
                    except CredentialsInvalidError:
                        raise
                    except (ReolinkError, OSError, TimeoutError) as exc:
                        if attempt or self.closed:
                            raise
                        _LOGGER.debug("Retrying image on channel %s (%s)", self.channel, type(exc).__name__)
                    else:
                        if image or self.closed:
                            return None if self.closed else image
                        if attempt:
                            error = "no_frame"
                            return None
                    await asyncio.sleep(1)
        except asyncio.CancelledError:
            error = "interrupted" if attempts else "queue_interrupted"
            raise
        except Exception as exc:
            error = type(exc).__name__
            raise
        finally:
            ended = monotonic()
            if not attempts:
                acquired = ended
            if not self.closed:
                self.performance.capture(ended-started, attempts, error, stream, acquired-started)
                if self.operations:
                    self.operations.health.capture(time(), ended-started, error, image)

    async def measure_load(self):
        """Use the production detector without publishing results or changing timers."""
        if self.closed:
            raise RuntimeError("unloaded")
        started = monotonic()
        # A regular check may share this frame. Let its capture finish on stop.
        capture = asyncio.create_task(self.snapshot())
        try:
            jpeg = await asyncio.shield(capture)
        except asyncio.CancelledError:
            await asyncio.gather(capture, return_exceptions=True)
            raise
        received = monotonic()
        if not jpeg or self.closed:
            raise ValueError("no_frame")
        model, lock = await self._model()
        await lock.acquire()
        try:
            if self.closed:
                raise RuntimeError("unloaded")
            begin = monotonic()
            future = asyncio.ensure_future(self.hass.async_add_executor_job(detect, model, jpeg, range(len(OBJECTS))))
            try:
                await asyncio.shield(future)
            except asyncio.CancelledError:
                # A running executor job cannot be terminated. Keep the model exclusive.
                await asyncio.gather(future, return_exceptions=True)
                raise
            end = monotonic()
        finally:
            lock.release()
        return {
            "capture": round(received - started, 3), "wait": round(begin - received, 3),
            "analysis": round(end - begin, 3), "total": round(end - started, 3),
        }

    async def annotated_frame(self, local=True, read_events=None, stream="main"):
        """Read a single frame without publishing sensor or floor plan events."""
        if self.busy and not self.closed:
            async with asyncio.timeout(55):
                await self.idle.wait()
        if self.busy or self.closed:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="scan_busy")
        self.busy = True
        self.idle.clear()
        started = monotonic()
        try:
            jpeg = await self.snapshot(stream)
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
                        preview_boxes, model, jpeg, range(len(OBJECTS)), True
                    )
                self.performance.record(started, received, begin, monotonic())
            except (HomeAssistantError, ReolinkError, OSError, ValueError, RuntimeError, LookupError,
                    TypeError, ArithmeticError, ImportError) as exc:
                self.performance.record(started, received, begin, monotonic(), failed=True)
                _LOGGER.debug("Preview detection unavailable: %s", type(exc).__name__)
                boxes = None
            return jpeg, boxes, events
        finally:
            self.busy = False
            self.idle.set()
            if self.interval and self.cancel is None and not self.closed:
                self.configure(self.interval)

    def _line_events(self, config, hits, received, captured_at):
        entry = self.coordinator.config_entry
        if channel_line(entry, self.channel)["revision"] != config["revision"]:
            self.crossings.reset()
            return
        for kind, direction in self.crossings.observe(config, hits, received):
            line = config["line"]
            start, end = ("side_a", "side_b") if direction == "a_to_b" else ("side_b", "side_a")
            self.hass.bus.async_fire(f"{DOMAIN}_line_crossed", {
                "entry_id": entry.entry_id,
                "camera": entry.title,
                "channel": self.channel,
                "line": line["name"],
                "direction": direction,
                "from_side": line[start],
                "to_side": line[end],
                "object_class": object_key(kind),
                "timestamp": captured_at.isoformat(),
            })

    async def scan(self, *, automatic=False):
        if self.closed or self.busy:
            raise HomeAssistantError(
                translation_domain=DOMAIN, translation_key="scan_busy",
            )
        self.busy = True
        self.idle.clear()
        started = monotonic()
        crossing = channel_line(self.coordinator.config_entry, self.channel)
        if self.cancel:
            self.cancel()
            self.cancel = None
        try:
            try:
                jpeg = await self.snapshot(automatic=automatic)
            except CredentialsInvalidError:
                raise
            except (ReolinkError, OSError) as exc:
                if not automatic:
                    raise
                if self.timeline and not self.closed:
                    self.timeline.gap(self.channel, "local_image", exc, automatic)
                jpeg = None
                reason = type(exc).__name__
            else:
                reason = "no_frame"
                if not jpeg and automatic and self.timeline and not self.closed:
                    self.timeline.gap(self.channel, "local_image", automatic=automatic)
            if not jpeg and automatic:
                if self.plan_frame and not self.closed:
                    self.plan_failed = True
                    async_dispatcher_send(self.hass, self.signal + "_plan")
                self.crossings.reset()
                # Leave the original expiry timers running. A failed read is not an empty image.
                if not self.closed:
                    _LOGGER.warning(
                        "Automatic snapshot failed for %s channel %s (%s)",
                        self.coordinator.config_entry.title, self.channel, reason,
                    )
                return
            if not jpeg:
                raise HomeAssistantError(
                    translation_domain=DOMAIN, translation_key="no_frame",
                )
            received = begin = monotonic()
            captured_at = datetime.now(UTC)
            # A preview or a new calibration can arrive while inference is queued.
            config = self.room.config if self.room else None
            check = getattr(self.room, "check", None)
            verified = bool(check and check.state == "matching")
            if self.last_capture is not None:
                self.last_interval = round(received - self.last_capture, 2)
            self.last_capture = received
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
            finished = monotonic()
            self.performance.record(started, received, begin, finished)
            self.observe(finished - started, finished - begin)
            regions = channel_rules(self.coordinator.config_entry, self.channel)["regions"]
            if regions:
                hits = filter_hits(hits, regions)
            if self.operations:
                from .operations import phase
                light = phase(self.hass)
                hits = self.operations.filter(hits, light)
            self.objects = summarize(hits)
            count = self.objects.get("person", 0)
            points = None
            if config and not self.closed and config is self.room.config:
                points = await self.room.publish(hits, expected=config)
            self.positions = object_positions(hits, points)
            self.position_config = config
            self.position_verified = verified
            self.plan_frame = (config, captured_at, self.positions, verified) if config else None
            self.plan_failed = False
            if self.operations:
                try:
                    self.operations.observed(jpeg, automatic, light)
                except (HomeAssistantError, ReolinkError, OSError, ValueError, RuntimeError,
                        LookupError, TypeError, ArithmeticError) as exc:
                    _LOGGER.warning("Optional camera processing failed (%s)", type(exc).__name__)
        except Exception as exc:
            self.plan_failed = True
            if self.plan_frame and not self.closed:
                async_dispatcher_send(self.hass, self.signal + "_plan")
            self.crossings.reset()
            if self.timeline and not self.closed:
                self.timeline.gap(self.channel, "local_image", exc, automatic)
            self.update_presence(False, reason="unknown", automatic=automatic)
            self.objects = {}
            self.positions = []
            self.position_config = None
            self.position_verified = False
            if self.room and self.room.config:
                await self.room.publish()
            async_dispatcher_send(self.hass, self.signal, None)
            raise HomeAssistantError(
                translation_domain=DOMAIN, translation_key="scan_failed",
                translation_placeholders={"reason": type(exc).__name__},
            ) from exc
        else:
            if not self.closed:
                if self.timeline:
                    self.timeline.image(self.channel, self.objects, automatic)
                self._line_events(crossing, hits, received, captured_at)
                self.update_presence(count > 0, automatic=automatic)
                async_dispatcher_send(self.hass, self.signal, count)
            if self.alarm_index is not None and not self.closed:
                await self.alarm_index.check(self.channel)
        finally:
            self.busy = False
            self.idle.set()
            if self.interval and not self.closed:
                # Skip missed deadlines instead of queueing more battery wake-ups.
                delay = max(10, self.effective_interval - (monotonic() - started))
                self.cancel = async_call_later(self.hass, delay, self.run)

    async def stop(self):
        self.closed = True
        self.group.discard(self)
        if hasattr(self, "card_motion"):
            await self.card_motion.close()
        self.idle.set()
        self.configure(0)
        if self.task:
            self.task.cancel()
            await asyncio.gather(self.task, return_exceptions=True)
