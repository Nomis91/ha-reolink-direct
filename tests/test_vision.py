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
    def test_retry_uses_same_frame_and_only_adds_confident_people(self):
        import numpy as np
        from io import BytesIO
        from PIL import Image
        from types import ModuleType
        from unittest.mock import Mock, patch
        import vision as base_vision
        from importlib.util import module_from_spec, spec_from_file_location

        frame = BytesIO()
        Image.new("RGB", (64, 32), (20, 50, 90)).save(frame, "PNG")
        outputs = np.zeros((8400, 85), dtype=np.float32)
        outputs[0, :5] = [1, 1, 0, 0, 1]
        outputs[0, 7] = .8
        alternate = outputs.copy()
        alternate[0, 5] = .73
        alternate[0, 7] = 0
        alternate[1, 4:6] = [1, .48]
        package = ModuleType("test_vision_package")
        backend = ModuleType("test_vision_package.inference")
        backend.infer = Mock(side_effect=[outputs, alternate])
        spec = spec_from_file_location("test_vision_package.vision", base_vision.__file__)
        vision = module_from_spec(spec)
        spec.loader.exec_module(vision)
        with patch.dict(
            sys.modules, {package.__name__: package, backend.__name__: backend}
        ):
            _, boxes = vision.detect_boxes(None, frame.getvalue(), range(80))
            self.assertEqual([box[1] for box in boxes], [2, 0])
            self.assertEqual(backend.infer.call_args.args[1][0, 0].tolist(), [90, 50, 20])
            backend.infer.reset_mock()
            backend.infer.side_effect = [alternate]
            vision.detect_boxes(None, frame.getvalue(), [0])
            backend.infer.assert_called_once()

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
