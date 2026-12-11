"""Night-raid defences (11 Dec 2026), stand-ins drawn in code in the game's palette until drawn ones come:
tw_watch.png   16x32  a timber watchtower with a shingle roof and an arrow slit (shoots the nearest foe)
tw_brazier.png 16x24  a stone brazier on iron legs with a fire in it (bursts over foes near it)
tw_trap.png    16x16  a coil of brambles with thorns (slows and scratches foes that cross it)
raid_crystal.png 32x48 the settlement crystal: a cluster of pale cyan crystals on a mossy stone base
i_lake_crab.png 16x16 a red lake crab (the Lakeshore's crab pots)
build.py adds each under its own name (they are object pictures and their own inventory icons)."""
import os
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'art', 'props')
H = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
LINE, WOOD0, WOOD1, WOOD2, WOOD3 = H('#3A3A50'), H('#5C4A44'), H('#A85F46'), H('#B5754D'), H('#DAA463')
ROOF0, ROOF1 = H('#6B383B'), H('#943C3F')
ST0, ST1, ST2, ST3 = H('#46465E'), H('#6C6E85'), H('#8B8BAB'), H('#B2AECB')
FIRE0, FIRE1, FIRE2 = H('#CB2A2A'), H('#F2B22B'), H('#F8D239')
LEAF0, LEAF1 = H('#17704B'), H('#49A92F')
CR0, CR1, CR2, CR3 = H('#34555D'), H('#3A93B0'), H('#5BC9D2'), H('#B4E6E0')


def outline(im):
    px = im.load(); W, Hh = im.size; edge = []
    for y in range(Hh):
        for x in range(W):
            if px[x, y][3] == 0 and any(0 <= x + a < W and 0 <= y + b < Hh and px[x + a, y + b][3] and px[x + a, y + b] != LINE for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                edge.append((x, y))
    for p in edge:
        px[p] = LINE
    return im


def watch():
    im = Image.new('RGBA', (16, 32)); d = ImageDraw.Draw(im)
    d.rectangle([3, 12, 12, 30], fill=WOOD2)                       # the tower's boards
    for y in range(13, 31, 3): d.line([3, y, 12, y], fill=WOOD1)
    d.line([3, 12, 3, 30], fill=WOOD3); d.line([12, 12, 12, 30], fill=WOOD0)
    d.rectangle([7, 17, 8, 21], fill=LINE)                          # the arrow slit
    d.rectangle([1, 10, 14, 12], fill=WOOD1); d.line([1, 10, 14, 10], fill=WOOD3)   # the platform
    d.polygon([(0, 10), (7, 2), (8, 2), (15, 10)], fill=ROOF1); d.line([(1, 9), (7, 3)], fill=H('#B57972')); d.line([(8, 3), (14, 9)], fill=ROOF0)
    d.rectangle([2, 30, 13, 31], fill=ST1)
    return outline(im)


def brazier():
    im = Image.new('RGBA', (16, 24)); d = ImageDraw.Draw(im)
    d.line([4, 15, 2, 23], fill=ST0); d.line([11, 15, 13, 23], fill=ST0); d.line([7, 15, 7, 22], fill=ST0)
    d.ellipse([1, 10, 14, 17], fill=ST1); d.ellipse([2, 10, 13, 14], fill=ST2); d.line([3, 16, 12, 16], fill=ST0)
    d.polygon([(4, 11), (6, 4), (7, 8), (9, 1), (10, 7), (12, 11)], fill=FIRE0)
    d.polygon([(5, 11), (7, 6), (8, 9), (9, 4), (11, 11)], fill=FIRE1)
    d.polygon([(7, 11), (8, 8), (9, 11)], fill=FIRE2)
    return outline(im)


def trap():
    im = Image.new('RGBA', (16, 16)); d = ImageDraw.Draw(im)
    d.ellipse([1, 6, 14, 15], fill=LEAF0); d.ellipse([3, 7, 12, 13], fill=LEAF1); d.ellipse([5, 9, 10, 12], fill=LEAF0)
    for x, y in ((2, 7), (13, 8), (7, 5), (4, 14), (11, 14), (9, 8)): im.putpixel((x, y), WOOD3)
    return outline(im)


def crystal():
    im = Image.new('RGBA', (32, 48)); d = ImageDraw.Draw(im)
    d.ellipse([2, 36, 29, 47], fill=ST1); d.ellipse([4, 36, 27, 43], fill=ST2); d.line([7, 38, 12, 38], fill=LEAF1); d.line([19, 39, 24, 39], fill=LEAF1)
    for (x0, top, w, sh) in ((14, 2, 5, 0), (8, 14, 4, 1), (20, 12, 4, 1), (11, 22, 3, 2), (19, 24, 3, 2)):
        x1 = x0 + w; mid = (x0 + x1) / 2
        d.polygon([(x0, 40), (x0, top + 5), (mid, top), (x1, top + 5), (x1, 40)], fill=CR1)
        d.polygon([(x0 + 1, 39), (x0 + 1, top + 5), (mid, top + 1), (mid, 39)], fill=CR2)
        d.line([(x0 + 1, top + 6), (x0 + 1, top + 12)], fill=CR3)
        d.line([(x1, top + 6), (x1, 39)], fill=CR0)
    return outline(im)


def crab():
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    R0, R1, R2 = H('#6B383B'), H('#CB2A2A'), H('#E8705A')
    for x in (3, 5, 10, 12):
        d.line([(x, 11), (x - (1 if x < 8 else -1), 13)], fill=R0)
    d.ellipse([3, 6, 12, 12], fill=R1); d.ellipse([5, 7, 10, 9], fill=R2)
    d.rectangle([1, 3, 3, 5], fill=R1); d.rectangle([12, 3, 14, 5], fill=R1); d.point([(2, 3), (13, 3)], fill=R2)
    d.line([(3, 6), (4, 7)], fill=R1); d.line([(12, 6), (11, 7)], fill=R1)
    d.point([(6, 6), (9, 6)], fill=(255, 255, 255, 255)); d.point([(6, 5), (9, 5)], fill=LINE)
    return outline(im)


def main():
    for name, f in (('tw_watch', watch), ('tw_brazier', brazier), ('tw_trap', trap), ('raid_crystal', crystal), ('i_lake_crab', crab)):
        f().save(os.path.join(OUT, name + '.png'))


if __name__ == '__main__':
    main()
