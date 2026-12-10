"""Takes the flat pale background off a ChatGPT sheet (10 Dec 2026: the Bog Mother and Marigold came on cream, not see-through).
Every pixel near the background colour that joins the picture's edge becomes see-through; pale bits inside the outline (flowers,
highlights) stay. Usage: python3 tools/art/key_sheet.py <in.png> <out.png> [tolerance]"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage
def key(src, dst, tol=26):
    a = np.asarray(Image.open(src).convert('RGBA')).astype(int)
    edge = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])[:, :3]; bg = np.median(edge, 0)
    near = np.abs(a[..., :3] - bg).max(2) < tol
    lab, _ = ndimage.label(near); out = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    gone = np.isin(lab, list(out)); gone = ndimage.binary_dilation(gone) & (np.abs(a[..., :3] - bg).max(2) < tol * 2.2)   # soft fringe
    b = a.copy(); b[..., 3] = np.where(gone, 0, 255); Image.fromarray(b.astype(np.uint8)).save(dst); print(dst, 'bg', bg)
if __name__ == '__main__': key(sys.argv[1], sys.argv[2], *(int(x) for x in sys.argv[3:]))
