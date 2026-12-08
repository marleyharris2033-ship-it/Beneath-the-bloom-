"""Hand-drawn head pieces for the farmer (8 Dec 2026, the developer: "Can't you try and make the armour from pixels and attach them
yourself?"). Same grid as the developer's headgear.png: a 32x32 picture per direction (down, left, right, up), the bottom of the head at
y = 24 for a cap, the face showing from row 19 down and the eyes on row 25 (see the head map in this file's notes below).

Each piece is drawn in a neutral slate ramp (1 darkest .. 5 lightest) so the game can lay any material's colours onto it, plus accent
colours that keep their own (the plume's reds, the horns' ivory). 'o' is the outline #3A3A50. Written as text so it can be edited here and
redrawn: python3 tools/art/draw_headgear.py  ->  art/farmer_gear/headgear_drawn.png (one row a piece, columns down, left, right, up)
and art/farmer_gear/headgear_drawn.json (the row order).

Head map (hg pixels; x across, y down): the bald head spans x 9..22 and y 15..27 facing down, x 10..22 facing left; eyes at (13,25),(18,25)
facing down and (12,25) facing left; shoulders start at y 28."""
import json, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
COL = {'o': (58, 58, 80), '1': (86, 89, 114), '2': (108, 110, 133), '3': (139, 139, 171), '4': (178, 174, 203), '5': (216, 208, 224),
       # accents that keep their colours: plume reds, horn ivory
       'r': (107, 56, 59), 'R': (161, 79, 68), 'Q': (203, 42, 42), 'w': (113, 100, 103), 'W': (182, 156, 133), 'V': (235, 228, 242)}

# every row is 24 pixels wide, x 4..27 of the 32 px picture; the first number is the row (y) it starts on. The head's middle falls between
# columns 11 and 12 of these rows, so a front or back view drawn as a left half (sym) is centred exactly: the right half is the left
# turned round, a shade darker (the light comes from the top left, as on the developer's pieces).
DARKER = str.maketrans('54321', '43211')
def sym(y0, halves):
    for h in halves: assert len(h) == 12, h
    return (y0, [h + h[::-1].translate(DARKER) for h in halves])
def over(base, y0, rows):   # lay rows over a view ('.' keeps what is under); the view grows upwards if need be
    y, b = base; top = min(y, y0); out = ['.' * 24] * (y - top) + list(b)
    for k, r in enumerate(rows):
        n = y0 - top + k
        while n >= len(out): out.append('.' * 24)
        out[n] = ''.join(c if c != '.' else o for c, o in zip(r, out[n]))
    return (top, out)
def iron(view):
    """The developer's iron helm, exactly, read from headgear.png (row 4), its colours put onto the slate ramp by brightness."""
    hg = Image.open(os.path.join(ROOT, 'art', 'farmer_gear', 'headgear.png')).convert('RGBA'); c = ['down', 'left', 'right', 'up'].index(view)
    cell = hg.crop((c * 32, 4 * 32, c * 32 + 32, 5 * 32)); px = cell.load()
    cols = sorted({px[x, y][:3] for y in range(32) for x in range(32) if px[x, y][3] and px[x, y][:3] != COL['o']}, key=lambda q: q[0] * .3 + q[1] * .59 + q[2] * .11)
    ch = {q: '12345'[min(4, round(k * 4 / max(1, len(cols) - 1)))] for k, q in enumerate(cols)}
    ys = [y for y in range(32) if any(px[x, y][3] for x in range(32))]
    rows = [''.join('.' if not px[x, y][3] else 'o' if px[x, y][:3] == COL['o'] else ch[px[x, y][:3]] for x in range(4, 28)) for y in range(ys[0], ys[-1] + 1)]
    return (ys[0], rows)

