"""Stand-in icons for Bloombeast food (5 Dec 2026): the main ingredient's own icon with a small paw in the corner, so it reads as food for
your Bloombeast and not a crop. Made at build time from icons already in the build. Replace with drawn icons of the same names
(i_kibble, i_veg_biscuit, i_glow_treat) when the developer has them."""
import base64, io
from PIL import Image
PAW = ['.S.S.S.', 'ScScScS', '.S.S.S.', '.SSSSS.', 'ScccccS', 'ScccccS', '.SSSSS.']
COL = { 'S': (58, 58, 80, 255), 'c': (248, 224, 176, 255) }
TREATS = { 'i_kibble': 'i_turnip', 'i_veg_biscuit': 'i_carrot', 'i_glow_treat': 'i_glowroot' }

def treat_icons(A, uri):
    out = {}
    for k, base in TREATS.items():
        if base not in A: continue
        im = Image.open(io.BytesIO(base64.b64decode(A[base].split(',')[1]))).convert('RGBA')
        for y, row in enumerate(PAW):
            for x, ch in enumerate(row):
                if ch in COL: im.putpixel((im.width - 7 + x, im.height - 7 + y), COL[ch])
        out[k] = uri(im)
    return out
