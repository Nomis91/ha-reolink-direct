"""Recording boundaries and privacy without a camera."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from runpy import run_path
from types import SimpleNamespace
import unittest

archive = run_path(str(Path(__file__).parents[1] / "custom_components/reolink_direct/archive.py"))


class ArchiveTests(unittest.IsolatedAsyncioTestCase):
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
