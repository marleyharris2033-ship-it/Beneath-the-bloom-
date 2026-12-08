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
GEAR_FROM = {'copper_axe': 40, 'iron_axe': 41, 'gold_axe': 44, 'copper_pickaxe': 21, 'iron_pickaxe': 22, 'gold_pickaxe': 25,
             'copper_hoe': 93, 'iron_hoe': 94, 'gold_hoe': 97, 'copper_scythe': 106, 'iron_scythe': 111, 'gold_scythe': 109,
             'copper_mace': 59, 'copper_bow': 186, 'copper_staff': 131, 'iron_dagger': 196, 'iron_spear': 118, 'gold_dagger': 196,
             'gold_spear': 119, 'gold_hammer': 63, 'gold_bow': 189, 'sun_staff': 144, 'copper_helm': 296, 'copper_chestplate': 229,
             'copper_boots': 269, 'copper_greaves': 249, 'copper_shield': 149, 'iron_shield': 199, 'gold_helm': 297,
             'gold_chestplate': 225, 'gold_boots': 265, 'gold_greaves': 245, 'gold_shield': 199}
USE.update({'i_' + k: 'gear/' + k for k in GEAR_FROM})
GOLD_TINT = {'i_gold_dagger', 'i_gold_helm', 'i_gold_shield'}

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
        out[k] = uri(_tint(im, 'gold') if k in GOLD_TINT else im)
    return out
