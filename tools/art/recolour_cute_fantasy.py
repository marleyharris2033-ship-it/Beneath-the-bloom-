"""Recolour Kenmi's Cute Fantasy Characters to the Art Bible: near-black outline -> #3A3A50,
other colours snapped to art/fablemon_sampled_palette.gpl when close. Input/output are private
(no redistribution): python3 recolour_cute_fantasy.py <Cute_Fantasy_Characters dir> <out dir>"""
import sys, os, glob, re
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAL = [tuple(map(int, l.split()[:3])) for l in open(os.path.join(ROOT, 'art', 'fablemon_sampled_palette.gpl'))
       if re.match(r'\s*\d+\s+\d+\s+\d+', l)]
OUT = (58, 58, 80)
def d2(a, b): return sum((x - y) ** 2 for x, y in zip(a, b))
def map_col(c):
    if sum(c) < 90: return OUT                      # outline / darkest shade
    if sum(c) < 130: return (70, 70, 94)            # second-darkest -> #46465E
    p = min(PAL, key=lambda q: d2(q, c))
    return p if d2(p, c) <= 24 ** 2 else c
src, dst = sys.argv[1], sys.argv[2]
for f in glob.glob(os.path.join(src, '*', '*.png')):
    im = Image.open(f).convert('RGBA'); px = im.load(); cache = {}
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a:
                k = (r, g, b); cache.setdefault(k, map_col(k)); px[x, y] = cache[k] + (a,)
    o = os.path.join(dst, os.path.relpath(f, src)); os.makedirs(os.path.dirname(o), exist_ok=True); im.save(o)
    print(o)
