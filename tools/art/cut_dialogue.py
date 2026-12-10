"""The talk box and Hollis's faces (the user's ChatGPT pictures, 4 Dec 2026), rebuilt as true pixel art.
Both sources are smooth pictures with blocky outlines. Each is reduced 3.75:1 (so a face is 92px tall, the same scale
as the 96px monster portraits): the picture is first cut to a short list of its own colours, then every game pixel
takes the commonest colour in the block it covers, dark outline colours become the slate #3A3A50 (Art Bible s.3) and
lone pixels are cleaned. Detail is kept (shirt checks, beard, wood grain), smooth shading is not.
Out: art/ui_dialogue/hollis_faces.png (6x2 cells of 96px, bust anchored the same in every cell), chat_box.png
(the box with its 'next' arrow and the name plate's stitching removed: the game draws those), chat_next.png."""
import os, json, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(ROOT, 'art', 'ui_dialogue'); B = 3.75
OUT = np.array([0x3A, 0x3A, 0x50])

def pixelize(im, ncol, b=B, light=0, by=None):   # by: a different vertical scale, when a picture has to land on a set grid
    a = np.asarray(im.convert('RGBA')).astype(int); H, W = a.shape[:2]; op = a[..., 3] >= 128
    rgb = a[..., :3].copy(); rgb[~op] = rgb[op].mean(0)   # see-through pixels must not take palette slots
    q = Image.fromarray(rgb.astype(np.uint8)).quantize(ncol, method=Image.Quantize.MAXCOVERAGE, dither=Image.Dither.NONE)
    P = np.array(q.getpalette()[:ncol * 3]).reshape(-1, 3); idx = np.asarray(q).astype(int)
    dark = (P.max(1) < 78) & (P.sum(1) < 175) & (P[:, 1] <= P[:, [0, 2]].max(1));   # near-black outline, but not the plate's dark green
    P[dark] = OUT; di = int(np.where(dark)[0][0]) if dark.any() else -1; idx[np.isin(idx, np.where(dark)[0])] = di
    by = by or b; nh, nw = int(np.ceil(H / by)), int(np.ceil(W / b)); kind = -np.ones((nh, nw), int)
    for j in range(nh):
        for i in range(nw):
            sl = (slice(int(j * by), max(int(j * by) + 1, int((j + 1) * by))), slice(int(i * b), max(int(i * b) + 1, int((i + 1) * b))))
            if op[sl].mean() < .5: continue
            o = idx[sl][op[sl]]; nd = o[o != di]
            if len(nd) < len(o) * .5: kind[j, i] = di
            else: v, c = np.unique(nd, return_counts=True); kind[j, i] = v[c.argmax()]
            # thin bright details on a dark ground (a row of teeth in an open mouth) survive if they fill enough of the block
            if light and P[kind[j, i]].sum() < 330:
                lt = [(cc, vv) for vv, cc in zip(*np.unique(o, return_counts=True)) if P[vv].min() > 185 and cc >= len(o) * light]
                if lt: kind[j, i] = max(lt)[1]
    for _ in range(2):   # a lone pixel takes its neighbours' commonest colour
        k2 = kind.copy()
        for j in range(1, nh - 1):
            for i in range(1, nw - 1):
                k = kind[j, i]
                if k < 0: continue
                nb = [kind[j + dy, i + dx] for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)) if kind[j + dy, i + dx] >= 0]
                if len(nb) >= 3 and k not in nb: v, c = np.unique(nb, return_counts=True); k2[j, i] = v[c.argmax()]
        kind = k2
    out = np.zeros((nh, nw, 4), np.uint8); m = kind >= 0; out[m, :3] = P[kind[m]]; out[m, 3] = 255
    return Image.fromarray(out, 'RGBA')

