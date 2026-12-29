"""Local camera alignment from sparse corner descriptors and cached camera state."""

from io import BytesIO
from math import isclose, isfinite


def _distributed(points):
    """Require coverage across both axes and several parts of the frame."""
    return (len(points) >= 8
            and max(x for x, y in points) - min(x for x, y in points) >= 50
            and max(y for x, y in points) - min(y for x, y in points) >= 35
            and len({(x // 40, y // 30) for x, y in points}) >= 5)


def fingerprint(jpeg: bytes) -> dict | None:
    """Extract up to 80 contrast signatures in a worker. Discard all pixels."""
    import numpy as np
    from PIL import Image, ImageFilter

    try:
        with Image.open(BytesIO(jpeg)) as image:
            width, height = image.size
            image.draft("L", (320, 240))
            small = image.convert("L").resize((160, 120), Image.Resampling.BILINEAR)
            gray = np.asarray(small.filter(ImageFilter.GaussianBlur(.8)), dtype=np.float32)
    except (OSError, ValueError, Image.DecompressionBombError):
        return None
    if gray.mean() < 18 or gray.std() < 8:
        return None

    # Smaller eigenvalue of the local gradient tensor rejects single edges.
    dy, dx = np.gradient(gray)

    def smooth(values):
        windows = np.lib.stride_tricks.sliding_window_view(values, (5, 5))
        return windows.mean(axis=(-2, -1))

    xx, yy, xy = smooth(dx * dx), smooth(dy * dy), smooth(dx * dy)
    score = np.zeros_like(gray)
    score[2:-2, 2:-2] = (xx + yy - np.hypot(xx - yy, 2 * xy)) / 2
    score[:8] = score[-8:] = 0
    score[:, :8] = score[:, -8:] = 0

    points = []
    for top in range(0, 120, 12):
        for left in range(0, 160, 20):
            tile = score[top:top + 12, left:left + 20]
            y, x = np.unravel_index(tile.argmax(), tile.shape)
            if tile[y, x] < 12:
                continue
            x, y = int(x + left), int(y + top)
            patch = gray[y-8:y+9:2, x-8:x+9:2]
            bits = np.packbits(patch > patch.mean())
            points.append([x, y, bits.tobytes().hex()])
            score[y-5:y+6, x-5:x+6] = 0
    if not _distributed([(x, y) for x, y, _ in points]):
        return None
    return {"points": points, "width": width, "height": height}


def _alignment(reference, current):
    """Vote for a common translation using distinctive corner correspondences."""
    candidates = [(x, y, int(code, 16)) for x, y, code in current["points"]]
    votes = {}
    for x, y, code in reference["points"]:
        signature = int(code, 16)
        nearest = sorted(((signature ^ other).bit_count(), u, v)
                         for u, v, other in candidates)
        if len(nearest) < 2:
            return None
        distance, u, v = nearest[0]
        if distance > 14 or distance + 3 > nearest[1][0]:
            continue
        for dx in range(u - x - 1, u - x + 2):
            for dy in range(v - y - 1, v - y + 2):
                votes.setdefault((dx, dy), set()).add((x, y))
    if not votes:
        return None
    offset = max(votes, key=lambda pair: (len(votes[pair]), -sum(map(abs, pair))))
    if not _distributed(votes[offset]):
        return None
    return offset


def _changed_view(saved, view):
    for key in ("zoom", "pan", "tilt", "aspect"):
        a, b = saved.get(key), view.get(key)
        if all(isinstance(v, (int, float)) and isfinite(v) for v in (a, b)):
            if not isclose(a, b, rel_tol=.01 if key == "aspect" else 0):
                return True
    return False


class Perspective:
    """One tracker per channel and calibration. Call serially in capture order."""

    def __init__(self):
        self._pending = None
        self._count = 0
        self._confirmed = "unknown"

    def observe(self, reference, current, view):
        """Require three consistent displacements and two frames for recovery."""
        evidence = None
        if reference and reference.get("features") and current:
            if _changed_view(reference.get("view") or {}, view or {}):
                evidence = "view"
            else:
                offset = _alignment(reference["features"], current)
                if offset is not None:
                    evidence = "matching" if max(map(abs, offset)) <= 3 else offset
        if evidence is None:
            self._pending = None
            self._count = 0
            return "unknown"
        if evidence != self._pending:
            self._pending = evidence
            self._count = 0
        self._count += 1
        if evidence == "matching":
            if self._confirmed == "unknown" or self._count >= 2:
                self._confirmed = "matching"
        elif self._count >= 3:
            self._confirmed = "check_required"
        else:
            return "unknown"
        return self._confirmed
