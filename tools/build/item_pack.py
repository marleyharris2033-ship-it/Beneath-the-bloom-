"""Tool and gear icons from the free 16x16 item pack (items.zip), the developer's choice on 4 Dec 2026.
The pack's files are kept in art_private/item_pack (git-ignored, like the other packs): only the cut, recoloured icons
are built into the game. Each is moved onto the Art Bible palette with the slate outline #3A3A50 (CLAUDE.md: new packs
are recoloured to the palette). Without the private folder this returns nothing and the game keeps the icons it has
(the recoloured stand-ins from tools/art/treat_icons.py).

tools/   the starting hoe, axe, pickaxe and scythe: the pack's steel set (items 96, 43, 24, 108).
gear/    (8 Dec 2026, the developer: "Don't we have armour and weapons from one of the packs I uploaded") every copper, iron
         and gold piece added on 7 Dec that has a match in the pack, named after its icon (copper_axe.png is i_copper_axe).
         Copper is the pack's copper set, iron its dark iron set for tools (so iron tools read apart from the steel starting
         ones) and its steel set for weapons and armour, gold its gold set. Pack item numbers are in GEAR_FROM below.
         Three have no gold version in the pack and are the steel one laid onto the gold ramp (GOLD_TINT).
         The watering cans have no match in the pack and stay stand-ins."""
import os, re, sys, numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); PK = os.path.join(ROOT, 'art_private', 'item_pack')
USE = {'i_hoe': 'tools/hoe_steel', 'i_axe': 'tools/axe_steel', 'i_pickaxe': 'tools/pickaxe_steel', 'i_scythe': 'tools/sickle_steel'}
GEAR_FROM = {'brambleheart': 16, 'bramble_crown': 205,   # the Bramble Chief's guardian gear (8 Dec 2026 plan)
             'hollis_coat': 233, 'bram_axe': 51, 'iris_staff': 142, 'rowan_crossbow': 152, 'abel_mallet': 68,   # keepsakes (8 Dec 2026 plan)
             'bronze_medal': 166, 'silver_medal': 168, 'gold_medal': 169, 'diamond_medal': 170, 'champion_horns': 211, 'laurel_wreath': 310,
             'swiftstep_boots': 262, 'rootwood_crest': 200,   # achievement prizes and the Chief's shield (8 Dec 2026 plan)
             'copper_axe': 40, 'iron_axe': 41, 'gold_axe': 44, 'copper_pickaxe': 21, 'iron_pickaxe': 22, 'gold_pickaxe': 25,
             'copper_hoe': 93, 'iron_hoe': 94, 'gold_hoe': 97, 'copper_scythe': 106, 'iron_scythe': 111, 'gold_scythe': 109,
             'copper_mace': 59, 'copper_bow': 186, 'copper_staff': 131, 'iron_dagger': 196, 'iron_spear': 118, 'gold_dagger': (196, 'gold'),
             'gold_spear': 119, 'gold_hammer': 63, 'gold_bow': 189, 'sun_staff': 144, 'copper_helm': 296, 'copper_chestplate': 229,
             'copper_boots': 269, 'copper_greaves': 249, 'copper_shield': 149, 'iron_shield': 199, 'gold_helm': (297, 'gold'),
             'gold_chestplate': 225, 'gold_boots': 265, 'gold_greaves': 245, 'gold_shield': (199, 'gold'),
             # 8 Dec 2026 (the developer: "I want more weapons though and armour a lot more"): the new weapon types, the light and robe
             # armour lines, and the elemental sets (the pack's fire, ice, nature and shadow pieces)
             'copper_battleaxe': 67, 'copper_crossbow': (151, 'copper'), 'copper_wand': 132, 'iron_bow': 188, 'iron_battleaxe': 71,
             'iron_crossbow': 151, 'iron_wand': 141, 'gold_battleaxe': 70, 'gold_crossbow': (151, 'gold'), 'gold_wand': 140,
             'hunter_hood': 201, 'hunter_jerkin': 221, 'hunter_trousers': 241, 'hunter_boots': 261,
             'ranger_hood': 213, 'ranger_jerkin': 228, 'ranger_trousers': 248, 'ranger_boots': 268,
             'pathfinder_hood': 212, 'pathfinder_jerkin': 232, 'pathfinder_trousers': 256, 'pathfinder_boots': 271,
             'apprentice_hat': 308, 'apprentice_robe': 235, 'apprentice_breeches': 243, 'apprentice_slippers': 273,
             'scholar_hat': 316, 'scholar_robe': 320, 'scholar_breeches': 253, 'scholar_slippers': 272,
             'magus_hat': 215, 'magus_robe': 319, 'magus_breeches': 260, 'magus_slippers': 275,
             **{f'elm_{e}_{k}': n for e, ns in {'ember': (3, 117, 187, 133, 73, 203, 223, 257, 263), 'frost': (6, 129, 190, 136, 74, 206, 226, 246, 266),
                                                  'leaf': (10, 85, 191, 143, 49, 210, 230, 250, 270), 'shade': (11, 124, (188, 'shade'), 139, 69, 219, 227, 259, 277)}.items()
                for k, n in zip(('sword', 'spear', 'bow', 'staff', 'battleaxe', 'helm', 'chestplate', 'greaves', 'boots'), ns)}}
