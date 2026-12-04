"""Map sprites for the Rootwood Fablemon, cut from the user's ChatGPT animation sheets (4 Dec 2026).
Source (art/fablemon/source/sheets/<name>.png): 8 x 8 frames, about 157 px a frame, soft-edged, on a see-through or white ground.
Two rows for each direction, in the order front, left, right, back:
  first row   idle (4 frames), walk (4 frames)
  second row  attack (4 frames), then flinching and fainting (4 frames)
The whole sheet is reduced in one go, so every frame shares one pixel grid and one short palette: each game pixel takes the average of
its block, near-black becomes the slate outline #3A3A50, the silhouette gets the outline, specks are dropped. The whites of the eyes
are kept: a block that is mostly dark but holds a bright glint becomes white. Each frame is then stood on the feet line (they drift in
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
    # the whites of the eyes: a bright glint inside a dark block (an eye) would average away to grey, so it is put back as white
    bright = box(((a[..., :3].min(2) > 215) & op) * 255) / 255; lumv = col.astype(float) @ np.array([.3, .59, .11])
    pad = np.pad(lumv, 1, constant_values=255); around = np.minimum.reduce([pad[:-2, 1:-1], pad[2:, 1:-1], pad[1:-1, :-2], pad[1:-1, 2:]])
    deep = ndimage.binary_erosion(solid, iterations=2)   # eyes sit well inside the body: this keeps claws and ear rims from sparkling
    glint = deep & (bright >= .07) & (lumv < 165) & (around < 95); qa[glint] = (0xF8, 0xF8, 0xF8)
    lab, n = ndimage.label(solid); sz = ndimage.sum(solid, lab, range(1, n + 1)); solid = np.isin(lab, [i + 1 for i, z in enumerate(sz) if z >= 40])
    pad = np.pad(solid, 1); edge = solid & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]); qa[edge] = SLATE
    return Image.fromarray(np.dstack([qa, solid.astype(np.uint8) * 255]), 'RGBA'), int(glint.sum())
def frame(sheet, r, c):   # one source frame, stood on the feet line, keeping its sideways place
    f = sheet.crop((c * CELL, r * CELL, (c + 1) * CELL, (r + 1) * CELL)); bb = f.getbbox(); o = Image.new('RGBA', (CELL, CELL))
    if bb: s = f.crop(bb); o.alpha_composite(s, (max(0, min(CELL - s.width, bb[0])), max(0, FEET - s.height)))
    return o
def build(name):
    red, glints = reduce(name); S = Image.new('RGBA', (CELL * 4, CELL * 14)); put = lambda row, i, im: S.alpha_composite(im, (i * CELL, row * CELL))
    for d in range(4):   # front, left, right, back are the game's down, left, right, up
        a, b = d * 2, d * 2 + 1
        for i in range(4): put(10 + d, i, frame(red, a, i)); put(d, i, frame(red, a, 4 + i)); put(4 + d, i, frame(red, b, i))
    put(8, 0, frame(red, 1, 4)); put(8, 1, frame(red, 1, 5))   # hit: the first two frames of the front collapse
    for i in range(4): put(9, i, frame(red, 1, 4 + i))
    S.save(os.path.join(OUT, name + '_sheet.png')); print(name, 'eye glints kept:', glints, 'colours', len(set(S.getdata())) - 1); return S
if __name__ == '__main__':
    for n in (sys.argv[1:] or [f[:-4] for f in sorted(os.listdir(SRC)) if f.endswith('.png')]): build(n)
