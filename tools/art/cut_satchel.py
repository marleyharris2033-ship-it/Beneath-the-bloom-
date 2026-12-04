#!/usr/bin/env python3
"""Hollis's satchel opening, second drawing (the developer's zip, 4 Dec 2026): three ChatGPT sheets in art/opening/source/satchel/
(Shake, Open, Reactions; each 3x2 frames of 128 px) become art/opening/hollis_satchel_sheet.png: 6 frames a row of 128 px, in that order,
plus one made here (frame 18: the eyes-in-the-dark frame with the eyes shut, for a blink).
The pictures are soft; this makes them pixel art at their own size (nothing is shrunk, so the faces stay readable):
 - the bag was drawn about 5% bigger in the later frames than the earlier ones, so every frame is brought to one size and stood on one
   spot (worked out at four times the size, then averaged back down to the game's pixels);
 - the colours are cut to one short shared palette and everything near-black becomes the slate outline (#3A3A50);
 - the bag is held still: the same body under row STEADY in every open frame, the three closed "at rest" frames are one picture, and
   in the frames with the creatures a thin line or speck that differs from a pixel's usual colour is the bag's edge wobbling and takes
   the usual colour, while a patch that differs is the animation and is left alone.
ChatGPT draws; this reduces."""
import os, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'art', 'opening', 'source', 'satchel'); OUT = os.path.join(ROOT, 'art', 'opening', 'hollis_satchel_sheet.png')
SHEETS, CELL, BIG, NCOL, SLATE = ['Hollis_Satchel_01_Shake.png', 'Hollis_Satchel_02_Open.png', 'Hollis_Satchel_03_Reactions.png'], 128, 4, 40, (58, 58, 80)
WIDTH, BASE, MEASURE = 103, 121, 85          # every bag is made this wide (measured on row MEASURE of its drawing) and stands on this row
FIXED = { 1: 0, 2: 0, 3: 0, 4: 0 }           # the tilted shake frames can't be measured: they take the size of this frame
MASTER, STEADY, OPENED, REST, CAST, EYES = 12, 97, range(7, 18), (5, 6), range(11, 18), 8   # frames: the body everyone shares; rows it covers; who gets it; copies of frame 0; frames with all three in

LOWER = { 7: 111 }   # the half-open frame has its buckle drawn higher up: it shares the body only below that

def frames():
    out = []
    for n in SHEETS:
        a = np.asarray(Image.open(os.path.join(SRC, n)).convert('RGBA'))
        out += [a[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] for r in range(2) for c in range(3)]
    return out

# Clean edges (the developer: "if you clean the edges of the new one"). The drawings' dark lines are soft: between line and leather sits a
# fringe of in-between browns and plums, and the silhouette has one-pixel bumps. So, per frame, before the palette cut:
#  - the bag's silhouette loses its one-pixel bumps and nicks (each pixel goes with the majority of its 3x3; loose marks are left as drawn);
#  - a pixel is line if it is dark; a fringe pixel (middling dark, touching line) becomes line if it is nearer the line's darkness,
#    otherwise it takes the colour of the fill beside it; so every line ends in a hard step;
#  - the outermost ring of the bag is always line.
def clean_edges(col, sol):
    lab, n = ndimage.label(sol)
    if n:
        main = lab == 1 + int(np.argmax(ndimage.sum(sol, lab, range(1, n + 1)))); smooth = ndimage.uniform_filter(main.astype(float), 3) > .5
        sol = (sol & ~main) | smooth; lost = smooth & ~main
        if lost.any(): idx = ndimage.distance_transform_edt(~main, return_distances=False, return_indices=True); col = col.copy(); col[lost] = col[idx[0][lost], idx[1][lost]]
    else: main = sol
    main = main & sol if n else sol; main = ndimage.uniform_filter(main.astype(float), 3) > .5 if n else main; main &= sol
    lum = col.astype(float) @ np.array([.3, .59, .11]); dark = sol & (col.max(2) < 80)
    dim = sol & ~dark & (lum < 118); body = ndimage.binary_dilation(ndimage.binary_opening(dim, np.ones((3, 3))), np.ones((3, 3)))   # a dim patch 3 px thick or more is a thing in itself (Knellum's shadowed face), not fringe
    fringe = dim & ~body & ndimage.binary_dilation(dark, np.ones((3, 3))); dark2 = dark | (fringe & (lum < 92)); fill = fringe & ~dark2
    out = col.copy(); ok = sol & ~dark2 & ~fringe
    for y, x in zip(*np.where(fill)):
        ys, xs = slice(max(0, y - 1), y + 2), slice(max(0, x - 1), x + 2); m = ok[ys, xs]
        if m.any(): out[y, x] = np.median(col[ys, xs][m], 0)
        else: dark2[y, x] = True
    ring = main & ~ndimage.binary_erosion(main, np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]])); dark2 |= ring
    return out, sol, dark2

