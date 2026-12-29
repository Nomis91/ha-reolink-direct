"""Directional crossings from consecutive scan results without camera access."""
from pathlib import Path
import sys
import unittest
from types import SimpleNamespace

sys.path.append(str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"))
from tripwire import CrossingTracker, channel_line, update_line, validate_line


class TripwireTest(unittest.TestCase):
    def setUp(self):
        self.tracker = CrossingTracker()
        self.line = {
            "name": "Gate", "points": [[.2, .5], [.8, .5]], "enabled": True,
            "side_a": "Outside", "side_b": "Inside", "max_gap": 10, "classes": [0, 2],
        }
        self.config = {"revision": "one", "line": self.line}

    def observe(self, seconds, *centres):
        hits = [(kind, .91, x, y) for kind, x, y in centres]
        return self.tracker.observe(self.config, hits, seconds)

    def test_return_and_band_jitter(self):
        sequence = [.35, .39, .49, .505, .49, .54, .51, .49, .51, .61, .4]
        events = []
        for i, y in enumerate(sequence):
            events.extend(self.observe(i, (0, .5, y)))
        self.assertEqual(events, [(0, "a_to_b"), (0, "b_to_a")])

    def test_segment_end_and_non_selected_classes(self):
        self.observe(0, (0, .1, .4), (16, .6, .4))
        self.assertEqual(self.observe(1, (0, .1, .6), (16, .6, .6)), [])

    def test_no_guess_across_missing_frames_or_gap(self):
        self.observe(0, (0, .5, .4))
        self.observe(1)
        self.assertEqual(self.observe(2, (0, .5, .6)), [])
        self.assertEqual(self.observe(13, (0, .5, .4)), [])
        self.config["revision"] = "two"
        self.assertEqual(self.observe(14, (0, .5, .6)), [])
        self.assertEqual(self.observe(15, (0, .5, .15)), [])

    def test_ambiguous_pairs_are_not_matched(self):
        self.observe(1, (0, .45, .4), (0, .55, .4))
        self.assertEqual(self.observe(2, (0, .5, .6)), [])
        self.assertEqual(self.observe(3, (0, .45, .4), (0, .55, .4)), [])

    def test_multiple_independent_detections(self):
        self.observe(1, (0, .25, .6), (0, .75, .4), (2, .25, .4))
        self.assertEqual(self.observe(2, (0, .25, .4), (0, .75, .6), (2, .25, .6)),
                         [(0, "b_to_a"), (0, "a_to_b"), (2, "a_to_b")])

    def test_reverse_line_and_pause(self):
        self.line["points"].reverse()
        self.observe(0, (0, .5, .4))
        self.assertEqual(self.observe(1, (0, .5, .6)), [(0, "b_to_a")])
        self.line["enabled"] = False
        self.assertFalse(self.observe(2, (0, .5, .5)))
        self.line["enabled"] = True
        self.assertFalse(self.observe(3, (0, .5, .4)))

    def test_channels_revision_conflicts_and_validation(self):
        entry = SimpleNamespace(data={"setup_steps": {"0": "done"}})
        hass = SimpleNamespace(config_entries=SimpleNamespace(
            async_update_entry=lambda entry, data: setattr(entry, "data", data)
        ))
        saved = update_line(hass, entry, 0, "", self.line, 80)
        self.assertIsNone(channel_line(entry, 1)["line"])
        with self.assertRaisesRegex(ValueError, "line_conflict"):
            update_line(hass, entry, 0, "", None, 80)
        update_line(hass, entry, 0, saved["revision"], None, 80)
        self.assertIsNone(channel_line(entry, 0)["line"])
        self.assertIn("setup_steps", entry.data)
        for invalid in [{"side_b": "outside"}, {"classes": []}, {"max_gap": 0},
                        {"points": [[0, 0], [.01, .01]]}, {"classes": [80]},
                        {"points": [[0, 0], [1, float("nan")]]}, {"enabled": 1}]:
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                validate_line({**self.line, **invalid}, 80)
