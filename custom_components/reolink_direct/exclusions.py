"""Local detection masks in normalized image coordinates, independent of room calibration."""

from math import isfinite
from uuid import uuid4

EPSILON = 1e-9
MAX_REGIONS = 16
MAX_POINTS = 32


def _cross(a, b, point):
    return (b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0])


def _on_segment(a, b, point):
    return abs(_cross(a, b, point)) <= EPSILON and all(
        min(x, y) - EPSILON <= value <= max(x, y) + EPSILON
        for x, y, value in zip(a, b, point)
    )


def _intersect(a, b, c, d):
    if any((_on_segment(a, b, c), _on_segment(a, b, d),
            _on_segment(c, d, a), _on_segment(c, d, b))):
        return True
    return _cross(a, b, c) * _cross(a, b, d) < 0 and _cross(c, d, a) * _cross(c, d, b) < 0


def _number(value):
    return type(value) in (float, int) and abs(value) <= 1e9 and isfinite(value)


def _valid_polygon(points):
    if not isinstance(points, list) or not 3 <= len(points) <= MAX_POINTS:
        return False
    if not all(isinstance(p, list) and len(p) == 2 and
               all(_number(v) and 0 <= v <= 1 for v in p) for p in points):
        return False
    if len(set(map(tuple, points))) != len(points):
        return False
    edges = list(zip(points, points[1:] + points[:1]))
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in edges)
    if abs(area) <= EPSILON:
        return False
    for i, (a, b) in enumerate(edges):
        for j in range(i + 2, len(edges)):
            if i == 0 and j == len(edges) - 1:
                continue
            if _intersect(a, b, *edges[j]):
                return False
    return True


def contains(points, x, y):
    """Include the boundary. Keep the preview's ray casting rule in sync."""
    inside = False
    a = points[-1]
    for b in points:
        if _on_segment(a, b, (x, y)):
            return True
        if (a[1] > y) != (b[1] > y) and x < a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]):
            inside = not inside
        a = b
    return inside


def excluded(regions, kind, x, y):
    """Use the original bottom centre, even for detections clipped at a frame edge."""
    return any(
        region["enabled"] and (not region["classes"] or kind in region["classes"])
        and contains(region["points"], max(0, min(1, x)), max(0, min(1, y)))
        for region in regions
    )


def filter_hits(hits, regions):
    return [hit for hit in hits if not excluded(regions, hit[0], hit[2], hit[3])]


def filter_boxes(boxes, regions):
    if boxes is None or not regions:
        return boxes
    return [box for box in boxes if not excluded(regions, box[0], box[6], box[5])]


def channel_rules(entry, channel):
    return entry.data.get("local_exclusions", {}).get(str(channel), {
        "revision": "", "regions": [], "view": {},
    })


def viewpoint(host, channel, resolution):
    """Read only cached settings. Some cameras do not report position or zoom."""
    view = {"aspect": resolution[0] / resolution[1]}
    for key, method in (("zoom", "get_zoom"), ("pan", "ptz_pan_position"), ("tilt", "ptz_tilt_position")):
        try:
            value = getattr(host, method)(channel)
        except Exception:
            # Unsupported metadata can also raise a vendor-specific error. The
            # frame and its aspect ratio are still usable on these models.
            continue
        if _number(value):
            view[key] = value
    return view


def update_rules(hass, entry, channel, revision, regions, view, class_count):
    """Validate all input before updating only this channel, without reloading the entry."""
    if revision != channel_rules(entry, channel)["revision"]:
        raise ValueError("exclusion_conflict")
    if not isinstance(regions, list) or len(regions) > MAX_REGIONS:
        raise ValueError("invalid_regions")
    if not isinstance(view, dict) or set(view) - {"aspect", "zoom", "pan", "tilt"} or not all(
        _number(value) for value in view.values()
    ) or not 0 < view.get("aspect", 0) <= 100:
        raise ValueError("invalid_view")
    clean = []
    for region in regions:
        if not isinstance(region, dict) or set(region) != {"name", "enabled", "classes", "points"}:
            raise ValueError("invalid_regions")
        name, classes = region["name"], region["classes"]
        if not isinstance(name, str) or not 1 <= len(name.strip()) <= 48 or type(region["enabled"]) is not bool:
            raise ValueError("invalid_regions")
        if not isinstance(classes, list) or len(classes) > class_count or not all(
            type(kind) is int and 0 <= kind < class_count for kind in classes
        ) or len(classes) != len(set(classes)):
            raise ValueError("invalid_classes")
        if not _valid_polygon(region["points"]):
            raise ValueError("invalid_polygon")
        clean.append({**region, "name": name.strip()})
    config = {"revision": uuid4().hex, "regions": clean, "view": view}
    updated = {**entry.data.get("local_exclusions", {}), str(channel): config}
    hass.config_entries.async_update_entry(entry, data={**entry.data, "local_exclusions": updated})
    return config
