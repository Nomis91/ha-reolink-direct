"""Camera-specific output masks. Never hand a browser the unmasked source to paint over."""
from base64 import b64encode
from io import BytesIO
from uuid import uuid4

DEFAULTS = {"mode": "off", "continuous": 15, "event": 1440, "masks": [], "revision": ""}


def protection(entry, channel):
    return entry.options.get("protection", {}).get(str(channel), DEFAULTS)


def rectangles(raw):
    """Integer thousandths of the original frame, independent of screen size and DPI."""
    if not isinstance(raw, list) or len(raw) > 16:
        raise ValueError("invalid_masks")
    result = []
    for rect in raw:
        if not isinstance(rect, list) or len(rect) != 4 or any(type(v) is not int for v in rect):
            raise ValueError("invalid_masks")
        left, top, right, bottom = rect
        if not (0 <= left < right <= 1000 and 0 <= top < bottom <= 1000):
            raise ValueError("invalid_masks")
        result.append(tuple(rect))
    return tuple(result)


def configured_masks(entry, channel):
    return rectangles(protection(entry, channel)["masks"])


def save_protection(hass, entry, channel, values):
    """Replace one channel atomically. Reject stale editors, partial and malformed updates."""
    if set(values) != set(DEFAULTS) or values["mode"] not in ("off", "continuous", "event"):
        raise ValueError("invalid_settings")
    for field in ("continuous", "event"):
        if type(values[field]) is not int or not 1 <= values[field] <= 10080:
            raise ValueError("invalid_threshold")
    rectangles(values["masks"])
    if protection(entry, channel)["revision"] != values["revision"]:
        raise ValueError("conflict")
    updated = {**values, "revision": uuid4().hex}
    options = {**entry.options.get("protection", {}), str(channel): updated}
    hass.config_entries.async_update_entry(entry, options={**entry.options, "protection": options})
    return updated


def _cover(image, masks):
    for x1, y1, x2, y2 in masks:
        # Floor the near edges and ceil the far edges, even for one-pixel strips.
        image.paste((0, 0, 0), (x1 * image.width // 1000, y1 * image.height // 1000,
                                (x2 * image.width + 999) // 1000, (y2 * image.height + 999) // 1000))


def _encode(data, width, masks):
    from PIL import Image

    with Image.open(BytesIO(data)) as original:
        resolution = original.size
        image = original.convert("RGB")
        _cover(image, masks)
        if width:
            image.thumbnail((width, width * 3 // 4))
            _cover(image, masks)
        buffer = BytesIO()
        image.save(buffer, "JPEG", quality=88)
        jpeg = buffer.getvalue()
        return (b64encode(jpeg).decode("ascii") if width else jpeg), resolution


async def protected_preview(hass, entry, channel, data, width, draft=None):
    """Even a draft preview can only add to masks already active on the camera."""
    masks = configured_masks(entry, channel)
    extra = rectangles(draft) if draft is not None else ()
    result = await hass.async_add_executor_job(_encode, data, width, masks + extra)
    if masks != configured_masks(entry, channel):
        raise ValueError("mask_changed")
    return result


async def protected_image(hass, entry, channel, data):
    if data is None or not configured_masks(entry, channel):
        return data
    result, _ = await protected_preview(hass, entry, channel, data, None)
    return result
