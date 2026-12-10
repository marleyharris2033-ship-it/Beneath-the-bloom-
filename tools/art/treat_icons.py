"""Pictures made at build time from ones already in the build (stand-ins until drawn ones come):
- Bloombeast food icons (5 Dec 2026): the main ingredient's icon with a small paw in the corner (i_kibble, i_veg_biscuit, i_glow_treat).
- Rootwood herbs (6 Dec 2026, the developer's ask): the farm's fibre grass (dc_fern_*) turned lilac (rw_herb_a..d), and the fibre icon
  likewise for the Medicinal Herb (i_herb).
- The Copper Axe (6 Dec 2026): the axe icon with its head turned copper (i_copper_axe).
- Leggings (6 Dec 2026, the developer: "No leg armour"): a drawn pair of leggings in each tier's colours, taken from that tier's boots
  (i_fiber_leggings, i_leather_leggings, i_bark_greaves, i_iron_greaves), until drawn ones come; and the empty Legs slot in the satchel
  (ui_eq_legs: the plain slot with a leggings shape in the same faint colour as the other slots' shapes).
- Farm dishes (7 Dec 2026): Glowroot Stew is the chowder pot with its soup turned glowing amber and two bright glints
  (i_glow_stew); Fish Stew is the soup bowl with its soup turned creamy (i_fish_stew); Grilled Trout is the trout browned with three
  dark grill marks (i_grilled_trout); Fish Bites (Bloombeast food) the minnow with the paw (i_fish_bites). Until drawn ones come.
- Every tier of tool, weapon and armour (7 Dec 2026, the developer: "tools of every tier and armour and weapons as well"): each new
  piece is an existing icon with its blue-grey metal (and, for bows, staffs and shields, its wood) laid onto a copper, steel or gold ramp
  by lightness (METAL_ICONS, RAMPS). The steel ramp is bluer than the starting tools' grey so iron tools read apart from the first ones.
- Abel's building plans (6 Dec 2026): a small drawn sheet with rolled ends lying in a Rootwood ruin (rw_plans), until a drawn one comes."""
import base64, io, colorsys
from PIL import Image
PAW = ['.S.S.S.', 'ScScScS', '.S.S.S.', '.SSSSS.', 'ScccccS', 'ScccccS', '.SSSSS.']
COL = { 'S': (58, 58, 80, 255), 'c': (248, 224, 176, 255) }
TREATS = { 'i_kibble': 'i_turnip', 'i_veg_biscuit': 'i_carrot', 'i_glow_treat': 'i_glowroot', 'i_fish_bites': 'i_minnow' }
HERB_HUE = .76   # lilac
COPPER = { (70, 70, 94): (112, 58, 44), (108, 110, 133): (176, 96, 56), (157, 163, 183): (222, 140, 80), (235, 228, 242): (246, 196, 130), (248, 248, 248): (255, 228, 180) }
def _img(A, k): return Image.open(io.BytesIO(base64.b64decode(A[k].split(',')[1]))).convert('RGBA')
def _recolour(im, test, hue, sat=None, lit=1.0):
    im = im.copy(); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a or not test(r, g, b): continue
            h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            r2, g2, b2 = colorsys.hls_to_rgb(hue, min(1, l * lit), s if sat is None else sat * s + (1 - sat) * .5 * s)
            px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
    return im
greenish = lambda r, g, b: g > r + 6 and g >= b
PLANS = ['.SSSSSSSSSSSSSS.', 'SccccccccccccccS', 'SddddddddddddddS', '.SppbbbpppbbppS.', '.SpbppbpbbppbpS.', '.SpbbbbpppbppbS.', '.SppppbpbbbbppS.',
         '.SpbbppppbppppS.', 'SccccccccccccccS', 'SddddddddddddddS', '.SSSSSSSSSSSSSS.']
PCOL = { 'S': (58, 58, 80, 255), 'c': (232, 210, 160, 255), 'd': (202, 136, 84, 255), 'p': (240, 228, 196, 255), 'b': (58, 147, 176, 255) }
LEGS = ['................', '...SSSSSSSSSS...', '..SwwwwkkwwwwS..', '..SddddddddddS..', '..SLbbbbbbbbdS..', '..SLbmbbbbmbdS..', '..SLbbbddLbbdS..',
        '..SLbbdSSLbbdS..', '..SLhbdSSLhbdS..', '.SLbbdS..SLbbdS.', '.SLmbdS..SLbmdS.', '.SLbbdS..SLbbdS.', '.SddddS..SddddS.', '.SSSSSS..SSSSSS.',
        '................', '................']
