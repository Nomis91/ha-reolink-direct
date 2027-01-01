"""Local standalone Reolink cameras."""
import asyncio
import logging
from datetime import timedelta
from time import monotonic, time

from homeassistant.components import webhook
from homeassistant.exceptions import ConfigEntryAuthFailed, ConfigEntryNotReady
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.update_coordinator import (
    CoordinatorEntity,
    DataUpdateCoordinator,
    UpdateFailed,
)
from reolink_aio.api import Host
from reolink_aio.enums import ConnectionEnum
from reolink_aio.exceptions import CredentialsInvalidError, ReolinkError

DOMAIN = "reolink_direct"
PLATFORMS = ["image", "button", "camera", "binary_sensor", "sensor", "switch", "number", "select"]
_LOGGER = logging.getLogger(__name__)


def connect(data):
    return Host(data["host"], data["username"], data["password"],
                bc_only=True, bc_connection=ConnectionEnum(data["transport"]) if data.get("transport", "auto") != "auto" else ConnectionEnum.unknown, uid=data["uid"])


from .events import AlarmIndex
from .origin import origin_for
from .recovery import initialize, setup_recovery
from .timeline import Timeline


class CameraCoordinator(DataUpdateCoordinator):
    def __init__(self, hass, entry, host):
        super().__init__(hass, _LOGGER, name=entry.title, config_entry=entry,
                         update_interval=timedelta(minutes=5))
        self.host = host
        self.link = hass.data[DOMAIN + "_links"][entry.entry_id]
        self.control_lock = asyncio.Lock()
        self.media_gate = asyncio.Semaphore(2)
        self.playback_locks = {}
        self.main_cameras = {}

        self.direct_events = False
        self.timeline = Timeline()
        self.last_alarm = {}
        self.alarm_source = {}
        self.alarm_index = AlarmIndex(self, self.link)
        self.last_request = None
        self.expiry = {}

    def cached_states(self, channel):
        """Use only the library's already populated event cache."""
        states = {"motion": self.host.motion_detected(channel)}
        states.update({
            kind: self.host.ai_detected(kind, channel)
            for kind in self.host.ai_supported_types(channel)
        })
        return states

    def receive_alarm(self, channel):
        """Keep valid idle reports, and expire positive events independently per channel."""
        self.store_alarm(channel, self.cached_states(channel), "baichuan")

    def observe_events(self, source):
        if not self.direct_events:
            for channel in self.host.channels:
                try:
                    states = self.cached_states(channel)
                except (ReolinkError, KeyError, TypeError, AttributeError, ValueError) as err:
                    # A missing optional event must not break updates for other channels.
                    self.timeline.gap(channel, source, err)
                else:
                    self.timeline.report(channel, states, source)

    def store_alarm(self, channel, states, source):
        if timer := self.expiry.pop(channel, None):
            timer.cancel()
        now = monotonic()
        if timeline := getattr(self, "timeline", None):
            if channel in self.last_alarm and now - self.last_alarm[channel][0] >= 30:
                timeline.expire(channel, self.alarm_source[channel])
            timeline.report(channel, states, source)
        self.alarm_source[channel] = source
        self.last_alarm[channel] = (now, states)
        if any(states.values()):
            self.expiry[channel] = self.hass.loop.call_later(30, self.expire_alarm, channel)
        self.async_set_updated_data(self.host)

    def expire_alarm(self, channel):
        """End a push pulse when a battery camera sleeps before sending the clear."""
        self.expiry.pop(channel, None)
        if timeline := getattr(self, "timeline", None):
            timeline.expire(channel, self.alarm_source[channel])
        self.async_set_updated_data(self.host)

    def event_value(self, channel, kind):
        if not self.direct_events:
            if kind == "motion":
                return self.host.motion_detected(channel)
            return self.host.ai_detected(kind, channel)
        if channel not in self.last_alarm:
            return None
        received, states = self.last_alarm[channel]
        active = states.get(kind)
        if active is True and monotonic() - received >= 30:
            return False
        return active

    async def request_events(self):
        """Request native Baichuan events on the existing local connection."""
        if all(self.alarm_index.uses_recordings(ch) for ch in self.host.channels):
            return
        if self.last_request is not None and monotonic() - self.last_request < 15:
            return
        self.last_request = monotonic()
        try:
            async with asyncio.timeout(10):
                await self.host.baichuan.send(cmd_id=31, ch_id=251, retry=1)
        except CredentialsInvalidError:
            raise
        except (ReolinkError, OSError, TimeoutError) as err:
            for channel in self.host.channels:
                self.timeline.gap(channel, "baichuan", err)
            _LOGGER.warning("Direct event request failed (%s)", type(err).__name__)

    async def _async_update_data(self):
        try:
            await self.host.get_states(wake=False)
            if self.direct_events:
                if any(not self.host.sleeping(ch) for ch in self.host.channels):
                    await self.request_events()
                    for channel in self.host.channels:
                        if channel not in self.alarm_index.watchers and not self.host.sleeping(channel):
                            await self.alarm_index.check(channel)
            else:
                await self.host.baichuan.check_subscribe_events()
                self.observe_events("poll")
        except CredentialsInvalidError as err:
            self.link.failed("auth", err)
            raise ConfigEntryAuthFailed from err
        except (ReolinkError, OSError, TimeoutError) as err:
            self.link.failed("poll", err, self.update_interval)
            for operations in getattr(self, "operations", {}).values():
                operations.health.connection(time(), False)
            for channel in self.host.channels:
                self.timeline.gap(channel, "poll", err)
            raise UpdateFailed("Kamera nicht erreichbar") from err
        # get_states(wake=False) can return without contacting a battery camera.
        if not self.host.is_battery:
            self.link.success()
            for operations in getattr(self, "operations", {}).values():
                operations.health.connection(time(), True)
        return self.host


