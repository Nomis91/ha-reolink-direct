"""Panel isolation and migration without opening a connection to a camera."""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import sys
from types import ModuleType, SimpleNamespace
import unittest
from unittest.mock import Mock, patch


class PanelTest(unittest.TestCase):
    def setUp(self):
        modules = {name: ModuleType(name) for name in (
            "panel_test", "homeassistant.components.camera", "homeassistant.helpers",
        )}
        sys.path.append(str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"))
        import detection
        modules["panel_test.detection"] = detection
        modules["panel_test"].DOMAIN = "reolink_direct"
        modules["panel_test"].camera_controls = Mock()
        modules["homeassistant.components.camera"].CameraEntityFeature = SimpleNamespace(STREAM=2)
        modules["homeassistant.helpers"].entity_registry = Mock()
        # The test targets entry isolation and persistence below the HA websocket schema.
        modules["voluptuous"] = Mock()
        path = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct/settings.py"
        spec = spec_from_file_location("panel_test.settings", path)
        self.module = module_from_spec(spec)
        with patch.dict(sys.modules, modules):
            spec.loader.exec_module(self.module)
        self.hass = Mock()
        self.hass.states.async_all.return_value = []
        self.module.er.async_entries_for_config_entry.return_value = []
        self.entry = SimpleNamespace(
            entry_id="test", unique_id="device", data={"password": "do-not-export"},
            options={"words": ["hilfe"], "room_metadata": "keep"},
            runtime_data=SimpleNamespace(monitors={},host=SimpleNamespace(channels=[0], rtsp_enabled=False)),
        )
        self.old = self.module.current_audio(self.entry.options)
        self.hass.config_entries.async_update_entry.side_effect = lambda entry, options: setattr(entry, "options", options)

    def test_settings_use_only_the_selected_channel(self):
        controls = self.module.camera_controls
        controls.describe.return_value = [{"key":"pir","type":"switch","value":True}]
        self.entry.runtime_data.host.supported = lambda channel, feature: channel == 0 and feature == "battery"
        data = self.module.snapshot(self.hass, self.entry, 1)
        self.assertFalse(data["battery"])
        controls.describe.assert_called_once_with(self.entry.runtime_data, 1)
        self.module.er.async_entries_for_config_entry.assert_not_called()
        self.assertEqual(data["controls"], controls.describe.return_value)
        self.assertNotIn("do-not-export", str(data))
        self.assertNotIn("room_metadata", data["audio"])
        self.assertFalse(data["audio"]["listen"])
        self.assertTrue(data["audio"]["speech"])
        self.assertEqual(data["audio"]["words"], "hilfe")
        self.hass.config_entries.async_update_entry.assert_not_called()

    def test_sound_class_alone_is_valid_and_disabled_by_default(self):
        for kind in self.module.SOUND_CLASSES:
            self.assertFalse(self.old[kind])
        self.entry.runtime_data.direct_audio = {0: object()}
        values = {**self.old, "listen": True, "speech": False, "call": False,
                  "noise": False, "siren": False, "doorbell": True}
        self.assertIsNone(self.module.save_audio(self.hass, self.entry, values, self.old))
        self.assertTrue(self.hass.config_entries.async_update_entry.call_args.kwargs["options"]["doorbell"])

    def test_unavailable_audio_and_engine(self):
        values = {**self.old, "listen": True}
        self.assertEqual(self.module.save_audio(self.hass, self.entry, values, self.old), "missing_engine")
        values["speech"] = False
        self.assertEqual(self.module.save_audio(self.hass, self.entry, values, self.old), "no_rtsp")
        values["audio_source"] = "camera.unrelated"
        self.assertEqual(self.module.save_audio(self.hass, self.entry, values, self.old), "invalid_source")
        self.hass.config_entries.async_update_entry.assert_not_called()

    def test_preserve_options_and_reject_stale_writes(self):
        values = {**self.old, "words":" Hallo, HALLO , bitte ", "speech":False}
        self.assertIsNone(self.module.save_audio(self.hass, self.entry, values, self.old))
        self.assertEqual(self.entry.options["words"], ["hallo","bitte"])
        self.assertEqual(self.entry.options["room_metadata"], "keep")
        self.assertEqual(self.entry.data, {"password":"do-not-export"})
        self.assertEqual(self.module.save_audio(self.hass, self.entry, self.old, self.old), "conflict")
        self.hass.config_entries.async_update_entry.assert_called_once()
