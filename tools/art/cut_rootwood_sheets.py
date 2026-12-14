"""Map sprites for the Rootwood Fablemon, cut from the user's ChatGPT animation sheets (4 Dec 2026).
Source (art/fablemon/source/sheets/<name>.png): 8 x 8 frames, about 157 px a frame, soft-edged, on a see-through or white ground.
Two rows for each direction, in the order front, left, right, back:
  first row   idle (4 frames), walk (4 frames)
  second row  attack (4 frames), then flinching and fainting (4 frames)
The whole sheet is reduced in one go, so every frame shares one pixel grid and one short palette: each game pixel takes the average of
its block, near-black becomes the slate outline #3A3A50, the silhouette gets the outline, specks are dropped. The whites of the eyes
are kept: each eye's glint is found in the full-size picture and becomes one white pixel in that place. Each frame is then stood on the feet line (they drift in
the source) and keeps its own sideways position, so lunges survive.
Game sheet (art/fablemon/<name>_sheet.png): 40 px cells, feet on y = 37, 4 columns x 14 rows:
  rows 0-3 walk down/left/right/up · rows 4-7 attack · row 8 hit (2) · row 9 faint (4) · rows 10-13 idle
Usage: python3 tools/art/cut_rootwood_sheets.py [name ...]"""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC, OUT = os.path.join(ROOT, 'art', 'fablemon', 'source', 'sheets'), os.path.join(ROOT, 'art', 'fablemon')
N, CELL, FEET, SLATE = 8, 40, 37, (0x3A, 0x3A, 0x50)   # 40 px cells put a creature at about 28 px tall, like the game's other base forms beside the 22 px farmer
NCOL = { 'otterg': 28, 'treantg': 28, 'foxg': 28, 'flintburrow': 28, 'oakwhisk': 28, 'riverlance': 28, 'briarhart': 28, 'cindermander': 28, 'voltdrum': 28, 'barkboar': 28, 'gloamwing': 28, 'mistpounce': 28, 'geodestag': 28, 'cragbadger': 16, 'acorrel': 28, 'brookdart': 24, 'fernhart': 24, 'sootander': 24, 'joltpick': 32, 'timberusk': 28, 'duskowl': 28, 'whisperlynx': 28, 'quartzstag': 32, 'flickit': 24, 'skimble': 24, 'knellum': 28, 'murkheron': 36, **{ n: 28 for n in ('lilyshell', 'croakle', 'snapjaw', 'eelspark', 'glimmerfly', 'skimwing', 'murkheron', 'bogwhisk') } }   # the Sunken Hollows eight (10 Dec 2026)
# A creature that is nearly all one hue (Quartzstag's purples) loses its one different colour (its peach face) in the plain palette cut;
# a few rounds of refining the palette keep it.
KMEANS = { 'murkheron': 4, 'quartzstag': 4, 'skimble': 4, 'knellum': 4 }
# Where ChatGPT drew a row facing the wrong way: (source row, column) -> (row, column, mirrored) to use instead.
# Brookdart: its "left attack" row faces right (mirrored here), and its "back attack" row is a side view (the back walk frames stand in).
# Sootander: the last attack frame of each direction has fire sparks stuck to its mouth (an effect); the open-mouth frame before stands in.
# Joltpick: the right-facing dive has a bolt stuck fast to its beak; the left-facing dive, mirrored, stands in.
# Duskowl: its "left" rows face right and its "right" rows face left, so the two pairs change places.
# Whisperlynx: the same left/right mix-up as Duskowl; the frames wrapped in a wind swirl use the pounce-ready frame beside them.
# Quartzstag (sheet regridded first by tools/art/regrid_sheet.py): the side frames wrapped in a crystal swirl use the frame after them.
# Skimble (regridded first): the front throw has the stone and its splash joined to the body; the wind-up before it stands in.
# Knellum (regridded first): only its front idle and attack are drawn, so standing still or attacking it faces the front whichever way it was going.
SWAP = { **{ n: { (r, 2): (r, 1, False) for r in (1, 3, 5, 7) } for n in ('otterg', 'riverlance', 'cindermander') },   # the water jet or fire breath fired in the third attack frame: the wind-up before it is held instead
         'mistpounce': { k: v for r in (1, 3, 5, 7) for k, v in (((r, 1), (r, 0, False)), ((r, 2), (r, 3, False))) },   # wind swirls round its feet in the middle attack frames: the crouch and the pounce stand in
         'knellum': { **{ (r, c): (r % 2, c, False) for r in (2, 3, 4, 5) for c in range(4) }, **{ (7, c): (1, c, False) for c in range(4, 8) } },   # no back faint is drawn: the front's
         'skimble': { (1, 3): (1, 2, False) },
         'quartzstag': { (3, 2): (3, 3, False), (5, 2): (5, 3, False) },
         'whisperlynx': { **{ (r, c): (r + 2, c, False) for r in (2, 3) for c in range(8) }, **{ (r, c): (r - 2, c, False) for r in (4, 5) for c in range(8) },
                           (1, 2): (1, 1, False), (1, 3): (1, 1, False), (3, 2): (5, 1, False), (3, 3): (5, 1, False), (5, 2): (3, 1, False), (5, 3): (3, 1, False) },
         'duskowl': { **{ (r, c): (r + 2, c, False) for r in (2, 3) for c in range(8) }, **{ (r, c): (r - 2, c, False) for r in (4, 5) for c in range(8) },
                       (1, 2): (1, 1, False), (1, 3): (1, 1, False), (3, 3): (5, 2, False), (5, 3): (3, 2, False) },   # and the frames with a magic orb stuck to the body use the wings-spread frame beside them
         'joltpick': { (5, 2): (3, 2, True) },
         'sootander': { (1, 3): (1, 1, False), (3, 3): (3, 1, False), (5, 3): (5, 1, False) },
         'brookdart': { **{ (3, c): (3, c, True) for c in range(4) }, **{ (7, c): (6, 4 + c, False) for c in range(4) } },
         # the Sunken Hollows eight (10 Dec 2026): Murkheron's left attack row was drawn facing right, so it is mirrored (the pack's notes say so)
         'murkheron': { (3, c): (3, c, True) for c in range(4) },
         'lilyshell': { (r, 2): (r, 1, False) for r in (1, 3, 5) }, 'eelspark': { (1, 2): (1, 1, False), (7, 2): (7, 1, False) },   # a wave or bolt stuck to the body
         }
