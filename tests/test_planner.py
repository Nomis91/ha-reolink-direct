"""The shared floor planner reads completed local scans only."""

import asyncio
import sys
import unittest
from copy import deepcopy
from datetime import UTC, datetime, timedelta
from pathlib import Path
from types import ModuleType, SimpleNamespace
from unittest.mock import AsyncMock, Mock, patch

package = ModuleType("planner_test")
package.__path__ = [
    str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct")
]
dispatcher = SimpleNamespace(async_dispatcher_send=Mock())
with patch.dict(
    sys.modules,
    {"planner_test": package, "homeassistant.helpers.dispatcher": dispatcher},
):
    from planner_test.planner import Planner, geometry


class PlannerTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.now = datetime.now(UTC)
        self.store = SimpleNamespace(
            async_load=AsyncMock(return_value=None), async_save=AsyncMock()
        )
        self.planner = Planner(self.store)
        self.config = {"width": 8, "depth": 4, "name": "Küche", "points": []}
        self.check = SimpleNamespace(state="matching", reference=True)
        self.items = [
            {"type": "person", "floor": {"x": 2, "y": 0}, "track_id": "abc"},
            {"type": "chair", "floor": {"x": 8, "y": 4}},
            {"type": "chair", "floor": {"x": 0, "y": 2}},
            {"type": "dog", "floor": None},
            {"type": "cat", "floor": {"x": -1, "y": 0}},
        ]
        self.scanner = SimpleNamespace(
            closed=False,
            room=SimpleNamespace(config=self.config, check=self.check),
            effective_interval=30,
            coordinator=SimpleNamespace(last_update_success=True),
            plan_failed=False,
            plan_frame=(self.config, self.now, self.items, True),
        )
        entry = SimpleNamespace(
            title="Camera", runtime_data=SimpleNamespace(scanners=[0, 1])
        )
        self.cams = {k: (entry, n, self.scanner) for n, k in enumerate(("a", "b"))}
        self.binding = {
            "key": "a",
            "geometry": geometry(self.config),
            "x": 50,
            "y": 0,
            "w": 50,
            "h": 100,
            "rotation": 90,
        }
        self.room = {
            "id": "r1",
            "level": "EG",
            "name": "Küche",
            "x": 1,
            "y": 3,
            "w": 8,
            "h": 4,
            "cameras": [self.binding, dict(self.binding, key="b", x=0, rotation=0)],
        }
        self.plan = {"ttl": 60, "rooms": [self.room]}

    async def save(self, revision=""):
        return await self.planner.request(
            self.cams, lambda: self.now, plan=deepcopy(self.plan), revision=revision
        )

    async def read(self, seconds=0):
        return await self.planner.request(
            self.cams, lambda: self.now + timedelta(seconds=seconds)
        )

    async def test_project_two_partial_views_and_all_rotations(self):
        data = await self.save()
        left, right = data["cameras"]
        self.assertEqual(
            [(i["x"], i["y"]) for i in left["items"]], [(9, 4), (5, 7), (7, 3)]
        )
        self.assertEqual(
            right["items"][0], {"type": "person", "x": 2, "y": 3, "track_id": "abc"}
        )
        for rotation, xy in [(180, (8, 7)), (270, (5, 6))]:
            self.binding["rotation"] = rotation
            data = await self.save(data["revision"])
            marker = data["cameras"][0]["items"][0]
            self.assertEqual((marker["x"], marker["y"]), xy)
        self.assertEqual(
            self.store.async_save.call_args.args[0].keys(), {"plan", "revision"}
        )

    async def test_expiry_failure_calibration_and_offline(self):
        data = await self.save()
        self.assertEqual((await self.read(60))["cameras"][0]["status"], "expired")
        self.scanner.plan_failed = True
        self.assertFalse((await self.read())["cameras"][0]["items"])
        self.scanner.plan_failed = False
        self.check.state = "check_required"
        self.assertEqual((await self.read())["cameras"][0]["status"], "check")
        self.check.state = "matching"
        self.scanner.plan_frame = (dict(self.config), self.now, self.items, True)
        self.assertFalse((await self.read())["cameras"][0]["items"])
        self.config["width"] = 9
        self.assertEqual((await self.read())["cameras"][0]["status"], "changed")
        self.cams.pop("b")
        data = await self.save(data["revision"])
        self.assertEqual(data["cameras"][1]["status"], "offline")
        self.assertEqual(data["plan"], self.plan)

    async def test_frame_expires_while_saving(self):
        async def delay(_data):
            self.now += timedelta(seconds=60)

        self.store.async_save.side_effect = delay
        data = await self.save()
        self.assertEqual(data["now"], self.now.timestamp())
        self.assertEqual(data["cameras"][0]["status"], "expired")
        self.assertFalse(data["cameras"][0]["items"])

    async def test_camera_unloaded_during_save(self):
        async def unload(_data):
            self.scanner.closed = True
            del self.cams["a"][0].runtime_data

        self.store.async_save.side_effect = unload
        data = await self.save()
        self.assertEqual(data["plan"], self.plan)
        self.assertEqual(
            data["cameras"][0], {"key": "a", "status": "offline", "items": []}
        )

    async def test_invalid_inputs_and_optimistic_lock(self):
        for changes in (
            {"x": -1},
            {"w": 51},
            {"h": float("nan")},
            {"rotation": True},
            {"key": "b"},
            {"key": "unknown"},
            {"geometry": "wrong"},
            {"extra": 1},
        ):
            self.room["cameras"][0] = dict(self.binding, **changes)
            with self.assertRaises(ValueError):
                await self.save()
        self.room["cameras"][0] = self.binding
        self.store.async_save.assert_not_awaited()
        results = await asyncio.gather(self.save(), self.save(), return_exceptions=True)
        self.assertEqual(sum(isinstance(x, ValueError) for x in results), 1)
        self.store.async_load.assert_awaited_once()
        data = await self.read()
        self.store.async_save.side_effect = OSError()
        self.plan["rooms"] = []
        with self.assertRaises(OSError):
            await self.save(data["revision"])
        self.assertEqual(await self.read(), data)
        self.store.async_load.return_value = {k: data[k] for k in ("plan", "revision")}
        self.planner = Planner(self.store)
        self.assertEqual(await self.read(), data)
