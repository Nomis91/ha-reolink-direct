"""Direct, channel-scoped camera controls. Reading a catalog never wakes a camera."""
from __future__ import annotations

import asyncio
from collections.abc import Callable
from dataclasses import dataclass
from functools import partial

from reolink_aio.exceptions import ReolinkError

# Values passed to Reolink are deliberately independent of the UI language.
ISP = (
    ("brightness", "isp_bright", "bright"),
    ("contrast", "isp_contrast", "contrast"),
    ("saturation", "isp_satruation", "saturation"),  # spelling in reolink-aio
    ("sharpness", "isp_sharpen", "sharpen"),
    ("hue", "isp_hue", "hue"),
)
AI = ("people", "vehicle", "dog_cat", "animal", "face", "package", "non_motor")
MISSING = (AttributeError, IndexError, KeyError, TypeError, ValueError, ArithmeticError, ReolinkError)


def read(fn, *args):
    """Some getters raise or return None until a feature has reported data."""
    if not callable(fn):
        return None
    try:
        return fn(*args)
    except MISSING:
        return None


@dataclass
class Control:
    info: dict
    write: Callable | None
    refresh: str | None = None

    def valid(self, value):
        item = self.info
        if not self.write:
            return False
        if item["type"] == "switch":
            return type(value) is bool
        if item["type"] == "number":
            return (type(value) is int and item["min"] <= value <= item["max"]
                    and (value - item["min"]) % item["step"] == 0)
        if item["type"] == "select":
            return isinstance(value, str) and value in item["options"]
        return item["type"] == "button" and value is True


