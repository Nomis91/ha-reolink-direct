"""Local playback sampling and short-lived Companion attachments."""
import asyncio
import re
from base64 import b64decode
from contextlib import suppress
from datetime import datetime
from io import BytesIO
from pathlib import Path
from time import time
from uuid import uuid4


def source_time(jpeg, received):
    """Only trust a recent timestamp with explicit UTC offset."""
    from PIL import Image

    try:
        with Image.open(BytesIO(jpeg)) as image:
            tags = image.getexif().get_ifd(34665)
            stamp = datetime.strptime(tags[36867] + tags[36881], "%Y:%m:%d %H:%M:%S%z")
            sub = str(tags.get(37521, "0"))[:6]
            value = stamp.timestamp() + (float("0." + sub) if sub.isdigit() else 0)
            if abs(value - received) <= 60:
                return value
    except (ValueError, KeyError, TypeError, OSError, AttributeError, IndexError, SyntaxError):
        pass
    return None


async def sample_frames(binary, payload):
    """Decode bounded, local MP4 input only. Never resolve external references."""
    proc = await asyncio.create_subprocess_exec(
        binary, "-nostdin", "-loglevel", "error", "-protocol_whitelist", "pipe",
        "-threads", "1", "-f", "mp4", "-i", "pipe:0", "-an", "-sn",
        "-vf", "fps=1/3:round=up,scale=640:480:force_original_aspect_ratio=decrease",
        "-frames:v", "5", "-threads", "1", "-f", "image2pipe", "-vcodec", "mjpeg", "pipe:1",
        stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL,
    )
    try:
        async with asyncio.timeout(16):
            raw, _ = await proc.communicate(b64decode(payload, validate=True))
    finally:
        if proc.returncode is None:
            with suppress(ProcessLookupError):
                proc.kill()
            await proc.communicate()
    frames = [part + b"\xff\xd9" for part in raw.split(b"\xff\xd9")[:-1] if part.startswith(b"\xff\xd8")]
    if proc.returncode or not frames:
        raise ValueError("decode_failed")
    return frames


def mark(jpeg, positions):
    from PIL import Image, ImageDraw

    with Image.open(BytesIO(jpeg)) as image:
        pen = ImageDraw.Draw(image)
        radius = max(6, image.width // 60)
        for pos in positions[:64]:
            x = pos["image_x_pct"] * image.width / 100
            y = pos["image_y_pct"] * image.height / 100
            for line, color in ((radius//3+2, "black"), (radius//3, "yellow")):
                pen.ellipse((x-radius, y-radius, x+radius, y+radius), outline=color, width=line)
        output = BytesIO()
        image.convert("RGB").save(output, "JPEG", quality=88)
        return output.getvalue()


def media_file(root, key, payload=None, suffix="jpg", remove_all=False):
    """Operate only in the integration's own directory, never in www."""
    if not root or not re.fullmatch(r"[a-zA-Z0-9_-]+", key):
        return None
    directory = Path(root) / "reolink_direct"
    if directory.is_symlink() or not Path(root).is_dir():
        return None
    if payload is not None:
        directory.mkdir(mode=0o700, exist_ok=True)
    if not directory.is_dir():
        return None
    for path in directory.glob(key + "_*"):
        if not re.fullmatch(key + r"_[a-f0-9]{32}\.(jpg|mp4)", path.name) or path.is_symlink():
            continue
        with suppress(FileNotFoundError):
            if remove_all or path.stat().st_mtime < time() - 600:
                path.unlink()
    if payload is None or suffix not in ("jpg", "mp4"):
        return None
    path = directory / f"{key}_{uuid4().hex}.{suffix}"
    with path.open("xb") as file:
        file.write(payload)
    return "/media/local/reolink_direct/" + path.name
