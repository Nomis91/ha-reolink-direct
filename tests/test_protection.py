"""Camera-side metadata and fail-closed image handling."""
from base64 import b64decode
from io import BytesIO
from pathlib import Path
from runpy import run_path
from types import SimpleNamespace
import unittest
from unittest.mock import AsyncMock

from PIL import Image

ROOT = Path(__file__).parents[1] / "custom_components/reolink_direct"
guard = run_path(str(ROOT / "protection.py"))


def white(size=(1040, 528)):
    out = BytesIO()
    Image.new("RGB", size, "white").save(out, "JPEG")
    return out.getvalue()


class MaskTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.entry = SimpleNamespace(options={})
        self.hass = SimpleNamespace(async_add_executor_job=AsyncMock(side_effect=lambda fn,*a:fn(*a)))
        self.options = {"masks": [[100, 100, 500, 500]], "revision": "a",
                        "mode": "off", "continuous": 15, "event": 1440}
        self.entry.options = {"protection": {"0": self.options}}

    async def test_resized_preview_and_full_feed_are_masked_per_channel(self):
        for size in [(1040, 528), (337, 597)]:
            jpeg = white(size)
            result, resolution = await guard["protected_preview"](self.hass, self.entry, 0, jpeg, 320)
            self.assertEqual(resolution, size)
            original = await guard["protected_image"](self.hass, self.entry, 1, jpeg)
            self.assertIs(original, jpeg)
            feed = await guard["protected_image"](self.hass, self.entry, 0, jpeg)
            for image in (b64decode(result), feed):
                with Image.open(BytesIO(image)) as im:
                    self.assertLess(max(im.getpixel((im.width//4, im.height//4))), 5)
                    self.assertGreater(min(im.getpixel((im.width*3//4, im.height//4))), 250)

    async def test_draft_cannot_remove_saved_masks_and_does_not_save(self):
        result, _ = await guard["protected_preview"](self.hass, self.entry, 0, white(), 480,
                                                       [[500, 500, 1000, 1000]])
        with Image.open(BytesIO(b64decode(result))) as im:
            for n in (1, 3):
                self.assertLess(max(im.getpixel((n*im.width//4, n*im.height//4))), 5)
        self.assertEqual(len(self.options["masks"]), 1)

    async def test_invalid_or_changed_mask_never_returns_original(self):
        for invalid in [None, [[0, 0, 0, 100]], [[-1, 0, 20, 40]], [[0, 0, 1, 1001]],
                        [[0, 0, 1, True]], [[0,0,1,1]]*17]:
            self.options["masks"] = invalid
            with self.assertRaises(ValueError):
                await guard["protected_image"](self.hass, self.entry, 0, white())
        self.options["masks"] = [[0, 0, 1, 1]]
        with self.assertRaises(OSError):
            await guard["protected_image"](self.hass, self.entry, 0, b"bad")
        def changed(fn, *args):
            self.options["masks"] = [[0, 0, 500, 500]]
            return fn(*args)
        self.hass.async_add_executor_job.side_effect = changed
        with self.assertRaises(ValueError):
            await guard["protected_preview"](self.hass, self.entry, 0, white(), 480)

    async def test_channel_revision_and_threshold_validation(self):
        update = guard["save_protection"]
        from unittest.mock import Mock
        self.hass.config_entries = Mock()
        for change in ({"mode": "bad"}, {"event": 0}, {"continuous": 10081}, {"event": True}, {"revision": "old"}):
            with self.assertRaises(ValueError):
                update(self.hass, self.entry, 0, {**self.options, **change})
        self.hass.config_entries.async_update_entry.assert_not_called()
        update(self.hass, self.entry, 0, {**self.options, "mode":"event"})
        data = self.hass.config_entries.async_update_entry.call_args.kwargs["options"]["protection"]["0"]
        self.assertEqual(data["mode"], "event")
        self.assertNotEqual(data["revision"], "a")
