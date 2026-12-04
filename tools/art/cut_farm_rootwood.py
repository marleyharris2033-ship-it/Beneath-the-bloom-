#!/usr/bin/env python3
"""Rootwood's farm art: the Ironbark tree and the Glowroot crop (the developer's ChatGPT sheet, 4 Dec 2026:
art/farm/source/rootwood_farm_sheet.png, eleven drawings in a row on white). Each drawing is found, reduced by block averaging to the
game's size for that kind of thing, stood on the bottom middle of its cell, cut to a short palette, and near-black becomes the slate
outline. Out, in art/farm/: ironbark.png (64x80), sap_ironbark.png (32x48), stump_ironbark.png (32x32), crops_rootwood.png (one row
of four 16x32 growth stages: planted, sprout, half grown, ripe), and the 16x16 icons i_ironbark_log, i_ironbark_seed, i_glowroot,
i_s_glowroot. The tree's and sapling's leaves are turned towards blue (the developer: "Recolour the leaves on the tree to be a bit
blue"); LEAF_HUE is how far. ChatGPT draws; this reduces."""
import os, colorsys, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'art', 'farm', 'source', 'rootwood_farm_sheet.png'); OUT = os.path.join(ROOT, 'art', 'farm'); SLATE = (58, 58, 80)
# name, cell (w, h), source pixels per game pixel, colours, blue leaves?
PARTS = [('ironbark', (64, 80), 7.25, 20, True), ('sap_ironbark', (32, 48), 7.25, 16, True), ('stump_ironbark', (32, 32), 7.25, 12, False),
         ('crop0', (16, 32), 8.4, 6, False), ('crop1', (16, 32), 8.4, 8, False), ('crop2', (16, 32), 8.4, 10, False), ('crop3', (16, 32), 8.4, 12, False),
         ('i_ironbark_log', (16, 16), 7.25, 8, False), ('i_ironbark_seed', (16, 16), 7.25, 8, False), ('i_glowroot', (16, 16), 7.6, 10, False), ('i_s_glowroot', (16, 16), 7.25, 10, False)]
LEAF_HUE, LEAF_SAT = .075, 1.05   # leaves: this much of the colour wheel towards blue (green is .33, blue .66), a touch richer

def bluer(px):
    out = px.copy()
    for y in range(px.shape[0]):
        for x in range(px.shape[1]):
            r, g, b = px[y, x] / 255.; h, s, v = colorsys.rgb_to_hsv(r, g, b)
            if .22 < h < .52 and s > .25: out[y, x] = [round(c * 255) for c in colorsys.hsv_to_rgb(min(.6, h + LEAF_HUE), min(1, s * LEAF_SAT), v)]
    return out

def main():
    a = np.asarray(Image.open(SRC).convert('RGBA')).astype(float); ink = ndimage.binary_opening((a[..., 3] > 128) & (a[..., :3].min(2) < 225))
    lab, n = ndimage.label(ndimage.binary_dilation(ink, iterations=6)); found = []
    for i, sl in enumerate(ndimage.find_objects(lab)):
        m = (lab[sl] == i + 1) & ink[sl]
        if m.sum() >= 300: ys, xs = np.where(m); found.append((sl[1].start + xs.min(), sl[0].start + ys.min(), sl[1].start + xs.max() + 1, sl[0].start + ys.max() + 1))
    found.sort(); assert len(found) == len(PARTS), (len(found), 'drawings found, wanted', len(PARTS)); made = {}
    for (name, (cw, ch), k, ncol, leaves), (x0, y0, x1, y1) in zip(PARTS, found):
        white = a[y0:y1, x0:x1, :3].min(2) > 232; wl, wn = ndimage.label(white); edge = (set(wl[0]) | set(wl[-1]) | set(wl[:, 0]) | set(wl[:, -1])) - {0}
        op = (a[y0:y1, x0:x1, 3] > 128) & ~(white & np.isin(wl, list(edge))); w, h = max(1, round((x1 - x0) / k)), max(1, round((y1 - y0) / k)); w, h = min(w, cw), min(h, ch)
        box = lambda arr: np.asarray(Image.fromarray(arr.clip(0, 255).astype(np.uint8)).resize((w, h), Image.BOX)).astype(float)
        pm, ma = box(a[y0:y1, x0:x1, :3] * op[..., None]), box(op * 255.) / 255; col = np.where(ma[..., None] > 0, pm / np.maximum(ma[..., None], 1e-3), 0).clip(0, 255).astype(np.uint8); solid = ma >= .5
        col[~solid] = col[solid].mean(0).astype(np.uint8)
        q = np.asarray(Image.fromarray(col).quantize(ncol, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE).convert('RGB')).copy()
        if leaves: q = bluer(q)
        q[q.max(2) < 72] = SLATE; ring = solid & ~ndimage.binary_erosion(solid, np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]]))
        dark = (q.astype(int) @ np.array([.3, .59, .11])) < 95; q[ring & dark] = SLATE
        cell = np.zeros((ch, cw, 4), np.uint8); ox, oy = (cw - w) // 2, ch - h - (0 if ch > 16 else (ch - h) // 2); cell[oy:oy + h, ox:ox + w] = np.dstack([q * solid[..., None], solid * 255]); made[name] = Image.fromarray(cell, 'RGBA')
    os.makedirs(OUT, exist_ok=True); crops = Image.new('RGBA', (64, 32))
    for i in range(4): crops.paste(made.pop('crop%d' % i), (i * 16, 0))
    crops.save(os.path.join(OUT, 'crops_rootwood.png'))
    for name, im in made.items(): im.save(os.path.join(OUT, name + '.png'))
    print('made', ', '.join(sorted(made)), 'and crops_rootwood')

if __name__ == '__main__': main()
