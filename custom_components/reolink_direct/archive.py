"""Bounded Baichuan playback by camera channel and time, without client-supplied paths."""
import asyncio
from base64 import b64encode
from contextlib import aclosing
from datetime import datetime
from time import time

MAX_BYTES = 6 * 1024 * 1024


def markers(history, stamp, finish):
    """Only positive observations from the bounded per-camera log."""
    found = set()
    for row in history:
        kind = row.get("kind")
        if kind not in ("people", "vehicle", "dog_cat", "animal", "motion", "car", "dog", "cat", "person", "truck", "bus"):
            continue
        if row.get("state") not in ("on", "confirmed", "detected") or row.get("count") == 0:
            continue
        at = int(datetime.fromisoformat(row["at"]).timestamp())
        if stamp <= at < finish:
            group = ("people" if kind in ("person", "people") else "motion" if kind == "motion"
                     else "animal" if kind in ("animal", "dog", "cat", "dog_cat") else "vehicle")
            found.add((at, group, "local" if row["source"] == "local_image" else "camera"))
    return [list(point) for point in sorted(found)]


async def camera_events(host, channel, start, end, zone, stream):
    from reolink_aio.typings import VOD_trigger
    from reolink_aio.exceptions import ReolinkError

    try:
        async with asyncio.timeout(7):
            _, groups = await host.baichuan.search_vod_type(channel, start, end, stream)
            return [(int(item.start_time.replace(tzinfo=zone).timestamp()), kind, "index")
                    for flag, kind in (("PERSON", "people"), ("ANIMAL", "animal"),
                                       ("MOTION", "motion"), ("VEHICLE", "vehicle"))
                    for item in groups.get(getattr(VOD_trigger, flag, None), ())]
    except (TimeoutError, ReolinkError, OSError, AttributeError, NotImplementedError, ValueError):
        return None


async def read_archive(host, channel, stamp, stream, seconds, binary, fallback_zone, history=None):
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
            index = await camera_events(host, channel, start, end, zone, stream) if history is not None else None
            points = {tuple(p) for p in markers(history or (), stamp, finish)}
            points.update(p for p in index or () if stamp <= p[0] < finish)
            return {"events": sorted(points)[:500], "has_index": index is not None,
                    "files": [list(pair) for pair in sorted(ranges)[:500]], "until": finish,
                    "truncated": len(ranges) > 500 or len(points) > 500}

        data = bytearray()
        async with aclosing(host.baichuan.stream_mp4(channel, start, end, stream, binary)) as parts:
            async for part in parts:
                if len(data) + len(part) > MAX_BYTES:
                    raise ValueError("clip_too_large")
                data.extend(part)
        if not data:
            raise ValueError("empty_clip")
        return {"mp4": b64encode(data).decode("ascii"), "end": finish}
