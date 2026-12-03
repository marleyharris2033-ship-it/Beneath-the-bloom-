"""Recolour the useful parts of the Pixel Crawler free pack to the Art Bible palette.

Usage: python3 tools/recolour_pixel_crawler.py "<path to 'Pixel Crawler - Free Pack'>"
Writes to assets/pixel-crawler/ keeping the pack's own folder layout.
Every opaque colour is swapped for the nearest Art Bible colour (CIELAB distance);
transparency (including soft shadows) is kept as it was.
"""
import os, sys
from PIL import Image

PALETTE = """3A3A50 46465E 565972 6C6E85 7D7F99 8B8BAB 9DA3B7 B2AECB C6BDD5 D8D0E0 EBE4F2 F8F8F8
37854E 479757 53A65D 1A5249 17704B 268B49 49A92F 64B63B 9BC246 34555D 3A93B0 3CA3B2 5BC9D2
6B4B30 7B5B3A AA8F5A CA8854 E6AE55 E8BB5B 5C4A44 6B5052 A85F46 B5754D C18452 DAA463 E0B870
5E5051 716467 978072 B69C85 C3AC90 6B383B 7D3846 943C3F A14F44 AB4A36 AA5E56 B57972 BF8B78 C49D85
CB2A2A 941366 F2B22B F8D239""".split()
P = [tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) for h in PALETTE]

def lab(c):
    def lin(u):
        u /= 255
        return ((u + 0.055) / 1.055) ** 2.4 if u > 0.04045 else u / 12.92
    r, g, b = map(lin, c)
    X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505
    Y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089
    f = lambda t: t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116
    return (116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z)))

PL = [lab(c) for c in P]
_cache = {}
def nearest(c):
    if c not in _cache:
        l = lab(c)
        _cache[c] = P[min(range(len(P)), key=lambda i: sum((a - b) ** 2 for a, b in zip(l, PL[i])))]
    return _cache[c]

def recolour(src, dst):
    im = Image.open(src).convert('RGBA')
    data = [(nearest(p[:3]) + (p[3],)) if p[3] else p for p in im.getdata()]
    im.putdata(data)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im.save(dst)

KEEP = ('Environment/Tilesets/', 'Environment/Props/Static/', 'Environment/Structures/')
SKIP = ('Meat.png', 'Pan.png', '-export')

if __name__ == '__main__':
    root = sys.argv[1]
    out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'pixel-crawler')
    n = 0
    for dirpath, _, files in os.walk(root):
        for f in files:
            rel = os.path.relpath(os.path.join(dirpath, f), root).replace(os.sep, '/')
            if f.endswith('.png') and rel.startswith(KEEP) and not any(s in rel for s in SKIP):
                recolour(os.path.join(dirpath, f), os.path.join(out, rel.replace('Environment/', '').replace(' ', '_')))
                n += 1
    print(n, 'sheets recoloured')
