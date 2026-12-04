"""The three starters, recut (4 Dec 2026) because the first cut looked wrong in the game: too tall beside the 22px farmer,
muddy colours, and faces lost (Knellum's eyes vanished into a black hole, Skimble's into its outline).

Same ChatGPT source sheets (art/fablemon/source/new_starters). What changed, against the Art Bible:
- size: about 20px tall, smaller than the farmer (s.4, s.4b), on 32px cells;
- colour: every source pixel is sorted into one of the creature's materials (by hue) and then onto that material's
  short ramp (by brightness), so each sprite uses a few clean ramps instead of an averaged blur (s.3);
- each game pixel takes the commonest material in the block it covers; the silhouette gets the slate outline #3A3A50;
- eyes are found in the source and stamped back as whole pixels so the face reads at game size (s.4b).
Usage: python3 tools/art/cut_starters_v2.py [name ...]"""
import os, sys, colorsys, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
from pack_frames import frames, place
SRC = os.path.join(ROOT, 'art', 'fablemon', 'source', 'new_starters')
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
OUTLINE, EYE = hx('#3A3A50'), hx('#2A2838')

# materials: name -> (test on hue 0-360 / saturation / value, ramp dark -> light). First match wins. 'line' = dark inner lines.
C = {
  'flickit': dict(target=20, line='#7D3846', eye='dark', mats=[
    ('flame', lambda h, s, v: 38 <= h <= 70 and s > .55 and v > .8, ['#F2B22B', '#F8D239']),
    ('cream', lambda h, s, v: 15 <= h <= 50 and s < .5 and v > .75, ['#F0C48C', '#FBE3B8']),
    ('paw', lambda h, s, v: v < .5, ['#6B383B', '#7D3846']),
    ('fur', lambda h, s, v: True, ['#B8452B', '#DC5A2C', '#EE7A3A'])]),
  'knellum': dict(target=21, line='#5C4A44', eye='glow', mats=[
    ('eye', lambda h, s, v: 25 <= h <= 60 and s > .7 and v > .85, ['#F8D239']),
    ('leaf', lambda h, s, v: 55 <= h <= 160, ['#268B49', '#49A92F', '#7FBF40']),
    ('bark', lambda h, s, v: True, ['#8A4B3C', '#B5754D', '#CF9258'])]),
  'skimble': dict(target=20, line='#2C5F78', eye='dark', mats=[
    ('cream', lambda h, s, v: 20 <= h <= 60 and s < .4 and v > .75, ['#EAD9B8', '#F8EED6']),
    ('stone', lambda h, s, v: s < .24 and v > .8, ['#B2D3E0', '#DDF0F4']),
    ('fur', lambda h, s, v: True, ['#2C6E8E', '#3A93B0', '#5BB9CF'])]),
}

def key(path):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(int)
    d = np.sqrt(((a[..., :3] - [255, 0, 255]) ** 2).sum(2))
    lab, n = ndimage.label(d < 170)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge)) | (d < 90)
    fr = ndimage.binary_dilation(bg) & ~bg & (a[..., 0] > 150) & (a[..., 2] > 150) & (a[..., 1] < 140)
    a[..., 3] = np.where(bg | fr, 0, 255)
    return Image.fromarray(a.astype(np.uint8))

def classify(a, cfg):
    """source pixels -> index into the flat colour list (0 = dark line), plus that list"""
    rgb = a[..., :3] / 255.; mx = rgb.max(2); mn = rgb.min(2); v = mx; s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]; d = np.maximum(mx - mn, 1e-6)
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    cols = [hx(cfg['line'])]; idx = np.zeros(a.shape[:2], int); done = (v < .3) | ((v < .42) & (s < .45))   # the black outline and inner lines
    for name, test, ramp in cfg['mats']:
        m = np.vectorize(test)(h, s, v) & ~done; done |= m
        if len(ramp) == 1 or not m.any(): idx[m] = len(cols)
        else:
            # steps by brightness against the material's usual (median) brightness, so most of it is one flat mid tone
            lum = (rgb * [.3, .59, .11]).sum(2); med = np.median(lum[m]); qs = {2: [.86], 3: [.84, 1.13], 4: [.8, .97, 1.14], 5: [.72, .88, 1.04, 1.2]}[len(ramp)]; qs = [med * q for q in qs]
            idx[m] = len(cols) + np.searchsorted(qs, lum[m])
        cols += [hx(c) for c in ramp]
    return idx, cols

