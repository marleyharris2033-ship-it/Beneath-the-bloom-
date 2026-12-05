#!/usr/bin/env python3
"""Attack effects (the developer's ChatGPT sheets, 5 Dec 2026: art/combat/source/fx_<element>_<a|b>.png). Three rows of eight frames on
a clear background: a melee slash, a ranged shot (flying right) and a magic burst (rising from the ground). The whole sheet is reduced
at one scale, so every frame keeps its place in its cell; each loose piece goes to the cell its middle sits in; the colours are cut to
one short palette for the whole sheet (so nothing flickers between frames) and the dark line becomes the game's slate outline.
Out: art/combat/fxs_<element>_<a|b>.png, 8 x 3 cells of 32 px. The burst's ground line is the same in every frame (GROUND).
ChatGPT draws; this reduces.   A sheet sent as a GIF of one column (Tide's) is first laid side by side into the same PNG.   usage: cut_attack_fx.py ember_b [tide_a ...]"""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = os.path.join(ROOT, 'art', 'combat')
SLATE = (0x3A, 0x3A, 0x50); CELL = 32; COLS = 8; NCOL = 7; GROUND = 30
WHITE = {'tide_a'}   # sheets whose white is drawn on purpose

def main(name):
    a = np.asarray(Image.open(os.path.join(OUT, 'source', 'fx_' + name + '.png')).convert('RGBA')).astype(float); H, W = a.shape[:2]
    ink = (a[..., 3] > 128) & ((a[..., :3].min(2) < 236) | (name in WHITE))   # soft pale haze round the flames is not kept; white that is part of the drawing (foam) is
    rows = np.where(ndimage.binary_opening(ink).any(1))[0]; cuts = [0] + [int((rows[i] + rows[i + 1]) / 2) for i in range(len(rows) - 1) if rows[i + 1] - rows[i] > 24] + [H]
    assert len(cuts) == 4, ('rows found', len(cuts) - 1); pitch = W / COLS; k = pitch / CELL * 1.0
    widest = max((sl[1].stop - sl[1].start) for sl in ndimage.find_objects(ndimage.label(ink)[0])); k = max(k, widest / (CELL - 1))
    sheet = np.zeros((3 * CELL, COLS * CELL, 4), np.uint8); cells = []
    for r, (y0, y1) in enumerate(zip(cuts, cuts[1:])):
        band = ink[y0:y1]; lab, n = ndimage.label(band); ys = np.where(band.any(1))[0]; top, bot = ys.min(), ys.max() + 1
        cy = (top + bot) / 2 if r < 2 else None
        for c in range(COLS):
            m = np.zeros_like(band)
            for i, sl in enumerate(ndimage.find_objects(lab)):
                piece = lab[sl] == i + 1
                if piece.sum() < 12: continue
                mid = sl[1].start + np.where(piece.any(0))[0].mean()
                if int(mid // pitch) == c: m[sl] |= piece
            # a window of CELL game pixels round the cell's middle (the burst: its ground line at GROUND)
            wx0 = (c + .5) * pitch - CELL / 2 * k; wy0 = (cy - CELL / 2 * k) if r < 2 else (bot - GROUND * k)
            xi0, yi0 = int(round(wx0)), int(round(wy0)); n_ = int(round(CELL * k)); win = np.zeros((n_, n_, 4)); wm = np.zeros((n_, n_))
            sx0, sy0 = max(0, xi0), max(0, yi0); sx1, sy1 = min(W, xi0 + n_), min(band.shape[0], yi0 + n_)
            if sy1 > sy0: win[sy0 - yi0:sy1 - yi0, sx0 - xi0:sx1 - xi0] = a[y0 + sy0:y0 + sy1, sx0:sx1]; wm[sy0 - yi0:sy1 - yi0, sx0 - xi0:sx1 - xi0] = m[sy0:sy1, sx0:sx1]
            lost = m.sum() - wm.sum()
            if lost > 40: print('  note: row', r, 'frame', c, 'loses', int(lost), 'source px at the cell edge')
            box = lambda arr: np.asarray(Image.fromarray(arr.clip(0, 255).astype(np.uint8)).resize((CELL, CELL), Image.BOX)).astype(float)
            ma = box(wm * 255.) / 255; pm = box(win[..., :3] * wm[..., None]); col = np.where(ma[..., None] > 0, pm / np.maximum(ma[..., None], 1e-3), 0).clip(0, 255)
            sol = ma >= .5; sol &= ndimage.binary_dilation(ndimage.binary_opening(sol, np.ones((2, 1))) | ndimage.binary_opening(sol, np.ones((1, 2))), np.ones((3, 3)))   # no lone specks
            cells.append((r, c, col, sol))
    allc = np.concatenate([col[sol] for _, _, col, sol in cells]); dark = allc.max(1) < 118; lit = allc[~dark]
    pal = Image.fromarray(lit[None].astype(np.uint8)).quantize(NCOL, method=Image.Quantize.MEDIANCUT, kmeans=8, dither=Image.Dither.NONE); P = np.array(pal.getpalette()[:NCOL * 3], float).reshape(-1, 3)
    for r, c, col, sol in cells:
        d = ((col[:, :, None, :] - P[None, None]) ** 2).sum(3); q = P[d.argmin(2)].astype(np.uint8); q[col.max(2) < 118] = SLATE
        sheet[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = np.dstack([q * sol[..., None], sol * 255])
    Image.fromarray(sheet, 'RGBA').save(os.path.join(OUT, 'fxs_' + name + '.png')); print('fxs_' + name, 'at', round(k, 2), 'source px per game px;', len(P) + 1, 'colours')

if __name__ == '__main__':
    for n in sys.argv[1:] or ['ember_a', 'ember_b']: main(n)
