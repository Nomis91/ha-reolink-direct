"""Admin-only measurement editor. Store geometry per config entry and channel."""
import asyncio
from base64 import b64encode
from io import BytesIO
from pathlib import Path

import voluptuous as vol
from homeassistant.components import panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.helpers.storage import Store
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.util import dt as dt_util

from . import DOMAIN
from .calibration import suggest
from .floor import CLASSES, transform, project, draw_plan

METRES = vol.All(vol.Coerce(float), vol.Range(min=0.25, max=100))
COORD = vol.All(vol.Coerce(float), vol.Range(min=0, max=100))
LABEL = vol.All(str, lambda value: value.strip(), vol.Length(min=1, max=34))
ROOM = vol.Schema({
    vol.Required("name"): LABEL,
    vol.Optional("relative", default=False): bool,
    vol.Required("width"): METRES,
    vol.Required("depth"): METRES,
    vol.Required("points"): vol.All([vol.All([vol.Coerce(float)], vol.Length(min=2, max=2))], vol.Length(min=4, max=4)),
    vol.Required("classes"): vol.All([vol.In(CLASSES)], vol.Length(min=1, max=len(CLASSES))),
    vol.Required("zones"): vol.All([{
        vol.Required("name"): LABEL, vol.Required("x"): COORD, vol.Required("y"): COORD,
        vol.Required("radius"): vol.All(vol.Coerce(float), vol.Range(min=0.1, max=100)),
    }], vol.Length(max=20)),
})


def validate(config):
    if config.get("relative") and (config["width"] != 100 or config["depth"] != 100):
        raise ValueError("Relative Grundrisse verwenden 100 x 100 Prozent.")
    transform(config["points"], config["width"], config["depth"])
    names = set()
    for zone in config["zones"]:
        if zone["x"] > config["width"] or zone["y"] > config["depth"]:
            raise ValueError("Bereich liegt außerhalb der Fläche.")
        if zone["name"].casefold() in names:
            raise ValueError("Bereichsnamen müssen eindeutig sein.")
        names.add(zone["name"].casefold())


def preview(data):
    from PIL import Image
    with Image.open(BytesIO(data)) as im:
        im.thumbnail((1280, 960))
        buffer = BytesIO()
        im.convert("RGB").save(buffer, "JPEG", quality=88)
        return b64encode(buffer.getvalue()).decode("ascii")


class Room:
    def __init__(self, hass, entry, channel):
        self.hass = hass
        self.key = f"{entry.entry_id}_{channel}"
        self.store = Store(hass, 1, f"{DOMAIN}.room.{self.key}")
        self.signal = DOMAIN + "_map_" + self.key
        self.config = None
        self.png = None
        self.results = None
        self.updated = None
        self.lock = asyncio.Lock()

    async def publish(self, detections=None):
        async with self.lock:
            if self.config is None:
                return
            def render():
                results = project(self.config, detections) if detections is not None else None
                return results, draw_plan(self.config, results)
            self.results, self.png = await self.hass.async_add_executor_job(render)
            self.updated = dt_util.utcnow()
            async_dispatcher_send(self.hass, self.signal)

    async def save(self, config):
        async with self.lock:
            if config:
                await self.hass.async_add_executor_job(validate, config)
                png = await self.hass.async_add_executor_job(draw_plan, config, None)
                await self.store.async_save(config)
            else:
                await self.store.async_remove()
                png = None
            self.config, self.png, self.results = config, png, None
            self.updated = dt_util.utcnow()
            async_dispatcher_send(self.hass, self.signal)


@websocket_api.websocket_command({
    vol.Required("type"): "reolink_direct/room",
    vol.Required("action"): vol.In(["list", "picture", "auto", "save", "clear", "scan"]),
    vol.Optional("key"): str,
    vol.Optional("room"): ROOM,
})
@websocket_api.require_admin
@websocket_api.async_response
async def room_command(hass, connection, msg):
    cameras = {}
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state.value != "loaded":
            continue
        for channel, scanner in entry.runtime_data.scanners.items():
            cameras[scanner.room.key] = (entry, channel, scanner)
    action = msg["action"]
    if action == "list":
        connection.send_result(msg["id"], {
            "classes": CLASSES,
            "cameras": [{"key": k, "name": e.title + (f" · {ch+1}" if len(e.runtime_data.scanners)>1 else ""),
                         "room": sc.room.config} for k, (e, ch, sc) in cameras.items()],
        })
        return
    if msg.get("key") not in cameras:
        connection.send_error(msg["id"], "not_found", "Kamera nicht geladen.")
        return
    entry, channel, scanner = cameras[msg["key"]]
    result = None
    try:
        if action in ("picture", "auto"):
            async with asyncio.timeout(35):
                frame = await scanner.host.get_snapshot(channel, stream="main")
            if not frame:
                raise ValueError("Kein Kamerabild empfangen.")
            result = await hass.async_add_executor_job(preview, frame)
            if action == "auto":
                points = await hass.async_add_executor_job(suggest, frame)
                if points:
                    await hass.async_add_executor_job(transform, points, 100, 100)
                result = {"picture": result, "points": points}
        elif action == "scan":
            await scanner.scan()
            result = scanner.room.results
        elif action == "save":
            if not msg.get("room"):
                raise ValueError("Maße und Eckpunkte fehlen.")
            await scanner.room.save(msg["room"])
            channels = entry.data.get("room_channels", [])
            if channel not in channels:
                hass.config_entries.async_update_entry(entry, data={**entry.data, "room_channels": [*channels, channel]})
        else:
            await scanner.room.save(None)
    except ValueError as exc:
        connection.send_error(msg["id"], "invalid_room", str(exc))
        return
    except Exception as exc:
        connection.send_error(msg["id"], "room_error", f"Prüfung fehlgeschlagen: {type(exc).__name__}")
        return
    connection.send_result(msg["id"], result)


async def setup_panel(hass):
    url = "/reolink_direct_static/rooms.js"
    await hass.http.async_register_static_paths([StaticPathConfig(url, str(Path(__file__).with_name("rooms.js")), False)])
    websocket_api.async_register_command(hass, room_command)
    await panel_custom.async_register_panel(
        hass, frontend_url_path="reolink-direct-rooms", webcomponent_name="reolink-direct-rooms",
        sidebar_title="Räume einmessen", sidebar_icon="mdi:floor-plan",
        module_url=url + "?v=031", require_admin=True,
    )
