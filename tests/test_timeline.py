"""Event explanations without a running Home Assistant or camera."""
from pathlib import Path
from runpy import run_path
import ast
from types import SimpleNamespace
import unittest


ROOT = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"
Timeline = run_path(str(ROOT / "timeline.py"))["Timeline"]


class TimelineTests(unittest.TestCase):
    def setUp(self):
        self.log = Timeline()

    def test_webhook_and_poll_use_cached_values(self):
        body = ast.parse((ROOT / "__init__.py").read_text("utf8")).body
        coordinator = next(node for node in body if isinstance(node, ast.ClassDef)
                           and node.name == "CameraCoordinator")
        methods = [m for m in coordinator.body if getattr(m, "name", "") in
                   {"cached_states", "observe_events"}]
        scope = {}
        exec(compile(ast.Module(body=methods, type_ignores=[]), "cache", "exec"), scope)
        host = SimpleNamespace(channels=[2], motion_detected=lambda ch: False,
                               ai_supported_types=lambda ch: ["people"],
                               ai_detected=lambda kind, ch: active)
        camera = SimpleNamespace(host=host, timeline=self.log, direct_events=False)
        camera.cached_states = lambda ch: scope["cached_states"](camera, ch)
        active = True
        scope["observe_events"](camera, "webhook")
        active = False
        scope["observe_events"](camera, "poll")
        self.assertEqual([(r["source"], r["state"]) for r in self.log.read(2)
                          if r["kind"] == "people"], [("poll", "off"), ("webhook", "on")])

    def test_local_confirmation_extends_person_and_explains_expiry(self):
        self.log.report(0, {"people": False}, "baichuan")
        self.log.report(0, {"people": True}, "baichuan")
        self.log.image(0, {"person": 2, "dog": 1}, True)
        self.log.presence(0, True, "image", True)
        self.log.expire(0, "baichuan")
        self.log.presence(0, False, "hold_expired")
        rows = self.log.read(0)
        self.assertEqual([(r["state"], r["previous"], r["active"]) for r in rows
                          if r["kind"] == "people"], [
            ("off", True, False), ("confirmed", True, True),
            ("confirmed", True, True), ("on", False, True), ("off", None, False),
        ])
        self.assertEqual(rows[1]["reason"], "hold_expired")
        self.assertEqual(rows[2]["source"], "local_image")
        self.assertEqual({r["kind"]: r["count"] for r in rows if r["count"]}, {"person": 2, "dog": 1})

    def test_gap_is_private_and_never_a_negative_detection(self):
        self.log.report(0, {"motion": True}, "webhook")
        for _ in range(10):
            self.log.gap(0, "poll", TimeoutError("private"))
        self.log.report(0, {"motion": True}, "poll")
        self.log.gap(0, "poll", RuntimeError("private"))
        self.log.report(0, {"motion": None}, "poll")
        rows = self.log.read(0)
        self.assertEqual([r["reason"] for r in rows], ["unknown", "error", "timeout", "reported"])
        self.assertNotIn("private", str(rows))
        self.assertIsNone(rows[0]["active"])

    def test_manual_images_and_automatic_changes(self):
        self.log.image(0, {"cat": 1}, True)
        self.log.image(0, {"cat": 1}, True)
        self.log.image(0, {"cat": 1}, False)
        self.log.image(0, {}, True)
        self.assertEqual([(r["count"], r["automatic"]) for r in self.log.read(0)],
                         [(0, True), (1, False), (1, True)])

    def test_loss_of_local_confirmation_on_failure(self):
        for channel in (0, 1):
            self.log.report(channel, {"people": bool(channel)}, "baichuan")
            self.log.presence(channel, True, "image", True)
            self.log.gap(channel, "local_image", TimeoutError(), False)
            self.log.presence(channel, False, "unknown", False)
            row = self.log.read(channel)[0]
            self.assertEqual(row["state"], "unknown")
            self.assertIs(row["active"], True if channel else None)

    def test_limit_clear_and_channel_isolation(self):
        self.log.report(1, {"vehicle": True}, "recording_index")
        for i in range(300):
            self.log.report(0, {"motion": bool(i % 2)}, "poll")
        self.assertEqual(len(self.log.read(0)), 200)
        self.log.clear(0)
        self.assertEqual(self.log.read(0), [])
        self.assertEqual(len(self.log.read(1)), 1)
        self.log.report(0, {"motion": False}, "webhook")
        self.assertTrue(self.log.read(0)[0]["previous"])
