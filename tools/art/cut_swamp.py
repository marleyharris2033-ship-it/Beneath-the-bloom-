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
    made.update(tiles()); made.update(props('swamp_nature.png', NATURE)); made.update(props('swamp_props.png', PROPS))
    for k, im in made.items(): Image.fromarray(im).save(os.path.join(OUT, k + '.png'))
    print('made', len(made), 'pieces:', ', '.join('%s %dx%d' % (k, v.shape[1], v.shape[0]) for k, v in made.items() if not k.startswith('sh_t_')))

if __name__ == '__main__': main()
