"""Bounded local recovery. Home Assistant owns the setup retry schedule."""
import asyncio
from collections import defaultdict
from datetime import UTC, datetime, timedelta

SETUP_DELAY = 18


class Connection:
    """Expose only timing and error categories, never exception messages."""
    last_ok = failure = retry = None

    def __init__(self, changed=None):
        self.wake = asyncio.Event()
        self.argus = False
        self.quick_tried = False
        self.changed = changed

    def success(self):
        self.last_ok = datetime.now(UTC).isoformat()
        self.failure = self.retry = None
        self.quick_tried = False
        self.wake.clear()
        if self.changed:
            self.changed()

    def failed(self, phase, exc, delay=None):
        self.failure = phase + ("_timeout" if isinstance(exc, TimeoutError)
                                or "timeout" in str(exc).lower() else "_error")
        self.retry = (datetime.now(UTC) + delay).isoformat() if delay else None

    def observe(self, before, after):
        if (not self.failure or self.failure.startswith("auth_") or before == "home"
                or after != "home" or self.wake.is_set()):
            return False
        self.wake.set()
        return True

    async def wait(self, seconds):
        """Only one router transition may shorten a delay until real contact."""
        self.retry = (datetime.now(UTC) + timedelta(seconds=seconds)).isoformat()
        try:
            if self.wake.is_set():
                await asyncio.sleep(seconds)
                return False
            async with asyncio.timeout(seconds):
                await self.wake.wait()
                return True
        except TimeoutError:
            return False
        finally:
            self.retry = None

    def report(self, entry):
        sleeping = False
        if entry.state.value == "loaded":
            host = entry.runtime_data.host
            sleeping = bool(host.is_battery and host.channels and all(
                host.sleeping(channel) for channel in host.channels))
        return {"name": entry.title, "state": entry.state.value, "last_ok": self.last_ok,
                "failure": self.failure, "retry": self.retry, "sleeping": sleeping}


async def setup_recovery(hass, domain):
    """Keep the tracker listener alive across failed setups and coordinator reloads."""
    from homeassistant.const import EVENT_STATE_CHANGED
    from homeassistant.core import callback
    from homeassistant.helpers.storage import Store

    store = Store(hass, 1, domain + ".connections", serialize_in_event_loop=True)
    pending = False

    def snapshot():
        nonlocal pending
        pending = False
        return {key: link.last_ok for key, link in links.items() if link.last_ok}

    def changed():
        nonlocal pending
        if not pending:
            pending = True
            store.async_delay_save(snapshot, 300)

    links = hass.data[domain + "_links"] = defaultdict(lambda: Connection(changed))
    saved = await store.async_load() or {}
    for entry in hass.config_entries.async_entries(domain):
        if entry.entry_id in saved:
            links[entry.entry_id].last_ok = saved[entry.entry_id]

    @callback
    def returned(event):
        new = event.data.get("new_state")
        if not new or new.domain != "device_tracker" or new.state != "home":
            return
        ip = new.attributes.get("ip")
        old = event.data.get("old_state")
        if not ip or (old and old.state == "home" and old.attributes.get("ip") == ip):
            return
        for entry in hass.config_entries.async_entries(domain):
            if entry.disabled_by or entry.data.get("host") != ip:
                continue
            link = links.get(entry.entry_id)
            if not link or not link.argus or not link.failure:
                continue
            state = entry.state.value
            if state == "setup_retry":
                if link.observe(None, new.state):
                    # Core cancels its scheduled retry and serializes the reload.
                    hass.config_entries.async_schedule_reload(entry.entry_id)
            elif state == "setup_in_progress" and link.retry:
                link.observe(None, new.state)
            elif state == "loaded" and link.retry:
                if link.failure.startswith("poll_") and link.observe(None, new.state):
                    entry.async_create_background_task(
                        hass, entry.runtime_data.async_request_refresh(), "Argus status refresh")
                elif link.failure.startswith("events_"):
                    link.observe(None, new.state)

    hass.bus.async_listen(EVENT_STATE_CHANGED, returned)


async def initialize(hass, entry, host, status, transient, invalid):
    """Try one short recovery per outage, then leave retries to Home Assistant."""
    from homeassistant.helpers import device_registry as dr

    try:
        await host.get_host_data()
    except invalid:
        raise
    except transient as exc:
        models = [device.model or "" for device in dr.async_entries_for_config_entry(
            dr.async_get(hass), entry.entry_id)]
        status.argus = status.argus or "argus" in " ".join([entry.title, *models]).lower()
        if not status.argus or status.quick_tried:
            status.failed("setup", exc)
            raise
        status.quick_tried = True
        status.failed("setup", exc, timedelta(seconds=SETUP_DELAY))
        try:
            await host.logout()
            if not status.wake.is_set():
                await status.wait(SETUP_DELAY)
        finally:
            status.retry = None
        await host.get_host_data()
    status.argus = "argus" in f"{host.model or ''} {entry.title}".lower()
    status.success()
