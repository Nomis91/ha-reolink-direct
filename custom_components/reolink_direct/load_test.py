"""Bounded load test for one Home Assistant instance. Keep timings only."""
import asyncio
from math import ceil
from time import monotonic

ROUNDS = 3
TIME_LIMIT = 900


def seconds(value):
    """Round up to a supported ten-second step with room for transient load."""
    return 10 * ceil((1.2 * value + 10) / 10)


def recommendations(rows, cycles):
    """Never count the same queue once per client, or extrapolate missing cameras."""
    if len(cycles) != ROUNDS or any(len(row["samples"]) != ROUNDS for row in rows):
        return None
    compute = sum(max(sample["analysis"] for sample in row["samples"]) for row in rows)
    common = seconds(max(max(cycles), compute))
    for row in rows:
        row["recommended"] = max(common, 60 if row["battery"] else 0)
    return common


class LoadTest:
    """One finite admin-triggered measurement, shared by all panel sessions."""

    def __init__(self):
        self.task = None
        self.state = "idle"
        self.rows = []
        self.cycles = []
        self.started = self.finished = 0
        self.target = None
        self.channels = ()
        self.round = 0

    def status(self):
        return {
            "state": self.state, "round": self.round, "rounds": ROUNDS,
            "elapsed": round((self.finished or monotonic()) - self.started) if self.started else 0,
            "completed": sum(len(r["samples"]) + r["errors"] for r in self.rows),
            "total": len(self.rows) * ROUNDS, "cycles": self.cycles, "target": self.target,
            "rows": self.rows,
        }

    def start(self, hass, cameras, keys):
        if self.task is not None:
            raise ValueError("load_busy")
        if not keys or len(set(keys)) != len(keys) or any(k not in cameras for k in keys):
            raise ValueError("load_selection")
        self.channels = tuple(cameras[k][2] for k in keys)
        self.rows = [
            {"key": k, "battery": ch in entry.runtime_data.battery_live,
             "interval": scanner.interval, "samples": [], "errors": 0}
            for k in keys for entry, ch, scanner in [cameras[k]]
        ]
        self.cycles = []
        self.started, self.finished = monotonic(), 0
        self.round = 0
        self.target = None
        self.state = "running"
        self.task = hass.async_create_background_task(self._run(), "Reolink Direct load test")
        self.task.add_done_callback(self._done)

    def stop(self):
        if self.task and self.state == "running":
            self.state = "stopping"
            self.task.cancel()

    def _done(self, task):
        if task is not self.task:
            return
        if task.cancelled():
            self.state = "cancelled"
        elif task.exception():
            self.state = "failed"
        self.task = None
        self.channels = ()
        self.finished = monotonic()

    async def _sample(self, scanner, row, gate):
        try:
            async with gate:
                row["samples"].append(await scanner.measure_load())
        except Exception as exc:
            row["errors"] += 1
            row["last_error"] = type(exc).__name__

    async def _run(self):
        gate = asyncio.Semaphore(8)
        try:
            async with asyncio.timeout(TIME_LIMIT):
                for index in range(ROUNDS):
                    self.round = index + 1
                    started = monotonic()
                    async with asyncio.TaskGroup() as group:
                        for scanner, row in zip(self.channels, self.rows, strict=True):
                            group.create_task(self._sample(scanner, row, gate))
                    self.cycles.append(round(monotonic() - started, 3))
        except TimeoutError:
            self.state = "timeout"
        else:
            self.target = recommendations(self.rows, self.cycles)
            self.state = "complete" if self.target else "partial"
