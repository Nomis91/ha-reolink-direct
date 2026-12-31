"""Bounded Baichuan playback by camera channel and time, without client-supplied paths."""
import asyncio
from base64 import b64encode
from contextlib import aclosing
from datetime import datetime
from time import time

MAX_BYTES = 6 * 1024 * 1024


async def read_archive(host, channel, stamp, stream, seconds, binary, fallback_zone):
    """Search one hour or retrieve a bounded fragmented MP4, in camera wall time."""
    if stream not in ("main", "sub") or not 0 <= seconds <= 15 or not 0 < stamp <= time():
        raise ValueError("invalid_range")
    zone = host.timezone() or fallback_zone
    finish = min(stamp + (seconds or 3600), int(time()))
    start = datetime.fromtimestamp(stamp, zone).replace(tzinfo=None)
    end = datetime.fromtimestamp(finish, zone).replace(tzinfo=None)
    if end <= start or (end - start).total_seconds() > (seconds or 3600):
        raise ValueError("invalid_range")
    async with asyncio.timeout(35):
        if not seconds:
            files = await host.baichuan.search_vod_files(channel, start, end, stream)
            ranges = set()
            for item in files:
                left = int(item.start_time.replace(tzinfo=zone).timestamp())
                right = int(item.end_time.replace(tzinfo=zone).timestamp())
                if left < finish and right > max(stamp, left):
                    ranges.add((max(left, stamp), min(right, finish)))
            return {"files": [list(pair) for pair in sorted(ranges)[:500]], "until": finish,
                    "truncated": len(ranges) > 500}

        data = bytearray()
        async with aclosing(host.baichuan.stream_mp4(channel, start, end, stream, binary)) as parts:
            async for part in parts:
                if len(data) + len(part) > MAX_BYTES:
                    raise ValueError("clip_too_large")
                data.extend(part)
        if not data:
            raise ValueError("empty_clip")
        return {"mp4": b64encode(data).decode("ascii"), "end": finish}
