"""Native Baichuan recording index fallback for battery channels without webhooks."""
import asyncio
from datetime import datetime, timedelta
from time import monotonic

TRIGGERS = {"MOTION": "motion", "PERSON": "people", "VEHICLE": "vehicle",
            "ANIMAL": "dog_cat", "FACE": "face", "PACKAGE": "package"}


async def read_index(host, channel, seconds, *, file_only=False):
    """Use event metadata, falling back to the older recording type flags."""
    from reolink_aio.exceptions import CredentialsInvalidError, ReolinkError
    from reolink_aio.typings import VOD_trigger

    now = host.time() or datetime.now(host.timezone())
    now = now.replace(tzinfo=None)
    start = now - timedelta(seconds=seconds)
    source = "events"
    count = 0
    seen = {}

    def record(kind, item):
        age = (now - item.start_time.replace(tzinfo=None)).total_seconds()
        if 0 <= age < seconds:
            seen[kind] = min(age, seen.get(kind, seconds))

    async with asyncio.timeout(22):
        if not file_only:
            try:
                async with asyncio.timeout(7):
                    _, groups = await host.baichuan.search_vod_type(channel, start, now)
            except CredentialsInvalidError:
                raise
            except (ReolinkError, NotImplementedError, AttributeError, TimeoutError, ValueError, OSError):
                file_only = True
            else:
                for flag, kind in TRIGGERS.items():
                    for item in groups.get(getattr(VOD_trigger, flag, None), ()):
                        record(kind, item)
        if file_only or not seen:
            source = "files" if file_only else "fallback"
            items = await host.baichuan.search_vod_files(channel, start, now)
            count = len(items)
            for item in items:
                flags = item.triggers
                for flag, kind in TRIGGERS.items():
                    if flags & getattr(VOD_trigger, flag, VOD_trigger.NONE):
                        record(kind, item)
    return seen, source, count