# per tier: L light edge, b body, m grain, d shade, w waistband, k buckle, h knee (a patch, a plate)
LEG_COL = {
    'i_fiber_leggings': { 'm': (151, 128, 114), 'L': (195, 172, 144), 'b': (182, 156, 133), 'd': (151, 128, 114), 'w': (123, 91, 58), 'k': (170, 143, 90), 'h': (170, 143, 90) },
    'i_leather_leggings': { 'm': (148, 60, 63), 'L': (193, 132, 82), 'b': (168, 95, 70), 'd': (125, 56, 70), 'w': (107, 75, 48), 'k': (202, 136, 84), 'h': (148, 60, 63) },
    'i_bark_greaves': { 'm': (92, 74, 68), 'L': (170, 143, 90), 'b': (123, 91, 58), 'd': (92, 74, 68), 'w': (107, 56, 59), 'k': (155, 194, 70), 'h': (100, 182, 59) },
    'i_iron_greaves': { 'm': (125, 127, 153), 'L': (178, 174, 203), 'b': (139, 139, 171), 'd': (108, 110, 133), 'w': (86, 89, 114), 'k': (216, 208, 224), 'h': (216, 208, 224) },
}
RAMPS = { 'copper': [(96, 48, 40), (130, 66, 46), (166, 90, 54), (198, 118, 66), (226, 150, 88), (244, 190, 126), (255, 226, 178)],
          'iron': [(50, 58, 84), (66, 78, 108), (88, 102, 136), (114, 132, 166), (150, 168, 200), (196, 210, 234), (238, 244, 255)],
          'shade': [(52, 36, 70), (78, 46, 104), (104, 62, 138), (134, 86, 170), (164, 118, 198), (198, 160, 226), (236, 214, 250)],
          'gold': [(116, 78, 34), (156, 110, 36), (198, 148, 42), (228, 184, 62), (244, 212, 102), (254, 234, 156), (255, 248, 212)] }
def _is_metal(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    return (r, g, b) != (58, 58, 80) and l >= .3 and (s <= .36 and (.55 <= h <= .8 or s < .05))
def _is_wood(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    return .22 <= l <= .72 and s >= .25 and (h <= .12 or h >= .94)
def _tint(im, ramp, wood=False, ymin=0):
    im = im.copy(); px = im.load(); R = RAMPS[ramp]
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            if _is_metal(r, g, b): l = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)[1]; px[x, y] = (*R[max(0, min(6, round((l - .3) / .7 * 6)))], a)
            elif wood and y >= ymin and _is_wood(r, g, b): l = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)[1]; px[x, y] = (*R[max(0, min(5, round((l - .2) / .55 * 5)))], a)
    return im
