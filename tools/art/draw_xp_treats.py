#!/usr/bin/env python3
"""Training treats (11 Dec 2026): stand-in icons for the five XP treats, a bone-shaped biscuit in its rarity's colours with one sparkle
per rarity step above it. 32x32 at twice the world's pixel, like the other inventory icons in art/extras/. Replace with drawn ones of the
same names (i_xp_treat_0 ... i_xp_treat_4) when the developer has them."""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'art', 'extras')
LINE = (0x3A, 0x3A, 0x50, 255)
# light, mid, dark for each rarity (palette colours; epic sampled from the rune frame)
RAMP = [((0xE0, 0xB8, 0x70), (0xC1, 0x84, 0x52), (0x6B, 0x4B, 0x30)),
        ((0x9B, 0xC2, 0x46), (0x49, 0xA9, 0x2F), (0x1A, 0x52, 0x49)),
        ((0x5B, 0xC9, 0xD2), (0x3A, 0x93, 0xB0), (0x34, 0x55, 0x5D)),
        ((0xC6, 0xBD, 0xD5), (0x94, 0x6C, 0xB8), (0x5A, 0x3E, 0x7A)),
        ((0xF8, 0xD2, 0x39), (0xF2, 0xB2, 0x2B), (0xA8, 0x5F, 0x46))]
SPARK = (0xF8, 0xF8, 0xF8, 255)


def bone():
    m = set()
    for x in range(32):
        for y in range(32):
            ends = any((x - cx) ** 2 + (y - cy) ** 2 <= 15 for cx in (7, 24) for cy in (18, 26))
            if ends or (7 <= x <= 24 and 19 <= y <= 25):
                m.add((x, y))
    return m


def star(im, x, y):
    for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
        im.putpixel((x + dx, y + dy), SPARK)
    for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2)):
        im.putpixel((x + dx, y + dy), (0xD8, 0xD0, 0xE0, 255))


def main():
    m = bone()
    for r, (li, mi, da) in enumerate(RAMP):
        im = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
        for (x, y) in m:
            up, dn = (x, y - 1) not in m or (x, y - 2) not in m, (x, y + 1) not in m or (x, y + 2) not in m
            im.putpixel((x, y), (*(li if up else da if dn else mi), 255))
        for x in range(32):
            for y in range(32):
                if (x, y) not in m and any((x + a, y + b) in m for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    im.putpixel((x, y), LINE)
        # a paw pressed into the middle
        for (x, y) in ((15, 22), (16, 22), (15, 23), (16, 23), (13, 20), (18, 20), (14, 19), (17, 19)):
            im.putpixel((x, y), (*da, 255))
        n = r + 1
        xs = [16] if n == 1 else [round(5 + i * 22 / (n - 1)) for i in range(n)]
        for i, x in enumerate(xs):
            star(im, max(2, min(29, x)), 8 if i % 2 == 0 else 12)
        im.save(os.path.join(OUT, f'i_xp_treat_{r}.png'))


if __name__ == '__main__':
    main()
