#!/usr/bin/env python3
"""The developer's item sheets from Bloom_Artwork.zip (14 Dec 2026), drawn by ChatGPT at high detail on a see-through ground, in the
order the prompts asked for (the Docs page "Beneath the Bloom: Art Prompts for Everything Still Needed", "Item icons"):
  art/items_bloom/source/Items_1.png  the swamp's 28 (the order of ITEM_ART in tools/build/hollows_assets.py)
  art/items_bloom/source/Items_2.png  Bloombeast food, the five training treats, the herb and its seeds, the two eggs
  art/items_bloom/source/Nest.png     the nest eggs are found in on runs
  art/items_bloom/source/Herb.png, Marshlily.png   four growing stages each (crops_herb, crops_marsh, 16 x 32 a stage)
Each drawing is found as one island of colour (its own parts joined), the islands read in rows, top to bottom, left to right.
Every drawing on a sheet is reduced by the same amount, so sizes stay in step, the same way as tools/art/cut_extras_detail.py:
each game pixel takes the average of its block, then the nearest of that drawing's own colours; a block that is mostly dark line
becomes the slate outline #3A3A50, and so does the outer edge where the source is dark there. No pixel is moved afterwards.
Inventory icons are 32 x 32 (twice the world's pixel, shown at slot size, like the extras); the pieces that stand in the world
(the willow chair and bench, the swamp lantern, reed thatch, the reed basket, the nest) are cut at the world's 16 px pixel, to the
width they take on the farm (WORLD). Icons that already have a drawing of the developer's in the game are skipped (SKIP).
Out: art/items_bloom/<key>.png, which build.py loads over the stand-ins.

Run: python3 tools/art/cut_bloom_items.py"""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_extras_detail as XD
from cut_extras_detail import reduce
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'art', 'items_bloom', 'source'); OUT = os.path.join(ROOT, 'art', 'items_bloom')
IC = 32
SHEETS = {
    'Items_1': ['i_mirewillow_log', 'i_mirewillow_seed', 'i_bog_reed', 'i_peat', 'i_marshlily', 'i_s_marshlily', 'i_mirewillow_bow',
                'i_mirewillow_staff', 'i_mirewillow_shield', 'i_willow_rod', 'i_reed_bait', 'i_reed_net', 'i_reed_bedding', 'o_reed_basket',
                'o_willow_chair', 'o_willow_bench', 'o_swamp_lantern', 'o_reed_thatch', 'i_mire_fang', 'i_bogvine_trident', 'i_bm_helm',
                'i_bm_boots', 'i_vine_hoe', 'i_angler_trident', 'i_pips_pack', 'i_bog_pearl', 'i_glowfin', 'i_chef_hat'],
    'Items_2': ['i_kibble', 'i_veg_biscuit', 'i_glow_treat', 'i_xp_treat_0', 'i_xp_treat_1', 'i_xp_treat_2', 'i_xp_treat_3', 'i_xp_treat_4',
                'i_herb', 'i_s_herb', 'i_egg_rootwood', 'i_egg_hollows'],
    'Nest': ['rw_nest'],
}
# world pieces: (width in game pixels, colours); they stand on the bottom of their picture
WORLD = {'o_reed_basket': (16, 14), 'o_willow_chair': (16, 14), 'o_willow_bench': (40, 16), 'o_swamp_lantern': (14, 14), 'o_reed_thatch': (20, 12), 'rw_nest': (20, 16, .75)}   # the nest is mostly dark twigs: a block must be 3/4 dark line to turn to outline, or its bowl goes slate
CROP = {'Herb': ('crops_herb', .85), 'Marshlily': ('crops_marsh', .7)}   # the growing stages (art/items_bloom/source/Herb.png, Marshlily.png)
SKIP = {'i_kibble', 'i_veg_biscuit', 'i_glow_treat', 'i_herb', 'i_s_herb'}   # the developer's extras sheet (10 Dec 2026) already drew these

def islands(a):
    op = a[..., 3] > 100
    lab, n = ndimage.label(ndimage.binary_dilation(op, iterations=6))   # a drawing's loose bits (sparkles, a line) stay with it
    objs = ndimage.find_objects(lab); out = []
    for i, sl in enumerate(objs):
        m = (lab[sl] == i + 1) & op[sl]
        out.append((sl, m))
    med = np.median([m.sum() for _, m in out]); out = [o for o in out if o[1].sum() > med * .08]   # specks and sparkles that strayed far are dropped
    # rows: group by vertical middle
    out.sort(key=lambda o: (o[0][0].start + o[0][0].stop) / 2); rows = []
    for o in out:
        cy = (o[0][0].start + o[0][0].stop) / 2; h = o[0][0].stop - o[0][0].start
        if rows and abs(cy - rows[-1][0]) < h * .5: rows[-1][1].append(o)
        else: rows.append([cy, [o]])
    return [o for _, r in rows for o in sorted(r, key=lambda o: o[0][1].start)]

def cell(img, w, h, bottom=False):
    c = np.zeros((h, w, 4), np.uint8); ih, iw = img.shape[:2]; img = img[max(0, ih - h):, :w]; ih, iw = img.shape[:2]
    ox = (w - iw) // 2; oy = h - ih if bottom else (h - ih) // 2; c[oy:oy + ih, ox:ox + iw] = img; return c

def main():
    os.makedirs(OUT, exist_ok=True); made = 0
    for sheet, names in SHEETS.items():
        a = np.asarray(Image.open(os.path.join(SRC, sheet + '.png')).convert('RGBA')).astype(int)
        isl = islands(a); assert len(isl) == len(names), (sheet, len(isl), 'found, wanted', len(names))
        big = sorted(max(sl[0].stop - sl[0].start, sl[1].stop - sl[1].start) for sl, _ in isl)[int(len(isl) * .9) - 1 if len(isl) > 1 else 0]
        k = big / 29   # the largest drawings fill about 29 of the icon's 32 pixels
        for name, (sl, m) in zip(names, isl):
            if name in SKIP: continue
            sub = a[sl][..., :3]
            if name in WORLD:
                w, nc, *ln = WORLD[name]; XD.LINE = ln[0] if ln else .55; im = reduce(sub, m, m.shape[1] / w, nc); XD.LINE = .55
                H = -(-im.shape[0] // 8) * 8; Image.fromarray(cell(im, w, max(16, H), bottom=True)).save(os.path.join(OUT, name + '.png'))
            else:
                im = reduce(sub, m, k, 16); Image.fromarray(cell(im, IC, IC)).save(os.path.join(OUT, name + '.png'))
            made += 1
    for sheet, (key, line) in CROP.items():   # four growing stages, 16 x 32 each, every stage reduced by the same amount so the ripe one is the widest the tile allows
        a = np.asarray(Image.open(os.path.join(SRC, sheet + '.png')).convert('RGBA')).astype(int); isl = sorted(islands(a), key=lambda o: o[0][1].start); assert len(isl) == 4, (sheet, len(isl))   # one row: left to right
        k = max(sl[1].stop - sl[1].start for sl, _ in isl) / 15; out = np.zeros((32, 64, 4), np.uint8)
        XD.LINE = line   # thick source outlines on small plants: only blocks mostly of line stay line (the herb's are thickest)
        for i, (sl, m) in enumerate(isl): out[:, i * 16:(i + 1) * 16] = cell(reduce(a[sl][..., :3], m, k, 14), 16, 32, bottom=True)
        XD.LINE = .55
        Image.fromarray(out).save(os.path.join(OUT, key + '.png')); made += 1
    print('made', made, 'pictures in art/items_bloom')

if __name__ == '__main__': main()
