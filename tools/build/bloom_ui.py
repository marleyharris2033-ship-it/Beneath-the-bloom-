"""The Beneath the Bloom UI kit in the game (art/ui_bloom, cut by tools/art/cut_bloom_ui.py).

bloom_ui_assets(uri) returns ASSETS entries: every piece as bl_<name>, the pieces that replace the old journal,
slot and panel art under their old keys (so the bag, journal and pop-ups pick them up), a few tinted variants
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

def to_kit(im):
    """the older bag pieces were maroon and orange: move them onto forest leather and brass, keeping their shapes"""
    import colorsys
    a = np.asarray(im.convert('RGBA')).copy()
    for y in range(a.shape[0]):
        for x in range(a.shape[1]):
            r, g, b, al = a[y, x]
            if not al: continue
            h, l, sat = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            if sat < .22: continue
            if h < .035 or h > .93: h, sat, l = .39, sat * .5, l * .92          # maroon -> leather green
            elif h < .1: h, sat = .105, sat * .62                                # orange -> brass
            else: continue
            a[y, x, :3] = [int(v * 255) for v in colorsys.hls_to_rgb(h, l, sat)]
    return Image.fromarray(a, 'RGBA')
OLD_BAG = ('ui_tab', 'ui_tab_on', 'ui_close', 'ui_close_down', 'ui_plaque', 'ui_goldbar', 'ui_eq_', 'ui_ic_', 'ui_bin')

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
           'ui_panel': 'panel_leather', 'ui_tray': 'panel_dark', 'ui_top_journal': 'nav_journal'}
    for t, c in RIB.items(): old['jk_rib_' + t] = 'rib_' + c; old['jk_rib_' + t + '_on'] = 'rib_' + c + '_on'
    for t, n in NAV.items(): old['jk_ic_' + t] = 'nav_' + n
    for s in ('', '_sel', '_uncommon', '_rare', '_epic', '_legend', '_hot', '_lock'):
        old['jk_slot' + s] = 'slot' + s; old['ui_slot' + s] = 'slot' + s
    for k, n in old.items(): A[k] = uri(L(n))
    if have:   # recolour the bag's older pieces once (a marker stops it being done twice)
        import base64, io
        if not have.get('ui_bagkit'):
            for k, v in have.items():
                if k.startswith(OLD_BAG) and isinstance(v, str) and v.startswith('data:image'): A[k] = uri(to_kit(Image.open(io.BytesIO(base64.b64decode(v.split(',', 1)[1])))))
        A['ui_bagkit'] = '1'
    A['ui_bl'] = json.dumps(meta)
    return A