DARK = { 'sootander': 60, 'cindermander': 60 }    # how dark a colour must be to become the slate outline (85 as a rule; lower for a creature whose body is itself very dark)
LOOSE = { 'otterg': (1200, 4), 'treantg': (1200, 4), 'foxg': (1200, 4), 'flintburrow': (1200, 4), 'oakwhisk': (1200, 4), 'riverlance': (1200, 4), 'briarhart': (1200, 4), 'cindermander': (1200, 4), 'voltdrum': (1200, 4), 'barkboar': (1200, 4), 'gloamwing': (1200, 4), 'mistpounce': (1200, 4), 'geodestag': (1200, 4), 'sootander': (1200, 5), 'joltpick': (1200, 3), 'timberusk': (1200, 4), 'duskowl': (1200, 4), 'whisperlynx': (1200, 4), 'quartzstag': (1200, 4), 'skimble': (1200, 4), **{ n: (1200, 4) for n in ('lilyshell', 'croakle', 'snapjaw', 'eelspark', 'glimmerfly', 'skimwing', 'murkheron', 'bogwhisk') } }  # (size, grow): drop loose bits smaller than this many source pixels before reducing (breath, sparks: effects the game draws itself); a smaller grow also trims thin bolts stuck to the body
# Bolts and bursts stuck to the creature in a frame: in these source frames (row, column) bright yellow in the lowest part of the frame's art is rubbed out before reducing.
BOLT = { 'joltpick': [(1, 2), (3, 2)] }
CELLS = { 'flickit': 32, 'otterg': 48, 'treantg': 48, 'foxg': 48, 'flintburrow': 48, 'oakwhisk': 48, 'riverlance': 48, 'briarhart': 48, 'cindermander': 48, 'voltdrum': 48, 'barkboar': 48, 'gloamwing': 48, 'mistpounce': 48, 'geodestag': 48 }   # Flickit fills its frames, so a 32 px cell brings it to about 27 px tall, beside the Rootwood ten   # a slight creature drawn small in its frame gets a bigger cell, so its face keeps enough pixels (feet line = cell - 3)
EYES = { 'glimmerfly': (0, 0) }   # Glimmerfly's eyes are shut, smiling arcs in every frame (no white by design)   # name: (front, side) eyes showing, where the automatic finder should look for other than the usual (2, 1)
# Eyes followed by sight. Where the automatic finder puts eyes in the wrong place (slanted eyes under a brow, green eyes, small soft
# pictures), give each eye's spot once: its middle in the FIRST frame of that direction's idle row, in source pixels from the frame's
# top-left (0 front, 1 left, 2 right). The tool then finds that same little picture of the eye in every other frame of the direction,
# so the eye is drawn exactly where the artist drew it, frame by frame, and is left alone where it is shut or hidden.
# name: (half-size of the eye picture, { direction: [(x, y), ...] }, eye shape[, { (source row, column): [(x, y), ...] } the same eyes in other frames where they are drawn differently]). Shapes: 'dot' one white pixel over a dark one;
# 'block' a 2 x 2 dark eye with the white in its upper outer corner; 'iris' a 2 x 2 coloured eye: its own colour on the outer side, a white glint over a dark pupil on the side nearer the beak; ('mini', size) the eye itself, shrunk: the size-pixel square of the picture around the eye is reduced on its own, lined up on the eye, so each game pixel holds its share of the eye (a quarter of it in a 2 x 2) instead of one flat stamp: it takes the colour that fills most of its share, and the glint keeps a pixel of its own (a third item, { (direction, eye): { (row, column): 'W' glint, 'K' pupil or 'O' the eye's own colour } }, sets pixels by hand when the picture's own aren't clear). The little eye is made once per direction and reused in every frame. Best for a coloured eye on a small sprite; 'lid' a sleepy eye with no white: three pixels of its own colour under a dark lid.
GLOW_Y, GLOW_O = (252, 196, 64), (238, 128, 40)   # Knellum's glowing eyes, from the picture
LYNX_GREEN = (64, 160, 84)   # Whisperlynx's iris, taken from the middle of the eye in the picture (the automatic pick came out pale mint)
EYE_SRC = { 'brookdart': (9, { 0: [(70, 94), (100, 95)], 1: [(61, 84)], 2: [(120, 66)] }, 'dot'),
            'fernhart': (6, { 0: [(53, 69), (75, 69)], 1: [(42, 63)], 2: [(87, 62)] }, ('mini', 8, { (0, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): 'O' }, (0, 1): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): 'O' },
                                                                                                  (1, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): 'O' }, (2, 0): { (0, 0): 'K', (0, 1): 'W', (1, 0): 'O', (1, 1): 'K' } })),
            'sootander': (8, { 0: [(57, 123), (98, 123)], 1: [(60, 116)], 2: [(108, 115)] }, 'lid'),
            'joltpick': (8, { 0: [(64, 84), (93, 84)], 1: [(53, 73)], 2: [(104, 71)] }, ('mini', 12, { (0, 0): { (1, 1): 'W', (2, 1): 'K' }, (0, 1): { (1, 1): 'W', (2, 1): 'K', (2, 0): 'O', (1, 0): 'O', (1, 2): 'O', (2, 2): 'O' },
                                                                                                    (1, 0): { (1, 0): 'W', (2, 0): 'K' }, (2, 0): { (1, 2): 'W', (2, 2): 'K', (1, 0): 'O', (1, 1): 'O', (2, 0): 'O', (2, 1): 'O' } })),
            'timberusk': (8, { 0: [(64, 99), (100, 98)], 1: [(45, 85)], 2: [(115, 80)] }, ('mini', 8, { (0, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): 'K' }, (0, 1): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): 'K' },
                                                                                                   (1, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): 'K' }, (2, 0): { (0, 0): 'K', (0, 1): 'W', (1, 0): 'K', (1, 1): 'K' } }),
                          { (0, 4): [(65, 100), (104, 100)], (2, 4): [(47, 83)] }),
            'duskowl': (9, { 0: [(75, 80), (113, 80)], 1: [(125, 65)], 2: [(58, 65)] }, ('mini', 12, { (0, 0): { (1, 0): 'O', (1, 1): 'W', (1, 2): 'O', (2, 0): 'O', (2, 1): 'K', (2, 2): 'O' }, (0, 1): { (1, 0): 'O', (1, 1): 'W', (1, 2): 'O', (2, 0): 'O', (2, 1): 'K', (2, 2): 'O' },
                                                                                                  (1, 0): { (1, 0): 'O', (1, 1): 'O', (1, 2): 'W', (2, 0): 'O', (2, 1): 'O', (2, 2): 'K' }, (2, 0): { (1, 0): 'W', (1, 1): 'O', (1, 2): 'O', (2, 0): 'K', (2, 1): 'O', (2, 2): 'O' } }),
                        { (0, 4): [(70, 81), (107, 84)] }),
            'whisperlynx': (8, { 0: [(71, 99), (99, 99)], 1: [(134, 65)], 2: [(34, 65)] }, ('mini', 12, { (0, 0): { (1, 0): LYNX_GREEN, (1, 1): 'W', (1, 2): LYNX_GREEN, (2, 0): LYNX_GREEN, (2, 1): 'K', (2, 2): LYNX_GREEN }, (0, 1): { (1, 0): LYNX_GREEN, (1, 1): 'W', (1, 2): LYNX_GREEN, (2, 0): LYNX_GREEN, (2, 1): 'K', (2, 2): LYNX_GREEN },
                                                                                                     (1, 0): { (1, 0): LYNX_GREEN, (1, 1): LYNX_GREEN, (1, 2): 'W', (2, 0): LYNX_GREEN, (2, 1): LYNX_GREEN, (2, 2): 'K' }, (2, 0): { (1, 0): 'W', (1, 1): LYNX_GREEN, (1, 2): LYNX_GREEN, (2, 0): 'K', (2, 1): LYNX_GREEN, (2, 2): LYNX_GREEN } })),
            'quartzstag': (7, { 0: [(97, 111), (126, 110)], 1: [(68, 123)], 2: [(153, 103)] }, 'dot'),
            # Flickit (the starter, redrawn on the same kind of sheet, 4 Dec 2026): happy shut eyes, each an arch three pixels wide
            'flickit': (10, { 0: [(61, 86), (97, 86)], 1: [(38, 69)], 2: [(121, 61)] }, ('mini', 16, { (0, 0): { (1, 1): 'K', (2, 0): 'K', (2, 2): 'K', (1, 0): 'O', (1, 2): 'O', (2, 1): 'O' }, (0, 1): { (1, 1): 'K', (2, 0): 'K', (2, 2): 'K', (1, 0): 'O', (1, 2): 'O', (2, 1): 'O' }, (1, 0): { (1, 1): 'K', (2, 0): 'K', (2, 2): 'K', (1, 0): 'O', (1, 2): 'O', (2, 1): 'O' }, (2, 0): { (1, 1): 'K', (2, 0): 'K', (2, 2): 'K', (1, 0): 'O', (1, 2): 'O', (2, 1): 'O' } })),
            'skimble': (7, { 0: [(83, 86), (111, 86)], 1: [(68, 87)], 2: [(119, 86)] }, 'dot'),
            # Knellum: two glowing slits in a dark hollow. Each is a bar of light three pixels wide, brightest at its outer end
            'knellum': (8, { 0: [(86, 98), (110, 97)], 1: [(80, 102)], 2: [(106, 102)] }, ('mini', 14, { (0, 0): { (0, 0): 'K', (0, 1): 'K', (0, 2): 'K', (2, 0): 'K', (2, 1): 'K', (2, 2): 'K', (1, 0): GLOW_Y, (1, 1): GLOW_Y, (1, 2): GLOW_O }, (0, 1): { (0, 0): 'K', (0, 1): 'K', (0, 2): 'K', (2, 0): 'K', (2, 1): 'K', (2, 2): 'K', (1, 0): GLOW_O, (1, 1): GLOW_Y, (1, 2): GLOW_Y },
                                                                                              (1, 0): { (0, 0): 'K', (0, 1): 'K', (0, 2): 'K', (2, 0): 'K', (2, 1): 'K', (2, 2): 'K', (1, 0): GLOW_Y, (1, 1): GLOW_Y, (1, 2): 'K' }, (2, 0): { (0, 0): 'K', (0, 1): 'K', (0, 2): 'K', (2, 0): 'K', (2, 1): 'K', (2, 2): 'K', (1, 0): 'K', (1, 1): GLOW_Y, (1, 2): GLOW_Y } })) }