P = {}
P['hood'] = {
 'down': sym(10, ['...........o', '..........o4', '.........oo4', '.......oo445', '......o44555', '.....o445554', '.....o445544', '....o4445444',
                  '....o4444444', '....o4411111', '....o4o.....', '....o4o.....', '....o4o.....', '....o4o.....', '....o4o.....', '....o4o.....',
                  '.....o44o...', '.....o443o..', '......o433oo', '.......ooo..']),
 'left': (10, ['.................oo.....',
               '...............oo3o.....',
               '.........oooooo433o.....',
               '........o455443332o.....',
               '......o455544433322o....',
               '.....o4555444333322o....',
               '.....o45544433333222o...',
               '....o444444433333222o...',
               '....o444444433333222o...',
               '....o111111443333222o...',
               '.....o......o4333222o...',
               '.....o......o4333222o...',
               '.....o......o4333222o...',
               '.....o......o4333222o...',
               '.....o......o4333222o...',
               '.....o......o43332222o..',
               '.....o......o43332222o..',
               '......o.....o43332222o..',
               '.......o....o433322222o.',
               '........oooo4433332222o.',
               '............ooooooooooo.']),
 'up': sym(10, ['...........o', '..........o4', '.........oo4', '.......oo445', '......o44555', '.....o445554', '.....o445544', '....o4445444',
                '....o4544444', '....o4544444', '....o4544444', '....o4544444', '....o4544444', '....o4544444', '....o4544444', '.....o454443',
                '.....o454432', '......o45322', '.......ooooo']),
}
P['wizard_hat'] = {
 'down': (4, ['..............oo........',
              '.............o54o.......',
              '............o543o.......',
              '............o5433o......',
              '...........o54332o......',
              '..........o544332o......',
              '.........o5443322o......',
              '.........o5443322o......',
              '........o54443322o......',
              '........o54443332o......',
              '.......o544443332o......',
              '.......o544443332o......',
              '......o5444433332o......',
              '......o1111111111o......',
              '..oooo222222222222oooo..',
              '..o455544444443333322o..',
              '...oo44444444333333oo...',
              '.....oooooooooooooo.....']),
 'left': (4, ['.....................oo.',
              '...................oo4o.',
              '.................oo544o.',
              '...............oo5443o..',
              '..............o54433o...',
              '.............o544332o...',
              '............o5443332o...',
              '...........o54443322o...',
              '..........o544433322o...',
              '.........o5444333222o...',
              '.........o5444333222o...',
              '........o54444333222o...',
              '........o54444333222o...',
              '.......o11111111111o....',
              '..ooooo2222222222222ooo.',
              '.o44555444444433333322o.',
              '..oo44444444333333322oo.',
              '....ooooooooooooooooo...']),
 'up': (4, ['..............oo........',
            '.............o44o.......',
            '............o443o.......',
            '............o4433o......',
            '...........o44332o......',
            '..........o443332o......',
            '.........o4433322o......',
            '.........o4433322o......',
            '........o44433322o......',
            '........o44333222o......',
            '.......o444333222o......',
            '.......o443333222o......',
            '......o4443333222o......',
            '......o1111111111o......',
            '..oooo222222222222oooo..',
            '..o444444444444333222o..',
            '...oo44444444333333oo...',
            '.....oooooooooooooo.....']),
}
# the plumed helm: the iron helm with a horsehair crest running from the brow over the crown to the nape (accent reds keep their colour)
_CREST_FRONT = ['...........oo...........', '..........oRQo..........', '..........oRQo..........', '..........oRQo..........', '..........orRo..........']
P['plumed_helm'] = {
 'down': over(over(iron('down'), 7, _CREST_FRONT), 12, ['..........orRo..........', '...........rR...........', '...........rR...........']),
 'left': over(iron('left'), 7, ['..........ooooo.........',
                                '.........oQQQQQoo.......',
                                '.........oRQQQRRRo......',
                                '..........oRRRRRRRo.....',
                                '...........orrRRRrRo....',
                                '..............oorrRo....',
                                '.................oRo....',
                                '..................o.....']),
 'up': over(over(iron('up'), 8, _CREST_FRONT), 13, ['..........orRo..........', '...........rR...........', '...........rR...........', '...........rR...........',
                                                     '...........rR...........', '...........rR...........', '...........rR...........']),
}
# the horned helm: the iron helm with ivory horns curling up from its sides
_HORN = ['..oo..', '.oVo..', '.oWo..', '.oWWo.', '..oWWo', '..oWwo', '...owo', '...oo.']   # the left horn, rising from the helm's side, no foot
_HORNS = [h + '.' * 12 + h[::-1] for h in _HORN]   # the right horn is the left turned round, the same pale bone
P['horned_helm'] = {
 'down': over(iron('down'), 9, _HORNS),
 'left': over(iron('left'), 8, ['....oo..................', '...oVo..................', '...oWo..................', '...oWWo.................',
                                '....oWWo................', '....oWwwo...............', '.....owwo...............']),   # the side horn as first drawn (the developer preferred it)
 'up': over(iron('up'), 10, _HORNS),
}

