"""Read local recording metadata and host-wide free space without opening video."""
import asyncio
from contextlib import suppress
from datetime import datetime, timedelta, timezone
import logging

_LOGGER = logging.getLogger(__name__)


def free_mb(host):
    """Baichuan synthesizes size=0 even when both remaining-size fields are absent."""
    disks = [disk for disk in host.hdd_info if disk.get("mount") == 1 and disk.get("format") == 1]
    if not disks:
        return None
    total = 0
    for disk in disks:
        size = disk.get("size")
        if (not {"remainSizeG", "remainSizeM"}.intersection(disk)
                or type(size) is not int or not 0 <= size <= disk["capacity"]
                or disk["capacity"] <= 0):
            return None
        total += size
    return total


class StorageMonitor:
    """One bounded metadata search per channel, serialized with archive playback."""

    def __init__(self, coordinator, channel):
        self.coordinator = coordinator
        self.channel = channel
        self.settings = {"mode": "off", "continuous": 15, "event": 1440}
        self.last_recording = self.storage_free = self.checked_at = None
        self.empty_minutes = 0
        self.storage_check = self.recording_check = None
        self._wake = asyncio.Event()
        self._task = None
        self._lock = asyncio.Lock()

    def configure(self, settings):
        mode = settings.get("mode", "off")
        if mode not in ("off", "continuous", "event"):
            raise ValueError("invalid_mode")
        updated = {**self.settings, "mode": mode}
        for key in ("continuous", "event"):
            value = settings.get(key, updated[key])
            if type(value) is not int or not 1 <= value <= 10080:
                raise ValueError("invalid_threshold")
            updated[key] = value
        if updated != self.settings:
            self.settings = updated
            self._wake.set()
            self.coordinator.async_update_listeners()

    @property
    def overdue(self):
        mode = self.settings["mode"]
        if mode == "off" or self.checked_at is None:
            return None
        if self.last_recording is None:
            return True if self.empty_minutes >= self.settings[mode] and self.storage_free is not None else None
        return self.checked_at - self.last_recording > timedelta(minutes=self.settings[mode])

    def status(self):
        return {
            **self.settings,
            "last_recording": self.last_recording.isoformat() if self.last_recording else None,
            "storage_free": self.storage_free,
            "recording_overdue": self.overdue,
            "checked_at": self.checked_at.isoformat() if self.checked_at else None,
            "storage_check": self.storage_check, "recording_check": self.recording_check,
            "recording_source": "camera",
            "storage_source": "camera",
            "warning_source": "local",
        }

    def start(self, entry):
        self._task = entry.async_create_background_task(
            self.coordinator.hass, self._run(), f"Recording metadata {self.channel}"
        )

    async def stop(self):
        if self._task:
            self._task.cancel()
            with suppress(asyncio.CancelledError):
                await self._task
            self._task = None

    async def _run(self):
        battery = self.channel in self.coordinator.battery_live
        while True:
            self._wake.clear()
            mode = self.settings["mode"]
            if battery and mode == "off":
                await self._wake.wait()
                continue
            await self.refresh()
            interval = 900 if battery else 300
            if mode != "off":
                interval = max(900 if battery else 60, min(interval, self.settings[mode] * 30))
            with suppress(TimeoutError):
                await asyncio.wait_for(self._wake.wait(), interval)

    async def _latest(self, now):
        host = self.coordinator.host
        zone = host.timezone()
        if zone is None:
            return None
        end = now.astimezone(zone).replace(tzinfo=None)
        minutes = max(60, self.settings.get(self.settings["mode"], 60))
        start = end - timedelta(minutes=minutes)
        lock = self.coordinator.playback_locks.setdefault(self.channel, asyncio.Lock())
        async with asyncio.timeout(35), self.coordinator.media_gate, lock:
            files = await host.baichuan.search_vod_files(self.channel, start, end, "main")
            # Sparse recordings are common on PIR cameras. Extend only after an empty result.
            if not files and minutes < 1440 and self.last_recording is None:
                start = end - timedelta(days=1)
                files = await host.baichuan.search_vod_files(self.channel, start, end, "main")
                minutes = 1440
        ends = []
        for item in files:
            left = item.start_time.replace(tzinfo=None)
            right = item.end_time.replace(tzinfo=None)
            if left < right <= end and right >= start:
                ends.append(right.replace(tzinfo=zone).astimezone(timezone.utc))
        if not files:
            self.empty_minutes = minutes
            # Keep the last confirmed recording while a successful search shows a gap.
            if self.last_recording and self.last_recording <= now - timedelta(minutes=minutes):
                return self.last_recording
        return max(ends, default=None)

    async def refresh(self):
        """Failed requests must never reuse the library's cached success."""
        if self._lock.locked():
            return
        async with self._lock:
            host = self.coordinator.host
            free = latest = None
            try:
                lock = self.coordinator.playback_locks.setdefault(self.channel, asyncio.Lock())
                async with asyncio.timeout(10), self.coordinator.control_lock, lock:
                    await host.baichuan.GetHddInfo()
                    free = free_mb(host)
                    self.storage_check = "ok" if free is not None else "unknown"
            except Exception as err:
                self.storage_check = type(err).__name__
                _LOGGER.debug("Storage unavailable on channel %s (%s)", self.channel, type(err).__name__)
            now = datetime.now(timezone.utc)
            self.empty_minutes = 0
            try:
                latest = await self._latest(now)
                self.recording_check = "ok" if latest else "empty" if self.empty_minutes else "unknown"
            except Exception as err:
                self.recording_check = type(err).__name__
                _LOGGER.debug("Index unavailable on channel %s (%s)", self.channel, type(err).__name__)
            self.checked_at = now
            self.last_recording = latest
            self.storage_free = free
            self.coordinator.async_update_listeners()
