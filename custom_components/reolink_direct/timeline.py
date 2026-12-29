"""Bounded event explanations, local to one config entry and its event loop."""
from collections import defaultdict, deque
from datetime import datetime, timezone


class Timeline:
    def __init__(self):
        self.rows = defaultdict(lambda: deque(maxlen=200))
        self.native = defaultdict(dict)
        self.local = set()
        self.counts = {}
        self.gaps = set()

    def read(self, channel):
        return [row.copy() for row in reversed(self.rows.get(channel, ()))]

    def clear(self, channel):
        # Keep current state for the next transition, even after deleting history.
        self.rows.pop(channel, None)
        self.gaps = {key for key in self.gaps if key[0] != channel}

    def _add(self, channel, source, kind, state, reason, *, previous=None,
             active=None, count=None, automatic=None):
        self.rows[channel].append({
            "at": datetime.now(timezone.utc).isoformat(), "source": source,
            "kind": kind, "state": state, "reason": reason, "previous": previous,
            "active": active, "count": count, "automatic": automatic,
        })

    def gap(self, channel, source, error=None, automatic=None):
        key = channel, source, automatic
        if key not in self.gaps:
            self.gaps.add(key)
            reason = "timeout" if isinstance(error, TimeoutError) else "error"
            self._add(channel, source, None, "gap", reason, automatic=automatic)

    def effective(self, channel, kind):
        if kind == "people" and channel in self.local:
            return True
        return self.native[channel].get(kind)

    def report(self, channel, states, source, reason="reported"):
        self.gaps.discard((channel, source, None))
        native = self.native[channel]
        for kind, value in states.items():
            previous = self.effective(channel, kind)
            if value is not True and value is not False:
                value = None
            if native.get(kind) is value and kind in native:
                continue
            native[kind] = value
            active = self.effective(channel, kind)
            if value is None:
                self._add(channel, source, kind, "unknown", "unknown",
                          previous=previous, active=active)
            elif value or previous is True or (previous is None and source != "recording_index"):
                state = "confirmed" if previous and active else "on" if active else "off"
                self._add(channel, source, kind, state, reason,
                          previous=previous, active=active)

    def expire(self, channel, source):
        expired = {kind: False for kind, active in self.native[channel].items() if active}
        if expired:
            self.report(channel, expired, source, "hold_expired")

    def presence(self, channel, present, reason, automatic=None):
        previous = self.effective(channel, "people")
        if present:
            self.local.add(channel)
        elif channel in self.local:
            self.local.remove(channel)
        else:
            return
        active = self.effective(channel, "people")
        if reason == "unknown":
            # The scanner discarded a stale confirmation on failure. Only an
            # independent positive alarm can still establish presence.
            self._add(channel, "local_image", "people", "unknown", reason,
                      previous=previous, active=True if active else None, automatic=automatic)
            return
        state = "confirmed" if active else "off" if active is False else "unknown"
        self._add(channel, "local_image", "people", state, reason,
                  previous=previous, active=active, automatic=automatic)

    def image(self, channel, counts, automatic):
        self.gaps.discard((channel, "local_image", automatic))
        prior = self.counts.get(channel, {})
        for kind in sorted(prior.keys() | counts.keys()):
            count = counts.get(kind, 0)
            if count != prior.get(kind) or not automatic:
                self._add(channel, "local_image", kind, "detected", "image",
                          count=count, automatic=automatic)
        if not counts and (not automatic or channel not in self.counts):
            self._add(channel, "local_image", None, "detected", "image",
                      count=0, automatic=automatic)
        self.counts[channel] = counts.copy()