def snap(im, b, cfg):
    a = np.asarray(im).astype(int); H, W = a.shape[:2]; nw, nh = max(1, round(W / b)), max(1, round(H / b)); bx, by = W / nw, H / nh
    idx, cols = classify(a, cfg); op = a[..., 3] >= 128; idx[~op] = -1
    eyei = next((sum(len(m[2]) for m in cfg['mats'][:i]) + 1 for i, m in enumerate(cfg['mats']) if m[0] == 'eye'), None)
    # dark-eyed creatures: each eye is a dark blob with a white glint. Take the blob out of the picture (fill it with
    # the fur round it) and remember where it was, so the eye can go back as a clean 1x2 pixel mark.
    eyes = []
    if cfg['eye'] == 'dark':
        rgb = a[..., :3]; deep = ndimage.binary_erosion(op, iterations=int(b * .8)); glab, gn = ndimage.label(op & (rgb.min(2) > 215) & deep)
        dlab, dn = ndimage.label(idx == 0); dsz = ndimage.sum(idx == 0, dlab, range(1, dn + 1)) if dn else []
        for g in range(1, gn + 1):
            gm = glab == g
            if not (b * b * .08 <= gm.sum() <= b * b * .9): continue
            near = ndimage.binary_dilation(gm, iterations=3); ids = [k for k in np.unique(dlab[near]) if k and dsz[k - 1] <= b * b * 5]
            if not ids: continue
            ids = [max(ids, key=lambda k: (dlab[near] == k).sum())]   # just the eye itself, not a mouth or nose nearby
            reg = np.isin(dlab, ids) | gm; ys, xs = np.where(reg); eyes.append((ys.mean() / by, xs.mean() / bx))
            ring = ndimage.binary_dilation(reg, iterations=int(b * .6)) & ~reg & (idx > 0); v, cn = np.unique(idx[ring], return_counts=True)
            idx[ndimage.binary_dilation(reg, iterations=2) & op & ((idx == 0) | gm)] = v[cn.argmax()] if len(v) else 1
    # glowing eyes (Knellum): the same, but the eye is the bright patch itself and goes back in its own colour
    if cfg['eye'] == 'glow' and eyei:
        glab, gn = ndimage.label(idx == eyei)
        for g in range(1, gn + 1):
            gm = glab == g
            if gm.sum() >= b * b * .15: ys, xs = np.where(gm); eyes.append((ys.mean() / by, xs.mean() / bx))
        idx[idx == eyei] = 0
    # two eyes on nearly the same line sit on the same line
    if len(eyes) == 2 and abs(eyes[0][0] - eyes[1][0]) < 2.2: cy = (eyes[0][0] + eyes[1][0]) / 2; eyes = [(cy, e[1]) for e in eyes]
    out = np.zeros((nh, nw, 4), np.uint8); kind = -np.ones((nh, nw), int)
    for j in range(nh):
        for i in range(nw):
            sl = (slice(int(j * by), int((j + 1) * by)), slice(int(i * bx), int((i + 1) * bx)))
            if op[sl].mean() < .5: continue
            o = idx[sl][op[sl]]; body = o[o > 0]
            if len(body) < len(o) * cfg.get('linecut', .42): k = 0
            else: v, cn = np.unique(body, return_counts=True); k = v[cn.argmax()]
            kind[j, i] = k
    m = kind >= 0; edge = m & ~ndimage.binary_erosion(ndimage.binary_fill_holes(m), np.ones((3, 3)))
    # despeckle: a lone inner pixel takes the colour most of its neighbours share
    for _ in range(2):
        k2 = kind.copy()
        for j in range(1, nh - 1):
            for i in range(1, nw - 1):
                k = kind[j, i]
                if k < 0 or edge[j, i] or k == eyei: continue
                nb = [kind[j + dy, i + dx] for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)) if kind[j + dy, i + dx] >= 0 and not edge[j + dy, i + dx]]
                if nb and k not in nb: v, cn = np.unique(nb, return_counts=True); k2[j, i] = v[cn.argmax()]
        kind = k2
    for j in range(nh):
        for i in range(nw):
            if kind[j, i] >= 0: out[j, i] = (*(OUTLINE if edge[j, i] else cols[kind[j, i]]), 255)
    for cy, cx in eyes:
        y0, xx = int(round(cy - 1)), int(cx)
        for yy in (y0, y0 + 1):
            if 0 <= yy < nh and 0 <= xx < nw and m[yy, xx]: out[yy, xx, :3] = cols[eyei] if cfg['eye'] == 'glow' else EYE
    o = Image.fromarray(out, 'RGBA'); bb = o.getbbox(); return o.crop(bb) if bb else o

def body(s):
    m = np.asarray(s)[..., 3] > 0; lab, n = ndimage.label(m, np.ones((3, 3)))
    sz = ndimage.sum(m, lab, range(1, n + 1)); i = int(np.argmax(sz)) + 1; sl = ndimage.find_objects(lab)[i - 1]
    return (s, (sl[1].start + sl[1].stop) / 2, sl[0].stop)

def build(name, out=None):
    cfg = C[name]; kw, kb = key(os.path.join(SRC, name + '_walk.png')), key(os.path.join(SRC, name + '_battle.png'))
    W = frames(kw, 4, 3); B = frames(kb, 6, 4)
    hb = lambda f: np.asarray(f[0])[..., 3].any(1).sum()
    bw = hb(W[0][1]) / cfg['target']; bb = hb(B[0][0]) / cfg['target']
    sw = [[body(snap(f[0], bw, cfg)) for f in row] for row in W]
    sb = [[body(snap(f[0], bb, cfg)) if f else None for f in row] for row in B]
    rows = [[r[0], r[1], r[2], r[1]] for r in sw] + [sb[i] for i in range(4)] + [[sb[4][0], sb[4][1]], sb[5]]
    mw = max(f[0].size[0] for r in rows for f in r if f); mh = max(f[0].size[1] for r in rows for f in r if f)
    cell = max(32, int(np.ceil((max(mw, mh) + 2) / 8) * 8)); base = cell - 3
    sheet = Image.new('RGBA', (cell * 4, cell * 10))
    for r, row in enumerate(rows):
        for c, f in enumerate(row):
            if f: sheet.paste(place(f, cell, base), (c * cell, r * cell))
    sheet.save(out or os.path.join(ROOT, 'art', 'fablemon', name + '_sheet.png'))
    print(name, 'blocks', round(bw, 2), round(bb, 2), 'stand', sw[0][1][0].size, 'cell', cell, 'base', base)
    return cell, base

if __name__ == '__main__':
    for n in sys.argv[1:] or list(C): build(n, os.environ.get('OUT') and os.path.join(os.environ['OUT'], n + '_sheet.png'))
