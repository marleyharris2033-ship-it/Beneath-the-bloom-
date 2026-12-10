"""Sunken Hollows: the developer's three ChatGPT sheets (10 Dec 2026) reduced to the game's 16 px pixel.

Sources in art/sunken_hollows/source/:
  swamp_tiles.png   8 x 8 cells of terrain (prompt B in design/sunken-hollows-plan.md): marsh grass, mud,
                    shallow water + its edges, deep water + its edges, poison pool + its edges, boardwalk,
                    flooded stone, grass-and-water corners.
  swamp_nature.png  trees, plants, lily pads, mushrooms, rocks and logs on a clear background.
  swamp_props.png   huts, ruins, bridges, fence, poison vent, lantern posts, cages, chests and shrines.

Each terrain cell becomes one 16 x 16 tile (the drawn cell less its frame line, box-averaged, then each pixel
given the nearest of that row's own colours). Each prop is cut with cut_extras_detail.reduce (a block that is
mostly dark line stays the slate outline), at the scale set per row in NATURE / PROPS so that sizes match the
Rootwood (its oak is 106 px wide, a cage 2 tiles, a chest 2 tiles).

Out, in art/sunken_hollows/: sh_t_<row>_<n>.png (tiles), sh_<name>.png (props) and preview.png, a sample
room with the farmer for the Art Bible's step 3 check. Nothing here is loaded by the game yet.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy.cluster.vq import kmeans2
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_extras_detail as CED
from cut_extras_detail import reduce

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'art', 'sunken_hollows', 'source'); OUT = os.path.join(ROOT, 'art', 'sunken_hollows')
CELL = 1254 / 8; INSET = 3   # the tile sheet's cells and the frame line drawn round each
TROWS = ['grass', 'mud', 'shallow', 'deep', 'poison', 'board', 'stone', 'corner']
TCOL = 12   # colours per terrain row

# props: (top, bottom) of the row in the source, source pixels per game pixel, colours, names left to right
NATURE = [((0, 545), 5.0, 24, ['willow', 'willow_s', 'deadtree']),
          ((545, 800), 9.0, 12, ['moss_branch', 'reeds', 'cattails', 'fern_curl', 'fern'], 62),   # thin dark-green leaves: a lower cut-off for what counts as outline
          ((800, 1020), 11.0, 12, ['lily_flower', 'lily_white', 'mush_purple', 'mush_orange', 'rocks']),
          ((1020, 1254), 9.0, 14, ['log', 'log_hollow', 'stump_water', 'boulder'])]
PROPS = [((0, 345), 7.0, 20, ['hut', 'hut_broken', 'arch', 'pillar']),
         ((345, 650), 8.0, 16, ['bridge_h', 'bridge_v', 'fence_broken', 'vent']),
         ((650, 960), 9.0, 16, ['lantern', 'lantern_lit', 'cage', 'cage_open']),
         ((960, 1254), 7.5, 18, ['chest', 'chest_open', 'shrine', 'shrine_lit'])]

def tiles():
    a = np.asarray(Image.open(os.path.join(SRC, 'swamp_tiles.png')).convert('RGB')).astype(float); out = {}
    for r, name in enumerate(TROWS):
        y0, y1 = round(r * CELL) + INSET, round((r + 1) * CELL) - INSET
        band = a[y0:y1]; px = band.reshape(-1, 3)[::37]
        np.random.seed(1); pal, _ = kmeans2(px, TCOL, minit='++', seed=1)
        for c in range(8):
            x0, x1 = round(c * CELL) + INSET, round((c + 1) * CELL) - INSET
            sm = np.asarray(Image.fromarray(band[:, x0:x1].astype(np.uint8)).resize((16, 16), Image.BOX)).astype(float)
            d = ((sm[..., None, :] - pal[None, None]) ** 2).sum(-1); t = np.zeros((16, 16, 4), np.uint8)
            t[..., :3] = pal[d.argmin(-1)].clip(0, 255); t[..., 3] = 255; out['sh_t_%s_%d' % (name, c)] = t
    return out

# The edges sheet (10 Dec 2026, the second ChatGPT tile sheet): three rows of 10 water-to-grass pieces (shallow, deep,
# poison), then 4 animation frames of each water (cells drawn 164 wide by about 115 tall) and 7 marsh grass tiles.
# The pieces are laid out for a dual grid: each sits on a corner where four tiles meet (see SH_EDGE in src/expedition.js):
#   0 grass above / water below, 1 water above, 2 grass left, 3 grass right, 4 grass only top-left, 5 grass only
#   bottom-left, 6 grass only bottom-right, 7 water only top-left, 8 another grass-above, 9 water only bottom-right.
# Each piece is saved with its water see-through (sh_e_<water>_<n>), so the animated water drawn under it shows.
ECELL = 164.2; WATERS = ['shallow', 'deep', 'poison']
AROWS = {'shallow': (494, 609), 'deep': (611, 721), 'poison': (723, 835)}; GROW = (837, 958)

def edges():
    a = np.asarray(Image.open(os.path.join(SRC, 'swamp_edges.png')).convert('RGB')).astype(float); out = {}
    def cut(y0, y1, x0, x1, pal):
        sm = np.asarray(Image.fromarray(a[y0:y1, x0:x1].astype(np.uint8)).resize((16, 16), Image.BOX)).astype(float)
        d = ((sm[..., None, :] - pal[None, None]) ** 2).sum(-1); t = np.zeros((16, 16, 4), np.uint8)
        t[..., :3] = pal[d.argmin(-1)].clip(0, 255); t[..., 3] = 255; return t
    gy0, gy1 = GROW; grass = a[gy0 + 3:gy1 - 3, 3:1150].reshape(-1, 3)[::23]
    np.random.seed(1); gpal, _ = kmeans2(grass, TCOL, minit='++', seed=1)
    for c in range(7): out['sh_t_marsh_%d' % c] = cut(gy0 + 3, gy1 - 3, round(c * ECELL) + 3, round((c + 1) * ECELL) - 3, gpal)
    for r, wn in enumerate(WATERS):
        y0, y1 = AROWS[wn]; water = a[y0 + 3:y1 - 3, 3:650].reshape(-1, 3)[::11]
        np.random.seed(1); wpal, _ = kmeans2(water, 10, minit='++', seed=1)
        for f in range(4): out['sh_w_%s_%d' % (wn, f)] = cut(y0 + 3, y1 - 3, round(f * ECELL) + 3, round((f + 1) * ECELL) - 3, wpal)
        ey0, ey1 = round(r * ECELL) + 3, round((r + 1) * ECELL) - 3; band = a[ey0:ey1]
        np.random.seed(1); epal, _ = kmeans2(band.reshape(-1, 3)[::29], 16, minit='++', seed=1)
        # a source pixel is water when it is nearer the water's own colours than the grass's
        near = lambda px, pal: ((px[..., None, :] - pal[None, None]) ** 2).sum(-1).min(-1)
        for c in range(10):
            x0, x1 = round(c * ECELL) + 3, round((c + 1) * ECELL) - 3; src = band[:, x0:x1]
            wet = (near(src, wpal) < near(src, gpal) * .8).astype(float) * 255
            wm = np.asarray(Image.fromarray(wet.astype(np.uint8)).resize((16, 16), Image.BOX)) > 140
            wm = ndimage.binary_opening(wm, np.ones((2, 2))) | (ndimage.binary_erosion(wm, np.ones((3, 3))))
            dry, n = ndimage.label(~wm)   # bits of 'grass' afloat in the water (lily pads, specks) go: the game draws its own lilies
            sizes = ndimage.sum(np.ones_like(dry), dry, range(1, n + 1)) if n else []
            for i in range(1, n + 1):
                part = dry == i; touch = part[0].any() or part[-1].any() or part[:, 0].any() or part[:, -1].any()
                if part.sum() < 8 or not touch or (part.sum() < 30 and part.sum() < max(sizes)): wm |= part
            t = cut(ey0, ey1, x0, x1, epal); t[wm, 3] = 0; out['sh_e_%s_%d' % (wn, c)] = t
    return out

def props(file, rows):
    a = np.asarray(Image.open(os.path.join(SRC, file)).convert('RGBA')).astype(int); out = {}
    solid = a[..., 3] > 128
    for (y0, y1), k, ncol, names, *dk in rows:
        CED.dark = (lambda c: lambda px: px.max(-1) < c)(dk[0] if dk else 80)
        band = solid[y0:y1]; lab, n = ndimage.label(ndimage.binary_dilation(band, iterations=8))
        objs = [(i + 1, s) for i, s in enumerate(ndimage.find_objects(lab)) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 8000]   # (the poison vent's loose bubbles are left out: effects are drawn separately)
        objs.sort(key=lambda o: o[1][1].start)
        assert len(objs) == len(names), (file, names[0], len(objs), 'found')
        for nm, (li, s) in zip(names, objs):
            m = band[s] & (lab[s] == li)
            sub = a[y0 + s[0].start:y0 + s[0].stop, s[1]][..., :3]; inside = m
            wl, _ = ndimage.label(~inside); edge = set(wl[0]) | set(wl[-1]) | set(wl[:, 0]) | set(wl[:, -1]); edge.discard(0)
            inside = inside | ~np.isin(wl, list(edge))
            im = reduce(sub, inside, k, ncol)
            ys, xs = np.where(im[..., 3] > 0); out['sh_' + nm] = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return out

def main():
    os.makedirs(OUT, exist_ok=True); made = {}
    made.update(tiles()); made.update(edges()); made.update(props('swamp_nature.png', NATURE)); made.update(props('swamp_props.png', PROPS))
    for k, im in made.items(): Image.fromarray(im).save(os.path.join(OUT, k + '.png'))
    print('made', len(made), 'pieces:', ', '.join('%s %dx%d' % (k, v.shape[1], v.shape[0]) for k, v in made.items() if not k.startswith('sh_t_')))

if __name__ == '__main__': main()
