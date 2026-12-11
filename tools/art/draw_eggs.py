#!/usr/bin/env python3
"""Bloombeast eggs (11 Dec 2026): stand-in pictures until drawn ones come.
- i_egg_rootwood, i_egg_hollows: 32x32 inventory icons (twice the world's pixel, like the rest of art/extras): a speckled egg in the
  region's colours with the slate outline.
- rw_nest: 16x16 world piece at the world's pixel: a twig nest holding two eggs, for the nests found in run rooms."""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'art', 'extras')
LINE = (0x3A, 0x3A, 0x50, 255)
EGGS = {  # light, mid, dark, spot
    'rootwood': ((0xD8, 0xE8, 0xA0), (0x9B, 0xC2, 0x46), (0x37, 0x85, 0x4E), (0x6B, 0x4B, 0x30)),
    'hollows': ((0xB4, 0xE6, 0xE0), (0x5B, 0xC9, 0xD2), (0x34, 0x55, 0x5D), (0xB5, 0x79, 0x72)),
}


def egg_icon(light, mid, dark, spot):
    im = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    cx, cy = 15.5, 17.0
    inside = lambda x, y: ((x - cx) / 10.5) ** 2 + ((y - cy) / (13.0 if y < cy else 11.5)) ** 2 <= 1
    m = {(x, y) for x in range(32) for y in range(32) if inside(x + .5, y + .5)}
    for (x, y) in m:
        lx, ly = (x - cx) / 10.5, (y - cy) / 12
        shade = lx * .55 + ly * .7
        col = light if shade < -.45 else dark if shade > .55 else mid
        im.putpixel((x, y), (*col, 255))
    for (x, y) in ((11, 9), (12, 9), (11, 10), (12, 10)):
        im.putpixel((x, y), (0xF8, 0xF8, 0xF8, 255))
    for (x, y) in ((18, 11), (14, 16), (20, 18), (10, 21), (17, 23), (22, 13), (13, 26)):
        for dx, dy in ((0, 0), (1, 0), (0, 1)):
            if (x + dx, y + dy) in m:
                im.putpixel((x + dx, y + dy), (*spot, 255))
    for x in range(32):
        for y in range(32):
            if (x, y) not in m and any((x + a, y + b) in m for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                im.putpixel((x, y), LINE)
    return im


def nest():
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    twig = [(0x6B, 0x4B, 0x30), (0x7B, 0x5B, 0x3A), (0xAA, 0x8F, 0x5A)]
    rows = [
        '................',
        '................',
        '................',
        '................',
        '................',
        '.....oo..oo.....',
        '....oeeooeeo....',
        '....oEeooEeo....',
        '..oooEEooEEooo..',
        '.oaBaBbaBbaBaao.',
        '.oBbaBbBaBbaBbo.',
        '..oaBbaaBbaBao..',
        '...ooaBbaBaoo...',
        '.....oooooo.....',
        '................',
        '................',
    ]
    pal = {'o': LINE, 'e': (0xEB, 0xE4, 0xF2, 255), 'E': (0xC6, 0xBD, 0xD5, 255), 'a': (*twig[0], 255), 'b': (*twig[1], 255), 'B': (*twig[2], 255)}
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in pal:
                im.putpixel((x, y), pal[c])
    return im


def main():
    for k, cols in EGGS.items():
        egg_icon(*cols).save(os.path.join(OUT, f'i_egg_{k}.png'))
    nest().save(os.path.join(OUT, 'rw_nest.png'))


if __name__ == '__main__':
    main()
