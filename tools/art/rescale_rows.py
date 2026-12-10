"""Shrink some rows of a ChatGPT animation sheet in place, before it is cut (10 Dec 2026).

ChatGPT sometimes draws the front and back views of a creature with a much bigger head than its side views (the developer, of Whisperlynx:
"its front and back walking animation makes its head loads bigger than its sideways animation"). This brings those rows down by a factor at
full size, each frame shrunk about the middle of its feet so it still stands on the same spot, and keeps the original in source/sheets_raw/.
The cutter (cut_rootwood_sheets.py) then reduces the whole sheet as usual. Eye spots given in EYE_SRC for a shrunk row must be moved too:
this prints where each given point lands.

    python3 tools/art/rescale_rows.py whisperlynx
"""
import os, sys, shutil
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'fablemon', 'source')
SRC, RAW = os.path.join(ROOT, 'sheets'), os.path.join(ROOT, 'sheets_raw')
N = 8
# name: (rows to shrink, factor, points in source pixels of a row's first frame to report the new place of, as {row: [(x, y)]})
JOBS = {'whisperlynx': ((0, 1, 6, 7), .8, {0: [(68, 86), (102, 86)]})}

def run(name):
    rows, k, pts = JOBS[name]; raw = os.path.join(RAW, name + '.png')
    if not os.path.exists(raw): os.makedirs(RAW, exist_ok=True); shutil.copy(os.path.join(SRC, name + '.png'), raw)
    im = Image.open(raw).convert('RGBA'); a = np.asarray(im); cw = im.width / N; out = im.copy()
    for r in rows:
        for c in range(N):
            box = (int(c * cw), int(r * cw), int((c + 1) * cw), int((r + 1) * cw)); cell = im.crop(box); m = np.asarray(cell)[..., 3] >= 128
            if not m.any(): continue
            ys, xs = np.where(m); ax, ay = (xs.min() + xs.max()) / 2, ys.max()   # the middle of its feet
            pic = cell.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); w, h = max(1, round(pic.width * k)), max(1, round(pic.height * k))
            small = pic.resize((w, h), Image.LANCZOS); new = Image.new('RGBA', cell.size); new.alpha_composite(small, (int(round(ax - w / 2)), int(round(ay + 1 - h))))
            out.paste(new, box[:2])
            if c == 0 and r in pts:
                for x, y in pts[r]: print(name, 'row', r, (x, y), '->', (round(ax + (x - ax) * k), round(ay + (y - ay) * k)))
    out.save(os.path.join(SRC, name + '.png')); print(name, 'rows', rows, 'shrunk to', k)

if __name__ == '__main__':
    for n in sys.argv[1:] or JOBS: run(n)
