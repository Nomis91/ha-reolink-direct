"""Authenticated Lovelace card API. The admin editor API is deliberately separate."""
from time import monotonic

import voluptuous as vol
from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ
from homeassistant.components import websocket_api
from homeassistant.helpers import entity_registry as er

from . import DOMAIN
from .card_motion import Movement, controls
from .exclusions import channel_rules, filter_boxes, viewpoint
from .recognition import OBJECTS, native_status
from .protection import configured_masks, protected_preview, protection


def permitted(user, entity, policy):
    return bool(entity and user.permissions.check_entity(entity, policy))


def channels(hass, user, wanted=None):
    """Resolve real camera entities server-side, including custom entity names."""
    registry = er.async_get(hass)
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state.value != "loaded":
            continue
        co = entry.runtime_data
        for ch, scanner in co.scanners.items():
            battery = co.battery_live.get(ch)
            for stream in ("sub", "main"):
                entity = registry.async_get_entity_id("camera", DOMAIN, f"{entry.unique_id}_{ch}_{stream}")
                if (wanted and entity != wanted) or not permitted(user, entity, POLICY_READ):
                    continue
                if hass.states.get(entity) is None:
                    continue
                live_entity = entity if co.host.rtsp_enabled else None
                if battery is not None:
                    feed = registry.async_get_entity_id("camera", DOMAIN, f"{entry.unique_id}_{ch}_battery_feed")
                    live_entity = feed if battery.active and permitted(user, feed, POLICY_READ) else None
                if not hasattr(scanner, "card_motion"):
                    scanner.card_motion = Movement(co.host, ch)
                motion = scanner.card_motion
                masked = bool(configured_masks(entry, ch))
                info = {
                    "entity": entity, "name": entry.title, "channel": ch, "stream": stream,
                    "live": None if masked else live_entity, "masked": masked, "battery": battery is not None,
                    "controls": controls(co.host, ch) if permitted(user, entity, POLICY_CONTROL) else {},
                    "revision": [motion.generation, viewpoint(co.host, ch, (1, 1)), protection(entry, ch)["revision"]],
                    "moving": motion.moving, "group": motion.group,
                }
                yield info, scanner


async def frame(hass, scanner, info, annotated):
    """Bind all annotations to a single captured frame, never to the live player."""
    co, ch = scanner.coordinator, scanner.channel
    battery = co.battery_live.get(ch)
    if battery is not None:
        level = battery.power[2]
        if level is None or level <= battery.limit or battery.depleted:
            raise ValueError("reserve")
    def events():
        return {"native": native_status(co, ch), "received": monotonic()}

    jpeg, boxes, data = await scanner.annotated_frame(
        local=annotated, read_events=events, stream=info["stream"]
    )
    picture, resolution = await protected_preview(hass, co.config_entry, ch, jpeg, 1280)
    if scanner.closed:
        raise ValueError("offline")
    age = monotonic() - data["received"]
    current = [scanner.card_motion.generation, viewpoint(co.host, ch, (1, 1)), protection(co.config_entry, ch)["revision"]]
    if current != info["revision"] or scanner.card_motion.moving or info["moving"]:
        raise ValueError("moved")
    filtered = filter_boxes(boxes, channel_rules(co.config_entry, ch)["regions"])
    # The current camera API supplies native classes without frame-bound rectangles.
    return {
        "picture": picture, "resolution": resolution, "revision": current, "age": age,
        "boxes": [box[:6] for box in filtered] if filtered is not None else None,
        "native": data["native"], "native_boxes": [], "labels": OBJECTS,
    }


@websocket_api.websocket_command({
    vol.Required("type"): "reolink_direct/card",
    vol.Required("action"): vol.In(["list", "status", "frame", "start", "stop"]),
    vol.Optional("entity"): vol.All(str, vol.Length(max=255)),
    vol.Optional("annotated", default=False): bool,
    vol.Optional("command"): vol.All(str, vol.Length(max=20)),
    vol.Optional("preset"): vol.All(str, vol.Length(max=128)),
    vol.Optional("handle"): vol.All(str, vol.Length(min=1, max=60)),
})
@websocket_api.async_response
async def card_command(hass, connection, msg):
    action = msg["action"]
    user = connection.user
    try:
        if action == "list":
            result = [info for info, _ in channels(hass, user)]
        else:
            entity = msg.get("entity")
            selected = next(channels(hass, user, entity), None) if entity else None
            if selected is None:
                raise ValueError("denied")
            info, scanner = selected
            if action == "status":
                result = info
            elif action == "frame":
                result = await frame(hass, scanner, info, msg["annotated"])
                if not permitted(user, entity, POLICY_READ):
                    raise ValueError("denied")
            else:
                handle = msg.get("handle")
                if not handle or not permitted(user, entity, POLICY_CONTROL):
                    raise ValueError("denied")
                motion = scanner.card_motion
                if action == "stop":
                    motion.stop(connection, handle)
                else:
                    await motion.start(connection, handle, msg.get("command"), msg.get("preset"))
                result = True
    except ValueError as exc:
        known = ("busy", "denied", "unsupported", "reserve", "moved", "offline")
        code = str(exc) if str(exc) in known else "offline"
        connection.send_error(msg["id"], code, code)
        return
    except TimeoutError:
        connection.send_error(msg["id"], "timeout", "timeout")
        return
    except Exception:
        connection.send_error(msg["id"], "offline", "offline")
        return
    connection.send_result(msg["id"], result)
