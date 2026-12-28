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
        Image.new("RGB", (640, 320), (20, 50, 90)).save(frame, "PNG")
        outputs = np.zeros((8400, 85), dtype=np.float32)
        outputs[0, :5] = [1, 1, 0, 0, 1]
        outputs[0, 7] = .8
        alternate = outputs.copy()
        alternate[0, 5] = .73
        alternate[0, 7] = 0
        alternate[1, 4:6] = [1, .48]
        package = ModuleType("test_vision_package")
        backend = ModuleType("test_vision_package.inference")
        backend.infer = Mock(side_effect=[outputs, alternate, np.zeros_like(outputs)])
        spec = spec_from_file_location("test_vision_package.vision", base_vision.__file__)
        vision = module_from_spec(spec)
        spec.loader.exec_module(vision)
        with patch.dict(
            sys.modules, {package.__name__: package, backend.__name__: backend}
        ):
            _, boxes = vision.detect_boxes(None, frame.getvalue(), range(80))
            self.assertEqual([box[1] for box in boxes], [2, 0])
            self.assertEqual(backend.infer.call_args_list[1].args[1][0, 0].tolist(), [90, 50, 20])
            backend.infer.reset_mock()
            first = alternate.copy()
            first[1, 4:6] = 0
            second = first.copy()
            second[100, :6] = [1, 1, 0, 0, 1, .67]
            backend.infer.side_effect = [first, second, np.zeros_like(outputs)]
            _, people = vision.detect_boxes(None, frame.getvalue(), [0])
            self.assertEqual(len(people), 1)
            self.assertEqual(backend.infer.call_count, 3)
            backend.infer.reset_mock()
            second[100, 5] = .83
            backend.infer.side_effect = [first, second]
            _, people = vision.detect_boxes(None, frame.getvalue(), [0])
            self.assertEqual(len(people), 2)
            self.assertEqual(backend.infer.call_count, 2)
            backend.infer.reset_mock()
            backend.infer.side_effect = [outputs]
            vision.detect_boxes(None, frame.getvalue(), [2])
            backend.infer.assert_called_once()

    def test_magnification_rejects_unconfirmed_person_but_keeps_second(self):
        from vision import _merge_detections

        phantom = (.45, 0, 100, 100, 150, 200)
        person = (.43, 0, 300, 90, 370, 210)
        confirmed = (.42, 0, 297, 91, 369, 208)
        kept, weak = _merge_detections([phantom, person], [confirmed], ratio=4)
        self.assertEqual(kept, [person])
        self.assertIsNone(weak)

    def test_recheck_preserves_distinct_people_and_rejects_duplicates(self):
        from vision import _merge_detections

        person = (.9, 0, 100, 100, 200, 300)
        torso = (.8, 0, 110, 110, 195, 190)
        second = (.72, 0, 220, 100, 300, 290)
        uncertain = (.27, 0, 400, 200, 430, 270)
        kept, weak = _merge_detections([person], [torso, second, uncertain], ratio=1)
        self.assertEqual(kept, [person, second])
        self.assertEqual(weak, uncertain)

    def test_torso_duplicate_in_first_pass_preserves_a_nearby_person(self):
        from vision import _merge_detections

        body = (.90, 0, 130, 95, 190, 222)
        partial = (.55, 0, 130, 95, 153, 172)
        nearby = (.52, 0, 175, 80, 207, 165)
        kept, weak = _merge_detections([body, partial, nearby], [body], ratio=1)
        self.assertEqual(kept, [body, nearby])
        self.assertIsNone(weak)

    def test_small_candidate_selection_considers_both_views_and_resolution(self):
        from vision import _small_candidate

        distant = (.61, 0, 40, 90, 65, 135)
        strong = (.84, 0, 41, 90, 63, 135)
        near = (.56, 0, 200, 20, 310, 240)
        chair = (.58, 56, 400, 90, 430, 135)
        kept = [chair, near, distant]
        self.assertEqual(_small_candidate(kept, [distant], (640, 284), 1), distant)
        self.assertIsNone(_small_candidate(kept, [strong], (640, 284), 1))
        self.assertIsNone(_small_candidate(kept, [distant], (640, 284), 2))

    def test_thumbnail_requires_both_views_for_small_silhouettes(self):
        from vision import _merge_detections

        coat = (.42, 0, 145, 180, 230, 283)
        small = (.48, 0, 312, 57, 349, 138)
        strong = (.71, 0, 313, 56, 350, 139)
        kept, _ = _merge_detections([small, coat], [strong, (.29, *coat[1:])],
                                    ratio=4, size=(640, 284))
        self.assertEqual(kept, [small])
        self.assertEqual(_merge_detections([coat], [coat], ratio=1)[0], [coat])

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