# prize and guardian head pieces (8 Dec 2026, "do every other recommendation"): the Bramble Crown, the Champion's Horns and the Laurel Wreath
P['crown'] = {
 'down': sym(10, ['......o.....', '.....o5o...o', '.....o5o..o5', '.....o54oo54', '.....o544454', '.....o5Q4444', '.....o444444', '.....o222222', '......oooooo']),
 'left': (10, ['.......o....o....o......', '......o5o..o4o..o3o.....', '......o54oo443oo332o....', '......o5444Q4433322o....',
               '......o544444433322o....', '......o222222222222o....', '.......oooooooooooo.....']),
 'up': sym(10, ['......o.....', '.....o5o...o', '.....o5o..o5', '.....o54oo54', '.....o544454', '.....o544444', '.....o444444', '.....o222222', '......oooooo']),
}
_BAND = sym(15, ['....oooooooo', '...o44444444', '...o22222222', '....oooooooo'])
P['horns'] = {
 'down': over(_BAND, 9, _HORNS),
 'left': over((15, ['.....oooooooooooooo.....', '....o44444444433332o....', '....o22222222222222o....', '.....oooooooooooooo.....']), 8,
              ['....oo..................', '...oVo..................', '...oWo..................', '...oWWo.................',
               '....oWWo................', '....oWwwo...............', '.....owwo...............']),
 'up': over(_BAND, 9, _HORNS),
}
P['wreath'] = {
 'down': sym(14, ['.....o.o.o.o', '....o5o5o5o5', '....o4343434', '.....o3o3o3o']),
 'left': (14, ['......o.o.o.o.o.o.o.....', '.....o5o5o5o4o4o3o3o....', '.....o43434343432322o...', '......o3o3o3o2o2o2o.....']),
 'up': sym(14, ['.....o.o.o.o', '....o5o5o5o5', '....o4343434', '.....o3o3o3o']),
}

def mirror(rows):   # facing right is facing left turned round, the shading kept falling the same way
    return [r[::-1].translate(str.maketrans('1234554321', '1234554321')) for r in rows]

def draw():
    names = list(P); im = Image.new('RGBA', (128, 32 * len(names)))
    for r, n in enumerate(names):
        views = dict(P[n]); views['right'] = (views['left'][0], mirror(views['left'][1]))
        for c, d in enumerate(['down', 'left', 'right', 'up']):
            y0, rows = views[d]
            for dy, row in enumerate(rows):
                assert len(row) == 24, (n, d, dy, len(row))
                for dx, ch in enumerate(row):
                    if ch in '.': continue
                    col = COL['o'] if ch == 'a' else COL[ch]
                    im.putpixel((c * 32 + 4 + dx, r * 32 + y0 + dy), (*col, 255))
    out = os.path.join(ROOT, 'art', 'farmer_gear')
    im.save(os.path.join(out, 'headgear_drawn.png')); json.dump(names, open(os.path.join(out, 'headgear_drawn.json'), 'w'))
    return names

if __name__ == '__main__':
    print(draw())
