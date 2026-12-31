"""Card permissions, snapshot provenance, power gates and bounded camera movements."""
import asyncio
from pathlib import Path
import sys
from types import ModuleType, SimpleNamespace
import unittest
from unittest.mock import AsyncMock, Mock, patch

ROOT = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"
package = ModuleType("card_test")
package.__path__ = [str(ROOT)]
package.DOMAIN = "reolink_direct"
registry = SimpleNamespace(async_get=lambda hass: hass.registry)
ws = SimpleNamespace(websocket_command=lambda schema: lambda fn: fn, async_response=lambda fn: fn)
vol = SimpleNamespace(Required=lambda key: key, Optional=lambda key, **kw: key,
                      All=Mock(), Length=Mock(), In=Mock())
with patch.dict(sys.modules, {
    "card_test": package, "voluptuous": vol,
    "homeassistant.components": SimpleNamespace(websocket_api=ws),
    "homeassistant.helpers": SimpleNamespace(entity_registry=registry),
    "homeassistant.auth.permissions.const": SimpleNamespace(POLICY_CONTROL="control", POLICY_READ="read"),
    "card_test.protection": SimpleNamespace(
        protected_preview=AsyncMock(return_value=("thumbnail", (640,480))),
        protection=lambda entry, ch: {"revision":""},
        configured_masks=lambda entry, ch: entry.options.get("masks", [])),
}):
    from card_test import card_motion, dashboard


class CardTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.host = SimpleNamespace(
            supported=lambda ch, cap: cap in {"pan", "tilt", "ptz_preset_basic", "ptz_guard"},
            set_ptz_command=AsyncMock(), set_ptz_guard=AsyncMock(), ptz_presets=lambda ch: {"Desk": 3},
            rtsp_enabled=True, ai_supported_types=lambda ch: ["people"], ai_detected=lambda kind, ch: True,
        )
        self.entry = SimpleNamespace(state=SimpleNamespace(value="loaded"), data={}, options={}, title="Door", unique_id="private")
        self.co = self.entry.runtime_data = SimpleNamespace(
            host=self.host, config_entry=self.entry, battery_live={}, last_update_success=True)
        self.scanner = SimpleNamespace(coordinator=self.co, channel=0, closed=False)
        self.co.scanners = {0: self.scanner}

        async def frame(local, read_events, stream):
            self.assertEqual(stream, "sub")
            return b"image", [[0, 94, .2, .2, .4, .6, .3], [0, 81, .7, .2, .9, .8, .8]], read_events()

        self.scanner.annotated_frame = AsyncMock(side_effect=frame)
        self.hass = SimpleNamespace(
            registry=SimpleNamespace(async_get_entity_id=lambda domain, platform, key: "camera." + key.split("_", 2)[2]),
            config_entries=SimpleNamespace(async_entries=lambda _: [self.entry]),
            states=SimpleNamespace(get=lambda entity: True),
            async_add_executor_job=AsyncMock(side_effect=lambda fn,*args:fn(*args)))
        self.permissions = {("camera.sub", "read")}
        self.conn = SimpleNamespace(send_result=Mock(), send_error=Mock(),
            user=SimpleNamespace(permissions=SimpleNamespace(check_entity=lambda entity, policy: (entity, policy) in self.permissions)))

    async def command(self, action, entity="camera.sub", **kw):
        self.conn.send_result.reset_mock()
        self.conn.send_error.reset_mock()
        await dashboard.card_command(self.hass, self.conn, dict(id=1, action=action, entity=entity, annotated=True, **kw))
        if self.conn.send_error.called:
            return self.conn.send_error.call_args.args[1]
        return self.conn.send_result.call_args.args[1]

    async def test_access_by_real_entity_and_separate_control(self):
        rows = await self.command("list")
        self.assertEqual([x["entity"] for x in rows], ["camera.sub"])
        self.assertNotIn("private", str(rows))
        self.assertEqual(rows[0]["controls"], {})
        self.assertEqual(await self.command("frame", "camera.main"), "denied")
        self.scanner.annotated_frame.assert_not_called()
        self.assertEqual(await self.command("start", handle="a", command="Left"), "denied")
        self.host.set_ptz_command.assert_not_called()
        self.permissions.add(("camera.sub","control"))
        self.assertIn("Left", (await self.command("status"))["controls"]["moves"])
        self.host.supported = lambda ch, cap: False
        self.assertEqual((await self.command("status"))["controls"], {})
        self.assertEqual(await self.command("start", handle="a", command="Left"), "unsupported")

    async def test_protected_cards_do_not_autoplay_unmasked_streams(self):
        self.entry.options["masks"] = [[0, 0, 500, 500]]
        status = await self.command("status")
        self.assertTrue(status["masked"])
        self.assertIsNone(status["live"])

    async def test_exclusion_and_camera_class_do_not_invent_coordinates(self):
        region = {"enabled": True, "points": [[0,0],[.5,0],[.5,1],[0,1]], "classes":[0]}
        self.entry.data = {"local_exclusions": {"0":{"regions":[region]}}}
        data = await self.command("frame")
        self.assertEqual(data["boxes"], [[0, 81, .7, .2, .9, .8]])
        self.assertEqual(data["native"], {"people":True})
        self.assertEqual(data["native_boxes"], [])
        self.assertEqual(data["picture"], "thumbnail")

    async def test_battery_feed_uses_policy_and_separate_feed_access(self):
        live = SimpleNamespace(active=False, depleted=False, limit=30, power=("battery", "discharging", 20))
        self.co.battery_live[0] = live
        self.assertIsNone((await self.command("status"))["live"])
        self.assertEqual(await self.command("frame"), "reserve")
        self.scanner.annotated_frame.assert_not_called()
        live.power = ("adapter", "charging", 70)
        live.active = True
        self.assertIsNone((await self.command("status"))["live"])
        self.permissions.add(("camera.battery_feed", "read"))
        self.assertEqual((await self.command("status"))["live"], "camera.battery_feed")

    async def test_owner_release_stop_and_invalid_command(self):
        mover = card_motion.Movement(self.host, 0)
        owner = object()
        await mover.start(owner,"a","Left")
        mover.stop(object(),"a")
        self.assertFalse(mover.release.is_set())
        with self.assertRaisesRegex(ValueError, "busy"):
            await mover.start(owner,"b","Up")
        mover.stop(owner,"a")
        await mover.close()
        self.assertEqual([call.kwargs["command"] for call in self.host.set_ptz_command.await_args_list], ["Left","Stop"])
        self.assertEqual(mover.generation,2)
        with self.assertRaisesRegex(ValueError, "unsupported"):
            await mover.start(owner,"a","Auto")
        with self.assertRaisesRegex(ValueError, "unsupported"):
            await mover.start(owner,"a","preset","Other")
        await mover.start(owner,"a","preset","Desk")
        self.host.set_ptz_command.assert_awaited_with(0,preset="Desk")
        await mover.start(owner,"a","home")
        self.host.set_ptz_guard.assert_awaited_with(0,command="toPos")

    async def test_disconnected_client_and_stop_retry(self):
        mover = card_motion.Movement(self.host, 0)
        self.host.set_ptz_command.side_effect = [None, TimeoutError(), None]
        with patch.object(card_motion,"MAX_HOLD",.025):
            await mover.start(object(),"b","Up")
            await asyncio.wait_for(mover.task, 1)
        self.assertEqual([call.kwargs["command"] for call in self.host.set_ptz_command.await_args_list], ["Up","Stop","Stop"])
        self.assertIsNone(mover.owner)

    async def test_in_flight_move_invalidates_result(self):
        async def shift(*args):
            self.scanner.card_motion.generation += 1
            return "thumbnail", (640, 480)
        with patch.object(dashboard, "protected_preview", side_effect=shift):
            self.assertEqual(await self.command("frame"), "moved")
