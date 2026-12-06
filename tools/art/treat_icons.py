"""Pictures made at build time from ones already in the build (stand-ins until drawn ones come):
- Bloombeast food icons (5 Dec 2026): the main ingredient's icon with a small paw in the corner (i_kibble, i_veg_biscuit, i_glow_treat).
- Rootwood herbs (6 Dec 2026, the developer's ask): the farm's fibre grass (dc_fern_*) turned lilac (rw_herb_a..d), and the fibre icon
  likewise for the Medicinal Herb (i_herb).
- The Copper Axe (6 Dec 2026): the axe icon with its head turned copper (i_copper_axe).
- Abel's building plans (6 Dec 2026): a small drawn sheet with rolled ends lying in a Rootwood ruin (rw_plans), until a drawn one comes."""
import base64, io, colorsys
from PIL import Image
PAW = ['.S.S.S.', 'ScScScS', '.S.S.S.', '.SSSSS.', 'ScccccS', 'ScccccS', '.SSSSS.']
COL = { 'S': (58, 58, 80, 255), 'c': (248, 224, 176, 255) }
TREATS = { 'i_kibble': 'i_turnip', 'i_veg_biscuit': 'i_carrot', 'i_glow_treat': 'i_glowroot' }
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
    im = Image.new('RGBA', (16, 11))
    for y, row in enumerate(PLANS):
        for x, ch in enumerate(row):
            if ch in PCOL: im.putpixel((x, y), PCOL[ch])
    out['rw_plans'] = uri(im)
    return out
