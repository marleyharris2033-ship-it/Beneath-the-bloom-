"""Repack a snapped (native-size) sheet into exact cells: each frame = everything whose centre falls in its grid
slot (sprite + loose sparks), placed centred on the body with the feet on one shared baseline (Art Bible s.2)."""
import numpy as np
from PIL import Image
from scipy import ndimage

def frames(img, rows, cols):
    a = np.asarray(img.convert('RGBA')); m = a[..., 3] > 0
    lab, n = ndimage.label(m, structure=np.ones((3, 3)))
    H, W = m.shape; slots = [[[] for _ in range(cols)] for _ in range(rows)]
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        ys, xs = np.where(lab[sl] == i); cy = ys.mean() + sl[0].start; cx = xs.mean() + sl[1].start
        slots[min(rows - 1, int(cy / H * rows))][min(cols - 1, int(cx / W * cols))].append((i, sl, len(ys)))
    out = []
    for r in range(rows):
        row = []
        for c in range(cols):
            parts = slots[r][c]
            if not parts: row.append(None); continue
            body = max(parts, key=lambda p: p[2])
            y0 = min(p[1][0].start for p in parts); y1 = max(p[1][0].stop for p in parts)
            x0 = min(p[1][1].start for p in parts); x1 = max(p[1][1].stop for p in parts)
            keep = np.isin(lab[y0:y1, x0:x1], [p[0] for p in parts])
            px = a[y0:y1, x0:x1].copy(); px[~keep] = 0
            bx = ((body[1][1].start + body[1][1].stop) / 2) - x0   # body centre, for horizontal alignment
            row.append((Image.fromarray(px, 'RGBA'), bx, body[1][0].stop - y0))
        out.append(row)
    return out

def place(fr, cell=32, base=30):
    im, bx, feet = fr; c = Image.new('RGBA', (cell, cell))
    c.alpha_composite(im, (int(round(cell / 2 - bx)), base - feet)) if False else c.paste(im, (int(round(cell / 2 - bx)), base - feet), im)
    return c
