"""Verify audio lifecycle with simulated power transitions and no microphone."""
import asyncio
from pathlib import Path
import sys
from types import ModuleType, SimpleNamespace
import unittest
from unittest.mock import Mock, patch

package = ModuleType("power_audio_test")
package.CameraEntity = type("CameraEntity", (), {})
package.__path__ = [str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct")]
# Load numerical dependencies before restoring the temporary HA import stubs.
sys.path.append(package.__path__[0])
import detection
package.detection = detection
with patch.dict(sys.modules, {
    "power_audio_test.detection": detection,
    package.__name__: package,
    "homeassistant.components": SimpleNamespace(camera=None, ffmpeg=None, stt=None),
    "homeassistant.components.binary_sensor": SimpleNamespace(BinarySensorEntity=object),
    "homeassistant.components.sensor": SimpleNamespace(SensorEntity=object),
    "homeassistant.core": SimpleNamespace(callback=lambda f: f),
    "homeassistant.helpers.event": SimpleNamespace(async_call_later=Mock()),
    "homeassistant.helpers": SimpleNamespace(entity_registry=None),
}):
    from power_audio_test.audio import Monitor


class MonitorPowerTest(unittest.IsolatedAsyncioTestCase):
    async def test_pause_resume_and_separate_source(self):
        feed = SimpleNamespace(active=False)
        hass = SimpleNamespace(async_create_background_task=lambda coroutine, name: asyncio.create_task(coroutine))
        runtime = SimpleNamespace(battery_live={0: feed}, direct_audio={0: object()}, hass=hass)
        entry = SimpleNamespace(runtime_data=runtime, options={})
        monitor = Monitor(entry, 0)
        monitor.listeners["noise"] = Mock()
        started = asyncio.Event()

        async def listen():
            started.set()
            await asyncio.Event().wait()

        monitor.read_stream = listen
        monitor.sync_power()
        self.assertIsNone(monitor.task)
        for _ in range(2):
            feed.active = True
            monitor.sync_power()
            await asyncio.wait_for(started.wait(), 1)
            started.clear()
            monitor.update(-28)
            task = monitor.task
            monitor.sync_power()
            self.assertIs(monitor.task, task)
            feed.active = False
            monitor.sync_power()
            await asyncio.gather(task, return_exceptions=True)
            self.assertTrue(task.cancelled())
            self.assertIsNone(monitor.level)
        entry.options["audio_source"] = "camera.other"
        monitor.sync_power()
        await asyncio.wait_for(started.wait(), 1)
        monitor.listeners.clear()
        await monitor.stop()