GOLD_TINT = {'i_' + k: v[1] for k, v in GEAR_FROM.items() if isinstance(v, tuple)}   # no such piece in the pack: its steel one on this ramp
# The hidden tiers (steel, mithril, adamantite, rootsteel: off Bram's anvil until his smithy reaches them) have no art yet: each is its
# gold-tier piece recoloured whole onto the tier's ramp (HIDDEN_RAMP), as a stand-in to replace when those regions' art comes.
HIDDEN_RAMP = {'steel': [(54, 66, 92), (78, 92, 124), (104, 122, 156), (136, 156, 190), (172, 190, 220), (210, 222, 242), (244, 248, 255)],
               'mithril': [(56, 74, 104), (74, 110, 140), (92, 150, 170), (124, 190, 200), (166, 222, 226), (210, 242, 240), (246, 255, 252)],
               'adamantite': [(70, 30, 56), (104, 36, 70), (140, 46, 86), (176, 64, 100), (208, 98, 124), (232, 146, 160), (250, 206, 210)],
               'rootsteel': [(36, 64, 44), (48, 92, 52), (70, 124, 60), (104, 156, 68), (150, 186, 82), (214, 204, 104), (250, 236, 160)]}
_W = {'sword': 'golden_sword', 'staff': 'sun_staff'}
def hidden_icons():
    out = {}
    for t in HIDDEN_RAMP:
        for k in ('sword', 'dagger', 'spear', 'hammer', 'battleaxe', 'bow', 'crossbow', 'staff', 'wand'): out[f'i_{t}_{k}'] = ('i_' + _W.get(k, 'gold_' + k), t)
        for k in ('helm', 'chestplate', 'greaves', 'boots', 'shield', 'axe', 'pickaxe', 'hoe', 'can', 'scythe'): out[f'i_{t}_{k}'] = (f'i_gold_{k}', t)
        out[f'i_{t}_bar'] = ('i_iron_bar', t)
    for i, (l, r) in enumerate(zip(('stalker', 'windrunner', 'nightstalker', 'rootwarden'), ('sage', 'starweaver', 'archmage', 'rootmage'))):
        t = list(HIDDEN_RAMP)[i]
        for k in ('hood', 'jerkin', 'trousers', 'boots'): out[f'i_{l}_{k}'] = (f'i_pathfinder_{k}', t)
        for k in ('hat', 'robe', 'breeches', 'slippers'): out[f'i_{r}_{k}'] = (f'i_magus_{k}', t)
    return out
def _whole(im, ramp):
    import colorsys
    im = im.copy(); px = im.load(); R = HIDDEN_RAMP[ramp]
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a or (r, g, b) == (58, 58, 80) or r + g + b < 150: continue
            l = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)[1]; px[x, y] = (*R[max(0, min(6, round((l - .25) / .7 * 6)))], a)
    return im
USE.update({'i_' + k: 'gear/' + k for k in GEAR_FROM})

def recolour(path):
    P = np.array([tuple(map(int, l.split()[:3])) for l in open(os.path.join(ROOT, 'art', 'fablemon_sampled_palette.gpl')) if re.match(r'\s*\d+\s+\d+\s+\d+', l)])
    a = np.asarray(Image.open(path).convert('RGBA')).copy()
    for y in range(a.shape[0]):
        for x in range(a.shape[1]):
            if a[y, x, 3] < 128: a[y, x] = 0; continue
            c = a[y, x, :3].astype(int); a[y, x, :3] = (0x3A, 0x3A, 0x50) if c.sum() < 150 else P[((P - c) ** 2).sum(1).argmin()]; a[y, x, 3] = 255
    return Image.fromarray(a, 'RGBA')

def item_pack_assets(uri):
    sys.path.insert(0, os.path.join(ROOT, 'tools', 'art')); from treat_icons import _tint
    out = {}
    for k, f in USE.items():
        p = os.path.join(PK, f + '.png')
        if not os.path.exists(p): continue
        im = recolour(p)
        out[k] = uri(_tint(im, GOLD_TINT[k]) if k in GOLD_TINT else im)
    return out

def hidden_tier_icons(A, uri):
    """The hidden tiers' stand-ins, from the icons already built (A, after the pack's)."""
    import base64, io
    get = lambda k: Image.open(io.BytesIO(base64.b64decode(A[k].split(',')[1]))).convert('RGBA')
    return {k: uri(_whole(get(src), t)) for k, (src, t) in hidden_icons().items() if src in A}
