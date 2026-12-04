"""Hollis's bag (the user's native 96px sheet, art/opening/hollis_bag_sheet.png: 4x2 frames, the opening animation).
The map prop is its first frame brought down 4:1 to 20x16 so it sits right beside the 22px farmer (Art Bible s.4):
commonest colour in each 4x4 block, slate outline round the silhouette."""
import os, numpy as np
from PIL import Image
from scipy import ndimage
from collections import Counter
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(ROOT, 'art', 'opening')
im = Image.open(os.path.join(D, 'hollis_bag_sheet.png')).convert('RGBA').crop((0, 0, 96, 96)); a = np.asarray(im).astype(int)
x0, y0, x1, y1 = im.getbbox(); a = a[y0:y1, x0:x1]; b = 4; nh, nw = a.shape[0] // b, a.shape[1] // b
OUT = (0x3A, 0x3A, 0x50); out = np.zeros((nh, nw, 4), np.uint8)
for j in range(nh):
    for i in range(nw):
        op = [tuple(p[:3]) for p in a[j * b:(j + 1) * b, i * b:(i + 1) * b].reshape(-1, 4) if p[3] > 127]
        if len(op) < 8: continue
        body = [p for p in op if sum(p) > 260]
        out[j, i] = (*(Counter(body).most_common(1)[0][0] if len(body) >= len(op) * .4 else OUT), 255)
m = out[..., 3] > 0; edge = m & ~ndimage.binary_erosion(m, np.ones((3, 3)))
for j in range(1, nh - 1):   # lone dark specks inside (what is left of the stitching and the leaf mark) take the colour above them
    for i in range(1, nw - 1):
        if m[j, i] and not edge[j, i] and tuple(out[j, i, :3]) == OUT and sum(tuple(out[j + dy, i + dx, :3]) == OUT for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0))) == 0: out[j, i, :3] = out[j - 1, i, :3]
out[edge, :3] = OUT
Image.fromarray(out, 'RGBA').save(os.path.join(D, 'hollis_bag_map.png'))
