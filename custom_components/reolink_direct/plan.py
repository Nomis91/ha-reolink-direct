"""Per-channel similarity transform from calibrated floor units to image percentages."""
import json
from hashlib import sha256
from math import isfinite
from uuid import uuid4

from homeassistant.helpers.dispatcher import async_dispatcher_send

from .recognition import OBJECTS, object_key

CLASSES = frozenset(object_key(i) for i in range(len(OBJECTS)))


def channel_plan(entry, channel):
    saved = entry.data.get("plan_channels", {}).get(str(channel), {})
    return {"revision": saved.get("revision", ""), "config": saved.get("config")}


def geometry(room):
    fields = {key: room.get(key) for key in ("points", "width", "depth", "relative", "optics")}
    return sha256(json.dumps(fields, sort_keys=True).encode()).hexdigest()


def number(value):
    return type(value) in (float, int) and abs(value) <= 1e9 and isfinite(value)


def pair(points, width, height):
    return (
        isinstance(points, list) and len(points) == 2
        and all(isinstance(point, list) and len(point) == 2
                and all(number(v) and 0 <= v <= limit
                        for v, limit in zip(point, (width, height))) for point in points)
        and abs(complex(*points[1]) - complex(*points[0])) > 1e-6
    )


def validate(config, room):
    if not room:
        raise ValueError("plan_room_required")
    if not isinstance(config, dict) or set(config) - {"bounds", "room_id"} != {
        "plan", "floor", "width", "height", "source", "target", "classes", "ttl"
    }:
        raise ValueError("plan_invalid")
    if "room_id" in config and (not isinstance(config["room_id"], str) or len(config["room_id"]) > 100):
        raise ValueError("plan_invalid")
    bounds = config.get("bounds", [0, 0])
    if not isinstance(bounds, list) or len(bounds) != 2 or not all(map(number, bounds)):
        raise ValueError("plan_invalid")
    classes = config["classes"]
    if not (
        all(isinstance(config[k], str) and 0 < len(config[k].strip()) <= 100
            and len(config[k]) <= 100 for k in ("plan", "floor"))
        and all(number(config[k]) and 0 < config[k] for k in ("width", "height"))
        and pair(config["source"], room["width"], room["depth"])
        and pair(config["target"], 100, 100)
        and isinstance(classes, list) and 0 < len(classes) <= len(CLASSES)
        and all(isinstance(key, str) and key in CLASSES for key in classes)
        and len(set(classes)) == len(classes)
        and type(config["ttl"]) is int and 1 <= config["ttl"] <= 86400
    ):
        raise ValueError("plan_invalid")


def update_plan(hass, entry, channel, revision, config, scanner):
    if channel_plan(entry, channel)["revision"] != revision:
        raise ValueError("plan_conflict")
    saved = {"revision": uuid4().hex, "config": config}
    if config is not None:
        room = scanner.room.config
        validate(config, room)
        saved["geometry"] = geometry(room)
    channels = {**entry.data.get("plan_channels", {}), str(channel): saved}
    hass.config_entries.async_update_entry(entry, data={**entry.data, "plan_channels": channels})
    async_dispatcher_send(hass, scanner.signal + "_plan")
    return channel_plan(entry, channel)


def project(config, room, positions):
    """Use pixel coordinates during rotation so rectangular plans retain their aspect."""
    width, height = config["width"], config["height"]
    a, b = [complex(*point) for point in config["source"]]
    c, d = [complex(x * width / 100, y * height / 100) for x, y in config["target"]]
    factor = (d - c) / (b - a)
    markers = []
    for item in positions:
        point = item["floor"]
        if not point or item["type"] not in config["classes"]:
            continue
        x, y = point["x"], point["y"]
        if not (0 <= x <= room["width"] and 0 <= y <= room["depth"]):
            continue
        pixel = c + (complex(x, y) - a) * factor
        u, v = pixel.real * 100 / width, pixel.imag * 100 / height
        if 0 <= u <= 100 and 0 <= v <= 100:
            markers.append({"type": item["type"], "confidence": item["confidence"],
                            "x_pct": round(u, 3), "y_pct": round(v, 3),
                            **{k: item[k] for k in ("track_id", "estimated", "dwell_s") if k in item}})
    return markers


def attributes(scanner, now):
    entry = scanner.coordinator.config_entry
    saved = entry.data.get("plan_channels", {}).get(str(scanner.channel), {})
    config = saved.get("config")
    room = scanner.room.config
    frame = scanner.plan_frame
    result = {
        "camera": entry.title, "channel": scanner.channel, "room": room and room["name"],
        "floor": config and config["floor"], "plan": config and config["plan"],
        "markers": [], "timestamp": None, "stale": True, "floor_position_reliable": False,
    }
    if config:
        result.update(width=config["width"], height=config["height"], bounds=config.get("bounds", [0, 0]),
                      room_id=config.get("room_id"), ttl=config["ttl"])
    delay = None
    if not config:
        status = "unconfigured"
    elif not room or geometry(room) != saved["geometry"]:
        status = "room_changed"
    elif scanner.room.check.state == "check_required" or (
        scanner.room.check.reference is not None
        and (scanner.room.check.state != "matching" or (frame and not frame[3]))
    ):
        status = "check_required"
    elif not frame or frame[0] is not room:
        status = "waiting"
    else:
        _, captured, positions, verified = frame
        result["timestamp"] = captured.isoformat()
        remaining = config["ttl"] - (now - captured).total_seconds()
        if remaining <= 0:
            status = "expired"
        else:
            delay = remaining
            stale = scanner.plan_failed or not getattr(scanner.coordinator, "last_update_success", True)
            status = "stale" if stale else "current"
            result.update(markers=project(config, room, positions), stale=stale,
                          floor_position_reliable=not stale and verified and scanner.room.check.state == "matching")
    visible = {marker["type"] for marker in result["markers"]}
    result["marker_labels"] = {object_key(i): names for i, names in enumerate(OBJECTS) if object_key(i) in visible}
    for marker in result["markers"]:
        marker["timestamp"] = result["timestamp"]
    return {**result, "status": status}, delay
