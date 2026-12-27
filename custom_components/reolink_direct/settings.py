"""Admin panel settings. Keep credentials and device data out of the panel."""
import voluptuous as vol

from homeassistant.components.camera import CameraEntityFeature
from homeassistant.helpers import entity_registry as er

from . import DOMAIN

FLAGS = {
    "listen": False,
    "noise": True,
    "call": True,
    "voice_filter": False,
    "siren": False,
    "speech": False,
}
# Default, minimum and maximum. Also used for the controls in the panel.
LIMITS = {
    "noise_rise": (10, 3, 35),
    "noise_duration": (2, 1, 30),
    "threshold": (-18, -60, -1),
    "duration": (4, 1, 30),
    "siren_level": (-40, -70, -5),
    "siren_cycles": (2, 1, 5),
}
LANGUAGES = ["de", "en", "fr", "it", "es"]
AUDIO = vol.Schema({
    **{vol.Required(key): bool for key in FLAGS},
    **{
        vol.Required(key): vol.All(int, vol.Range(min=low, max=high))
        for key, (_, low, high) in LIMITS.items()
    },
    vol.Required("language"): vol.In(LANGUAGES),
    vol.Required("words"): vol.All(str, vol.Length(max=1300)),
    vol.Required("engine"): vol.All(str, vol.Length(max=255)),
    vol.Required("audio_source"): vol.All(str, vol.Length(max=255)),
})


def current_audio(options):
    """Expand legacy settings without changing the saved options."""
    defaults = {**FLAGS, **{key: spec[0] for key, spec in LIMITS.items()}}
    defaults["voice_filter"] = "listen" not in options
    defaults["speech"] = bool(options.get("words"))
    defaults.update(language="de", words="", engine="", audio_source="")
    values = {key: options.get(key, default) for key, default in defaults.items()}
    values["words"] = ", ".join(options.get("words", ()))
    return values


def controls(hass, entry, channel):
    """Resolve renamed entities only within this integration, entry and channel."""
    registry = er.async_get(hass)
    prefix = f"{entry.unique_id}_{channel}_"
    result = []
    for item in er.async_entries_for_config_entry(registry, entry.entry_id):
        if item.platform != DOMAIN or not item.unique_id.startswith(prefix):
            continue
        key = item.unique_id[len(prefix):].lower()
        if item.domain == "sensor" and key == "audio_level":
            result.append({"id": item.entity_id, "key": key, "enabled": item.disabled_by is None})
        elif item.domain in ("switch", "number", "select") and item.disabled_by is None:
            result.append({"id": item.entity_id, "key": key})
    return result


def sources(hass, entry):
    registry = er.async_get(hass)
    engines = {
        state.entity_id: state.name for state in hass.states.async_all("stt")
        if (record := registry.async_get(state.entity_id)) and record.platform == "wyoming"
    }
    cameras = {}
    if len(entry.runtime_data.host.channels) == 1:
        cameras = {
            state.entity_id: state.name for state in hass.states.async_all("camera")
            if state.attributes.get("supported_features", 0) & CameraEntityFeature.STREAM
        }
    return cameras, engines


def snapshot(hass, entry, channel):
    cameras, engines = sources(hass, entry)
    return {
        "controls": controls(hass, entry, channel),
        "audio": current_audio(entry.options),
        "limits": LIMITS,
        "languages": LANGUAGES,
        "sources": cameras,
        "engines": engines,
        "shared": len(entry.runtime_data.host.channels) > 1,
        "rtsp": bool(entry.runtime_data.host.rtsp_enabled),
    }


def save_audio(hass, entry, values, previous):
    """Compare and update without yielding so two browser tabs cannot overwrite edits."""
    if current_audio(entry.options) != previous:
        return "conflict"
    words = list(dict.fromkeys(
        term.strip().casefold() for term in values["words"].split(",") if term.strip()
    ))
    if len(words) > 20 or any(len(word) > 60 or not any(c.isalnum() for c in word) for word in words):
        return "invalid_words"
    if values["listen"]:
        cameras, engines = sources(hass, entry)
        if not any(values[key] for key in ("noise", "call", "siren", "speech")):
            return "choose_detector"
        if values["speech"]:
            if not words:
                return "invalid_words"
            if values["engine"] not in engines:
                return "missing_engine"
        if values["audio_source"]:
            if values["audio_source"] not in cameras:
                return "invalid_source"
        elif not entry.runtime_data.host.rtsp_enabled:
            return "no_rtsp"

    options = {**entry.options, **values, "words": words}
    for key in ("engine", "audio_source"):
        if not options[key]:
            options.pop(key)
    if options != entry.options:
        hass.config_entries.async_update_entry(entry, options=options)
    return None