def faces(name='hollis', b=None):
    """6x2 faces -> 6x2 cells of 96px. Rows and columns are found from the gaps between the pictures; the scale is set
    so a bust is 92px tall (Hollis's sheet is the 3.75 reference)."""
    src = Image.open(os.path.join(D, 'source', name + '_faces.png')).convert('RGBA'); A = np.asarray(src)[..., 3] >= 128
    if A.all(): rgb = np.asarray(src)[..., :3]; A = rgb.min(2) < 236; src.putalpha(Image.fromarray((A * 255).astype(np.uint8)))
    def runs(v, n):   # the n longest runs of filled lines, in order
        r, s0 = [], None
        for i, x in enumerate(list(v) + [False]):
            if x and s0 is None: s0 = i
            if not x and s0 is not None: r.append((s0, i)); s0 = None
        return sorted(sorted(r, key=lambda t: t[0] - t[1])[:n])
    rows = runs(A.any(1), 2)
    if b is None: b = max(y1 - y0 for y0, y1 in rows) / 92
    px = pixelize(src, 56, b, light=.3 if name == 'bram' else 0); P = np.asarray(px); a = P[..., 3] > 0; sheet = Image.new('RGBA', (96 * 6, 96 * 2))
    # each bust is one of the twelve biggest shapes; a loose mark (!, ?, a sweat drop) belongs to the nearest bust
    lab, n = ndimage.label(a, np.ones((3, 3))); sz = ndimage.sum(a, lab, range(1, n + 1)); sl = ndimage.find_objects(lab)
    busts = sorted(np.argsort(sz)[-12:] + 1, key=lambda k: (sl[k - 1][0].start > a.shape[0] / 2, sl[k - 1][1].start)); own = {k: [k] for k in busts}
    ctr = lambda k: ((sl[k - 1][0].start + sl[k - 1][0].stop) / 2, (sl[k - 1][1].start + sl[k - 1][1].stop) / 2)
    for k in range(1, n + 1):
        if k in own or sz[k - 1] < 3: continue
        cy, cx = ctr(k); own[min(busts, key=lambda q: abs(ctr(q)[0] - cy) * 3 + abs(ctr(q)[1] - cx))].append(k)
    for i, k in enumerate(busts):
        m = np.isin(lab, own[k]); ys, xs = np.where(m); cell = P.copy(); cell[~m] = 0; cell = Image.fromarray(cell, 'RGBA').crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        bm = lab[sl[k - 1]] == k; bot = sl[k - 1][0].stop - 1; left = sl[k - 1][1].start + int(np.where(bm[-7:].any(0))[0].min())   # the shirt (bottom rows) anchors the bust
        sheet.alpha_composite(cell, ((i % 6) * 96 + 4 + int(xs.min()) - left if (i % 6) * 96 + 4 + int(xs.min()) - left >= 0 else 0, (i // 6) * 96 + 95 - bot + int(ys.min())))
    if name == 'bram':   # his laughing mouth: the thin row of top teeth came out as two teeth with a gap. Redrawn by hand as one unbroken row
        S = np.asarray(sheet).copy(); x0 = 192 + 42
        assert tuple(S[48, x0 + 2, :3]) == (0x7D, 0x35, 0x2F) or tuple(S[48, x0, :3]) == (0xF4, 0xE3, 0xD0), 'the laughing face moved: check the teeth fix'
        S[48, x0:x0 + 10, :3] = (0xF4, 0xE3, 0xD0); S[49, x0 - 1:x0 + 10, :3] = (0x57, 0x21, 0x19)
        sheet = Image.fromarray(S, 'RGBA')
    sheet.save(os.path.join(D, name + '_faces.png')); print(name, 'faces', sheet.size, 'scale', round(b, 2))

def box():
    src = Image.open(os.path.join(D, 'source', 'chat_box.png')).convert('RGBA'); a = np.asarray(src).copy()
    arrow = np.asarray(pixelize(src.crop((1940, 488, 2044, 566)), 6)).copy(); arrow[arrow[..., :3].min(2) > 170, 3] = 0   # drop the parchment round it
    arrow = Image.fromarray(arrow, 'RGBA'); arrow.crop(arrow.getbbox()).save(os.path.join(D, 'chat_next.png'))
    a[488:566, 1940:2044] = a[470, 1900]                                    # paint out the arrow with the parchment beside it
    px = pixelize(Image.fromarray(a), 56); bb = px.getbbox(); px = px.crop(bb); px.save(os.path.join(D, 'chat_box.png')); print('box', px.size)
    # the game's pieces: the name plate shortened by 50px (five stitches) so the box fits a narrow phone, then a fixed
    # left end (portrait frame + name plate), a 1px middle that stretches, and a fixed right end
    n = np.asarray(px); n = np.concatenate([n[:, :185], n[:, 235:]], 1); S = Image.fromarray(n, 'RGBA')
    S.crop((0, 0, 300, S.height)).save(os.path.join(D, 'chat_l.png')); S.crop((300, 0, 301, S.height)).save(os.path.join(D, 'chat_m.png')); S.crop((S.width - 70, 0, S.width, S.height)).save(os.path.join(D, 'chat_r.png'))
    return S
import sys
if __name__ == '__main__' and len(sys.argv) > 1:
    for n in sys.argv[1:]: faces(n)
elif __name__ == '__main__':
    faces('hollis', B); faces('bram')
    for n in ('iris', 'rowan', 'abel'): faces(n)   # the developer's ChatGPT faces for Rootwood's villagers (6 Dec 2026)
    for n in ('fern', 'arthur', 'pip', 'hazel'): faces(n)   # and the Sunken Hollows villagers (10 Dec 2026)
    box()
