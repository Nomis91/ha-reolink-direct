"""Bounded local statistics and policies. All input timestamps are epoch seconds."""
import re
from collections import Counter, deque
from hashlib import blake2s
from math import ceil, hypot
from uuid import uuid4

DEFAULTS = {
    "profile": "off", "index": False, "tracking": False, "targets": [], "window": 90,
    "repairs": False, "notify": "", "presence": "", "media": "text",
    "quiet_from": "00:00", "quiet_to": "00:00", "duration": 30, "cooldown": 180,
    "kinds": ["people"], "revision": "",
}
KINDS = ("people", "vehicle", "animal", "object")


def kind(label):
    if label == "person":
        return "people"
    if label in ("car", "truck", "bus", "bicycle", "motorcycle", "train", "boat", "airplane"):
        return "vehicle"
    if label in ("cat", "dog", "bird", "horse", "sheep", "cow", "elephant", "bear", "zebra", "giraffe"):
        return "animal"
    return "object"


def validate(values, targets, services, presence):
    if not isinstance(values, dict) or set(values) != set(DEFAULTS):
        raise ValueError("invalid_settings")
    for field, value in values.items():
        if type(value) is not type(DEFAULTS[field]):
            raise ValueError("invalid_settings")
    for field, options in (("targets", targets), ("kinds", KINDS)):
        items = values[field]
        if (len(items) > min(64, len(options)) or any(not isinstance(i, str) or i not in options for i in items)
                or len(set(items)) != len(items)):
            raise ValueError("invalid_settings")
    if (values["profile"] not in ("off", "eco", "balanced", "performance")
            or values["media"] not in ("text", "image", "clip")
            or (values["notify"] and (values["notify"] not in services or not values["notify"].startswith("mobile_app_")))
            or (values["presence"] and values["presence"] not in presence)
            or not values["kinds"] or not 10 <= values["window"] <= 600
            or not 10 <= values["duration"] <= 3600 or not 30 <= values["cooldown"] <= 86400
            or any(not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", values[k]) for k in ("quiet_from", "quiet_to"))):
        raise ValueError("invalid_settings")
    return values.copy()


def interval(profile, minimum, active, stressed, battery):
    if profile == "off":
        return minimum
    scale = {"performance": 1, "balanced": 1.4, "eco": 2.5}[profile]
    if active:
        scale = max(1, scale * .6)
    if stressed:
        scale *= 1.5 if active else 2
    if battery:
        scale *= 2
    return ceil(minimum * scale)


class Alert:
    """One initial notification and one escalation per continuous sighting."""

    def __init__(self):
        self.last = self.sent = float("-inf")
        self.since = None
        self.escalated = False
        self.label = None

    @staticmethod
    def allowed(config, clock, away):
        start, end = config["quiet_from"], config["quiet_to"]
        quiet = (start <= clock < end) if start <= end else (clock >= start or clock < end)
        return bool(config["notify"] and away and not quiet)

    def observe(self, config, now, clock, away, positions, cadence):
        labels = [p["type"] for p in positions if kind(p["type"]) in config["kinds"]]
        if self.label not in labels or now - self.last > max(30, cadence * 1.75):
            self.since = None
        if not labels or not self.allowed(config, clock, away):
            self.since = None
            return None
        self.last = now
        if self.since is None:
            if now - self.sent < config["cooldown"]:
                return None
            self.label = labels[0]
            self.sent = self.since = now
            self.escalated = False
            return "normal"
        if not self.escalated and now - self.since >= config["duration"]:
            self.escalated = True
            self.sent = now
            return "urgent"
        return None


class Health:
    """Rolling five-minute counters. No picture content is retained."""

    def __init__(self):
        self.buckets = deque(maxlen=288)
        self.down = False
        self.failures = 0
        self.last_frame = self.fingerprint = self.since = None
        self.same = 0

    def _bucket(self, now):
        start = int(now // 300) * 300
        if not self.buckets or self.buckets[-1][0] != start:
            self.buckets.append((start, Counter()))
        return self.buckets[-1][1]

    def connection(self, now, success):
        if not success and not self.down:
            self._bucket(now)["outages"] += 1
        self.down = not success

    def capture(self, now, seconds, error, data):
        if error in ("interrupted", "queue_interrupted"):
            return
        stats = self._bucket(now)
        stats["total"] += 1
        if error or not data:
            self.failures += 1
            stats["errors"] += 1
            stats["timeouts"] += int("timeout" in str(error).lower())
            return
        self.failures = 0
        self.connection(now, True)
        self.last_frame = now
        stats["ms"] += round(1000 * seconds)
        # Sparse comparison is a warning only. A still scene can also match.
        digest = blake2s(data[::max(1, len(data)//2048)], digest_size=12).digest()
        if digest != self.fingerprint:
            self.since, self.same, self.fingerprint = now, 0, digest
        self.same += 1

    def report(self, now):
        stats = Counter()
        for start, counters in self.buckets:
            if start > now - 86400:
                stats.update(counters)
        total = stats["total"]
        ok = total - stats["errors"]
        frozen = self.same >= 5 and self.last_frame - self.since >= 120
        state = "problem" if self.down or self.failures >= 3 else (
            "warning" if frozen or self.failures else "ok" if total else "pending")
        return {"state": state, "total": total, "outages": stats["outages"], "timeouts": stats["timeouts"],
                "error_pct": round(stats["errors"] * 100 / total, 1) if total else None,
                "capture_ms": round(stats["ms"] / ok) if ok else None,
                "last_frame": self.last_frame, "frozen": frozen, "failures": self.failures}


class Tracks:
    """Volatile, one-to-one handoffs. Never join competing candidates."""

    def __init__(self):
        self.items = {}

    def read(self, now):
        self.items = {k: v for k, v in self.items.items() if now - v["last"] <= v["window"]}
        return [{k: row[k] for k in ("id", "type", "route", "last")} for row in self.items.values()]

    def clear(self, key):
        self.items = {k: v for k, v in self.items.items() if all(r["key"] != key for r in v["route"])}

    def update(self, key, settings, positions, now):
        self.read(now)
        if not settings["tracking"]:
            return
        positions = positions[:64]
        candidates = []
        for p in positions:
            near, incoming = [], []
            for item in self.items.values():
                if p["type"] != item["type"] or now < item["last"]:
                    continue
                prev = item["route"][-1]
                if prev["key"] == key:
                    if hypot(p["image_x_pct"] - prev["x"], p["image_y_pct"] - prev["y"]) <= 25:
                        near.append(item["id"])
                elif key in item["targets"] and now - item["last"] <= settings["window"]:
                    incoming.append(item["id"])
            candidates.append(near or incoming)
        votes = Counter(k for c in candidates for k in c)
        for p, choices in zip(positions, candidates, strict=True):
            if len(choices) == 1 and votes[choices[0]] == 1:
                item = self.items[choices[0]]
            else:
                token = uuid4().hex[:12]
                item = self.items[token] = {"id": token, "type": p["type"], "route": []}
            route = item["route"]
            if not route or route[-1]["key"] != key:
                route.append({"key": key, "start": now})
                del route[:-16]
            for field in ("plan", "floor", "u", "v"):
                route[-1].pop(field, None)
            route[-1].update(x=p["image_x_pct"], y=p["image_y_pct"], dwell_s=int(now - route[-1]["start"]))
            item.update(last=now, targets=settings["targets"], window=settings["window"])
            p.update(track_id=item["id"], dwell_s=route[-1]["dwell_s"], estimated=len(route) > 1)
        while len(self.items) > 256:
            del self.items[next(iter(self.items))]


def rate(history, label, phase, verdict, position):
    if verdict not in ("correct", "false", "wrong", "missed"):
        raise ValueError("invalid_feedback")
    row = history.setdefault(label + "/" + phase, {
        "correct": 0, "false": 0, "wrong": 0, "missed": 0, "scores": [], "cells": {}, "minimum": 0,
    })
    row[verdict] += 1
    if verdict in ("wrong", "false"):
        row["scores"].append(position["confidence"])
        del row["scores"][:-50]
        cell = "-".join(str(max(0, min(2, int(position[k]*3/100)))) for k in ("image_x_pct", "image_y_pct"))
        row["cells"][cell] = row["cells"].get(cell, 0) + 1


def recommend(row):
    if row["missed"] >= 3 and row["minimum"]:
        return max(0, round(row["minimum"] - .1, 2))
    if len(row["scores"]) >= 3 and row["false"] + row["wrong"] > row["correct"]:
        return min(.9, round(sum(row["scores"])/len(row["scores"]) + .05, 2))
    return None


def apply(row, reset=False):
    minimum = 0 if reset else recommend(row)
    if minimum is None:
        raise ValueError("insufficient_feedback")
    row["before"] = {k: row[k] for k in ("correct", "false", "wrong", "missed", "minimum")}
    row.update(correct=0, false=0, wrong=0, missed=0, scores=[], cells={}, minimum=minimum)


def threshold(history, label, phase):
    return history.get(label + "/" + phase, {}).get("minimum", 0)


def append_sample(rows, start, end, labels, thumb):
    for label in sorted(set(labels)):
        previous = next((r for r in reversed(rows) if r["label"] == label), None)
        if previous and previous["end"] >= start:
            previous["end"] = max(previous["end"], end)
        else:
            rows.append({"start": start, "end": end, "label": label, "kind": kind(label), "thumb": thumb})
    rows[:] = [r for r in rows[-1000:] if r["end"] > end - 7*86400]
    for row in rows[:-32]:
        row["thumb"] = None


def local_archive(rows, start, now):
    """Retain local events without inventing playable coverage during an outage."""
    result = {"events": [], "files": [], "until": min(start+3600, int(now)),
              "index_status": "problem", "has_index": False, "local_only": True}
    if start >= result["until"]:
        return None
    attach(result, rows, start)
    return result if result["analysis"] else None


def attach(result, rows, start):
    selected = [r for r in rows if r["end"] > start and r["start"] < result["until"]]
    result["analysis"] = selected
    events = {(max(start, r["start"]), r["kind"], "analysis") for r in selected}
    result["events"] = sorted({tuple(p) for p in result["events"]} | events)
