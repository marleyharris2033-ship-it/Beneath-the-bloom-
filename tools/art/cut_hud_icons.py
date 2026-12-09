#!/usr/bin/env python3
"""The buttons at the top right of the screen (the developer's ChatGPT pictures, 5 Dec 2026: art/ui_hud/source/<name>.png, one big
pixel drawing each on a clear background). Each is found, cut to a short palette, reduced to WIDE game pixels across (its own pixels are
about 25 source px; each game pixel takes the colour that fills most of it), and its near-black line becomes the slate outline. Out: art/ui_hud/<name>.png, shown at
its own size with no frame behind it (the developer: "standalone without the square background ... enlarged icons that float").
ChatGPT draws; this reduces."""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(ROOT, 'art', 'ui_hud'); SLATE = (0x3A, 0x3A, 0x50)
WIDE = { 'map': 56, 'journal': 56, 'bag': 54, 'craft': 56 }; OPEN = { 'craft' }   # craft (9 Dec 2026, the developer's workbench): the gap under its top stays see-through
NCOL = 24; DARK = 72   # the second, matching set (bag, journal, map) is drawn finer than the first two were: about 16 source px to a game pixel at this size

def cut(name):
    a = np.asarray(Image.open(os.path.join(D, 'source', name + '.png')).convert('RGBA')).astype(float); op = (a[..., 3] > 128) & (a[..., :3].min(2) < 238)
    lab, n = ndimage.label(op); op = lab == 1 + int(np.argmax(ndimage.sum(op, lab, range(1, n + 1)))); op = op if name in OPEN else ndimage.binary_fill_holes(op)
    ys, xs = np.where(op); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; w = WIDE[name]; h = round((y1 - y0) * w / (x1 - x0))
    # the drawing's own pixels are big but not on an even grid, so averaging blurs them: cut the colours first, then give each game
    # pixel the colour that fills most of its share of the picture (and see-through if most of it is)
    crop = a[y0:y1, x0:x1, :3].clip(0, 255).astype(np.uint8); m = op[y0:y1, x0:x1]; crop[~m] = crop[m].mean(0).astype(np.uint8)
    pim = Image.fromarray(crop).quantize(NCOL, method=Image.Quantize.MEDIANCUT, kmeans=6, dither=Image.Dither.NONE); P = np.array(pim.getpalette()[:NCOL * 3]).reshape(-1, 3); idx = np.asarray(pim).astype(int); idx[~m] = NCOL
    q = np.zeros((h, w, 3), np.uint8); sol = np.zeros((h, w), bool); H0, W0 = idx.shape
    for y in range(h):
        for x in range(w):
            cell = idx[int(y * H0 / h) + 2:max(int(y * H0 / h) + 3, int((y + 1) * H0 / h) - 2), int(x * W0 / w) + 2:max(int(x * W0 / w) + 3, int((x + 1) * W0 / w) - 2)]; k = np.bincount(cell.ravel(), minlength=NCOL + 1).argmax()
            if k < NCOL: sol[y, x] = True; q[y, x] = P[k]
    q[sol & (q.max(2) < DARK)] = SLATE
    Image.fromarray(np.dstack([q * sol[..., None], sol * 255]).astype(np.uint8), 'RGBA').save(os.path.join(D, name + '.png')); print(name, w, 'x', h)

if __name__ == '__main__':
    for n in sys.argv[1:] or list(WIDE): cut(n)
