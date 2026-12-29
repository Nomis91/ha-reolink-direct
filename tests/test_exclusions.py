"""Exercise normalized area rules without Home Assistant, a camera or a model download."""
from pathlib import Path
from types import SimpleNamespace
import sys
import unittest
from unittest.mock import patch

sys.path.append(str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"))
from exclusions import channel_rules, contains, filter_boxes, filter_hits, update_rules, viewpoint
from vision import detect, preview_boxes


class ExclusionsTest(unittest.TestCase):
    def setUp(self):
        self.entry = SimpleNamespace(data={"setup_steps": {"0": "done"}})
        self.hass = SimpleNamespace(config_entries=SimpleNamespace(
            async_update_entry=lambda entry, data: setattr(entry, "data", data)
        ))
        self.region = {"name": "TV", "enabled": True, "classes": [0],
                       "points": [[0, 0], [.45, 0], [.45, .8], [0, .8]]}
        self.view = {"aspect": 16/9}

    def save(self, *regions, revision="", channel=0):
        return update_rules(self.hass, self.entry, channel, revision, list(regions), self.view, 80)

    def test_two_people_and_dog_same_frame(self):
        hits = [(0, .9, .2, .7), (0, .85, .6, .7), (16, .95, .2, .7)]
        self.assertEqual(filter_hits(hits, [self.region]), hits[1:])
        self.assertEqual(filter_hits(hits, [{**self.region, "enabled": False}]), hits)
        self.assertEqual(filter_hits(hits, [{**self.region, "classes": []}]), hits[1:2])
        self.assertEqual(filter_hits(hits, [self.region, {**self.region, "classes": [16]}]), hits[1:2])

    def test_clipped_preview_and_analysis_have_identical_anchor(self):
        for factor in (1, 2, 4):
            box = (.95, 0, -20*factor, 12*factor, 60*factor, 80*factor)
            with patch("vision.detect_boxes", return_value=((100*factor, 100*factor), [box])):
                hits = detect(None, b"", [0])
                boxes = preview_boxes(None, b"", [0], True)
            self.assertEqual(boxes[0][6], hits[0][2])
            self.assertEqual(boxes[0][5], hits[0][3])
            region = {**self.region, "points": [[0, 0], [.21, 0], [.21, .8], [0, .8]]}
            self.assertFalse(filter_hits(hits, [region]))
            self.assertFalse(filter_boxes(boxes, [region]))
            self.assertIsNone(filter_boxes(None, [region]))

    def test_boundary_and_concave_shapes(self):
        points = [[0, 0], [1, 0], [1, .2], [.2, .2], [.2, 1], [0, 1]]
        for p in ([0, 0], [.2, .2], [.2, .9], [.5, 0], [.1, .8]):
            self.assertTrue(contains(points, *p))
            self.assertTrue(contains(points[::-1], *p))
        self.assertFalse(contains(points, .3, .3))

    def test_save_is_per_channel_and_rejects_stale_draft(self):
        first = self.save(self.region)
        self.save({**self.region, "enabled": False}, channel=1)
        self.assertEqual(self.entry.data["setup_steps"], {"0": "done"})
        self.assertEqual(channel_rules(self.entry, 0), first)
        self.assertFalse(channel_rules(self.entry, 1)["regions"][0]["enabled"])
        with self.assertRaisesRegex(ValueError, "exclusion_conflict"):
            self.save()
        self.save(revision=first["revision"])
        self.assertFalse(channel_rules(self.entry, 0)["regions"])
        self.assertEqual(len(channel_rules(self.entry, 1)["regions"]), 1)

    def test_reject_unsafe_or_ambiguous_values(self):
        for change in ({"enabled": 1}, {"name": " "}, {"classes": [80]}, {"classes": [True]},
                       {"classes": [-1]}, {"classes": [0, 0]}, {"points": [[0, 0]]},
                       {"points": [[0, 0], [1, 1], [float("nan"), 1]]},
                       {"points": [[0, 0], [0, 1], [2, 1]]},
                       {"points": [[0, 0], [1, 1], [0, 1], [.8, 0]]},
                       {"points": [[0, 0], [.5, .5], [1, 1]]}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                self.save({**self.region, **change})
        with self.assertRaises(ValueError):
            self.save(*([self.region]*17))
        self.assertNotIn("local_exclusions", self.entry.data)

    def test_viewpoint_uses_optional_cached_metadata(self):
        host = SimpleNamespace(get_zoom=lambda channel: 0, ptz_pan_position=lambda channel: 12)
        self.assertEqual(viewpoint(host, 0, (640, 360)), {"aspect": 16/9, "zoom": 0, "pan": 12})
        self.assertEqual(viewpoint(SimpleNamespace(), 0, (1280, 720)), self.view)
