"""On-demand local YAMNet analysis of the existing 16 kHz microphone stream."""
import asyncio
from collections import deque
from hashlib import sha256
import logging
from pathlib import Path
from time import monotonic
from urllib.request import urlopen

from .detection import SOUND_CLASSES

_LOGGER = logging.getLogger(__name__)
URL = ("https://huggingface.co/mydubber-org/yamnet-onnx/resolve/"
       "fc1697c7001385c7aead5a7411cf0474a4812a5d/yamnet.onnx")
DIGEST = "844ee869ca5426d12c6aa1876280c40099487bda74827da1ccbeeaffbe7143dd"
SIZE = 16093406
CACHE = "reolink_direct_yamnet"


def load_model(directory):
    """Run on a worker. Verify the pinned graph before opening it."""
    import onnxruntime as ort

    path = Path(directory) / "yamnet-v1.onnx"
    if not path.is_file() or sha256(path.read_bytes()).hexdigest() != DIGEST:
        with urlopen(URL, timeout=40) as response:
            data = response.read(SIZE + 1)
        if sha256(data).hexdigest() != DIGEST:
            raise ValueError("Invalid YAMNet checksum")
        path.parent.mkdir(parents=True, exist_ok=True)
        temp = path.with_suffix(".tmp")
        temp.write_bytes(data)
        temp.replace(path)
    options = ort.SessionOptions()
    options.intra_op_num_threads = 1
    options.inter_op_num_threads = 1
    return ort.InferenceSession(str(path), sess_options=options, providers=["CPUExecutionProvider"])


def classify(model, audio, kinds, threshold, recent_cat=False):
    """One 0.96 second YAMNet patch, 16 kHz mono signed little endian."""
    import numpy as np

    waveform = np.frombuffer(audio, dtype="<i2").astype(np.float32) / 32768
    scores = model.run(["output_0"], {"waveform": waveform})[0]
    if scores.shape != (1, 521):
        raise ValueError("Invalid sound scores")
    values = scores[0]
    hits = []
    for key in kinds:
        value = values[SOUND_CLASSES[key]]
        if key == "doorbell":
            value = max(value, values[350])  # Ding-dong
        if key == "glass_break" and values[435] >= threshold:
            # Glass alone includes clinking dishes. Require shattering as well.
            value = max(value, min(values[435], 2 * values[437]))
        if key == "baby_cry" and (recent_cat or values[78] >= threshold or values[76] > value):
            continue
        if value >= threshold:
            hits.append(key)
    return hits


class SoundClassifier:
    def __init__(self, monitor):
        self.monitor = monitor
        self.hass = monitor.entry.runtime_data.hass
        self.blocks = deque(maxlen=10)
        self.step = 0
        self.last_meow = float("-inf")

    def feed(self, block):
        """Overlap by half a second and drop work when inference falls behind."""
        self.blocks.append(block)
        self.step += 1
        if len(self.blocks) < 10 or self.step % 5:
            return
        monitor = self.monitor
        if monitor.sound_job and not monitor.sound_job.done():
            return
        if monotonic() < monitor.sound_retry:
            return
        monitor.sound_job = self.hass.async_create_background_task(
            self.evaluate(b"".join(self.blocks)[-31200:], monotonic()), "Reolink Direct YAMNet"
        )

    async def evaluate(self, audio, received):
        monitor = self.monitor
        cache = self.hass.data
        lock = cache.setdefault(CACHE + "_lock", asyncio.Lock())
        try:
            async with lock:
                if CACHE not in cache:
                    monitor.model_status = "loading"
                    directory = self.hass.config.path(".storage", "reolink_direct_models")
                    cache[CACHE] = await self.hass.async_add_executor_job(load_model, directory)
                if monotonic() - received > 2:
                    return
                hits = await self.hass.async_add_executor_job(
                    classify, cache[CACHE], audio, set(monitor.kinds) | {"cat_meow"},
                    monitor.entry.options.get("sound_score", 35) / 100,
                    received - self.last_meow < 2,
                )
        except Exception as exc:
            monitor.model_status = "error"
            monitor.sound_retry = monotonic() + 60
            _LOGGER.warning("YAMNet unavailable on channel %s (%s)", monitor.channel, type(exc).__name__)
            monitor.update(monitor.level)
            return
        if not monitor.allowed or monotonic() - received > 2:
            return
        if monitor.model_status != "ready":
            monitor.model_status = "ready"
            monitor.update(monitor.level)
        if "cat_meow" in hits:
            self.last_meow = received
        for key in hits:
            if key in monitor.kinds:
                monitor.trigger(key)
