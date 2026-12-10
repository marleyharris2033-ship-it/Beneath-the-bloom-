#!/usr/bin/env python3
"""The developer's detailed extras sheet (10 Dec 2026, art/extras/source/bloom_extras_detail.png; "use this one instead and convert it
yourself and retain the details"). Same drawings and order as the first sheet (tools/art/cut_extras.py), but painted at high detail on
white, not on a pixel grid, so each one is reduced here:
  - drawings are found per row and split where there's a clear gap of white between them (sun rays and paw prints stay with theirs);
  - every drawing in a row is reduced by the same amount (SCALE: source pixels per game pixel), so a crop's stages and the icons keep
    their sizes against each other;
  - each game pixel takes the average of its block, then the nearest of that drawing's own colours (k-means on the source, NCOL of them),
    so colours stay the drawing's real ones instead of blurred in-betweens;
  - a block that is mostly dark line becomes the slate outline (#3A3A50), so thin outlines and dark details survive the reduction,
    and the drawing's outer edge is slate wherever the source had a dark edge there;
  - only the white around a drawing becomes see-through.
Out, in art/extras/: the same names as cut_extras.py (den, crops_herb, rw_herb_a..d, i_*, legs_slot, wx_*). The Den is 128 px wide (8 tiles); inventory icons are 32x32 and weather glyphs 24x24 (twice the game's pixel, shown at slot size, 10 Dec 2026); w_apple (the windfall on the ground), legs_slot, the herb crop and herb grass stay at the world's 16 px pixel.

Run: python3 tools/art/cut_extras_detail.py"""
import os, numpy as np
from PIL import Image
from scipy import ndimage
from scipy.cluster.vq import kmeans2
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'art', 'extras', 'source', 'bloom_extras_detail.png'); OUT = os.path.join(ROOT, 'art', 'extras')
SLATE = np.array([58, 58, 80])
DEN_W, IC, WX = 96, 32, 24   # the Den 6 tiles wide (8 looked too big on the farm, the developer 10 Dec 2026); inventory icons and weather glyphs at twice the pixel detail (10 Dec 2026, the developer)
SMALL = {'i_apple': ('w_apple', 142 / 16, 12), 'legs_slot': ('legs_slot', 112 / 16, 10)}   # also wanted at 16 px: the apple lies on the ground, the slot shape sits in a 20 px frame
# rows: source y range, source pixels per game pixel, colours per drawing, names left to right
ROWS = [((60, 440), 454 / DEN_W, 32, ['den']),
        ((560, 735), 10.0, 10, ['herb0', 'herb1', 'herb2', 'herb3', 'rw_herb_a', 'rw_herb_b', 'rw_herb_c', 'rw_herb_d']),
        ((750, 905), 142 / IC, 16, ['i_glow_stew', 'i_fish_stew', 'i_grilled_trout', 'i_cabbage_rolls', 'i_berry_tart', 'i_herb_broth', 'i_apple_crumble', 'i_apple', 'i_herb', 'i_s_herb']),
        ((930, 1080), 156 / IC, 16, ['i_kibble', 'i_veg_biscuit', 'i_glow_treat', 'i_fish_bites']),
        ((1110, 1250), 112 / IC, 14, ['i_copper_axe', 'i_copper_can', 'i_iron_can', 'i_gold_can', 'i_fiber_leggings', 'i_leather_leggings', 'i_bark_greaves', 'i_iron_greaves',
                                      'legs_slot', 'i_padded_cap', 'i_padded_jacket', 'i_padded_trousers', 'i_ironbark_shield', 'i_ironbark_bow', 'i_ironbark_staff']),
        ((1270, 1410), 101 / WX, 12, ['wx_sun', 'wx_cloud', 'wx_rain', 'wx_storm', 'wx_snow'])]
PAWED = ('i_kibble', 'i_veg_biscuit', 'i_glow_treat', 'i_fish_bites')
PAW = ['..S.S.S..', '.ScScScS.', '.ScScScS.', '..S.S.S..', '.SSSSSSS.', 'ScccccccS', 'ScccccccS', 'ScccccccS', '.SSSSSSS.']; PAW_COL = { 'S': (58, 58, 80, 255), 'c': (248, 224, 176, 255) }
GAP = 18   # columns of white that separate two drawings in a row
LINE, EDGE = .55, .22   # share of a block that must be dark line for it to stay a line (inside, and on the outer edge)

def dark(px): return px.max(-1) < 80   # outline and deep shadow in the source

