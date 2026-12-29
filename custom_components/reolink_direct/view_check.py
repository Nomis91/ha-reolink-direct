"""Per-room calibration reference and runtime state. No image bytes are persisted."""
import logging
from time import monotonic
from uuid import uuid4

from .exclusions import viewpoint
from .perspective import Perspective, fingerprint

_LOGGER = logging.getLogger(__name__)


class ViewCheck:
    def __init__(self, reference=None):
        self.reference = reference
        self.comparison = Perspective()
        self.state = "unknown"
        self.revision = uuid4().hex
        self.pending = {}

    def status(self):
        return {"enabled": self.reference is not None, "state": self.state, "revision": self.revision}

    async def sample(self, hass, jpeg, host, channel):
        """Keep optional image processing off the event loop and isolated from capture."""
        try:
            features = await hass.async_add_executor_job(fingerprint, jpeg)
            if features is not None:
                resolution = (features["width"], features["height"])
                return {"features": features, "view": viewpoint(host, channel, resolution)}
        except Exception as exc:
            _LOGGER.debug("Could not extract calibration features (%s)", type(exc).__name__)
        return None

    async def observe(self, hass, jpeg, host, channel):
        if not self.reference:
            return
        sample = await self.sample(hass, jpeg, host, channel)
        try:
            self.state = await hass.async_add_executor_job(
                self.comparison.observe, self.reference,
                sample["features"] if sample else None, sample["view"] if sample else {},
            )
        except Exception as exc:
            _LOGGER.debug("Could not compare camera perspective (%s)", type(exc).__name__)
            self.state = "unknown"

    async def prepare(self, hass, jpeg, host, channel):
        """Bind the user's reference to the exact frame used for placing floor points."""
        candidate = await self.sample(hass, jpeg, host, channel)
        if candidate is None:
            return None
        token = uuid4().hex
        if len(self.pending) >= 4:
            del self.pending[next(iter(self.pending))]
        self.pending[token] = (monotonic(), candidate)
        return token

    def for_save(self, previous, config, options):
        if previous is not None and not options.get("confirmed"):
            raise ValueError("confirm_calibration")
        if (previous is not None or "room_revision" in options) and options.get("room_revision") != self.revision:
            raise ValueError("calibration_conflict")
        if not config or not options.get("check_view", bool(self.reference)):
            return None
        token = options.get("reference_token")
        if token:
            created, candidate = self.pending.get(token, (0, None))
            if candidate and monotonic() - created < 1800:
                return candidate
            raise ValueError("reference_expired")
        if not self.reference or not previous or any(
            previous.get(k) != config.get(k) for k in ("points", "optics")
        ):
            raise ValueError("reference_needed")
        return self.reference
