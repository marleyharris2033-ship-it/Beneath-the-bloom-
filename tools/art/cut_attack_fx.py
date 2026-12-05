#!/usr/bin/env python3
"""Attack effects, one sheet an element (the developer's ChatGPT set, 5 Dec 2026: art/combat/source/fx/<Element>/). Each source holds
three rows of eight frames: a melee slash, a ranged shot (an arrow of the element, flying right) and a magic burst (rising from the
ground). The sources come in different shapes: a PNG sheet (Ember, Tide), or a GIF of eight frames each showing one column (the rest),
some on a see-through background and some on a pale one with frame lines (Frost, Wild). Each is first laid out as one sheet with a
clear background; then the whole sheet is reduced at one scale, so every frame keeps its place in its cell; each loose piece goes to
the cell its middle sits in; the colours are cut to one short palette for the whole sheet (so nothing flickers between frames) and the
dark line becomes the game's slate outline. The shot's tip sits at the same spot in every frame (TIP), so it flies steadily, and the
burst's ground line is the same in every frame (GROUND).
Out: art/combat/fxs_<element>.png, 8 x 3 cells of 32 px. ChatGPT draws; this reduces.   usage: cut_attack_fx.py [element ...]"""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = os.path.join(ROOT, 'art', 'combat'); SRC = os.path.join(OUT, 'source', 'fx')
SLATE = (0x3A, 0x3A, 0x50); CELL = 32; COLS = 8; GROUND = 30; TIP = 31
FILES = {'ember': 'Ember/ember_sharpened_attacks.png', 'tide': 'Tide/tide_sharpened_attacks.png', **{e: f'{e.title()}/{e}_preview.gif' for e in ['leaf', 'stone', 'gale', 'spark', 'frost', 'shade', 'glow', 'wild']}}
NCOL = {'wild': 9, 'stone': 8}          # colours besides the outline (7 unless given)
DARK = {'shade': 64, 'stone': 70}       # how dark counts as outline (118 unless given): a dark creature of an effect keeps its own colour

def load(name):
    im = Image.open(os.path.join(SRC, FILES[name]))
    if getattr(im, 'n_frames', 1) > 1:   # one column a frame: lay the eight side by side
        fr = []
        for i in range(im.n_frames): im.seek(i); fr.append(np.asarray(im.convert('RGBA')).copy())
        if (fr[0][..., 3] > 128).mean() > .9:    # a pale background with frame lines: trim the lines, clear what is pale and joined to the edge
            for f in fr:
                f[:, :6, 3] = 0; f[:, -6:, 3] = 0; f[:6, :, 3] = 0; f[-6:, :, 3] = 0
                rgb = f[..., :3].astype(int); pale = (rgb.min(2) > 222) & (rgb.max(2) - rgb.min(2) < 26) & (f[..., 3] > 0)
                lab, n = ndimage.label(pale | (f[..., 3] == 0)); edge = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1]); f[np.isin(lab, list(edge - {0})), 3] = 0
        return np.concatenate(fr, 1).astype(float)
    return np.asarray(im.convert('RGBA')).astype(float)

