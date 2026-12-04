"""Put a ChatGPT animation sheet that came on another layout onto the 8 x 8 square grid that cut_rootwood_sheets.py expects
(two rows per direction in the order front, left, right, back: idle 4 + walk 4, then attack 4 + faint 4).
Each frame is lifted out whole (every shape whose middle lies in its cell, so nothing is clipped at a grid line) and set in a square
cell: it keeps its place within its own cell (so a lunge stays a lunge); on a sheet whose rows are uneven it is centred top to bottom instead
(the cutter stands it on its feet anyway).
SHEETS says, for each creature, the raw file, its grid, and which source frame (row, column, mirrored?) fills each of the 8 x 8 places.
  quartzstag  came 7 frames wide: idle 4 + walk 3 per direction and no front faint. The walk runs 1-2-3-2, the side view's collapse
              stands in for the front faint, and the back "attack" is its two standing frames.
  skimble     came with only the front and the left side, eight frames to an action (idle, walk, attack, faint). Every other frame is
              used; the right side is the left mirrored; and there is NO BACK VIEW on the sheet, so the front stands in for it until
              one is drawn (the developer's rule: don't invent views).
  knellum     came as its "whole sheet": front idle (arms folding, then folded with little roots stirring), front attack (roots bursting),
              a side walk, a blink and a faint. No front walk, no side idle or attack, no back. The developer: "His idle animation is
              folding his arms while little roots stir around him". The folded-arms-and-roots frames are the idle; when it stops or
              attacks it faces the front (set in the cutter's SWAP); the front stands in for the back.
Usage: python3 tools/art/regrid_sheet.py [name ...]   (reads art/fablemon/source/sheets_raw/, writes art/fablemon/source/sheets/<name>.png)"""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(ROOT, 'art', 'fablemon', 'source'); CELL = 188
def quartz(r, c):
    if r % 2 == 0: return (r, [0, 1, 2, 3, 4, 5, 6, 5][c], False)
    if r == 1: return (1, [1, 2, 3, 4][c], False) if c < 4 else (3, [4, 5, 6, 6][c - 4], False)
    if r == 7: return (7, [0, 1, 1, 0][c], False) if c < 4 else (7, [3, 4, 5, 6][c - 4], False)
    return (r, [0, 1, 2, 3][c], False) if c < 4 else (r, [4, 5, 6, 6][c - 4], False)
def skimble(r, c):
    d, second = r // 2, r % 2; base, flip = [(0, False), (4, False), (4, True), (0, False)][d]   # front, left, right = left mirrored, back = front for now
    if not second: return (base + (0 if c < 4 else 1), [0, 2, 4, 6][c % 4], flip)                # idle, walk: every other frame
    return (base + 2, [1, 2, 3, 4][c], flip) if c < 4 else (base + 3, [1, 3, 5, 7][c - 4], flip)   # attack up to the throw; the collapse
def knellum(r, c):
    d, second = r // 2, r % 2
    if d in (0, 3):   # front (and, for now, back): idle = arms folded with the roots stirring; the hands-down standing frames stand in for a walk
        if not second: return (2, [3, 4, 5, 6][c], False) if c < 4 else (0, [0, 1, 2, 3][c - 4], False)
        return (3, [1, 2, 3, 4][c], False) if c < 4 else (7, [1, 3, 5, 7][c - 4], False)
    flip = d == 2     # the side: only a walk is drawn; one standing frame fills the other places (the cutter points them at the front instead)
    if not second and c >= 4: return (4, [0, 2, 4, 6][c - 4], flip)
    return (5, 7, flip)
SHEETS = { 'quartzstag': ('quartzstag_7x8.png', 7, 8, quartz, False), 'skimble': ('skimble_front_left.png', 8, 8, skimble, True),
           'knellum': ('knellum_front_left.png', 8, 8, knellum, True) }   # last: centre each frame top to bottom (rows of uneven height)
def regrid(name):
    raw, COLS, ROWS, MAP, VC = SHEETS[name]; im = Image.open(os.path.join(D, 'sheets_raw', raw)).convert('RGBA'); a = np.asarray(im); cw, ch = im.width / COLS, im.height / ROWS
    lab, n = ndimage.label(a[..., 3] > 40); cells = {}
    for i, sl in enumerate(ndimage.find_objects(lab)):
        m = lab[sl] == i + 1; cy, cx = ndimage.center_of_mass(m); cells.setdefault((int((sl[0].start + cy) // ch), int((sl[1].start + cx) // cw)), []).append(i + 1)
    out = Image.new('RGBA', (CELL * 8, CELL * 8))
    for r in range(8):
        for c in range(8):
            sr, sc, flip = MAP(r, c); ids = cells.get((sr, sc), [])
            if not ids: continue
            m = np.isin(lab, ids); ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            piece = Image.fromarray(np.where(m[y0:y1, x0:x1, None], a[y0:y1, x0:x1], 0).astype(np.uint8), 'RGBA'); dx = x0 - (sc + .5) * cw
            if flip: piece = piece.transpose(Image.FLIP_LEFT_RIGHT); dx = -(x1 - (sc + .5) * cw)
            px = int(c * CELL + CELL / 2 + dx); py = int(r * CELL + (CELL - piece.height) / 2) if VC else int(r * CELL + CELL / 2 + (y0 - (sr + .5) * ch))
            px = max(c * CELL, min((c + 1) * CELL - piece.width, px)) if piece.width <= CELL else c * CELL; out.alpha_composite(piece.crop((0, 0, min(piece.width, CELL * 8 - px), piece.height)), (max(0, px), max(0, py)))
    out.save(os.path.join(D, 'sheets', name + '.png')); print(name, 'regridded', out.size)
if __name__ == '__main__':
    for n in sys.argv[1:] or list(SHEETS): regrid(n)
