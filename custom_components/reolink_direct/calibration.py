"""Estimate a visible floor patch from a single frame, without uploading it."""
from io import BytesIO


def suggest(frame):
    from PIL import Image
    with Image.open(BytesIO(frame)) as image:
        if min(image.size) < 80:
            return []
        return find_floor(image.convert("RGB").resize((144, 96), Image.Resampling.BILINEAR))


def find_floor(image):
    """Match floor texture and colour across lighting changes; fit a convex trapezoid."""
    import numpy as np
    rgb = np.asarray(image, dtype=np.float32)
    h, w = rgb.shape[:2]
    lum = rgb.mean(axis=2)
    if np.percentile(lum, 95) - np.percentile(lum, 5) < 14:
        return []
    # Chromaticity and local high-frequency contrast tolerate soft shadows.
    color = (rgb - lum[:, :, None]) / (lum[:, :, None] + 45)
    detail = np.abs(lum - (np.roll(lum, 1, 0) + np.roll(lum, -1, 0)
                           + np.roll(lum, 1, 1) + np.roll(lum, -1, 1)) / 4)

    def smooth(a, n):
        padded = np.pad(a, n, mode="edge")
        return np.lib.stride_tricks.sliding_window_view(padded, (2*n+1, 2*n+1)).mean((-1,-2))

    texture = np.log1p(smooth(np.minimum(detail, 18), 2))
    brightness = smooth(lum, 2)
    features = np.stack([smooth(color[:,:,k], 2)*12 for k in range(3)] +
                        [texture*1.35, brightness/125], axis=-1)
    yy, xx = np.mgrid[:h,:w]
    best, corners = 0, []
    # Sample several candidate surfaces to avoid selecting a single foreground object.
    for y in (54, 64, 74, 83):
        for x in (38, 55, 72, 89, 106):
            if not 24 < brightness[y,x] < 240:
                continue
            distance = np.sum((features-features[y,x])**2, axis=2)
            mask = smooth(((distance < .90) & (lum > 13) & (lum < 249)).astype(float), 2) > .48
            # Close narrow joints and highlights before measuring horizontal spans.
            mask = smooth(mask.astype(float), 3) > .37
            if mask.mean() > .88 or not mask[y,x]:
                continue
            runs = []
            for direction in (-1, 1):
                center = x
                for row in range(y if direction==-1 else y+1, 24 if direction==-1 else 93, direction):
                    if not mask[row,center]:
                        break
                    left = np.flatnonzero(~mask[row,:center])
                    right = np.flatnonzero(~mask[row,center:])
                    a = int(left[-1]+1) if len(left) else 0
                    b = int(right[0]+center) if len(right) else w
                    if b-a < w*.18:
                        break
                    center = int(.55*center+.45*(a+b)/2)
                    runs.append((row,a,b))
            if len(runs) < 14:
                continue
            rows, left, right = np.array(sorted(runs)).T
            for trim in (0, len(rows)//6, len(rows)//3):
                for end in (len(rows), len(rows)*4//5):
                    r = rows[trim:end]
                    if len(r) < 14 or r[-1] < .63*h:
                        continue
                    a, b = left[trim:end], right[trim:end]
                    # Inscribe straight boundaries and avoid extrapolation over obstacles.
                    upper, lower = int(r[0]+1), int(r[-1]-1)
                    for slope in (0, .12, .25, .4):
                        shift = slope*(r-upper)*w/h
                        lhs = float(np.quantile(a+shift, .90))+1
                        rhs = float(np.quantile(b-shift, .10))-1
                        if rhs-lhs < w*.17 or lhs > .6*w or rhs < .4*w:
                            continue
                        delta = slope*(lower-upper)*w/h
                        lo, hi = max(1,lhs-delta), min(w-1,rhs+delta)
                        if hi-lo < rhs-lhs-1 or (lhs <= 2 and rhs >= w-2 and upper < h*.35):
                            continue
                        spread = slope*(yy-upper)*w/h
                        inside = (yy >= upper) & (yy <= lower) & (xx >= lhs-spread) & (xx <= rhs+spread)
                        coverage = mask[inside].mean()
                        if coverage < .78 or inside.sum() < h*w*.04:
                            continue
                        score = inside.sum()*coverage**3*(.5+y/h)*(1-abs(x/w-.5))*(1+min(texture[y,x],1.2)*.25)
                        if score > best:
                            best = score
                            corners = [[lhs/w, upper/h], [rhs/w, upper/h], [hi/w, lower/h], [lo/w, lower/h]]
    if best < h*w*.049:
        return []
    return [[round(float(v),5) for v in point] for point in corners]
