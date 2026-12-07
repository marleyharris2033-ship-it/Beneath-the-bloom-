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
    return out
