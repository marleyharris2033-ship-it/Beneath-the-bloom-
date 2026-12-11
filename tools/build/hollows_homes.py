"""Stand-in pictures for the Sunken Hollows villagers' town buildings (11 Dec 2026), until the developer's own building art comes:
each is one of the Rootwood buildings with its roof (and the awnings in the same colour) turned to a colour of its own, lightness kept.
greenhouse (Fern) from the clinic, store (Pip) from the workshop, tavern (Hazel) from the smithy, angler (Arthur) from the workshop."""
import os, colorsys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# new name: (base picture, the base roof's hue in degrees, how far either side counts as roof, the new hue, saturation scale)
# (the roof's least saturation and most lightness keep walls, wood and window glass out)
HOMES = {'greenhouse': ('clinic', 70, 25, 165, 2.2, .05, .7), 'store': ('workshop', 238, 25, 290, 1.0, .1, .55),
         'tavern': ('blacksmith', 5, 12, 335, .85, .35, .7), 'angler': ('workshop', 238, 25, 205, 1.2, .1, .55)}


def recolour(im, h0, span, h1, sat, smin=.22, lmax=.85):
    im = im.convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a:
                continue
            h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            d = min(abs(h * 360 - h0), 360 - abs(h * 360 - h0))
            if d <= span and s > smin and .1 < l < lmax:
                nr, ng, nb = colorsys.hls_to_rgb((h1 + (h * 360 - h0)) % 360 / 360, l, min(1, s * sat))
                px[x, y] = (round(nr * 255), round(ng * 255), round(nb * 255), a)
    return im


def hollows_homes(uri):
    A = {}
    for name, (base, *arg) in HOMES.items():
        src = os.path.join(ROOT, 'art', 'town', base + '.png')
        if os.path.exists(src):
            A['tb_' + name] = uri(recolour(Image.open(src), *arg))
    return A
