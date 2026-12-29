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
        original = image.convert("RGB")
        method = Image.Resampling.BICUBIC if 1 < ratio <= 2 else Image.Resampling.BILINEAR
        resized = original.resize(size, method)
    canvas = np.full((640, 640, 3), 114, dtype=np.float32)
    canvas[:size[1], :size[0]] = np.asarray(resized)
    from .inference import infer

    primary = _suppress(_candidates(infer(model, canvas), size, classes, 0.25))
    if 0 not in classes:
        return size, [box for box in primary if box[0] >= 0.35]

    # Vary scale on small inputs, keeping enough pixels for distant subjects.
    if ratio > 1.5:
        scale = max(1.5, 480 / max(original.size))
        alternate_size = tuple(max(1, round(n * scale)) for n in original.size)
        canvas.fill(114)
        alternate_image = original.resize(alternate_size, Image.Resampling.BICUBIC)
        canvas[:alternate_size[1], :alternate_size[0]] = np.asarray(alternate_image)
    else:
        alternate_size = size
    alternate = infer(model, canvas[:, :, ::-1].copy())
    secondary = _suppress(_candidates(alternate, alternate_size, classes, 0.25))
    sx, sy = size[0] / alternate_size[0], size[1] / alternate_size[1]
    secondary = [(score, kind, a*sx, b*sy, c*sx, d*sy)
                 for score, kind, a, b, c, d in secondary]
    kept, weak = _merge_detections(primary, secondary, ratio, size)
    # Colour swaps alone can reproduce the same false alarm on a distant object.
    # Spend the single crop budget on that ambiguity before seeking another person.
    review = _small_candidate(kept, secondary, size, ratio)
    if review is not None:
        if _check_detail(model, original, size, review, minimum=0.40) is None:
            kept.remove(review)
    elif weak is not None:
        # A crop of an enlarged frame can extend a visible head or torso into
        # occluded space. Keep the full-frame coordinates for a weak agreement.
        minimum = 0.35 if 1.5 < ratio <= 2 and weak[0] >= 0.40 else 0.60
        detail = _check_detail(model, original, size, weak, minimum=minimum)
        if detail is not None:
            confirmed = detail if detail[0] >= 0.60 else weak
            if not any(_same_target(confirmed, other) for other in kept):
                kept.append(confirmed)
    return size, sorted(kept, reverse=True)


def _small_candidate(kept, secondary, size, ratio):
    """Recheck a small, uncertain person only when the source has detail to zoom."""
    if ratio > 1.5:
        return None
    for box in kept:
        if box[1] or box[0] >= 0.70 or box[5] - box[3] > size[1] * 0.20:
            continue
        if not any(other[0] >= 0.70 and _same_target(box, other) for other in secondary):
            return box
    return None


def _merge_detections(primary, secondary, ratio, size=(640, 640)):
    """Combine the two views and select the best unmatched person for verification."""
    kept = []
    for box in primary:
        if box[0] < 0.35:
            continue
        # A torso can be almost entirely contained in a much stronger body box
        # while their intersection over union is too small for ordinary NMS.
        if box[1] == 0 and any(other[0] >= box[0] + 0.20 and _same_target(box, other)
                               for other in kept):
            continue
        # Magnified objects such as bags can resemble a person in just one pass.
        if box[1] == 0 and ratio > 2 and box[0] < 0.50:
            if not any(_same_target(box, other) for other in secondary):
                continue
        kept.append(box)

    weak = None
    for box in secondary:
        if any(_same_target(box, other) for other in kept):
            continue
        agreed = box[0] >= 0.40 and any(_same_target(box, other) for other in primary)
        if agreed or (box[1] == 0 and box[0] >= 0.60):
            kept.append(box)
        elif box[1] == 0 and weak is None:
            weak = box
    if ratio > 2:
        # Upsampling a coat or furniture can create a high score with very
        # few real pixels. Require agreement for these tiny silhouettes.
        kept = [box for box in kept if _supported_thumbnail(box, primary, secondary, ratio, size)]
    return kept, weak


def _supported_thumbnail(box, primary, secondary, ratio, size):
    """Require more evidence for small silhouettes, especially at cropped edges."""
    score, kind, left, top, right, bottom = box
    edge = min(left, top, size[0] - right, size[1] - bottom) < ratio
    visible_height = min(bottom, size[1]) - max(top, 0)
    if kind or score >= 0.70 or visible_height >= (32 if edge else 24) * ratio:
        return True
    scores = [max((other[0] for other in view if _same_target(box, other)), default=0)
              for view in (primary, secondary)]
    return min(scores) >= 0.45 and max(scores) >= 0.55


def _same_target(first, second):
    """Match across scales even when only a torso overlaps a full-body detection."""
    if first[1] != second[1]:
        return False
    _, _, left, top, right, bottom = first
    _, _, x1, y1, x2, y2 = second
    intersection = max(0, min(right, x2)-max(left, x1)) * max(0, min(bottom, y2)-max(top, y1))
    first_area = (right-left)*(bottom-top)
    second_area = (x2-x1)*(y2-y1)
    return (intersection > 0.35 * (first_area + second_area - intersection)
            or intersection > 0.75 * min(first_area, second_area))


def _check_detail(model, original, size, candidate, minimum=0.60):
    """Confirm a single candidate in the original frame and restore its coordinates."""
    import numpy as np
    from PIL import Image
    from .inference import infer

    _, _, left, top, right, bottom = candidate
    width, height = size
    side = max(1, round(0.65 * min(original.size)))
    cx = (left + right) * original.width / (2 * width)
    cy = (top + bottom) * original.height / (2 * height)
    x = min(original.width-side, max(0, int(cx - side/2)))
    y = min(original.height-side, max(0, int(cy - side/2)))
    crop = original.crop((x, y, x+side, y+side)).resize((640, 640), Image.Resampling.BICUBIC)
    output = infer(model, np.asarray(crop, dtype=np.float32)[:, :, ::-1].copy())
    for score, kind, a, b, c, d in sorted(_candidates(output, (640, 640), (0,), minimum), reverse=True):
        box = (score, kind,
               (x + max(0, a) * side/640) * width/original.width,
               (y + max(0, b) * side/640) * height/original.height,
               (x + min(640, c) * side/640) * width/original.width,
               (y + min(640, d) * side/640) * height/original.height)
        if _same_target(box, candidate):
            return box
    return None


def _suppress(candidates):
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
    return kept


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

def preview_boxes(model, jpeg, classes, include_anchor=False):
    """Clip detections to the unpadded frame and return native Python numbers."""
    (width, height), boxes = detect_boxes(model, jpeg, classes)
    result = []
    for score, kind, left, top, right, bottom in boxes:
        x1, y1 = max(0.0, float(left)/width), max(0.0, float(top)/height)
        x2, y2 = min(1.0, float(right)/width), min(1.0, float(bottom)/height)
        if x1 < x2 and y1 < y2:
            box = [kind, round(score*100), x1, y1, x2, y2]
            if include_anchor:
                # The box is clipped for drawing. Keep the same centre as detect().
                box.append(max(0.0, min(1.0, float((left + right) / (2 * width)))))
            result.append(box)
    return result
