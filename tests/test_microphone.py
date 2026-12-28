"""Exercise the microphone without using a real microphone or camera."""
import asyncio
from contextlib import aclosing
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.append(str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"))
import microphone as mic


class MicTest(unittest.IsolatedAsyncioTestCase):
    async def test_shared_source_and_shutdown(self):
        streaming = asyncio.Event()
        stopped = asyncio.Event()

        async def sample(*args):
            try:
                await streaming.wait()
                yield bytes(mic.FRAME)
                await asyncio.Event().wait()
            finally:
                stopped.set()

        with patch.object(mic, "decode", sample):
            hub = mic.Microphone(None, 0, "ffmpeg")
            async with aclosing(hub.frames()) as first:
                receive = asyncio.create_task(anext(first))
                check = asyncio.create_task(mic.probe(hub))
                await asyncio.sleep(0)
                self.assertEqual(len(hub.clients), 2)
                streaming.set()
                self.assertEqual(len(await receive), mic.FRAME)
                self.assertEqual(await check, {"pcm": True, "rate": 16000, "signal": False})
                self.assertFalse(stopped.is_set())
            self.assertTrue(stopped.is_set())
            self.assertEqual(len(hub.clients), 0)

    async def test_disconnect(self):
        async def broken(*args):
            raise TimeoutError
            yield

        with patch.object(mic, "decode", broken):
            hub = mic.Microphone(None, 0, "ffmpeg")
            self.assertFalse((await mic.probe(hub))["pcm"])
            self.assertEqual(hub.failure, "TimeoutError")
            self.assertFalse(hub.clients)
            await hub.stop()
            self.assertFalse((await mic.probe(hub))["pcm"])
