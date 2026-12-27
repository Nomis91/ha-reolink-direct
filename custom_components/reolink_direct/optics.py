"""Offline Reolink lens profiles and single-plane camera geometry."""
from math import atan, cos, degrees, hypot, isfinite, radians, sin, tan
import re

# Horizontal and vertical image angles at a documented lens setting. Neither
# the pan range nor the PIR sensor angle is a camera field of view.
BASE = "https://reolink.com/product/"
PROFILES = {
    "argus4": ("Argus 3 Pro · 4 MP · 122° diagonal", None, None, "https://reolink.com/blog/argus-3-ultra-vs-argus-3-pro/"),
    "argus5": ("Argus 3 Pro · 5 MP · 2,8 mm", 105, 55, BASE+"argus-3-pro/"),
    "830": ("RLC-830A · 4 mm", 88, 46, BASE+"rlc-830a/"),
    "811w": ("RLC-811A · 2,7 mm · Weitwinkel", 105, 55, BASE+"rlc-811a/"),
    "811t": ("RLC-811A · 13,5 mm · Tele", 31, 17, BASE+"rlc-811a/"),
    "cx": ("CX410 · 4 mm", 89, 46, BASE+"cx410/"),
    "cxw": ("CX410W · 4 mm", 89, 46, BASE+"cx410w/"),
    "e1w": ("E1 Zoom · 5 MP · 2,8 mm · Weitwinkel", 98, 75, "https://cdn.reolink.com/files/docs/specs/E1-Zoom-IP-Camera-Specifications.pdf"),
    "e1t": ("E1 Zoom · 5 MP · 8 mm · Tele", 48, 37, "https://cdn.reolink.com/files/docs/specs/E1-Zoom-IP-Camera-Specifications.pdf"),
    "manual": ("Eigene Bildwinkel", None, None, ""),
}


def profiles(aspect=16/9):
    result = {}
    for key, (title, hfov, vfov, url) in PROFILES.items():
        if key == "argus4":
            # Approximation for a rectilinear sensor with square pixels.
            slope = tan(radians(122/2)) / hypot(aspect, 1)
            hfov, vfov = (round(degrees(2*atan(v*slope)), 3) for v in (aspect, 1))
        result[key] = dict(title=title, hfov=hfov, vfov=vfov, url=url)
    return result


def profile(model, width=0, height=0, hardware=''):
    """Treat ambiguous model variants as suggestions rather than measured data."""
    model = re.sub(r"[^a-z0-9]", "", str(model).lower()).removeprefix("reolink")
    variant = re.search(r"(?<![0-9])([458])M[P]?(?:$|[_-])", str(hardware).upper())
    if model == "argus3pro":
        if variant:
            return {"4": "argus4", "5": "argus5"}.get(variant[1], "manual")
        if (width, height) == (2560, 1440):
            return "argus4"
        if (width, height) == (2880, 1620):
            return "argus5"
        return "manual"
    if model == "e1zoom":
        if variant:
            return "e1w" if variant[1]=="5" else "manual"
        return "e1w" if (width, height) == (2560, 1920) else "manual"
    return {"rlc830a":"830", "rlc811a":"811w", "cx410":"cx", "cx410w":"cxw"}.get(model,"manual")


def camera_info(host, channel):
    model = host.camera_model(channel) or host.model or "Unbekannt"
    hardware = host.camera_hardware_version(channel) or ""
    preset = profile(model, hardware=hardware)
    zoom = None
    if preset in ("811w", "e1w"):
        from reolink_aio.exceptions import ReolinkError
        try:
            endpoints = host.zoom_range(channel)["zoom"]
            current = host.get_zoom(channel)
            low, high = endpoints["min"], endpoints["max"]
            if low < high and low <= current <= high:
                zoom = f"Zoomposition {current} ({low}–{high})"
                if current == high:
                    preset = preset[:-1] + "t"
                elif current != low:
                    preset = "manual"
        except (ReolinkError, KeyError, TypeError, AttributeError):
            zoom = "Zoomstellung prüfen"
    return {"model": model, "hardware": hardware, "preset": preset, "zoom": zoom}


def correct(point, optics):
    """Optional radial correction, normalized at the axis endpoints."""
    x, y = point
    k = (optics or {}).get("radial", 0)
    if not k:
        return x, y
    u, v = 2*x-1, 2*y-1
    aspect = optics["aspect"]
    # Preserve the measured FOV on both image axes.
    return .5 + .5*u*(1+k*(u*u-1+v*v/aspect**2)), .5 + .5*v*(1+k*(v*v-1+u*u*aspect**2))


def floor_point(point, optics, pitch_offset=0):
    """Intersect the rotated camera ray with the floor at Z=0."""
    x, y = correct(point, optics)
    dx = (2*x-1)*tan(radians(optics["hfov"]/2))
    dy = (2*y-1)*tan(radians(optics["vfov"]/2))
    roll = radians(optics.get("roll", 0))
    dx, dy = dx*cos(roll)+dy*sin(roll), dy*cos(roll)-dx*sin(roll)
    tilt = radians(optics["tilt"] + pitch_offset)
    down = sin(tilt) + dy*cos(tilt)
    if down <= 0.02:
        raise ValueError("Punkt am oder über dem Horizont. Obere Ecken tiefer setzen und Neigung prüfen.")
    scale = optics["height"]/down
    return dx*scale, (cos(tilt)-dy*sin(tilt))*scale


