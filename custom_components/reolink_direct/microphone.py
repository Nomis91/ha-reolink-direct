"""One local, on-demand Reolink microphone feed per device channel."""
import asyncio
from contextlib import aclosing, suppress
from base64 import b64encode

RATE = 16000
FRAME = 3200  # 100 ms of signed mono 16-bit PCM


def available(host):
    return callable(getattr(getattr(host, "baichuan", None), "send_payload_stream", None))


def request(channel, start):
    """Baichuan live view on handle zero; the main stream has transport byte zero."""
    stream = "<streamType>mainStream</streamType>" if start else ""
    return (
        '<?xml version="1.0" encoding="UTF-8" ?>'
        '<body><Preview version="1.1">'
        f"<channelId>{channel}</channelId><handle>0</handle>{stream}"
        "</Preview></body>"
    )


async def audio_packets(host, channel):
    """Discard video after decoding the Baichuan media container in memory."""
    from reolink_aio.baichuan.media_decoder import MediaStream

    bc = host.baichuan
    media = MediaStream()
    chunks = bc.send_payload_stream(cmd_id=3, channel=channel, body=request(channel, True))
    started = False
    try:
        async with aclosing(chunks):
            async for chunk in chunks:
                started = True
                media.decode_chunk(chunk, final=False)
                # Retain one video timestamp to associate following audio packets.
                del media.video_frames[:-1]
                del media.frame_us[:-1]
                media.i_frame_indices.clear()
                if len(getattr(media, "_keyframe_times", ()))>32:
                    media._keyframe_times.clear()
                if not media.audio_frames:
                    continue
                if media.audio_codec != "aac":
                    raise ValueError("unsupported_codec")
                compressed = b"".join(media.audio_frames)
                media.audio_frames.clear()
                media.audio_us.clear()
                yield compressed
    finally:
        if started:
            with suppress(Exception):
                async with asyncio.timeout(4):
                    await bc.send(cmd_id=4, channel=channel, body=request(channel, False))


class VideoAudio:
    """Tap AAC only while somebody is listening to this channel's live video."""

    def __init__(self):
        self.queue = None
        self.closed = False

    def feed(self, media):
        if self.queue is None or not media.audio_frames:
            return
        if media.audio_codec != "aac":
            self.close()
            return
        if self.queue.full():
            self.queue.get_nowait()
        self.queue.put_nowait(b"".join(media.audio_frames))

    def close(self):
        self.closed = True
        if self.queue is not None:
            while not self.queue.empty():
                self.queue.get_nowait()
            self.queue.put_nowait(None)

    async def packets(self):
        if self.closed or self.queue is not None:
            raise ConnectionError
        self.queue = asyncio.Queue(maxsize=8)
        try:
            while (chunk := await self.queue.get()) is not None:
                yield chunk
            raise ConnectionError
        finally:
            self.queue = None


async def decode(host, channel, binary, source=None):
    """Decode AAC in a subprocess. Never pass camera credentials to the player."""
    proc = await asyncio.create_subprocess_exec(
        binary, "-nostdin", "-loglevel", "error", "-f", "aac",
        "-probesize", "1024", "-analyzeduration", "0", "-i", "pipe:0",
        "-map", "0:a:0", "-vn", "-ac", "1", "-ar", str(RATE), "-f", "s16le", "pipe:1",
        stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.DEVNULL,
    )

    async def pump():
        try:
            stream = source.packets() if source else audio_packets(host, channel)
            async with aclosing(stream) as packets:
                async for data in packets:
                    proc.stdin.write(data)
                    await proc.stdin.drain()
        finally:
            proc.stdin.close()

    writer = asyncio.create_task(pump())
    try:
        while True:
            async with asyncio.timeout(25):
                frame = await proc.stdout.readexactly(FRAME)
            yield frame
    finally:
        writer.cancel()
        if proc.returncode is None:
            with suppress(ProcessLookupError):
                proc.kill()
        try:
            with suppress(asyncio.CancelledError):
                await writer
        finally:
            await proc.communicate()


class Microphone:
    """Share one camera connection with the monitor and authenticated listeners."""

    def __init__(self, host, channel, binary):
        self.host = host
        self.channel = channel
        self.binary = binary
        self.clients = set()
        self.video_audio = None
        self.task = None
        self.closed = False
        self.failure = None

    async def _run(self):
        try:
            source = self.video_audio
            async with aclosing(decode(self.host, self.channel, self.binary, source)) as frames:
                async for frame in frames:
                    for q in self.clients:
                        if q.full():
                            q.get_nowait()
                        q.put_nowait(frame)
        except Exception as exc:
            self.failure = type(exc).__name__
        finally:
            for q in self.clients:
                if q.full():
                    q.get_nowait()
                q.put_nowait(None)

    async def frames(self):
        if self.closed:
            raise ConnectionError
        queue = asyncio.Queue(maxsize=6)
        if self.task and not self.clients and self.task.cancelling():
            with suppress(asyncio.CancelledError):
                await asyncio.shield(self.task)
        if self.closed:
            raise ConnectionError
        self.clients.add(queue)
        if not self.task or self.task.done():
            self.failure = None
            self.task = asyncio.create_task(self._run())
        try:
            while True:
                async with asyncio.timeout(32):
                    frame = await queue.get()
                if frame is None:
                    raise ConnectionError(self.failure or "closed")
                yield frame
        finally:
            self.clients.discard(queue)
            if not self.clients and self.task and not self.task.done():
                self.task.cancel()
                with suppress(asyncio.CancelledError):
                    await self.task

    async def stop(self):
        self.closed = True
        if self.task and not self.task.done():
            self.task.cancel()
            with suppress(asyncio.CancelledError):
                await self.task


async def probe(mic):
    """Report transport health without returning a recording or transcript."""
    try:
        async with aclosing(mic.frames()) as frames:
            async with asyncio.timeout(34):
                block = await anext(frames)
                return {"pcm": len(block) == FRAME, "rate": RATE, "signal": any(block)}
    except Exception as exc:
        return {"pcm": False, "reason": mic.failure or type(exc).__name__}


async def subscribe(hass, connection, msg_id, mic, ws):
    """Only the authenticated admin who requested listening receives samples."""
    async def send():
        try:
            async with aclosing(mic.frames()) as frames:
                async for block in frames:
                    if msg_id not in connection.subscriptions:
                        break
                    event = {"pcm": b64encode(block).decode("ascii")}
                    connection.send_message(ws.event_message(msg_id, event))
        except Exception:
            if msg_id in connection.subscriptions:
                connection.send_message(ws.event_message(msg_id, {"ended": True}))
        finally:
            connection.subscriptions.pop(msg_id, None)

    task = hass.async_create_task(send())
    connection.subscriptions[msg_id] = task.cancel
    connection.send_result(msg_id)
