"""One finite tripwire per channel, evaluated from consecutive local detections."""
from dataclasses import dataclass
from math import hypot
from uuid import uuid4

MAX_DISTANCE = 0.30
DEAD_BAND = 0.02


def channel_line(entry, channel):
    return entry.data.get("crossing_lines", {}).get(str(channel), {"revision": "", "line": None})


def _label(value):
    if not isinstance(value, str) or not 1 <= len(value.strip()) <= 48:
        raise ValueError("invalid_label")
    return value.strip()


def validate_line(line, class_count):
    """Validate persisted coordinates independently of the editor."""
    required = {"points", "name", "side_a", "side_b", "classes", "max_gap", "enabled"}
    if not isinstance(line, dict) or set(line) != required or type(line["enabled"]) is not bool:
        raise ValueError("invalid_line")
    points = line["points"]
    if not isinstance(points, list) or len(points) != 2 or not all(
        isinstance(p, list) and len(p) == 2 and
        all(type(v) in (float, int) and 0 <= v <= 1 for v in p) for p in points
    ):
        raise ValueError("invalid_points")
    (x, y), (x2, y2) = points
    if hypot(x2 - x, y2 - y) < 0.05:
        raise ValueError("invalid_points")
    classes = line["classes"]
    if not isinstance(classes, list) or not 1 <= len(classes) <= class_count or not all(
        type(k) is int and 0 <= k < class_count for k in classes
    ) or len(classes) != len(set(classes)):
        raise ValueError("invalid_classes")
    if type(line["max_gap"]) is not int or not 1 <= line["max_gap"] <= 60:
        raise ValueError("invalid_gap")
    result = {**line, **{key: _label(line[key]) for key in ("name", "side_a", "side_b")}}
    if result["side_a"].casefold() == result["side_b"].casefold():
        raise ValueError("invalid_label")
    return result


def update_line(hass, entry, channel, revision, line, class_count):
    if channel_line(entry, channel)["revision"] != revision:
        raise ValueError("line_conflict")
    saved = {"revision": uuid4().hex, "line": validate_line(line, class_count) if line is not None else None}
    lines = {**entry.data.get("crossing_lines", {}), str(channel): saved}
    hass.config_entries.async_update_entry(entry, data={**entry.data, "crossing_lines": lines})
    return saved


@dataclass
class Track:
    kind: int
    x: float
    y: float
    side: int = 0
    crossed: bool = False


def _distance(points, x, y):
    (ax, ay), (bx, by) = points
    dx, dy = bx - ax, by - ay
    return (dx * (y - ay) - dy * (x - ax)) / hypot(dx, dy)


def _intersects(points, previous, current, distance):
    """Test the actual path across the line, including intermediate points in the band."""
    before = _distance(points, previous.x, previous.y)
    if before * distance > 0 or before == distance:
        return False
    fraction = before / (before - distance)
    x = previous.x + fraction * (current.x - previous.x)
    y = previous.y + fraction * (current.y - previous.y)
    (ax, ay), (bx, by) = points
    return (x - ax) * (x - bx) + (y - ay) * (y - by) <= 1e-9


class CrossingTracker:
    """Forget unmatched points immediately and only accept unambiguous one-to-one pairs."""

    def __init__(self):
        self.reset()

    def reset(self):
        self.previous = []
        self.last = None
        self.revision = None

    def observe(self, config, hits, captured):
        line = config["line"]
        if not line or not line["enabled"]:
            self.reset()
            return []
        if config["revision"] != self.revision or self.last is None or not 0 < captured - self.last <= line["max_gap"]:
            self.reset()
        self.revision = config["revision"]
        self.last = captured
        current = [Track(kind, x, y) for kind, _, x, y in hits if kind in line["classes"]]
        candidates = []
        uses = [0] * len(self.previous)
        for obj in current:
            matches = []
            for index, old in enumerate(self.previous):
                if old.kind == obj.kind and hypot(old.x - obj.x, old.y - obj.y) <= MAX_DISTANCE:
                    matches.append(index)
                    uses[index] += 1
            candidates.append(matches)

        events = []
        for obj, matches in zip(current, candidates):
            distance = _distance(line["points"], obj.x, obj.y)
            if abs(distance) > DEAD_BAND:
                obj.side = 1 if distance > 0 else -1
            if len(matches) != 1 or uses[matches[0]] != 1:
                continue
            old = self.previous[matches[0]]
            crossed = old.crossed or _intersects(line["points"], old, obj, distance)
            if not obj.side:
                obj.side = old.side
                obj.crossed = crossed
            elif old.side and obj.side != old.side and crossed:
                direction = "a_to_b" if old.side == -1 else "b_to_a"
                events.append((obj.kind, direction))
        self.previous = current
        return events
