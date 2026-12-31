"""An optional Home Assistant history index, restricted to the requested channel."""
from datetime import datetime, timezone
from pathlib import Path
from runpy import run_path
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, AsyncMock

recorded = run_path(str(Path(__file__).parents[1] / "custom_components/reolink_direct/recorded_events.py"))
STAMP = 1735689600


def state(seconds, value="on", **attributes):
    return SimpleNamespace(last_changed=datetime.fromtimestamp(STAMP+seconds, timezone.utc),
                           state=value, attributes=attributes)


class RecorderTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.result = {"until":STAMP+3600, "events":[(STAMP+9, "motion", "camera")],
                       "has_index":False, "truncated":False, "index_source":None}
        self.registry = Mock()
        self.registry.async_get_entity_id.side_effect = lambda d, domain, uid: {
            "test_2_motion":"binary_sensor.renamed", "test_2_people":"binary_sensor.door",
        }.get(uid)
        self.job = AsyncMock(side_effect=lambda fn,*a:fn(*a))
        self.search = Mock(return_value={
            "binary_sensor.other":[state(15)],
            "binary_sensor.renamed":[state(-1), state(9), state(11,"off"), state(14),state(3600)],
            "binary_sensor.door":[state(16,calculation_source="combined",active_source="local"),
                                  state(17,calculation_source="combined",camera_event=True)]})

    async def merge(self):
        await recorded["merge_history"](self.result, STAMP, self.registry, "test", 2,
                                        self.job, self.search, False)

    async def test_real_changes_and_origin_only(self):
        await self.merge()
        self.assertEqual(self.result["events"],[(STAMP+9,"motion","camera"), (STAMP+14,"motion","recorder"),
                                               (STAMP+17,"people","recorder")])
        self.assertEqual(self.result["index_source"], "recorder")
        self.assertFalse(self.result["has_index"])
        self.assertFalse(self.search.call_args.kwargs["include_start_time_state"])
        self.assertEqual(set(self.search.call_args.kwargs["entity_ids"]),{"binary_sensor.renamed","binary_sensor.door"})

    async def test_never_query_all_entities_or_replace_camera_index(self):
        self.result["has_index"]=True
        await self.merge()
        self.result["has_index"]=False
        self.registry.async_get_entity_id.side_effect=lambda *_:None
        await self.merge()
        self.job.assert_not_awaited()

    async def test_history_timeout_preserves_markers(self):
        self.job.side_effect=TimeoutError()
        await self.merge()
        self.assertEqual(self.result["events"], [(STAMP+9,"motion","camera")])
        self.assertEqual(self.result["history_status"], "failed")

    async def test_bounded_and_no_replay_of_local_argus_detection(self):
        self.search.return_value["binary_sensor.renamed"]=[state(i) for i in range(510)]
        await self.merge()
        self.assertTrue(self.result["truncated"])
        self.assertEqual(len(self.result["events"]),500)
        self.assertNotIn((STAMP+16,"people","recorder"),self.result["events"])
