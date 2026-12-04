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

def pixelize(im, ncol, b=B):
    a = np.asarray(im.convert('RGBA')).astype(int); H, W = a.shape[:2]; op = a[..., 3] >= 128
    rgb = a[..., :3].copy(); rgb[~op] = rgb[op].mean(0)   # see-through pixels must not take palette slots
    q = Image.fromarray(rgb.astype(np.uint8)).quantize(ncol, method=Image.Quantize.MAXCOVERAGE, dither=Image.Dither.NONE)
    P = np.array(q.getpalette()[:ncol * 3]).reshape(-1, 3); idx = np.asarray(q).astype(int)
    dark = (P.max(1) < 78) & (P.sum(1) < 175) & (P[:, 1] <= P[:, [0, 2]].max(1));   # near-black outline, but not the plate's dark green
    P[dark] = OUT; di = int(np.where(dark)[0][0]) if dark.any() else -1; idx[np.isin(idx, np.where(dark)[0])] = di
    nh, nw = int(np.ceil(H / b)), int(np.ceil(W / b)); kind = -np.ones((nh, nw), int)
    for j in range(nh):
        for i in range(nw):
            sl = (slice(int(j * b), max(int(j * b) + 1, int((j + 1) * b))), slice(int(i * b), max(int(i * b) + 1, int((i + 1) * b))))
            if op[sl].mean() < .5: continue
            o = idx[sl][op[sl]]; nd = o[o != di]
            if len(nd) < len(o) * .5: kind[j, i] = di
            else: v, c = np.unique(nd, return_counts=True); kind[j, i] = v[c.argmax()]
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

def faces():
    src = Image.open(os.path.join(D, 'source', 'hollis_faces.png')).convert('RGBA'); px = pixelize(src, 56); a = np.asarray(px)[..., 3] > 0
    sheet = Image.new('RGBA', (96 * 6, 96 * 2)); cw, ch = a.shape[1] / 6, a.shape[0] / 2
    for r in range(2):
        for c in range(6):
            x0, x1, y0, y1 = int(c * cw), int((c + 1) * cw), int(r * ch), int((r + 1) * ch); m = a[y0:y1, x0:x1]
            ys, xs = np.where(m); bot = ys.max(); sh = np.where(m[bot - 6:bot + 1].any(0))[0]   # the shirt (bottom rows) anchors the bust
            cell = px.crop((x0, y0, x1, y1)); sheet.alpha_composite(cell, (c * 96 + 4 - int(sh.min()), r * 96 + 95 - int(bot)))
    sheet.save(os.path.join(D, 'hollis_faces.png')); print('faces', sheet.size)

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
if __name__ == '__main__':
    faces(); box()
