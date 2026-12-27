"""Signal processing for 100 ms of signed 16-bit mono audio at 16 kHz."""
from array import array
from collections import deque
from math import log10, sqrt
import re
from statistics import median
import sys


def matches(text, words):
    normalized = re.findall(r"\w+", text.casefold())
    for word in words:
        tokens = re.findall(r"\w+", word.casefold())
        if tokens and any(normalized[i:i + len(tokens)] == tokens for i in range(len(normalized))):
            yield word


class Detector:
    def __init__(self, threshold, duration):
        self.threshold = threshold
        self.duration = duration
        self.background = deque(maxlen=50)
        self.loud = 0
        self.active = 0
        self.quiet = 0
        self.history = deque(maxlen=5)
        self.clip = []

    def feed(self, frame):
        samples = array("h", frame)
        if sys.byteorder != "little":
            samples.byteswap()
        rms = sqrt(sum(x * x for x in samples) / len(samples))
        level = max(-96, round(20 * log10(max(0.1, rms) / 32768), 1))
        floor = median(self.background) if self.background else -65
        sound = level >= min(self.threshold, max(-52, floor + 10))
        self.background.append(level)
        self.loud = self.loud + 1 if level >= self.threshold else 0
        self.active = self.active + 1 if sound else 0
        self.quiet = 0 if sound else self.quiet + 1
        self.history.append(frame)
        clip = None
        if self.clip:
            self.clip.append(frame)
        elif self.active >= 2:
            self.clip = list(self.history)
        if self.clip and (self.quiet >= 7 or len(self.clip) >= 70):
            clip = b"".join(self.clip)
            self.clip = []
        return level, self.active >= 2, self.loud >= self.duration, clip
