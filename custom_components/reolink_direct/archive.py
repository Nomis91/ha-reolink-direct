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


async def camera_events(host, channel, start, end, zone, stream, files):
    """Only firmware with replayVersion bit 1 implements the alarm search (272/273)."""
    from reolink_aio.exceptions import ReolinkError
    from reolink_aio.typings import VOD_trigger

    flags = (("PERSON", "people"), ("ANIMAL", "animal"),
             ("MOTION", "motion"), ("VEHICLE", "vehicle"))
    status = "unsupported"
    if host.supported(None, "replay_trigger"):
        try:
            async with asyncio.timeout(7):
                _, groups = await host.baichuan.search_vod_type(channel, start, end, stream)
                return "exact", [(int(item.start_time.replace(tzinfo=zone).timestamp()), kind, "index")
                                 for flag, kind in flags
                                 for item in groups.get(getattr(VOD_trigger, flag, None), ())]
        except (TimeoutError, ReolinkError, OSError, AttributeError, NotImplementedError, ValueError) as err:
            status = "timeout" if isinstance(err, TimeoutError) or "Timeout" in type(err).__name__ else "failed"

    # These flags describe the entire file. Never infer an event from a timer recording.
    points = []
    for item in files:
        try:
            triggers = item.triggers
        except (AttributeError, TypeError, IndexError, ValueError, ReolinkError):
            continue
        if triggers:
            at = int(item.start_time.replace(tzinfo=zone).timestamp())
            points.extend((at, kind, "file_flags") for flag, kind in flags
                          if triggers & getattr(VOD_trigger, flag, VOD_trigger.NONE))
    return status, points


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
            status, index = ("not_requested", [])
            if history is not None:
                status, index = await camera_events(host, channel, start, end, zone, stream, files)
            points = {tuple(p) for p in markers(history or (), stamp, finish)}
            points.update(p for p in index if stamp <= p[0] < finish)
            return {"events": sorted(points)[:500], "has_index": status == "exact", "index_status": status,
                    "index_source": "index" if status == "exact" else "file_flags" if index else None,
                    "replay_version": host.baichuan.api_version("replayVersion")
                    if hasattr(host.baichuan, "api_version") else None,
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
        return {"mp4": b64encode(data).decode("ascii"), "end": finish,
                "has_audio": b"soun" in data.partition(b"mdat")[0]}
