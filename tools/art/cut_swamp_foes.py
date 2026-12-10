"""The Sunken Hollows foes drawn by the developer (10 Dec 2026, ChatGPT sheets, "I have the faces and enemies for the second region"):
Drowned Goblin, Sludge Slime, Fen Hound, Drowned Spearman, Bog Hunter and the Mire Ogre (elite), replacing the recoloured stand-ins.
Source (art/sunken_hollows/source/foes/en_sh_<name>.png): the same 8 x 8 layout as the Bloombeasts' sheets (two rows a direction, front,
left, right, back: idle 4 + walk 4, then attack 4, a flinch and the fall). Each sheet is reduced in one go by the Bloombeast cutter
(tools/art/cut_rootwood_sheets.py: block averages, a short palette, the slate outline, loose slashes and arrows dropped; no eye glints,
these are foes) at the size in SIZE (how tall the creature stands, front view, in game pixels), then every frame is stood on the game's
64 px foe cell with its feet on y = 56, in the row layout the expedition reads (ui_rw's en rows; the side view faces right and is flipped).
Out: art/sunken_hollows/foes/en_sh_<name>.png and en_sh_<name>.json (cols, rows). tools/build/hollows_assets.py uses them over the stand-ins.
Usage: python3 tools/art/cut_swamp_foes.py [name ...]"""
import os, sys, json, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); sys.path.insert(0, HERE)
import cut_rootwood_sheets as T
SRC = os.path.join(ROOT, 'art', 'sunken_hollows', 'source', 'foes'); OUT = os.path.join(ROOT, 'art', 'sunken_hollows', 'foes'); C = 64
SIZE = { 'en_sh_gob': 20, 'en_sh_slime': 15, 'en_sh_hound': 18, 'en_sh_spear': 24, 'en_sh_hunter': 23, 'en_sh_brute': 32, 'en_sh_chief': 36, 'en_sh_marigold': 33 }   # front-view height in game pixels (the farmer stands 22)
NCOL = { 'en_sh_chief': 40, 'en_sh_marigold': 36, 'en_sh_hound': 40, 'en_sh_gob': 36, 'en_sh_hunter': 36 }   # more colours where the reduction muddied a bright mane or hood
KMEANS = { 'en_sh_chief': 6, 'en_sh_marigold': 5, 'en_sh_hound': 4, 'en_sh_gob': 4, 'en_sh_hunter': 4 }
SWAP = {}   # (source row, column): (row, column, mirrored) for frames drawn the wrong way round or with an effect stuck on
ROWS = { 'idle_d': [(0, c) for c in range(4)], 'idle_s': [(4, c) for c in range(4)], 'idle_u': [(6, c) for c in range(4)],
         'walk_d': [(0, c) for c in range(4, 8)], 'walk_s': [(4, c) for c in range(4, 8)], 'walk_u': [(6, c) for c in range(4, 8)],
         'atk_d': [(1, c) for c in range(4)], 'atk_s': [(5, c) for c in range(4)], 'atk_u': [(7, c) for c in range(4)],
         'hit': [(1, 4), (1, 4)], 'die': [(1, c) for c in range(4, 8)] }
# the Bog Mother (10 Dec 2026) is cut on the foes' layout as en_sh_chief; Marigold freed (her second sheet: the second front row is eating a
# fish, then falling asleep) is a camp creature, not a foe: her own short sheet wl_marigold (rows idle, walk, eat, sleep, side idle facing right)
MARI = { 'idle': [(0, c) for c in range(4)], 'walk': [(0, c) for c in range(4, 8)], 'eat': [(1, c) for c in range(4)],
         'sleep': [(1, c) for c in range(4, 8)], 'side': [(4, c) for c in range(4)] }
ORDER = ['idle_d', 'idle_s', 'idle_u', 'walk_d', 'walk_s', 'walk_u', 'atk_d', 'atk_s', 'atk_u', 'hit', 'die']
def cut(name):
    a = np.asarray(Image.open(os.path.join(SRC, name + '.png')).convert('RGBA'))[..., 3] > 128; u = a.shape[1] / 8
    sl = a[:int(u), :int(u)]; ys = np.where(sl.any(1))[0]; tall = ys.max() - ys.min() + 1
    T.SRC = SRC; T.CELL = max(16, round(u * SIZE[name] / tall)); T.FEET = T.CELL - 3
    T.NCOL[name] = NCOL.get(name, 28); T.KMEANS[name] = KMEANS.get(name, 0); T.LOOSE[name] = (1200, 4); T.EYES[name] = (0, 0)
    red, _ = T.reduce(name); rows = MARI if name == 'en_sh_marigold' else ROWS; order = list(rows) if rows is MARI else ORDER
    sheet = Image.new('RGBA', (4 * C, len(order) * C)); meta = {}
    for r, n in enumerate(order):
        for i, (sr, sc) in enumerate(rows[n]):
            f = T.frame(red, sr, sc, SWAP.get(name)); bb = f.getbbox()
            if not bb: continue
            sheet.alpha_composite(f, (i * C + (C - T.CELL) // 2, r * C + 56 - T.FEET))
        meta[n] = [r, len(rows[n])]
    if rows is MARI: sheet.save(os.path.join(OUT, 'wl_marigold.png')); print(name, 'cell', T.CELL); return
    sheet.save(os.path.join(OUT, name + '.png')); json.dump({ 'cols': 4, 'rows': meta, 'side': False }, open(os.path.join(OUT, name + '.json'), 'w'))
    print(name, 'cell', T.CELL)
if __name__ == '__main__':
    for n in sys.argv[1:] or list(SIZE): cut(n)
