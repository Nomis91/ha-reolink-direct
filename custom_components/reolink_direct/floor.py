"""Project detections onto a calibrated rectangular floor in metres."""
import math

# Class indices of the pinned COCO model. Frame coordinates are normalized.
CLASSES = {
    0: "Person", 1: "Fahrrad", 2: "Auto", 3: "Motorrad", 5: "Bus", 7: "Lkw",
    14: "Vogel", 15: "Katze", 16: "Hund", 24: "Rucksack", 26: "Tasche",
    28: "Koffer", 39: "Flasche", 41: "Tasse", 56: "Stuhl", 57: "Sofa",
    58: "Pflanze", 59: "Bett", 60: "Tisch", 62: "Fernseher", 63: "Laptop",
    67: "Handy", 68: "Mikrowelle", 69: "Backofen", 72: "Kühlschrank", 73: "Buch",
}


def transform(points, width, depth):
    """Four perimeter points, starting at the plan's top left, clockwise."""
    import numpy as np

    if len(points) != 4 or any(len(p) != 2 or not all(0 <= v <= 1 for v in p) for p in points):
        raise ValueError("Vier Bildpunkte erforderlich.")
    if not (0.25 <= width <= 100 and 0.25 <= depth <= 100):
        raise ValueError("Seitenlängen müssen zwischen 0,25 und 100 m liegen.")
    rows, values = [], []
    for i, ((x, y), (a, b)) in enumerate(zip(points, ((0, 0), (width, 0), (width, depth), (0, depth)))):
        u, v = points[(i+1) % 4]
        r, s = points[(i+2) % 4]
        if (u-x)*(s-y) - (v-y)*(r-x) < 0.001:
            raise ValueError("Vier Ecken im Uhrzeigersinn mit ausreichend Abstand wählen.")
        rows.extend(([x,y,1,0,0,0,-a*x,-a*y], [0,0,0,x,y,1,-b*x,-b*y]))
        values.extend((a, b))
    try:
        return np.append(np.linalg.solve(rows, values), 1).reshape(3, 3)
    except np.linalg.LinAlgError as exc:
        raise ValueError("Bodenfläche nicht eindeutig.") from exc


def project(config, detections):
    """Do not extrapolate beyond the measured floor."""
    width, depth = config["width"], config["depth"]
    options = config.get("optics")
    points = config["points"]
    if options and options.get("radial"):
        from .optics import correct
        points = [correct(p, options) for p in points]
    matrix = transform(points, width, depth)
    results = []
    for kind, score, x, y in detections:
        if kind not in config["classes"]:
            continue
        if options and options.get("radial"):
            x, y = correct((x, y), options)
        a, b, scale = matrix @ [x, y, 1]
        if abs(scale) < 1e-8:
            continue
        a, b = float(a / scale), float(b / scale)
        if not (-1e-6 <= a <= width+1e-6 and -1e-6 <= b <= depth+1e-6):
            continue
        a, b = round(a, 2), round(b, 2)
        zones = [z["name"] for z in config["zones"]
                 if math.hypot(a-z["x"], b-z["y"]) <= z["radius"]]
        results.append({"type": CLASSES[kind], "x": a, "y": b, "confidence": round(float(score), 3), "zones": zones})
    return results


# A single cached PNG is shared by all viewers. Event payloads retain their original labels.
ENGLISH_LABELS = {
    "Fahrrad": "Bicycle",
    "Auto": "Car",
    "Motorrad": "Motorcycle",
    "Lkw": "Truck",
    "Vogel": "Bird",
    "Katze": "Cat",
    "Hund": "Dog",
    "Rucksack": "Backpack",
    "Tasche": "Bag",
    "Koffer": "Suitcase",
    "Flasche": "Bottle",
    "Tasse": "Cup",
    "Stuhl": "Chair",
    "Pflanze": "Plant",
    "Bett": "Bed",
    "Tisch": "Table",
    "Fernseher": "TV",
    "Handy": "Mobile phone",
    "Mikrowelle": "Microwave",
    "Backofen": "Oven",
    "Kühlschrank": "Refrigerator",
    "Buch": "Book",
}