# The grown forms (level 20, the developer's ChatGPT sheets of 8 Dec 2026, 48 px cells): eye spots in each direction's first idle frame.
# otterg, treantg and foxg are the three starters' grown forms (Skimble, Knellum, Flickit), named here for now until the developer names them.
OWL_Y = (242, 200, 58)   # Gloamwing's yellow eyes, as in the concept picture
STEADY_NEW = ['otterg', 'treantg', 'foxg', 'flintburrow', 'oakwhisk', 'riverlance', 'briarhart', 'cindermander', 'voltdrum', 'barkboar', 'gloamwing', 'mistpounce', 'geodestag']
EYE_SRC.update({
  'otterg': (7, { 0: [(61, 60), (85, 59)], 1: [(51, 55)], 2: [(111, 55)] }, 'dot'),
  'treantg': (8, { 0: [(69, 62), (89, 62)], 1: [(62, 61)], 2: [(101, 59)] }, ('mini', 10, { (0, 0): { (0, 0): 'K', (0, 1): 'K', (0, 2): 'K', (2, 0): 'K', (2, 1): 'K', (2, 2): 'K', (1, 0): GLOW_Y, (1, 1): GLOW_Y, (1, 2): GLOW_O }, (0, 1): { (0, 0): 'K', (0, 1): 'K', (0, 2): 'K', (2, 0): 'K', (2, 1): 'K', (2, 2): 'K', (1, 0): GLOW_O, (1, 1): GLOW_Y, (1, 2): GLOW_Y },
      (1, 0): { (0, 0): 'K', (0, 1): 'K', (0, 2): 'K', (2, 0): 'K', (2, 1): 'K', (2, 2): 'K', (1, 0): GLOW_Y, (1, 1): GLOW_Y, (1, 2): 'K' }, (2, 0): { (0, 0): 'K', (0, 1): 'K', (0, 2): 'K', (2, 0): 'K', (2, 1): 'K', (2, 2): 'K', (1, 0): 'K', (1, 1): GLOW_Y, (1, 2): GLOW_Y } })),   # glowing eyes in a dark hollow, like Knellum's
  'foxg': (8, { 0: [(66, 72), (88, 72)], 1: [(43, 72)], 2: [(115, 56)] }, ('mini', 7, { (0, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): 'O' }, (0, 1): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): 'O' },
      (1, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): 'O' }, (2, 0): { (0, 0): 'K', (0, 1): 'W', (1, 0): 'O', (1, 1): 'K' } })),
  'flintburrow': (7, { 0: [(72, 67), (100, 67)], 1: [(41, 63)], 2: [(120, 63)] }, 'dot'),
  'oakwhisk': (7, { 0: [(86, 69), (105, 69)], 1: [(40, 67)], 2: [(117, 66)] }, ('mini', 7, { (0, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (150, 190, 60) }, (0, 1): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (150, 190, 60) }, (1, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (150, 190, 60) }, (2, 0): { (0, 0): 'K', (0, 1): 'W', (1, 0): (150, 190, 60), (1, 1): 'K' } })),
  'riverlance': (6, { 0: [(77, 66), (95, 66)], 1: [(68, 50)], 2: [(99, 50)] }, 'dot'),
  'briarhart': (6, { 0: [(84, 71), (95, 71)], 1: [(50, 55)], 2: [(119, 51)] }, ('mini', 7, { (0, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (120, 150, 70) }, (0, 1): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (120, 150, 70) }, (1, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (120, 150, 70) }, (2, 0): { (0, 0): 'K', (0, 1): 'W', (1, 0): (120, 150, 70), (1, 1): 'K' } })),
  'cindermander': (7, { 0: [(64, 99), (93, 99)], 1: [(45, 88)], 2: [(119, 85)] }, ('mini', 7, { (0, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (242, 200, 58) }, (0, 1): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (242, 200, 58) }, (1, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (242, 200, 58) }, (2, 0): { (0, 0): 'K', (0, 1): 'W', (1, 0): (242, 200, 58), (1, 1): 'K' } })),
  'voltdrum': (7, { 0: [(94, 66), (111, 67)], 1: [(55, 58)], 2: [(120, 55)] }, ('mini', 7, { (0, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (242, 200, 58) }, (0, 1): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (242, 200, 58) }, (1, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (242, 200, 58) }, (2, 0): { (0, 0): 'K', (0, 1): 'W', (1, 0): (242, 200, 58), (1, 1): 'K' } })),
  'barkboar': (8, { 0: [(78, 96), (104, 96)], 1: [(53, 77)], 2: [(113, 77)] }, ('mini', 7, { (0, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (242, 200, 58) }, (0, 1): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (242, 200, 58) }, (1, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (242, 200, 58) }, (2, 0): { (0, 0): 'K', (0, 1): 'W', (1, 0): (242, 200, 58), (1, 1): 'K' } })),
  'gloamwing': (8, { 0: [(82, 58), (101, 58)], 1: [(54, 59)], 2: [(107, 58)] }, ('mini', 10, { (0, 0): { (0, 0): 'W', (0, 1): OWL_Y, (0, 2): OWL_Y, (1, 0): OWL_Y, (1, 1): 'K', (1, 2): OWL_Y, (2, 0): OWL_Y, (2, 1): OWL_Y, (2, 2): OWL_Y }, (0, 1): { (0, 0): OWL_Y, (0, 1): OWL_Y, (0, 2): 'W', (1, 0): OWL_Y, (1, 1): 'K', (1, 2): OWL_Y, (2, 0): OWL_Y, (2, 1): OWL_Y, (2, 2): OWL_Y }, (1, 0): { (0, 0): 'W', (0, 1): OWL_Y, (0, 2): OWL_Y, (1, 0): OWL_Y, (1, 1): 'K', (1, 2): OWL_Y, (2, 0): OWL_Y, (2, 1): OWL_Y, (2, 2): OWL_Y }, (2, 0): { (0, 0): OWL_Y, (0, 1): OWL_Y, (0, 2): 'W', (1, 0): OWL_Y, (1, 1): 'K', (1, 2): OWL_Y, (2, 0): OWL_Y, (2, 1): OWL_Y, (2, 2): OWL_Y } })),   # round yellow owl eyes with a dark middle
  'mistpounce': (8, { 0: [(100, 98), (124, 98)], 1: [(60, 72)], 2: [(143, 51)] }, ('mini', 10, { (0, 0): { (1, 0): LYNX_GREEN, (1, 1): 'W', (1, 2): LYNX_GREEN, (2, 0): LYNX_GREEN, (2, 1): 'K', (2, 2): LYNX_GREEN }, (0, 1): { (1, 0): LYNX_GREEN, (1, 1): 'W', (1, 2): LYNX_GREEN, (2, 0): LYNX_GREEN, (2, 1): 'K', (2, 2): LYNX_GREEN }, (1, 0): { (1, 0): LYNX_GREEN, (1, 1): LYNX_GREEN, (1, 2): 'W', (2, 0): LYNX_GREEN, (2, 1): LYNX_GREEN, (2, 2): 'K' }, (2, 0): { (1, 0): 'W', (1, 1): LYNX_GREEN, (1, 2): LYNX_GREEN, (2, 0): 'K', (2, 1): LYNX_GREEN, (2, 2): LYNX_GREEN } })),
  'geodestag': (6, { 0: [(77, 99), (98, 100)], 1: [(45, 86)], 2: [(113, 77)] }, ('mini', 7, { (0, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (224, 128, 224) }, (0, 1): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (224, 128, 224) }, (1, 0): { (0, 0): 'W', (0, 1): 'K', (1, 0): 'K', (1, 1): (224, 128, 224) }, (2, 0): { (0, 0): 'K', (0, 1): 'W', (1, 0): (224, 128, 224), (1, 1): 'K' } })),
})
# the Sunken Hollows eight (10 Dec 2026): Skimwing's big green eyes and Murkheron's sulky half-shut yellow ones are lost in the plain reduction
SKIM_G, HERON_Y = (84, 176, 70), (226, 196, 92)
EYE_SRC.update({
  'skimwing': (8, { 0: [(68, 107), (102, 107)], 1: [(49, 98)], 2: [(110, 93)] }, ('mini', 12, { (0, 0): { (0, 0): SKIM_G, (0, 1): SKIM_G, (0, 2): SKIM_G, (1, 0): SKIM_G, (1, 1): 'K', (1, 2): 'W', (2, 0): SKIM_G, (2, 1): SKIM_G, (2, 2): SKIM_G },
      (0, 1): { (0, 0): SKIM_G, (0, 1): SKIM_G, (0, 2): SKIM_G, (1, 0): 'W', (1, 1): 'K', (1, 2): SKIM_G, (2, 0): SKIM_G, (2, 1): SKIM_G, (2, 2): SKIM_G },
      (1, 0): { (0, 0): SKIM_G, (0, 1): 'W', (0, 2): SKIM_G, (1, 0): SKIM_G, (1, 1): 'K', (1, 2): SKIM_G, (2, 0): SKIM_G, (2, 1): SKIM_G, (2, 2): SKIM_G },
      (2, 0): { (0, 0): SKIM_G, (0, 1): 'W', (0, 2): SKIM_G, (1, 0): SKIM_G, (1, 1): 'K', (1, 2): SKIM_G, (2, 0): SKIM_G, (2, 1): SKIM_G, (2, 2): SKIM_G } })),
  'murkheron': (6, { 0: [(102, 57), (125, 57)], 1: [(82, 43)], 2: [(101, 38)] }, ('mini', 7, { (0, 0): { (0, 0): 'K', (0, 1): 'K', (1, 0): HERON_Y, (1, 1): 'K' }, (0, 1): { (0, 0): 'K', (0, 1): 'K', (1, 0): 'K', (1, 1): HERON_Y },
      (1, 0): { (0, 0): 'K', (0, 1): 'K', (1, 0): 'K', (1, 1): HERON_Y }, (2, 0): { (0, 0): 'K', (0, 1): 'K', (1, 0): HERON_Y, (1, 1): 'K' } })),   # a heavy lid over a yellow eye, the pupil towards the beak
})
CROAK_O = (236, 140, 40)
EYE_SRC['croakle'] = (9, { 0: [(74, 60), (128, 60)], 1: [(72, 60)], 2: [(105, 55)] }, ('mini', 12, { k: { (0, 0): CROAK_O, (0, 1): CROAK_O, (0, 2): CROAK_O, (1, 0): CROAK_O, (1, 1): 'K', (1, 2): CROAK_O, (2, 0): CROAK_O, (2, 1): CROAK_O, (2, 2): CROAK_O, w: 'W' }
    for k, w in (((0, 0), (0, 1)), ((0, 1), (0, 1)), ((1, 0), (0, 1)), ((2, 0), (0, 1))) }))   # Croakle's big orange eyes on top of its head (the finder took a spot on its side for the eye)
