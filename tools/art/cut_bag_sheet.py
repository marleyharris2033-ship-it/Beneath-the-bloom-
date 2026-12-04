#!/usr/bin/env python3
"""Hollis's bag opening: reduce the ChatGPT sheet (art/opening/source/hollis_bag_8x8.png, 8x8 frames) to the game's
art/opening/hollis_bag_sheet.png (8x8 frames of 96 px). Every frame is first lined up on the bag's base (its bottom edge and
the middle of its lower half) in the full-size picture, so the bag sits still from frame to frame; then the whole sheet is
reduced at once (block average), cut to a short palette, and near-black becomes the slate outline. ChatGPT draws; this reduces."""
import os, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'art', 'opening', 'source', 'hollis_bag_8x8.png'); OUT = os.path.join(ROOT, 'art', 'opening', 'hollis_bag_sheet.png')
N, CELL, BIG, NCOL, SLATE, BASE, SCALE = 8, 96, 4, 28, (58, 58, 80), 93, .58   # BASE: the row the bag's bottom edge sits on; SCALE: game pixels per source pixel

def main():
    src = Image.open(SRC).convert('RGBA'); a = np.asarray(src).astype(float); H, W = a.shape[:2]
    white = (a[..., 3] >= 128) & (a[..., :3].min(2) > 236); wl, wn = ndimage.label(white); wsz = ndimage.sum(white, wl, range(1, wn + 1))
    op = (a[..., 3] >= 128) & ~np.isin(wl, [i + 1 for i, z in enumerate(wsz) if z > 1500])   # not the white paper
    S = CELL * BIG; big = np.zeros((N * S, N * S, 4)); k = BIG * SCALE   # each frame is laid on a 4x cell, lined up, then reduced
    lab, n = ndimage.label(op); sz = ndimage.sum(op, lab, range(1, n + 1)); cen = ndimage.center_of_mass(op, lab, range(1, n + 1)); box_ = ndimage.find_objects(lab)
    for r in range(N):
        for c in range(N):
            mine = [i for i in range(n) if int(cen[i][0] * N / H) == r and int(cen[i][1] * N / W) == c and sz[i] > 12]   # pieces are found over the whole sheet, so a clasp that pokes over the grid line stays whole
            if not mine: continue
            b = max(mine, key=lambda i: sz[i]); sl = box_[b]; m = lab[sl] == b + 1; y0, x0 = sl[0].start, sl[1].start
            ys, xs = np.where(m); bot = ys.max(); low = xs[ys > bot - (bot - ys.min()) * .35]; cx = (low.min() + low.max()) / 2
            cell = np.dstack([a[sl][..., :3] * m[..., None], m * 255.]).astype(np.uint8)
            im = Image.fromarray(cell, 'RGBA'); im = im.resize((round(im.width * k), round(im.height * k)), Image.BICUBIC)
            px, py = round(c * S + S / 2 - cx * k), round(r * S + BASE * BIG - (bot + 1) * k); arr = np.asarray(im).astype(float); h, w = arr.shape[:2]
            ty0, tx0 = max(py, r * S), max(px, c * S); ty1, tx1 = min(py + h, (r + 1) * S), min(px + w, (c + 1) * S)
            big[ty0:ty1, tx0:tx1] = arr[ty0 - py:ty1 - py, tx0 - px:tx1 - px]
    o = big[..., 3] >= 128; box = lambda arr: np.asarray(Image.fromarray(arr.astype(np.uint8)).resize((N * CELL, N * CELL), Image.BOX)).astype(float)
    pm, ma = box(big[..., :3] * o[..., None]), box(o * 255) / 255
    col = np.where(ma[..., None] > 0, pm / np.maximum(ma[..., None], 1e-3), 0).clip(0, 255).astype(np.uint8); solid = ma >= .5
    qa = np.asarray(Image.fromarray(col).quantize(NCOL, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE).convert('RGB')).copy()
    qa[qa.max(2) < 80] = SLATE
    Image.fromarray(np.dstack([qa * solid[..., None], solid * 255]).astype(np.uint8), 'RGBA').save(OUT); print('bag sheet', N * CELL, 'px,', N * N, 'frames')

if __name__ == '__main__': main()
