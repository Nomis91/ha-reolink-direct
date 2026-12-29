"""Short, owned PTZ movements. A lost pointer or socket must not leave the motor running."""
import asyncio
import logging
from time import monotonic
from uuid import uuid4

_LOGGER = logging.getLogger(__name__)
MAX_HOLD = 1.8
AXES = {"pan": ("Left", "Right"), "tilt": ("Up", "Down"), "zoom_basic": ("ZoomInc", "ZoomDec")}


def controls(host, channel):
    if not callable(getattr(host, "set_ptz_command", None)):
        return {}
    moves = [cmd for cap, pair in AXES.items() if host.supported(channel, cap) for cmd in pair]
    if not moves:
        return {}
    presets = {}
    if (host.supported(channel, "ptz_preset_basic") or host.supported(channel, "ptz_presets")) and callable(
        getattr(host, "ptz_presets", None)
    ):
        presets = host.ptz_presets(channel) or {}
    return {
        "moves": moves,
        "presets": sorted(name for name, value in presets.items() if isinstance(name, str) and type(value) is int),
        "home": bool(host.supported(channel, "ptz_guard") and callable(getattr(host, "set_ptz_guard", None))),
    }


class Movement:
    def __init__(self, host, channel):
        self.host = host
        self.channel = channel
        self.group = uuid4().hex
        self.generation = 0
        self.until = 0
        self.owner = self.handle = self.task = None
        self.release = asyncio.Event()

    @property
    def moving(self):
        return self.owner is not None or monotonic() < self.until

    def stop(self, owner, handle):
        if self.owner is owner and self.handle == handle:
            self.release.set()

    async def close(self):
        self.release.set()
        if self.task:
            await asyncio.shield(self.task)

    async def start(self, owner, handle, command, preset=None):
        opts = controls(self.host, self.channel)
        if self.owner is not None:
            raise ValueError("busy")
        if not (command in opts.get("moves", []) or command == "home" and opts.get("home")
                or command == "preset" and preset in opts.get("presets", [])):
            raise ValueError("unsupported")
        self.generation += 1
        self.owner, self.handle = owner, handle
        self.release.clear()
        if command in ("home", "preset"):
            try:
                async with asyncio.timeout(6):
                    if command == "home":
                        await self.host.set_ptz_guard(self.channel, command="toPos")
                    else:
                        await self.host.set_ptz_command(self.channel, preset=preset)
            finally:
                self._finish(5)
            return
        started = asyncio.get_running_loop().create_future()
        self.task = asyncio.create_task(self._hold(command, started))
        await asyncio.shield(started)

    def _finish(self, settle):
        self.owner = self.handle = self.task = None
        self.until = monotonic() + settle
        self.generation += 1

    async def _hold(self, command, started):
        try:
            async with asyncio.timeout(MAX_HOLD):
                await self.host.set_ptz_command(self.channel, command=command)
                started.set_result(None)
                await self.release.wait()
        except Exception as exc:
            if not started.done():
                started.set_exception(exc)
        finally:
            try:
                for attempt in range(2):
                    try:
                        async with asyncio.timeout(2):
                            await self.host.set_ptz_command(self.channel, command="Stop")
                        break
                    except Exception:
                        if attempt:
                            _LOGGER.warning("PTZ stop unconfirmed on channel %s", self.channel)
            finally:
                self._finish(.7)
