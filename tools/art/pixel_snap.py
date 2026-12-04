"""Rebuild an AI 'pixel art' image at its true pixel size (Art Bible s.2/s.7 step 4):
find the block size and offset, take each block's dominant colour, snap to the project palette."""
import sys, numpy as np
from PIL import Image

def load_pal(path='art/fablemon_sampled_palette.gpl'):
    out = []
    for ln in open(path):
        p = ln.split()
        if len(p) >= 3 and all(x.isdigit() for x in p[:3]): out.append([int(x) for x in p[:3]])
    return np.array(out)

def snap(path, block=None, pal=None, extra=()):
    im = np.asarray(Image.open(path).convert('RGBA')).astype(int)
    if block is None: block = 11
    best = None
    for b in np.arange(block - 1.5, block + 1.51, .25):        # block size and grid offset with least colour mixing inside blocks
        for ox in range(0, int(b), 2):
            for oy in range(0, int(b), 2):
                xs = np.arange(ox + b / 2, im.shape[1], b).astype(int); ys = np.arange(oy + b / 2, im.shape[0], b).astype(int)
                s = im[np.ix_(ys, xs)]; s2 = im[np.ix_(np.minimum(ys + int(b / 4), im.shape[0] - 1), np.minimum(xs + int(b / 4), im.shape[1] - 1))]
                err = np.abs(s - s2).sum()
                if best is None or err < best[0]: best = (err, b, ox, oy)
    _, b, ox, oy = best
    xs = np.arange(ox + b / 2, im.shape[1], b).astype(int); ys = np.arange(oy + b / 2, im.shape[0], b).astype(int)
    s = im[np.ix_(ys, xs)].copy()
    a = s[..., 3] > 128
    if pal is not None:
        P = np.vstack([pal, np.array(extra).reshape(-1, 3)]) if len(extra) else pal
        rgb = s[..., :3].reshape(-1, 1, 3); idx = ((rgb - P[None]) ** 2).sum(2).argmin(1)
        s[..., :3] = P[idx].reshape(s.shape[0], s.shape[1], 3)
    s[..., 3] = np.where(a, 255, 0)
    return Image.fromarray(s.astype(np.uint8), 'RGBA'), b

if __name__ == '__main__':
    out, b = snap(sys.argv[1], pal=load_pal()); out.save(sys.argv[2]); print('block', b, 'native size', out.size)
