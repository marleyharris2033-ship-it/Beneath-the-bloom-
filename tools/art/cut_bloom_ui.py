"""Cut the six Beneath the Bloom UI sheets (the user's art, 3 Dec 2026) into named, transparent, game-pixel pieces.

  python3 tools/art/cut_bloom_ui.py   ->  art/ui_bloom/*.png + pieces.json (+ _preview.png)

The sheets are large pictures of pixel art, so each is sampled back to one pixel per art pixel (journal and
controls: 4 px blocks; nav icons 7.3; badges 7.5; action icons 8; stat icons 11.5 so they sit in a text row),
edges are made fully solid or fully clear, colours are reduced to discrete ramps with the dark outline on slate
#3A3A50 (Art Bible), and every piece is cut by where it sits on its sheet and given a name.
Panels, buttons and bars that must grow are rebuilt as nine-slices: corners kept as drawn, edges made to repeat
(stitching redrawn on a fixed 4 px beat so it tiles), centres flat. pieces.json records each size and slice margin.
"""
import json, os, sys
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'art', 'ui_bloom', 'source'); OUT = os.path.join(ROOT, 'art', 'ui_bloom')
INK = (58, 58, 80)

def comps(alpha, gap=2, min_area=40):
    H, W = alpha.shape; seen = np.zeros_like(alpha, bool); out = []
    for y, x in zip(*np.nonzero(alpha)):
        if seen[y, x]: continue
        st = [(y, x)]; seen[y, x] = True; x0 = x1 = x; y0 = y1 = y; n = 0
        while st:
            cy, cx = st.pop(); n += 1; x0 = min(x0, cx); x1 = max(x1, cx); y0 = min(y0, cy); y1 = max(y1, cy)
            ya, yb, xa, xb = max(0, cy - gap), min(H, cy + gap + 1), max(0, cx - gap), min(W, cx + gap + 1)
            sub = alpha[ya:yb, xa:xb] & ~seen[ya:yb, xa:xb]
            for dy, dx in zip(*np.nonzero(sub)): seen[ya + dy, xa + dx] = True; st.append((ya + dy, xa + dx))
        if n >= min_area: out.append((int(x0), int(y0), int(x1) + 1, int(y1) + 1))
    return sorted(out, key=lambda b: (b[1] // 40, b[0]))

def down(a, S, ox=0.0, oy=0.0):
    H, W = int(round((a.shape[0] - oy) / S)), int(round((a.shape[1] - ox) / S)); out = np.zeros((H, W, 4), np.uint8)
    for j in range(H):
        for i in range(W):
            y0 = int(oy + j * S + S * .2); y1 = max(y0 + 1, int(oy + j * S + S * .8)); x0 = int(ox + i * S + S * .2); x1 = max(x0 + 1, int(ox + i * S + S * .8))
            blk = a[y0:y1, x0:x1].reshape(-1, 4)
            if not len(blk): continue
            op = blk[:, 3] > 110
            if op.mean() < .5: continue
            b = blk[op]; q = (b[:, :3] // 16).astype(int); key = q[:, 0] * 4096 + q[:, 1] * 64 + q[:, 2]
            vals, cnt = np.unique(key, return_counts=True); out[j, i, :3] = b[key == vals[cnt.argmax()], :3].mean(0); out[j, i, 3] = 255
    return out

def phase(a, S):
    best = (1e18, 0, 0); lum = a[..., :3].astype(float).sum(-1); op = a[..., 3] > 110
    for oy in np.arange(0, S, S / 6):
        for ox in np.arange(0, S, S / 6):
            H, W = int((a.shape[0] - oy) / S), int((a.shape[1] - ox) / S); tot = n = 0
            for j in range(H):
                for i in range(W):
                    y0 = int(oy + j * S); x0 = int(ox + i * S); b = lum[y0:int(oy + (j + 1) * S), x0:int(ox + (i + 1) * S)]
                    if b.size and op[y0, x0]: tot += b.var(); n += 1
            if n and tot / n < best[0]: best = (tot / n, ox, oy)
    return best[1], best[2]

def clean(d, colours=40):
    """discrete colours; near-black, low-chroma pixels become the slate outline"""
    rgb = d[..., :3]; op = d[..., 3] > 0
    if not op.any(): return d
    q = Image.fromarray(rgb, 'RGB').quantize(colors=colours, method=Image.Quantize.MEDIANCUT)
    pal = np.array(q.getpalette()[:colours * 3], float).reshape(-1, 3)
    for n, c in enumerate(pal):
        if c.max() < 88 and c.max() - c.min() < 46 and c[1] < max(c[0], c[2]) + 6: pal[n] = INK   # dark and not green: outline (dark green is the leather)
    out = d.copy(); out[..., :3] = pal[np.asarray(q)].astype(np.uint8); out[~op] = 0; return out

def trim(d):
    ys, xs = np.nonzero(d[..., 3]); return d[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def fit(d, w, h):
    """change size without stretching corners: drop or repeat rows/columns through the middle"""
    d = d.copy()
    while d.shape[1] > w: d = np.delete(d, d.shape[1] // 2, 1)
    while d.shape[1] < w: d = np.insert(d, d.shape[1] // 2, d[:, d.shape[1] // 2], 1)
    while d.shape[0] > h: d = np.delete(d, d.shape[0] // 2, 0)
    while d.shape[0] < h: d = np.insert(d, d.shape[0] // 2, d[d.shape[0] // 2], 0)
    return d

def mode_rows(strip):
    """strip: (m, n, 4) rows running along an edge -> one colour per row, or a dash pair for a stitched row"""
    out = []
    for r in strip:
        cols, cnt = np.unique(r.reshape(-1, 4), axis=0, return_counts=True); o = np.argsort(-cnt)
        a = cols[o[0]]
        if len(o) > 1 and cnt[o[1]] > .28 * len(r) and np.abs(cols[o[1], :3].astype(int) - a[:3].astype(int)).sum() > 60: out.append((a, cols[o[1]]))
        else: out.append((a, None))
    return out

def nine(d, m, tile=8, stitch=True):
    """rebuild a panel as a nine-slice: m px corners as drawn, repeating edges (stitches on a 4 px beat), flat centre"""
    h, w = d.shape[:2]; n = m * 2 + tile; o = np.zeros((n, n, 4), np.uint8)
    o[:m, :m] = d[:m, :m]; o[:m, -m:] = d[:m, -m:]; o[-m:, :m] = d[-m:, :m]; o[-m:, -m:] = d[-m:, -m:]
    px = 2 if w - 2 * m > 6 else 0; py = 2 if h - 2 * m > 6 else 0; mid = slice(m + px, w - m - px); midv = slice(m + py, h - m - py)
    def edge(rows):
        e = np.zeros((m, tile, 4), np.uint8)
        for k, (a, b) in enumerate(rows):
            e[k, :] = a
            if b is not None:
                if not stitch: continue
                bright, dark = (a, b) if a[:3].sum() > b[:3].sum() else (b, a); e[k, :] = dark
                for x in range(tile):
                    if x % 4 < 2: e[k, x] = bright
        return e
    o[:m, m:m + tile] = edge(mode_rows(d[:m, mid])); o[-m:, m:m + tile] = edge(mode_rows(d[-m:, mid]))
    o[m:m + tile, :m] = edge(mode_rows(d[midv, :m].transpose(1, 0, 2))).transpose(1, 0, 2)
    o[m:m + tile, -m:] = edge(mode_rows(d[midv, -m:].transpose(1, 0, 2))).transpose(1, 0, 2)
    c = d[midv, mid].reshape(-1, 4); cols, cnt = np.unique(c, axis=0, return_counts=True); o[m:m + tile, m:m + tile] = cols[cnt.argmax()]
    return o

def ring(d):
    """a complete slate outline: the outermost solid pixel of every row and column"""
    o = d.copy(); op = d[..., 3] > 0
    for x in range(d.shape[1]):
        ys = np.nonzero(op[:, x])[0]
        if len(ys): o[ys[0], x, :3] = INK; o[ys[-1], x, :3] = INK
    for y in range(d.shape[0]):
        xs = np.nonzero(op[y])[0]
        if len(xs): o[y, xs[0], :3] = INK; o[y, xs[-1], :3] = INK
    return o
def recolour(d, f):
    o = d.copy(); op = d[..., 3] > 0; px = d[op][:, :3].astype(float); o[op, :3] = np.clip(np.array([f(p) for p in px]), 0, 255).astype(np.uint8); return o
def swap_ink(d, col):   # the dark outline becomes another colour (the "selected" state for slots)
    o = d.copy(); m = (d[..., :3] == INK).all(-1) & (d[..., 3] > 0); o[m, :3] = col; return o
def hue(d, src, dst):   # move one colour family to another, keeping light and dark
    import colorsys
    def f(p):
        h, l, s = colorsys.rgb_to_hls(*(p / 255))
        if abs(h - src) < .09 and s > .2: h = dst
        return np.array(colorsys.hls_to_rgb(h, l, s)) * 255
    return recolour(d, f)
def grey(d):
    return recolour(d, lambda p: np.full(3, p.mean() * .55 + 80) if tuple(p.astype(int)) != INK else np.array([86, 89, 114]))

S = {'journal': 4, 'controls': 4, 'nav_icons': 7.3, 'badges': 7.5, 'stat_icons': 11.5, 'action_icons': 8}
GAP = {'journal': 3, 'controls': 3, 'nav_icons': 4, 'badges': 1, 'stat_icons': 14, 'action_icons': 14}

def load(name):
    a = np.asarray(Image.open(os.path.join(SRC, name + '.png')).convert('RGBA'))
    boxes = comps(a[..., 3] > 100, GAP[name], 150)
    def get(i, colours=40, box=None, pad=2):
        b = box or boxes[i]; reg = a[max(0, b[1] - pad):b[3] + pad, max(0, b[0] - pad):b[2] + pad]
        ox, oy = phase(reg, S[name]) if S[name] > 5 else (0, 0)
        return trim(clean(down(reg, S[name], ox, oy), colours))
    return a, boxes, get

def build():
    P, META = {}, {}
    def put(name, d, **meta): P[name] = d; META[name] = dict(w=int(d.shape[1]), h=int(d.shape[0]), **meta)
    # ---------- journal sheet ----------
    a, B, get = load('journal')
    put('book_closed', get(0)); put('book_back', get(1)); put('book_spine', get(2)); put('page_single', get(3)); put('book_open', get(4))
    for i, n in enumerate(['page_plain', 'page_inset', 'page_ruled']): put(n, get(5 + i))
    for i in range(6): put(f'pageflip_{i}', get(8 + i))
    RIB = ['indigo', 'green', 'red', 'blue', 'gold', 'teal', 'cream', 'purple']
    for i, c in enumerate(RIB): put('rib_' + c, fit(get(14 + i, 12), 32, 13)); put('rib_' + c + '_on', fit(get(22 + i, 12), 33, 14))
    for i, n in zip([30, 31, 47, 48, 32, 33, 49, 50, 34, 43, 51], ['sprig_tl', 'sprig_tr', 'sprig_bl', 'sprig_br', 'flower_sprig', 'leaf_a', 'leaf_b', 'leaf_c', 'flower', 'flower_s', 'leaf_d']): put(n, get(i, 10))
    for i, n in zip([35, 36, 37, 38], ['brass_tl', 'brass_tr', 'brass_s_tl', 'brass_s_tr']): put(n, get(i, 10))
    put('buckle', get(52, 14)); put('stud', get(53, 10)); put('rule_dia', get(39, 6)); put('rule_dia_b', get(44, 6))
    for i, n in zip([40, 41, 42, 45, 46, 54, 55], ['vine_l_s', 'flower_b', 'vine_r_s', 'vine_l', 'vine_r', 'vine_l_b', 'vine_r_b']): put(n, get(i, 10))
    for i, n in zip([58, 59, 60, 61], ['plate_cream', 'plate_green', 'plate_leaf', 'plate_rule']): put(n, get(i, 14))
    spine = get(4); cx = spine.shape[1] // 2; put('spine', fit(spine[spine.shape[0] // 2 - 12:spine.shape[0] // 2 + 12, cx - 4:cx + 4], 8, 24))
    # ---------- controls sheet ----------
    a, B, get = load('controls')
    BT = ['', '_sel', '_dn', '_off']
    for i, s in enumerate(BT):
        put('btn' + s, ring(nine(fit(get(19 + i, 8), 30, 11), 4, 4, False)), slice=4); put('btn_go' + s, ring(nine(fit(get(28 + i, 8), 30, 11), 4, 4, False)), slice=4)
        put('pill' + s, get(62 + i, 8)); put('pill_go' + s, get(71 + i, 8))
    put('panel_parch', nine(get(4), 14), slice=14); put('panel_inset', nine(get(32), 14), slice=14); put('panel_leather', nine(fit(get(56), 48, 48), 16, 8), slice=16)
    put('panel_parch_full', get(4)); put('panel_leather_full', get(56))
    slot = fit(get(80, 16), 20, 20)
    put('slot', slot); put('slot_inset', fit(get(81, 16), 20, 20)); put('slot_plain', fit(get(82, 16), 20, 20)); put('slot_uncommon', fit(get(83, 16), 20, 20))
    put('slot_lock', fit(get(84, 16), 20, 20)); put('slot_legend', fit(get(85, 16), 20, 20)); put('slot_epic', fit(get(86, 16), 20, 20))
    put('slot_rare', hue(P['slot_uncommon'], .27, .56)); put('slot_sel', swap_ink(slot, (242, 178, 43))); put('slot_hot', swap_ink(P['slot_inset'], (91, 201, 210)))
    for i, n in zip([87, 88, 89], ['chip', 'chip_sprout', 'chip_flower']): put(n, get(i, 12))
    card = get(90, 12); put('card', nine(card, 3, 4, False), slice=3)
    sub = lambda box, c=10: get(0, c, box=box, pad=0)
    put('ic_sun', sub((926, 624, 962, 660))); put('ic_coin', sub((926, 672, 956, 702)))
    put('panel_dark', nine(fit(get(91, 12), 24, 24), 8, 4), slice=8); put('tooltip', get(92, 8)); put('scrollbar', get(93, 12))
    put('toggle_off', get(100, 8)); put('toggle_on', get(101, 8))
    icons = get(96, 16); hh = icons.shape[0]   # heart, bolt, flower and drop are stacked in one block
    b96, b113 = B[96], B[113]; step = (b113[1] - b96[1]) / 4
    for k, n in enumerate(['ic_heart', 'ic_bolt', 'ic_bloom', 'ic_drop']): put(n, sub((b96[0] - 2, int(b96[1] + k * step) - 2, b96[2] + 2, int(b96[1] + (k + 1) * step) - 4), 8))
    put('ic_spirit', get(113, 8))
    track = fit(get(97, 10), 34, 6); fillc = {}
    for i, n in zip([95, 103, 106, 111, 112], ['red', 'green', 'gold', 'blue', 'purple']):
        f = get(i, 8); core = f[1:-1, f.shape[1] // 2]; core = core[(core[:, :3] != INK).any(1)]; fillc[n] = [core[0], core[len(core) // 2], core[-1]]
    tr = track.copy(); tr[1:-1, 2:-2] = track[1:-1, -4][:, None, :]   # an empty track: the unfilled colour all the way along
    put('bar_track', nine(fit(tr, 12, 7), 3, 2), slice=3)
    dark = get(94, 6); put('bar_track_dark', nine(fit(dark, 12, 7), 3, 2), slice=3)
    for n, (hi, mid, lo) in fillc.items(): f = np.zeros((3, 2, 4), np.uint8); f[0] = hi; f[1] = mid; f[2] = lo; f[..., 3] = 255; put('fill_' + n, f)
    put('vbar_track', get(98, 8)); put('vbar_full', get(99, 10))
    put('banner', get(108, 24)); put('banner_bar', get(120, 8))
    hb = get(119, 14); put('hotbar_full', hb)
    left = hb[:, :4]; put('hotbar', nine(fit(np.concatenate([left, np.repeat(hb[:, 3:4], 6, 1), left[:, ::-1]], 1), 14, 14), 4, 2), slice=4)
    b = B[119]; hsl = fit(sub((b[0] + 16, b[1] + 12, b[0] + 66, b[3] - 12), 6), 20, 20); hsl[..., 3] = 255; hsl[1:-1, 1:-1, :3] = hsl[10, 10, :3]; hsl[0, 0, 3] = hsl[0, -1, 3] = hsl[-1, 0, 3] = hsl[-1, -1, 3] = 0; put('hotbar_slot', ring(hsl)); put('hotbar_tab', sub((b[2] - 54, b[1] + 12, b[2] - 12, b[3] - 12), 8))
    put('stick_ring', get(116, 10)); put('stick_knob', get(117, 6)); put('round', get(118, 6))
    for i, n in zip([121, 122, 123], ['divider_flower', 'divider_l', 'divider_r']): put(n, get(i, 12))
    for i, n in zip([126, 127, 128, 129], ['dia_on', 'dia_b', 'dia', 'dia_c']): put(n, get(i, 6))
    put('plate_title', get(133, 12)); put('check_off', get(134, 6)); put('check_on', get(135, 10)); put('seal', get(136, 10))
    # ---------- navigation icons: 8 rows x normal, selected, pressed, disabled ----------
    a, B, get = load('nav_icons')
    rows = ['character', 'monsters', 'journal', 'settlement', 'crafting', 'bag', 'map', 'settings']; cols = ['', '_sel', '_dn', '_off']
    first = sorted(B, key=lambda b: b[0])[:8]; ys = sorted((b[1] + b[3]) / 2 for b in first)          # the normal column is never merged
    top = sorted(B, key=lambda b: b[1])[:4]; xs = sorted((b[0] + b[2]) / 2 for b in top)
    al = a[..., 3] > 100
    for r, n in enumerate(rows):
        y0 = int((ys[r - 1] + ys[r]) / 2) if r else 0; y1 = int((ys[r] + ys[r + 1]) / 2) if r < 7 else a.shape[0]
        for c, st in enumerate(cols):
            x0 = int(xs[c] - 82); x1 = int(xs[c] + 82); cell = al[y0:y1, x0:x1]; yy, xx = np.nonzero(cell)
            put('nav_' + n + st, get(0, 16, box=(x0 + xx.min(), y0 + yy.min(), x0 + xx.max() + 1, y0 + yy.max() + 1)))
    for r in rows:   # any state the sheet's cut missed is made from the normal one
        if 'nav_' + r + '_off' not in P: put('nav_' + r + '_off', grey(P['nav_' + r]))
        if 'nav_' + r + '_dn' not in P: put('nav_' + r + '_dn', recolour(P['nav_' + r], lambda p: p * .82))
        if 'nav_' + r + '_sel' not in P: put('nav_' + r + '_sel', P['nav_' + r])
    # ---------- element and role badges ----------
    a, B, get = load('badges')
    al = a[..., 3] > 100
    def split(y0, y1, names, pre):
        colsum = al[y0:y1].sum(0); xs0 = np.nonzero(colsum)[0]; x0, x1 = xs0.min(), xs0.max() + 1; w = (x1 - x0) / len(names)
        for k, n in enumerate(names):
            cut = lambda t: int(x0 + t * w) if t in (0, len(names)) else int(x0 + t * w - 8 + colsum[int(x0 + t * w) - 8:int(x0 + t * w) + 8].argmin())
            put(pre + n, get(0, 20, box=(cut(k), y0, cut(k + 1), y1), pad=0))
    rs = np.nonzero(al.sum(1))[0]; gapy = rs[np.argmax(np.diff(rs))]
    split(rs.min(), gapy + 1, ['ember', 'tide', 'leaf', 'stone', 'gale', 'spark', 'shade', 'light', 'frost', 'wild'], 'el_')
    split(rs[np.argmax(np.diff(rs)) + 1], rs.max() + 1, ['melee', 'ranged', 'magic', 'tank', 'healer', 'stealth', 'support'], 'role_')
    # ---------- stat and action icons ----------
    a, B, get = load('stat_icons')
    two_rows = lambda B, a: sorted([b for b in B if (b[2] - b[0]) * (b[3] - b[1]) > 9000], key=lambda b: ((b[1] + b[3]) / 2 > a.shape[0] / 2, b[0]))
    for n, b in zip(['strength', 'vitality', 'defence', 'agility', 'magic', 'bond', 'energy', 'potion', 'level', 'power', 'speed'], two_rows(B, a)): put('st_' + n, get(0, 14, box=b))
    a, B, get = load('action_icons')
    names = ['attack', 'dodge', 'block', 'parry', 'special', 'swap', 'potion', 'interact', 'extract', 'auto', 'target']
    for n, b in zip(names, two_rows(B, a)): put('act_' + n, get(0, 16, box=b))
    return P, META

if __name__ == '__main__':
    P, META = build()
    for f in os.listdir(OUT):
        if f.endswith('.png') and os.path.isfile(os.path.join(OUT, f)): os.remove(os.path.join(OUT, f))
    for n, d in P.items(): Image.fromarray(d, 'RGBA').save(os.path.join(OUT, n + '.png'))
    json.dump(META, open(os.path.join(OUT, 'pieces.json'), 'w'), indent=0)
    # preview at 3x on game grass
    from PIL import ImageDraw
    W = 1500; x = y = rh = 4; cv = Image.new('RGBA', (W, 2600), (71, 151, 87, 255)); dr = ImageDraw.Draw(cv)
    for n, d in P.items():
        im = Image.fromarray(d, 'RGBA'); im = im.resize((im.width * 3, im.height * 3), Image.NEAREST); w = max(im.width, len(n) * 6) + 8
        if x + w > W: x = 4; y += rh + 16; rh = 0
        cv.alpha_composite(im, (x, y + 11)); dr.text((x, y), n, fill='white'); x += w; rh = max(rh, im.height)
    cv.crop((0, 0, W, y + rh + 20)).save(os.path.join(OUT, '_preview.png')); print(len(P), 'pieces')