class CameraEntity(CoordinatorEntity):
    _attr_has_entity_name = True

    def __init__(self, coordinator, channel, key, name):
        super().__init__(coordinator)
        self.host = coordinator.host
        self.channel = channel
        entry = coordinator.config_entry
        self._attr_unique_id = f"{entry.unique_id}_{channel}_{key}"
        origin = origin_for(key.lower(), coordinator.direct_events)
        self._attr_extra_state_attributes = {"calculation_source": origin}
        if name is None:
            self._attr_translation_key = "people_combined" if origin == "combined" else key.lower()
        else:
            label = "Kamera" if coordinator.hass.config.language.startswith("de") else "Camera"
            self._attr_name = f"{name} · {label}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.unique_id)}, manufacturer="Reolink",
            name=entry.title, model=self.host.model, sw_version=self.host.sw_version,
        )


async def async_setup(hass, config):
    from .rooms import setup_panel
    await setup_recovery(hass, DOMAIN)
    await setup_panel(hass)
    return True


async def async_remove_entry(hass, entry):
    if link := hass.data.get(DOMAIN + "_links", {}).pop(entry.entry_id, None):
        link.changed()
    from .operations import storage
    from .rooms import Room
    for channel in entry.data.get("room_channels", []):
        await storage(hass, f"{entry.entry_id}_{channel}").async_remove()
        await Room(hass, entry, channel).store.async_remove()


