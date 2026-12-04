"""Put a ChatGPT animation sheet that came on the wrong grid onto the 8 x 8 square grid that cut_rootwood_sheets.py expects.
Quartzstag's sheet (4 Dec 2026) came 7 frames wide with oblong cells: idle 4 + walk 3 in each direction's first row, and no front faint.
Each frame is lifted out whole (every shape whose middle lies in its cell, so nothing is clipped at a grid line) and set in the middle of
a square cell. MAP says which source frame fills each of the 8 x 8 places: the three walk frames run 1-2-3-2, the side view's collapse
stands in for the missing front faint, and the back "attack" is its two standing frames.
Usage: python3 tools/art/regrid_sheet.py   (reads art/fablemon/source/sheets_raw/quartzstag_7x8.png, writes source/sheets/quartzstag.png)"""
import os, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(ROOT, 'art', 'fablemon', 'source')
COLS, ROWS, CELL = 7, 8, 188
def MAP(r, c):
    if r % 2 == 0: return (r, [0, 1, 2, 3, 4, 5, 6, 5][c])                       # idle 4, walk 3 played 1-2-3-2
    if r == 1: return (1, [1, 2, 3, 4][c]) if c < 4 else (3, [4, 5, 6, 6][c - 4])   # front: attack; the side collapse stands in for a faint
    if r == 7: return (7, [0, 1, 1, 0][c]) if c < 4 else (7, [3, 4, 5, 6][c - 4])
    return (r, [0, 1, 2, 3][c]) if c < 4 else (r, [4, 5, 6, 6][c - 4])
def main():
    im = Image.open(os.path.join(D, 'sheets_raw', 'quartzstag_7x8.png')).convert('RGBA'); a = np.asarray(im); cw, ch = im.width / COLS, im.height / ROWS
    lab, n = ndimage.label(a[..., 3] > 40); cells = {}
    for i, sl in enumerate(ndimage.find_objects(lab)):
        m = lab[sl] == i + 1; cy, cx = ndimage.center_of_mass(m); cells.setdefault((int((sl[0].start + cy) // ch), int((sl[1].start + cx) // cw)), []).append(i + 1)
    out = Image.new('RGBA', (CELL * 8, CELL * 8))
    for r in range(8):
        for c in range(8):
            sr, sc = MAP(r, c); ids = cells.get((sr, sc), [])
            if not ids: continue
            m = np.isin(lab, ids); ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            piece = a[y0:y1, x0:x1].copy(); piece[~m[y0:y1, x0:x1]] = 0
            # keep the frame's place within its own cell (so a lunge stays a lunge), measured from the cell's middle
            px = int(c * CELL + CELL / 2 + (x0 - (sc + .5) * cw)); py = int(r * CELL + CELL / 2 + (y0 - (sr + .5) * ch))
            out.alpha_composite(Image.fromarray(piece, 'RGBA'), (max(0, px), max(0, py)))
    out.save(os.path.join(D, 'sheets', 'quartzstag.png')); print('quartzstag regridded', out.size)
if __name__ == '__main__': main()
