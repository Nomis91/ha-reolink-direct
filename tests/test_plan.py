"""Plan projection and per-channel storage without a camera or running HA."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import ModuleType, SimpleNamespace
import json
import sys
import unittest
from unittest.mock import Mock, patch

ROOT = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"
package = ModuleType("plan_test")
package.__path__ = [str(ROOT)]
dispatcher = SimpleNamespace(async_dispatcher_send=Mock())
with patch.dict(sys.modules, {"plan_test": package, "homeassistant.helpers.dispatcher": dispatcher}):
    from plan_test import plan


class PlanTest(unittest.TestCase):
    def setUp(self):
        self.entry = SimpleNamespace(title="Camera", data={})
        self.hass = SimpleNamespace(config_entries=SimpleNamespace(
            async_update_entry=lambda entry, data: setattr(entry, "data", data)))
        self.room = dict(width=5, depth=4, name="Room", points=[[0, 0], [1, 0], [1, 1], [0, 1]])
        self.check = SimpleNamespace(state="unknown", reference=None)
        self.scanner = SimpleNamespace(channel=0, signal="test", room=SimpleNamespace(
            config=self.room, check=self.check), coordinator=SimpleNamespace(config_entry=self.entry),
            plan_frame=None, plan_failed=False)
        self.config = dict(plan="House", floor="Ground", width=200, height=100,
                           source=[[0, 0], [2, 0]], target=[[50, 20], [50, 60]],
                           classes=["person", "dog"], ttl=30)
        self.now = datetime.now(timezone.utc)
        self.positions = [
            dict(type=kind, confidence=.9, floor=point)
            for kind, point in zip(["person", "person", "dog", "cat", "dog", "dog", "dog"],
                                   [dict(x=0, y=0), dict(x=2, y=0), dict(x=1, y=1),
                                    dict(x=1, y=1), None, dict(x=-1, y=0), dict(x=5, y=1)])
        ]
        self.scanner.plan_frame = (self.room, self.now, self.positions, False)

    def save(self, config, revision="", channel=0):
        return plan.update_plan(self.hass, self.entry, channel, revision, config, self.scanner)

    def test_rotation_duplicates_and_deadline(self):
        self.save(self.config)
        data, delay = plan.attributes(self.scanner, self.now)
        self.assertEqual(delay, 30)
        self.assertEqual([(m["type"], m["x_pct"], m["y_pct"]) for m in data["markers"]],
                         [("person", 50, 20), ("person", 50, 60), ("dog", 40, 40)])
        self.assertEqual(data["markers"][2]["timestamp"], self.now.isoformat())
        self.scanner.plan_failed = True
        stale, delay = plan.attributes(self.scanner, self.now + timedelta(seconds=29))
        self.assertTrue(stale["stale"])
        self.assertEqual(stale["markers"], data["markers"])
        self.assertEqual(delay, 1)
        expired, delay = plan.attributes(self.scanner, self.now + timedelta(seconds=30))
        self.assertIsNone(delay)
        self.assertEqual(expired["markers"], [])
        self.assertEqual(expired["status"], "expired")

    def test_reload_channels_delete_and_conflict(self):
        first = self.save(self.config)
        second = self.save(dict(self.config, floor="First"), channel=1)
        self.entry.data = json.loads(json.dumps(self.entry.data))
        self.assertEqual(plan.channel_plan(self.entry, 0), first)
        self.assertEqual(plan.channel_plan(self.entry, 1), second)
        with self.assertRaisesRegex(ValueError, "plan_conflict"):
            self.save(None)
        self.save(None, first["revision"])
        self.assertIsNone(plan.channel_plan(self.entry, 0)["config"])
        self.assertEqual(plan.channel_plan(self.entry, 1), second)

    def test_geometry_and_perspective(self):
        self.save(self.config)
        self.check.reference = {}
        self.assertEqual(plan.attributes(self.scanner, self.now)[0]["markers"], [])
        self.check.state = "matching"
        self.scanner.plan_frame = (self.room, self.now, self.positions, True)
        self.assertEqual(len(plan.attributes(self.scanner, self.now)[0]["markers"]), 3)
        self.check.state = "check_required"
        self.assertEqual(plan.attributes(self.scanner, self.now)[0]["markers"], [])
        self.scanner.room.config = dict(self.room, width=6)
        self.assertEqual(plan.attributes(self.scanner, self.now)[0]["status"], "room_changed")

    def test_plan_units(self):
        self.save(dict(self.config, width=.2, height=.1, bounds=[-2, 1]))
        data, _ = plan.attributes(self.scanner, self.now)
        self.assertEqual(data["bounds"], [-2, 1])
        self.assertEqual((data["width"], data["height"]), (.2, .1))
        self.assertEqual(data["markers"][2]["x_pct"], 40)

    def test_validation(self):
        for change in (dict(ttl=True), dict(bounds=[0, None]), dict(width=float("nan")), dict(classes=["invalid"]),
                       dict(source=[[0, 0], [0, 0]]), dict(target=[[0, 0], [101, 100]])):
            with self.assertRaisesRegex(ValueError, "plan_invalid"):
                self.save(dict(self.config, **change))
        self.scanner.room.config = None
        with self.assertRaisesRegex(ValueError, "plan_room_required"):
            self.save(self.config)
