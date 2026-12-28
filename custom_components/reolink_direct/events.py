"""Native Baichuan recording index fallback for battery channels without webhooks."""
import asyncio
from datetime import datetime, timedelta
from time import monotonic

TRIGGERS = {"MOTION": "motion", "PERSON": "people", "VEHICLE": "vehicle",
            "ANIMAL": "dog_cat", "FACE": "face", "PACKAGE": "package"}


async def read_index(host, channel, seconds, *, file_only=False):
    """Use event metadata, falling back to the older recording type flags."""
    from reolink_aio.typings import VOD_trigger
    from reolink_aio.exceptions import ReolinkError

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
            except (ReolinkError, NotImplementedError, AttributeError, TimeoutError):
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
    """Check recordings only during existing wake-ups. Never replay old events."""

    def __init__(self, owner):
        self.owner = owner
        self.last = {}
        self.locks = {}
        self.seen = {}
        self.files_only = set()
        self.diagnostic = {}

    async def check(self, channel, *, diagnostic=False):
        owner = self.owner
        if not owner.direct_events:
            return {"status": "push"}
        lock = self.locks.setdefault(channel, asyncio.Lock())
        if lock.locked() or monotonic() - self.last.get(channel, -1000) < 15:
            return self.diagnostic.get(channel, {"status": "busy"})
        async with lock:
            self.last[channel] = monotonic()
            previous = owner.last_alarm.get(channel)
            # A sleeping camera can miss the initial subscription at startup.
            await owner.request_events()
            began = monotonic()
            try:
                recent, method, count = await read_index(
                    owner.host, channel, 3600 if diagnostic else 75,
                    file_only=channel in self.files_only,
                )
                if method == "files":
                    self.files_only.add(channel)
            except Exception as exc:
                result = {"status": "failed", "error": type(exc).__name__}
            else:
                result = {"status": "ok", "seconds_ago": recent, "index": method, "count": count}
                if owner.last_alarm.get(channel) is previous:
                    self.apply(channel, recent, monotonic()-began)
            self.diagnostic[channel] = result
            return result

    def apply(self, channel, recent, elapsed):
        owner = self.owner
        keys = {"motion", *owner.host.ai_supported_types(channel)}
        if not recent or not any(k in keys for k in recent):
            return
        now = monotonic()
        states = dict.fromkeys(keys,False)
        for kind, age in recent.items():
            if kind not in keys:
                continue
            happened = now - age - elapsed
            if happened <= self.seen.get((channel, kind), -1e20) + 2:
                continue
            self.seen[channel, kind] = happened
            if age + elapsed < 30:
                states[kind] = True
        if any(states.values()):
            owner.store_alarm(channel, states, "recording_index")
        elif channel not in owner.last_alarm:
            # There is a genuine older event, but it may not be replayed as a new pulse.
            owner.store_alarm(channel, states, "recording_index")