class AlarmIndex:
    """Monitor native recording triggers independently of image detection."""

    def __init__(self, owner, link=None):
        self.owner = owner
        self.link = link
        self.last = {}
        self.locks = {}
        self.seen = {}
        self.retry_after = {}
        self.diagnostic = {}
        self.watchers = {}
        self.automatic = {}

    def status(self, channel):
        """Read the background monitor without opening a camera connection."""
        task = self.watchers.get(channel)
        result = self.automatic.get(channel, {})
        return {"running": task is not None and not task.done(), **result}

    def uses_recordings(self, channel):
        """A standalone Argus 3 Pro without webhooks cannot acknowledge push command 31."""
        host = self.owner.host
        model = str(host.camera_model(channel) or host.model or "").lower()
        return self.owner.direct_events and "argus 3 pro" in model

    def start(self, entry):
        """Use a separate schedule only on standalone Argus 3 Pro without webhooks."""
        host = self.owner.host
        if not self.owner.direct_events:
            return
        for channel in host.channels:
            if self.uses_recordings(channel) and channel not in self.watchers:
                self.watchers[channel] = entry.async_create_background_task(
                    self.owner.hass, self.watch(channel), f"Argus events {channel}"
                )

    async def stop(self):
        tasks = list(self.watchers.values())
        self.watchers.clear()
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)

    async def watch(self, channel):
        """Start immediately, serialize requests and back off on connection failures."""
        failures = 0
        while True:
            started = monotonic()
            try:
                result = await self.check(channel)
                failed = result["status"] == "failed"
                error = result.get("error")
            except Exception as exc:
                failed = True
                error = type(exc).__name__
            failures = min(failures + 1, 4) if failed else 0
            interval = min(10 * 2**failures, 120)
            self.automatic[channel] = {
                "checks": self.automatic.get(channel, {}).get("checks", 0) + 1,
                "interval": interval,
                "error": error,
                "index": None if failed else result.get("index"),
                "count": None if failed else result.get("count"),
                "query_ms": None if failed else result.get("query_ms"),
                "replay_trigger": None if failed else result.get("replay_trigger"),
                "seconds_ago": {} if failed else result.get("seconds_ago", {}),
            }
            if self.link and (self.link.failure or "").startswith("auth_"):
                return
            delay = max(1, interval - (monotonic() - started))
            if failed and self.link and (self.link.failure or "").startswith("events_"):
                if await self.link.wait(delay):
                    self.last.pop(channel, None)
            else:
                await asyncio.sleep(delay)


    async def check(self, channel, *, diagnostic=False):
        owner = self.owner
        if not owner.direct_events:
            return {"status": "push"}
        if self.link and self.link.failure:
            if self.link.failure.startswith("auth_"):
                return {"status": "failed", "error": "CredentialsInvalidError"}
            if (not diagnostic and channel in self.watchers and self.link.retry
                    and self.link.failure.startswith("events_")):
                # A concurrent snapshot must respect the monitor's retry delay.
                return self.diagnostic.get(channel, {"status": "busy"})
        lock = self.locks.setdefault(channel, asyncio.Lock())
        interval = 9 if channel in self.watchers else 15
        if not diagnostic and (lock.locked() or monotonic() - self.last.get(channel, -1000) < interval):
            return self.diagnostic.get(channel, {"status": "busy"})
        async with lock:
            self.last[channel] = monotonic()
            previous = owner.last_alarm.get(channel)
            # Other battery models may accept a direct subscription after wake-up.
            if not self.uses_recordings(channel):
                await owner.request_events()
            began = monotonic()
            try:
                # Establish idle from genuine older recordings after restart.
                initial = self.uses_recordings(channel) and channel not in self.diagnostic and not diagnostic
                supports_index = owner.host.supported(None, "replay_trigger")
                file_only = not supports_index or began < self.retry_after.get(channel, 0)
                recent, method, count = await read_index(
                    owner.host, channel, 86400 if initial and file_only else 3600 if diagnostic or initial else 75,
                    file_only=file_only,
                )
                if method == "files" and not file_only:
                    self.retry_after[channel] = monotonic() + 300
            except Exception as exc:
                if self.link:
                    from reolink_aio.exceptions import (
                        CredentialsInvalidError,
                        ReolinkConnectionError,
                    )

                    if isinstance(exc, CredentialsInvalidError):
                        self.link.failed("auth", exc)
                        if owner.config_entry.state.value != "loaded":
                            raise
                        owner.config_entry.async_start_reauth(owner.hass)
                    elif isinstance(exc, (TimeoutError, OSError, ReolinkConnectionError)):
                        self.link.failed("events", exc)
                if timeline := getattr(owner, "timeline", None):
                    timeline.gap(channel, "recording_index", exc)
                result = {"status": "failed", "error": type(exc).__name__}
            else:
                if self.link:
                    self.link.success()
                if timeline := getattr(owner, "timeline", None):
                    timeline.report(channel, {}, "recording_index")
                result = {"status": "ok", "seconds_ago": recent, "index": method, "count": count,
                          "replay_trigger": bool(supports_index), "query_ms": round(1000 * (monotonic()-began))}
                current = owner.last_alarm.get(channel)
                if current is previous or (current and any(current[1].values())):
                    self.apply(channel, recent, monotonic() - began)
                else:
                    # A direct clear arrived during the search. Consume matching files once.
                    for kind, age in recent.items():
                        self.seen[channel, kind] = began - age
            self.diagnostic[channel] = result
            return result

    def apply(self, channel, recent, elapsed):
        owner = self.owner
        keys = {"motion", *owner.host.ai_supported_types(channel)}
        if "dog_cat" in recent and "dog_cat" not in keys and "animal" in keys:
            recent = {**recent, "animal": recent["dog_cat"]}
        if not recent or not any(k in keys for k in recent):
            return
        now = monotonic()
        previous = owner.last_alarm.get(channel)
        states = dict.fromkeys(keys, False)
        # Motion can precede a person classification. Suppress only the same active class.
        active = previous[1] if previous and now - previous[0] < 30 else {}
        for kind, age in recent.items():
            if kind not in keys:
                continue
            happened = now - age - elapsed
            if happened <= self.seen.get((channel, kind), -1e20) + 2:
                continue
            self.seen[channel, kind] = happened
            if age + elapsed < 30 and not active.get(kind):
                states[kind] = True
        if any(states.values()):
            for kind, value in active.items():
                if value is True:
                    states[kind] = True
            owner.store_alarm(channel, states, "recording_index")
        elif channel not in owner.last_alarm:
            # There is a genuine older event, but it may not be replayed as a new pulse.
            owner.store_alarm(channel, states, "recording_index")
