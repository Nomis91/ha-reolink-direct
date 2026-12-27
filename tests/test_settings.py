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
        modules["panel_test"].DOMAIN = "reolink_direct"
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
            runtime_data=SimpleNamespace(host=SimpleNamespace(channels=[0], rtsp_enabled=False)),
        )
        self.old = self.module.current_audio(self.entry.options)
        self.hass.config_entries.async_update_entry.side_effect = lambda entry, options: setattr(entry, "options", options)

    def test_existing_settings_and_renamed_entities(self):
        def entity(channel, suffix, name, platform="reolink_direct"):
            return SimpleNamespace(
                platform=platform, domain="number", entity_id="number."+name, disabled_by=None,
                unique_id=f"device_{channel}_{suffix}",
            )
        self.module.er.async_entries_for_config_entry.return_value = [
            entity(1, "people_interval", "test"),
            entity(10, "people_interval", "other_channel"),
            entity(1, "sensitivity", "another_platform", "other"),
        ]
        data = self.module.snapshot(self.hass, self.entry, 1)
        self.assertEqual([item["id"] for item in data["controls"]], ["number.test"])
        self.assertNotIn("do-not-export", str(data))
        self.assertNotIn("room_metadata", data["audio"])
        self.assertFalse(data["audio"]["listen"])
        self.assertTrue(data["audio"]["speech"])
        self.assertEqual(data["audio"]["words"], "hilfe")
        self.hass.config_entries.async_update_entry.assert_not_called()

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
