"""Map sprites for the Rootwood Fablemon, cut from the user's ChatGPT animation sheets (4 Dec 2026).
Source (art/fablemon/source/sheets/<name>.png): 8 x 8 frames, about 157 px a frame, soft-edged, on a see-through or white ground.
Two rows for each direction, in the order front, left, right, back:
  first row   idle (4 frames), walk (4 frames)
  second row  attack (4 frames), then flinching and fainting (4 frames)
The whole sheet is reduced in one go, so every frame shares one pixel grid and one short palette: each game pixel takes the average of
its block, near-black becomes the slate outline #3A3A50, the silhouette gets the outline, specks are dropped. The whites of the eyes
are kept: each eye's glint is found in the full-size picture and becomes one white pixel in that place. Each frame is then stood on the feet line (they drift in
the source) and keeps its own sideways position, so lunges survive.
Game sheet (art/fablemon/<name>_sheet.png): 40 px cells, feet on y = 37, 4 columns x 14 rows:
  rows 0-3 walk down/left/right/up · rows 4-7 attack · row 8 hit (2) · row 9 faint (4) · rows 10-13 idle
Usage: python3 tools/art/cut_rootwood_sheets.py [name ...]"""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC, OUT = os.path.join(ROOT, 'art', 'fablemon', 'source', 'sheets'), os.path.join(ROOT, 'art', 'fablemon')
N, CELL, FEET, SLATE = 8, 40, 37, (0x3A, 0x3A, 0x50)   # 40 px cells put a creature at about 28 px tall, like the game's other base forms beside the 22 px farmer
NCOL = { 'cragbadger': 16 }
def reduce(name):
    src = Image.open(os.path.join(SRC, name + '.png')).convert('RGBA'); a = np.asarray(src).astype(float); W = CELL * N; f = src.width / W
    op = (a[..., 3] >= 128) & ~(a[..., :3].min(2) > 238)   # opaque, and not the white paper
    box = lambda arr: np.asarray(Image.fromarray(arr.astype(np.uint8)).resize((W, W), Image.BOX)).astype(float)
    pm, ma = box(a[..., :3] * op[..., None]), box(op * 255) / 255
    col = np.where(ma[..., None] > 0, pm / np.maximum(ma[..., None], 1e-3), 0).clip(0, 255).astype(np.uint8); solid = ma >= .5
    qa = np.asarray(Image.fromarray(col).quantize(NCOL.get(name, 16), method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')).copy(); qa[qa.max(2) < 85] = SLATE
    # the whites of the eyes. Found in the full-size picture, not guessed from the small one: a small bright spot ringed by dark is the glint
    # in an eye. Each becomes exactly one white pixel where that eye is, with a dark pixel under it, so the eyes sit still from frame to frame.
    lum = a[..., :3] @ np.array([.3, .59, .11]); dark = (lum < 80) & op; spots, ns = ndimage.label(ndimage.binary_fill_holes(dark) & ~dark); eyes = []
    for i, sl in enumerate(ndimage.find_objects(spots)):   # every patch fully walled in by dark; the body itself is one huge patch, a glint is a tiny bright one
        m = spots[sl] == i + 1; area = int(m.sum())
        if not 2 <= area <= 45 or a[sl][..., :3].min(2)[m].max() < 185: continue
        cy, cx = ndimage.center_of_mass(m); eyes.append((int((sl[1].start + cx) / f), int((sl[0].start + cy) / f)))
    lab, n = ndimage.label(solid); sz = ndimage.sum(solid, lab, range(1, n + 1)); solid = np.isin(lab, [i + 1 for i, z in enumerate(sz) if z >= 40])
    pad = np.pad(solid, 1); edge = solid & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]); qa[edge] = SLATE
    eyes = [(x, y) for x, y in eyes if solid[y, x] and not edge[y, x]]
    return Image.fromarray(np.dstack([qa, solid.astype(np.uint8) * 255]), 'RGBA').copy(), eyes
def frame(sheet, r, c):   # one source frame, stood on the feet line, keeping its sideways place
    f = sheet.crop((c * CELL, r * CELL, (c + 1) * CELL, (r + 1) * CELL)); bb = f.getbbox(); o = Image.new('RGBA', (CELL, CELL))
    if bb: s = f.crop(bb); o.alpha_composite(s, (max(0, min(CELL - s.width, bb[0])), max(0, FEET - s.height)))
    return o
def settle(red, found):
    """Eyes that stay put. In the idle and walk rows every frame of a direction must show the same number of eyes (two from the front, one
    from the side, none from behind). A frame where the picture's glint was too faint to find, or where an extra speck was found, takes its
    eyes from the nearest good frame in the row, measured from the top-left of the creature, so they sit in the same place on its face."""
    rel = {}; box = {}
    for r in range(N):
        for c in range(N):
            bb = red.crop((c * CELL, r * CELL, (c + 1) * CELL, (r + 1) * CELL)).getbbox(); box[r, c] = bb
            rel[r, c] = sorted((x - c * CELL - bb[0], y - r * CELL - bb[1]) for x, y in found if x // CELL == c and y // CELL == r) if bb else []
    for r in range(0, N, 2):
        counts = [len(rel[r, c]) for c in range(N) if rel[r, c]]; want = max(set(counts), key=counts.count) if counts else 0
        good = [c for c in range(N) if len(rel[r, c]) == want and want]
        for c in range(N):
            if len(rel[r, c]) != want and good: rel[r, c] = list(rel[r, min(good, key=lambda g: abs(g - c))])
        for c in range(4):   # the attack frames below: never more eyes than this direction has, and only where they were really seen
            if len(rel[r + 1, c]) > want: ref = rel[r, good[0]] if good else []; rel[r + 1, c] = sorted(rel[r + 1, c], key=lambda e: min([abs(e[0] - q[0]) + abs(e[1] - q[1]) for q in ref] or [0]))[:want]
        for c in range(4, N): rel[r + 1, c] = []   # flinching and fainting: eyes shut
    px = red.load()
    for (r, c), L in rel.items():
        for ex, ey in L:
            x, y = c * CELL + box[r, c][0] + ex, r * CELL + box[r, c][1] + ey
            if not (0 <= x < red.width and 0 <= y < red.height) or not px[x, y][3]: continue
            px[x, y] = (0xF8, 0xF8, 0xF8, 255)
            if y + 1 < red.height and px[x, y + 1][3]: px[x, y + 1] = SLATE + (255,)
    return {k: len(v) for k, v in rel.items()}
def build(name):
    red, found = reduce(name); per = settle(red, found); S = Image.new('RGBA', (CELL * 4, CELL * 14)); put = lambda row, i, im: S.alpha_composite(im, (i * CELL, row * CELL))
    for d in range(4):   # front, left, right, back are the game's down, left, right, up
        a, b = d * 2, d * 2 + 1
        for i in range(4): put(10 + d, i, frame(red, a, i)); put(d, i, frame(red, a, 4 + i)); put(4 + d, i, frame(red, b, i))
    put(8, 0, frame(red, 1, 4)); put(8, 1, frame(red, 1, 5))   # hit: the first two frames of the front collapse
    for i in range(4): put(9, i, frame(red, 1, 4 + i))
    S.save(os.path.join(OUT, name + '_sheet.png')); print(name, 'eyes per frame:', {r: [per.get((r, c), 0) for c in range(N)] for r in range(N)}); return S
if __name__ == '__main__':
    for n in (sys.argv[1:] or [f[:-4] for f in sorted(os.listdir(SRC)) if f.endswith('.png')]): build(n)
