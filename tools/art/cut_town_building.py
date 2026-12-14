#!/usr/bin/env python3
"""Town buildings: reduce a ChatGPT picture of a building (art/town/source/<name>.png, on white) to the game's size, as
art/town/<name>.png. The building is found on its white paper, reduced by block averaging so it is WIDE[name] tiles (16 px each) across,
stood on the bottom of a canvas a whole number of tiles high, cut to a short palette, and its lines cleaned the way the satchel's were
(tools/art/cut_satchel.py: a soft fringe beside a dark line becomes line or fill, the outer ring is always the slate outline #3A3A50).
Usage: python3 tools/art/cut_town_building.py blacksmith. ChatGPT draws; this reduces."""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_satchel import clean_edges, SLATE
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WIDE = { 'blacksmith': 8, 'blacksmith_inside': 12, 'clinic': 8, 'ranch': 10, 'workshop': 8, 'clinic_inside': 12, 'ranch_inside': 12, 'workshop_inside': 12,
         'store': 8, 'greenhouse': 8, 'angler': 8, 'tavern': 8, 'store_inside': 12, 'greenhouse_inside': 12, 'angler_inside': 12, 'tavern_inside': 12 }     # tiles across (the Sunken Hollows four: the developer's pictures, 14 Dec 2026) (the farmhouse and the barn are 8; a room is as wide as its floor needs)
NCOL = { 'blacksmith': 48, 'blacksmith_inside': 64, 'clinic': 48, 'ranch': 48, 'workshop': 48, 'clinic_inside': 64, 'ranch_inside': 64, 'workshop_inside': 64,
         'store': 48, 'greenhouse': 48, 'angler': 48, 'tavern': 48, 'store_inside': 64, 'greenhouse_inside': 64, 'angler_inside': 64, 'tavern_inside': 64 }

def cut(name):
    a = np.asarray(Image.open(os.path.join(ROOT, 'art', 'town', 'source', name + '.png')).convert('RGBA')).astype(float)
    white = a[..., :3].min(2) > 232; wl, wn = ndimage.label(white); edge = (set(wl[0]) | set(wl[-1]) | set(wl[:, 0]) | set(wl[:, -1])) - {0}
    op = (a[..., 3] > 128) & ~(white & np.isin(wl, list(edge))); lab, n = ndimage.label(op); op = lab == 1 + int(np.argmax(ndimage.sum(op, lab, range(1, n + 1))))
    ys, xs = np.where(op); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; w = WIDE[name] * 16; h = round((y1 - y0) * w / (x1 - x0))
    box = lambda arr: np.asarray(Image.fromarray(arr.clip(0, 255).astype(np.uint8)).resize((w, h), Image.BOX)).astype(float)
    pm, ma = box(a[y0:y1, x0:x1, :3] * op[y0:y1, x0:x1, None]), box(op[y0:y1, x0:x1] * 255.) / 255
    col = np.where(ma[..., None] > 0, pm / np.maximum(ma[..., None], 1e-3), 0).clip(0, 255).astype(np.uint8); sol = ma >= .5
    col, sol, dark = clean_edges(col, sol); col[~sol] = col[sol].mean(0).astype(np.uint8)
    q = np.asarray(Image.fromarray(col).quantize(NCOL.get(name, 40), method=Image.Quantize.MEDIANCUT, kmeans=6, dither=Image.Dither.NONE).convert('RGB')).copy(); q[q.max(2) < 78] = SLATE; q[dark] = SLATE
    H = -(-h // 16) * 16; out = np.zeros((H, w, 4), np.uint8); out[H - h:] = np.dstack([q * sol[..., None], sol * 255])
    Image.fromarray(out, 'RGBA').save(os.path.join(ROOT, 'art', 'town', name + '.png')); print(name, w, 'x', H, '(drawing', w, 'x', h, ')')

if __name__ == '__main__':
    for n in sys.argv[1:] or list(WIDE): cut(n)
