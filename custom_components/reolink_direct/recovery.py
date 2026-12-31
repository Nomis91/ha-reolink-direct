"""Bounded recovery during camera discovery. Home Assistant owns longer backoff."""
import asyncio
from datetime import datetime, timedelta, timezone


class Connection:
    """Expose only timing and error categories, never exception messages."""
    last_ok = failure = retry = None

    def __init__(self):
        self.wake = asyncio.Event()

    def success(self):
        self.last_ok = datetime.now(timezone.utc).isoformat()
        self.failure = self.retry = None
        self.wake.clear()

    def failed(self, phase, exc, delay=None):
        self.failure = phase + ("_timeout" if isinstance(exc, TimeoutError)
                                or "timeout" in str(exc).lower() else "_error")
        self.retry = (datetime.now(timezone.utc) + delay).isoformat() if delay else None

    def observe(self, before, after):
        if not self.failure or before == "home" or after != "home" or self.wake.is_set():
            return False
        self.wake.set()
        return True

    def report(self, entry):
        return {"name": entry.title, "state": entry.state.value, "last_ok": self.last_ok,
                "failure": self.failure, "retry": self.retry}


async def initialize(hass, entry, host, status, transient, invalid):
    """Retry once on a matching router transition or after a short cooldown."""
    from homeassistant.const import EVENT_STATE_CHANGED
    from homeassistant.core import callback
    from homeassistant.helpers import device_registry as dr

    status.wake.clear()
    try:
        await host.get_host_data()
    except invalid:
        raise
    except transient as exc:
        status.failed("setup", exc)
        models = [device.model or "" for device in dr.async_entries_for_config_entry(
            dr.async_get(hass), entry.entry_id)]
        if "argus" not in " ".join([entry.title, *models]).lower():
            raise
    else:
        status.success()
        return

    @callback
    def returned(event):
        old = event.data.get("old_state")
        new = event.data.get("new_state")
        if new and new.domain == "device_tracker" and new.attributes.get("ip") == entry.data.get("host"):
            status.observe(old.state if old else None, new.state)

    remove = hass.bus.async_listen(EVENT_STATE_CHANGED, returned)
    try:
        status.retry = (datetime.now(timezone.utc)+timedelta(seconds=18)).isoformat()
        await host.logout()
        try:
            await asyncio.wait_for(status.wake.wait(), 18)
        except TimeoutError:
            pass
        status.retry = None
        await host.get_host_data()
        status.success()
    finally:
        remove()