SNAP_Y = (236, 196, 44)
def _yeye(gl): e = { (j, i): SNAP_Y for j in range(3) for i in range(3) }; e[1, 1] = 'K'; e[gl] = 'W'; return e
EYE_SRC['snapjaw'] = (8, { 0: [(60, 72), (107, 72)], 1: [(64, 60)], 2: [(100, 55)] }, ('mini', 10, { (0, 0): _yeye((0, 2)), (0, 1): _yeye((0, 0)), (1, 0): _yeye((0, 0)), (2, 0): _yeye((0, 2)) }), { (1, 0): [(50, 65), (97, 65)] })   # Snapjaw's yellow eyes (the finder lost one in some attack frames)
STEADY_NEW += ['skimwing', 'murkheron', 'croakle', 'snapjaw']
STEADY = set(STEADY_NEW) | {'duskowl', 'joltpick', 'timberusk', 'whisperlynx'}   # 10 Dec 2026, the developer: "a few of their eyes aren't in the right places": these lost an eye in some frames
STEADY_SKIP = { 'duskowl': {(0, 2), (0, 3)}, 'croakle': {(0, 2), (2, 2), (4, 2)}, 'snapjaw': {(0, 2), (2, 2), (4, 2)} }   # source cells drawn as a blink: no eye is added there   # these hold their eyes in place (steady(), below)

