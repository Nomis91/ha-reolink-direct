"""Signal processing for 100 ms of signed 16-bit mono audio at 16 kHz."""
from array import array
from collections import deque
from math import log10, sqrt
import re
from statistics import median
import sys

import numpy as np


def matches(text, words):
    normalized = re.findall(r"\w+", text.casefold())
    for word in words:
        tokens = re.findall(r"\w+", word.casefold())
        if tokens and any(normalized[i:i + len(tokens)] == tokens for i in range(len(normalized))):
            yield word


# YAMNet AudioSet indices, independent of the camera's native AI classes.
SOUND_CLASSES = {
    "dog_bark": 70,
    "cat_meow": 78,
    "baby_cry": 20,
    "steps": 48,
    "doorbell": 349,
    "knocking": 353,
    "glass_break": 437,
    "car_horn": 302,
    "engine_start": 345,
    "smoke_alarm": 393,
}


class Siren:
    """Track repeated pitch reversals, ignoring silence, noise and steady tones."""

    def __init__(self, min_level, cycles):
        self.min_level = min_level
        self.cycles = cycles
        self.window = np.hanning(800)
        self.track = deque(maxlen=80)

    def feed(self, samples, level):
        # Use the last 50 ms for a 20 Hz frequency grid. Reject diffuse spectra.
        frequency = None
        if level >= self.min_level:
            data = np.asarray(samples[-800:], dtype=float)
            power = np.abs(np.fft.rfft((data - data.mean()) * self.window)) ** 2
            peak = int(power[18:101].argmax()) + 18
            total = power[5:].sum()
            if total > 0 and power[peak-1:peak+2].sum() >= 0.42 * total:
                frequency = peak * 20
        self.track.append(frequency)
        if frequency is None:
            return False

        # Each excursion must cover at least 180 Hz. A brief dropout is allowed.
        turns = direction = gap = 0
        low = high = None
        for tone in self.track:
            if tone is None:
                gap += 1
                if gap >= 3:
                    low = high = None
                    turns = direction = 0
                continue
            gap = 0
            if low is None:
                low = high = tone
            low, high = min(low, tone), max(high, tone)
            if high - low < 180:
                continue
            if direction >= 0 and tone <= high - 180:
                turns += 1
                direction = -1
                low = high = tone
            elif direction <= 0 and tone >= low + 180:
                turns += 1
                direction = 1
                low = high = tone
        return turns >= self.cycles * 2


_VOICE_WINDOW = np.hanning(1600)


def voice_like(samples):
    """Require a pitch and multiple harmonics, without identifying a speaker."""
    signal = np.asarray(samples, dtype=float)
    power = np.abs(np.fft.rfft((signal - signal.mean()) * _VOICE_WINDOW)) ** 2
    total = power[7:400].sum()
    if not total:
        return False
    # Candidate fundamentals 80–550 Hz. Allow for pitch drift across the frame.
    for index in range(8, 56):
        if power[index] < 0.015 * total or power[index] < max(power[index-1], power[index+1]):
            continue
        harmonics = 0
        energy = power[index-1:index+2].sum()
        for multiple in range(2, 7):
            center = multiple * index
            span = 1 + multiple // 2
            band = power[center-span:center+span+1].sum()
            if band >= 0.035 * total:
                harmonics += 1
                energy += band
        if harmonics >= 2 and energy >= 0.50 * total:
            return True
    return False


class Detector:
    def __init__(self, threshold, duration, *, rise=10, noise_duration=2, speech=True, siren=None, voice_filter=False):
        self.rise = rise
        self.noise_duration = noise_duration
        self.speech = speech
        self.voice_filter = voice_filter
        self.voice_frames = deque(maxlen=duration)
        self.siren = siren
        self.siren_detected = False
        self.threshold = threshold
        self.duration = duration
        self.background = deque(maxlen=50)
        self.loud = 0
        self.active = 0
        self.quiet = 0
        self.voiced = 0
        self.history = deque(maxlen=5)
        self.clip = []

    def feed(self, frame):
        samples = array("h", frame)
        if sys.byteorder != "little":
            samples.byteswap()
        rms = sqrt(sum(x * x for x in samples) / len(samples))
        level = max(-96, round(20 * log10(max(0.1, rms) / 32768), 1))
        floor = median(self.background) if self.background else -65
        sound = level >= max(-52, floor + self.rise)
        # Keep speech segmentation independent of noise and loud-call preferences.
        voiced = level >= min(-18, max(-52, floor + 10))
        self.background.append(level)
        self.loud = self.loud + 1 if level >= self.threshold else 0
        self.active = self.active + 1 if sound else 0
        self.voiced = self.voiced + 1 if voiced else 0
        self.quiet = 0 if voiced else self.quiet + 1
        if self.siren is not None:
            self.siren_detected = self.siren.feed(samples, level)
        noise = self.active >= self.noise_duration
        call = self.loud >= self.duration
        if self.voice_filter:
            self.voice_frames.append(bool(self.loud) and voice_like(samples))
            call = call and sum(self.voice_frames) * 2 >= self.duration
        if not self.speech:
            return level, noise, call, None
        self.history.append(frame)
        clip = None
        if self.clip:
            self.clip.append(frame)
        elif self.voiced >= 2:
            self.clip = list(self.history)
        if self.clip and (self.quiet >= 7 or len(self.clip) >= 70):
            clip = b"".join(self.clip)
            self.clip = []
        return level, noise, call, clip


class LevelHistory:
    """One peak per second of decoded audio. Missing seconds stay empty."""

    def __init__(self):
        self.samples = deque(maxlen=60)
        self.last = None
        self.last_at = None

    def add(self, now, level):
        second = int(now)
        if self.samples and self.samples[-1][0] == second:
            level_peak = max(level, self.samples[-1][1])
            self.samples[-1] = (second, level_peak)
        else:
            self.samples.append((second, level))
        self.last = level
        self.last_at = now

    def snapshot(self, now):
        start = int(now) - 59
        values = [None] * 60
        for second, value in self.samples:
            if start <= second <= start + 59:
                values[second - start] = value
        fresh = self.last_at is not None and 0 <= now - self.last_at < 2
        return {"current": self.last if fresh else None, "peaks": values}