def dimensions(points, optics):
    """Estimate the two opposite side pairs and quantify geometric inconsistencies."""
    import numpy as np
    if not all(isfinite(v) for v in (*[optics[k] for k in ("height","tilt","hfov","vfov")], optics.get("roll",0))):
        raise ValueError("Ungültige Kameramaße.")
    rays = np.array([floor_point(p, optics) for p in points])
    edges = np.roll(rays, -1, axis=0) - rays
    lengths = np.linalg.norm(edges, axis=1)
    if not np.isfinite(lengths).all() or min(lengths) < .05 or max(lengths) > 100:
        raise ValueError("Unplausible Seitenlänge. Ecken und Kamerawinkel prüfen.")
    width, depth = (lengths[:2]+lengths[2:])/2
    unit = edges / lengths[:, None]
    skew = max(abs(np.sum(unit * np.roll(unit,-1,axis=0), axis=1)))
    mismatch = max(abs(lengths[0]-lengths[2])/width, abs(lengths[1]-lengths[3])/depth)
    reach = np.linalg.norm(rays, axis=1)
    uncertainty = 0
    for p, distance in zip(points, reach):
        try:
            uncertainty = max(uncertainty, abs(hypot(*floor_point(p, optics, -1))-distance))
        except ValueError:
            uncertainty = None
            break
    hints = []
    if uncertainty is None or uncertainty > .20:
        hints.append("Entfernte Ecken reagieren stark auf den Winkel. Nähere Bodenpunkte wählen oder steiler nach unten ausrichten.")
    if mismatch > .10 or skew > .12:
        hints.append("Die Fläche wirkt am Boden nicht rechteckig. Parallele Kanten markieren, Neigung und seitliche Drehung prüfen.")
    if min(min(p[0],p[1],1-p[0],1-p[1]) for p in points)<.065:
        hints.append("Die Randverzeichnung kann hier stärker sein. Punkte näher zur Bildmitte setzen.")
    if optics["hfov"] > 100:
        hints.append("Bei weitem Bildwinkel eine bekannte Strecke in der Bildmitte und am Rand vergleichen.")
    if optics["profile"] == "argus4":
        hints.append("Bildwinkel aus 122° Diagonale abgeleitet. Zur Kontrolle eine bekannte Bodenstrecke messen.")
    if optics["profile"] in ("e1w","e1t","811w","811t","830"):
        hints.append("PTZ auf der eingemessenen Position fixieren und nach Schwenk oder Zoom erneut einmessen.")
    return {"width": round(float(width), 2), "depth": round(float(depth), 2),
            "edges": [round(float(v), 2) for v in lengths],
            "mismatch": round(float(mismatch)*100,1), "tilt_effect": None if uncertainty is None else round(float(uncertainty), 2),
            "hints": hints}


def fit_rectangle(points, optics):
    """Inscribed rectangle on the floor, then project its corners back into the camera."""
    import numpy as np
    from .floor import transform

    transform(points, 1, 1)
    cfg = dimensions(points, optics)
    floor = np.array([floor_point(p, optics) for p in points])
    center = floor.mean(axis=0)
    width_axis = floor[1]-floor[0]+floor[2]-floor[3]
    if np.linalg.norm(width_axis)<1e-8:
        raise ValueError("Keine eindeutige Breitenachse. Eckpunkte prüfen.")
    width_axis /= np.linalg.norm(width_axis)
    depth_axis = np.array([width_axis[1], -width_axis[0]])
    # Shrink about the centre until all four corners lie inside the proposed floor.
    half = np.array([width_axis*cfg["width"]/2, depth_axis*cfg["depth"]/2])
    offsets = np.array([[-1,-1],[1,-1],[1,1],[-1,1]]) @ half
    factor = 1.0
    for i, point in enumerate(floor):
        dx, dy = floor[(i+1)%4]-point
        normal = np.array([-dy, dx])
        margin = (point-center) @ normal
        if margin <= 0:
            raise ValueError("Bodenfläche nicht eindeutig. Bitte die vier Ecken prüfen.")
        factor = min(factor, margin/max(offsets @ normal))
    result = []
    pitch, roll = radians(optics["tilt"]), radians(optics.get("roll",0))
    for a, b in center+factor*offsets:
        z = b*cos(pitch)+optics["height"]*sin(pitch)
        if z <= 0:
            raise ValueError("Bodenfläche außerhalb der Kamera.")
        d = optics["height"]*cos(pitch)-b*sin(pitch)
        u = (a*cos(roll)-d*sin(roll))/z/tan(radians(optics["hfov"]/2))
        v = (a*sin(roll)+d*cos(roll))/z/tan(radians(optics["vfov"]/2))
        target = np.array([(1+u)/2, (1+v)/2])
        pixel = target.copy()
        for _ in range(25):
            delta = target - correct(pixel, optics)
            if max(abs(delta)) < 1e-8:
                break
            pixel += delta*.65
        if max(abs(target-correct(pixel,optics))) > 1e-5 or min(pixel)<-1e-5 or max(pixel)>1.00001:
            raise ValueError("Randkorrektur oder Ecken prüfen.")
        result.append([round(float(v),6) for v in np.clip(pixel,0,1)])
    cfg["points"] = result
    cfg["width"] = round(float(cfg["width"]*factor),2)
    cfg["depth"] = round(float(cfg["depth"]*factor),2)
    if min(cfg["width"], cfg["depth"]) < .25:
        raise ValueError("Nutzbare Fläche zu klein. Größeres Bodenrechteck markieren.")
    transform(result, cfg["width"], cfg["depth"])
    return cfg
