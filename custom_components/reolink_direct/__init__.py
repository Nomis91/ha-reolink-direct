"""Local standalone Reolink cameras."""
import logging
from datetime import timedelta

from homeassistant.components import webhook
from homeassistant.exceptions import ConfigEntryAuthFailed, ConfigEntryNotReady
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity, DataUpdateCoordinator, UpdateFailed
from reolink_aio.api import Host
from reolink_aio.enums import ConnectionEnum
from reolink_aio.exceptions import CredentialsInvalidError, ReolinkError

DOMAIN = "reolink_direct"
PLATFORMS = ["camera", "binary_sensor", "sensor", "switch", "number", "select"]
_LOGGER = logging.getLogger(__name__)


def connect(data):
    return Host(data["host"], data["username"], data["password"],
                bc_only=True, bc_connection=ConnectionEnum(data["transport"]) if data.get("transport", "auto") != "auto" else ConnectionEnum.unknown, uid=data["uid"])


class CameraCoordinator(DataUpdateCoordinator):
    def __init__(self, hass, entry, host):
        super().__init__(hass, _LOGGER, name=entry.title, config_entry=entry,
                         update_interval=timedelta(minutes=5))
        self.host = host

    async def _async_update_data(self):
        try:
            await self.host.get_states(wake=False)
            await self.host.baichuan.check_subscribe_events()
        except CredentialsInvalidError as err:
            raise ConfigEntryAuthFailed from err
        except (ReolinkError, OSError, TimeoutError) as err:
            raise UpdateFailed("Kamera nicht erreichbar") from err
        return self.host


class CameraEntity(CoordinatorEntity):
    _attr_has_entity_name = True

    def __init__(self, coordinator, channel, key, name):
        super().__init__(coordinator)
        self.host = coordinator.host
        self.channel = channel
        entry = coordinator.config_entry
        self._attr_unique_id = f"{entry.unique_id}_{channel}_{key}"
        self._attr_name = name
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.unique_id)}, manufacturer="Reolink",
            name=entry.title, model=self.host.model, sw_version=self.host.sw_version,
        )


async def async_setup_entry(hass, entry):
    host = connect(entry.data)
    coordinator = CameraCoordinator(hass, entry, host)
    hook = entry.data["webhook_id"]

    async def receive(hass, webhook_id, request):
        host.baichuan.webhook_push_callback(await request.read())

    try:
        await host.get_host_data()
        webhook.async_register(hass, DOMAIN, entry.title, hook, receive, local_only=True)
        entry.async_on_unload(lambda: webhook.async_unregister(hass, hook))
        host.baichuan.register_callback(entry.entry_id, lambda: coordinator.async_set_updated_data(host))
        await host.baichuan.subscribe_events(webhook.async_generate_url(hass, hook, prefer_external=False))
        await coordinator.async_config_entry_first_refresh()
        from .audio import Monitor
        coordinator.monitors = {}
        if entry.options.get("listen"):
            coordinator.monitors = {channel: Monitor(entry, channel) for channel in host.channels}
        entry.runtime_data = coordinator
        entry.async_on_unload(entry.add_update_listener(reload_audio))
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    except CredentialsInvalidError as err:
        await host.logout()
        raise ConfigEntryAuthFailed from err
    except (ReolinkError, OSError, TimeoutError) as err:
        await host.logout()
        raise ConfigEntryNotReady from err
    except BaseException:
        await host.logout()
        raise
    return True


async def reload_audio(hass, entry):
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass, entry):
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    host = entry.runtime_data.host
    host.baichuan.unregister_callback(entry.entry_id)
    try:
        await host.baichuan.unsubscribe_events()
    finally:
        await host.logout()
    return True
