"""Direct capability tests, without a Home Assistant state machine or entity registry."""
import asyncio
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import sys
from types import ModuleType, SimpleNamespace
import unittest
from unittest.mock import AsyncMock, Mock, patch

path = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct/camera_controls.py"
spec = spec_from_file_location("camera_control_test", path)
camera = module_from_spec(spec)
errors = ModuleType("reolink_aio.exceptions")
errors.ReolinkError = type("ReolinkError", (Exception,), {})
with patch.dict(sys.modules, {"camera_control_test":camera, "reolink_aio.exceptions":errors}):
    spec.loader.exec_module(camera)


class Host:
    channels = [0, 1]

    def __init__(self):
        self.features = {
            0: {"PIR", "PIR_sensitivity"},
            1: {"ptz_guard","auto_track","ptz_callibrate","volume","ai_people",
                "ai_sensitivity","ai_delay","md_sensitivity","recording","post_rec_time"},
        }
        self._ai_alarm_settings = {1:{"people":{"sensitivity":0,"stay_time":0}}}
        self.pir_state = False
        self.baichuan = SimpleNamespace(
            supported=lambda ch,feature: ch == 1 and feature in ("ai_cry","privacy_mode"),
            privacy_mode=lambda ch:False,
            cry_sensitivity=lambda ch:5,
            set_cry_detection=AsyncMock(),set_privacy_mode=AsyncMock(),
        )
        self.set_ptz_guard=AsyncMock()
        self.ptz_callibrate=AsyncMock()
        self.set_auto_tracking=AsyncMock()
        self.set_volume=AsyncMock()
        self.set_ai_sensitivity=AsyncMock()
        self.set_ai_delay=AsyncMock()
        self.set_md_sensitivity=AsyncMock()
        self.set_recording=AsyncMock()
        self.set_post_recording_time=AsyncMock()
        self.set_pir=AsyncMock(side_effect=self.write_pir)
        self.get_state=AsyncMock()
        self.reboot=AsyncMock()

    def write_pir(self,ch,enable=None,sensitivity=None):
        self.pir_state=enable

    def supported(self,ch,feature):
        return feature in self.features.get(ch, set())

    def camera_model(self,ch):
        return ["Argus 3 Pro","E1 Zoom"][ch]

    def pir_enabled(self,ch):
        return self.pir_state

    def pir_sensitivity(self,ch):
        return 81

    def md_sensitivity(self,ch):
        return 22

    def ai_sensitivity(self,ch,kind):
        return self._ai_alarm_settings[ch][kind]["sensitivity"]

    def ai_delay(self,ch,kind):
        return self._ai_alarm_settings[ch][kind]["stay_time"]

    def ptz_guard_enabled(self,ch):
        return False

    def ptz_guard_time(self,ch):
        return 60

    def auto_track_enabled(self,ch):
        return True

    def volume(self,ch):
        return 86

    def recording_enabled(self,ch):
        return False

    def post_recording_time(self,ch):
        return "15s"

    def post_recording_time_list(self,ch):
        return ["15s","30s"]