# ---- the grown forms from the developer's Bloom_Artwork.zip (14 Dec 2026): level 20 at a 48 px cell, level 40 at 56 (feet 3 px above the bottom) ----
G20 = ['lotushell', 'ridgejaw', 'reedwhisk', 'dusquill', 'lamplume', 'flarekit', 'rillter', 'boughbell']   # the Hollows five's and the starters' level 20 forms
G40 = ['reefbloom', 'cragjaw', 'fencrest', 'nightplume', 'beaconmoth', 'pyrevixen', 'crestide', 'elderchime', 'canopyrr', 'ironroot', 'torrentwing', 'thunderknock', 'elderhart']
CELLS.update({ **{ n: 48 for n in G20 }, **{ n: 56 for n in G40 } })
NCOL.update({ n: 28 for n in G20 + G40 })
LOOSE.update({ n: (1200, 4) for n in G20 + G40 })   # acorns, seed balls and sweat marks drawn apart from the body are dropped
SWAP.update({ **{ n: { (r, c): (r, 1, False) for r in (1, 3, 5, 7) for c in (2, 3) } for n in ('rillter', 'crestide') },   # water swirls round the body in the middle attack frames: the wind-up stands in
              'torrentwing': { (r, 2): (r, 1, False) for r in (1, 3, 5, 7) },
              'ironroot': { (2, 4): (2, 5, False), (3, 1): (3, 0, False), (5, 1): (5, 0, False) },   # drawn across the grid line, so the cut lost them: a neighbouring frame stands in
              'nightplume': { (7, 1): (7, 0, False) }, 'thunderknock': { (5, 2): (5, 1, False) } })
EYES.update({ n: (0, 0) for n in ('flarekit', 'pyrevixen', 'lamplume', 'beaconmoth', 'boughbell', 'elderchime') })
EYE_SRC.update({ 'reedwhisk': (8, { 0: [(65, 65), (91, 65)], 1: [(33, 58)], 2: [(122, 57)] }, 'dot'),   # the finder lost these in the leafy faces: each eye's middle in the first idle frame
                 'torrentwing': (8, { 0: [(66, 62), (86, 61)], 1: [(52, 42)], 2: [(105, 42)] }, 'dot'),
                 'thunderknock': (8, { 0: [(85, 64), (104, 64)], 1: [(52, 57)], 2: [(135, 57)] }, 'iris') })
