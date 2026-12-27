"""Run with python -m unittest discover -s tests."""
from pathlib import Path
import sys
import unittest

sys.path.append(str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"))
from detection import Detector, matches


def frame(amplitude):
    return (amplitude.to_bytes(2, "little", signed=True)
            + (-amplitude).to_bytes(2, "little", signed=True)) * 800


class AudioTest(unittest.TestCase):
    def setUp(self):
        self.detector = Detector(-18, 4)
        for _ in range(10):
            self.assertEqual(self.detector.feed(frame(0)), (-96, False, False, None))

    def test_short_peak(self):
        self.assertEqual(self.detector.feed(frame(26000))[1:], (False, False, None))

    def test_call_requires_continuous_sound(self):
        for _ in range(3):
            self.assertFalse(self.detector.feed(frame(9000))[2])
        self.detector.feed(frame(0))
        for _ in range(3):
            self.assertFalse(self.detector.feed(frame(9000))[2])
        self.assertTrue(self.detector.feed(frame(9000))[2])
        self.assertFalse(self.detector.feed(frame(0))[2])

    def test_noise_and_silence(self):
        for _ in range(5):
            level, noise, call, clip = self.detector.feed(frame(1500))
        self.assertTrue(noise)
        self.assertFalse(call)
        for _ in range(7):
            clip = self.detector.feed(frame(0))[-1]
        self.assertTrue(clip.endswith(frame(0) * 7))
        self.assertIn(frame(1500) * 5, clip)

    def test_memory_bound(self):
        for _ in range(150):
            clip = self.detector.feed(frame(23000))[-1]
            self.assertLessEqual(len(self.detector.clip), 70)
            self.assertLessEqual(len(clip or b""), 224000)

    def test_words(self):
        self.assertEqual(list(matches("HILFE! Komm, bitte!", ["hilfe", "komm bitte"])), ["hilfe", "komm bitte"])
        self.assertEqual(list(matches("Nachhilfe und Hausaufgaben", ["hilfe", "haus"])), [])
        self.assertEqual(list(matches("Straße", ["strasse"])), ["strasse"])
