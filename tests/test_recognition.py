from pathlib import Path
import sys
import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"))
from recognition import OBJECTS, Performance, native_status, summarize


class RecognitionTest(unittest.TestCase):
    def test_camera_summary(self):
        from recognition import detection_summary
        counts = {"dog": 1, "person": 2}
        self.assertEqual(detection_summary(counts, "de-DE"), "2 × Person, 1 × Hund")
        self.assertEqual(detection_summary(counts, "fr"), "2 × Person, 1 × Dog")
        self.assertEqual(detection_summary({}, "de"), "Keine Objekte")
        all_kinds = summarize([(i, .9, .1, .4) for i in range(80)])
        label = detection_summary(all_kinds, "en")
        self.assertLessEqual(len(label), 255)
        self.assertTrue(label.endswith("…"))
        self.assertEqual(len(all_kinds), 80)

    def test_all_coco_classes_and_distinct_counts(self):
        self.assertEqual(len(OBJECTS), 80)
        self.assertEqual(len(set(OBJECTS)), 80)
        hits = [(index, 0.9, 0.1, 0.1) for index in range(80)]
        counts = summarize(hits + hits[15:17])
        self.assertEqual(len(counts), 80)
        self.assertEqual(counts["dog"], 2)
        self.assertEqual(counts["cat"], 2)
        self.assertEqual(counts["cell_phone"], 1)
        self.assertEqual(counts["person"], 1)
        self.assertEqual(counts["toothbrush"], 1)
        self.assertEqual(summarize([]), {})

    def test_separate_timings_and_rolling_window(self):
        stats = Performance()
        self.assertIsNone(stats.status())
        stats.record(1, 1.125, 1.375, 1.5)
        stats.record(2, 2.25, 2.5, 2.75)
        stats.record(3, 3.125, 3.25, 3.75, failed=True)
        with patch("recognition.monotonic", return_value=6.75):
            data = stats.status()
        self.assertIsNone(data["analysis"])
        self.assertEqual((data["image"], data["wait"], data["total"]), (125, 125, 750))
        self.assertEqual((data["samples"], data["mean"], data["errors"]), (2, 187.5, 1))
        self.assertEqual(data["age"], 3)
        for i in range(30):
            stats.record(i+10, i+10.25, i+10.5, i+10.625)
        self.assertEqual(stats.status()["samples"], 30)
        self.assertEqual(stats.status()["errors"], 0)
        self.assertEqual(stats.status()["mean"], 125)

    def test_capture_timeouts_percentiles_and_wait(self):
        stats = Performance()
        stats.capture(35, 2, "TimeoutError")
        stats.capture(.5, 1, stream="sub", queue=.125)
        for i in range(1, 21):
            stats.record(0, .125, .375, .375 + i)
        data = stats.statistics()
        self.assertEqual(data["analysis"]["p95"], 19000)
        self.assertEqual(data["analysis"]["mean"], 10500)
        self.assertEqual(data["wait"]["mean"], 250)
        self.assertEqual(data["total"]["max"], 20375)
        self.assertEqual(data["capture"]["mean"], 500)
        self.assertEqual(data["transfer"]["mean"], 375)
        self.assertEqual(data["queue"]["mean"], 125)
        self.assertEqual((data["requests"], data["retries"], data["failures"]), (2, 1, 1))
        self.assertNotIn("at", data["latest"][0])
        self.assertEqual(data["latest"][1]["error"], "TimeoutError")

    def test_ai_state_is_channel_specific_and_missing_is_unknown(self):
        host = SimpleNamespace(ai_supported_types=Mock(return_value=["people", "dog_cat", "vehicle"]),
                               ai_detected=Mock(side_effect=[True, False, None]))
        coordinator = SimpleNamespace(host=host, last_update_success=True)
        self.assertEqual(native_status(coordinator, 3), {"people": True, "dog_cat": False, "vehicle": None})
        host.ai_detected.assert_called_with("vehicle", 3)
        host.ai_supported_types.return_value = []
        self.assertEqual(native_status(coordinator, 3), {})
        coordinator.last_update_success = False
        self.assertIsNone(native_status(coordinator, 3))
