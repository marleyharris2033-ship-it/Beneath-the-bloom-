#!/usr/bin/env python3
"""The three bars by the clock (the developer's ChatGPT pictures, 5 Dec 2026: art/ui_hud/source/bar_<health|energy|fablemon>.png, each a
big pixel drawing of an icon joined to a full bar; one of its pixels is about 30 source px).
The bar itself is a few thin straight lines (outline, cream band, dark rim, fill, and the same again below), and a line only two-thirds
of a pixel thick does not survive being reduced by sampling. So the bar's make-up is MEASURED down the middle of the picture (which
bands, in which order, how thick) and laid out again on whole game pixels in the picture's own colours, with its rounded right end.
The icon is reduced as tools/art/cut_hud_icons.py does (short palette, each game pixel takes the colour that fills most of it) and keeps
its place over the bar's left end; each band is followed leftwards in the full-size picture until it meets the icon's outline.
The filled part is left OUT, as a see-through window: the game draws the fill behind it at whatever width the number needs.
Out: art/ui_hud/bar_<name>.png and art/ui_hud/bars.json (each bar's size, its window, and the fill's colours row by row). The fills are
the developer's choice, not the pictures' own: health red, energy yellow, Fablemon green (the green is the energy picture's).
ChatGPT draws; this reduces."""
import os, json, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(ROOT, 'art', 'ui_hud'); SLATE = (0x3A, 0x3A, 0x50)
PX = 15.; NCOL = 20   # half of one of the pictures' own pixels: at a whole one the icons lost their shape (the paw's toes ran together; the developer: "I can't even tell what the beast one is"), so everything is cut at twice the detail and shown at its own size
FILL = { 'health': 'health', 'fablemon': 'energy', 'energy': ['#FFD84A', '#F8C234', '#EBA624', '#D48E1C'] }   # whose drawn fill a bar uses, or colours top to bottom
def classes(px, op):   # D dark line, F coloured fill, C cream, _ nothing
    return np.where(~op, '_', np.where(px.max(-1) < 90, 'D', np.where(px.max(-1) - px.min(-1) > 95, 'F', 'C')))
def runs(c):
    out = []
    for i, v in enumerate(c):
        if out and out[-1][0] == v: out[-1][2] = i + 1
        else: out.append([v, i, i + 1])
    return [r for r in out if r[2] - r[1] > 3]

def cut(name):
    a = np.asarray(Image.open(os.path.join(D, 'source', 'bar_' + name + '.png')).convert('RGBA')).astype(int); rgb = a[..., :3]
    pale = (rgb.min(2) > 228) | (a[..., 3] < 128); lab, n = ndimage.label(pale); edge = (set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1])) - {0}; op = ~np.isin(lab, list(edge))
    ys, xs = np.where(op); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; cls = classes(rgb, op)
    xm = int(x0 + (x1 - x0) * .6); bands = [r for r in runs(cls[:, xm]) if r[0] != '_']; assert ''.join(b[0] for b in bands) == 'DCDFDCD', (name, bands)
    rows = [max(1, round((b[2] - b[1]) / PX)) for b in bands]; top = bands[0][1]; bot = bands[-1][2]; ra, rb = int(np.ceil((top - y0) / PX - .2)), int(np.ceil((y1 - bot) / PX - .2))
    H = ra + sum(rows) + rb; W = int(np.ceil((x1 - x0) / PX)); gx = lambda X: x1 - (W - X) * PX; gy = lambda Y: top + (Y - ra) * (bot - top) / sum(rows)
    cream = tuple(int(v) for v in np.median(rgb[(bands[1][1] + bands[1][2]) // 2, xm - 200:xm + 200], 0))
    # the icon and whatever else is there, reduced on the same grid
    crop = rgb.clip(0, 255).astype(np.uint8).copy(); crop[~op] = crop[op].mean(0).astype(np.uint8)
    pim = Image.fromarray(crop).quantize(NCOL, method=Image.Quantize.MEDIANCUT, kmeans=6, dither=Image.Dither.NONE); P = np.array(pim.getpalette()[:NCOL * 3]).reshape(-1, 3); idx = np.asarray(pim).astype(int).copy(); idx[~op] = NCOL
    out = np.zeros((H, W, 4), np.uint8)
    for Y in range(H):
        for X in range(W):
            cy0, cx0 = int(gy(Y)), int(gx(X)); cell = idx[max(0, cy0 + 3):max(1, int(gy(Y + 1)) - 3), max(0, cx0 + 3):max(1, int(gx(X + 1)) - 3)]
            if not cell.size: continue
            k = np.bincount(cell.ravel(), minlength=NCOL + 1).argmax()
            if k < NCOL: out[Y, X] = (*(SLATE if P[k].max() < 90 else P[k]), 255)
    # the bar, band by band: from its rounded right end leftwards until the band meets the icon's outline in the full-size picture
    Y = ra; win = [W, 0, 0, 0]; offs = [0, rows[0], rows[0] + rows[1], rows[0] + rows[1] + rows[2]]; kind = 'DCD'
    paint = lambda k: (*SLATE, 255) if k == 'D' else (*cream, 255) if k == 'C' else (0, 0, 0, 0)
    for bi, (b, n) in enumerate(zip(bands, rows)):
        yc = (b[1] + b[2]) // 2; L = min(bi, len(bands) - 1 - bi)   # 0 outline, 1 cream, 2 rim, 3 fill
        for r in range(n):
            xr = W - (rows[0] if L == 0 else offs[L])   # the outline's corner is cut by its own thickness
            for X in range(xr - 1, -1, -1):
                c = cls[yc, int(gx(X) + PX / 2)]
                if X < xr - 10 and (c == '_' or (b[0] == 'D' and c != 'D') or (b[0] != 'D' and c == 'D')):
                    for X2 in range(X, -1, -1):   # a stray pixel of the band's old colour left between there and the icon's outline
                        if b[0] == 'D' or out[Y + r, X2, 3] == 0 or tuple(out[Y + r, X2, :3]) == SLATE: break
                        out[Y + r, X2] = paint(b[0])
                        if b[0] == 'F': win[0] = min(win[0], X2)
                    break
                out[Y + r, X] = paint(b[0])
                if b[0] == 'F': win[0] = min(win[0], X); win[2] = max(win[2], X + 1)
            if b[0] == 'F': win[1] = min(win[1] or Y + r, Y + r); win[3] = Y + r + 1
            out[Y + r, xr:] = (0, 0, 0, 0)
            for jn in range(L): out[Y + r, W - offs[jn + 1]:W - offs[jn]] = paint(kind[jn])   # the right end: each band is closed by the ones outside it
        Y += n
    fb = bands[3]; shades = ['#%02X%02X%02X' % tuple(int(v) for v in np.median(rgb[int(fb[1] + (fb[2] - fb[1]) * (i + .5) / rows[3]), xm - 300:xm + 300], 0)) for i in range(rows[3])]
    Image.fromarray(out, 'RGBA').save(os.path.join(D, 'bar_' + name + '.png')); print(name, W, 'x', H, 'rows', rows, 'window', win, shades)
    return { 'w': W, 'h': H, 'x': win[0], 'y': win[1], 'fw': win[2] - win[0], 'fh': win[3] - win[1], 'own': shades }

if __name__ == '__main__':
    B = { n: cut(n) for n in ('health', 'energy', 'fablemon') }
    for n, b in B.items(): f = FILL[n]; b['fill'] = f if isinstance(f, list) else B[f]['own']
    for b in B.values(): del b['own']
    json.dump(B, open(os.path.join(D, 'bars.json'), 'w'), indent=1)
