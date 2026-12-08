"""Icons for found gear, the six new weapon kinds and guardian armour (8 Dec 2026, the developer's yes to the plan "Beneath the Bloom:
New Gear and Where It Comes From").

Packs (in art_private/weapon_packs/, git-ignored like every pack; without them this returns nothing and the game falls back to the
crafted piece's icon):
- shade/: Shade's 16x16 Weapons RPG Icons (CC0). 48 kinds x 10 designs, drawn in bronze, iron, steel and gold; we use the steel sheet
  and lay each tier's metal over the blade, so every tier reads apart (the pilot the developer approved).
- armor_sheet_32x32.png: IvoryRed's Armor and Accessory pack (CC BY 4.0, credit IvoryRed): 16x16 art doubled, halved back here.
Every icon is moved onto the Art Bible palette with the slate outline first (item_pack.recolour).

Made here:
- i_f<d>_<tier>_<kind>: found designs 2-10 (Shade rows 1-9) for the kinds in SHADE, in all seven metals.
- i_<tier>_<kind> for the six new kinds in every tier, and for the old kinds in the hidden tiers (steel to rootsteel), from Shade's row 0;
  these replace the stand-ins hidden_tier_icons made.
- i_bw_helm, i_bw_chest, i_bw_boots: the Bramble Chief's set (IvoryRed's forest set).
"""
import colorsys, os, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PK = os.path.join(ROOT, 'art_private', 'weapon_packs')
# kind -> (half of the sheet, column) in Shade's sheets; each column holds 10 designs top to bottom
SHADE = {'sword': (0, 4), 'dagger': (1, 6), 'spear': (0, 15), 'hammer': (1, 21), 'battleaxe': (1, 1), 'bow': (1, 18),
         'greatsword': (0, 7), 'katana': (0, 10), 'rapier': (0, 1), 'halberd': (0, 17), 'trident': (0, 22), 'scythe': (1, 13)}
NEW = ('greatsword', 'katana', 'rapier', 'halberd', 'trident', 'scythe')
TIERS = ('copper', 'iron', 'gold', 'steel', 'mithril', 'adamantite', 'rootsteel')
HIDDEN = ('steel', 'mithril', 'adamantite', 'rootsteel')
IVORY = {'bw_helm': (4, 0), 'bw_chest': (4, 1), 'bw_boots': (4, 3)}   # row 4 is the forest set; columns helm, chest, gloves, boots


def gear_pack_assets(uri):
    if not os.path.isdir(PK): return {}
    sys.path.insert(0, os.path.join(ROOT, 'tools', 'art')); sys.path.insert(0, os.path.join(ROOT, 'tools', 'build'))
    from treat_icons import RAMPS, _is_metal
    from item_pack import HIDDEN_RAMP, recolour
    ramps = {**RAMPS, **HIDDEN_RAMP}; tmp = '/tmp/_gear_pack_cell.png'; out = {}

    def rc(im): im.save(tmp); return recolour(tmp)

    def metal(im, t):
        im = im.copy(); px = im.load(); R = ramps[t]
        for y in range(im.height):
            for x in range(im.width):
                r, g, b, a = px[x, y]
                if a and _is_metal(r, g, b):
                    l = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)[1]; px[x, y] = (*R[max(0, min(len(R) - 1, round((l - .3) / .7 * (len(R) - 1))))], a)
        return im
    sp = os.path.join(PK, 'shade', 'steel-weapons.png')
    if os.path.exists(sp):
        sheet = Image.open(sp).convert('RGBA')
        for k, (h, c) in SHADE.items():
            cells = [rc(sheet.crop((c * 16, h * 160 + d * 16, c * 16 + 16, h * 160 + d * 16 + 16))) for d in range(10)]
            for t in TIERS:
                for d in range(2, 11): out[f'i_f{d}_{t}_{k}'] = uri(metal(cells[d - 1], t))
                if k in NEW or t in HIDDEN: out[f'i_{t}_{k}'] = uri(metal(cells[0], t))
    ap = os.path.join(PK, 'armor_sheet_32x32.png')
    if os.path.exists(ap):
        arm = Image.open(ap).convert('RGBA'); arm = arm.resize((arm.width // 2, arm.height // 2), Image.NEAREST)
        for k, (r, c) in IVORY.items(): out['i_' + k] = uri(rc(arm.crop((c * 16, r * 16, c * 16 + 16, r * 16 + 16))))
    return out
