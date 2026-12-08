"""Weapons in the farmer's hand (8 Dec 2026, the developer: "work out how we can make all of the weapons show in your characters hand
while walking about"). One small drawing of each kind of weapon, held in the hand the game finds in every standing and walking frame
(ui_hand, tools/build/worn_gear.py), recoloured in the game onto the weapon's metal (src/game.js heldTex).

Each kind has two views, written as text so they can be edited here and redrawn:
  front: for facing you and facing away, pointing up and outwards from the hand (drawn as pointing up-right; facing you it's turned round)
  side:  for facing left and right, held out in front (drawn facing right; facing left it's turned round)
'+' is the pixel in the hand (drawn as handle). Colours: 'o' outline #3A3A50; '1'-'5' the weapon's metal, darkest to lightest (the game
lays the weapon's material over them); 'd' 'h' 'H' wooden handle, dark to light; 'g' 'G' a staff or wand's stone (the game colours it);
's' a bowstring. Run: python3 tools/art/draw_held.py  ->  art/farmer_gear/held_drawn.png (one row a kind, columns front, side, 24 px
cells) and held_drawn.json (each kind's row and where the hand holds it in each view)."""
import json, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
COL = {'o': (58, 58, 80), '1': (86, 89, 114), '2': (108, 110, 133), '3': (139, 139, 171), '4': (178, 174, 203), '5': (216, 208, 224),
       'd': (92, 74, 68), 'h': (123, 91, 58), 'H': (170, 143, 90), '+': (123, 91, 58), 'g': (60, 163, 178), 'G': (176, 224, 234), 's': (235, 228, 242)}

K = {}
K['sword'] = {
 'front': ['.........oo',
           '........o5o',
           '.......o53o',
           '......o53o.',
           '.....o53o..',
           '..o.o53o...',
           '.o4o53o....',
           '..o43o.....',
           '.oho2o.....',
           'oho.o......',
           'o+o........',
           '.o.........'],
 'side': ['....o...........',
          '...o4ooooooooo..',
          'oooo4555555555o.',
          'odh+43222222222o',
          'oooo4oooooooooo.',
          '...o4o..........',
          '....o...........']}
K['dagger'] = {
 'front': ['......oo',
           '.....o5o',
           '..o.o53o',
           '.o4o53o.',
           '..o43o..',
           '.oho2o..',
           'o+o.o...',
           '.o......'],
 'side': ['...o.......',
          '..o4ooooo..',
          'ooo4555554o',
          'oh+4322222o',
          'ooo4ooooooo',
          '..o4o......',
          '...o.......']}
K['spear'] = {
 'front': ['............ooo',
           '...........o55o',
           '..........o543o',
           '.........o433o.',
           '........oh3oo..',
           '.......oho.....',
           '......oho......',
           '.....oho.......',
           '....oho........',
           '...o+o.........',
           '..oho..........',
           '.oho...........',
           'oho............',
           'oo.............'],
 'side': ['...................oo..',
          '.ooooooooooooooooo45o.',
          'odhhhh+hhhhhhhhhho5554o',
          '.oooooooooooooooo3222o.',
          '...................oo..']}
K['hammer'] = {
 'front': ['......ooooo.',
           '.....o55443o',
           '.....o54332o',
           '.....o43321o',
           '.....oo222oo',
           '....oho.ooo.',
           '...oho......',
           '..oho.......',
           '.o+o........',
           'oho.........',
           'oo..........'],
 'side': ['...........ooo.',
          '..........o544o',
          '.ooooooooo54332o',
          'odhh+hhhhho4332o',
          '.ooooooooo43221o',
          '..........o221o',
          '...........ooo.']}
K['mace'] = {
 'front': ['......o.o.',
           '.....o4o4o',
           '....o5543o',
           '...o4o53oo',
           '...o54432o',
           '....o32oo.',
           '...oho.o..',
           '..oho.....',
           '.o+o......',
           'oho.......',
           'oo........'],
 'side': ['..........o.o.',
          '.........o5o4o',
          '.oooooooo55443o',
          'odh+hhhhho4332o',
          '.oooooooo43221o',
          '.........o2o2o',
          '..........o.o.']}
K['club'] = {
 'front': ['.......ooo',
           '......oHHHo',
           '.....oHHhho',
           '....oHhhhdo',
           '....ohhhdo.',
           '...ohhddo..',
           '..ohhdoo...',
           '..ohdo.....',
           '.o+o.......',
           'oho........',
           'oo.........'],
 'side': ['.........oooo.',
          '.oooooooooHHHHo',
          'odh+hhhhhhhhhho',
          '.ooooooooddddo',
          '.........oooo.']}
