"""Synthetic local alignment checks, without camera access."""

from io import BytesIO
import json
from pathlib import Path
import random
import sys
import unittest

from PIL import Image, ImageChops, ImageDraw, ImageEnhance

sys.path.append(str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"))
from perspective import Perspective, fingerprint


def features(image):
    data = BytesIO()
    image.save(data, "JPEG")
    return fingerprint(data.getvalue())


class PerspectiveTest(unittest.TestCase):
    def setUp(self):
        self.scene = Image.new("L", (640, 480), 115)
        draw = ImageDraw.Draw(self.scene)
        rng = random.Random(42)
        for _ in range(160):
            x, y = rng.randrange(640), rng.randrange(480)
            draw.rectangle((x, y, x + rng.randrange(15, 80), y + rng.randrange(15, 80)),
                           fill=rng.randrange(240))
        self.saved = json.loads(json.dumps(features(self.scene)))
        self.reference = {"features": self.saved, "view": {"zoom": 0, "pan": 10}}
        self.tracker = Perspective()

    def observe(self, frame, **view):
        return self.tracker.observe(self.reference, frame, view)

    def test_partial_foreground_and_exposure(self):
        for left in (80, 200, 320):
            image = ImageChops.offset(self.scene, 6, 2)
            ImageDraw.Draw(image).ellipse((left, 50, left + 180, 470), fill=240)
            self.assertEqual(self.observe(features(ImageEnhance.Brightness(image).enhance(.7))),
                             "matching")

    def test_displacement_and_return(self):
        shifted = features(ImageChops.offset(self.scene, 56, -24))
        self.assertEqual([self.observe(shifted) for _ in range(3)],
                         ["unknown", "unknown", "check_required"])
        self.assertEqual(self.observe(self.saved), "check_required")
        self.assertEqual(self.observe(self.saved), "matching")

    def test_insufficient_evidence(self):
        for value in (0, 130, 255):
            self.assertIsNone(features(Image.new("L", (640, 480), value)))
        self.assertIsNone(features(ImageEnhance.Brightness(self.scene).enhance(.08)))
        self.assertIsNone(fingerprint(b"invalid"))
        for _ in range(4):
            self.assertEqual(self.observe(None, zoom=10), "unknown")

    def test_metadata(self):
        for view in ({"zoom": 5}, {"pan": 0}):
            self.tracker = Perspective()
            self.assertEqual(self.observe(self.saved), "matching")
            self.assertEqual([self.observe(self.saved, **view) for _ in range(3)],
                             ["unknown", "unknown", "check_required"])


if __name__ == "__main__":
    unittest.main()
