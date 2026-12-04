"""The hoe's icon (4 Dec 2026): it had been borrowing the shovel's. Hand-drawn at 16x16 (Art Bible s.4: native 16x16
item icons) in the axe icon's own colours: slate outline, its wood ramp for the handle, its steel ramp for the blade.
A long handle with the flat blade turned down at the top, which is what tells a hoe from a shovel at this size."""
import os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
C = {'o': '#3A3A50', 'H': '#AA6851', 'h': '#916662', 'd': '#6B5052', 'k': '#565972', 'n': '#6C6E85', 'm': '#8B8BAB', 'l': '#C6BDD5'}
ROWS = ['................',
        '..........ooooo.',
        '.........oknnmlo',
        '........ohokmmlo',
        '.......ohdokmmlo',
        '......ohdo.okmlo',
        '.....oHhdo.okmlo',
        '....oHhdo..okklo',
        '...oHhdo....ooo.',
        '..oHhdo.........',
        '.oHhdo..........',
        'oHhdo...........',
        'oHdo............',
        '.oo.............',
        '................',
        '................']
assert all(len(r) == 16 for r in ROWS) and len(ROWS) == 16
im = Image.new('RGBA', (16, 16)); px = im.load()
for y, r in enumerate(ROWS):
    for x, ch in enumerate(r):
        if ch in C: px[x, y] = tuple(int(C[ch][i:i + 2], 16) for i in (1, 3, 5)) + (255,)
im.save(os.path.join(ROOT, 'art', 'icons', 'i_hoe.png'))
