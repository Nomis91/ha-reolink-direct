"""Optional regression test using the pinned OpenCV Zoo weights, no camera or network."""
from hashlib import sha256
import os
from pathlib import Path
import sys
import unittest

sys.path.append(str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"))
from vision import DIGEST
from inference import infer, weights


class PreviewTest(unittest.TestCase):
    def test_padding_and_edges(self):
        from unittest.mock import patch
        from vision import detect, preview_boxes

        boxes = [(0.92, 0, -20, 45, 320, 420), (0.76, 56, 320, 0, 670, 180)]
        with patch("vision.detect_boxes", return_value=((640, 360), boxes)):
            self.assertEqual(preview_boxes(None, b"", [0, 56]), [
                [0, 92, 0, 0.125, 0.5, 1], [56, 76, 0.5, 0, 1, 0.5]
            ])
            self.assertEqual(detect(None, b"", [0, 56])[0][2:], (150/640, 1.0))


@unittest.skipUnless(os.getenv("YOLOX_TEST_MODEL"), "Provide YOLOX_TEST_MODEL to compare runtimes")
class RuntimeTest(unittest.TestCase):
    def test_graph(self):
        import numpy as np
        import onnxruntime as ort

        path = Path(os.environ["YOLOX_TEST_MODEL"])
        data = path.read_bytes()
        self.assertEqual(sha256(data).hexdigest(), DIGEST)
        reference = ort.InferenceSession(str(path), providers=["CPUExecutionProvider"])
        frame = np.random.default_rng(42).uniform(0, 255, (640, 640, 3)).astype(np.float32)
        expected = reference.run(None, {reference.get_inputs()[0].name: frame.transpose(2, 0, 1)[None]})[0][0]
        np.testing.assert_allclose(infer(weights(data), frame), expected, atol=0.001)
