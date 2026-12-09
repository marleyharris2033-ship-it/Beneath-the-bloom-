"""The developer's interface pack "Beneath the Bloom UI Assets" (9 Dec 2026), in art/ui_bloomui/source/png/.

The frames, buttons, tabs, slots, meters, glyphs and joystick pieces are already clean pixel art on the slate outline and go in
as they are. The sixteen 32x32 pictures (icon_*) arrived with hundreds of near-identical shades and a dark plum outline: each is
cut back to a small set of real colours (k-means from the picture's own colours; KCOL per icon), its outline turned slate
#3A3A50 (the Art Bible), and any colour within SNAP of a palette colour moved onto it. The coin is also made at 16x16 for the HUD.
Out: art/ui_bloomui/<name>.png (every piece), read by tools/build/build.py as bu_<name>."""
import os, glob, json
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'art', 'ui_bloomui', 'source', 'png'); OUT = os.path.join(ROOT, 'art', 'ui_bloomui')
SLATE = (0x3A, 0x3A, 0x50)
KCOL = {'icon_smithy': 22, 'icon_farm': 22, 'icon_compass': 20, 'icon_camp': 20, 'icon_journal': 20, 'icon_rootgate': 20}   # default 18
SNAP = 14

def palette():
    out = []
    for ln in open(os.path.join(ROOT, 'art', 'fablemon_sampled_palette.gpl')):
        p = ln.split()
        if len(p) >= 3 and all(x.isdigit() for x in p[:3]): out.append(tuple(int(x) for x in p[:3]))
    return np.array(out, float)

def kmeans(X, k, it=30):
    # start from the most different colours (farthest-point), so small bright details (a flower, a flame) keep a centre
    C = [X[np.argmax(((X - X.mean(0)) ** 2).sum(1))]]
    for _ in range(k - 1): C.append(X[np.argmax(np.min([((X - c) ** 2).sum(1) for c in C], 0))])
    C = np.array(C, float)
    for _ in range(it):
        lab = np.argmin(((X[:, None] - C[None]) ** 2).sum(2), 1)
        for j in range(k):
            m = X[lab == j]
            if len(m): C[j] = m.mean(0)
    return C, lab

def clean_icon(im, k, PAL):
    a = np.array(im.convert('RGBA')); A = a[..., 3] > 0; X = a[..., :3][A].astype(float)
    C, lab = kmeans(X, min(k, len(np.unique(X, axis=0))))
    for j, c in enumerate(C):
        d = np.sqrt(((PAL - c) ** 2).sum(1)); i = d.argmin()
        if d[i] < SNAP: C[j] = PAL[i]
        if c.sum() < 150 and c[2] >= c[0] - 8: C[j] = SLATE          # the dark plum outline -> slate
    o = np.zeros_like(a); px = C[lab].round().astype(np.uint8)
    o[..., :3][A] = px; o[..., 3][A] = 255
    return Image.fromarray(o)

def main():
    PAL = palette(); os.makedirs(OUT, exist_ok=True)
    for f in sorted(glob.glob(os.path.join(SRC, '*.png'))):
        n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBA')
        if n.startswith('icon_'): im = clean_icon(im, KCOL.get(n, 18), PAL)
        im.save(os.path.join(OUT, n + '.png'))
    # plain buttons for squares and for buttons whose words take two lines: the two brass rivets (x 5-7, y 9-11 from each end)
    # would be stretched into lines there, so they are painted over with the button's own fill
    for f in sorted(glob.glob(os.path.join(OUT, 'button_*.png'))):
        if f.endswith('_plain.png'): continue
        im = Image.open(f).convert('RGBA'); W, H = im.size; px = im.load()
        for y in range(8, 13):
            for x in list(range(4, 9)) + list(range(W - 9, W - 4)): px[x, y] = px[W // 2, y]
        im.save(f[:-4] + '_plain.png')
    # the coin by your gold on the HUD: the 32 px coin brought to 16 px (each 2x2 block takes its most common colour), drawn 1:1
    c = np.array(Image.open(os.path.join(OUT, 'icon_coin.png'))); s = np.zeros((16, 16, 4), np.uint8); m = np.zeros((16, 16), bool)
    for y in range(16):
        for x in range(16):
            b = [tuple(int(v) for v in p) for p in c[y * 2:y * 2 + 2, x * 2:x * 2 + 2].reshape(4, 4) if p[3]]
            if len(b) < 2: continue
            m[y, x] = True; inner = [p for p in b if p[:3] != SLATE]
            s[y, x] = max(set(inner), key=inner.count) if inner else SLATE + (255,)
    for y in range(16):   # one even slate line all round, as the Art Bible's outlines are
        for x in range(16):
            if m[y, x] and any(not (0 <= y + dy < 16 and 0 <= x + dx < 16) or not m[y + dy, x + dx] for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))): s[y, x] = SLATE + (255,)
    Image.fromarray(s).save(os.path.join(OUT, 'coin16.png'))
    json.dump(json.load(open(os.path.join(ROOT, 'art', 'ui_bloomui', 'source', 'slices.json'))), open(os.path.join(OUT, 'slices.json'), 'w'))
    print('bloom ui:', len(glob.glob(os.path.join(OUT, '*.png'))), 'pieces')

if __name__ == '__main__': main()