def main():
    fr = frames(); S = CELL * BIG; big = []
    def span(t): xs = np.where(t[MEASURE, :, 3] > 0)[0]; return xs.min(), xs.max()
    for i, t in enumerate(fr):
        x0, x1 = span(fr[FIXED.get(i, i)]); k = WIDTH / (x1 - x0 + 1); ys = np.where((t[..., 3] > 0).any(1))[0]; bot = ys.max() + 1
        cx = (x0 + x1 + 1) / 2 if i not in FIXED else CELL / 2
        pm = t.astype(float); pm[..., :3] *= pm[..., 3:] / 255   # scaled with the colour weighted by how solid it is, so no dark fringe
        im = Image.fromarray(pm.astype(np.uint8), 'RGBA').resize((round(CELL * BIG * k), round(CELL * BIG * k)), Image.BICUBIC)
        canvas = Image.new('RGBA', (S, S)); canvas.paste(im, (round(S / 2 - cx * BIG * k), round(BASE * BIG - bot * BIG * k))); big.append(np.asarray(canvas).astype(float))
    gray = lambda t: (t[..., :3].sum(2))[::2, ::2]; band = slice(STEADY * BIG // 2, (BASE - 3) * BIG // 2); R = 2 * BIG // 2; ref = gray(big[MASTER])
    for i in OPENED:   # slid up to 2 px to where the lower body best matches the master's
        if i == MASTER: continue
        g = gray(big[i]); best = min(((np.abs(np.roll(g, (dy, dx), (0, 1))[band, R:-R] - ref[band, R:-R]).mean(), dy, dx) for dy in range(-R, R + 1) for dx in range(-R, R + 1)))
        big[i] = np.roll(big[i], (best[1] * 2, best[2] * 2), (0, 1))
    box = lambda arr: np.asarray(Image.fromarray(arr.clip(0, 255).astype(np.uint8)).resize((CELL, CELL), Image.BOX)).astype(float)
    cols, sol = [], []
    for t in big:
        a = box(t[..., 3]) / 255; pm = box(t[..., :3]); cols.append(np.where(a[..., None] > 0, pm / np.maximum(a[..., None], 1e-3), 0).clip(0, 255).astype(np.uint8)); sol.append(a >= .5)
    darks = []
    for i in range(len(cols)): cols[i], sol[i], d = clean_edges(cols[i], sol[i]); darks.append(d)
    strip = np.concatenate(cols, 1); mask = np.concatenate(sol, 1)
    strip[~mask] = strip[mask].mean(0).astype(np.uint8)   # empty space mustn't take palette slots
    q = np.asarray(Image.fromarray(strip).quantize(NCOL, method=Image.Quantize.MEDIANCUT, kmeans=6, dither=Image.Dither.NONE).convert('RGB')).copy()
    q[q.max(2) < 78] = SLATE; q[np.concatenate(darks, 1)] = SLATE
    out = [np.dstack([q[:, i * CELL:(i + 1) * CELL] * sol[i][..., None], sol[i] * 255]).astype(np.uint8) for i in range(len(fr))]
    for i in REST: out[i] = out[0].copy()
    for i in OPENED:
        if i != MASTER: y = LOWER.get(i, STEADY); out[i][y:] = out[MASTER][y:]
    fs = list(CAST); st = np.stack([out[i].astype(np.int64) for i in fs]); key = (st[..., 0] << 24) | (st[..., 1] << 16) | (st[..., 2] << 8) | st[..., 3]
    usual = np.zeros(key.shape[1:], np.int64); share = np.zeros(key.shape[1:])
    for y in range(CELL):
        for x in range(CELL): vals, n = np.unique(key[:, y, x], return_counts=True); usual[y, x] = vals[n.argmax()]; share[y, x] = n.max() / len(fs)
    ur = np.dstack([(usual >> 24) & 255, (usual >> 16) & 255, (usual >> 8) & 255, usual & 255]).astype(np.uint8)
    for j, i in enumerate(fs):
        off = (key[j] != usual) & (share >= .7) & ~ndimage.binary_dilation(share < .55, iterations=2)
        thin = off & ~ndimage.binary_dilation(ndimage.binary_erosion(off, np.ones((2, 2))), np.ones((3, 3))); out[i][thin] = ur[thin]
    blink = out[EYES].copy(); v = blink.astype(int); glow = (v[..., 3] > 0) & (v[..., 0] > 180) & (v[..., 1] > 140) & (v[..., 2] < 140); glow[:, :CELL // 2 - 14] = False; glow[:, CELL // 2 + 14:] = False; glow[:55] = False; glow[85:] = False
    blink[ndimage.binary_dilation(glow, iterations=1) & (v[..., 3] > 0), :3] = SLATE; out.append(blink)   # frame 18: the eyes in the dark, shut (for a blink)
    sheet = np.zeros((4 * CELL, 6 * CELL, 4), np.uint8)
    for i, t in enumerate(out): sheet[(i // 6) * CELL:(i // 6 + 1) * CELL, (i % 6) * CELL:(i % 6 + 1) * CELL] = t
    Image.fromarray(sheet, 'RGBA').save(OUT); print('satchel sheet', sheet.shape[1], 'x', sheet.shape[0], 'px,', len(out), 'frames')

if __name__ == '__main__': main()
