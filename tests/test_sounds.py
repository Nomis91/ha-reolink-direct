"""Exercise sound classification without an external model or recordings."""
import asyncio
from pathlib import Path
import sys
from types import ModuleType, SimpleNamespace
import unittest
from unittest.mock import Mock, patch

import numpy as np

package = ModuleType("test_audio_model")
package.__path__ = [str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct")]
with patch.dict(sys.modules, {package.__name__: package}):
    from test_audio_model import sounds
    from test_audio_model.yamnet import Yamnet


class SoundsTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.model = Mock()
        self.scores = np.zeros((1, 521), dtype=np.float32)
        self.model.predict.return_value = self.scores

    def predict(self, kinds=None, recent_cat=False):
        return sounds.classify(self.model, bytes(31200), kinds or sounds.SOUND_CLASSES, .35, recent_cat)

    def test_numpy_graph_and_output_bias(self):

        graph = Yamnet(bytes(sounds.SIZE))
        graph.bias[70] = np.log(3)
        scores = graph.predict(np.zeros(15600, dtype=np.float32))
        self.assertEqual(scores.shape, (1, 521))
        self.assertAlmostEqual(float(scores[0, 70]), .75, places=5)
        self.assertTrue(np.all(scores[0, :70] == .5))

    def test_class_mapping_and_selection(self):
        self.assertEqual(len(sounds.SOUND_CLASSES), 10)
        self.assertEqual(self.predict(), [])
        for name, index in sounds.SOUND_CLASSES.items():
            self.scores.fill(0)
            self.scores[0, index] = .8
            self.assertEqual(self.predict(), [name])
            self.assertEqual(self.predict(set(sounds.SOUND_CLASSES) - {name}), [])
        self.assertEqual(self.model.predict.call_args.args[0].shape, (15600,))

    def test_confusions(self):
        self.scores[0, 20] = .79
        self.scores[0, 78] = .94
        self.assertEqual(self.predict(["baby_cry"]), [])
        self.scores[0, 78] = 0
        self.assertEqual(self.predict(recent_cat=True), [])
        self.scores[0, 435] = .9
        self.assertEqual(self.predict(["glass_break"]), [])
        self.scores[0, 437] = .26
        self.assertEqual(self.predict(["glass_break"]), ["glass_break"])
        self.scores[0, 350] = .7
        self.assertEqual(self.predict(["doorbell"]), ["doorbell"])

    async def test_shared_session_no_backlog_and_power_gate(self):
        hass = SimpleNamespace(data={sounds.CACHE: self.model},
                               async_create_background_task=lambda work, name: asyncio.create_task(work),
                               async_add_executor_job=asyncio.to_thread)
        monitor = SimpleNamespace(entry=SimpleNamespace(runtime_data=SimpleNamespace(hass=hass), options={}),
                                  sound_job=None, sound_retry=0, allowed=True, kinds=["dog_bark"],
                                  update=Mock(), trigger=Mock(), level=-28, model_status="waiting")
        listener = sounds.SoundClassifier(monitor)
        self.scores[0, 70] = .9
        for _ in range(20):
            listener.feed(bytes(3200))
        await monitor.sound_job
        monitor.trigger.assert_called_once_with("dog_bark")
        self.assertEqual(monitor.model_status, "ready")
        self.model.predict.assert_called_once()
        monitor.allowed = False
        for _ in range(5):
            listener.feed(bytes(3200))
        await monitor.sound_job
        monitor.trigger.assert_called_once()

    async def test_failure_isolated_and_backoff(self):
        hass = SimpleNamespace(data={}, config=Mock(), async_add_executor_job=Mock(side_effect=OSError()))
        monitor = SimpleNamespace(entry=SimpleNamespace(runtime_data=SimpleNamespace(hass=hass)),
                                  update=Mock(), trigger=Mock(), level=-28, channel=1, sound_job=None)
        listener = sounds.SoundClassifier(monitor)
        with self.assertLogs("test_audio_model.sounds"):
            await listener.evaluate(bytes(31200), sounds.monotonic())
        self.assertEqual(monitor.model_status, "error")
        self.assertGreater(monitor.sound_retry, sounds.monotonic())
        monitor.trigger.assert_not_called()