class Catalog:
    """Bind reported settings to a fixed set of native methods for one channel."""

    def __init__(self, coordinator, channel):
        self.runtime = coordinator
        self.host = coordinator.host
        self.ch = channel
        self.bc = getattr(self.host, "baichuan", None)
        self.items: dict[str, Control] = {}

    def has(self, capability, *, client=None, host=False):
        api = self.host if client is None else client
        return read(getattr(api, "supported", None), None if host else self.ch, capability) is True

    def value(self, name, *args, client=None):
        api = self.host if client is None else client
        return read(getattr(api, name, None), self.ch, *args)

    def bind(self, method, *, client=None, global_command=False, **kwargs):
        api = self.host if client is None else client
        fn = getattr(api, method, None)
        if not callable(fn):
            return None
        return partial(fn, *(() if global_command else (self.ch,)), **kwargs)

    def add(self, key, kind, value, write=None, cmd=None, **meta):
        if kind != "info" and not callable(write):
            return
        if value is None and kind != "button":
            return
        if kind == "switch" and type(value) is not bool:
            return
        if kind == "number" and (
            type(value) not in (int, float) or not meta["min"] <= value <= meta["max"]
        ):
            return
        if kind == "select":
            if not isinstance(meta.get("options"), (list, tuple)):
                return
            options = list(dict.fromkeys(str(x) for x in meta["options"] if x is not None))
            value = str(value)
            if value not in options or len(options) < 2:
                return
            meta["options"] = options
        self.items[key] = Control({"key": key, "type": kind, "value": value, **meta}, write, cmd)

    def number(self, key, value, setter, minimum, maximum, cmd, **meta):
        self.add(key, "number", value, setter, cmd, min=minimum, max=maximum, step=1, **meta)

    def switch(self, key, capability, getter, setter, cmd, **meta):
        if self.has(capability):
            self.add(key, "switch", self.value(getter), self.bind(setter), cmd, **meta)

    def keyword(self, method, field):
        fn = self.bind(method)
        if fn:
            return lambda value: fn(**{field: value})
        return None

    def build(self):
        host, ch = self.host, self.ch
        standalone = len(host.channels) == 1 and not (getattr(host, "is_nvr", False) or getattr(host, "is_hub", False))
        if self.bc and self.has("privacy_mode", client=self.bc):
            private = self.value("privacy_mode", client=self.bc)
            self.add("privacy", "switch", private, self.bind("set_privacy_mode", client=self.bc),
                     confirm=True)
            if private is True:
                return self.items
        self.detection()
        self.image()
        self.motors()
        self.streams()
        self.events()
        self.system(standalone)
        return self.items

    def detection(self):
        ch = self.ch
        self.switch("pir", "PIR", "pir_enabled", "set_pir", "GetPirInfo")
        if self.has("PIR_sensitivity"):
            self.number("sensitivity", self.value("pir_sensitivity"), self.keyword("set_pir", "sensitivity"),
                        1, 100, "GetPirInfo")
        if self.has("md_sensitivity"):
            self.number("motion", self.value("md_sensitivity"), self.bind("set_md_sensitivity"),
                        1, 50, "GetMdAlarm")
        if self.bc and (self.has("ai_cry", client=self.bc) or self.has("baby_cry", client=self.bc)):
            self.number("baby", self.value("cry_sensitivity", client=self.bc),
                        self.bind("set_cry_detection", client=self.bc), 1, 5, "GetAiCfg")
        # Public AI getters return 0 for missing features and valid zero settings.
        alarms = (getattr(self.host, "_ai_alarm_settings", None) or {}).get(ch) or {}
        for kind in AI:
            alarm = alarms.get(kind)
            if not isinstance(alarm, dict) or not self.has(f"ai_{kind}"):
                continue
            if self.has("ai_sensitivity") and alarm.get("sensitivity") is not None:
                self.number("ai_" + kind, self.value("ai_sensitivity", kind),
                            self.bind("set_ai_sensitivity", ai_type=kind), 0, 100, "GetAiAlarm")
            if self.has("ai_delay") and alarm.get("stay_time") is not None:
                self.number("delay_" + kind, self.value("ai_delay", kind),
                            self.bind("set_ai_delay", ai_type=kind), 0, 8, "GetAiAlarm", unit="s")

        live = getattr(self.runtime, "battery_live", {}).get(ch)
        if live:
            from .power import MODES
            source, charge, percent = live.power
            self.add("power_input", "info", "input_" + source)
            self.add("charge_state", "info", "charge_" + charge)
            self.add("battery_percent", "info", percent, unit="%")
            self.add("live_status", "info", "live_" + live.status)
            if live.supported:
                self.add("refresh_power", "button", None, live.refresh)
                if live.mode == "disabled":
                    self.add("probe_battery", "button", None, live.test_video, confirm=True)
                    self.add("probe_battery_result", "info", "live_" + live.test_result)
                self.add("battery_reserve", "number", live.limit, lambda value: live.configure(limit=value),
                         min=5, max=95, step=1, unit="%")
                self.add("live_mode", "select", live.mode, lambda value: live.configure(mode=value),
                         options=list(MODES), confirm=True)
        scanner = self.runtime.scanners[ch]
        if hasattr(scanner, "auto_interval"):
            self.add("scan_mode", "select", "automatic" if scanner.auto_interval else "manual",
                     self.configure_mode, options=["automatic", "manual"])
            self.add("effective_interval", "info", scanner.effective_interval)
        self.add("people_interval", "number", scanner.interval, self.configure_interval,
                 min=0, max=86400, step=10, unit="s")

    async def configure_mode(self, mode):
        if mode not in ("automatic", "manual"):
            raise ValueError("invalid_mode")
        entry = self.runtime.config_entry
        modes = {**entry.options.get("scan_modes", {}), str(self.ch): mode}
        self.runtime.hass.config_entries.async_update_entry(
            entry, options={**entry.options, "scan_modes": modes}
        )
        scanner = self.runtime.scanners[self.ch]
        scanner.auto_interval = mode == "automatic"
        scanner.configure(scanner.interval)
        self.runtime.async_update_listeners()

    async def configure_interval(self, seconds):
        entry = self.runtime.config_entry
        intervals = {**entry.options.get("scan_intervals", {}), str(self.ch): seconds}
        self.runtime.hass.config_entries.async_update_entry(
            entry, options={**entry.options, "scan_intervals": intervals}
        )
        self.runtime.scanners[self.ch].configure(seconds)

    def image(self):
        self.switch("ir_lights", "ir_lights", "ir_enabled", "set_ir_lights", "GetIrLights")
        self.switch("power_led", "status_led", "status_led_enabled", "set_status_led", "GetPowerLed")
        if self.has("floodLight"):
            self.add("spotlight", "switch", self.value("whiteled_state"), self.bind("set_spotlight"), "GetWhiteLed")
            self.number("brightness_light", self.value("whiteled_brightness"),
                        self.keyword("set_whiteled", "brightness"), 0, 100, "GetWhiteLed", unit="%")
        if self.has("dayNight"):
            self.add("mode", "select", self.value("daynight_state"), self.bind("set_daynight"),
                     "GetIsp", options=["Auto", "Color", "Black&White"])
        if self.has("dayNightThreshold"):
            self.number("night_threshold", self.value("daynight_threshold"),
                        self.bind("set_daynight_threshold"), 0, 100, "GetIsp")
        # The public getter defaults to Off even if the device sent no field.
        isp = (getattr(self.host, "_isp_settings", None) or {}).get(self.ch) or {}
        if "antiFlicker" in isp and isp["antiFlicker"] is not None:
            self.add("flicker", "select", self.value("anti_flicker_mode"), self.bind("set_anti_flicker"),
                     "GetIsp", options=["Off", "50HZ", "60HZ", "Other"])
        for key, cap, param in ISP:
            if self.has(cap):
                self.number("image_" + key, self.value("image_" + key), self.keyword("set_image", param),
                            0, 255, "GetImage")

    def motors(self):
        self.switch("autofocus", "auto_focus", "autofocus_enabled", "set_autofocus", "GetAutoFocus")
        if self.has("zoom") or self.has("focus"):
            ranges = self.value("zoom_range") or {}
            for key in ("zoom", "focus"):
                bounds = ranges.get(key) or {}
                if self.has(key) and all(type(bounds.get(k)) is int for k in ("min", "max")):
                    self.number(key, self.value("get_" + key), self.bind("set_" + key),
                                bounds["min"], bounds["max"], "GetZoomFocus")
        if self.has("ptz_guard"):
            self.add("guard", "switch", self.value("ptz_guard_enabled"), self.keyword("set_ptz_guard", "enable"), "GetPtzGuard")
            self.number("guard_time", self.value("ptz_guard_time"), self.keyword("set_ptz_guard", "time"),
                        10, 300, "GetPtzGuard", unit="s")
            self.add("guard_here", "button", None, self.bind("set_ptz_guard", command="setPos"), confirm=True)
        if self.has("ptz_callibrate"):
            self.add("calibrate", "button", None, self.bind("ptz_callibrate"), confirm=True)
        if self.has("auto_track"):
            self.add("tracking", "switch", self.value("auto_track_enabled"), self.keyword("set_auto_tracking", "enable"), "GetAiCfg")
            for key in ("disappear_time", "stop_time"):
                if self.has("auto_track_" + key):
                    self.number("tracking_" + key, self.value("auto_track_" + key),
                                self.keyword("set_auto_tracking", key), 1, 60, "GetAiCfg", unit="s")

    def streams(self):
        host, ch = self.host, self.ch
        enc = (getattr(host, "_enc_settings", None) or {}).get(ch) or {}
        if enc.get("audio") in (0, 1):
            self.add("record_audio", "switch", self.value("audio_record"), self.bind("set_audio"),
                     "GetEnc", confirm=True)
        for stream in ("main", "sub"):
            for name in ("bit_rate", "frame_rate"):
                options = self.value(name + "_list", stream)
                setter = self.bind("set_" + name)
                if not setter or not isinstance(options, (list, tuple)) or not options:
                    continue
                values = [str(x) for x in options if str(x).isdecimal()]
                self.add(f"{stream}_{name}", "select", self.value(name, stream),
                         lambda v, fn=setter, s=stream: fn(int(v), s), "GetEnc", options=values)

    def events(self):
        for key, cap, getter, setter, cmd in (
            ("recording", "recording", "recording_enabled", "set_recording", "GetRec"),
            ("email", "email", "email_enabled", "set_email", "GetEmail"),
            ("ftp", "ftp", "ftp_enabled", "set_ftp", "GetFtp"),
            ("push", "push", "push_enabled", "set_push", "GetPush"),
            ("siren_event", "siren", "audio_alarm_enabled", "set_audio_alarm", "GetAudioAlarm"),
        ):
            self.switch(key, cap, getter, setter, cmd, confirm=True)
        if self.has("post_rec_time"):
            options = self.value("post_recording_time_list")
            if isinstance(options, (list, tuple)):
                self.add("post_record", "select", self.value("post_recording_time"),
                         self.bind("set_post_recording_time"), "GetRec", options=options)
        if self.has("volume"):
            self.number("volume", self.value("volume"), self.keyword("set_volume", "volume"), 0, 100, "GetAudioCfg", unit="%")

    def system(self, standalone):
        model = self.value("camera_model")
        if standalone and (not model or str(model).lower() in ("unknown", "none", "unavailable")):
            model = getattr(self.host, "model", None)
        if model and str(model).lower() not in ("unknown", "none", "unavailable"):
            self.add("model", "info", str(model)[:96])
        version = self.value("camera_sw_version")
        if standalone and (not version or str(version).lower() in ("unknown", "none", "unavailable")):
            version = getattr(self.host, "sw_version", None)
        if version and str(version).lower() not in ("unknown", "none", "unavailable"):
            self.add("firmware", "info", str(version)[:96])
        update = self.value("firmware_update_available")
        if update and getattr(update, "version_string", None):
            self.add("update_available", "info", str(update.version_string)[:80])
        if not standalone:
            return
        if self.has("reboot", host=True):
            self.add("reboot", "button", None, self.bind("reboot", global_command=True), confirm=True)
        ntp = getattr(self.host, "_ntp_settings", None)
        if isinstance(ntp, dict) and (ntp.get("Ntp") or {}).get("enable") == 1:
            self.add("sync_time", "button", None, self.bind("sync_ntp", global_command=True), confirm=True)


