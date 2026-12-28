"""Per-channel timing and class counts for the existing local YOLOX model."""
from collections import Counter, deque
from time import monotonic
from math import ceil

# COCO class indices in YOLOX output order. Floor projection has its own subset.
OBJECTS = (
    ("Person","Person"),
    ("Fahrrad","Bicycle"),
    ("Auto","Car"),
    ("Motorrad","Motorcycle"),
    ("Flugzeug","Airplane"),
    ("Bus","Bus"),
    ("Zug","Train"),
    ("Lkw","Truck"),
    ("Boot","Boat"),
    ("Ampel","Traffic light"),
    ("Hydrant","Fire hydrant"),
    ("Stoppschild","Stop sign"),
    ("Parkuhr","Parking meter"),
    ("Bank","Bench"),
    ("Vogel","Bird"),
    ("Katze","Cat"),
    ("Hund","Dog"),
    ("Pferd","Horse"),
    ("Schaf","Sheep"),
    ("Kuh","Cow"),
    ("Elefant","Elephant"),
    ("Bär","Bear"),
    ("Zebra","Zebra"),
    ("Giraffe","Giraffe"),
    ("Rucksack","Backpack"),
    ("Regenschirm","Umbrella"),
    ("Handtasche","Handbag"),
    ("Krawatte","Tie"),
    ("Koffer","Suitcase"),
    ("Frisbee","Frisbee"),
    ("Ski","Skis"),
    ("Snowboard","Snowboard"),
    ("Ball","Sports ball"),
    ("Drachen","Kite"),
    ("Baseballschläger","Baseball bat"),
    ("Baseballhandschuh","Baseball glove"),
    ("Skateboard","Skateboard"),
    ("Surfbrett","Surfboard"),
    ("Tennisschläger","Tennis racket"),
    ("Flasche","Bottle"),
    ("Weinglas","Wine glass"),
    ("Tasse","Cup"),
    ("Gabel","Fork"),
    ("Messer","Knife"),
    ("Löffel","Spoon"),
    ("Schüssel","Bowl"),
    ("Banane","Banana"),
    ("Apfel","Apple"),
    ("Sandwich","Sandwich"),
    ("Orange","Orange"),
    ("Brokkoli","Broccoli"),
    ("Karotte","Carrot"),
    ("Hotdog","Hot dog"),
    ("Pizza","Pizza"),
    ("Donut","Donut"),
    ("Kuchen","Cake"),
    ("Stuhl","Chair"),
    ("Sofa","Couch"),
    ("Topfpflanze","Potted plant"),
    ("Bett","Bed"),
    ("Esstisch","Dining table"),
    ("Toilette","Toilet"),
    ("Fernseher","TV"),
    ("Laptop","Laptop"),
    ("Maus","Mouse"),
    ("Fernbedienung","Remote"),
    ("Tastatur","Keyboard"),
    ("Handy","Cell phone"),
    ("Mikrowelle","Microwave"),
    ("Backofen","Oven"),
    ("Toaster","Toaster"),
    ("Spüle","Sink"),
    ("Kühlschrank","Refrigerator"),
    ("Buch","Book"),
    ("Uhr","Clock"),
    ("Vase","Vase"),
    ("Schere","Scissors"),
    ("Teddybär","Teddy bear"),
    ("Haartrockner","Hair dryer"),
    ("Zahnbürste","Toothbrush"),
)


def object_key(kind):
    return OBJECTS[kind][1].lower().replace(" ", "_")


def detection_summary(counts, language):
    """Keep the Home Assistant state short and stable across confidence changes."""
    german = language.lower().split("-")[0] == "de"
    if not counts:
        return "Keine Objekte" if german else "No objects"
    parts = []
    for kind, labels in enumerate(OBJECTS):
        count = counts.get(object_key(kind), 0)
        if count:
            parts.append(f"{count} × {labels[0 if german else 1]}")
    while len(", ".join(parts)) > 250:
        parts.pop()
    result = ", ".join(parts)
    return result + ", …" if len(parts) < len(counts) else result