async def async_setup_entry(hass, entry):
    host = connect(entry.data)
    coordinator = CameraCoordinator(hass, entry, host)
    hook = entry.data["webhook_id"]

    async def receive(hass, webhook_id, request):
        host.baichuan.webhook_push_callback(await request.read())
        coordinator.observe_events("webhook")

    try:
        await initialize(hass, entry, host, coordinator.link,
                         (ReolinkError, OSError, TimeoutError), CredentialsInvalidError)
        coordinator.direct_events = host.is_battery and not host.baichuan.supported(None, "bc_webhook")
        webhook.async_register(hass, DOMAIN, entry.title, hook, receive, local_only=True)
        entry.async_on_unload(lambda: webhook.async_unregister(hass, hook))
        host.baichuan.register_callback(entry.entry_id, lambda: coordinator.async_set_updated_data(host))
        if coordinator.direct_events:
            for channel in host.channels:
                host.baichuan.register_callback(
                    entry.entry_id, lambda ch=channel: coordinator.receive_alarm(ch),
                    cmd_id=33, channel=channel,
                )
            # Share the wake-up lock with snapshots, archive searches and SD monitoring.
            coordinator.alarm_index.locks = coordinator.playback_locks
            await coordinator.request_events()
        else:
            await host.baichuan.subscribe_events(webhook.async_generate_url(hass, hook, prefer_external=False))
        await coordinator.async_config_entry_first_refresh()
        from homeassistant.components import ffmpeg

        from .audio import Monitor
        from .microphone import Microphone, available

        coordinator.direct_audio = {}
        if not host.rtsp_enabled and available(host):
            binary = ffmpeg.get_ffmpeg_manager(hass).binary
            coordinator.direct_audio = {
                ch: Microphone(host, ch, binary) for ch in host.channels
            }
        coordinator.monitors = {}
        if entry.options.get("listen"):
            channels = list(host.channels)
            if entry.options.get("audio_source"):
                channels = channels[:1]
            coordinator.monitors = {channel: Monitor(entry, channel) for channel in channels}
        from .scanner import Scanner
        coordinator.scanners = {channel: Scanner(coordinator, channel) for channel in host.channels}
        if coordinator.direct_events:
            for channel, scanner in coordinator.scanners.items():
                scanner.alarm_index = coordinator.alarm_index
        from .rooms import Room
        intervals = entry.options.get("scan_intervals", {})
        for channel, scanner in coordinator.scanners.items():
            if str(channel) in intervals:
                scanner.configure(intervals[str(channel)])
            scanner.room = Room(hass, entry, channel)
            await scanner.room.load()
        from .power import BatteryLive

        coordinator.battery_live = {
            channel: BatteryLive(coordinator, channel) for channel in host.channels
            if host.supported(channel, "battery")
        }
        coordinator.audio_settings = dict(entry.options)
        from .protection import protection
        from .storage_monitor import StorageMonitor

        coordinator.storage_monitors = {}
        for channel in coordinator.scanners:
            monitor = StorageMonitor(coordinator, channel)
            monitor.configure(protection(entry, channel))
            coordinator.storage_monitors[channel] = monitor
        from .operations import Operations, remember_channels
        remember_channels(hass, entry, coordinator.scanners)
        coordinator.operations = {}
        for channel, scanner in coordinator.scanners.items():
            scanner.operations = coordinator.operations[channel] = Operations(scanner)
            await scanner.operations.load()
            if scanner.interval:
                scanner.configure(scanner.interval)
        entry.runtime_data = coordinator
        entry.async_on_unload(entry.add_update_listener(reload_audio))
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
        for operations in coordinator.operations.values():
            operations.start()
        coordinator.alarm_index.start(entry)
        for monitor in coordinator.storage_monitors.values():
            monitor.start(entry)
        for live in coordinator.battery_live.values():
            live.start()
    except CredentialsInvalidError as err:
        await host.logout()
        coordinator.link.failed("auth", err)
        raise ConfigEntryAuthFailed from err
    except (ReolinkError, OSError, TimeoutError) as err:
        await host.logout()
        coordinator.link.failed("setup", err)
        raise ConfigEntryNotReady("Camera connection failed. Check Reolink Direct diagnostics.") from err
    except BaseException:
        await host.logout()
        raise
    return True


async def reload_audio(hass, entry):
    before = dict(entry.runtime_data.audio_settings)
    current = dict(entry.options)
    # Changing the local scan interval must not disconnect the camera.
    for opts in (before, current):
        opts.pop("scan_intervals", None)
        opts.pop("scan_modes", None)
        opts.pop("battery_live", None)
        opts.pop("protection", None)
    if before != current:
        await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass, entry):
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    test = hass.data.get(DOMAIN + "_load_test")
    if test and any(scanner in test.channels for scanner in entry.runtime_data.scanners.values()):
        test.stop()
    for operations in entry.runtime_data.operations.values():
        await operations.stop()
    for live in entry.runtime_data.battery_live.values():
        await live.close()
    await entry.runtime_data.alarm_index.stop()
    for monitor in entry.runtime_data.storage_monitors.values():
        await monitor.stop()
    for scanner in entry.runtime_data.scanners.values():
        await scanner.stop()
    for mic in entry.runtime_data.direct_audio.values():
        await mic.stop()
    for timer in entry.runtime_data.expiry.values():
        timer.cancel()
    entry.runtime_data.expiry.clear()
    host = entry.runtime_data.host
    host.baichuan.unregister_callback(entry.entry_id)
    try:
        await host.baichuan.unsubscribe_events()
    finally:
        await host.logout()
    return True
