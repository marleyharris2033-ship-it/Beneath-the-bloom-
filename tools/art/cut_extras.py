#!/usr/bin/env python3
"""The developer's ChatGPT sheet of extras (10 Dec 2026, art/extras/source/bloom_extras_sheet.png): the Bloombeast Den, the Medicinal Herb
crop and wild herb grass, dish and Bloombeast-food icons, tools, leggings, the farm's gear and the weather glyphs. It came drawn on an exact
8-pixel grid (every block one colour, 47 colours, the slate outline already #3A3A50), so each drawing is read back one game pixel per 8x8
block; only the white around each drawing becomes see-through (white inside a drawing stays). Out, in art/extras/: one PNG per name below,
plus crops_herb.png (four 16x32 growth stages, planted at the bottom). build.py loads them over the older stand-ins.

Run: python3 tools/art/cut_extras.py"""
import os, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'art', 'extras', 'source', 'bloom_extras_sheet.png'); OUT = os.path.join(ROOT, 'art', 'extras'); K = 8
# rows of the sheet (top y, bottom y in source pixels) and the names of their drawings, left to right
ROWS = [((0, 460), ['den']),
        ((540, 712), ['herb0', 'herb1', 'herb2', 'herb3', 'rw_herb_a', 'rw_herb_b', 'rw_herb_c', 'rw_herb_d']),
        ((720, 880), ['i_glow_stew', 'i_fish_stew', 'i_grilled_trout', 'i_cabbage_rolls', 'i_berry_tart', 'i_herb_broth', 'i_apple_crumble', 'i_apple', 'i_herb', 'i_s_herb']),
        ((890, 1040), ['i_kibble', 'i_veg_biscuit', 'i_glow_treat', 'i_fish_bites']),
        ((1040, 1200), ['i_copper_axe', 'i_copper_can', 'i_iron_can', 'i_gold_can', 'i_fiber_leggings', 'i_leather_leggings', 'i_bark_greaves', 'i_iron_greaves',
                        'legs_slot', 'i_padded_cap', 'i_padded_jacket', 'i_padded_trousers', 'i_ironbark_shield', 'i_ironbark_bow', 'i_ironbark_staff']),
        ((1200, 1344), ['wx_sun', 'wx_cloud', 'wx_rain', 'wx_storm', 'wx_snow'])]

def main():
    a = np.asarray(Image.open(SRC).convert('RGBA'))
    g = a[K // 2::K, K // 2::K].copy()   # one game pixel per block
    white = (g[..., :3] >= 250).all(-1); ink = ~white
    os.makedirs(OUT, exist_ok=True); made = {}
    for (y0, y1), names in ROWS:
        band = np.zeros_like(ink); band[y0 // K:(y1 + K - 1) // K] = True
        lab, n = ndimage.label(ndimage.binary_dilation(ink & band, iterations=1) & band)   # sun rays and paw prints stay with their drawing
        found = []
        for i, sl in enumerate(ndimage.find_objects(lab)):
            if sl is not None and ((lab[sl] == i + 1) & ink[sl]).sum() >= 4: found.append((sl[1].start, i + 1, sl))
        found.sort(key=lambda f: f[0]); assert len(found) == len(names), (names[0], len(found), 'found, wanted', len(names))
        for name, (_, li, sl) in zip(names, found):
            inside = (lab[sl] == li) & ink[sl]; ys, xs = np.where(inside)
            sub = g[sl][ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy(); inside = inside[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            wl, _ = ndimage.label(~inside); edge = set(wl[0]) | set(wl[-1]) | set(wl[:, 0]) | set(wl[:, -1]); edge.discard(0)
            keep = inside | (~inside & ~np.isin(wl, list(edge)) & (sub[..., :3] >= 250).all(-1))   # white enclosed by the drawing stays
            sub[..., 3] = np.where(keep, 255, 0); made[name] = sub
    def cell(img, w, h, bottom=True):
        c = np.zeros((h, w, 4), np.uint8); ih, iw = img.shape[:2]; assert iw <= w and ih <= h, (iw, ih, w, h)
        ox = (w - iw) // 2; oy = h - ih if bottom else (h - ih) // 2; c[oy:oy + ih, ox:ox + iw] = img; return c
    crops = np.zeros((32, 64, 4), np.uint8)
    for i in range(4): crops[:, i * 16:(i + 1) * 16] = cell(made.pop('herb%d' % i), 16, 32)
    Image.fromarray(crops).save(os.path.join(OUT, 'crops_herb.png'))
    den = made.pop('den'); Image.fromarray(cell(den, 48, den.shape[0])).save(os.path.join(OUT, 'den.png'))
    for k, im in made.items():
        s = 12 if k.startswith('wx_') else 16
        Image.fromarray(cell(im, max(s, im.shape[1]), max(s, im.shape[0]), bottom=k.startswith('rw_herb'))).save(os.path.join(OUT, k + '.png'))
    print('made den, crops_herb and', len(made), 'more:', ', '.join(sorted(made)))

if __name__ == '__main__': main()