def main(name):
    a = load(name); H, W = a.shape[:2]; ink = a[..., 3] > 128
    prof = ndimage.binary_opening(ink).any(1); rows = np.where(prof)[0]; gaps = sorted(sorted([(rows[i + 1] - rows[i], (rows[i] + rows[i + 1]) // 2) for i in range(len(rows) - 1)])[-2:], key=lambda g: g[1])
    cuts = [0, gaps[0][1], gaps[1][1], H]; pitch = W / COLS; k = pitch / CELL; dk = DARK.get(name, 118)
    sheet = np.zeros((3 * CELL, COLS * CELL, 4), np.uint8); cells = []
    for r, (y0, y1) in enumerate(zip(cuts, cuts[1:])):
        band = ink[y0:y1]; lab, n = ndimage.label(band); objs = ndimage.find_objects(lab); ys = np.where(ndimage.binary_opening(band).any(1))[0]; top, bot = ys.min(), ys.max() + 1
        masks = [np.zeros_like(band) for _ in range(COLS)]
        for i, sl in enumerate(objs):
            piece = lab[sl] == i + 1
            if piece.sum() < 10: continue
            mid = sl[1].start + np.where(piece.any(0))[0].mean(); masks[min(COLS - 1, int(mid // pitch))][sl] |= piece
        kr = max(k, max((np.ptp(np.where(m.any(0))[0]) + 1) for m in masks if m.any()) / (CELL - 1), (bot - top) / (CELL - 1))   # a row whose widest frame overflows the cell is reduced a touch more
        for c, m in enumerate(masks):
            if c == 0 and kr > k * 1.02: print("  note:", name, "row", r, "reduced at", round(kr, 2), "not", round(k, 2))
            cx = (c + .5) * pitch
            if r == 1 and m.any(): cx = np.where(m.any(0))[0].max() + 1 - (TIP - CELL / 2) * kr   # the shot: its tip at TIP
            wx0 = cx - CELL / 2 * kr; wy0 = ((top + bot) / 2 - CELL / 2 * kr) if r < 2 else (bot - GROUND * kr)
            xi0, yi0 = int(round(wx0)), int(round(wy0)); n_ = int(round(CELL * kr)); win = np.zeros((n_, n_, 4)); wm = np.zeros((n_, n_))
            sx0, sy0 = max(0, xi0), max(0, yi0); sx1, sy1 = min(W, xi0 + n_), min(band.shape[0], yi0 + n_)
            if sy1 > sy0 and sx1 > sx0: win[sy0 - yi0:sy1 - yi0, sx0 - xi0:sx1 - xi0] = a[y0 + sy0:y0 + sy1, sx0:sx1]; wm[sy0 - yi0:sy1 - yi0, sx0 - xi0:sx1 - xi0] = m[sy0:sy1, sx0:sx1]
            lost = m.sum() - wm.sum()
            if lost > 60: print('  note:', name, 'row', r, 'frame', c, 'loses', int(lost), 'source px at the cell edge')
            box = lambda arr: np.asarray(Image.fromarray(arr.clip(0, 255).astype(np.uint8)).resize((CELL, CELL), Image.BOX)).astype(float)
            ma = box(wm * 255.) / 255; pm = box(win[..., :3] * wm[..., None]); col = np.where(ma[..., None] > 0, pm / np.maximum(ma[..., None], 1e-3), 0).clip(0, 255)
            sol = ma >= .5; sol &= ndimage.binary_dilation(ndimage.binary_opening(sol, np.ones((2, 1))) | ndimage.binary_opening(sol, np.ones((1, 2))), np.ones((3, 3)))   # no lone specks
            cells.append((r, c, col, sol))
    allc = np.concatenate([col[sol] for _, _, col, sol in cells]); lit = allc[allc.max(1) >= dk]; nc = NCOL.get(name, 7)
    pal = Image.fromarray(lit[None].astype(np.uint8)).quantize(nc, method=Image.Quantize.MEDIANCUT, kmeans=8, dither=Image.Dither.NONE); P = np.array(pal.getpalette()[:nc * 3], float).reshape(-1, 3)
    for r, c, col, sol in cells:
        d = ((col[:, :, None, :] - P[None, None]) ** 2).sum(3); q = P[d.argmin(2)].astype(np.uint8); q[col.max(2) < dk] = SLATE
        sheet[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = np.dstack([q * sol[..., None], sol * 255])
    Image.fromarray(sheet, 'RGBA').save(os.path.join(OUT, 'fxs_' + name + '.png')); print('fxs_' + name, 'at', round(k, 2), 'source px per game px;', len(P) + 1, 'colours')

if __name__ == '__main__':
    for n in sys.argv[1:] or list(FILES): main(n)
