"""Cut the user's ancient-site sheet (ChatGPT art, 3 Dec 2026) to native game pixels for the Rootgate area.

  python3 tools/demo/cut_ancient_site.py <sheet.png>   ->  art/ancient_site/*.png + pieces.json

Steps (Art Bible section 7): sample the ~6.2px art grid back to one pixel per art pixel, clear the white
background, clean colours onto discrete ramps (the project palette
where a colour is close, plus a blossom-pink and rune-glow ramp the reference can't express), dark outline to
slate #3A3A50, then cut each piece and name it by where it sits on the sheet.
"""
import json, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'art', 'ancient_site')
S = 6.2

def palette():
    P = []
    for line in open(os.path.join(ROOT, 'art', 'fablemon_sampled_palette.gpl')):
        p = line.split()
        if len(p) >= 3 and all(x.isdigit() for x in p[:3]): P.append(tuple(map(int, p[:3])))
    return np.array(P, float)

def down(a):
    H, W = int(a.shape[0] / S), int(a.shape[1] / S); out = np.zeros((H, W, 4), np.uint8)
    for j in range(H):
        for i in range(W):
            y0 = int(j * S + S * .25); y1 = max(y0 + 1, int(j * S + S * .75)); x0 = int(i * S + S * .25); x1 = max(x0 + 1, int(i * S + S * .75))
            blk = a[y0:y1, x0:x1].reshape(-1, 4); q = (blk[:, :3] // 8).astype(int); key = q[:, 0] * 10000 + q[:, 1] * 100 + q[:, 2]
            vals, cnt = np.unique(key, return_counts=True); out[j, i] = blk[key == vals[cnt.argmax()]].mean(0).astype(np.uint8)
    return out

def components(mask, gap=1):
    H, W = mask.shape; seen = np.zeros_like(mask, bool); comps = []
    for y in range(H):
        for x in range(W):
            if mask[y, x] and not seen[y, x]:
                st = [(y, x)]; seen[y, x] = True; pts = []
                while st:
                    cy, cx = st.pop(); pts.append((cy, cx))
                    for dy in range(-gap, gap + 1):
                        for dx in range(-gap, gap + 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < H and 0 <= nx < W and mask[ny, nx] and not seen[ny, nx]: seen[ny, nx] = True; st.append((ny, nx))
                comps.append(pts)
    return comps

def main(src):
    a = np.asarray(Image.open(src).convert('RGBA'))
    d = down(a).astype(int)
    rgb = d[:, :, :3]; alpha = d[:, :, 3] > 128          # the sheet already has a transparent background
    # colours: reduce to 64 discrete colours, then snap each to the project palette where one is close
    P = palette()
    q = Image.fromarray(rgb.astype(np.uint8), 'RGB').quantize(colors=64, method=Image.Quantize.FASTOCTREE)
    pal = np.array(q.getpalette()[:192], float).reshape(-1, 3); extra = 0
    for n, c in enumerate(pal):
        if c.max() < 75 and c.max() - c.min() < 45: pal[n] = (58, 58, 80); continue     # outline -> slate
        dist = np.sqrt(((P - c) ** 2).sum(1)); k = dist.argmin()
        if dist[k] < 14: pal[n] = P[k]
        else: extra += 1
    rgb2 = pal[np.asarray(q)].astype(np.uint8)
    img = np.dstack([rgb2, np.where(alpha, 255, 0).astype(np.uint8)])
    os.makedirs(OUT, exist_ok=True)
    Image.fromarray(img, 'RGBA').save(os.path.join(OUT, '_sheet_native.png'))
    comps = components(alpha, gap=1)
    boxes = []
    for c in comps:
        if len(c) < 6: continue
        ys, xs = zip(*c); boxes.append([min(xs), min(ys), max(xs) - min(xs) + 1, max(ys) - min(ys) + 1])
    boxes.sort(key=lambda b: (b[1] // 20, b[0]))
    print(img.shape, extra, 'colours kept off-palette (blossom, glow),', len(boxes), 'pieces')
    full = Image.fromarray(img, 'RGBA'); pieces = {}
    for name, idx in NAMES.items():
        bs = [boxes[i] for i in idx]; x0 = min(b[0] for b in bs); y0 = min(b[1] for b in bs); x1 = max(b[0] + b[2] for b in bs); y1 = max(b[1] + b[3] for b in bs)
        full.crop((x0, y0, x1, y1)).save(os.path.join(OUT, name + '.png')); pieces[name] = [x1 - x0, y1 - y0]
    json.dump(pieces, open(os.path.join(OUT, 'pieces.json'), 'w'), indent=1)
    print(pieces)

NAMES = {'tree': [0], 'stairs': [1], 'lantern_l': [2], 'lantern_r': [3], 'runestone_big': [4], 'runestone_small': [5], 'wall_l': [6], 'wall_r': [7],
         'bush_white': [8], 'bush_pink': [9], 'bush_green': [10], 'flowers_white_s': [11], 'fern': [12], 'flowers_white': [13], 'flowers_pink': [14],
         'petals': [15], 'rocks': [16], 'pebbles': [17], 'flowers_pink_big': [18], 'petals_b': [19, 20], 'vine': [21], 'vine_flower': [22]}

if __name__ == '__main__':
    main(sys.argv[1])
