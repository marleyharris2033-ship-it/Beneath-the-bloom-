"""The inside of the farmhouse (the user's ChatGPT picture, 4 Dec 2026), rebuilt as pixel art for the game's room.
The room is 10 tiles wide: a 2-tile back wall and a 7-tile floor (one row taller than before, to match the picture).
The picture is reduced so its floor is exactly 160px wide and wall + floor exactly 144px tall, each game pixel taking
the commonest colour of its block (cut_dialogue.pixelize), dark lines set to the slate outline. Its floorboards are
too fine to survive that, so the floor is redrawn in the picture's own browns: boards 4px deep with staggered joints.
The bed in the picture is furniture in the game, so it is not part of the room. Out: art/house/room.png + room.json
(ox, oy = where the room's top-left tile corner sits inside the picture)."""
import os, json, numpy as np
from PIL import Image
from scipy import ndimage
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_dialogue import pixelize
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(ROOT, 'art', 'house')
FX0, FX1, WY0, FY0, FY1 = 68, 1132, 250, 468, 1190      # in the source: floor left/right, wall top, floor top, floor bottom
src = Image.open(os.path.join(D, 'source', 'room.png')).convert('RGBA'); a = np.asarray(src).copy()
dark = a[..., :3].max(2) < 46; lab, n = ndimage.label(dark); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
a[np.isin(lab, list(edge)), 3] = 0                        # the black round the house is not part of it
def tidy(P, oy, ox):
    """Lone pixels take their neighbours' colour; the glass is one blue with its streak; the outside edge is one clean slate line."""
    H, W = P.shape[:2]; SLATE = np.array([0x3A, 0x3A, 0x50]); LINE = np.array([82, 42, 49])
    key = lambda q: (int(q[0]), int(q[1]), int(q[2]), int(q[3]))
    floor = np.zeros((H, W), bool); floor[oy + 32:oy + 144, ox:ox + 160] = True; floor[oy + 144:, ox + 64:ox + 96] = True
    for _ in range(3):                                   # lone pixels: no neighbour of the same colour all round
        Q = P.copy()
        for y in range(H):
            for x in range(W):
                if floor[y, x] or P[y, x, 3] == 0: continue
                me = key(P[y, x]); nb = [key(P[y + j, x + i]) if 0 <= y + j < H and 0 <= x + i < W else (0, 0, 0, 0) for j in (-1, 0, 1) for i in (-1, 0, 1) if i or j]
                if me in nb: continue
                four = [nb[1], nb[3], nb[4], nb[6]]; best = max(set(four), key=four.count); Q[y, x] = best
        P = Q
    rgb = P[..., :3].astype(int)
    glass = np.isin(rgb[..., 0], [53, 16, 45]) & np.isin(rgb[..., 1], [211, 172, 130]) & (P[..., 3] > 0) & (rgb[..., 2] > 150)
    P[glass, :3] = (69, 196, 190)                        # odd bright cyans in the panes: the glass's own blue
    rgb = P[..., :3].astype(int); op = P[..., 3] > 0
    slate = (np.abs(rgb - [55, 65, 90]).sum(2) < 12) | (np.abs(rgb - SLATE).sum(2) < 6) | (np.abs(rgb - [45, 130, 154]).sum(2) < 12)
    out = np.zeros_like(op); out[1:] |= ~op[:-1]; out[:-1] |= ~op[1:]; out[:, 1:] |= ~op[:, :-1]; out[:, :-1] |= ~op[:, 1:]; edge = op & out
    P[slate & op & ~edge & ~floor, :3] = LINE                  # slate dots inside the room: the room's own dark line
    darkish = rgb.sum(2) < 330                            # the outside edge: one slate line, as the Art Bible's outline
    P[edge & (darkish | slate) & ~floor, :3] = SLATE
    lone = edge & ~darkish & ~slate & ~floor             # pale or olive scraps stuck outside the frame go
    for y, x in zip(*np.where(lone)):
        nb = [P[y + j, x + i, 3] > 0 for j, i in ((-1, 0), (1, 0), (0, -1), (0, 1)) if 0 <= y + j < H and 0 <= x + i < W]
        if sum(nb) <= 1: P[y, x, 3] = 0
    # the side posts (rows from under the eaves to the floor's foot): the right post is made the mirror of the left (the reduction left
    # it a pixel wider lower down), each column takes its commonest colour so the edges run straight, and the joints across a post
    # (rows where its middle isn't the post's orange) are one colour edge to edge
    SL = (0x3A, 0x3A, 0x50, 255); y0, y1 = oy + 3, oy + 147
    for y in range(y0, H):
        if y < y1 or P[y, ox + 167, 3]: P[y, ox + 166] = SL
        if y < y1: P[y, ox - 7] = SL
        P[y, ox + 167, 3] = 0
    for cols in (list(range(ox - 6, ox)), list(range(ox + 160, ox + 166))):
        mid = cols[len(cols) // 2]; ys = [y for y in range(y0, y1) if P[y, mid, 0] > 180]   # the post's oranges (the joints are olive and dark)
        for x in cols:
            vals = [key(P[y, x]) for y in ys]; m = max(set(vals), key=vals.count)
            for y in ys: P[y, x] = m
        for y in range(y0, y1):
            if y not in ys: P[y, cols] = P[y, mid]
    return P

bx = (FX1 - FX0) / 160; by = (FY1 - WY0) / 144
px = pixelize(Image.fromarray(a), 22, bx, by=by); P = np.asarray(px).copy(); ox, oy = round(FX0 / bx), round(WY0 / by)
# the plaster is one flat colour in the picture with a soft gradient; the reduction turned that into blotches, so it is made flat again
rgb = P[..., :3].astype(int); pl = (rgb[..., 0] > 200) & (rgb[..., 1] > 180) & (rgb[..., 2] > 140) & (rgb[..., 0] >= rgb[..., 2]) & (P[..., 3] > 0); P[pl, :3] = (0xEB, 0xDD, 0xD6)
sh = pl & np.roll(~pl & (P[..., 3] > 0), 1, 0); P[sh, :3] = (0xD8, 0xC6, 0xC4)   # a 1px shadow under the beams and sills
# the floor, redrawn: rows of boards 4px deep, joints staggered, three close browns taken from the picture's floor
fl = np.asarray(src)[FY0 + 40:FY1 - 40, FX0 + 200:FX1 - 40, :3].reshape(-1, 3).astype(int); lum = fl.sum(1)
base = np.median(fl[(lum > np.percentile(lum, 40)) & (lum < np.percentile(lum, 80))], 0); line = np.median(fl[lum < np.percentile(lum, 8)], 0)
tones = [np.clip(base * k, 0, 255).astype(np.uint8) for k in (.94, 1, 1.06)]; rng = np.random.RandomState(7)
for y in range(32, 144 + 20):
    r = (y - 32) // 4; x = -rng.RandomState(r).randint(0, 24) if False else -((r * 13) % 22)
    jr = np.random.RandomState(100 + r); xs = []; cx = x
    while cx < 160: w = int(jr.randint(18, 34)); xs.append((cx, cx + w, tones[int(jr.randint(0, 3))])); cx += w
    for x0, x1, col in xs:
        for xx in range(max(0, x0), min(160, x1)):
            Y, X = oy + y, ox + xx
            if Y >= P.shape[0]: continue
            inroom = y < 144 or (64 <= xx < 96)          # below the room only the doorway has floor
            if not inroom: continue
            P[Y, X, :3] = line if ((y - 32) % 4 == 3 or xx == x1 - 1) else col; P[Y, X, 3] = 255
# clean-up (9 Dec 2026, the developer: "there's some weird pixels in it"): the reduction left speckles of stray colours.
P = tidy(P, oy, ox)
Image.fromarray(P, 'RGBA').save(os.path.join(D, 'room.png')); json.dump({'ox': ox, 'oy': oy, 'w': 10, 'h': 9}, open(os.path.join(D, 'room.json'), 'w'))
print('room', P.shape[1], 'x', P.shape[0], 'origin', ox, oy, 'scale', round(bx, 2), round(by, 2))
