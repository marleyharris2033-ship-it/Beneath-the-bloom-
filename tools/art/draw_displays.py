"""The weapon rack and the armour stand (10 Dec 2026, the developer: "I also want there to be weapon displays and armour stands"),
drawn as text in the farm's timber and slate ramps like the one-tile chest (tools/art/draw_chest.py).

weapon_rack.png  32x32: a two-tile wooden rack with a back board and three pairs of pegs; the game hangs up to three weapons' own
                 icons on it (dispDraw in src/game.js), so the rack itself is drawn empty.
armour_stand.png 16x32: the stand as an item icon and as what shows before the game has built the dressed mannequin (the game makes
                 the mannequin from the farmer's own standing frame turned to wood, so worn pieces fit it exactly).
build.py adds them as 'o_weapon_rack' and 'o_armour_stand'."""
import os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
C = {'b': '#3A3A50', 'c': '#46465E', 'g': '#6C6E85', 'k': '#8B8BAB',
     'a': '#5C4A44', 'm': '#6B5052', 'f': '#A85F46', 'd': '#B5754D', 'j': '#C18452', 'i': '#DAA463', 'e': '#E0B870'}
RACK = [
    '................................',
    '................................',
    '.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.',
    '.biiieeeeiiiiieeeeeiiiiieeeeiib.',
    '.bjjjjjjjjjjjjjjjjjjjjjjjjjjjjb.',
    '.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.',
    '..bdb...................... bdb..'.replace(' ', '.')[:32],
    '..bdbmmmmmmmmmmmmmmmmmmmmmmmbdb.',
    '..bdbffffffffffffffffffffffbdb..',
    '..bdbfffffffffffffffffffffffbdb.',
]
# build the rack row by row so every line is exactly 32 wide: posts at x 2-4 and 27-29, back board between
def rack():
    W, H = 32, 32; im = Image.new('RGBA', (W, H)); put = lambda x, y, ch: im.putpixel((x, y), tuple(int(C[ch][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    for x in range(1, 31): put(x, 2, 'b'); put(x, 5, 'b')                       # top rail
    for x in range(2, 30): put(x, 3, 'e' if (x // 5) % 2 else 'i'); put(x, 4, 'j')
    put(1, 3, 'b'); put(1, 4, 'b'); put(30, 3, 'b'); put(30, 4, 'b')
    for y in range(6, 30):
        for x0 in (2, 27):                                                       # posts
            put(x0, y, 'b'); put(x0 + 1, y, 'd' if y < 28 else 'f'); put(x0 + 2, y, 'b')
        for x in range(5, 27):                                                   # back board, planks
            put(x, y, 'm' if y in (6, 29) else ('f' if (y // 6) % 2 else 'd') if x % 11 else 'm')
    for x in range(1, 31): put(x, 30, 'b')
    for x0 in (1, 26): [put(x0 + i, 29, 'a') for i in range(5)]
    for px in (8, 15, 22):                                                       # three pairs of pegs, high and low
        for py in (9, 23):
            put(px, py, 'b'); put(px + 1, py, 'b'); put(px, py + 1, 'k'); put(px + 1, py + 1, 'g'); put(px, py + 2, 'b'); put(px + 1, py + 2, 'b')
    return im
STAND = [
    '......bbbb......',
    '.....biiijb.....',
    '.....bijjdb.....',
    '.....bjjddb.....',
    '......bddb......',
    '.......bb.......',
    '...bbbbbbbbbb...',
    '..biiijjjjjddb..',
    '..bijjjjjjjddb..',
    '..bijjjjjjdddb..',
    '...bjjjjjjddb...',
    '...bjjjjjdddb...',
    '...bjjjjjdddb...',
    '....bjjjjddb....',
    '....bjjjjddb....',
    '....bjjjdddb....',
    '....bbbbbbbb....',
    '.......bb.......',
    '......bjdb......',
    '......bjdb......',
    '......bjdb......',
    '......bjdb......',
    '......bjdb......',
    '......bjdb......',
    '......bjdb......',
    '......bjdb......',
    '....bbbjdbbb....',
    '..bbjjjjddddbb..',
    '.bjjjjjjdddddfb.',
    '.bffffffffffffb.',
    '..bbbbbbbbbbbb..',
    '................',
]
def stand():
    im = Image.new('RGBA', (16, 32))
    for y, row in enumerate(STAND):
        assert len(row) == 16, (y, len(row))
        for x, ch in enumerate(row):
            if ch != '.': im.putpixel((x, y), tuple(int(C[ch][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return im
ROD = [   # the Fishing Rod's icon (10 Dec 2026): a bamboo rod with a reel, its line and a red float; 16 px, saved at twice size like the other icons
    '..............b.',
    '.............bib',
    '............bijb',
    '...........bijb.',
    '..........bijb.k',
    '.........bijb..k',
    '........bijb...k',
    '.......bijb....k',
    '..bb..bijb.....k',
    '.bggbbijb......k',
    '.bgkgijb......bb',
    '.bggbjb.....brrb',
    '..bbjb......brrb',
    '...bdb.......bb.',
    '..bdb...........',
    '..bb............',
]
def rod():
    im = Image.new('RGBA', (16, 16)); C2 = dict(C, r='#CB2A2A')
    for y, row in enumerate(ROD):
        for x, ch in enumerate(row):
            if ch != '.': im.putpixel((x, y), tuple(int(C2[ch][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return im.resize((32, 32), Image.NEAREST)
BALL = [   # the Toy Ball's icon (10 Dec 2026): a red and cream ball, 16 px saved at twice size
    '................', '................', '.....bbbbbb.....', '....brrrrrrb....', '...brrrrrrrrb...', '..brre..rrrrrb..', '..brre.rrrrrrb..',
    '..beeeeeeeeeeb..', '..beeeeeeeeeeb..', '..brrrrrrrrrrb..', '..brrrrrrrrrdb..', '...brrrrrrrdb...', '....brrrrddb....', '.....bbbbbb.....', '................', '................']
def ball():
    im = Image.new('RGBA', (16, 16)); C2 = dict(C, r='#CB2A2A', e='#EBE4F2', d='#943C3F')
    for y, row in enumerate(BALL):
        for x, ch in enumerate(row):
            if ch != '.': im.putpixel((x, y), tuple(int(C2[ch][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return im.resize((32, 32), Image.NEAREST)
out = os.path.join(ROOT, 'art', 'props'); ball().save(os.path.join(out, 'toy_ball.png')); rod().save(os.path.join(out, 'fishing_rod.png')); rack().save(os.path.join(out, 'weapon_rack.png')); stand().save(os.path.join(out, 'armour_stand.png')); print('wrote rack and stand')