def setup_hint(language):
    """Render an instruction instead of fabricated room geometry."""
    from io import BytesIO
    from PIL import Image, ImageDraw, ImageFont

    image = Image.new("RGB", (880, 264), "#eff5fa")
    draw = ImageDraw.Draw(image)
    german = language.startswith("de")
    lines = (
        ("Grundriss noch nicht eingerichtet", "Raum in Reolink Direct einmessen und speichern.",
         "Kamera auswählen > Räume einmessen > Kamerabild laden")
        if german else
        ("Floor plan not set up yet", "Calibrate and save a room in Reolink Direct.",
         "Select camera > Room calibration > Load camera image")
    )
    for y, size, line in zip((46, 112, 169), (35, 26, 24), lines):
        draw.text((36, y), line, fill="#193853", font=ImageFont.load_default(size=size))
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


def draw_plan(config, results, language="en"):
    """Render a dashboard-ready plan without including the camera image."""
    from io import BytesIO
    from PIL import Image, ImageDraw, ImageFont

    image = Image.new("RGB", (960, 680), "#f6f9fc")
    pen = ImageDraw.Draw(image)
    def font(n):
        return ImageFont.load_default(size=n)
    width, depth = config["width"], config["depth"]
    scale = min(848/width, 494/depth)
    left, top = 480-width*scale/2, 341-depth*scale/2
    right, bottom = 960-left, 682-top
    pen.text((36, 20), config["name"], fill="#193853", font=font(29))
    relative = config.get("relative", False)
    german = (language or "en").lower().replace("_", "-").split("-", 1)[0] == "de"
    caption_size = "Relative Position (%)" if german else "Relative position (%)"
    if not relative:
        caption_size = f"{width:g} × {depth:g} m"
        if german:
            caption_size = caption_size.replace(".", ",")
    pen.text((924, 24), caption_size, fill="#435a70", font=font(23), anchor="ra")
    pen.rectangle((left, top, right, bottom), fill="white", outline="#385673", width=4)
    for i in range(10 if relative else 1, math.ceil(width), 10 if relative else 1):
        pen.line((left+i*scale, top+3, left+i*scale, bottom-3), "#e3eaf0")
    for i in range(10 if relative else 1, math.ceil(depth), 10 if relative else 1):
        pen.line((left+3, top+i*scale, right-3, top+i*scale), "#e3eaf0")
    for zone in config["zones"]:
        x, y = left+zone["x"]*scale, top+zone["y"]*scale
        radius = min(zone["radius"]*scale, 1200)
        pen.ellipse((x-radius, y-radius, x+radius, y+radius), outline="#75a0b2", width=2)
        pen.text((min(max(x, 95), 865), y-14), zone["name"], anchor="ms", font=font(17), fill="#456275")
    for item in results or []:
        x, y = left+item["x"]*scale, top+item["y"]*scale
        color = "#0068c4" if item["type"]=="Person" else "#008473"
        pen.ellipse((x-11, y-11, x+11, y+11), fill=color, outline="white", width=2)
        label = item["type"] if german else ENGLISH_LABELS.get(item["type"], item["type"])
        pen.text((max(75,min(885,x)), y+15), label, anchor="mt", fill=color, font=font(17))
    caption = "Noch keine aktuelle Prüfung" if german else "No recent scan"
    if results is not None:
        count = sum(item["type"] == "Person" for item in results)
        people, others = ("Personen", "Weitere Treffer") if german else ("People", "Other detections")
        caption = f"{people}: {count}     {others}: {len(results) - count}"
    pen.text((36, 622), caption, fill="#193853", font=font(22))
    data = BytesIO()
    image.save(data, format="PNG")
    return data.getvalue()
