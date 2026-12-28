"""Offline load test with real event loop and simulated cameras."""
import asyncio
import importlib.util
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import AsyncMock, patch

path = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct/load_test.py"
spec = importlib.util.spec_from_file_location("benchmark", path)
benchmark = importlib.util.module_from_spec(spec)
spec.loader.exec_module(benchmark)


class LoadTestCase(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.test = benchmark.LoadTest()
        self.hass = SimpleNamespace(async_create_background_task=lambda coro, name: asyncio.create_task(coro, name=name))
        entry = SimpleNamespace(runtime_data=SimpleNamespace(battery_live={1: object()}))
        self.cameras = {
            key: (entry, channel, SimpleNamespace(interval=channel * 60, measure_load=AsyncMock(
                return_value={"analysis": 12, "capture": 2, "wait": 18, "total": 32})))
            for channel, key in enumerate(["first", "second"])
        }

    async def finish(self):
        await asyncio.gather(self.test.task, return_exceptions=True)
        return self.test.status()

    async def test_parallel_and_reserve(self):
        ready = asyncio.Event()

        async def sample():
            await asyncio.wait_for(ready.wait(), 1)
            return {"analysis": 12}

        self.cameras["first"][2].measure_load.side_effect = sample
        self.cameras["second"][2].measure_load.side_effect = lambda: ready.set() or {"analysis": 12}
        self.test.start(self.hass, self.cameras, list(self.cameras))
        with self.assertRaises(ValueError):
            self.test.start(self.hass, self.cameras, ["first"])
        report = await self.finish()
        self.assertEqual(report["state"], "complete")
        self.assertEqual(report["completed"], 6)
        self.assertEqual(report["target"], 40)
        self.assertEqual([r["recommended"] for r in report["rows"]], [40, 60])
        self.assertEqual(self.cameras["first"][2].interval, 0)
        self.assertEqual(benchmark.recommendations(report["rows"], [1, 82, 2]), 110)

    async def test_missing_frame(self):
        for keys in ([], ["missing"], ["first", "first"]):
            with self.assertRaises(ValueError):
                self.test.start(self.hass, self.cameras, keys)
        self.cameras["first"][2].measure_load.side_effect = ValueError("private")
        self.test.start(self.hass, self.cameras, list(self.cameras))
        report = await self.finish()
        self.assertEqual(report["state"], "partial")
        self.assertEqual(report["rows"][0]["errors"], 3)
        self.assertNotIn("private", str(report))
        self.assertIsNone(report["target"])

    async def test_stop_and_timeout(self):
        self.cameras["first"][2].measure_load.side_effect = asyncio.Event().wait
        self.test.start(self.hass, self.cameras, ["first"])
        await asyncio.sleep(0)
        self.test.stop()
        self.assertEqual((await self.finish())["state"], "cancelled")
        with patch.object(benchmark, "TIME_LIMIT", 0.02):
            self.test.start(self.hass, self.cameras, ["first"])
            self.assertEqual((await self.finish())["state"], "timeout")
