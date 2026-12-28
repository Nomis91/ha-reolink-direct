"""On-device COCO person detection for cameras without event delivery."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen

MODEL_URL = "https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/object_detection_yolox/object_detection_yolox_2022nov.onnx"
DIGEST = "c5c2d13e59ae883e6af3b45daea64af4833a4951c92d116ec270d9ddbe998063"


def load_model(directory):
    """Run on a worker. Only model weights, never camera data, cross the network."""
    from .inference import weights

    path = Path(directory) / "yolox-2022nov.onnx"
    if not path.exists():
        with urlopen(MODEL_URL, timeout=45) as response:
            data = response.read(35858003)
        if sha256(data).hexdigest() != DIGEST:
            raise ValueError("Unexpected YOLOX model checksum")
        path.parent.mkdir(parents=True, exist_ok=True)
        temp = path.with_suffix(".tmp")
        temp.write_bytes(data)
        temp.replace(path)
    else:
        data = path.read_bytes()
        if sha256(data).hexdigest() != DIGEST:
            raise ValueError("Invalid cached YOLOX model checksum")
    return weights(data)


def count_people(model, jpeg):
    return len(detect(model, jpeg, [0]))


def detect_boxes(model, jpeg, classes):
    """Decode OpenCV Zoo YOLOX outputs and suppress overlaps per object class."""
    import numpy as np
    from PIL import Image

    with Image.open(BytesIO(jpeg)) as image:
        ratio = 640 / max(image.size)
        size = tuple(max(1, int(n * ratio)) for n in image.size)
        resized = image.convert("RGB").resize(size, Image.Resampling.BILINEAR)
    canvas = np.full((640, 640, 3), 114, dtype=np.float32)
    canvas[:size[1], :size[0]] = np.asarray(resized)
    from .inference import infer
    outputs = infer(model, canvas)
    candidates = _candidates(outputs, size, classes, 0.35)
    if 0 in classes and not any(item[1] == 0 for item in candidates):
        # Retry people only on the same frame. Keep the primary object classes intact.
        alternate = infer(model, canvas[:, :, ::-1].copy())
        candidates.extend(_candidates(alternate, size, (0,), 0.60))
    kept = []
    for score, kind, left, top, right, bottom in sorted(candidates, reverse=True):
        area = (right-left) * (bottom-top)
        for _, previous, a, b, c, d in kept:
            if previous != kind:
                continue
            overlap = max(0, min(right, c)-max(left, a)) * max(0, min(bottom, d)-max(top, b))
            if overlap > 0.45 * (area + (c-a)*(d-b) - overlap):
                break
        else:
            kept.append((score, kind, left, top, right, bottom))
    return size, kept


def _candidates(outputs, size, classes, minimum):
    import numpy as np

    labels = outputs[:, 5:].argmax(axis=1)
    scores = outputs[:, 4] * outputs[:, 5:].max(axis=1)
    scores[~np.isin(labels, classes)] = 0
    candidates = []
    offset = 0
    for stride in (8, 16, 32):
        side = 640 // stride
        for index in np.flatnonzero(scores[offset:offset + side * side] >= minimum):
            row = outputs[offset + index]
            x = (index % side + row[0]) * stride
            y = (index // side + row[1]) * stride
            if not (0 <= x < size[0] and 0 <= y < size[1]):
                continue
            w, h = np.exp(row[2:4]) * stride
            candidates.append((float(scores[offset + index]), int(labels[offset + index]), x-w/2, y-h/2, x+w/2, y+h/2))
        offset += side * side
    return candidates


def detect(model, jpeg, classes):
    """Project the original bottom centres used by the floor plan."""
    size, kept = detect_boxes(model, jpeg, classes)
    return [(kind, score, float((left + right) / (2 * size[0])), float(min(bottom / size[1], 1)))
            for score, kind, left, top, right, bottom in kept]

def preview_boxes(model, jpeg, classes):
    """Clip detections to the unpadded frame and return native Python numbers."""
    (width, height), boxes = detect_boxes(model, jpeg, classes)
    result = []
    for score, kind, left, top, right, bottom in boxes:
        x1, y1 = max(0.0, float(left)/width), max(0.0, float(top)/height)
        x2, y2 = min(1.0, float(right)/width), min(1.0, float(bottom)/height)
        if x1 < x2 and y1 < y2:
            result.append([kind, round(score*100), x1, y1, x2, y2])
    return result
