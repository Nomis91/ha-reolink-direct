"""Run the integration on labelled camera frames, offline, using the pinned weights."""
from collections import Counter
from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
import sys
from types import ModuleType
import unittest

from PIL import Image


TESTS = Path(__file__).parent
COMPONENT = TESTS.parent / "custom_components" / "reolink_direct"


def load_vision():
    """Load production vision and inference without starting Home Assistant."""
    package = ModuleType("camera_frames")
    package.__path__ = [str(COMPONENT)]
    sys.modules[package.__name__] = package
    from camera_frames import inference, recognition, vision

    data = Path(os.environ["YOLOX_TEST_MODEL"]).read_bytes()
    if sha256(data).hexdigest() != vision.DIGEST:
        raise ValueError("Unexpected YOLOX test model")
    return inference.weights(data), vision, recognition


def frames(labels, width, quality):
    """Simulate JPEG camera feeds from a 2 by 3 sheet with pixel annotations."""
    scenes = json.loads(labels.read_text(encoding="utf-8"))
    if len(scenes) != 6:
        raise ValueError(f"{labels} must describe six frames")
    with Image.open(labels.with_suffix(".png")) as sheet:
        w, h = sheet.size
        for index, scene in enumerate(scenes):
            row, col = divmod(index, 2)
            bounds = (col*w//2, round(row*h/3), (col+1)*w//2, round((row+1)*h/3))
            frame = sheet.crop(bounds)
            targets = []
            for name, left, top, right, bottom in scene["targets"]:
                targets.append((name, (left/frame.width, top/frame.height,
                                       right/frame.width, bottom/frame.height)))
            if width:
                height = round(width*frame.height/frame.width)
                frame = frame.resize((width, height), Image.Resampling.BILINEAR)
            data = BytesIO()
            frame.save(data, format="JPEG", quality=quality)
            yield scene["id"], data.getvalue(), targets


def iou(first, second):
    left, top, right, bottom = first
    x1, y1, x2, y2 = second
    overlap = max(0, min(right, x2)-max(left, x1)) * max(0, min(bottom, y2)-max(top, y1))
    union = (right-left)*(bottom-top) + (x2-x1)*(y2-y1) - overlap
    return overlap / union if union else 0


def unmatched(targets, actual):
    """Keep the geometry of every missed target for size-specific evaluation."""
    remaining = list(targets)
    extras = []
    for label, box in actual:
        matches = [(iou(expected, box), i) for i, (name, expected) in enumerate(remaining)
                   if name == label]
        score, index = max(matches, default=(0, None))
        if score >= 0.30:
            remaining.pop(index)
        elif label == "person":
            extras.append(box)
    return remaining, extras


def compare(targets, actual):
    """One match per labelled box. Every unmatched person is a false alarm."""
    remaining, extras = unmatched(targets, actual)
    return [label for label, _ in remaining], extras


def person_sizes(targets):
    """Group by visible fraction of the frame, independent of resolution."""
    sizes = Counter()
    for label, (_, top, _, bottom) in targets:
        if label == "person":
            height = bottom - top
            sizes["small" if height < .20 else "medium" if height < .50 else "large"] += 1
    return sizes


def benchmark(labels, model, vision, recognition):
    """Report each miss, duplicate and blank-frame alarm, including stress cases."""
    for width, quality in ((None, 90), (640, 75), (320, 45), (160, 35)):
        total, missed = Counter(), Counter()
        extras = blank = alarms = 0
        print(f"\n{width or 'native'} JPEG {quality}", flush=True)
        for path in labels:
            for scene, data, targets in frames(path, width, quality):
                boxes = vision.preview_boxes(model, data, range(80))
                actual = [(recognition.object_key(kind), coords)
                          for kind, _, *coords in boxes]
                remaining, additional = unmatched(targets, actual)
                expected, lost = person_sizes(targets), person_sizes(remaining)
                total.update(expected)
                missed.update(lost)
                extras += len(additional)
                if not expected:
                    blank += 1
                    alarms += bool(additional)
                if lost or additional:
                    print(f"{path.stem}/{scene} missed={dict(lost)} extra={len(additional)}")
        for group in ("small", "medium", "large"):
            print(f"{group} {total[group]-missed[group]}/{total[group]}", end="  ")
        print(f"people {sum(total.values())-sum(missed.values())}/{sum(total.values())}  "
              f"extra {extras}  blank alarms {alarms}/{blank}", flush=True)


class MatchingTest(unittest.TestCase):
    def test_sizes_describe_visible_people_including_missed_targets(self):
        targets = [("person", (0, 0, .1, .19)), ("person", (.2, 0, .4, .20)),
                   ("person", (.5, 0, .7, .50)), ("chair", (.8, 0, 1, .9))]
        self.assertEqual(person_sizes(targets), {"small": 1, "medium": 1, "large": 1})
        remaining, extra = unmatched(targets, [targets[1], targets[2], targets[2]])
        self.assertEqual(person_sizes(remaining), {"small": 1})
        self.assertEqual(extra, [targets[2][1]])

    def test_matching_requires_location_and_unique_detection(self):
        left = ("person", (0, 0, .2, .5))
        right = ("person", (.7, .4, .9, .8))
        missing, extras = compare([left, right], [left, left])
        self.assertEqual(missing, ["person"])
        self.assertEqual(extras, [left[1]])
        self.assertEqual(compare([], [right]), ([], [right[1]]))


@unittest.skipUnless(os.getenv("YOLOX_TEST_MODEL"), "Set YOLOX_TEST_MODEL for real image tests")
class CameraFrameTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model, cls.vision, cls.recognition = load_vision()

    def evaluate(self, labels, width=None, quality=90):
        totals = Counter()
        for scene, data, targets in frames(labels, width, quality):
            boxes = self.vision.preview_boxes(self.model, data, range(80))
            actual = [(self.recognition.object_key(kind), coords)
                      for kind, _, *coords in boxes]
            missing, extras = compare(targets, actual)
            people = sum(name == "person" for name, _ in targets)
            totals.update(people=people, objects=len(targets)-people, extra=len(extras),
                          missed=missing.count("person"), other=len(missing)-missing.count("person"))
            if missing or extras:
                print(f"{labels.stem}/{scene} {width or 'native'}: missed {missing}, extra people {len(extras)}")
            with self.subTest(scene=scene, width=width):
                self.assertEqual(extras, [])
                if not width:
                    self.assertEqual(missing, [])
                elif width == 320 and scene not in {"behind_boxes", "shadow_pair"}:
                    self.assertNotIn("person", missing)
        print(f"{labels.stem} {width or 'native'}: {dict(totals)}")
        return totals

    def public_labels(self):
        for name in ("depot", "sports", "guesthouse"):
            yield TESTS / "fixtures" / f"{name}.json"

    def test_reference_frames(self):
        for labels in self.public_labels():
            self.evaluate(labels)

    def test_low_resolution(self):
        for labels in self.public_labels():
            totals = self.evaluate(labels, 320, 45)
            self.assertLessEqual(totals["missed"], 2 if labels.stem == "sports" else 0)
            self.assertEqual(totals["other"], 0)

    def test_thumbnail_stress(self):
        totals = Counter()
        for labels in self.public_labels():
            totals.update(self.evaluate(labels, 160, 35))
        self.assertGreaterEqual(totals["people"] - totals["missed"], 8)
        self.assertGreaterEqual(totals["objects"] - totals["other"], 5)

    @unittest.skipUnless(os.getenv("REOLINK_TEST_SCENES"), "Optional private camera scenes")
    def test_external_frames(self):
        labels = Path(os.environ["REOLINK_TEST_SCENES"])
        self.evaluate(labels)
        low = self.evaluate(labels, 320, 45)
        self.assertEqual(low["missed"], 0)
        self.assertLessEqual(low["other"], 3)
        tiny = self.evaluate(labels, 160, 35)
        self.assertLessEqual(tiny["missed"], 1)


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Measure person detection on labelled camera sheets")
    parser.add_argument("labels", nargs="+", type=Path, help="Local JSON files with matching PNGs")
    benchmark(parser.parse_args().labels, *load_vision())
