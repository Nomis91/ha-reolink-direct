"""Rules for the opt-in camera features, independent of HA and live devices."""
import unittest
from pathlib import Path
from runpy import run_path

api = run_path(str(Path(__file__).parents[1] / "custom_components/reolink_direct/insights.py"))


def position(x=20):
    return {"type": "person", "image_x_pct": x, "image_y_pct": 70, "confidence": .54}


class InsightTests(unittest.TestCase):
    def test_outage_retains_index_without_claiming_playback(self):
        rows = [{"start": 10, "end": 22, "kind": "people", "label": "person", "thumb": None}]
        result = api["local_archive"](rows, 15, 30)
        self.assertEqual(result["events"], [(15, "people", "analysis")])
        self.assertEqual(result["files"], [])
        self.assertTrue(result["local_only"])
        self.assertIsNone(api["local_archive"](rows, 22, 30))

    def test_moving_outside_plan_drops_old_projection(self):
        tracks = api["Tracks"]()
        settings = {**api["DEFAULTS"], "tracking": True}
        tracks.update("a", settings, [position()], 0)
        point = tracks.read(0)[0]["route"][-1]
        point.update(plan="room", u=1, v=2, floor="ground")
        tracks.update("a", settings, [position(25)], 1)
        self.assertEqual(point["x"], 25)
        self.assertFalse({"u", "v", "plan", "floor"}.intersection(point))

    def test_configuration_rejects_bad_services_and_camera(self):
        default = api["DEFAULTS"]
        self.assertFalse(any(default[k] for k in ("index", "notify", "tracking", "repairs")))
        check = api["validate"]
        self.assertEqual(check(default, {"b"}, [], []), default)
        for override in ({"targets": ["a"]}, {"notify": "light.turn_off"}, {"window": True},
                         {"quiet_from": "24:00"}, {"profile": "faster"}, {"secret": 1},
                         {"presence": "person.unknown"}, {"media": "http://example.org"}):
            with self.assertRaises(ValueError):
                check({**default, **override}, {"b"}, [], [])

    def test_quiet_overnight_and_escalation(self):
        alarm = api["Alert"]()
        settings = {**api["DEFAULTS"], "notify": "mobile_app_test", "duration": 30,
                    "quiet_from": "22:30", "quiet_to": "07:00"}
        def check(t, clock="11:00", away=True, hits=True):
            return alarm.observe(settings, t, clock, away, [position()] if hits else [], 10)
        self.assertIsNone(check(0, "23:00"))
        self.assertIsNone(check(2, "06:59"))
        self.assertIsNone(check(3, away=False))
        self.assertEqual(check(5), "normal")
        self.assertIsNone(check(25))
        self.assertEqual(check(35), "urgent")
        self.assertIsNone(check(45))
        check(46, hits=False)
        self.assertIsNone(check(50))
        self.assertEqual(check(500), "normal")
        self.assertEqual(check(950), "normal")

    def test_tracks_expire_and_ambiguity_does_not_merge(self):
        tracks = api["Tracks"]()
        a = {**api["DEFAULTS"], "tracking": True, "targets": ["b"], "window": 40}
        first = position()
        tracks.update("a", a, [first], 0)
        second = position(23)
        tracks.update("a", a, [second], 10)
        self.assertEqual(second["track_id"], first["track_id"])
        self.assertEqual(second["dwell_s"], 10)
        moved = position()
        tracks.update("b", a, [moved], 20)
        self.assertEqual(moved["track_id"], first["track_id"])
        self.assertTrue(moved["estimated"])
        self.assertEqual(len(tracks.read(20)[0]["route"]), 2)
        self.assertFalse(tracks.read(61))
        pair = [position(), position(70)]
        tracks.update("a", a, pair, 100)
        third = position()
        tracks.update("b", a, [third], 110)
        self.assertNotIn(third["track_id"], {p["track_id"] for p in pair})
        tracks.clear("a")
        self.assertEqual(len(tracks.read(110)), 1)

    def test_feedback_requires_confirmation_and_separates_day_night(self):
        history = {}
        for i in range(3):
            api["rate"](history, "person", "day", "false", position())
        self.assertAlmostEqual(api["recommend"](history["person/day"]), .59)
        self.assertEqual(api["threshold"](history, "person", "day"), 0)
        api["apply"](history["person/day"])
        self.assertEqual(api["threshold"](history, "person", "night"), 0)
        self.assertAlmostEqual(api["threshold"](history, "person", "day"), .59)
        self.assertIn("before", history["person/day"])
        self.assertEqual(history["person/day"]["false"], 0)

    def test_rollup_and_recovery(self):
        stats = api["Health"]()
        self.assertEqual(stats.report(0)["state"], "pending")
        for t in (1, 2, 3):
            stats.capture(t, 2, "TimeoutError", None)
        stats.connection(4, False)
        stats.connection(5, False)
        self.assertEqual(stats.report(5)["outages"], 1)
        self.assertEqual(stats.report(5)["state"], "problem")
        stats.connection(6, True)
        stats.capture(7, .2, None, b"frame")
        self.assertEqual(stats.report(7)["timeouts"], 3)
        self.assertEqual(stats.report(7)["error_pct"], 75)
        self.assertEqual(stats.report(7)["state"], "ok")
        self.assertIsNone(stats.report(87000)["error_pct"])

    def test_index_merges_across_batches_bounds_and_overlaps(self):
        rows = []
        for t in [10, 13, 16, 55]:
            api["append_sample"](rows, t, t+3, ["person", "dog"], "preview")
        self.assertEqual(len(rows), 4)
        result = {"events": [(12, "motion", "camera")], "until": 20}
        api["attach"](result, rows, 12)
        self.assertEqual(len(result["analysis"]), 2)
        self.assertEqual(result["analysis"][0]["end"], 19)
        self.assertIn((12, "people", "analysis"), result["events"])
        self.assertIn((12, "motion", "camera"), result["events"])
        for t in range(1000, 13000, 10):
            api["append_sample"](rows, t, t+3, ["cat"], "preview")
        self.assertLessEqual(len(rows), 1000)
        self.assertLessEqual(sum(bool(x["thumb"]) for x in rows), 32)

    def test_fresh_frame_restores_battery_camera_health(self):
        stats = api["Health"]()
        stats.connection(20, False)
        stats.capture(21, 1, "TimeoutError", None)
        self.assertEqual(stats.report(21)["state"], "problem")
        stats.capture(22, 1, None, b"live")
        self.assertEqual(stats.report(22)["state"], "ok")
        self.assertEqual(stats.report(22)["outages"], 1)

    def test_profile_respects_floor(self):
        target = api["interval"]
        self.assertEqual(target("off", 20, False, True, True), 20)
        self.assertGreater(target("eco", 20, False, False, True), 20)
        self.assertLess(target("balanced", 20, True, False, False),
                        target("balanced", 20, False, False, False))
        self.assertGreaterEqual(target("performance", 20, True, False, False), 20)
        self.assertGreater(target("performance", 20, True, True, False), 20)