K['battleaxe'] = {
 'front': ['......ooo....',
           '.....o544o...',
           '....o5443o...',
           '...o5433oo...',
           '...o4oho43o..',
           '....oho.o32o.',
           '...oho...oo..',
           '..oho........',
           '.o+o.........',
           'oho..........',
           'oo...........'],
 'side': ['.........ooo..',
          '........o544o.',
          '.ooooooo54433o',
          'odh+hhhhho3322o',
          '.ooooooo43221o',
          '........o221o.',
          '.........ooo..']}
K['bow'] = {
 'front': ['.....oooo...',
           '....oHhhdo..',
           '...ohoo.os..',
           '..oho...s...',
           '..oho..s....',
           '.o4o..s.....',
           '.o+o.s......',
           '.o4os.......',
           '.ohos.......',
           '.ohs........',
           '.oho........',
           '..oho.......',
           '..odho......',
           '...oo.......'],
 'side': ['.ooo...',
          'oHhdo..',
          'ohoos..',
          'oho.s..',
          'o4o.s..',
          'o+o.s..',
          'o4o.s..',
          'oho.s..',
          'ohoos..',
          'odhho..',
          '.ooo...']}
K['crossbow'] = {
 'front': ['......ooo.',
           '.....o54o.',
           '..ooo4oo..',
           '.ohho4o...',
           '.ohH3o....',
           '.ohho.....',
           'o+ho......',
           'oho.......',
           'oo........'],
 'side': ['....o........',
          '...oso.......',
          '...o4o.......',
          'ooooo4ooooo..',
          'odh+hHhhhh54o',
          'ooooo4ooooo..',
          '...o4o.......',
          '...oso.......',
          '....o........']}
K['sling'] = {
 'front': ['.o...o.',
           'oho.oho',
           'oho.oho',
           '.ohoho.',
           '..oho..',
           '..o+o..',
           '..oho..',
           '..odo..',
           '...o...'],
 'side': ['..o..',
          '.oho.',
          'ohoho',
          'ohoho',
          '.o+o.',
          '.oho.',
          '.odo.',
          '..o..']}
K['staff'] = {
 'front': ['............oo.',
           '...........oGgo',
           '..........oGgo.',
           '.........ogggo.',
           '........oho.o..',
           '.......oho.....',
           '......oho......',
           '.....oho.......',
           '....oho........',
           '...o+o.........',
           '..oho..........',
           '.oho...........',
           'oho............',
           'oo.............'],
 'side': None}   # filled in below
K['wand'] = {
 'front': ['......oo',
           '.....oGo',
           '....ogo.',
           '...oho..',
           '..oho...',
           '.o+o....',
           'oho.....',
           'oo......'],
 'side': ['.........oo',
          '.oooooooogGo',
          'odh+hhhhhhgo',
          '.ooooooooooo']}

# side on, the staff leans well back behind you, low enough that its stone shows past your head (drawn facing right: it leans to the left)
K['staff']['side'] = ['.oo............',
                      'oGgo...........',
                      'oggoo..........',
                      '.ooHhoo........',
                      '...oohhoo......',
                      '.....oohhoo....',
                      '.......oo+hoo..',
                      '.........oohhoo',
                      '...........ooo.']
HAND = {}


def cell(rows):
    im = Image.new('RGBA', (24, 24)); px = im.load(); g = None
    h, w = len(rows), max(len(r) for r in rows)
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c == '.': continue
            px[x, y] = COL[c] + (255,)
            if c == '+': g = (x, y)
    return im, g


if __name__ == '__main__':
    out = Image.new('RGBA', (48, 24 * len(K))); meta = {}
    for r, (k, v) in enumerate(K.items()):
        meta[k] = {'row': r}
        for c, view in enumerate(('front', 'side')):
            im, g = cell(v[view]); assert g, (k, view)
            out.alpha_composite(im, (c * 24, r * 24)); meta[k][view] = list(g)
    out.save(os.path.join(ROOT, 'art', 'farmer_gear', 'held_drawn.png'))
    json.dump(meta, open(os.path.join(ROOT, 'art', 'farmer_gear', 'held_drawn.json'), 'w'))
    print(list(K))
