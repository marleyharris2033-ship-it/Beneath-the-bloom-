"""Gear on the farmer (1 Dec 2026).

The farmer's frames come from the pack's Farmer_1 (straw hat drawn in) plus the user's ChatGPT weapon swings drawn over
those frames. To show any headgear, armour, boots and shield:
  * the straw hat and hair are taken off every frame (the pack's bare Body_2 shows where the head is), giving a hatless base;
  * each frame gets a head anchor (where the hat sat) and its facing, so hair or a helmet from art/farmer_gear/headgear.png
    can be placed on the head at run time;
  * body armour and boots become layer sheets laid over the base, frame for frame: the clothes on the torso (or legs) are
    repainted with that piece's colours, and where the user's worn-armour sheet (art/farmer_gear/worn_armour.png) has
    detail at that spot on the body, the detail is copied in.
Frames the ChatGPT sheets drew over are found once (same direction, small shift) and cached in tools/art/gear_matches.json.
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CH = os.path.join(ROOT, 'art_private', 'modern_farm', '16x16', 'Characters_16x16')
OUTL = {(58, 58, 80), (70, 70, 94)}
DIRS4 = ['right', 'up', 'left', 'down']
L = lambda p: np.asarray(Image.open(p).convert('RGBA')).astype(np.int16)
F = L(os.path.join(CH, 'Farmer_1_16x16.png'))[:640, :56 * 48]
B = L(os.path.join(CH, 'Body_2_16x16.png'))[:640, :56 * 48]
# pack rows the game uses: (row, frames per direction)
PACK_ROWS = {1: 6, 2: 6, 3: 9, 5: 9, 7: 14, 9: 10}

def cell(a, r, i): return a[r * 64:r * 64 + 64, i * 48:i * 48 + 48]
def shift(a, dx, dy):
    out = np.zeros_like(a); H, W = a.shape[:2]
    ys, yd = (slice(0, H - dy), slice(dy, H)) if dy >= 0 else (slice(-dy, H), slice(0, H + dy))
    xs, xd = (slice(0, W - dx), slice(dx, W)) if dx >= 0 else (slice(-dx, W), slice(0, W + dx))
    out[yd, xd] = a[ys, xs]; return out

def pack_parts(r, i):
    """For one pack frame: hat/hair mask, clothes mask, top of the clothes (hat top)."""
    f, b = cell(F, r, i), cell(B, r, i)
    fo = f[..., 3] > 0; same = (b[..., 3] > 0) & (np.abs(f[..., :3] - b[..., :3]).sum(-1) == 0)
    clothes = fo & ~same
    if not clothes.any(): return None
    top = int(np.where(clothes.any(1))[0].min())
    yy = np.arange(64)[:, None]
    hat = clothes & (yy <= top + 12)
    # keep only pieces that touch the hat's top band (raised sleeves next to the head stay)
    lab, n = ndimage.label(hat)
    keep = set(np.unique(lab[top:top + 4][hat[top:top + 4]]).tolist()) - {0}
    for k in range(1, n + 1):
        if k not in keep:
            ys = np.where(lab == k)[0]
            if ys.min() > top + 6: hat[lab == k] = False
    return dict(hat=hat, clothes=clothes & ~hat, top=top)

def anchor(hat, top):
    xs = np.where(hat.any(0))[0]; return [int(round((xs.min() + xs.max() + 1) / 2)), top]

# ---------- ChatGPT sheets: which pack frame each frame was drawn over ----------
def cands(d):
    return [(9, d * 10 + i) for i in range(10)] + [(1, d * 6 + i) for i in range(6)] + [(2, d * 6 + i) for i in range(6)]
def match(fr, d):
    o = fr[..., 3] > 0; best = (0,)
    for row, i in cands(d):
        c = cell(F, row, i)
        for dy in range(-3, 4):
            for dx in range(-5, 6):
                s = shift(c, dx, dy); so = s[..., 3] > 0
                sc = (o & so & (np.abs(fr[..., :3] - s[..., :3]).sum(-1) < 10)).sum() / max(1, so.sum())
                if sc > best[0]: best = (float(sc), row, i, dx, dy)
    return best

def strip_frame(fr, parts, dx=0, dy=0, b=None):
    """Remove the hat and hair from a frame, putting the bare head back from Body_2."""
    hat = shift(parts['hat'].astype(np.uint8), dx, dy) > 0
    if b is not None: b = shift(b, dx, dy)
    out = fr.copy()
    m = hat & (out[..., 3] > 0)
    if b is not None:
        bo = b[..., 3] > 0
        out[m & bo] = b[m & bo]; out[m & ~bo] = 0
    return out

def build(sheets, cache_path):
    """sheets: {key: (array, kind)} kind 'pack' or 'gpt'. Returns hatless sheets, per-frame data, clothes masks."""
    cache = json.load(open(cache_path)) if os.path.exists(cache_path) else {}
    hatless, info, cmask = {}, {}, {}
    for key, (a, kind) in sheets.items():
        H, W = a.shape[:2]; out = a.copy(); fi = []; cm = np.zeros((H, W), np.uint8)   # 1 torso, 2 legs
        rows, cols = H // 64, W // 48
        for r in range(rows):
            for c in range(cols):
                n = r * cols + c; fr = a[r * 64:r * 64 + 64, c * 48:c * 48 + 48]
                if kind == 'pack':
                    if r not in PACK_ROWS or c >= 4 * PACK_ROWS[r]: fi.append(None); continue
                    d = c // PACK_ROWS[r]; p = pack_parts(r, c)
                    if p is None: fi.append(None); continue
                    mr, mi, dx, dy = r, c, 0, 0
                else:
                    d = r % 4; ck = f'{key}:{r}:{c}'
                    if ck not in cache: cache[ck] = match(fr, d)
                    sc, mr, mi, dx, dy = cache[ck]
                    p = pack_parts(mr, mi)
                    if p is None or sc < .4: fi.append(None); continue
                b = cell(B, mr, mi)
                fpack = shift(cell(F, mr, mi), dx, dy)
                newf = strip_frame(fr, p, dx, dy, b) if kind == 'gpt' else strip_frame(fr, p, 0, 0, b)
                if kind == 'gpt':   # only take off pixels that still look like the pack's hat
                    hat = shift(p['hat'].astype(np.uint8), dx, dy) > 0
                    keep = hat & (np.abs(fr[..., :3] - fpack[..., :3]).sum(-1) > 12)
                    newf[keep] = fr[keep]
                out[r * 64:r * 64 + 64, c * 48:c * 48 + 48] = newf
                ax, ay = anchor(p['hat'], p['top']); ax += dx; ay += dy
                # clothes: torso = the 5 rows under the head, legs below that
                cl = shift(p['clothes'].astype(np.uint8), dx, dy) > 0
                if kind == 'gpt': cl &= (np.abs(fr[..., :3] - fpack[..., :3]).sum(-1) <= 12) & (fr[..., 3] > 0)
                yy = np.arange(64)[:, None]
                torso = cl & (yy >= ay + 14) & (yy <= ay + 18); legs = cl & (yy >= ay + 19)
                cm[r * 64:r * 64 + 64, c * 48:c * 48 + 48][torso] = 1; cm[r * 64:r * 64 + 64, c * 48:c * 48 + 48][legs] = 2
                fi.append([ax, ay, DIRS4[d]])
        hatless[key] = out; info[key] = fi; cmask[key] = cm
    json.dump(cache, open(cache_path, 'w'))
    return hatless, info, cmask

# ---------- worn armour sheet: the user's 9 rows × 4 directions (down, left, right, up) ----------
WORN_ROWS = ['fiber_tunic', 'leather_vest', 'bark_armour', 'iron_chestplate', 'wool_cloak', 'fiber_boots', 'leather_boots', 'iron_boots', 'wooden_shield']
WORN_DIRS = ['down', 'left', 'right', 'up']
def worn_layers(path):
    w = L(path); base = {}; layers = {}
    for c, d in enumerate(WORN_DIRS):
        stack = np.stack([w[r * 32:r * 32 + 32, c * 32:c * 32 + 32] for r in range(9)])
        flat = stack.reshape(9, -1, 4); md = np.zeros(flat.shape[1:], np.int16)
        for k in range(flat.shape[1]):
            vals = [tuple(v) for v in flat[:, k].tolist()]; md[k] = max(set(vals), key=vals.count)
        base[d] = md.reshape(32, 32, 4)
        top = int(np.where((base[d][..., 3] > 0).any(1))[0].min())
        xs = np.where((base[d][:top + 4, :, 3] > 0).any(0))[0]; cx = int(round((xs.min() + xs.max() + 1) / 2))
        for r, name in enumerate(WORN_ROWS):
            px = stack[r]; diff = (px[..., 3] > 0) & ((base[d][..., 3] == 0) | (np.abs(px[..., :3] - base[d][..., :3]).sum(-1) > 0))
            layers.setdefault(name, {})[d] = dict(px=px, mask=diff, cx=cx, top=top)
    return layers

def ramp(layer):
    cols = []
    for d in layer.values():
        cols += [tuple(v) for v in d['px'][d['mask']][:, :3].tolist() if tuple(v) not in OUTL]
    if not cols: return None
    u = sorted(set(cols), key=lambda c: -cols.count(c))[:6]
    return np.array(sorted(u, key=lambda c: c[0] * .3 + c[1] * .59 + c[2] * .11))

def paint(a, cm, info, which, layer, rmp):
    """A layer sheet: the torso (which=1) or legs (which=2) clothes of every frame, repainted for this piece."""
    H, W = a.shape[:2]; out = np.zeros_like(a); cols = W // 48
    lum = a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11
    for n, fi in enumerate(info):
        if fi is None: continue
        r, c = divmod(n, cols); ys, xs = slice(r * 64, r * 64 + 64), slice(c * 48, c * 48 + 48)
        m = cm[ys, xs] == which
        if not m.any(): continue
        ax, ay, d = fi; wl = layer.get(d)
        f = a[ys, xs]; o = out[ys, xs]
        lv = lum[ys, xs][m]; lo, hi = lv.min(), lv.max()
        for y, x in zip(*np.where(m)):
            p = f[y, x]
            if tuple(p[:3].tolist()) in OUTL: o[y, x] = p; continue
            done = False
            if wl is not None:
                wy, wx = y - ay + wl['top'], x - ax + wl['cx']
                if 0 <= wy < 32 and 0 <= wx < 32 and wl['mask'][wy, wx]:
                    o[y, x] = wl['px'][wy, wx]; done = True
            if not done:
                t = 0 if hi == lo else (lum[ys, xs][y, x] - lo) / (hi - lo)
                o[y, x, :3] = rmp[min(len(rmp) - 1, int(t * len(rmp)))]; o[y, x, 3] = 255
    return out