class CameraControls(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.host = Host()
        self.coordinator = SimpleNamespace(
            host=self.host,scanners={0:SimpleNamespace(interval=180),1:SimpleNamespace(interval=0)},
            config_entry=SimpleNamespace(options={"words":["hilfe"]}),
            control_lock=asyncio.Lock(),async_set_updated_data=Mock(),
            hass=SimpleNamespace(config_entries=Mock()),
        )
        self.coordinator.config_entry.runtime_data = self.coordinator

    def items(self,ch):
        return {v["key"]:v for v in camera.describe(self.coordinator,ch)}

    async def test_real_capabilities_per_channel_and_zero_values(self):
        a,b=self.items(0),self.items(1)
        self.assertTrue({"pir","sensitivity","people_interval"}<=a.keys())
        self.assertFalse({"baby","guard","tracking","calibrate","volume","ai_people"} & a.keys())
        self.assertTrue({"baby","guard","guard_here","tracking","calibrate","volume","ai_people",
                         "delay_people","privacy","recording","post_record"}<=b.keys())
        self.assertNotIn("pir",b)
        self.assertEqual(b["ai_people"]["value"],0)
        self.assertEqual(b["delay_people"]["value"],0)
        self.assertEqual(b["baby"]["max"],5)
        self.assertEqual(b["post_record"]["options"],["15s","30s"])
        self.assertFalse(any("entity_id" in v or "id" in v for v in b.values()))
        self.host.get_state.assert_not_awaited()
        self.host.set_ptz_guard.assert_not_awaited()
        self.host.baichuan.set_cry_detection.assert_not_awaited()
        self.host._ai_alarm_settings.clear()
        self.assertNotIn("ai_people",self.items(1))
        self.assertNotIn("delay_people",self.items(1))

    async def test_direct_write_and_forged_requests(self):
        for key,value,expected in [("reboot",True,None),("volume",72,86),("sensitivity",-1,81),
                                   ("pir",1,False),("pir",True,True),("host",True,None)]:
            with self.assertRaises(camera.ControlError):
                await camera.change(self.coordinator,0,key,value,expected,False)
        self.host.set_pir.assert_not_awaited()
        self.host.reboot.assert_not_awaited()
        rows=await camera.change(self.coordinator,0,"pir",True,False,False)
        self.host.set_pir.assert_awaited_once_with(0,True)
        self.assertIs(next(c["value"] for c in rows if c["key"]=="pir"),True)

    async def test_confirmation_and_stale_device(self):
        with self.assertRaises(camera.ControlError):
            await camera.change(self.coordinator,1,"guard_here",True,None,False)
        self.host.set_ptz_guard.assert_not_awaited()
        await camera.change(self.coordinator,1,"guard_here",True,None,True)
        self.host.set_ptz_guard.assert_awaited_once_with(1,command="setPos")
        self.coordinator.config_entry.runtime_data=object()
        with self.assertRaises(camera.ControlError):
            await camera.change(self.coordinator,0,"pir",True,False,False)
        self.host.set_pir.assert_not_awaited()

    async def test_firmware_and_writable_fields_required(self):
        self.host.volume=lambda ch:None
        self.host.set_auto_tracking=None
        self.host.baichuan.cry_sensitivity=lambda ch:None
        data=self.items(1)
        self.assertNotIn("volume",data)
        self.assertNotIn("tracking",data)
        self.assertNotIn("baby",data)
        self.host.features[1].clear()
        self.assertNotIn("guard",self.items(1))

    async def test_reject_outdated_options(self):
        with self.assertRaises(camera.ControlError):
            await camera.change(self.coordinator,1,"post_record","90s","15s",False)
        self.host.set_post_recording_time.assert_not_awaited()
        with self.assertRaises(camera.ControlError):
            await camera.change(self.coordinator,1,"volume",75,86,False)
        self.host.set_volume.assert_awaited_once_with(1,volume=75)

    async def test_mode_persists_only_for_selected_channel(self):
        scanner = self.coordinator.scanners[0]
        scanner.auto_interval = True
        scanner.effective_interval = 200
        scanner.configure = Mock()
        self.coordinator.async_update_listeners = Mock()
        await camera.change(self.coordinator, 0, "scan_mode", "manual", "automatic", False)
        self.assertFalse(scanner.auto_interval)
        scanner.configure.assert_called_once_with(180)
        opts = self.coordinator.hass.config_entries.async_update_entry.call_args.kwargs["options"]
        self.assertEqual(opts, {"words":["hilfe"], "scan_modes":{"0":"manual"}})
        self.assertEqual(self.coordinator.scanners[1].interval, 0)
        self.coordinator.async_update_listeners.assert_called_once()
        with self.assertRaises(camera.ControlError):
            await camera.change(self.coordinator, 0, "scan_mode", "automatic", "automatic", False)

    async def test_interval_without_registered_number(self):
        scanner=self.coordinator.scanners[0]
        scanner.configure=lambda seconds:setattr(scanner,"interval",seconds)
        await camera.change(self.coordinator,0,"people_interval",300,180,False)
        self.assertEqual(scanner.interval,300)
        self.assertEqual(self.coordinator.scanners[1].interval,0)
        opts=self.coordinator.hass.config_entries.async_update_entry.call_args.kwargs["options"]
        self.assertEqual(opts,{"words":["hilfe"],"scan_intervals":{"0":300}})

    async def test_confirmation_is_checked_by_server_even_for_switches(self):
        for key in ("recording", "privacy"):
            with self.assertRaises(camera.ControlError):
                await camera.change(self.coordinator,1,key,True,False,False)
        self.host.set_recording.assert_not_awaited()
        self.host.baichuan.set_privacy_mode.assert_not_awaited()
        self.host.baichuan.privacy_mode=lambda ch:True
        self.assertEqual(set(self.items(1)),{"privacy"})

    async def test_non_numeric_and_disabled_sources(self):
        for invalid in [True, -10, 0.5, 120, "1", None]:
            with self.assertRaises(camera.ControlError):
                await camera.change(self.coordinator,1,"baby",invalid,5,False)
        self.host.baichuan.set_cry_detection.assert_not_awaited()
        self.host.baichuan.cry_sensitivity=lambda ch:None
        self.host.recording_enabled=lambda ch:None
        self.assertNotIn("baby",self.items(1))
        self.assertNotIn("recording",self.items(1))

    async def test_concurrent_clicks_sent_once_and_correct_channel(self):
        results=await asyncio.gather(
            *(camera.change(self.coordinator,0,"pir",True,False,False) for _ in range(2)),
            return_exceptions=True,
        )
        self.assertEqual(sum(isinstance(value,camera.ControlError) for value in results),1)
        self.host.set_pir.assert_awaited_once_with(0,True)

    async def test_direct_ai_and_baichuan_writes(self):
        def set_value(channel, value, ai_type):
            self.host._ai_alarm_settings[channel][ai_type]["sensitivity"]=value

        self.host.set_ai_sensitivity.side_effect=set_value
        await camera.change(self.coordinator,1,"ai_people",38,0,False)
        self.host.set_ai_sensitivity.assert_awaited_once_with(1,38,ai_type="people")
        self.host.baichuan.set_cry_detection.side_effect=lambda channel,value:setattr(
            self.host.baichuan,"cry_sensitivity",lambda ch:value
        )
        await camera.change(self.coordinator,1,"baby",4,5,False)
        self.host.baichuan.set_cry_detection.assert_awaited_once_with(1,4)

    async def test_metadata_is_read_only_and_host_actions_are_scoped(self):
        self.host.features[None]={"reboot"}
        self.assertNotIn("reboot",self.items(1))
        self.host.channels=[1]
        self.assertIn("reboot",self.items(1))
        with self.assertRaises(camera.ControlError):
            await camera.change(self.coordinator,1,"model","bad","E1 Zoom",True)
        with self.assertRaises(camera.ControlError):
            await camera.change(self.coordinator,1,"reboot",True,None,False)
        self.host.reboot.assert_not_awaited()

    async def test_image_and_stream_options_are_channel_specific(self):
        self.host.features[1].update({"isp_contrast","dayNight","encoding","dayNightThreshold"})
        self.host.image_contrast=lambda channel:121
        self.host.set_image=AsyncMock()
        self.host.daynight_state=lambda ch:"Auto"
        self.host.set_daynight=AsyncMock()
        self.host.daynight_threshold=lambda ch:47
        self.host.set_daynight_threshold=AsyncMock()
        self.host.frame_rate_list=lambda ch,stream:[10,15] if ch==1 and stream=="main" else []
        self.host.frame_rate=lambda ch,stream:15
        self.host.set_frame_rate=AsyncMock()
        controls=self.items(1)
        self.assertEqual(controls["main_frame_rate"]["options"],["10","15"])
        self.assertNotIn("sub_frame_rate",controls)
        self.assertNotIn("main_frame_rate",self.items(0))
        self.assertEqual(controls["image_contrast"]["max"],255)
        self.assertEqual(controls["mode"]["value"],"Auto")
        self.assertNotIn("flicker",controls)
        with self.assertRaises(camera.ControlError):
            await camera.change(self.coordinator,1,"main_frame_rate","30","15",False)
        self.host.set_frame_rate.assert_not_awaited()
