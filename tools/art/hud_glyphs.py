#!/usr/bin/env python3
"""Small glyphs for the HUD (5 Dec 2026): the weather by the clock (sun, cloud, rain, storm, snow, night) and the coin by your gold.
Hand-placed on an 11 px grid in the game's palette with the slate outline. These are STAND-INS made here, not the developer's own art:
the game had only an emoji for the weather and its coin sits on a cream square. Replace them with drawn ones whenever those exist
(same names in art/ui_hud/, any size up to 16 px). Out: art/ui_hud/wx_<name>.png, art/ui_hud/coin.png."""
import os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(ROOT, 'art', 'ui_hud')
C = { 'O': '#3A3A50', 'Y': '#F8D239', 'y': '#F2B22B', 'r': '#E6AE55', 'h': '#FFF4C2', 'W': '#F8F8F8', 'L': '#D8D0E0', 'G': '#9DA3B7',
      'D': '#7D7F99', 'd': '#565972', 'B': '#5BC9D2', 'b': '#3A93B0', 'M': '#EBE4F2', 'm': '#C6BDD5', 'K': '#B2AECB', 'g': '#AA8F5A' }
CLOUD = ['...........', '....OOO....', '...OWWWO...', '.OOWWWWWO..', 'OWWWWWWWWO.', 'OWWWWWWWLWO', 'OLWWWWWLLLO', 'OLLLLLLLLGO', '.OOOOOOOOO.']
STORM = [r.replace('W', 'K').replace('L', 'D').replace('G', 'd') for r in CLOUD]
G = {
 'sun': ['.....y.....', '.y...y...y.', '..y.OOO.y..', '...OYhYO...', '..OYhYYYO..', 'yyOYYYYyOyy', '..OYYYyyO..', '...OYyyO...', '..y.OOO.y..', '.y...y...y.', '.....y.....'],
 'cloud': ['...........'] + CLOUD + ['...........'],
 'rain': CLOUD + ['.B..B..B...', 'b..b..b....'],
 'storm': STORM + ['....OYO....', '...OYO.....'],
 'snow': CLOUD + ['.W...W...W.', '...W...W...'],
 'night': ['....OOO....', '...OMMO....', '..OMMO..h..', '.OMMO......', '.OMmO......', '.OMmO....h.', '.OMmmO.....', '.OMMmmOOO..', '..OMMMMMMO.', '...OOMMMO..', '.....OOO...'],
 'coin': ['..OOOOO..', '.OYYYYyO.', 'OYhYYYYyO', 'OYYyOyYyO', 'OYYyOyYyO', 'OYYyOyYyO', 'OYYYYYyrO', '.OyyyyrO.', '..OOOOO..'],
}
def hexrgb(s): return tuple(int(s[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
for name, rows in G.items():
    w = max(len(r) for r in rows); im = Image.new('RGBA', (w, len(rows)))
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in C: im.putpixel((x, y), hexrgb(C[ch]))
    im.save(os.path.join(D, ('coin' if name == 'coin' else 'wx_' + name) + '.png'))
print('glyphs:', ', '.join(G))
