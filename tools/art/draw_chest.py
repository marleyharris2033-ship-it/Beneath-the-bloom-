"""The farm's storage chest at one tile (16x16), drawn as text in the old trunk's own colours.

The developer, 9 Dec 2026: "The chest is too big it should be the same size as the cooking pot and take up 1 space".
Writes art/props/chest_small.png; build.py adds it as 'chest_s' (OBJ_TEX.chest and the item icon).
"""
import os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
C = {'b': '#3A3A50', 'c': '#46465E', 'h': '#565972', 'g': '#6C6E85', 'k': '#8B8BAB',
     'a': '#6B5052', 'f': '#A85F46', 'd': '#B5754D', 'j': '#CA8854', 'i': '#D5935E', 'e': '#D9A16A'}
ART = [
    '................',
    '................',
    '................',
    '..bbbbbbbbbbbb..',
    '.bkeeeeeeeeeekb.',
    '.bgeeeieeeeeegb.',
    '.bheeeeeeiieehb.',
    '.bjjiijjjjjjjjb.',
    '.bddddddddddddb.',
    '.bbbbbbccbbbbbb.',
    '.bgdddbkkbdddgb.',
    '.bhfffbhhbfffhb.',
    '.bhfffcbbcfffhb.',
    '.bhffffffffffhb.',
    '.bcaaaaaaaaaacb.',
    '..bbbbbbbbbbbb..',
]
im = Image.new('RGBA', (16, 16))
for y, row in enumerate(ART):
    assert len(row) == 16, (y, len(row))
    for x, ch in enumerate(row):
        if ch != '.': im.putpixel((x, y), tuple(int(C[ch][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
out = os.path.join(ROOT, 'art', 'props', 'chest_small.png'); im.save(out); print('wrote', out)
