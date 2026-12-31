"""Recover camera sensor transitions across restarts without maintaining a private event database."""
import asyncio
from datetime import datetime, timezone
from functools import partial
import logging

_LOGGER = logging.getLogger(__name__)
KINDS = {"motion": "motion", "people": "people", "vehicle": "vehicle",
         "dog_cat": "animal", "animal": "animal"}


def _history_points(search, start, end, entities, combined):
    """Read and convert lazy recorder states inside the recorder executor."""
    records = search(start_time=datetime.fromtimestamp(start, timezone.utc),
                     end_time=datetime.fromtimestamp(end, timezone.utc),
                     entity_ids=list(entities), include_start_time_state=False)
    points = set()
    for entity, kind in entities.items():
        for state in records.get(entity, ()):
            if state.state != "on":
                continue
            at = int(state.last_changed.timestamp())
            if not start <= at < end:
                continue
            if kind == "people" and (combined or state.attributes.get("calculation_source") == "combined"):
                if state.attributes.get("camera_event") is not True:
                    continue
            points.add((at, kind, "recorder"))
    return points


async def merge_history(result, start, registry, uid, channel, job, search, combined):
    """Query only registered camera detectors for this channel and this one-hour page."""
    end = result["until"]
    if result["has_index"] or not 0 < end-start <= 3600:
        return
    entities = {}
    for key, kind in KINDS.items():
        entity = registry.async_get_entity_id("binary_sensor", "reolink_direct", f"{uid}_{channel}_{key}")
        if entity:
            entities[entity] = kind
    # An empty entity list can mean "all entities" in recorder APIs.
    if not entities:
        result["history_status"] = "unavailable"
        return
    try:
        async with asyncio.timeout(4):
            observed = await job(_history_points, search, start, end, entities, combined)
    except Exception as exc:
        _LOGGER.debug("Recording history unavailable (%s)", type(exc).__name__)
        result["history_status"] = "failed"
        return
    result["history_status"] = "ok"
    events = result["events"]
    existing = {(at, kind) for at, kind, source in events if source == "camera"}
    extra = {p for p in observed if p[:2] not in existing}
    if extra:
        merged = sorted(set(map(tuple, events)) | extra)
        result["events"] = merged[:500]
        result["truncated"] |= len(merged) > 500
        result["index_source"] = "recorder" if not result["index_source"] else "mixed"


async def add_recorded_events(hass, entry, channel, start, result):
    if result["has_index"] or "recorder" not in hass.config.components:
        return
    try:
        from homeassistant.components.recorder import get_instance, history
        from homeassistant.helpers import entity_registry as er

        await merge_history(result, start, er.async_get(hass), entry.unique_id, channel,
                            get_instance(hass).async_add_executor_job,
                            partial(history.get_significant_states, hass), entry.runtime_data.direct_events)
    except (ImportError, KeyError, AttributeError, RuntimeError) as err:
        _LOGGER.debug("Recorder unavailable (%s)", type(err).__name__)
        result["history_status"] = "unavailable"
