"""CPU inference for the pinned OpenCV Zoo YOLOX graph using NumPy."""
import json
from pathlib import Path


def weights(raw):
    import numpy as np

    graph = json.loads(Path(__file__).with_name("yolox_graph.json").read_text())
    tensors = {}
    for key, (position, shape) in graph["weights"].items():
        value = np.frombuffer(raw, dtype="<f4", count=int(np.prod(shape)), offset=position)
        if len(shape) == 4:
            value = value.reshape(shape).transpose(2, 3, 1, 0).copy().reshape(-1, shape[0])
        tensors[key] = value
    return tensors, graph["ops"]


def infer(model, image):
    import numpy as np

    params, graph = model
    features = {"503": np.concatenate(
        [image[y::2, x::2] for y, x in ((0, 0), (1, 0), (0, 1), (1, 1))], axis=2
    )}
    last = {key: i for i, (_, _, *inputs) in enumerate(graph) for key in inputs}
    for i, (op, out, source, *args) in enumerate(graph):
        x = features[source]
        if op == "Conv":
            kernel, bias, stride = args
            matrix = params[kernel]
            if matrix.shape[0] != x.shape[2]:
                padded = np.pad(x, ((1, 1), (1, 1), (0, 0)))
                windows = np.lib.stride_tricks.sliding_window_view(padded, (3, 3), axis=(0, 1))
                x = windows[::stride, ::stride].transpose(0, 1, 3, 4, 2)
                x = x.reshape(x.shape[0], x.shape[1], -1)
            shape = x.shape
            value = (x.reshape(-1, shape[-1]) @ matrix).reshape(*shape[:2], -1)
            value += params[bias]
        elif op == "Sigmoid":
            value = 1 / (1 + np.exp(-np.clip(x, -80, 80)))
        elif op == "Mul":
            value = x * features[args[0]]
        elif op == "Add":
            value = x + features[args[0]]
        elif op == "Concat":
            value = np.concatenate([x] + [features[a] for a in args], axis=-1 if x.ndim == 3 else 0)
        elif op == "Resize":
            value = x.repeat(2, axis=0).repeat(2, axis=1)
        elif op == "MaxPool":
            k = args[0]
            padded = np.pad(x, ((k//2, k//2), (k//2, k//2), (0, 0)), constant_values=-np.inf)
            value = np.lib.stride_tricks.sliding_window_view(padded, k, axis=0).max(-1)
            value = np.lib.stride_tricks.sliding_window_view(value, k, axis=1).max(-1)
        elif op == "Reshape":
            value = x.reshape(-1, 85)
        elif op == "Transpose":
            # The output is already in spatial-major order.
            return x
        else:
            raise ValueError(op)
        features[out] = value
        for key in (source, *args):
            if last[key] == i:
                features.pop(key, None)
    raise ValueError("Incomplete graph")
