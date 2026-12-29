"""Source labels and automation attributes for every translated entity."""
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"
sys.path.append(str(ROOT))
from origin import origin_for, presence_origin


class EntityOriginTest(unittest.TestCase):
    def test_all_names_match_source(self):
        for file in [ROOT / "strings.json", *(ROOT / "translations").glob("*.json")]:
            entities = json.loads(file.read_text("utf8"))["entity"]
            for domain, entries in entities.items():
                for key, translation in entries.items():
                    source = origin_for(key, key == "people_combined")
                    labels = {"camera": "Kamera", "local": "Lokal", "combined": "Kamera + lokal",
                              "wyoming": "Wyoming"} if file.stem == "de" else {
                        "camera": "Camera", "local": "Local", "combined": "Camera + local", "wyoming": "Wyoming"}
                    self.assertTrue(translation["name"].endswith(" · " + labels[source]), (file, domain, key))
            self.assertIn("people_combined", entities["binary_sensor"])

    def test_camera_and_local_settings(self):
        for name in ("motion", "people", "ai_people", "sub", "battery", "vehicle", "ir_lights"):
            self.assertEqual(origin_for(name, False), "camera")
        for name in ("local_person", "people_count", "baby_cry", "room_plan", "live_status", "scan_mode"):
            self.assertEqual(origin_for(name, True), "local")
        self.assertEqual(origin_for("people", True), "combined")
        self.assertEqual(origin_for("word_example", True), "wyoming")

    def test_actual_trigger(self):
        self.assertEqual(presence_origin(True, True), "combined")
        self.assertEqual(presence_origin(None, True), "local")
        self.assertEqual(presence_origin(True, False), "camera")
        self.assertIsNone(presence_origin(False, False))