STEADY |= {'reedwhisk', 'torrentwing', 'thunderknock'}   # eyes shut in a smile (the foxes and moths) or glowing slits (Boughbell), no white by design   # the water jet fired in the third attack frame: the wind-up is held
def follow(name):
    import cv2
    R, E, shape = EYE_SRC[name][:3]; more = EYE_SRC[name][3] if len(EYE_SRC[name]) > 3 else {}; im = Image.open(os.path.join(SRC, name + '.png')).convert('RGBA'); bg = Image.new('RGBA', im.size, (83, 166, 93, 255)); bg.alpha_composite(im)
    g = np.asarray(bg.convert('RGB')).copy(); cw = im.width / N; out = []
    for d, L in E.items():
        for r, cols in ((2 * d, range(N)), (2 * d + 1, range(4))):
            for c in cols:
                cy, cx = int(r * cw), int(c * cw); cell = g[cy:int((r + 1) * cw), cx:int((c + 1) * cw)]; got = []
                for k_, (ex, ey) in enumerate(L):
                    best = (0, 0, 0, False)   # the eye as drawn in the first idle frame, and in any other frames given (an eye drawn differently when walking)
                    refs = [(2 * d, 0, ex, ey)] + [(rr, cc, *pts[k_]) for (rr, cc), pts in more.items() if rr // 2 == d]
                    for rr, cc, ex, ey in refs:
                      T = g[int(rr * cw) + ey - R:int(rr * cw) + ey + R + 1, int(cc * cw) + ex - R:int(cc * cw) + ex + R + 1]
                      for flip in ((False, True) if d else (False,)):   # a side row drawn the wrong way round still has the same eye, mirrored
                        m = cv2.matchTemplate(cell, np.ascontiguousarray(T[:, ::-1] if flip else T), cv2.TM_CCOEFF_NORMED); _, sc, _, loc = cv2.minMaxLoc(m)
                        if sc > best[0]: best = (sc, loc[0] + R, loc[1] + R, flip)
                    if best[0] >= .68 and all(abs(best[1] - q[1]) > R for q in got): got.append(best)
                for k, (_, x, y, flip) in enumerate(got if len(got) == len(L) else []):
                    P = g[cy + y - R:cy + y + R + 1, cx + x - R:cx + x + R + 1].reshape(-1, 3).astype(int); vivid = P[np.argsort(np.minimum(P[:, 0], P[:, 1]) - P[:, 2])[-9:]]   # the eye's own colour: its most vivid pixels
                    own = tuple(int(v) for v in (np.median(vivid, 0) if shape == 'iris' else np.median(g[cy + y - 1:cy + y + 2, cx + x - 1:cx + x + 2].reshape(-1, 3), 0)))
                    out.append((cx + x, cy + y, d, flip, own, k))   # all of a direction's eyes or none: never a one-eyed face
    if name in STEADY: out = steady(name, out, im, g)
    return out, shape, im.width / (CELL * N), g
# Eyes held in place (8 Dec 2026, the grown forms; the developer: "Make sure all the eyes are fixed"). In the idle and walk frames of each
# direction an eye sits where it usually sits on the face, measured from the top-left of the creature itself (its biggest piece, so loose
# effects don't move it): the middle value over the frames where it was found. A find more than STEADY_TOL source pixels from that place
# was a mistake (an ear, a glint on the forehead) and goes back to the usual place; a frame where an eye wasn't found gets it there too.
# Attack frames keep only finds near the usual place, and fainting frames have none (eyes shut).
STEADY_TOL = 9
ATK_TOL = { 'snapjaw': 24, 'skimwing': 24, 'murkheron': 24, 'croakle': 24 }   # a creature that lunges low in its attack: its eyes there are further from where they sit when it stands (they are matched against the attack's own eyes, EYE_SRC's fourth item)
def steady(name, out, im, g):
    a = np.asarray(im)[..., 3] >= 128; cw = im.width / N; box = {}
    def bb(r, c):
        if (r, c) not in box:
            sl = (slice(int(r * cw), int((r + 1) * cw)), slice(int(c * cw), int((c + 1) * cw))); lab, n = ndimage.label(a[sl])
            if not n: box[r, c] = None
            else:
                k = 1 + int(np.argmax(ndimage.sum(lab > 0, lab, range(1, n + 1)))); ys, xs = np.where(lab == k); box[r, c] = (int(c * cw) + xs.min(), int(r * cw) + ys.min())
        return box[r, c]
    E = EYE_SRC[name][1]; rel = {}; keep = []
    for X, Y, d, flip, own, k in out:
        r, c = int(Y // cw), int(X // cw); b = bb(r, c)
        if b: rel.setdefault((d, k), []).append(((r, c), X - b[0], Y - b[1], flip, own))
    usual = {}
    for (d, k), L in rel.items():
        walk = [q for q in L if q[0][0] == 2 * d]
        if walk: usual[d, k] = (float(np.median([q[1] for q in walk])), float(np.median([q[2] for q in walk])), walk[0][3], walk[0][4])
    res = []
    for d, L in E.items():
        for k in range(len(L)):
            if (d, k) not in usual: continue
            ux, uy, uf, uo = usual[d, k]; found = { q[0]: q for q in rel.get((d, k), []) }
            for c in range(N):   # idle and walk: always, at the usual place unless found close to it
                b = bb(2 * d, c)
                if not b or (2 * d, c) in STEADY_SKIP.get(name, ()): continue
                q = found.get((2 * d, c)); x, y = (q[1], q[2]) if q and abs(q[1] - ux) <= STEADY_TOL and abs(q[2] - uy) <= STEADY_TOL else (ux, uy)
                res.append((b[0] + x, b[1] + y, d, uf, uo, k))
            for c in range(4):   # attack: only a find near the usual place
                q = found.get((2 * d + 1, c)); b = bb(2 * d + 1, c)
                tol = ATK_TOL.get(name, STEADY_TOL)
                if q and b and abs(q[1] - ux) <= tol and abs(q[2] - uy) <= tol: res.append((b[0] + q[1], b[1] + q[2], d, q[3], q[4], k))
    return res
def mini(g, X, Y, n, f, glint=None):
    h = n * f / 2; P = g[int(round(Y - h)):int(round(Y + h)), int(round(X - h)):int(round(X + h))]; q = Image.fromarray(P).quantize(4, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    idx = np.asarray(q); pal = np.array(q.getpalette()[:12]).reshape(4, 3); m = np.zeros((n, n, 3)); best = (0, None); ed = np.linspace(0, P.shape[0], n + 1).round().astype(int)
    for j in range(n):
        for i in range(n):   # each game pixel takes the colour that fills most of its share of the eye: crisp, not a muddy average
            blk = idx[ed[j]:ed[j + 1], ed[i]:ed[i + 1]].ravel(); m[j, i] = pal[np.bincount(blk, minlength=4).argmax()]
            wh = (P[ed[j]:ed[j + 1], ed[i]:ed[i + 1]].min(2) > 200).mean()
            if wh > best[0]: best = (wh, (j, i))
    m[m.max(2) < 85] = SLATE
    if glint:   # pixels set by hand: 'W' the white glint, 'K' the dark pupil, 'O' the eye's own most vivid colour
        F = P.reshape(-1, 3).astype(int); F = F[F.max(1) > 70]; own = np.median(F[np.argsort(F.max(1) - F.min(1))[-max(3, len(F) // 8):]], 0)
        for cell, code in glint.items(): m[cell] = code if isinstance(code, tuple) else { 'W': (0xF8, 0xF8, 0xF8), 'K': SLATE, 'O': own }[code]   # or a colour given outright
    elif best[0] >= .1: m[best[1]] = (0xF8, 0xF8, 0xF8)   # the glint keeps its own pixel
    return m
def stamp(red, name):
    eyes, shape, f, g = follow(name); px = red.load(); W, K = (0xF8, 0xF8, 0xF8, 255), SLATE + (255,); done = 0; minis = {}
    for X, Y, d, flip, own, k in eyes:
        if shape[0] == 'mini':   # made once from the first idle frame of the direction and reused, so the eye is identical in every frame
            n = max(2, int(round(shape[1] / f))); x, y = int(round(X / f - n / 2)), int(round(Y / f - n / 2))
            if (d, k) not in minis: ex, ey = EYE_SRC[name][1][d][k]; minis[d, k] = mini(g, ex, int(2 * d * g.shape[1] / N) + ey, n, f, (shape[2] if len(shape) > 2 else {}).get((d, k)))
            m = minis[d, k][:, ::-1] if flip else minis[d, k]
            dots = [(x + i, y + j, tuple(int(v) for v in m[j, i]) + (255,)) for j in range(n) for i in range(n)]
        elif shape == 'iris':
            x, y = int(round(X / f)) - 1, int(round(Y / f)) - 1; pc = (1 - k if d == 0 else (0 if d == 1 else 1)); pc = 1 - pc if flip else pc
            dots = [(x + pc, y, W), (x + pc, y + 1, K), (x + 1 - pc, y, own + (255,)), (x + 1 - pc, y + 1, own + (255,))]
        elif shape == 'lid': x, y = int(X / f), int(Y / f); dots = [(x + k, y, own + (255,)) for k in (-1, 0, 1)] + [(x + k, y - 1, K) for k in (-1, 0, 1)]
        elif shape == 'dot': x, y = int(X / f), int(Y / f); dots = [(x, y, W), (x, y + 1, K)]
        else:
            x, y = int(round(X / f)) - 1, int(round(Y / f)) - 1; wx = 1 if (d == 2) != flip else 0
            dots = [(x + k, y + j, W if (j == 0 and k == wx) else K) for j in range(2) for k in range(2)]
        if all(0 <= u < red.width and 0 <= v < red.height and px[u, v][3] for u, v, _ in dots):
            for u, v, col in dots: px[u, v] = col
            done += 1
    return done
def reduce(name):
    src = Image.open(os.path.join(SRC, name + '.png')).convert('RGBA'); a = np.asarray(src).astype(float); W = CELL * N; f = src.width / W
    white = (a[..., 3] >= 128) & (a[..., :3].min(2) > 238); wl, wn = ndimage.label(white); wsz = ndimage.sum(white, wl, range(1, wn + 1))
    op = (a[..., 3] >= 128) & ~np.isin(wl, [i + 1 for i, z in enumerate(wsz) if z > 2000])   # opaque, and not the white paper (a white shine inside the creature stays)
    for r, c in BOLT.get(name, []):
        cw_ = src.width / N; sl = (slice(int(r * cw_), int((r + 1) * cw_)), slice(int(c * cw_), int((c + 1) * cw_))); ys = np.where(op[sl].any(1))[0]
        if len(ys): cut = ys.max() - (ys.max() - ys.min()) * .2; yy = np.arange(op[sl].shape[0])[:, None]; px_ = a[sl]; op[sl] &= ~((yy >= cut) & (px_[..., 0] > 200) & (px_[..., 1] > 175) & (px_[..., 2] < 215) | (yy >= cut) & (px_[..., :3].min(2) > 225))
    toy = None
    if name in TOY: spots, pic = lift_toy(name, a, op); toy = { d: (x / f, y / f) for d, (x, y) in spots.items() }; pic is not None and toy_picture(name, pic, f)
    if name in LOOSE:
        er = ndimage.binary_erosion(op, iterations=3); ol, on = ndimage.label(er)   # worn down a little first, so a spark that only just touches the mouth comes away
        op &= ndimage.binary_dilation(np.isin(ol, [i + 1 for i, z in enumerate(ndimage.sum(er, ol, range(1, on + 1))) if z >= LOOSE[name][0]]), iterations=LOOSE[name][1])
    box = lambda arr: np.asarray(Image.fromarray(arr.astype(np.uint8)).resize((W, W), Image.BOX)).astype(float)
    pm, ma = box(a[..., :3] * op[..., None]), box(op * 255) / 255
    col = np.where(ma[..., None] > 0, pm / np.maximum(ma[..., None], 1e-3), 0).clip(0, 255).astype(np.uint8); solid = ma >= .5
    qa = np.asarray(Image.fromarray(col).quantize(NCOL.get(name, 16), method=Image.Quantize.MEDIANCUT, kmeans=KMEANS.get(name, 0), dither=Image.Dither.NONE).convert('RGB')).copy(); qa[qa.max(2) < DARK.get(name, 85)] = SLATE
    # the whites of the eyes. Found in the full-size picture, not guessed from the small one: a small bright spot ringed by dark is the glint
    # in an eye. Each becomes exactly one white pixel where that eye is, with a dark pixel under it, so the eyes sit still from frame to frame.
    lum = a[..., :3] @ np.array([.3, .59, .11]); dark = (lum < 85) & op; cw = src.width / N; eyes = []; nf, ns_ = EYES.get(name, (2, 1))
    for r in range(N):
        for c in range(N if r % 2 == 0 else 4):   # the second row of a direction: only its four attack frames have open eyes
            want = [nf, ns_, ns_, 0][r // 2]; y0, x0 = int(r * cw), int(c * cw); cell = (slice(y0, int((r + 1) * cw)), slice(x0, int((c + 1) * cw)))
            if not want or not op[cell].any(): continue
            ys, xs = np.where(op[cell]); top, hgt, lft, wid = ys.min(), max(1, ys.max() - ys.min()), xs.min(), max(1, xs.max() - xs.min()); got = []
            # 1. a glint: a tiny bright patch fully walled in by dark (the body is one huge walled-in patch, a glint is a small one)
            d = dark[cell]; spots, _ = ndimage.label(ndimage.binary_fill_holes(d) & ~d)
            for i, sl in enumerate(ndimage.find_objects(spots)):
                m = spots[sl] == i + 1
                cy, cx = ndimage.center_of_mass(m); cy += sl[0].start; cx += sl[1].start
                if 2 <= m.sum() <= 45 and a[cell][sl][..., :3].min(2)[m].max() >= 185 and .2 <= (cy - top) / hgt <= .7: got.append((cx, cy))   # on the face, not a shine on a crest or a claw
            # 2. an eye drawn as a solid dark dot: a compact dark blob on the face. Ears and brows sit higher, so the lowest such blobs are the eyes.
            if len(got) < want:
                blobs, _ = ndimage.label(d); cand = []
                for i, sl in enumerate(ndimage.find_objects(blobs)):
                    m = blobs[sl] == i + 1; h, w = m.shape; cy, cx = sl[0].start + h / 2, sl[1].start + w / 2
                    if 40 <= m.sum() <= 260 and max(h, w) <= 26 and min(h, w) / max(h, w) >= .55 and .2 <= (cy - top) / hgt <= .68 and all(abs(cx - gx) + abs(cy - gy) > 10 for gx, gy in got): cand.append((cx, cy - h * .2))
                cand.sort(key=lambda e: -e[1]); ref = got[0][1] if got else (cand[0][1] if cand else 0)
                for e in cand:
                    if len(got) < want and abs(e[1] - ref) < hgt * .1 and all(abs(e[0] - g[0]) > wid * .12 for g in got): got.append(e)
            if len(got) > want and want == 2:   # too many bright specks: the two eyes are the pair most level with each other
                pairs = [(abs(p[1] - q[1]), p, q) for i, p in enumerate(got) for q in got[i + 1:] if abs(p[0] - q[0]) > wid * .12]; got = list(min(pairs)[1:]) if pairs else got
            eyes += [(int((x0 + x) / f), int((y0 + y) / f)) for x, y in got[:want]]
    lab, n = ndimage.label(solid); sz = ndimage.sum(solid, lab, range(1, n + 1)); solid = np.isin(lab, [i + 1 for i, z in enumerate(sz) if z >= 40])
    pad = np.pad(solid, 1); edge = solid & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]); qa[edge] = SLATE
    eyes = [(x, y) for x, y in eyes if solid[y, x] and not edge[y, x]]
    out = Image.fromarray(np.dstack([qa, solid.astype(np.uint8) * 255]), 'RGBA').copy(); out.toy = toy; return out, eyes
def frame(sheet, r, c, swap=None):   # one source frame, stood on the feet line, keeping its sideways place
    r, c, flip = (swap or {}).get((r, c), (r, c, False)); o = Image.new('RGBA', (CELL, CELL))
    # The creature is the biggest connected shape whose middle lies in this cell. Taking the whole shape (not a square cut) keeps a crest
    # that pokes over ChatGPT's uneven grid lines, and leaves out loose droplets, sparks and thrown things: those are effects, which the
    # game draws itself (Art Bible s.4).
    if not hasattr(sheet, '_shapes'):
        a = np.asarray(sheet); lab, n = ndimage.label(a[..., 3] > 0); sheet._lab = lab; sheet._shapes = {}
        for i, sl in enumerate(ndimage.find_objects(lab)):
            m = lab[sl] == i + 1; cy, cx = ndimage.center_of_mass(m); key = (int((sl[0].start + cy) // CELL), int((sl[1].start + cx) // CELL))
            if m.sum() > sheet._shapes.get(key, (0,))[0]: sheet._shapes[key] = (int(m.sum()), i + 1, sl)
    if (r, c) not in sheet._shapes: return o
    _, k, sl = sheet._shapes[r, c]; a = np.asarray(sheet)[sl].copy(); a[sheet._lab[sl] != k] = 0; s = Image.fromarray(a, 'RGBA')
    if s.height > CELL or s.width > CELL: s = s.crop((0, 0, min(s.width, CELL), min(s.height, CELL)))
    x = sl[1].start - c * CELL
    if flip: s = s.transpose(Image.FLIP_LEFT_RIGHT); x = CELL - x - s.width
    o.alpha_composite(s, (max(0, min(CELL - s.width, x)), max(0, min(CELL - s.height, FEET - s.height)))); return o
# Idle frames drawn as a blink (the Sunken Hollows sheets, 10 Dec 2026): the column, in every direction's idle row, where the eyes are shut; settle() leaves them shut
# a plain breathing bob for the idle (14 Dec 2026, the developer on Lilyshell: "he should just bob up and down not swing side to side and the eyes glitch a bit"):
# each direction's idle is its first idle frame four times, the body above the feet lifted a pixel in the middle two (the feet stay put)
BOB = {'lilyshell'}
def bob_rows(S):
    a = np.array(S); FB = FEET - 3   # rows FEET-3 .. FEET are the feet, left where they stand
    for d in range(4):
        y0 = (10 + d) * CELL; base = a[y0:y0 + CELL, 0:CELL].copy(); up = base.copy(); up[:FB - 1] = base[1:FB]   # every row above the feet one higher; the row at the seam doubles
        for i, f in enumerate((base, up, up, base)): a[y0:y0 + CELL, i * CELL:(i + 1) * CELL] = f
    return Image.fromarray(a, 'RGBA')
BLINK = { 'lilyshell': (1,), 'croakle': (2,), 'snapjaw': (2,), 'eelspark': (2,), 'bogwhisk': (1,) }
def settle(red, found, name=''):
    """Eyes that stay put. In the idle and walk rows every frame of a direction must show the same number of eyes (two from the front, one
    from the side, none from behind). A frame where the picture's glint was too faint to find, or where an extra speck was found, takes its
    eyes from the nearest good frame in the row, measured from the top-left of the creature, so they sit in the same place on its face."""
    rel = {}; box = {}
    for r in range(N):
        for c in range(N):
            bb = red.crop((c * CELL, r * CELL, (c + 1) * CELL, (r + 1) * CELL)).getbbox(); box[r, c] = bb
            rel[r, c] = sorted((x - c * CELL - bb[0], y - r * CELL - bb[1]) for x, y in found if x // CELL == c and y // CELL == r) if bb else []
    for r in range(0, N, 2):
        counts = [len(rel[r, c]) for c in range(N) if rel[r, c]]; want = max(counts) if counts else 0
        good = [c for c in range(N) if len(rel[r, c]) == want and want]
        if not good: continue
        # where the eyes usually are in this direction (the middle value over its frames). A frame whose find is within a pixel of that keeps
        # it, so the eyes follow a real head movement; anything further off was a stray speck and takes the usual place.
        usual = [tuple(int(np.median([rel[r, c][k][i] for c in good])) for i in (0, 1)) for k in range(want)]
        for c in range(N):
            L = rel[r, c] if len(rel[r, c]) == want else []; rel[r, c] = [L[k] if L and abs(L[k][0] - usual[k][0]) <= 1 and abs(L[k][1] - usual[k][1]) <= 1 else usual[k] for k in range(want)]
        for c in BLINK.get(name, ()): rel[r, c] = []
        for c in range(4):   # the attack frames below: an eye only where one was really seen, near where this direction's eyes sit
            rel[r + 1, c] = [e for e in rel[r + 1, c] if any(abs(e[0] - u[0]) <= 4 and abs(e[1] - u[1]) <= 4 for u in usual)][:want]
        for c in range(4, N): rel[r + 1, c] = []   # flinching and fainting: eyes shut
    px = red.load()
    for (r, c), L in rel.items():
        for ex, ey in L:
            x, y = c * CELL + box[r, c][0] + ex, r * CELL + box[r, c][1] + ey
            if not (0 <= x < red.width and 0 <= y < red.height) or not px[x, y][3]: continue
            px[x, y] = (0xF8, 0xF8, 0xF8, 255)
            if y + 1 < red.height and px[x, y + 1][3]: px[x, y + 1] = SLATE + (255,)
    return {k: len(v) for k, v in rel.items()}
# A thing a creature plays with while it stands idle (Skimble bounces its stone on its tail: the developer, 4 Dec 2026). The stone is drawn
# on the tail in every frame. In the idle frames it is lifted off in the FULL-SIZE picture, before reducing (found by its colour inside
# the part of the frame where it sits, then widened to take its dark outline with it), so the reduced tail gets a clean outline of its own.
# The stone itself is reduced separately into art/fablemon/<name>_toy.png, and the game bounces that. Nothing is redrawn.
# name: (test on a full-size pixel's r, g, b; for each direction front/left/right/back the part of the frame, as fractions x0, y0, x1, y1,
#        where the toy sits; how many pixels to widen by for its outline)
TOY = { 'skimble': (lambda r, g, b: (b > 195) & (b - r > 70) & (g > 140), [(.55, .45, 1, .85), (.55, .4, 1, .85), (0, .4, .45, .85), (0, 0, 0, 0)], 7) }   # from behind the stone sits in front of the body: it stays in the picture (lifting it would leave a hole)
def lift_toy(name, a, op):
    """Takes the toy out of the idle frames of the full-size sheet (op is changed in place). Returns where it was in each direction's
    first idle frame (sheet pixels) and the toy's own full-size picture."""
    test, zones, grow = TOY[name]; cw = a.shape[1] / N; spots = {}; pic = None; r_, g_, b_ = a[..., 0], a[..., 1], a[..., 2]
    for d in range(4):
        for c in range(4):
            y0, x0 = int(2 * d * cw), int(c * cw); cell = (slice(y0, int(y0 + cw)), slice(x0, int(x0 + cw))); zx0, zy0, zx1, zy1 = zones[d]
            zone = np.zeros(op[cell].shape, bool); zone[int(zy0 * cw):int(zy1 * cw), int(zx0 * cw):int(zx1 * cw)] = True
            lab, n = ndimage.label(op[cell] & zone & test(r_[cell], g_[cell], b_[cell]))
            if not n: continue
            k = 1 + int(np.argmax(ndimage.sum(lab > 0, lab, range(1, n + 1)))); ball = ndimage.binary_dilation(ndimage.binary_fill_holes(lab == k), iterations=grow) & op[cell]
            if c == 0: cy, cx = ndimage.center_of_mass(ball); spots[d] = (x0 + cx, y0 + cy)
            if c == 0 and d == 1: ys, xs = np.where(ball); pic = np.where(ball[ys.min():ys.max() + 1, xs.min():xs.max() + 1, None], a[cell][ys.min():ys.max() + 1, xs.min():xs.max() + 1], 0).astype(np.uint8)
            op[cell] &= ~ball
    return spots, pic
def toy_picture(name, pic, f):
    """The lifted toy, reduced like the rest: block averages, dark to slate, a slate outline."""
    h, w = pic.shape[:2]; W_, H_ = max(3, round(w / f)), max(3, round(h / f)); al = pic[..., 3] > 127
    box = lambda arr: np.asarray(Image.fromarray(arr.astype(np.uint8)).resize((W_, H_), Image.BOX)).astype(float)
    ma = box(al * 255) / 255; col = np.where(ma[..., None] > 0, box(pic[..., :3] * al[..., None]) / np.maximum(ma[..., None], 1e-3), 0).clip(0, 255).astype(np.uint8); solid = ma >= .5
    col[col.max(2) < 85] = SLATE; pad = np.pad(solid, 1); edge = solid & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]); col[edge] = SLATE
    Image.fromarray(np.dstack([col, solid.astype(np.uint8) * 255]), 'RGBA').save(os.path.join(OUT, name + '_toy.png'))
def build(name):
    global CELL, FEET; CELL = CELLS.get(name, 40); FEET = CELL - 3
    red, found = reduce(name); per = {}
    if name in EYE_SRC: print(name, 'eyes followed:', stamp(red, name))
    else: per = settle(red, found, name)
    S = Image.new('RGBA', (CELL * 4, CELL * 14)); put = lambda row, i, im: S.alpha_composite(im, (i * CELL, row * CELL))
    sw = SWAP.get(name)
    for d in range(4):   # front, left, right, back are the game's down, left, right, up
        a, b = d * 2, d * 2 + 1
        for i in range(4): put(10 + d, i, frame(red, a, i, sw)); put(d, i, frame(red, a, 4 + i, sw)); put(4 + d, i, frame(red, b, i, sw))
    put(8, 0, frame(red, 1, 4, sw)); put(8, 1, frame(red, 1, 5, sw))   # hit: the first two frames of the front collapse
    for i in range(4): put(9, i, frame(red, 1, 4 + i, sw))
    if getattr(red, 'toy', None):   # where the toy rests in each direction, measured from the middle of the creature's feet line: for the game (the species record's toy.at)
        at = {}
        for d, (bx, by) in red.toy.items():
            sh = red._shapes.get((2 * d, 0))
            if sh: at[['down', 'left', 'right', 'up'][d]] = [round(bx - CELL / 2), round(by - sh[2][0].stop)]
        print(name, 'toy rests at', at)
    if name in BOB: S = bob_rows(S)
    S.save(os.path.join(OUT, name + '_sheet.png')); print(name, 'eyes per frame:', {r: [per.get((r, c), 0) for c in range(N)] for r in range(N)}); return S
if __name__ == '__main__':
    for n in (sys.argv[1:] or [f[:-4] for f in sorted(os.listdir(SRC)) if f.endswith('.png')]): build(n)
