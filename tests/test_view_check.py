"""Reference lifetime, confirmation and calibration version handling."""
from pathlib import Path
import sys
from types import ModuleType, SimpleNamespace
import unittest
from unittest.mock import AsyncMock, patch

package = ModuleType("alignment_test")
package.__path__ = [str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct")]
with patch.dict(sys.modules, {"alignment_test": package}):
    from alignment_test.view_check import ViewCheck


class ViewCheckTest(unittest.IsolatedAsyncioTestCase):
    async def test_reference_bound_to_channel_exact_image_and_expiry(self):
        check = ViewCheck()
        config = {"points": [[0, 0]]}
        features = {"width": 640, "height": 480, "points": [[12, 12, "ab"]]}
        hass = SimpleNamespace(async_add_executor_job=AsyncMock(return_value=features))
        token = await check.prepare(hass, b"example", SimpleNamespace(), 0)
        options = {"check_view": True, "reference_token": token}
        candidate = check.for_save(None, config, options)
        self.assertEqual(candidate["features"], features)
        self.assertEqual(set(candidate), {"features", "view"})
        with self.assertRaisesRegex(ValueError, "reference_expired"):
            ViewCheck().for_save(None, config, options)
        check.pending[token] = (-1801, candidate)
        with self.assertRaisesRegex(ValueError, "reference_expired"):
            check.for_save(None, config, options)

    async def test_confirm_revision_and_reuse(self):
        reference = {"features": {"points": []}}
        check = ViewCheck(reference)
        room = {"points": [[0, 0]], "name": "Hall"}
        options = {"check_view": True, "room_revision": check.revision, "confirmed": True}
        for change in (None, room):
            with self.assertRaisesRegex(ValueError, "confirm_calibration"):
                check.for_save(room, change, {})
        for old in (room, None):
            with self.assertRaisesRegex(ValueError, "calibration_conflict"):
                check.for_save(old, room, {**options, "room_revision": "stale"})
        self.assertIs(check.for_save(room, {**room, "name": "West"}, options), reference)
        with self.assertRaisesRegex(ValueError, "reference_needed"):
            check.for_save(room, {**room, "points": [[1, 1]]}, options)
        self.assertIsNone(check.for_save(room, room, {**options, "check_view": False}))
        self.assertIsNone(check.for_save(room, None, options))

    async def test_disabled_never_processes_frames(self):
        check = ViewCheck()
        worker = AsyncMock()
        await check.observe(SimpleNamespace(async_add_executor_job=worker), b"image", None, 0)
        worker.assert_not_awaited()
        self.assertFalse(check.status()["enabled"])
        self.assertEqual(check.status()["state"], "unknown")
