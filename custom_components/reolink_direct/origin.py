"""Identify the producer of a value independently of the connection protocol."""
LOCAL = {
    "recording_overdue", "camera_health",
    "local_person", "people_count", "people_interval", "scan_people", "scan_mode",
    "detected_objects", "object_positions", "plan_markers", "camera_perspective",
    "room_plan", "live_status", "live_mode", "stream_active", "battery_reserve",
    "noise", "call", "siren", "audio_level", "dog_bark", "cat_meow", "baby_cry",
    "steps", "doorbell", "knocking", "glass_break", "car_horn", "engine_start", "smoke_alarm",
}


def origin_for(key, direct_events):
    if key == "people_combined" or (key == "people" and direct_events):
        return "combined"
    if key.startswith("word_") or key == "keyword":
        return "wyoming"
    return "local" if key in LOCAL else "camera"


def presence_origin(camera, local):
    """Report only sources that currently assert presence."""
    if camera and local:
        return "combined"
    if local:
        return "local"
    return "camera" if camera else None
