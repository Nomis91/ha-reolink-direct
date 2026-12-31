"""Recording boundaries and privacy without a camera."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from runpy import run_path
from types import SimpleNamespace
import unittest

archive = run_path(str(Path(__file__).parents[1] / "custom_components/reolink_direct/archive.py"))


class ArchiveTests(unittest.IsolatedAsyncioTestCase):
    async def test_firmware_capabilities_and_file_events(self):
        import sys
        from enum import IntFlag
        from unittest.mock import AsyncMock, patch

        class Trigger(IntFlag):
            NONE = 0
            MOTION = 1
            PERSON = 2
            TIMER = 4
        stamp = 1735689600
        start = datetime.fromtimestamp(stamp, timezone.utc)
        clips = [SimpleNamespace(start_time=start+timedelta(seconds=delay),
                                 end_time=start+timedelta(seconds=delay+30), triggers=flags)
                 for delay, flags in ((-10, Trigger.PERSON), (30, Trigger.TIMER),
                                      (70, Trigger.MOTION|Trigger.PERSON))]
        bc = SimpleNamespace(search_vod_files=AsyncMock(return_value=clips),
                             search_vod_type=AsyncMock(side_effect=TimeoutError))
        host = SimpleNamespace(timezone=lambda:timezone.utc, baichuan=bc, supported=lambda *_:False)
        async def read():
            return await archive["read_archive"](host, 0, stamp, "sub", 0, "", timezone.utc, [])
        with patch.dict(sys.modules, {"reolink_aio.typings":SimpleNamespace(VOD_trigger=Trigger),
                                      "reolink_aio.exceptions":SimpleNamespace(ReolinkError=OSError)}):
            data = await read()
            bc.search_vod_type.assert_not_awaited()
            self.assertEqual(data["index_status"], "unsupported")
            self.assertEqual(data["events"], [(stamp+70,"motion","file_flags"),(stamp+70,"people","file_flags")])
            self.assertFalse(data["has_index"])
            host.supported = lambda *_:True
            self.assertEqual((await read())["index_status"], "timeout")
            bc.search_vod_type.side_effect = None
            bc.search_vod_type.return_value = ({}, {Trigger.PERSON:[clips[2]]})
            data = await read()
            self.assertTrue(data["has_index"])
            self.assertEqual(data["events"], [(stamp+70,"people","index")])
            bc.search_vod_type.return_value = ({}, {})
            self.assertEqual((await read())["events"], [])

    async def test_markers(self):
        events = archive["markers"]([{"at":"2025-01-01T00:00:02+00:00", "kind":"people",
            "state":"on","source":"push"}, {"at":"2025-01-01T00:00:03+00:00","kind":"people",
            "state":"off","source":"push"}], 1735689600, 1735689610)
        self.assertEqual(events, [[1735689602, "people", "camera"]])
    async def test_local_time_and_gaps(self):
        zone = timezone(timedelta(hours=2))
        start = datetime(2024, 12, 31, 23, 59, 52, tzinfo=zone)
        stamp = int(start.timestamp())
        calls = []

        async def search(channel, left, right, stream):
            calls.append((channel, left, right, stream))
            return [SimpleNamespace(start_time=start, end_time=start+timedelta(seconds=30))]

        async def stream_mp4(*args):
            calls.append(args)
            yield b"abc"
            yield b"def"

        host = SimpleNamespace(timezone=lambda: zone, baichuan=SimpleNamespace(
            search_vod_files=search, stream_mp4=stream_mp4))
        result = await archive["read_archive"](host, 2, stamp, "sub", 0, "ffmpeg", zone)
        self.assertEqual(result["files"], [[stamp, stamp+30]])
        self.assertEqual(calls[0][1], start.replace(tzinfo=None))
        clip = await archive["read_archive"](host, 2, stamp, "sub", 15, "ffmpeg", zone)
        self.assertEqual(clip["mp4"], "YWJjZGVm")
        self.assertEqual(calls[-1][2], datetime(2025, 1, 1, 0, 0, 7))

    async def test_cap_and_cleanup(self):
        closed = []
        async def stream(*args):
            try:
                yield b"a" * (archive["MAX_BYTES"]+1)
            finally:
                closed.append(True)
        host = SimpleNamespace(timezone=lambda: timezone.utc, baichuan=SimpleNamespace(stream_mp4=stream))
        with self.assertRaises(ValueError):
            await archive["read_archive"](host, 0, 1700000000, "main", 5, "ffmpeg", timezone.utc)
        self.assertEqual(closed, [True])

    async def test_invalid_request(self):
        for stream, length in [("main", 100), ("invalid", 5), ("sub", -1)]:
            with self.assertRaises(ValueError):
                await archive["read_archive"](None, 0, 1700000000, stream, length, "ffmpeg", timezone.utc)
