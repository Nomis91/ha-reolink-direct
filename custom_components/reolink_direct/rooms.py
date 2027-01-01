"""Admin-only measurement editor. Store geometry per config entry and channel."""
import asyncio
from pathlib import Path
from time import monotonic
from uuid import uuid4

import voluptuous as vol
from homeassistant.components import panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.loader import async_get_integration
from homeassistant.util import dt as dt_util
from reolink_aio.exceptions import ReolinkError

from . import DOMAIN, camera_controls, settings
from .archive import read_archive
from .calibration import suggest
from .exclusions import channel_rules, filter_boxes, update_rules, viewpoint
from .floor import CLASSES, draw_plan, locations, project, transform
from .load_test import LoadTest
from .optics import PROFILES, camera_info, correct, fit_rectangle, profile, profiles
from .plan import channel_plan, update_plan
from .planner import Planner
from .protection import protected_preview, protection, save_protection
from .recognition import OBJECTS, native_status
from .recorded_events import add_recorded_events
from .tripwire import channel_line, update_line
from .view_check import ViewCheck

METRES = vol.All(vol.Coerce(float), vol.Range(min=0.25, max=100))
COORD = vol.All(vol.Coerce(float), vol.Range(min=0, max=100))
LABEL = vol.All(str, lambda value: value.strip(), vol.Length(min=1, max=34))
ANGLE = vol.All(vol.Coerce(float), vol.Range(min=5, max=165))
OPTICS = vol.Schema({
    vol.Required("profile"): vol.In(PROFILES),
    vol.Required("hfov"): ANGLE,
    vol.Required("vfov"): ANGLE,
    vol.Required("height"): vol.All(vol.Coerce(float), vol.Range(min=0.1, max=30)),
    vol.Required("tilt"): vol.All(vol.Coerce(float), vol.Range(min=0, max=90)),
    vol.Optional("roll", default=0): vol.All(vol.Coerce(float), vol.Range(min=-45, max=45)),
    vol.Optional("radial", default=0): vol.All(vol.Coerce(float), vol.Range(min=-0.08, max=0.15)),
    vol.Optional("aspect", default=16/9): vol.All(vol.Coerce(float), vol.Range(min=0.5, max=2.5)),
})
POINTS = vol.All([vol.All([vol.Coerce(float)], vol.Length(min=2, max=2))], vol.Length(min=4, max=4))
ROOM = vol.Schema({
    vol.Optional("optics"): OPTICS,
    vol.Required("name"): LABEL,
    vol.Optional("relative", default=False): bool,
    vol.Required("width"): METRES,
    vol.Required("depth"): METRES,
    vol.Required("points"): POINTS,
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
    if "optics" in config:
        from .optics import floor_point
        for pt in config["points"]:
            floor_point(pt, config["optics"])
        transform([correct(pt, config["optics"]) for pt in config["points"]], config["width"], config["depth"])
    names = set()
    for zone in config["zones"]:
        if zone["x"] > config["width"] or zone["y"] > config["depth"]:
            raise ValueError("Bereich liegt außerhalb der Fläche.")
        if zone["name"].casefold() in names:
            raise ValueError("Bereichsnamen müssen eindeutig sein.")
        names.add(zone["name"].casefold())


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
        self.check = ViewCheck()
        self.check_signal = self.signal + "_perspective"

    async def load(self):
        stored = await self.store.async_load()
        if stored:
            self.config = dict(stored)
            self.check = ViewCheck(self.config.pop("perspective_reference", None))
            await self.publish()

    async def compare(self, jpeg, host, channel):
        check = self.check
        previous = check.state
        await check.observe(self.hass, jpeg, host, channel)
        if self.check is check and check.state != previous:
            async_dispatcher_send(self.hass, self.check_signal)

    async def publish(self, detections=None, *, expected=None):
        async with self.lock:
            if self.config is None or (expected is not None and expected is not self.config):
                return
            def render():
                results = points = None
                if detections is not None:
                    points = list(locations(self.config, detections))
                    results = project(self.config, detections, points=points)
                return results, draw_plan(self.config, results, self.hass.config.language), points
            self.results, self.png, points = await self.hass.async_add_executor_job(render)
            self.updated = dt_util.utcnow()
            async_dispatcher_send(self.hass, self.signal)
            return points

    async def save(self, config, options):
        async with self.lock:
            reference = self.check.for_save(self.config, config, options)
            if config:
                await self.hass.async_add_executor_job(validate, config)
                png = await self.hass.async_add_executor_job(draw_plan, config, None, self.hass.config.language)
                stored = dict(config)
                if reference:
                    stored["perspective_reference"] = reference
                await self.store.async_save(stored)
            else:
                await self.store.async_remove()
                png = None
            self.config, self.png, self.results = config, png, None
            if reference is self.check.reference and config:
                self.check.revision = uuid4().hex
                self.check.pending.clear()
            else:
                self.check = ViewCheck(reference)
            async_dispatcher_send(self.hass, self.check_signal)
            self.updated = dt_util.utcnow()
            async_dispatcher_send(self.hass, self.signal)


@websocket_api.websocket_command({
    vol.Required("type"): "reolink_direct/room",
    vol.Required("action"): vol.In(["load_start", "load_status", "load_stop", "list", "operations", "wall_frame", "archive", "guide", "audio_probe", "audio_live", "levels", "event_check", "event_status", "recognition", "stream_probe", "annotated", "picture", "frame", "optical", "auto", "save", "clear", "scan", "settings", "save_audio", "control", "timeline", "clear_timeline", "save_exclusions", "save_line", "room_status", "save_plan",
                                    "save_protection", "mask_preview", "storage_status", "storage_refresh",
                                    "planner", "save_planner"]),
    vol.Optional("protection"): dict,
    vol.Optional("masks"): vol.All(list, vol.Length(max=16)),
    vol.Optional("plan"): vol.Any(None, dict),
    vol.Optional("line"): vol.Any(None, dict),
    vol.Optional("check_view"): bool,
    vol.Optional("room_revision"): vol.All(str, vol.Length(max=32)),
    vol.Optional("reference_token"): vol.All(str, vol.Length(min=32, max=32)),
    vol.Optional("revision"): vol.All(str, vol.Length(max=32)),
    vol.Optional("regions"): vol.All(list, vol.Length(max=16)),
    vol.Optional("view"): dict,
    vol.Optional("control"): vol.All(str, vol.Length(min=1, max=48)),
    vol.Optional("desired"): vol.Any(bool, int, str),
    vol.Optional("expected"): vol.Any(None, bool, int, float, str),
    vol.Optional("confirmed", default=False): bool,
    vol.Optional("audio"): settings.AUDIO,
    vol.Optional("previous"): settings.AUDIO,
    vol.Optional("step"): vol.In(["device", "detection", "streams", "audio", "room", "done"]),
    vol.Optional("channels"): [vol.All(str, vol.Length(min=1, max=200))],
    vol.Optional("key"): str,
    vol.Optional("clip_audio"): bool,
    vol.Optional("thumbnails"): bool,
    vol.Optional("preferences"): dict,
    vol.Optional("command"): vol.In(["status", "save", "clear", "feedback", "apply", "reset", "forget"]),
    vol.Optional("thumbnail"): bool,
    vol.Optional("archive_start"): vol.All(int, vol.Range(min=1, max=4102444800)),
    vol.Optional("clip_seconds"): vol.All(int, vol.Range(min=0, max=15)),
    vol.Optional("archive_stream"): vol.In(["main", "sub"]),
    vol.Optional("source"): vol.In(["both", "local", "camera"]),
    vol.Optional("room"): ROOM,
    vol.Optional("optics"): OPTICS,
    vol.Optional("points"): POINTS,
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
    if action in ("planner", "save_planner"):
        slot = DOMAIN + "_planner"
        if slot not in hass.data:
            hass.data[slot] = Planner(Store(hass, 1, f"{DOMAIN}.planner"))
        changes = {}
        if action == "save_planner":
            if "revision" not in msg or not msg.get("plan"):
                connection.send_error(msg["id"], "invalid_plan", "invalid_plan")
                return
            changes = {"plan": msg["plan"], "revision": msg["revision"]}
        try:
            result = await hass.data[slot].request(cameras, dt_util.utcnow, **changes)
        except ValueError as exc:
            code = str(exc) if str(exc) in ("planner_conflict", "camera_changed") else "invalid_plan"
            connection.send_error(msg["id"], code, code)
            return
        except (OSError, HomeAssistantError):
            connection.send_error(msg["id"], "planner_storage", "planner_storage")
            return
        connection.send_result(msg["id"], result)
        return
    if action in ("load_start", "load_status", "load_stop"):
        test = hass.data.setdefault(DOMAIN + "_load_test", LoadTest())
        if action == "load_start":
            if msg.get("confirmed") is not True:
                connection.send_error(msg["id"], "confirm_load", "Confirmation required")
                return
            try:
                test.start(hass, cameras, msg.get("channels", []))
            except ValueError as exc:
                connection.send_error(msg["id"], str(exc), str(exc))
                return
        elif action == "load_stop":
            test.stop()
        connection.send_result(msg["id"], test.status())
        return
    if action == "list":
        from homeassistant.helpers import entity_registry as er

        registry = er.async_get(hass)

        def live_entity(entry, channel, scanner):
            for stream in ("battery_feed", "main", "sub"):
                if stream == "battery_feed":
                    live = entry.runtime_data.battery_live.get(channel)
                    if not live or not live.supported:
                        continue
                elif not scanner.host.rtsp_enabled:
                    continue
                unique_id = f"{entry.unique_id}_{channel}_{stream}"
                entity_id = registry.async_get_entity_id("camera", DOMAIN, unique_id)
                if entity_id and hass.states.get(entity_id):
                    return entity_id
            return None

        integration = await async_get_integration(hass, DOMAIN)
        connection.send_result(msg["id"], {
            "version": integration.version,
            "connections": [state.report(item) for item in hass.config_entries.async_entries(DOMAIN)
                            if (state := hass.data.get(DOMAIN + "_links", {}).get(item.entry_id))],
            "objects": OBJECTS,
            "classes": CLASSES, "profiles": profiles(),
            "cameras": [{"key": k, "name": e.title + (f" · {ch+1}" if len(e.runtime_data.scanners)>1 else ""),
                         "live_entity": live_entity(e, ch, sc),
                         "masked": bool(protection(e, ch).get("masks")),
                         "plan": channel_plan(e, ch),
                         "plan_entity": registry.async_get_entity_id("sensor", DOMAIN, f"{e.unique_id}_{ch}_plan_markers"),
                         "enabled_scan": bool(sc.interval), "battery_scan": ch in e.runtime_data.battery_live,
                         "perspective": sc.room.check.status(), "crossing": channel_line(e, ch),
                         "effective_interval": sc.effective_interval,
                         "diagnostics": {k: v for k, v in sc.performance.statistics().items() if k != "latest"},
                         "guide": e.data.get("setup_steps", {}).get(str(ch), "device"),
                         "room": sc.room.config, "camera": camera_info(sc.host, ch)} for k, (e, ch, sc) in cameras.items()],
        })
        return
    if msg.get("key") not in cameras:
        connection.send_error(msg["id"], "not_found", "Kamera nicht geladen.")
        return
    entry, channel, scanner = cameras[msg["key"]]
    if action == "operations":
        try:
            if (command := msg.get("command", "status")) != "status":
                await scanner.operations.change(command, msg.get("preferences"), cameras)
            connection.send_result(msg["id"], scanner.operations.response(cameras))
        except ValueError as exc:
            connection.send_error(msg["id"], str(exc), str(exc))
        return
    if action in ("archive", "wall_frame"):
        from homeassistant.components import ffmpeg

        from .analysis_media import source_time
        from .insights import attach, local_archive

        coordinator = entry.runtime_data
        try:
            async with asyncio.timeout(45), coordinator.media_gate:
                if action == "wall_frame":
                    requested = dt_util.utcnow().timestamp()
                    frame = await scanner.snapshot("sub")
                    captured = dt_util.utcnow().timestamp()
                    if not frame:
                        raise ValueError("no_frame")
                    jpeg, _ = await protected_preview(hass, entry, channel, frame, 480)
                    result = {"jpeg": jpeg, "time": captured, "elapsed": round(captured-requested, 3)}
                    result["source_time"] = await hass.async_add_executor_job(source_time, frame, captured)
                else:
                    if "archive_start" not in msg:
                        raise ValueError("invalid_range")
                    async with coordinator.playback_locks.setdefault(channel, asyncio.Lock()):
                        result = await read_archive(
                            scanner.host, channel, msg["archive_start"], msg.get("archive_stream", "sub"),
                            msg.get("clip_seconds", 0), ffmpeg.get_ffmpeg_manager(hass).binary,
                            dt_util.now().tzinfo, entry.runtime_data.timeline.read(channel),
                        )
            # Release the camera lock before touching the optional Home Assistant recorder.
            if action == "archive" and not msg.get("clip_seconds"):
                await add_recorded_events(hass, entry, channel, msg["archive_start"], result)
                attach(result, scanner.operations.rows, msg["archive_start"])
        except (HomeAssistantError, ReolinkError, OSError, RuntimeError, ValueError, LookupError,
                TypeError, ArithmeticError, asyncio.IncompleteReadError) as exc:
            result = None
            if action == "archive" and not msg.get("clip_seconds") and "archive_start" in msg:
                result = local_archive(scanner.operations.rows, msg["archive_start"], dt_util.utcnow().timestamp())
            if not result:
                code = "clip_too_large" if isinstance(exc, ValueError) and str(exc) == "clip_too_large" else "media_failed"
                connection.send_error(msg["id"], code, code)
                return
        if "analysis" in result and not msg.get("thumbnails", True):
            result["analysis"] = [dict(row, thumb=None) for row in result["analysis"]]
        connection.send_result(msg["id"], result)
        return
    if action == "save_plan":
        if "plan" not in msg or msg.get("room_revision") != scanner.room.check.revision:
            connection.send_error(msg["id"], "plan_conflict", "plan_conflict")
            return
        try:
            result = update_plan(hass, entry, channel, msg.get("revision"), msg["plan"], scanner)
        except ValueError as exc:
            connection.send_error(msg["id"], str(exc), str(exc))
            return
        connection.send_result(msg["id"], result)
        return
    if action == "room_status":
        connection.send_result(msg["id"], {
            "perspective": scanner.room.check.status(), "effective_interval": scanner.effective_interval,
            "last_interval": scanner.last_interval,
        })
        return
    if action == "save_line":
        if "line" not in msg:
            connection.send_error(msg["id"], "invalid_line", "Missing line")
            return
        try:
            updated = update_line(hass, entry, channel, msg.get("revision"), msg["line"], len(OBJECTS))
            scanner.crossings.reset()
        except ValueError as exc:
            connection.send_error(msg["id"], str(exc), str(exc))
            return
        connection.send_result(msg["id"], updated)
        return
    if action in ("timeline", "clear_timeline"):
        timeline = entry.runtime_data.timeline
        if action == "clear_timeline":
            if not msg.get("confirmed"):
                connection.send_error(msg["id"], "confirm_clear", "Confirmation required")
                return
            timeline.clear(channel)
        connection.send_result(msg["id"], timeline.read(channel))
        return
    if action == "save_exclusions":
        try:
            rules = update_rules(hass, entry, channel, msg.get("revision"), msg.get("regions"),
                                 msg.get("view"), len(OBJECTS))
        except ValueError as exc:
            connection.send_error(msg["id"], str(exc), str(exc))
            return
        connection.send_result(msg["id"], rules)
        return
    if action == "guide":
        if "step" not in msg:
            connection.send_error(msg["id"], "invalid_step", "Missing setup step")
            return
        steps = {**entry.data.get("setup_steps", {}), str(channel): msg["step"]}
        hass.config_entries.async_update_entry(entry, data={**entry.data, "setup_steps": steps})
        connection.send_result(msg["id"], msg["step"])
        return
    if action == "control":
        if not {"control", "desired", "expected"} <= msg.keys():
            connection.send_error(msg["id"], "unsupported_control", "unsupported_control")
            return
        try:
            controls = await camera_controls.change(
                entry.runtime_data, channel, msg["control"], msg["desired"],
                msg["expected"], msg["confirmed"],
            )
        except camera_controls.ControlError as exc:
            connection.send_error(msg["id"], str(exc), str(exc))
            return
        connection.send_result(msg["id"], controls)
        return
    if action == "event_status":
        connection.send_result(msg["id"], entry.runtime_data.alarm_index.status(channel))
        return
    if action == "event_check":
        coordinator = entry.runtime_data
        result = await coordinator.alarm_index.check(channel, diagnostic=True)
        connection.send_result(msg["id"], {
            **result, "direct": coordinator.direct_events,
            "webhook": coordinator.host.baichuan.supported(None, "bc_webhook"),
            "pir": coordinator.host.pir_enabled(channel) if coordinator.host.supported(channel, "PIR") else None,
            "received": channel in coordinator.last_alarm,
            "source": coordinator.alarm_source.get(channel),
        })
        return
    if action == "stream_probe":
        camera = entry.runtime_data.main_cameras.get(channel)
        if not camera or not camera.host.rtsp_enabled:
            connection.send_error(msg["id"], "no_stream", "RTSP unavailable")
            return
        connection.send_result(msg["id"], await camera.probe_stream())
        return
    if action == "recognition":
        connection.send_result(msg["id"], {
            "camera": native_status(entry.runtime_data, channel),
            "rtsp": bool(scanner.host.rtsp_enabled),
            "effective_interval": scanner.effective_interval,
            "statistics": scanner.performance.statistics(),
            "performance": scanner.performance.status(),
        })
        return
    if action in ("audio_probe", "audio_live"):
        from . import microphone

        mic = entry.runtime_data.direct_audio.get(channel)
        if mic is None:
            connection.send_error(msg["id"], "unsupported", "Direct microphone unavailable")
        elif action == "audio_probe":
            connection.send_result(msg["id"], await microphone.probe(mic))
        else:
            await microphone.subscribe(hass, connection, msg["id"], mic, websocket_api)
        return
    if action == "levels":
        monitor = entry.runtime_data.monitors.get(channel)
        result = monitor.history.snapshot(monotonic()) if monitor else None
        if monitor and (live := monitor.battery_feed) is not None and not monitor.allowed:
            reason = live.status if live.status != "running" else "checking"
            if channel not in entry.runtime_data.direct_audio:
                reason = "unsupported"
            result = {"current": None, "peaks": [], "pause": "live_" + reason}
        if result is not None and monitor.kinds:
            result["sound_model"] = monitor.model_status
        connection.send_result(msg["id"], result)
        return
    if action in ("settings", "save_protection", "storage_status", "storage_refresh"):
        monitor = entry.runtime_data.storage_monitors[channel]
        if action == "save_protection":
            try:
                updated = save_protection(hass, entry, channel, msg.get("protection", {}))
                monitor.configure(updated)
                await scanner.operations.masks_changed()
            except ValueError as exc:
                connection.send_error(msg["id"], str(exc), str(exc))
                return
        elif action == "storage_refresh":
            await monitor.refresh()
        result = settings.snapshot(hass, entry, channel) if action == "settings" else {}
        connection.send_result(msg["id"], {**result, "protection": protection(entry, channel),
                                           "storage": monitor.status()})
        return
    if action == "save_audio":
        if "audio" not in msg or "previous" not in msg:
            connection.send_error(msg["id"], "invalid_audio", "Invalid audio settings")
            return
        error = settings.save_audio(hass, entry, msg["audio"], msg["previous"])
        if error:
            connection.send_error(msg["id"], error, error)
        else:
            connection.send_result(msg["id"], settings.current_audio(entry.options))
        return
    result = None
    try:
        if action == "annotated":
            source = msg.get("source", "both")
            def read_events():
                return native_status(entry.runtime_data, channel)

            jpeg, boxes, native = await scanner.annotated_frame(
                local=source != "camera",
                read_events=read_events if source != "local" else None,
            )
            width = 720 if msg.get("thumbnail") else 1280
            picture, resolution = await protected_preview(hass, entry, channel, jpeg, width)
            rules = channel_rules(entry, channel)
            extra = {}
            if not msg.get("thumbnail") and source != "camera":
                extra = {"rules": rules, "view": viewpoint(scanner.host, channel, resolution),
                         "raw_boxes": boxes if rules["regions"] else None}
            connection.send_result(msg["id"], {
                "picture": picture, "boxes": filter_boxes(boxes, rules["regions"]), "native": native,
                **extra,
                "performance": scanner.performance.status() if source != "camera" else None,
            })
            return
        if action in ("picture", "frame", "auto", "mask_preview"):
            if action == "mask_preview" and "masks" not in msg:
                raise ValueError("invalid_masks")
            frame = await scanner.snapshot()
            if not frame:
                raise ValueError("Kein Kamerabild empfangen.")
            result, (w,h) = await protected_preview(hass, entry, channel, frame, 1280, msg.get("masks"))
            if action in ("picture", "mask_preview"):
                connection.send_result(msg["id"], result)
                return
            points = await hass.async_add_executor_job(suggest, frame) if action == "auto" else []
            if points:
                await hass.async_add_executor_job(transform, points, 100, 100)
            info = camera_info(scanner.host, channel)
            token = await scanner.room.check.prepare(hass, frame, scanner.host, channel)
            result = {"picture": result, "points": points, "resolution": [w,h],
                      "reference_token": token, "perspective": scanner.room.check.status(),
                      "preset": info["preset"] if info["zoom"] else profile(info["model"], w, h, info["hardware"]),
                      "profiles": profiles(w/h), "zoom": info["zoom"]}
        elif action == "optical":
            if "optics" not in msg or "points" not in msg:
                raise ValueError("Kameraparameter und Eckpunkte fehlen.")
            result = await hass.async_add_executor_job(fit_rectangle, msg["points"], msg["optics"])
        elif action == "scan":
            await scanner.scan()
            result = scanner.room.results
        elif action == "save":
            if not msg.get("room"):
                raise ValueError("Maße und Eckpunkte fehlen.")
            await scanner.room.save(msg["room"], msg)
            result = scanner.room.check.status()
            channels = entry.data.get("room_channels", [])
            if channel not in channels:
                hass.config_entries.async_update_entry(entry, data={**entry.data, "room_channels": [*channels, channel]})
        elif action == "clear":
            await scanner.room.save(None, msg)
            result = scanner.room.check.status()
    except ValueError as exc:
        connection.send_error(msg["id"], "invalid_room", str(exc))
        return
    except (HomeAssistantError, ReolinkError, OSError, RuntimeError, LookupError, TypeError,
            ArithmeticError, ImportError) as exc:
        connection.send_error(msg["id"], "room_error", f"Prüfung fehlgeschlagen: {type(exc).__name__}")
        return
    connection.send_result(msg["id"], result)


async def setup_panel(hass):
    from homeassistant.components import frontend

    from .dashboard import card_command

    url = "/reolink_direct_static/rooms.js"
    directory = Path(__file__).parent
    await hass.http.async_register_static_paths([
        StaticPathConfig(url, str(directory / "rooms.js"), False),
        StaticPathConfig("/reolink_direct_static/settings.js", str(directory / "settings.js"), False),
        StaticPathConfig("/reolink_direct_static/analysis.js", str(directory / "analysis.js"), False),
        StaticPathConfig("/reolink_direct_static/spatial.js", str(directory / "spatial.js"), False),
        *[StaticPathConfig(f"/reolink_direct_static/{name}.js", str(directory / f"{name}.js"), False)
          for name in ("cards", "plan_view", "plan_editor", "nextfloor", "archive", "insights", "planner")],
        StaticPathConfig("/reolink_direct_static/locale", str(directory / "translations"), False),
        StaticPathConfig("/reolink_direct_static/brand", str(directory / "panel_brand"), False),
    ])
    websocket_api.async_register_command(hass, room_command)
    websocket_api.async_register_command(hass, card_command)
    frontend.add_extra_js_url(hass, "/reolink_direct_static/cards.js?v=02500")
    await panel_custom.async_register_panel(
        hass, frontend_url_path="reolink-direct-rooms", webcomponent_name="reolink-direct-rooms",
        sidebar_title="Reolink Direct", sidebar_icon="mdi:floor-plan",
        module_url=url + "?v=02800", require_admin=True,
    )