def object_positions(hits, points=None):
    """Keep duplicate classes and image coordinates even without a calibrated floor."""
    if points is None:
        points = [None] * len(hits)
    return [
        {
            "type": object_key(kind),
            "confidence": round(float(score), 3),
            "image_x_pct": round(max(0, min(1, x)) * 100, 2),
            "image_y_pct": round(max(0, min(1, y)) * 100, 2),
            "floor": point,
        }
        for (kind, score, x, y), point in zip(hits, points, strict=True)
    ]


def summarize(hits):
    """Stable keys for automations, independent of the UI language."""
    return dict(Counter(object_key(kind) for kind, *_ in hits))


class Performance:
    """Keep durations only. No snapshots, coordinates or detections in history."""

    def __init__(self):
        self.recent = deque(maxlen=30)
        self.frames = deque(maxlen=30)

    def capture(self, duration, attempts, error=None, stream="main", queue=0):
        """One entry per physical request, including failed acquisitions."""
        self.frames.append({
            "at": monotonic(), "ms": round(duration * 1000, 1),
            "attempts": attempts, "error": error, "stream": stream,
            "queue": round(queue * 1000, 1),
        })

    @staticmethod
    def _summary(values):
        if not values:
            return {}
        ordered = sorted(values)
        return {
            "min": ordered[0], "max": ordered[-1],
            "mean": round(sum(ordered) / len(ordered), 1),
            "p95": ordered[ceil(len(ordered) * .95) - 1],
            "count": len(ordered),
        }

    def statistics(self):
        """Separate the time spent fetching a frame from waiting for the CPU."""
        complete = [s for s in self.recent if s["analysis"] is not None]
        stats = {key: self._summary([s[key] for s in complete])
                 for key in ("image", "analysis", "wait", "total")}
        stats["capture"] = self._summary([s["ms"] for s in self.frames if not s["error"]])
        successful = [s for s in self.frames if not s["error"]]
        stats["queue"] = self._summary([s["queue"] for s in successful])
        stats["transfer"] = self._summary([round(s["ms"] - s["queue"], 1) for s in successful])
        stats["requests"] = len(self.frames)
        stats["retries"] = sum(s["attempts"] > 1 for s in self.frames)
        stats["failures"] = sum(bool(s["error"]) for s in self.frames)
        stats["latest"] = [
            {**s, "age": max(0, round(monotonic()-s["at"]))}
            for s in reversed(self.frames)
        ]
        for row in stats["latest"]:
            del row["at"]
        return stats

    def record(self, started, received, begin, end, failed=False):
        self.recent.append({
            "at": end,
            "image": round(1000*(received-started), 1),
            "analysis": None if failed else round(1000*(end-begin), 1),
            "wait": round(1000*(begin-received), 1),
            "total": round(1000*(end-started), 1),
        })

    def status(self):
        if not self.recent:
            return None
        last = self.recent[-1]
        times = [sample["analysis"] for sample in self.recent if sample["analysis"] is not None]
        return {
            "image": last["image"], "analysis": last["analysis"],
            "wait": last["wait"], "total": last["total"],
            "mean": round(sum(times)/len(times), 1) if times else None,
            "samples": len(times), "errors": len(self.recent)-len(times),
            "age": max(0, round(monotonic()-last["at"])),
        }


def native_status(coordinator, channel):
    """Read the same channel-specific state as the integration's AI binary sensors."""
    host = coordinator.host
    if not coordinator.last_update_success:
        return None
    try:
        states = {}
        for kind in host.ai_supported_types(channel):
            active = (coordinator.event_value(channel, kind) if getattr(coordinator, "direct_events", False)
                      else host.ai_detected(kind, channel))
            states[kind] = active if isinstance(active, bool) else None
        return states
    except (KeyError, ValueError, TypeError, AttributeError):
        return None
