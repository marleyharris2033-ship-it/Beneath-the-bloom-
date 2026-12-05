#!/usr/bin/env python3
"""Combat icons (the developer's ChatGPT sheet, 5 Dec 2026: art/combat/source/status_gems_frames.png). Three rows on white: ten status
icons, ten Runestones, five rarity frames. Each drawing is found (a drawing in loose pieces, like the three drops, is gathered by its
column), reduced by block averaging to the game's icon size, its lines cleaned as the satchel's were (tools/art/cut_satchel.py), cut to
a short palette, and near-black becomes the slate outline. Out, in art/combat/: st_<status>.png and gem_<element>.png (16x16), and
rar_<rarity>.png (24x24, the plain frame fills 20 of it; the grander ones spread into the margin). ChatGPT draws; this reduces."""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_satchel import SLATE
# the satchel's edge clean-up, without its two heavier steps: at 16 px a forced outer ring and a smoothed silhouette eat thin shapes
# (claw marks, wind, roots), and the drawings carry their own outline. What stays: a soft in-between pixel beside a dark line becomes
# line if it is nearer the line's darkness, otherwise the fill beside it.
def clean_edges(col, sol):
    lum = col.astype(float) @ np.array([.3, .59, .11]); dark = sol & (col.max(2) < 80)
    dim = sol & ~dark & (lum < 112); body = ndimage.binary_dilation(ndimage.binary_opening(dim, np.ones((2, 2))), np.ones((2, 2)))
    fringe = dim & ~body & ndimage.binary_dilation(dark, np.ones((3, 3))); dark2 = dark | (fringe & (lum < 88)); fill = fringe & ~dark2; out = col.copy(); ok = sol & ~dark2 & ~fringe
    for y, x in zip(*np.where(fill)):
        ys, xs = slice(max(0, y - 1), y + 2), slice(max(0, x - 1), x + 2); m = ok[ys, xs]
        if m.any(): out[y, x] = np.median(col[ys, xs][m], 0)
        else: dark2[y, x] = True
    return out, sol, dark2
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = os.path.join(ROOT, 'art', 'combat')
ROWS = [(['st_burn', 'st_soaked', 'st_rooted', 'st_fractured', 'st_offbalance', 'st_shock', 'st_chilled', 'st_withered', 'st_exposed', 'st_bleeding'], 16, 11.6, 10),
        (['gem_ember', 'gem_tide', 'gem_leaf', 'gem_stone', 'gem_gale', 'gem_spark', 'gem_frost', 'gem_shade', 'gem_glow', 'gem_wild'], 16, 10.9, 10),
        (['rar_common', 'rar_uncommon', 'rar_rare', 'rar_epic', 'rar_legendary'], 24, 10.9, 8)]   # names, cell, source px per game px, colours

def main():
    a = np.asarray(Image.open(os.path.join(OUT, 'source', 'status_gems_frames.png')).convert('RGBA')).astype(float)
    white = a[..., :3].min(2) > 232; wl, wn = ndimage.label(white); big = np.isin(wl, [i + 1 for i, z in enumerate(ndimage.sum(white, wl, range(1, wn + 1))) if z > 30000]); op = (a[..., 3] > 128) & ~big
    ink = ndimage.binary_opening(op); rows = np.where(ink.any(1))[0]; cuts = [0] + [int((rows[i] + rows[i + 1]) / 2) for i in range(len(rows) - 1) if rows[i + 1] - rows[i] > 12] + [a.shape[0]]
    assert len(cuts) - 1 == len(ROWS), ('rows found', len(cuts) - 1); os.makedirs(OUT, exist_ok=True); made = []
    for (names, cell, k, ncol), y0, y1 in zip(ROWS, cuts, cuts[1:]):
        band = ink[y0:y1]; lab, n = ndimage.label(ndimage.binary_dilation(band, iterations=9)); boxes = sorted((sl[1].start, sl[1].stop) for sl in ndimage.find_objects(lab))
        merged = []   # pieces of one drawing overlap or nearly touch sideways
        for b in boxes:
            if merged and b[0] < merged[-1][1] + 4: merged[-1] = (merged[-1][0], max(merged[-1][1], b[1]))
            else: merged.append(b)
        assert len(merged) == len(names), (names[0], 'drawings found', len(merged))
        for name, (x0, x1) in zip(names, merged):
            m = op[y0:y1, x0:x1] & ndimage.binary_dilation(band[:, x0:x1], iterations=2); ys, xs = np.where(m); ya, yb, xa, xb = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            src = a[y0 + ya:y0 + yb, x0 + xa:x0 + xb]; mm = m[ya:yb, xa:xb]
            if name.startswith('rar_'): mm = mm & ~(src[..., :3].min(2) > 232)   # the middle of a frame is see-through
            w, h = min(cell, max(1, round((xb - xa) / k))), min(cell, max(1, round((yb - ya) / k)))
            box = lambda arr: np.asarray(Image.fromarray(arr.clip(0, 255).astype(np.uint8)).resize((w, h), Image.BOX)).astype(float)
            pm, ma = box(src[..., :3] * mm[..., None]), box(mm * 255.) / 255; col = np.where(ma[..., None] > 0, pm / np.maximum(ma[..., None], 1e-3), 0).clip(0, 255).astype(np.uint8); sol = ma >= .5
            col, sol, dark = clean_edges(col, sol); col[~sol] = col[sol].mean(0).astype(np.uint8)
            q = np.asarray(Image.fromarray(col).quantize(ncol, method=Image.Quantize.MEDIANCUT, kmeans=6, dither=Image.Dither.NONE).convert('RGB')).copy(); q[q.max(2) < 78] = SLATE; q[dark] = SLATE
            out = np.zeros((cell, cell, 4), np.uint8); ox, oy = (cell - w) // 2, (cell - h) // 2; out[oy:oy + h, ox:ox + w] = np.dstack([q * sol[..., None], sol * 255])
            Image.fromarray(out, 'RGBA').save(os.path.join(OUT, name + '.png')); made.append(name)
    print(len(made), 'icons:', ', '.join(made))

if __name__ == '__main__': main()