def reduce(src, inside, k, ncol):
    h0, w0 = inside.shape; w, h = max(1, round(w0 / k)), max(1, round(h0 / k))
    box = lambda arr: np.asarray(Image.fromarray(arr.clip(0, 255).astype(np.uint8)).resize((w, h), Image.BOX)).astype(float)
    cov = box(inside * 255.) / 255; solid = cov >= .45
    col = box(src * inside[..., None]) / np.maximum(cov[..., None], 1e-3)
    dk = box((dark(src) & inside) * 255.) / 255 / np.maximum(cov, 1e-3)
    pal = src[inside & ~dark(src)].astype(float)
    if len(pal) > ncol * 4:
        np.random.seed(1); pal, _ = kmeans2(pal[::max(1, len(pal) // 6000)], ncol, minit='++', seed=1)
    out = np.zeros((h, w, 4), np.uint8)
    d = ((col[..., None, :] - pal[None, None]) ** 2).sum(-1); out[..., :3] = pal[d.argmin(-1)].clip(0, 255)
    lines = dk >= LINE; out[lines, :3] = SLATE   # a block that is mostly dark line stays a line
    ring = solid & ~ndimage.binary_erosion(solid, np.ones((3, 3)))
    out[ring & (dk >= EDGE), :3] = SLATE   # the outer edge is slate where the source had a dark edge
    out[..., 3] = np.where(solid, 255, 0); return out

def thin(img):
    '''one slate pixel round the outside, like the farmhouse (the developer, 10 Dec 2026: "make its edge a bit thinner more like our home"):
    the outer ring is slate, and slate just inside it takes the colour of the drawing beside it'''
    out = img.copy(); op = out[..., 3] > 0
    ring = op & ~ndimage.binary_erosion(op, np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]]))
    out[ring, :3] = SLATE
    isS = (out[..., :3] == SLATE).all(-1)
    second = op & ~ring & isS & ndimage.binary_dilation(ring, np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]]))
    h, w = op.shape; ys, xs = np.where(second)
    for y, x in zip(ys, xs):
        for r in (1, 2, 3):
            cand = [tuple(out[j, i, :3]) for j in range(max(0, y - r), min(h, y + r + 1)) for i in range(max(0, x - r), min(w, x + r + 1))
                    if op[j, i] and not ring[j, i] and not second[j, i] and not isS[j, i]]
            if cand: out[y, x, :3] = max(set(cand), key=cand.count); break
    return out

def main():
    a = np.asarray(Image.open(SRC).convert('RGB')).astype(int)
    ink = a.min(-1) < 236; made = {}; small = {}
    for (y0, y1), k, ncol, names in ROWS:
        band = ink[y0:y1]; cols = band.any(0); xs = np.where(cols)[0]; spans = []; s = xs[0]; p = xs[0]
        for x in xs[1:]:
            if x - p > GAP: spans.append((s, p + 1)); s = x
            p = x
        spans.append((s, p + 1)); assert len(spans) == len(names), (names[0], len(spans), 'found, wanted', len(names))
        for name, (x0, x1) in zip(names, spans):
            m = band[:, x0:x1]; ys = np.where(m.any(1))[0]; sub = a[y0 + ys[0]:y0 + ys[-1] + 1, x0:x1]; mm = m[ys[0]:ys[-1] + 1]
            wl, _ = ndimage.label(~mm); edge = set(wl[0]) | set(wl[-1]) | set(wl[:, 0]) | set(wl[:, -1]); edge.discard(0)
            inside = mm | (~np.isin(wl, list(edge)))   # white held inside a drawing is part of it
            if name in SMALL: n2, k2, c2 = SMALL[name]; small[n2] = reduce(sub, inside, k2, c2)
            if name != 'legs_slot': made[name] = reduce(sub, inside, k, ncol)
    def cell(img, w, h, bottom=True):
        c = np.zeros((h, w, 4), np.uint8); ih, iw = img.shape[:2]; img = img[max(0, ih - h):, :w]; ih, iw = img.shape[:2]
        ox = (w - iw) // 2; oy = h - ih if bottom else (h - ih) // 2; c[oy:oy + ih, ox:ox + iw] = img; return c
    os.makedirs(OUT, exist_ok=True)
    crops = np.zeros((32, 64, 4), np.uint8)
    for i in range(4): crops[:, i * 16:(i + 1) * 16] = cell(made.pop('herb%d' % i), 16, 32)
    Image.fromarray(crops).save(os.path.join(OUT, 'crops_herb.png'))
    den = thin(made.pop('den')); Image.fromarray(cell(den, DEN_W, den.shape[0])).save(os.path.join(OUT, 'den.png'))
    for n, im in made.items():
        s = WX if n.startswith('wx_') else 16 if n.startswith('rw_herb') else IC; c = cell(im, s, s, bottom=n.startswith('rw_herb'))
        if n in PAWED:   # the source's paw is too small to survive; stamp the game's usual paw in the corner instead
            for y, row in enumerate(PAW):
                for x, ch in enumerate(row):
                    if ch in PAW_COL: c[s - len(PAW) + y, s - len(PAW[0]) + x] = PAW_COL[ch]
        Image.fromarray(c).save(os.path.join(OUT, n + '.png'))
    for n, im in small.items(): Image.fromarray(cell(im, 16, 16)).save(os.path.join(OUT, n + '.png'))
    print('made den', den.shape[1], 'x', den.shape[0], ', crops_herb and', len(made), 'more')

if __name__ == '__main__': main()
