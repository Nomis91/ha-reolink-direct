"""Opt-in camera jobs. All media and detector access uses the normal channel locks."""
import asyncio
import logging
import os
from base64 import b64decode
from contextlib import suppress
from datetime import datetime
from pathlib import Path
from time import time
from uuid import uuid4

from homeassistant.components import ffmpeg
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util
from reolink_aio.exceptions import ReolinkError

from . import DOMAIN, insights
from .analysis_media import mark, media_file, sample_frames
from .archive import read_archive
from .exclusions import channel_rules, filter_hits
from .plan import attributes
from .protection import configured_masks, protected_preview, protection
from .recognition import OBJECTS, object_key
from .vision import detect

_LOGGER = logging.getLogger(__name__)
MEDIA_ERRORS = (
    HomeAssistantError, ReolinkError, OSError, RuntimeError, ValueError, LookupError,
    TypeError, ArithmeticError, ImportError, asyncio.IncompleteReadError,
)
LABELS = {object_key(i): names for i, names in enumerate(OBJECTS)}


def remember_channels(hass, entry, channels):
    """Retain cleanup keys even when there is no configured floor plan."""
    previous = entry.data.get("room_channels", [])
    known = list(dict.fromkeys([*previous, *channels]))
    if known != previous:
        hass.config_entries.async_update_entry(entry, data={**entry.data, "room_channels": known})


def storage(hass, key):
    return Store(hass, 1, f"{DOMAIN}.operations.{key}", private=True)


def resources():
    """One-minute host load per logical CPU and available RAM on Linux."""
    load = memory = None
    with suppress(AttributeError, OSError):
        load = round(os.getloadavg()[0] / (os.cpu_count() or 1), 2)
    with suppress(OSError, ValueError, KeyError, ZeroDivisionError, IndexError):
        values = {row.split(":")[0]: int(row.split()[1]) for row in
                  Path("/proc/meminfo").read_text(encoding="ascii").splitlines() if row.startswith(("MemTotal:", "MemAvailable:"))}
        memory = round(100 * values["MemAvailable"] / values["MemTotal"], 1)
    return {"load": load, "memory": memory, "busy": (load is not None and load > .85)
            or (memory is not None and memory < 15)}


def phase(hass, stamp=None):
    if stamp is None and (sun := hass.states.get("sun.sun")) and sun.state in ("above_horizon", "below_horizon"):
        return "day" if sun.state == "above_horizon" else "night"
    hour = dt_util.now().hour if stamp is None else datetime.fromtimestamp(stamp, dt_util.now().tzinfo).hour
    return "day" if 6 <= hour < 20 else "night"


async def finish_job(job):
    """Hold shared locks and wait for media writes even if the caller is cancelled."""
    future = asyncio.ensure_future(job)
    try:
        return await asyncio.shield(future)
    except asyncio.CancelledError:
        await asyncio.gather(future, return_exceptions=True)
        raise


