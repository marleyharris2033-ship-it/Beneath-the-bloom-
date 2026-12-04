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
NCOL = { 'cragbadger': 16, 'acorrel': 28, 'brookdart': 24, 'fernhart': 24 }
# Where ChatGPT drew a row facing the wrong way: (source row, column) -> (row, column, mirrored) to use instead.
# Brookdart: its "left attack" row faces right (mirrored here), and its "back attack" row is a side view (the back walk frames stand in).
SWAP = { 'brookdart': { **{ (3, c): (3, c, True) for c in range(4) }, **{ (7, c): (6, 4 + c, False) for c in range(4) } } }
CELLS = { 'fernhart': 48 }   # a slight creature drawn small in its frame gets a bigger cell, so its face keeps enough pixels (feet line = cell - 3)
EYES = { 'fernhart': (0, 0) }
# Eyes placed by hand, where the picture is too small or soft for them to be found (Fernhart's sheet has 128 px frames and green eyes).
# Per direction (0 front, 1 left, 2 right): a 2 x 2 eye whose top-left is (dx, dy) from the head's anchor, with the white in column wx.
# The anchor is the middle of the top quarter of the creature (its antlers) and its top edge, so the eyes ride with the head in every frame.
EYE_AT = { 'fernhart': { 0: [(-5, 20, 0), (4, 20, 0)], 1: [(-9, 18, 0)], 2: [(7, 17, 1)] } }   # name: (front, side) eyes showing, where it isn't the usual (2, 1)
def reduce(name):
    src = Image.open(os.path.join(SRC, name + '.png')).convert('RGBA'); a = np.asarray(src).astype(float); W = CELL * N; f = src.width / W
    white = (a[..., 3] >= 128) & (a[..., :3].min(2) > 238); wl, wn = ndimage.label(white); wsz = ndimage.sum(white, wl, range(1, wn + 1))
    op = (a[..., 3] >= 128) & ~np.isin(wl, [i + 1 for i, z in enumerate(wsz) if z > 2000])   # opaque, and not the white paper (a white shine inside the creature stays)
    box = lambda arr: np.asarray(Image.fromarray(arr.astype(np.uint8)).resize((W, W), Image.BOX)).astype(float)
    pm, ma = box(a[..., :3] * op[..., None]), box(op * 255) / 255
    col = np.where(ma[..., None] > 0, pm / np.maximum(ma[..., None], 1e-3), 0).clip(0, 255).astype(np.uint8); solid = ma >= .5
    qa = np.asarray(Image.fromarray(col).quantize(NCOL.get(name, 16), method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')).copy(); qa[qa.max(2) < 85] = SLATE
    # the whites of the eyes. Found in the full-size picture, not guessed from the small one: a small bright spot ringed by dark is the glint
    # in an eye. Each becomes exactly one white pixel where that eye is, with a dark pixel under it, so the eyes sit still from frame to frame.
    lum = a[..., :3] @ np.array([.3, .59, .11]); dark = (lum < 85) & op; cw = src.width / N; eyes = []; nf, ns_ = EYES.get(name, (2, 1))
    for r in range(N):
        for c in range(N if r % 2 == 0 else 4):   # the second row of a direction: only its four attack frames have open eyes
            want = [nf, ns_, ns_, 0][r // 2]; y0, x0 = int(r * cw), int(c * cw); cell = (slice(y0, int((r + 1) * cw)), slice(x0, int((c + 1) * cw)))
            if not want or not op[cell].any(): continue
            ys, xs = np.where(op[cell]); top, hgt, lft, wid = ys.min(), max(1, ys.max() - ys.min()), xs.min(), max(1, xs.max() - xs.min()); got = []
            # 1. a glint: a tiny bright patch fully walled in by dark (the body is one huge walled-in patch, a glint is a small one)
            d = dark[cell]; spots, _ = ndimage.label(ndimage.binary_fill_holes(d) & ~d)
            for i, sl in enumerate(ndimage.find_objects(spots)):
                m = spots[sl] == i + 1
                cy, cx = ndimage.center_of_mass(m); cy += sl[0].start; cx += sl[1].start
                if 2 <= m.sum() <= 45 and a[cell][sl][..., :3].min(2)[m].max() >= 185 and .2 <= (cy - top) / hgt <= .7: got.append((cx, cy))   # on the face, not a shine on a crest or a claw
            # 2. an eye drawn as a solid dark dot: a compact dark blob on the face. Ears and brows sit higher, so the lowest such blobs are the eyes.
            if len(got) < want:
                blobs, _ = ndimage.label(d); cand = []
                for i, sl in enumerate(ndimage.find_objects(blobs)):
                    m = blobs[sl] == i + 1; h, w = m.shape; cy, cx = sl[0].start + h / 2, sl[1].start + w / 2
                    if 40 <= m.sum() <= 260 and max(h, w) <= 26 and min(h, w) / max(h, w) >= .55 and .2 <= (cy - top) / hgt <= .68 and all(abs(cx - gx) + abs(cy - gy) > 10 for gx, gy in got): cand.append((cx, cy - h * .2))
                cand.sort(key=lambda e: -e[1]); ref = got[0][1] if got else (cand[0][1] if cand else 0)
                for e in cand:
                    if len(got) < want and abs(e[1] - ref) < hgt * .1 and all(abs(e[0] - g[0]) > wid * .12 for g in got): got.append(e)
            if len(got) > want and want == 2:   # too many bright specks: the two eyes are the pair most level with each other
                pairs = [(abs(p[1] - q[1]), p, q) for i, p in enumerate(got) for q in got[i + 1:] if abs(p[0] - q[0]) > wid * .12]; got = list(min(pairs)[1:]) if pairs else got
            eyes += [(int((x0 + x) / f), int((y0 + y) / f)) for x, y in got[:want]]
    lab, n = ndimage.label(solid); sz = ndimage.sum(solid, lab, range(1, n + 1)); solid = np.isin(lab, [i + 1 for i, z in enumerate(sz) if z >= 40])
    pad = np.pad(solid, 1); edge = solid & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]); qa[edge] = SLATE
    eyes = [(x, y) for x, y in eyes if solid[y, x] and not edge[y, x]]
    return Image.fromarray(np.dstack([qa, solid.astype(np.uint8) * 255]), 'RGBA').copy(), eyes
def frame(sheet, r, c, swap=None):   # one source frame, stood on the feet line, keeping its sideways place
    r, c, flip = (swap or {}).get((r, c), (r, c, False)); o = Image.new('RGBA', (CELL, CELL))
    # The creature is the biggest connected shape whose middle lies in this cell. Taking the whole shape (not a square cut) keeps a crest
    # that pokes over ChatGPT's uneven grid lines, and leaves out loose droplets, sparks and thrown things: those are effects, which the
    # game draws itself (Art Bible s.4).
    if not hasattr(sheet, '_shapes'):
        a = np.asarray(sheet); lab, n = ndimage.label(a[..., 3] > 0); sheet._lab = lab; sheet._shapes = {}
        for i, sl in enumerate(ndimage.find_objects(lab)):
            m = lab[sl] == i + 1; cy, cx = ndimage.center_of_mass(m); key = (int((sl[0].start + cy) // CELL), int((sl[1].start + cx) // CELL))
            if m.sum() > sheet._shapes.get(key, (0,))[0]: sheet._shapes[key] = (int(m.sum()), i + 1, sl)
    if (r, c) not in sheet._shapes: return o
    _, k, sl = sheet._shapes[r, c]; a = np.asarray(sheet)[sl].copy(); a[sheet._lab[sl] != k] = 0; s = Image.fromarray(a, 'RGBA')
    if s.height > CELL or s.width > CELL: s = s.crop((0, 0, min(s.width, CELL), min(s.height, CELL)))
    x = sl[1].start - c * CELL
    if flip: s = s.transpose(Image.FLIP_LEFT_RIGHT); x = CELL - x - s.width
    o.alpha_composite(s, (max(0, min(CELL - s.width, x)), max(0, min(CELL - s.height, FEET - s.height)))); return o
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
        counts = [len(rel[r, c]) for c in range(N) if rel[r, c]]; want = max(counts) if counts else 0
        good = [c for c in range(N) if len(rel[r, c]) == want and want]
        if not good: continue
        # where the eyes usually are in this direction (the middle value over its frames). A frame whose find is within a pixel of that keeps
        # it, so the eyes follow a real head movement; anything further off was a stray speck and takes the usual place.
        usual = [tuple(int(np.median([rel[r, c][k][i] for c in good])) for i in (0, 1)) for k in range(want)]
        for c in range(N):
            L = rel[r, c] if len(rel[r, c]) == want else []; rel[r, c] = [L[k] if L and abs(L[k][0] - usual[k][0]) <= 1 and abs(L[k][1] - usual[k][1]) <= 1 else usual[k] for k in range(want)]
        for c in range(4):   # the attack frames below: an eye only where one was really seen, near where this direction's eyes sit
            rel[r + 1, c] = [e for e in rel[r + 1, c] if any(abs(e[0] - u[0]) <= 4 and abs(e[1] - u[1]) <= 4 for u in usual)][:want]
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
    global CELL, FEET; CELL = CELLS.get(name, 40); FEET = CELL - 3
    red, found = reduce(name); per = settle(red, found); S = Image.new('RGBA', (CELL * 4, CELL * 14)); put = lambda row, i, im: S.alpha_composite(im, (i * CELL, row * CELL))
    sw = SWAP.get(name)
    for d in range(4):   # front, left, right, back are the game's down, left, right, up
        a, b = d * 2, d * 2 + 1
        for i in range(4): put(10 + d, i, frame(red, a, i, sw)); put(d, i, frame(red, a, 4 + i, sw)); put(4 + d, i, frame(red, b, i, sw))
    put(8, 0, frame(red, 1, 4, sw)); put(8, 1, frame(red, 1, 5, sw))   # hit: the first two frames of the front collapse
    for i in range(4): put(9, i, frame(red, 1, 4 + i, sw))
    for d, L in EYE_AT.get(name, {}).items():
        for row, cols in ((d, range(4)), (4 + d, range(4)), (10 + d, range(4))):
            for i in cols:
                f = S.crop((i * CELL, row * CELL, (i + 1) * CELL, (row + 1) * CELL)); bb = f.getbbox()
                if not bb: continue
                al = np.asarray(f.crop(bb))[..., 3] > 0; ax = int(round(np.nonzero(al[:max(1, al.shape[0] // 4)])[1].mean()))
                for dx, dy, wx in L:
                    for j in range(2):
                        for k in range(2):
                            x, y = i * CELL + bb[0] + ax + dx + k, row * CELL + bb[1] + dy + j
                            if S.getpixel((x, y))[3]: S.putpixel((x, y), (0xF8, 0xF8, 0xF8, 255) if (j == 0 and k == wx) else SLATE + (255,))
    S.save(os.path.join(OUT, name + '_sheet.png')); print(name, 'eyes per frame:', {r: [per.get((r, c), 0) for c in range(N)] for r in range(N)}); return S
if __name__ == '__main__':
    for n in (sys.argv[1:] or [f[:-4] for f in sorted(os.listdir(SRC)) if f.endswith('.png')]): build(n)
