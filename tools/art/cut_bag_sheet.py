#!/usr/bin/env python3
"""Hollis's bag opening: reduce the ChatGPT sheet (art/opening/source/hollis_bag_8x8.png, 8x8 frames) to the game's
art/opening/hollis_bag_sheet.png (8x8 frames of 96 px). Every frame is first lined up on the bag's base (its bottom edge and
the middle of its lower half) in the full-size picture, so the bag sits still from frame to frame; then the whole sheet is
reduced at once (block average), cut to a short palette, and near-black becomes the slate outline. ChatGPT draws; this reduces."""
import os, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'art', 'opening', 'source', 'hollis_bag_8x8.png'); OUT = os.path.join(ROOT, 'art', 'opening', 'hollis_bag_sheet.png')
N, CELL, BIG, NCOL, SLATE, BASE, SCALE = 8, 96, 4, 28, (58, 58, 80), 93, .58   # BASE: the row the bag's bottom edge sits on; SCALE: game pixels per source pixel

def main():
    src = Image.open(SRC).convert('RGBA'); a = np.asarray(src).astype(float); H, W = a.shape[:2]
    white = (a[..., 3] >= 128) & (a[..., :3].min(2) > 236); wl, wn = ndimage.label(white); wsz = ndimage.sum(white, wl, range(1, wn + 1))
    op = (a[..., 3] >= 128) & ~np.isin(wl, [i + 1 for i, z in enumerate(wsz) if z > 1500])   # not the white paper
    S = CELL * BIG; big = np.zeros((N * S, N * S, 4)); k = BIG * SCALE   # each frame is laid on a 4x cell, lined up, then reduced
    lab, n = ndimage.label(op); sz = ndimage.sum(op, lab, range(1, n + 1)); cen = ndimage.center_of_mass(op, lab, range(1, n + 1)); box_ = ndimage.find_objects(lab)
    for r in range(N):
        for c in range(N):
            mine = [i for i in range(n) if int(cen[i][0] * N / H) == r and int(cen[i][1] * N / W) == c and sz[i] > 12]   # pieces are found over the whole sheet, so a clasp that pokes over the grid line stays whole
            if not mine: continue
            b = max(mine, key=lambda i: sz[i]); sl = box_[b]; m = lab[sl] == b + 1; y0, x0 = sl[0].start, sl[1].start
            ys, xs = np.where(m); bot = ys.max(); low = xs[ys > bot - (bot - ys.min()) * .35]; cx = (low.min() + low.max()) / 2
            cell = np.dstack([a[sl][..., :3] * m[..., None], m * 255.]).astype(np.uint8)
            im = Image.fromarray(cell, 'RGBA'); im = im.resize((round(im.width * k), round(im.height * k)), Image.BICUBIC)
            px, py = round(c * S + S / 2 - cx * k), round(r * S + BASE * BIG - (bot + 1) * k); arr = np.asarray(im).astype(float); h, w = arr.shape[:2]
            ty0, tx0 = max(py, r * S), max(px, c * S); ty1, tx1 = min(py + h, (r + 1) * S), min(px + w, (c + 1) * S)
            big[ty0:ty1, tx0:tx1] = arr[ty0 - py:ty1 - py, tx0 - px:tx1 - px]
    # every frame is slid (up to 3 game pixels each way) to where its lower body best matches the open, empty bag's (frame MASTER),
    # because the drawings differ a little in height and the strap hangs lower in some: lining up on the bottom edge alone left a jump.
    gray = lambda t: (t[..., :3].sum(2) * (t[..., 3] >= 128))[::2, ::2]; cellof = lambda f_: (slice((f_ // N) * S, (f_ // N + 1) * S), slice((f_ % N) * S, (f_ % N + 1) * S))
    ref = gray(big[cellof(MASTER)]); band = slice(STEADY * BIG // 2, (BASE - 3) * BIG // 2); R = 3 * BIG // 2
    for f_ in range(N * N):
        if f_ == MASTER or not big[cellof(f_)][..., 3].any(): continue
        g_ = gray(big[cellof(f_)]); best = None
        for dy in range(-R, R + 1):
            for dx in range(-R, R + 1):
                d = np.abs(np.roll(g_, (dy, dx), (0, 1))[band, R:-R] - ref[band, R:-R]).mean()
                if best is None or d < best[0]: best = (d, dy, dx)
        print(f_, best[1] / R * 3, best[2] / R * 3, end=' | ') if os.environ.get('BAGDBG') else None
        if best[1] or best[2]: big[cellof(f_)] = np.roll(big[cellof(f_)], (best[1] * 2, best[2] * 2), (0, 1))
    # the thrown-back flap is drawn at four different heights over the open frames (its top at row 4, 7, 8 or 9); the part of each of
    # those frames above the rim is stretched or squeezed a few percent, here at four times the size, so every flap tops out on row TOP
    for f_ in range(OPEN, LAST + 1):
        cs = cellof(f_); t = big[cs]; rows = np.where((t[..., 3] >= 128).any(1))[0]
        if not len(rows): continue
        y0, A, T_ = int(rows.min()), ANCHOR * BIG, TOP * BIG
        if abs(y0 - T_) < 2 or y0 >= A: continue
        part = Image.fromarray(t[y0:A].astype(np.uint8), 'RGBA').resize((S, A - T_), Image.BICUBIC); t[:A] = 0; t[T_:A] = np.asarray(part); big[cs] = t
    o = big[..., 3] >= 128; box = lambda arr: np.asarray(Image.fromarray(arr.astype(np.uint8)).resize((N * CELL, N * CELL), Image.BOX)).astype(float)
    pm, ma = box(big[..., :3] * o[..., None]), box(o * 255) / 255
    col = np.where(ma[..., None] > 0, pm / np.maximum(ma[..., None], 1e-3), 0).clip(0, 255).astype(np.uint8); solid = ma >= .5
    qa = np.asarray(Image.fromarray(col).quantize(NCOL, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE).convert('RGB')).copy()
    qa[qa.max(2) < 80] = SLATE
    out = np.dstack([qa * solid[..., None], solid * 255]).astype(np.uint8)
    steady(out)
    if os.path.exists(LOOK): print('Skimble redrawn in', skimble(out), 'frames')
    Image.fromarray(out, 'RGBA').save(OUT); print('bag sheet', N * CELL, 'px,', N * N, 'frames')

# Holding the bag still (the developer: "all the edges of the bag need to line up as it's opening"). ChatGPT redraws the bag a little
# differently in every frame, so besides the sliding and stretching done at full size above, after reducing:
#  - below row STEADY every frame gets the very same body, the master's (the open, empty bag: frame MASTER);
#  - the closed frames (1 to CLOSED) take frame 0's pixel wherever theirs is nearly the same colour, so the leather doesn't shimmer;
#  - over the open frames with the creatures in (OPEN to LAST), each pixel has a usual colour (the one most of those frames agree on).
#    Where a frame disagrees only in a thin line or a speck, that is the bag's edge wobbling and it takes the usual colour; where it
#    disagrees in a patch (a fox cheering, an eye blinking, a sparkle), that is the animation and it is left alone.
MASTER, STEADY, CLOSED, OPEN, LAST, TOP, ANCHOR = 15, 74, 7, 16, 47, 7, 62
def steady(out):
    fr = lambda f_: out[(f_ // N) * CELL:(f_ // N + 1) * CELL, (f_ % N) * CELL:(f_ % N + 1) * CELL]
    m = fr(MASTER).copy(); first = fr(0).copy()
    for f_ in range(N * N):
        c = fr(f_); v = c.astype(int)
        if not v[..., 3].any(): continue
        if f_ != MASTER: c[STEADY:] = m[STEADY:]
        if 0 < f_ <= CLOSED: same = (np.abs(v[..., :3] - first[..., :3].astype(int)).sum(2) < 110) & (v[..., 3] > 0) & (first[..., 3] > 0); same[STEADY:] = False; c[same] = first[same]
    fs = list(range(OPEN, LAST + 1)); st = np.stack([fr(f_).astype(int) for f_ in fs]); key = (st[..., 0] << 24) | (st[..., 1] << 16) | (st[..., 2] << 8) | st[..., 3]
    usual = np.zeros(key.shape[1:], np.int64); share = np.zeros(key.shape[1:])
    for y in range(CELL):
        for x in range(CELL):
            vals, n = np.unique(key[:, y, x], return_counts=True); usual[y, x] = vals[n.argmax()]; share[y, x] = n.max() / len(fs)
    ur = np.dstack([(usual >> 24) & 255, (usual >> 16) & 255, (usual >> 8) & 255, usual & 255]).astype(np.uint8)
    for i, f_ in enumerate(fs):
        if f_ < OPEN + 3: continue   # the three frames where they are still popping up are all movement
        c = fr(f_); off = (key[i] != usual) & (share >= .75) & ~ndimage.binary_dilation(share < .6, iterations=2)   # not where the creatures move
        thick = ndimage.binary_dilation(ndimage.binary_erosion(off, np.ones((2, 2))), np.ones((3, 3)))
        thin = off & ~thick; c[thin] = ur[thin]

# Skimble in the bag came out as a blue blob with smudged eyes (the developer: "he looks cursed"). His head is taken from the developer's
# picture of how he should look (LOOK), reduced the same way to the size of the blob's head, and set over it in every frame, following
# the blob as it pops up, bobs and sinks. Only what was open bag or old Skimble is painted, so the rim of the bag and his paws over it,
# the fox and Knellum stay in front exactly as drawn.
LOOK = os.path.join(ROOT, 'art', 'fablemon', 'source', 'new_starters', 'skimble_look.png')
HEAD_BOX, HEAD_W, X_FROM = (196, 188, 880, 712), 27, 53   # the head in LOOK (source px); its width in the bag; Skimble keeps to the right of this column
# The face of the small head, tidied by hand on the pixel grid after reducing (Art Bible, step 4): flat fur and muzzle, then brows, eyes
# (a white glint over dark, towards the nose), nose and smirk as in the picture. Rows are (y, first x, text): # fur, b cream, K slate, W white, t mouth.
FUR, CREAM, TAN = (102, 139, 163), (246, 225, 199), (203, 158, 138)
FACE = [(10, 4, '################'), (11, 4, '#KK########KK###'), (12, 4, '##KKW#####WKK####'), (13, 4, '##KK#######KK####'),
        (14, 4, '####bbbKKbbbbb##'), (15, 4, 'bbbbbbbbKbbbbbbbb'), (16, 3, 'bbbbbbbbbbbbbbbbb'), (17, 4, 'bbbbbbbbbbbbbbb'), (18, 5, 'bbbbbbbbbbbb'), (19, 7, 'bbbbbbbbb')]
HEAD_FIX = { (x0 + i, y): { '#': FUR, 'b': CREAM, 'K': 'K', 'W': 'W', 't': TAN }[ch] for y, x0, row in FACE for i, ch in enumerate(row) }
TAIL_OFF = (21, 17)   # the picture's tail shows from here right and down in the head crop: left out
def skimble_head():
    a = np.asarray(Image.open(LOOK).convert('RGBA').crop(HEAD_BOX)).astype(float); white = a[..., :3].min(2) > 236; wl, wn = ndimage.label(white)
    edge = set(wl[0]) | set(wl[-1]) | set(wl[:, 0]) | set(wl[:, -1]); op = (a[..., 3] >= 128) & ~(white & np.isin(wl, list(edge - {0})))
    w = HEAD_W; h = round(a.shape[0] * w / a.shape[1]); box = lambda arr: np.asarray(Image.fromarray(arr.astype(np.uint8)).resize((w, h), Image.BOX)).astype(float)
    pm, ma = box(a[..., :3] * op[..., None]), box(op * 255) / 255; col = np.where(ma[..., None] > 0, pm / np.maximum(ma[..., None], 1e-3), 0).clip(0, 255).astype(np.uint8)
    q = np.asarray(Image.fromarray(col).quantize(12, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE).convert('RGB')).copy(); q[q.max(2) < 95] = SLATE
    for (x, y), c in HEAD_FIX.items(): q[y, x] = (248, 248, 248) if c == 'W' else SLATE if c == 'K' else c
    al = (ma >= .5) * 255; al[TAIL_OFF[1]:, TAIL_OFF[0]:] = 0
    return np.dstack([q, al]).astype(np.uint8)
def skimble(out):
    head = skimble_head(); hh, hw = head.shape[:2]; done = 0
    for fr in range(16, N * N):
        r, c = divmod(fr, N); cell = out[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL]; v = cell.astype(int)
        blue = (v[..., 3] > 0) & (v[..., 2] > v[..., 0] + 35) & (v[..., 2] > 120); blue[:, :X_FROM] = False
        if blue.sum() < 40: continue
        ys, xs = np.where(blue); top = ys.min(); hx = xs[ys < top + 12]; x0 = int(round((hx.min() + hx.max()) / 2 - hw / 2)); y0 = top - 1
        leather = (v[..., 3] == 0) | ((v[..., 0] > v[..., 2] + 25) & (v[..., :3].min(2) < 170)) | ((v[..., 1] > v[..., 2] + 40) & (v[..., 0] < 200))   # bag, fox, trunk, leaves: never painted over
        old = blue | ((v[..., 3] > 0) & (v[..., :3].min(2) > 170)); old[:, :X_FROM] = False; old = ndimage.binary_fill_holes(ndimage.binary_closing(old, iterations=2)) & ~((v[..., 3] == 0))
        paws = blue & (np.arange(CELL)[:, None] >= y0 + hh - 1); keep = cell[..., :3].copy()
        cell[old & (v[..., 3] > 0), :3] = SLATE   # the old Skimble goes dark, like the inside of the bag
        for y in range(hh):
            for x in range(hw):
                u, w_ = x0 + x, y0 + y
                if head[y, x, 3] and 0 <= u < CELL and 0 <= w_ < CELL and (old[w_, u] or not leather[w_, u]): cell[w_, u, :3] = head[y, x, :3]
        # what the old drawing left around the new head: bits of its cheeks beside the chin, and a flesh-coloured chest between the paws
        # (the developer: "this weird thing underneath his chin"). Both go dark; only his two paws stay in front, over the rim.
        new = np.zeros(blue.shape, bool); ys_, xs_ = np.where(head[..., 3] > 0); ok = (ys_ + y0 < CELL) & (xs_ + x0 < CELL) & (xs_ + x0 >= 0); new[ys_[ok] + y0, xs_[ok] + x0] = True
        ring = ndimage.binary_dilation(new, iterations=2) & ~new & leather & (v[..., 3] > 0); ring[:y0 + 12] = False; cell[ring, :3] = SLATE
        pl, pn = ndimage.label(paws); big2 = np.argsort(ndimage.sum(paws, pl, range(1, pn + 1)))[::-1][:2] + 1 if pn else []; paws = np.isin(pl, big2)
        cols = slice(max(X_FROM, x0 + 1), x0 + hw - 1); rim = next((y for y in range(y0 + hh, CELL) if (lambda L, P: (~P).sum() and (L & ~P).sum() / (~P).sum() >= .75)(leather[y, cols], paws[y, cols])), y0 + hh)
        under = np.zeros(blue.shape, bool); under[y0 + hh - 1:rim, cols] = True; under &= ~paws & ~new & (v[..., 3] > 0); cell[under, :3] = SLATE
        cell[paws, :3] = keep[paws]   # his paws over the rim stay in front
        done += 1
    return done

if __name__ == '__main__': main()