class Operations:
    def __init__(self, scanner):
        self.scanner = scanner
        self.coordinator = scanner.coordinator
        self.entry = self.coordinator.config_entry
        self.hass = scanner.hass
        self.channel = scanner.channel
        self.key = scanner.room.key
        self.store = storage(self.hass, self.key)
        self.tracks = self.hass.data.setdefault(DOMAIN + "_tracks", insights.Tracks())
        self.gate = self.hass.data.setdefault(DOMAIN + "_archive_jobs", asyncio.Semaphore(1))
        self.runtime = self.hass.data.setdefault(DOMAIN + "_resources", {})
        self.health = insights.Health()
        self.alert = insights.Alert()
        self.task = self.sender = self.worker = None
        self.edit = asyncio.Lock()
        self.last_active = self.last_retry = self.last_clean = 0
        self.sent_status = self.index_status = "off"
        self.issue = False
        self.sample = None
        self.feedback_seen = set()
        self.closed = False
        self.root = self.hass.config.media_dirs.get("local")
        self.config = dict(insights.DEFAULTS)
        self.data = {}

    async def load(self):
        self.data = await self.store.async_load() or {}
        self.config.update(self.data.get("config", {}))
        self.data["config"] = self.config
        self.history = self.data.setdefault("history", {})
        self.rows = self.data.setdefault("rows", [])
        self.expire()
        if self.data.get("mask") != self.mask:
            self.invalidate()

    @property
    def mask(self):
        return protection(self.entry, self.channel)["revision"]

    @property
    def powered(self):
        feed = self.coordinator.battery_live.get(self.channel)
        return feed.active if feed else True

    def save(self):
        self.store.async_delay_save(lambda: self.data, 5)

    def expire(self):
        self.rows[:] = [row for row in self.rows if row["end"] > time() - 7*86400]

    def invalidate(self):
        self.data["mask"] = self.mask
        for row in self.rows:
            row["thumb"] = None
        self.save()

    def start(self):
        self.task = self.entry.async_create_background_task(self.hass, self.loop(), "Reolink camera health")

    async def cancel(self, *tasks):
        jobs = [job for job in tasks if job and not job.done()]
        for job in jobs:
            job.cancel()
        await asyncio.gather(*jobs, return_exceptions=True)

    async def stop(self):
        self.closed = True
        async with self.edit:
            self.tracks.clear(self.key)
            await self.cancel(self.task, self.worker, self.sender)
            self.repair(False)
            await self.cleanup(True)
            await self.store.async_save(self.data)

    async def masks_changed(self):
        async with self.edit:
            self.invalidate()
            await self.cancel(self.worker, self.sender)
            self.sent_status = "off"
            await self.cleanup(True)

    async def cleanup(self, all_files=False):
        with suppress(OSError):
            await self.hass.async_add_executor_job(media_file, self.root, self.key, None, "jpg", all_files)
        self.last_clean = time()

    def cadence(self, baseline):
        return insights.interval(self.config["profile"], baseline, time()-self.last_active < 90,
                                 self.runtime.get("busy", False), not self.powered)

    def stagger(self):
        if not self.scanner.auto_interval or self.config["profile"] == "off":
            return 0
        group = sorted(cam.room.key for cam in self.scanner.group if cam.interval and cam.room and not cam.closed)
        return min(12, group.index(self.key) * 2) if self.key in group else 0

    def filter(self, hits, light):
        return [hit for hit in hits if hit[1] >= insights.threshold(self.history, object_key(hit[0]), light)]

    def observed(self, jpeg, automatic, light):
        if self.closed:
            return
        positions = self.scanner.positions
        now = time()
        self.sample = {"id": uuid4().hex, "at": now, "phase": light, "positions": positions[:64]}
        self.feedback_seen.clear()
        if positions:
            self.last_active = now
        if not automatic or self.edit.locked():
            return
        self.tracks.update(self.key, self.config, positions, now)
        if self.config["tracking"] and self.scanner.plan_frame:
            info, _ = attributes(self.scanner, dt_util.utcnow())
            if info["floor_position_reliable"]:
                for point in info["markers"]:
                    if track := self.tracks.items.get(point.get("track_id")):
                        track["route"][-1].update(plan=info["plan"], floor=info["floor"],
                                                 u=point["x_pct"], v=point["y_pct"])
        level = self.alert.observe(self.config, now, dt_util.now().strftime("%H:%M"), self.away(),
                                   positions, self.scanner.effective_interval)
        if level and (not self.sender or self.sender.done()):
            self.sender = self.entry.async_create_background_task(
                self.hass, self.notify(self.config, jpeg, positions, level, self.alert.label, int(now), self.mask),
                "Reolink notification",
            )

    def away(self):
        entity = self.config["presence"]
        return not entity or self.hass.states.is_state(entity, "not_home")

    def options(self):
        services = sorted(s for s in self.hass.services.async_services().get("notify", {}) if s.startswith("mobile_app_"))
        people = sorted(self.hass.states.async_entity_ids("person"))
        return services, people

    async def change(self, command, values, cameras):
        async with self.edit:
            if self.closed:
                raise ValueError("conflict")
            await self._change(command, values, cameras)

    async def _change(self, command, values, cameras):
        if not isinstance(values, dict) or values.get("revision") != self.config["revision"]:
            raise ValueError("conflict")
        if command == "save":
            checked = insights.validate(values, set(cameras)-{self.key}, *self.options())
            checked["revision"] = uuid4().hex
            self.config = self.data["config"] = checked
            self.alert = insights.Alert()
            self.tracks.clear(self.key)
            if self.scanner.interval and self.scanner.auto_interval:
                self.scanner.configure(self.scanner.interval)
            if not checked["repairs"]:
                self.repair(False)
            await self.cancel(self.sender, self.worker)
            self.sent_status = self.index_status = "off"
            await self.cleanup(True)
        elif command == "clear":
            await self.cancel(self.worker)
            self.index_status = "off"
            self.rows.clear()
            self.data["cursor"] = int(time())
        elif command == "feedback":
            index, verdict = values.get("index"), values.get("verdict")
            if (not self.sample or values.get("id") != self.sample["id"] or type(index) is not int
                    or not -1 <= index < len(self.sample["positions"]) or (index == -1) != (verdict == "missed")):
                raise ValueError("stale_sample")
            point = self.sample["positions"][index] if index >= 0 else None
            label = point["type"] if point else values.get("label")
            if not isinstance(label, str) or label not in LABELS or (index, label) in self.feedback_seen:
                raise ValueError("invalid_feedback")
            insights.rate(self.history, label, self.sample["phase"], verdict, point)
            self.feedback_seen.add((index, label))
        elif command in ("apply", "reset"):
            group = values.get("group")
            if not isinstance(group, str) or group not in self.history:
                raise ValueError("invalid_feedback")
            row = self.history[group]
            if command == "apply" and values.get("suggestion") != insights.recommend(row):
                raise ValueError("conflict")
            insights.apply(row, command == "reset")
        elif command == "forget":
            self.history.clear()
            self.feedback_seen.clear()
        else:
            raise ValueError("invalid_settings")
        self.save()

    def status(self):
        report = self.health.report(time())
        storage_info = self.coordinator.storage_monitors[self.channel].status()
        info = {k: storage_info[k] for k in ("storage_free", "last_recording", "recording_overdue")}
        wifi = None
        with suppress(AttributeError, KeyError, IndexError, TypeError, ValueError):
            wifi = self.scanner.host.wifi_signal(self.channel)
            if wifi is None and len(self.coordinator.scanners) == 1:
                wifi = self.scanner.host.wifi_signal()
        gaps = [p["at"] for p in self.coordinator.timeline.read(self.channel) if p["state"] == "gap"]
        if info["recording_overdue"] and report["state"] in ("ok", "pending"):
            report["state"] = "warning"
        return {**report, **info, "wifi": wifi, "gap": gaps[0] if gaps else None,
                "interval": self.scanner.effective_interval, "auto": self.scanner.auto_interval,
                "cursor": self.data.get("cursor"), "count": len(self.rows), "index": self.index_status,
                "notify": self.sent_status, "powered": self.powered, "key": self.key}

    def response(self, cameras):
        services, people = self.options()
        return {"config": self.config, "sample": self.sample, "rated": list(self.feedback_seen),
                "services": services, "people": people, "resources": self.runtime,
                "history": {k: {**{field: val for field, val in row.items() if field != "scores"},
                                "suggestion": insights.recommend(row)} for k, row in self.history.items()},
                "tracks": self.tracks.read(time()),
                "health": [sc.operations.status() for _, _, sc in cameras.values()]}

    def repair(self, required):
        if required == self.issue:
            return
        identifier = "health_" + self.key
        if required:
            ir.async_create_issue(self.hass, DOMAIN, identifier, is_fixable=False, severity=ir.IssueSeverity.WARNING,
                                  translation_key="camera_health", config_entry_id=self.entry.entry_id,
                                  translation_placeholders={"camera": self.entry.title, "channel": str(self.channel+1)})
        else:
            ir.async_delete_issue(self.hass, DOMAIN, identifier)
        self.issue = required

    async def loop(self):
        while not self.closed:
            try:
                now = time()
                if now - self.runtime.get("at", 0) > 30:
                    self.runtime["at"] = now
                    self.runtime.update(await self.hass.async_add_executor_job(resources))
                if now - self.last_clean > 60:
                    self.expire()
                    self.tracks.read(now)
                    await self.cleanup()
                bad = self.status()["state"] == "problem"
                self.repair(self.config["repairs"] and bad)
                if self.issue and self.powered and now - self.last_retry > 300:
                    self.last_retry = now
                    await self.coordinator.async_request_refresh()
                if not self.config["index"]:
                    self.index_status = "off"
                elif not self.powered:
                    self.index_status = "power"
                elif self.runtime.get("busy") or self.scanner.busy or self.edit.locked():
                    self.index_status = "waiting"
                elif not self.worker or self.worker.done():
                    self.worker = self.entry.async_create_background_task(
                        self.hass, self.catch_up(), "Reolink local recording analysis")
            except MEDIA_ERRORS as exc:
                _LOGGER.debug("Camera monitoring deferred (%s)", type(exc).__name__)
            await asyncio.sleep(10)

    async def playback(self, stamp, seconds):
        lock = self.coordinator.playback_locks.setdefault(self.channel, asyncio.Lock())
        async with asyncio.timeout(40), self.coordinator.media_gate, lock:
            if not self.powered or self.closed:
                raise ValueError("power")
            return await read_archive(self.scanner.host, self.channel, stamp, "sub", seconds,
                                      ffmpeg.get_ffmpeg_manager(self.hass).binary, dt_util.now().tzinfo)

    async def catch_up(self):
        while self.config["index"] and self.powered and not self.closed:
            await self.analyze()
            if self.index_status != "running":
                return
            await asyncio.sleep(.2)

    async def analyze(self):
        try:
            async with self.gate:
                if self.runtime.get("busy") or self.scanner.busy or self.edit.locked() or not self.powered:
                    self.index_status = "waiting"
                    return
                self.index_status = "running"
                until = int(time()) - 45
                start = max(until-3600, self.data.get("cursor", until-300))
                if until - start < 10:
                    self.index_status = "current"
                    return
                result = await self.playback(start, 0)
                available = [(left, min(right, until)) for left, right in result["files"] if left < until and right > left]
                if not available:
                    self.data["cursor"] = until
                    self.index_status = "empty"
                    self.save()
                    return
                left, right = available[0]
                end = min(left+15, right)
                mask = self.mask
                clip = await self.playback(left, end-left)
                frames = await sample_frames(ffmpeg.get_ffmpeg_manager(self.hass).binary, clip["mp4"])
                model, lock = await self.scanner._model()
                samples = []
                for i, frame in enumerate(frames):
                    if not self.powered or not self.config["index"] or self.closed or self.runtime.get("busy"):
                        self.index_status = "waiting"
                        return
                    stamp = left + i*3
                    if stamp >= end:
                        break
                    async with lock:
                        hits = await finish_job(self.hass.async_add_executor_job(
                            detect, model, frame, range(len(OBJECTS))))
                    hits = filter_hits(hits, channel_rules(self.entry, self.channel)["regions"])
                    labels = {object_key(hit[0]) for hit in self.filter(hits, phase(self.hass, stamp))}
                    if labels:
                        preview, _ = await protected_preview(self.hass, self.entry, self.channel, frame, 192)
                        samples.append((stamp, min(end, stamp+3), labels, preview))
                    await asyncio.sleep(0)
                if mask != self.mask:
                    return
                for sample in samples:
                    insights.append_sample(self.rows, *sample)
                self.data["cursor"] = end
                self.index_status = "current" if end >= until else "running"
                self.save()
        except MEDIA_ERRORS as exc:
            self.index_status = "failed"
            _LOGGER.debug("Recording analysis deferred (%s)", type(exc).__name__)

    async def notify(self, config, jpeg, positions, level, label, stamp, mask):
        path = f"/reolink-direct-rooms?at={stamp}"
        extra = {"url": path, "clickAction": path, "tag": "reolink_" + self.key}
        de = self.hass.config.language.startswith("de")
        subject = LABELS[label][0 if de else 1]
        if level == "urgent":
            extra.update(priority="high", ttl=0, push={"interruption-level": "time-sensitive"})
            subject += " · weiterhin erkannt" if de else " · still detected"
        self.sent_status = "waiting"
        try:
            media = config["media"]
            url = None
            if media == "clip" and self.powered and self.root and not configured_masks(self.entry, self.channel):
                await asyncio.sleep(7)
                with suppress(*MEDIA_ERRORS):
                    clip = await self.playback(stamp-4, 10)
                    if mask == self.mask and not configured_masks(self.entry, self.channel):
                        url = await finish_job(self.hass.async_add_executor_job(
                            media_file, self.root, self.key, b64decode(clip["mp4"]), "mp4"))
                        if url:
                            extra["video"] = url
            if media != "text" and not url and self.root:
                with suppress(OSError, ValueError):
                    image = await self.hass.async_add_executor_job(mark, jpeg, positions)
                    preview, _ = await protected_preview(self.hass, self.entry, self.channel, image, 640)
                    url = await finish_job(self.hass.async_add_executor_job(
                        media_file, self.root, self.key, b64decode(preview)))
                    if url:
                        extra["image"] = url
            if (self.closed or self.config is not config or mask != self.mask or
                    not self.alert.allowed(config, dt_util.now().strftime("%H:%M"), self.away())):
                self.sent_status = "off"
                return
            async with asyncio.timeout(15):
                await self.hass.services.async_call("notify", config["notify"], {
                    "title": self.entry.title, "message": subject, "data": extra,
                }, blocking=True)
            self.sent_status = "sent" if media == "text" or url else "text"
        except MEDIA_ERRORS as exc:
            self.sent_status = "failed"
            _LOGGER.debug("Notification failed (%s)", type(exc).__name__)
