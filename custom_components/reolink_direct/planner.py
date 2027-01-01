"""Shared metric floor plan. Only geometry and camera assignments are persisted."""

import asyncio
from uuid import uuid4

from .plan import CLASSES, geometry, number


def _require(condition):
    if not condition:
        raise ValueError("invalid_plan")


def _rectangle(row, limit, minimum):
    _require(all(number(row[k]) for k in ("x", "y", "w", "h")))
    for offset, size in (("x", "w"), ("y", "h")):
        _require(
            row[offset] >= 0
            and row[size] >= minimum
            and row[offset] + row[size] <= limit + 1e-8
        )


def _validate(plan, previous, cameras):
    _require(isinstance(plan, dict) and plan.keys() == {"ttl", "rooms"})
    _require(type(plan["ttl"]) is int and 10 <= plan["ttl"] <= 3600)
    _require(isinstance(plan["rooms"], list) and len(plan["rooms"]) <= 64)
    old = {b["key"]: b["geometry"] for r in previous["rooms"] for b in r["cameras"]}
    seen, ids = set(), set()
    for room in plan["rooms"]:
        _require(
            isinstance(room, dict)
            and room.keys() == {"id", "name", "level", "x", "y", "w", "h", "cameras"}
        )
        for k in ("id", "name", "level"):
            value = room[k]
            _require(
                isinstance(value, str)
                and 0 < len(value) <= 64
                and value.strip() == value
                and value.isprintable()
            )
        _require(room["id"] not in ids)
        ids.add(room["id"])
        _rectangle(room, 1000, 0.1)
        _require(
            isinstance(room["cameras"], list) and len(room["cameras"]) + len(seen) <= 64
        )
        for binding in room["cameras"]:
            _require(
                isinstance(binding, dict)
                and binding.keys()
                == {"key", "geometry", "x", "y", "w", "h", "rotation"}
            )
            _rectangle(binding, 100, 1)
            _require(
                type(binding["rotation"]) is int
                and binding["rotation"] in (0, 90, 180, 270)
            )
            key = binding["key"]
            _require(
                isinstance(key, str)
                and key not in seen
                and isinstance(binding["geometry"], str)
            )
            seen.add(key)
            # Preserve offline mappings. Changing a calibration needs explicit confirmation.
            if old.get(key) != binding["geometry"]:
                config = cameras[key][2].room.config if key in cameras else None
                if not config or binding["geometry"] != geometry(config):
                    raise ValueError("camera_changed")


def _markers(config, room, binding, positions):
    """Rotate a measured floor clockwise, then fit it inside the assigned area."""
    markers = []
    for item in positions:
        point = item.get("floor")
        if not point or item.get("type") not in CLASSES:
            continue
        x, y = point["x"], point["y"]
        if not (
            number(x)
            and number(y)
            and 0 <= x <= config["width"]
            and 0 <= y <= config["depth"]
        ):
            continue
        u, v = x / config["width"], y / config["depth"]
        for _ in range(binding["rotation"] // 90):
            u, v = 1 - v, u
        marker = {"type": item["type"]}
        for axis, size, ratio in (("x", "w", u), ("y", "h", v)):
            fraction = (binding[axis] + ratio * binding[size]) / 100
            marker[axis] = round(room[axis] + fraction * room[size], 3)
        if item.get("track_id"):
            marker["track_id"] = item["track_id"]
        markers.append(marker)
        if len(markers) >= 64:
            break
    return markers


def _camera(key, camera, mapping, now, ttl):
    entry, channel, scanner = camera
    # An entry can unload while the shared layout is being read or saved.
    if scanner.closed:
        return {"key": key, "status": "offline", "items": []}
    config, check = scanner.room.config, scanner.room.check
    name = entry.title + (
        f" · {channel + 1}" if len(entry.runtime_data.scanners) > 1 else ""
    )
    row = {
        "key": key,
        "name": name,
        "items": [],
        "interval": scanner.effective_interval,
        "status": "uncalibrated",
    }
    if not config:
        return row
    row.update(
        geometry=geometry(config),
        width=config["width"],
        depth=config["depth"],
        relative=bool(config.get("relative")),
    )
    if not mapping:
        return dict(row, status="unassigned")
    room, binding = mapping
    frame = scanner.plan_frame
    if row["geometry"] != binding["geometry"]:
        row["status"] = "changed"
    elif check.state == "check_required" or (
        check.reference is not None
        and (check.state != "matching" or (frame and not frame[3]))
    ):
        row["status"] = "check"
    elif scanner.plan_failed or not getattr(
        scanner.coordinator, "last_update_success", True
    ):
        row["status"] = "stale"
    elif not frame or frame[0] is not config:
        row["status"] = "waiting"
    else:
        _, captured, positions, verified = frame
        age = (now - captured).total_seconds()
        row.update(captured=captured.timestamp(), age=max(0, age))
        if not 0 <= age < ttl:
            row["status"] = "expired"
        else:
            row.update(
                status="current",
                verified=bool(verified and check.state == "matching"),
                items=_markers(config, room, binding, positions),
            )
    return row


class Planner:
    """One layout per HA instance, guarded against concurrent editor overwrites."""

    def __init__(self, store):
        self.store = store
        self.lock = asyncio.Lock()
        self.data = None

    async def request(self, cameras, clock, *, plan=None, revision=None):
        async with self.lock:
            if self.data is None:
                self.data = await self.store.async_load() or {
                    "revision": "",
                    "plan": {"ttl": 180, "rooms": []},
                }
            if revision is not None:
                if revision != self.data["revision"]:
                    raise ValueError("planner_conflict")
                _validate(plan, self.data["plan"], cameras)
                updated = {"revision": uuid4().hex, "plan": plan}
                await self.store.async_save(updated)
                self.data = updated
            layout = self.data["plan"]
            assigned = {b["key"]: (r, b) for r in layout["rooms"] for b in r["cameras"]}
            now = clock()
            rows = [
                _camera(key, cam, assigned.get(key), now, layout["ttl"])
                for key, cam in cameras.items()
            ]
            rows.extend(
                {"key": key, "status": "offline", "items": []}
                for key in assigned
                if key not in cameras
            )
            return dict(self.data, cameras=rows, now=now.timestamp())
