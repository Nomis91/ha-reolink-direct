"""Integration boundaries without live cameras, network access or real notifications."""
import asyncio
import sys
import unittest
from datetime import UTC, datetime
from importlib import import_module
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from time import time
from types import ModuleType
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock, patch

from PIL import Image

pkg = ModuleType("optest")
pkg.__path__ = [str(Path(__file__).parents[1] / "custom_components/reolink_direct")]
pkg.DOMAIN = "reolink_direct"
dt = NS(now=lambda: datetime(2026, 12, 31, 12, 0, tzinfo=UTC))
with patch.dict(sys.modules, {
    "optest": pkg, "optest.vision": NS(detect=Mock()),
    "homeassistant.components": NS(ffmpeg=NS(get_ffmpeg_manager=lambda _: NS(binary="ffmpeg"))),
    "homeassistant.helpers": NS(issue_registry=NS()),
    "homeassistant.helpers.storage": NS(Store=Mock()),
    "homeassistant.helpers.dispatcher": NS(async_dispatcher_send=Mock()),
    "homeassistant.exceptions": NS(HomeAssistantError=RuntimeError),
    "reolink_aio.exceptions": NS(ReolinkError=OSError),
    "homeassistant.util": NS(dt=dt),
}):
    ops = import_module("optest.operations")
    media = import_module("optest.analysis_media")


async def execute(fn, *args):
    return fn(*args)


def jpeg(exif=None):
    out = BytesIO()
    Image.new("RGB", (240, 160), "white").save(out, "JPEG", exif=exif or b"")
    return out.getvalue()


class OperationsTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.store = NS(async_load=AsyncMock(return_value=None), async_delay_save=Mock(), async_save=AsyncMock())
        ops.Store.return_value = self.store
        entry = NS(data={}, options={}, title="Test", entry_id="test",
                   async_create_background_task=lambda hass, coro, name: asyncio.create_task(coro))
        services = NS(async_services=lambda: {"notify": {"mobile_app_test": {}}}, async_call=AsyncMock())
        hass = NS(data={}, config=NS(media_dirs={}, language="de"), services=services, async_add_executor_job=execute,
                  states=NS(get=lambda _: None, async_entity_ids=lambda _: ["person.test"], is_state=lambda *_: False))
        monitor = NS(status=lambda: {"storage_free": 10, "last_recording": None, "recording_overdue": False})
        coordinator = NS(config_entry=entry, battery_live={}, scanners={}, storage_monitors={0: monitor},
                         timeline=NS(read=lambda c: []), playback_locks={}, media_gate=asyncio.Semaphore(1))
        scanner = NS(hass=hass, coordinator=coordinator, room=NS(key="entry_0"), channel=0,
                     interval=10, busy=False, auto_interval=False, host=NS(), effective_interval=10, plan_frame=None,
                     _model=AsyncMock(return_value=(object(), asyncio.Lock())),
                     positions=[{"type": "person", "image_x_pct": 61, "image_y_pct": 45, "confidence": .62}])
        coordinator.scanners[0] = scanner
        self.op = scanner.operations = ops.Operations(scanner)
        self.cameras = {"entry_0": (entry, 0, scanner)}
        self.call = services.async_call
        await self.op.load()
        self.addAsyncCleanup(self.op.stop)

    async def change(self, command, **values):
        await self.op.change(command, {"revision": self.op.config["revision"], **values}, self.cameras)

    async def save(self, **values):
        await self.change("save", **{**self.op.config, **values})

    async def test_removal_keeps_previous_and_unmapped_channels(self):
        self.op.hass.config_entries = Mock()
        self.op.entry.data = {"host": "camera", "room_channels": [2]}
        ops.remember_channels(self.op.hass, self.op.entry, {0: None, 2: None})
        updated = self.op.hass.config_entries.async_update_entry.call_args.kwargs["data"]
        self.assertEqual(updated["room_channels"], [2, 0])
        self.assertEqual(updated["host"], "camera")
        self.op.entry.data = updated
        ops.remember_channels(self.op.hass, self.op.entry, {0: None})
        self.op.hass.config_entries.async_update_entry.assert_called_once()

    async def test_notifications_automatic_and_explicit_only(self):
        self.op.observed(b"", True, "day")
        self.assertIsNone(self.op.sender)
        await self.save(notify="mobile_app_test", presence="person.test")
        self.op.observed(b"", True, "day")
        self.assertIsNone(self.op.sender)
        await self.save(presence="", quiet_from="11:00", quiet_to="13:00")
        self.op.observed(b"", True, "day")
        self.assertIsNone(self.op.sender)
        await self.save(quiet_to="11:00")
        self.op.observed(b"", False, "day")
        self.assertIsNone(self.op.sender)
        self.op.observed(b"", True, "day")
        await self.op.sender
        self.call.assert_awaited_once()
        domain, target, payload = self.call.await_args.args
        self.assertEqual((domain, target, payload["message"]), ("notify", "mobile_app_test", "Person"))
        self.assertEqual(set(payload["data"]), {"url", "clickAction", "tag"})
        self.assertIn("?at=", payload["data"]["url"])

    async def test_masked_clip_falls_back_to_masked_picture(self):
        await self.save(notify="mobile_app_test", media="clip")
        self.op.entry.options = {"protection": {"0": {"revision": "new", "masks": [[0, 0, 1000, 1000]]}}}
        self.op.playback = AsyncMock()
        with TemporaryDirectory() as root:
            self.op.root = root
            self.op.observed(jpeg(), True, "day")
            await self.op.sender
            self.op.playback.assert_not_awaited()
            payload = self.call.await_args.args[2]["data"]
            self.assertNotIn("video", payload)
            path = Path(root) / payload["image"].removeprefix("/media/local/")
            with Image.open(path) as image:
                self.assertLess(max(image.getpixel((140, 70))), 60)
            await self.save(notify="")
            self.assertFalse(path.exists())

    async def test_reject_concurrent_edit_and_stale_vote(self):
        stale = dict(self.op.config)
        await self.save(profile="eco")
        with self.assertRaisesRegex(ValueError, "conflict"):
            await self.op.change("save", stale, self.cameras)
        self.op.observed(b"", True, "day")
        vote = {"id": self.op.sample["id"], "index": 0, "verdict": "false"}
        await self.change("feedback", **vote)
        result = self.op.response(self.cameras)
        self.assertEqual(result["health"][0]["key"], "entry_0")
        self.assertEqual(result["history"]["person/day"]["false"], 1)
        with self.assertRaisesRegex(ValueError, "invalid_feedback"):
            await self.change("feedback", **vote)
        self.op.observed(b"", True, "day")
        with self.assertRaisesRegex(ValueError, "stale_sample"):
            await self.change("feedback", **vote)

    async def test_battery_policy_and_archive_sampling(self):
        await self.save(index=True)
        self.op.coordinator.battery_live[0] = NS(active=False)
        with self.assertRaisesRegex(ValueError, "power"):
            await self.op.playback(int(time()) - 90, 10)
        self.op.coordinator.battery_live[0].active = True
        start = int(time()) - 65
        self.op.playback = AsyncMock(side_effect=[{"files": [[start, start+15]]}, {"mp4": "unused"}])
        with patch.object(ops, "sample_frames", AsyncMock(return_value=[jpeg(), jpeg()])), \
                patch.object(ops, "detect", return_value=[(0, .8, .4, .6)]):
            await self.op.analyze()
        self.assertEqual(self.op.data["cursor"], start+15)
        self.assertEqual([(r["label"], r["end"]-r["start"]) for r in self.op.rows], [("person", 6)])
        self.assertTrue(self.op.rows[0]["thumb"])
        self.op.invalidate()
        self.assertIsNone(self.op.rows[0]["thumb"])
        await self.change("clear")
        self.assertEqual(self.op.rows, [])

    async def test_clear_waits_for_background_work(self):
        await self.save(index=True)
        self.op.worker = asyncio.create_task(asyncio.sleep(60))
        await self.change("clear")
        self.assertTrue(self.op.worker.cancelled())


class MediaTests(unittest.TestCase):
    def test_expiry_and_ownership(self):
        with TemporaryDirectory() as root:
            self.assertIsNone(media.media_file(root, "../other", b"private"))
            media.media_file(root, "first", b"image")
            media.media_file(root, "second", b"image")
            folder = Path(root) / "reolink_direct"
            (folder / "first_user.jpg").touch()
            with patch.object(media, "time", return_value=time()+601):
                media.media_file(root, "first")
            self.assertEqual(len(list(folder.iterdir())), 2)
            self.assertTrue((folder / "first_user.jpg").exists())

    def test_exif_requires_recent_explicit_offset(self):
        exif = Image.Exif()
        exif[34665] = {36867: "2026:12:31 12:00:00", 36881: "+01:00", 37521: "320"}
        stamp = datetime(2026, 12, 31, 11, 0, tzinfo=UTC).timestamp()
        frame = jpeg(exif)
        self.assertAlmostEqual(media.source_time(frame, stamp+1), stamp+.32)
        self.assertIsNone(media.source_time(frame, stamp+62))
        self.assertIsNone(media.source_time(jpeg(), stamp))
        self.assertIsNone(media.source_time(b"invalid", stamp))
