#!/usr/bin/env python3
"""The plain text box (the developer's picture, 5 Dec 2026: art/ui_textbox/source/text_box.png), for words that aren't someone talking.
It is reduced at the talk box's own scale (tools/art/cut_dialogue.py, 4.3:1 so its bands are as thick as the talk box's) and rebuilt
as a nine-slice frame in the talk box's colours, so it stretches to any size without stretching a pixel:
  - each side's bands (outline, wood, inner line, pink trim) are read from the middle of that side of the reduced picture;
  - the four corners are the picture's own;
  - the two sprigs of leaves (top left and bottom right) are lifted off as their own pictures and drawn over the frame.
Out: art/ui_textbox/ui_tb.png (the frame: corners of C px, a 1 px middle), ui_tb_tl.png and ui_tb_br.png (the leaves) and
textbox.json (C, how far each band reaches, and where the leaves sit on the frame's outer corner).
Usage: python3 tools/art/cut_textbox.py"""
import os, sys, json, numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_dialogue import pixelize
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(ROOT, 'art', 'ui_textbox')
SLATE = (58, 58, 80)
# the reduced picture's colours -> the talk box's own (art/ui_dialogue/chat_box.png); anything not listed is kept
SNAP = { (80, 64, 82): SLATE, (135, 113, 118): SLATE, (116, 42, 34): (104, 61, 58), (133, 94, 56): (158, 101, 61), (177, 62, 40): (153, 69, 51),
  (194, 125, 31): (188, 92, 48), (249, 131, 16): (225, 125, 65), (225, 144, 120): (210, 165, 129), (252, 199, 166): (253, 207, 161),
  (187, 108, 82): (202, 137, 106), (255, 248, 225): (245, 217, 186), (55, 69, 31): (42, 67, 44), (93, 109, 16): (83, 105, 47),
  (137, 137, 19): (106, 129, 34), (165, 177, 36): (159, 183, 50), (206, 186, 17): (191, 186, 33), (253, 178, 29): (247, 179, 30),
  (224, 182, 68): (235, 162, 60), (253, 231, 96): (253, 201, 60) }
CREAM = (245, 217, 186)
GREEN = lambda c: bool(int(c[1]) > int(c[0]) + 8 and int(c[1]) > int(c[2]) + 20)   # a leaf colour
C = 27   # corner size: past the inner lines' 45-degree cut and the stud

def main():
    src = np.asarray(Image.open(os.path.join(D, 'source', 'text_box.png')).convert('RGBA')).copy(); src[src[..., :3].min(2) > 236, 3] = 0
    px = np.asarray(pixelize(Image.fromarray(src), 24, 4.3)).copy(); op = px[..., 3] > 0
    for y, x in zip(*np.where(op)): px[y, x, :3] = SNAP.get(tuple(int(v) for v in px[y, x, :3]), tuple(px[y, x, :3]))
    H, W = op.shape; mx, my = W // 2, H // 2
    col = [tuple(px[y, mx, :3]) for y in range(H) if op[y, mx]]; y0 = min(y for y in range(H) if op[y, mx]); y1 = max(y for y in range(H) if op[y, mx])
    row = [tuple(px[my, x, :3]) for x in range(W) if op[my, x]]; x0 = min(x for x in range(W) if op[my, x]); x1 = max(x for x in range(W) if op[my, x])
    # the frame: the picture's own four corners (C px), and each side as the commonest colour along it (so no speck is repeated)
    mode = lambda arr: tuple(int(v) for v in max(((tuple(c), n) for c, n in zip(*np.unique(arr.reshape(-1, 3), axis=0, return_counts=True))), key=lambda t: t[1])[0])
    rgba = lambda c: (*c, 255)
    N = 2 * C + 1; out = np.zeros((N, N, 4), np.uint8)
    out[:C, :C] = px[y0:y0 + C, x0:x0 + C]; out[:C, C + 1:] = px[y0:y0 + C, x1 - C + 1:x1 + 1]
    out[C + 1:, :C] = px[y1 - C + 1:y1 + 1, x0:x0 + C]; out[C + 1:, C + 1:] = px[y1 - C + 1:y1 + 1, x1 - C + 1:x1 + 1]
    for k in range(C):
        out[k, C] = rgba(mode(px[y0 + k, x0 + C:x1 - C + 1, :3])); out[N - 1 - k, C] = rgba(mode(px[y1 - k, x0 + C:x1 - C + 1, :3]))
        out[C, k] = rgba(mode(px[y0 + C:y1 - C + 1, x0 + k, :3])); out[C, N - 1 - k] = rgba(mode(px[y0 + C:y1 - C + 1, x1 - k, :3]))
    out[C, C] = rgba(CREAM)
    Image.fromarray(out, 'RGBA').save(os.path.join(D, 'ui_tb.png'))
    # the leaves: in each leafy corner, every pixel outside the frame, and every pixel along the frame's sides (past the corner) that
    # isn't the side's own colour there. Inside the corner itself the frame picture already has them.
    rgb = px[..., :3]; meta = { 'C': C }
    def side(y, x):   # what the frame would be at (y, x) if nothing were over it, or None inside a corner
        cx, cy = min(x - x0, x1 - x), min(y - y0, y1 - y)
        if cx < C and cy < C: return None
        if cy < C: return out[cy if y - y0 < y1 - y else N - 1 - cy, C, :3]
        if cx < C: return out[C, cx if x - x0 < x1 - x else N - 1 - cx, :3]
        return np.array(CREAM)
    for name, (ax0, ay0, ax1, ay1) in (('tl', (x0 - 20, y0 - 30, x0 + 80, y0 + 30)), ('br', (x1 - 45, y1 - 32, x1 + 20, y1 + 30))):
        m = np.zeros(op.shape, bool)
        for y in range(max(0, ay0), min(H, ay1)):
            for x in range(max(0, ax0), min(W, ax1)):
                if not op[y, x]: continue
                if not (x0 <= x <= x1 and y0 <= y <= y1): m[y, x] = True
                elif min(y - y0, x - x0, y1 - y, x1 - x) < 20: f = side(y, x); m[y, x] = f is not None and tuple(int(v) for v in rgb[y, x]) != tuple(int(v) for v in f)   # the leaves only lie over the wood
        lab, n = ndimage.label(m); keep = [i + 1 for i, z in enumerate(ndimage.sum(m, lab, range(1, n + 1))) if z >= 6]; m = np.isin(lab, keep)   # drop stray specks
        ys, xs = np.where(m); a0, a1, b0, b1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; img = np.zeros((a1 - a0, b1 - b0, 4), np.uint8); img[m[a0:a1, b0:b1]] = px[a0:a1, b0:b1][m[a0:a1, b0:b1]]
        Image.fromarray(img, 'RGBA').save(os.path.join(D, 'ui_tb_' + name + '.png'))
        meta[name] = { 'x': int(b0 - x0) if name == 'tl' else int(b1 - 1 - x1), 'y': int(a0 - y0) if name == 'tl' else int(a1 - 1 - y1), 'w': int(b1 - b0), 'h': int(a1 - a0) }
    json.dump(meta, open(os.path.join(D, 'textbox.json'), 'w'), indent=1); print(meta)

if __name__ == '__main__': main()