# new icon: (the icon it is made from, ramp, also recolour wood)
METAL_ICONS = {
    'i_iron_axe': ('i_axe', 'iron', 0), 'i_gold_axe': ('i_axe', 'gold', 0),
    **{f'i_{t}_{k}': (f'i_{k}' if k != 'hoe' else 'i_hoe', t, 0) for t in ('copper', 'iron', 'gold') for k in ('pickaxe', 'hoe', 'can', 'scythe')},
    'i_copper_helm': ('i_iron_helm', 'copper', 0), 'i_copper_chestplate': ('i_iron_chestplate', 'copper', 0), 'i_copper_boots': ('i_iron_boots', 'copper', 0), 'i_copper_greaves': ('i_iron_greaves', 'copper', 0),
    'i_gold_helm': ('i_iron_helm', 'gold', 0), 'i_gold_chestplate': ('i_iron_chestplate', 'gold', 0), 'i_gold_boots': ('i_iron_boots', 'gold', 0), 'i_gold_greaves': ('i_iron_greaves', 'gold', 0),
    'i_copper_shield': ('i_wooden_shield', 'copper', 1), 'i_iron_shield': ('i_wooden_shield', 'iron', 1), 'i_gold_shield': ('i_wooden_shield', 'gold', 1),
    'i_copper_mace': ('i_hammer', 'copper', 0), 'i_gold_hammer': ('i_hammer', 'gold', 0),
    'i_copper_bow': ('i_bow', 'copper', 1), 'i_gold_bow': ('i_bow', 'gold', 1), 'i_copper_staff': ('i_oak_staff', 'copper', 1), 'i_sun_staff': ('i_ember_staff', 'gold', 1, 8),
    'i_iron_dagger': ('i_dagger', 'iron', 0), 'i_gold_dagger': ('i_dagger', 'gold', 0), 'i_iron_spear': ('i_spear', 'iron', 0), 'i_gold_spear': ('i_spear', 'gold', 0),
}
def treat_icons(A, uri):
    out = {}
    for k, base in TREATS.items():
        if base not in A: continue
        im = _img(A, base)
        for y, row in enumerate(PAW):
            for x, ch in enumerate(row):
                if ch in COL: im.putpixel((im.width - 7 + x, im.height - 7 + y), COL[ch])
        out[k] = uri(im)
    for s in 'abcd':
        if 'dc_fern_' + s in A: out['rw_herb_' + s] = uri(_recolour(_img(A, 'dc_fern_' + s), greenish, HERB_HUE, sat=.7, lit=1.12))
    if 'rw_herb_a' in out: out['i_herb'] = out['rw_herb_a']   # the small sprig, as the herb's icon
    if 'i_axe' in A:   # the head's grey-blue metal, turned copper
        im = _img(A, 'i_axe'); px = im.load()
        for y in range(im.height):
            for x in range(im.width):
                c = px[x, y][:3]
                if c in COPPER: px[x, y] = (*COPPER[c], 255)
        out['i_copper_axe'] = uri(im)
    for k, c in LEG_COL.items():
        im = Image.new('RGBA', (16, 16)); c = dict(c, S=(58, 58, 80))
        for y, row in enumerate(LEGS):
            for x, ch in enumerate(row):
                if ch in c: im.putpixel((x, y), (*c[ch], 255))
        out[k] = uri(im)
    if 'ui_slot' in A:
        im = _img(A, 'ui_slot')
        for y, row in enumerate(['########', '########', '########', '###..###', '###..###', '###..###', '###..###', '###..###']):
            for x, ch in enumerate(row):
                if ch == '#': im.putpixel((6 + x, 6 + y), (152, 111, 100, 255))
        out['ui_eq_legs'] = uri(im)
    soupy = lambda r, g, b: r > 150 and g > 110 and b < 140   # the warm soup inside a bowl or pot, not its rim or outline
    if 'i_corn_chowder' in A:
        im = _recolour(_img(A, 'i_corn_chowder'), soupy, .14, sat=1.0, lit=1.2)
        for xy in ((5, 6), (9, 5), (11, 7), (7, 8)): im.putpixel(xy, (255, 248, 214, 255))
        for xy in ((6, 6), (8, 5)): im.putpixel(xy, (100, 182, 59, 255))   # a sprig of glowroot leaf
        out['i_glow_stew'] = uri(im)
    if 'i_veg_soup' in A: out['i_fish_stew'] = uri(_recolour(_img(A, 'i_veg_soup'), lambda r, g, b: r > 120 and r > b + 20, .1, sat=.35, lit=1.25))
    if 'i_brook_trout' in A:
        im = _recolour(_img(A, 'i_brook_trout'), lambda r, g, b: r + g + b > 200 and not (r < 70 and g < 70), .07, sat=.8, lit=.95)
        px = im.load()
        for x0 in (6, 9, 12):
            for d in range(4):
                x, y = x0 - d // 2, 9 + d
                if 0 <= x < 16 and px[x, y][3] and px[x, y][:3] != (58, 58, 80): px[x, y] = (74, 44, 40, 255)
        out['i_grilled_trout'] = uri(im)
    im = Image.new('RGBA', (16, 11))
    for y, row in enumerate(PLANS):
        for x, ch in enumerate(row):
            if ch in PCOL: im.putpixel((x, y), PCOL[ch])
    out['rw_plans'] = uri(im)
    for k, (src, ramp, wood, *ym) in METAL_ICONS.items():   # an optional fourth value: recolour wood only from this row down (keeps a staff's gem)
        if k in A: continue   # a drawn icon wins
        if src in out or src in A: out[k] = uri(_tint(_img({**A, **out}, src), ramp, wood, *ym))
    return out

