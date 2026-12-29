"""NumPy implementation of the pinned, batch-normalization-folded YAMNet graph."""
import numpy as np

# Byte positions of raw float32 initializers in the SHA-256 verified graph in sounds.py.
# Generated with raw.index(tensor.raw_data) for each Conv's weight and bias.
CONVOLUTIONS = (
    (13955418, 13956652), (4377523, 4378770), (4368879, 4377163),
    (4366123, 4368522), (4332646, 4365507), (4327326, 4332030),
    (4261080, 4326709), (4255759, 4260463), (4123465, 4254630),
    (4113024, 4122336), (3849658, 4111895), (3839217, 3848529),
    (3312683, 3837064), (3292002, 3310530), (2241178, 3289847),
    (2220497, 2239025), (1169673, 2218342), (13934750, 13953279),
    (12883924, 13932594), (12863241, 12881770), (11812415, 12861085),
    (11791732, 11810261), (10740906, 11789576), (10720223, 10738752),
    (8618773, 10716019), (8577608, 8614569), (4379006, 8573404),
)


class Yamnet:
    def __init__(self, raw):
        def tensor(offset, *shape):
            count = int(np.prod(shape))
            return np.frombuffer(raw, dtype="<f4", count=count, offset=offset).reshape(shape).copy()

        self.window = tensor(1101165, 400)
        self.mel = tensor(1103084, 257, 64)
        self.head = tensor(13956867, 1024, 521)
        self.bias = tensor(16090964, 521)
        self.layers = []
        channels = 32
        for index, (weights, bias) in enumerate(CONVOLUTIONS):
            stride = 2 if index in (0, 3, 7, 11, 23) else 1
            if index == 0:
                kernel = tensor(weights, channels, 9).T.copy()
            elif index % 2:
                kernel = tensor(weights, channels, 3, 3)
            else:
                outputs = 2 * channels if index in (2, 4, 8, 12, 24) else channels
                kernel = tensor(weights, outputs, channels).T.copy()
                channels = outputs
            self.layers.append((kernel, tensor(bias, channels), stride))

    def predict(self, waveform):
        """One patch of 96 frames by 64 log-mel bands, then MobileNet v1."""
        frames = np.lib.stride_tricks.sliding_window_view(waveform, 400)[::160]
        spectrum = np.abs(np.fft.rfft(frames * self.window, n=512)).astype(np.float32)
        x = np.log(spectrum @ self.mel + .001)[..., None]
        for i, (kernel, bias, stride) in enumerate(self.layers):
            if kernel.ndim == 3 or i == 0:
                # TF SAME padding puts any extra pixel at the trailing edge.
                h, w, _ = x.shape
                top = 1 if stride == 1 or h % 2 else 0
                left = 1 if stride == 1 or w % 2 else 0
                padded = np.pad(x, ((top, 1), (left, 1), (0, 0)))
                tiles = np.lib.stride_tricks.sliding_window_view(padded, (3, 3), axis=(0, 1))[::stride, ::stride]
                if i == 0:
                    x = tiles.reshape(*tiles.shape[:2], 9) @ kernel
                else:
                    x = np.einsum("hwcij,cij->hwc", tiles, kernel)
            else:
                x = np.einsum("hwc,co->hwo", x, kernel)
            np.maximum(x + bias, 0, out=x)
        logits = x.mean(axis=(0, 1))[None, :] @ self.head + self.bias
        return 1 / (1 + np.exp(-np.clip(logits, -80, 80)))