class ControlError(Exception):
    """Stable error code, no credentials or device responses."""


def describe(coordinator, channel):
    return [spec.info for spec in Catalog(coordinator, channel).build().values()]


async def change(coordinator, channel, key, value, previous, confirmed):
    """Only a currently offered setting on the selected camera can be changed."""
    async with coordinator.control_lock:
        if getattr(coordinator.config_entry, "runtime_data", None) is not coordinator:
            raise ControlError("control_conflict")
        catalog = Catalog(coordinator, channel)
        spec = catalog.build().get(key)
        if spec is None or not spec.valid(value):
            raise ControlError("unsupported_control")
        if spec.info.get("confirm") and confirmed is not True and not (key == "live_mode" and value == "disabled"):
            raise ControlError("confirm_control")
        if previous != spec.info["value"] or isinstance(previous, bool) != isinstance(spec.info["value"], bool):
            raise ControlError("control_conflict")
        button = spec.info["type"] == "button"
        if not button and value == previous:
            return describe(coordinator, channel)
        try:
            async with asyncio.timeout(35):
                if button:
                    await spec.write()
                else:
                    await spec.write(value)
        except (ReolinkError, OSError, TimeoutError, ValueError, TypeError) as exc:
            raise ControlError("control_failed") from exc

        # Use the camera library's returned state. For delayed writes ask for just
        # the affected command, never run a full refresh on battery cameras.
        updated = Catalog(coordinator, channel).build()
        if not button and spec.refresh and (
            key not in updated or updated[key].info["value"] != value
        ):
            try:
                async with asyncio.timeout(12):
                    await coordinator.host.get_state(spec.refresh, ch=channel)
            except (ReolinkError, OSError, TimeoutError, ValueError, AttributeError):
                pass
            updated = Catalog(coordinator, channel).build()
        coordinator.async_set_updated_data(coordinator.host)
        if not button and (key not in updated or updated[key].info["value"] != value):
            raise ControlError("not_confirmed")
        return [control.info for control in updated.values()]