# Farm herbs and the new dishes (10 Dec 2026, the developer's yes to the economy check): stand-ins until drawn ones come.
# crops_herb is Glowroot's row turned lilac, its ripe stage the Rootwood herb sprig; i_s_herb the Glowroot seed bag tinted lilac;
# Cabbage Rolls are the honey-carrot pan with the carrots turned cabbage green, the Strawberry Tart the pumpkin pie with a red filling,
# and Herb Broth the chowder pot with its soup turned sage and two lilac leaves.
CABBAGE = { (171, 74, 54): (73, 169, 47), (148, 60, 63): (38, 139, 73), (168, 95, 70): (100, 182, 59), (242, 178, 43): (155, 194, 70), (232, 187, 91): (190, 214, 120), (230, 174, 85): (155, 194, 70) }
TART = { (242, 178, 43): (203, 42, 42), (232, 187, 91): (232, 96, 96), (224, 184, 112): (240, 140, 140), (230, 174, 85): (171, 40, 50) }
def _swap(im, m):
    im = im.copy(); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            c = px[x, y]
            if c[3] and c[:3] in m: px[x, y] = (*m[c[:3]], c[3])
    return im
# the apple (10 Dec 2026: the apple tree finally gives apples), drawn as text in the palette with the slate outline, and Apple Crumble (the pumpkin
# pie with a golden-brown crumble top), until drawn ones come
APPLE = ['......SS........', '.......Sl.......', '....SSSSlSS.....', '...SrrrSlrrS....', '..SrhhrrrrrrS...', '..ShhrrrrrrrS...', '..SrhrrrrrrdS...',
         '..SrrrrrrrrdS...', '..SrrrrrrrddS...', '...SrrrrrddS....', '....SrrddddS....', '.....SSSSSS.....']
APPLE_COL = { 'S': (58, 58, 80), 'l': (73, 169, 47), 'r': (203, 42, 42), 'h': (240, 140, 140), 'd': (148, 60, 63) }
CRUMBLE = { (242, 178, 43): (202, 150, 92), (232, 187, 91): (226, 186, 120), (224, 184, 112): (240, 210, 150), (230, 174, 85): (181, 117, 77) }
def herb_art(A, uri):
    out = {}
    if 'crops_rw' in A and 'rw_herb_a' in A:
        src = _img(A, 'crops_rw'); sheet = Image.new('RGBA', (64, 32))
        sheet.alpha_composite(src.crop((0, 0, 16, 32)), (0, 0))
        for i in (1, 2): sheet.alpha_composite(_recolour(src.crop((i * 16, 0, i * 16 + 16, 32)), lambda r, g, b: g > r + 6 or (r > 180 and g > 150 and b < 120), HERB_HUE, sat=.7, lit=1.1), (i * 16, 0))
        ripe = _img(A, 'rw_herb_a'); sheet.alpha_composite(ripe, (48 + (16 - ripe.width) // 2, 32 - ripe.height - 1))
        out['crops_herb'] = uri(sheet)
    if 'i_s_glowroot' in A: out['i_s_herb'] = uri(_recolour(_img(A, 'i_s_glowroot'), lambda r, g, b: r + g + b > 300, HERB_HUE, sat=.35, lit=1.0))
    if 'i_glazed_carrots' in A: out['i_cabbage_rolls'] = uri(_swap(_img(A, 'i_glazed_carrots'), CABBAGE))
    if 'i_pumpkin_pie' in A: out['i_berry_tart'] = uri(_swap(_img(A, 'i_pumpkin_pie'), TART))
    if 'i_corn_chowder' in A:
        im = _recolour(_img(A, 'i_corn_chowder'), lambda r, g, b: r > 150 and g > 110 and b < 140, .25, sat=.45, lit=1.05)
        for xy in ((6, 6), (9, 5)): im.putpixel(xy, (178, 138, 214, 255))   # two lilac leaves floating in it
        out['i_herb_broth'] = uri(im)
    im = Image.new('RGBA', (16, 16))
    for y, row in enumerate(APPLE):
        for x, ch in enumerate(row):
            if ch in APPLE_COL: im.putpixel((x, y + 2), (*APPLE_COL[ch], 255))
    out['i_apple'] = uri(im)
    if 'i_pumpkin_pie' in A: out['i_apple_crumble'] = uri(_swap(_img(A, 'i_pumpkin_pie'), CRUMBLE))
    return out
