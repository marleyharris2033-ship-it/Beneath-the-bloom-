"""The Beneath the Bloom UI kit in the game (art/ui_bloom, cut by tools/art/cut_bloom_ui.py).

bloom_ui_assets(uri) returns ASSETS entries: every piece as bl_<name>, the pieces that replace the old journal,
journal art under its old keys (the bag keeps its own original satchel-coloured kit), a few tinted variants
made here (round action buttons, the selected hotbar slot), and ui_bl: each piece's size and slice as JSON.
"""
import json, os
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KIT = os.path.join(ROOT, 'art', 'ui_bloom')
SKIP = ('book_', 'page_', 'pageflip_', 'panel_parch_full', 'panel_leather_full', 'hotbar_full', 'scrollbar', 'vbar_')
RIB = {'close': 'indigo', 'you': 'red', 'mon': 'green', 'craft': 'gold', 'bag': 'blue', 'map': 'teal', 'set': 'purple'}
NAV = {'you': 'character', 'mon': 'monsters', 'craft': 'crafting', 'bag': 'bag', 'map': 'map', 'gear': 'settings'}
INK = (58, 58, 80)

def tint(im, base, lo=.62, hi=1.12):
    """recolour a cream piece to another colour, keeping its outline and its light-to-dark steps"""
    a = np.asarray(im.convert('RGBA')).astype(float); o = a.copy(); rgb = a[..., :3]; ink = (rgb == INK).all(-1)
    lum = rgb.mean(-1); mx = lum[~ink & (a[..., 3] > 0)].max(); mn = lum[~ink & (a[..., 3] > 0)].min(); t = np.clip((lum - mn) / max(1, mx - mn), 0, 1)
    for c in range(3): o[..., c] = np.where(ink, rgb[..., c], np.clip(base[c] * (lo + (hi - lo) * t), 0, 255))
    return Image.fromarray(o.astype(np.uint8), 'RGBA')

def bloom_ui_assets(uri, have=None):
    M = json.load(open(os.path.join(KIT, 'pieces.json'))); L = lambda n: Image.open(os.path.join(KIT, n + '.png')).convert('RGBA')
    A, meta = {}, {}
    for n, m in M.items():
        if n.startswith(SKIP): continue
        A['bl_' + n] = uri(L(n)); meta[n] = [m['w'], m['h']] + ([m['slice']] if 'slice' in m else [])
    def extra(n, im): A['bl_' + n] = uri(im); meta[n] = [im.width, im.height]
    rnd = L('round')
    for n, col in (('use', (99, 131, 106)), ('atk', (163, 78, 70)), ('dodge', (101, 157, 167)), ('off', (125, 127, 153))):
        extra('round_' + n, tint(rnd, col)); extra('round_' + n + '_dn', tint(rnd, col, .5, .92))
    hs = np.asarray(L('hotbar_slot')).copy(); edge = np.zeros(hs.shape[:2], bool); edge[:2] = edge[-2:] = True; edge[:, :2] = edge[:, -2:] = True
    on = hs.copy(); on[edge & (hs[..., 3] > 0), :3] = (242, 178, 43); extra('hotbar_slot_on', Image.fromarray(on, 'RGBA'))
    # the old keys the journal, bag and pop-ups already use
    old = {'jk_cover': 'panel_leather', 'jk_spine': 'spine', 'jk_fern': 'sprig_bl', 'jk_fern_r': 'sprig_br', 'jk_dia': 'dia', 'jk_dia_on': 'dia_on',
           'ui_top_journal': 'nav_journal'}
    for t, c in RIB.items(): old['jk_rib_' + t] = 'rib_' + c; old['jk_rib_' + t + '_on'] = 'rib_' + c + '_on'
    for t, n in NAV.items(): old['jk_ic_' + t] = 'nav_' + n
    for k, n in old.items(): A[k] = uri(L(n))
    # journal slots: plain parchment squares with a thin outline (no frame); rarity and selection change the outline colour
    def clean_slot(edge, fill=(242, 230, 202), inner=(220, 201, 164)):
        d = np.zeros((20, 20, 4), np.uint8); d[1:-1, 1:-1] = fill + (255,); d[1:-1, 1] = d[1:-1, -2] = d[1, 1:-1] = d[-2, 1:-1] = inner + (255,)
        d[0, 2:-2] = d[-1, 2:-2] = d[2:-2, 0] = d[2:-2, -1] = edge + (255,)
        for y, x in ((1, 1), (1, -2), (-2, 1), (-2, -2)): d[y, x] = edge + (255,)
        return Image.fromarray(d, 'RGBA')
    SL = {'': (138, 116, 88), '_sel': (242, 178, 43), '_hot': (58, 147, 176), '_uncommon': (73, 169, 47), '_rare': (58, 147, 176), '_epic': (134, 115, 156), '_legend': (230, 174, 85)}
    for sfx, col in SL.items():
        im = clean_slot(col, (255, 248, 230) if sfx == '_sel' else (242, 230, 202)); A['jk_slot' + sfx] = uri(im)
    A['jk_slot_lock'] = uri(clean_slot((108, 110, 133), (198, 189, 170), (178, 170, 152)))
    # gold-trimmed pieces for the journal pages (4 Dec 2026): drawn on the pixel grid from the palette, each a nine-slice
    INK, GOLD, GLIT, GDK = (58, 58, 80), (230, 174, 85), (248, 210, 57), (181, 117, 77)
    def plate(w, h, layers, cham=2):
        d = np.zeros((h, w, 4), np.uint8)
        for i, col in enumerate(layers):
            c = max(0, cham - i)
            for y in range(i, h - i):
                for x in range(i, w - i):
                    if (x - i) + (y - i) < c or (w - 1 - i - x) + (y - i) < c or (x - i) + (h - 1 - i - y) < c or (w - 1 - i - x) + (h - 1 - i - y) < c: continue
                    d[y, x] = col + (255,)
        return d
    f = plate(24, 24, [INK, GOLD, (246, 236, 210)]); f[2, 3:-3, :3] = GLIT; f[3:-3, 2, :3] = GLIT      # card: indigo, gold line, parchment
    for cy, cx, sy, sx in ((2, 2, 1, 1), (2, 21, 1, -1), (21, 2, -1, 1), (21, 21, -1, -1)):          # a small gold corner piece in each corner
        for a_ in range(4):
            for b_ in range(4 - a_): f[cy + sy * a_, cx + sx * b_] = (GOLD if a_ + b_ < 3 else GDK) + (255,)
        f[cy + sy, cx + sx] = GLIT + (255,)
    extra('g_frame', Image.fromarray(f, 'RGBA'))
    b = plate(22, 14, [INK, GOLD, (46, 75, 56), (53, 79, 61)]); b[2, 3:-3, :3] = GLIT; b[3, 3:-3, :3] = (79, 122, 92); extra('g_banner', Image.fromarray(b, 'RGBA'))
    b2 = plate(22, 14, [INK, GDK, (40, 62, 48), (46, 68, 52)]); extra('g_banner_dn', Image.fromarray(b2, 'RGBA'))
    t = plate(18, 18, [(138, 116, 88), (255, 248, 230), (242, 230, 202)]); t[-2, 2:-2, :3] = (220, 201, 164); extra('g_tile', Image.fromarray(t, 'RGBA'))
    t = plate(18, 18, [INK, GLIT, (240, 190, 90)]); t[-2, 2:-2, :3] = GOLD; t[2, 2:-2, :3] = (252, 226, 150); extra('g_tile_on', Image.fromarray(t, 'RGBA'))
    A['ui_bl'] = json.dumps(meta)
    return A
