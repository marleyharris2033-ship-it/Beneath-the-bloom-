#!/usr/bin/env python3
"""Hollis's camp: reduce the developer's ChatGPT pictures (art/camp/source/) to game size in art/camp/.
hollis_tent.png is one picture; camp_props.png holds six props on one white sheet, found as the six biggest shapes and named left to
right, top row first (PROPS). Each is reduced by block averaging to WIDE px across, cut to a short palette and its lines cleaned the
way the town buildings are (tools/art/cut_town_building.py: a soft fringe beside a dark line becomes line or fill, the outer ring is
the slate outline #3A3A50), and stood on the bottom of its canvas. ChatGPT draws; this reduces.
Usage: python3 tools/art/cut_camp.py"""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_satchel import clean_edges, SLATE
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC, OUT = os.path.join(ROOT, 'art', 'camp', 'source'), os.path.join(ROOT, 'art', 'camp')
PROPS = ['campfire', 'worktable', 'mapcase', 'barrel', 'den', 'pawbed']
WIDE = { 'tent': 96, 'campfire': 30, 'worktable': 30, 'mapcase': 26, 'barrel': 22, 'den': 32, 'pawbed': 30 }   # px across (a tile is 16; the farmhouse is 128)
NCOL = { 'tent': 48, 'campfire': 30, 'worktable': 24, 'mapcase': 26, 'barrel': 22, 'den': 26, 'pawbed': 20 }

def paper(a):
    """the shapes on the white sheet: everything that isn't white reached from the edge"""
    white = a[..., :3].min(2) > 232; wl, _ = ndimage.label(white); edge = (set(wl[0]) | set(wl[-1]) | set(wl[:, 0]) | set(wl[:, -1])) - {0}
    return (a[..., 3] > 128) & ~(white & np.isin(wl, list(edge)))

def reduce(a, op, name):
    ys, xs = np.where(op); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; w = WIDE[name]; h = round((y1 - y0) * w / (x1 - x0))
    box = lambda arr: np.asarray(Image.fromarray(arr.clip(0, 255).astype(np.uint8)).resize((w, h), Image.BOX)).astype(float)
    pm, ma = box(a[y0:y1, x0:x1, :3] * op[y0:y1, x0:x1, None]), box(op[y0:y1, x0:x1] * 255.) / 255
    col = np.where(ma[..., None] > 0, pm / np.maximum(ma[..., None], 1e-3), 0).clip(0, 255).astype(np.uint8); sol = ma >= .5
    col, sol, dark = clean_edges(col, sol); col[~sol] = col[sol].mean(0).astype(np.uint8)
    q = np.asarray(Image.fromarray(col).quantize(NCOL[name], method=Image.Quantize.MEDIANCUT, kmeans=6, dither=Image.Dither.NONE).convert('RGB')).copy(); q[q.max(2) < 70] = SLATE; q[dark] = SLATE
    out = np.dstack([q * sol[..., None], sol * 255]).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(os.path.join(OUT, 'camp_' + name + '.png')); print('camp_' + name, w, 'x', h)

def main():
    a = np.asarray(Image.open(os.path.join(SRC, 'hollis_tent.png')).convert('RGBA')).astype(float); op = paper(a)
    lab, n = ndimage.label(op); sz = ndimage.sum(op, lab, range(1, n + 1)); keep = [i + 1 for i in range(n) if sz[i] > sz.max() * .02]   # the tent and its lantern pole
    reduce(a, np.isin(lab, keep), 'tent')
    a = np.asarray(Image.open(os.path.join(SRC, 'camp_props.png')).convert('RGBA')).astype(float); op = paper(a)
    grown = ndimage.binary_dilation(op, iterations=6); lab, n = ndimage.label(grown)   # a prop's loose bits (the kettle's steam, a leaf) stay with it
    sz = ndimage.sum(op, lab, range(1, n + 1)); big = sorted(range(1, n + 1), key=lambda i: -sz[i - 1])[:6]
    cen = {i: ndimage.center_of_mass(lab == i) for i in big}; rows = sorted(big, key=lambda i: cen[i][0]); top, bot = sorted(rows[:3], key=lambda i: cen[i][1]), sorted(rows[3:], key=lambda i: cen[i][1])
    for name, i in zip(PROPS, top + bot): reduce(a, op & (lab == i), name)

if __name__ == '__main__': main()
