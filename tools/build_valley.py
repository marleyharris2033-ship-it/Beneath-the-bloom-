"""Build prototypes/Starting-valley.html (one self-contained file that works offline on a phone).

  python3 tools/build_valley.py

Reads the recoloured Pixel Crawler sheets in assets/pixel-crawler, the farmer/creature atlas
already embedded in prototypes/Hollow-expedition.html, and the game code in src/valley/.
Packs every sprite the valley uses into one atlas and inlines it into the page.
"""
import base64, io, json, os, re
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), '..'))
PC = os.path.join(ROOT, 'assets', 'pixel-crawler')
OUT = os.path.join(ROOT, 'prototypes', 'Starting-valley.html')

def sheet(rel):
    return Image.open(os.path.join(PC, rel)).convert('RGBA')

def crop(im, x, y, w, h):
    return im.crop((x, y, x + w, y + h))

def hexrgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def lum(c):
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]

def ramp_swap(im, ramp, only=None):
    """Map the image's colours (or only those passing `only`) onto `ramp` by brightness order."""
    im = im.copy(); px = im.load(); ramp = [hexrgb(c) for c in ramp]
    cols = sorted({px[x, y][:3] for x in range(im.width) for y in range(im.height)
                   if px[x, y][3] and (only is None or only(px[x, y][:3]))}, key=lum)
    if not cols: return im
    lo, hi = lum(cols[0]), lum(cols[-1])
    m = {c: ramp[min(len(ramp) - 1, int((lum(c) - lo) / max(1, hi - lo) * len(ramp)))] for c in cols}
    for x in range(im.width):
        for y in range(im.height):
            p = px[x, y]
            if p[3] and p[:3] in m: px[x, y] = m[p[:3]] + (p[3],)
    return im

greenish = lambda c: c[1] > c[0] + 8 and c[1] >= c[2] - 10

S = {}        # name -> list of frames (PIL images)
ANCHOR = {}   # name -> (ax, ay) pixel inside the frame that sits on the ground point

def add(name, frames, anchor=None):
    frames = frames if isinstance(frames, list) else [frames]
    S[name] = frames
    w, h = frames[0].size
    ANCHOR[name] = anchor or (w // 2, h - 1)

# ---------- tiles (16x16) ----------
floors = sheet('Tilesets/Floors_Tiles.png')
add('grass', [crop(floors, 16 + 16 * i, 160 + 16 * j, 16, 16) for j in range(2) for i in range(3)], (0, 0))
add('cobble', [crop(floors, 96 + 16 * i, 160 + 16 * j, 16, 16) for j in range(2) for i in range(3)], (0, 0))
add('dirt', [crop(floors, 176 + 16 * i, 160 + 16 * j, 16, 16) for j in range(2) for i in range(3)], (0, 0))
water = sheet('Tilesets/Water_tiles.png')
add('water', [crop(water, 16 * i, 96, 16, 16) for i in range(4)], (0, 0))

# ---------- trees ----------
t5 = sheet('Props/Static/Trees/Model_01/Size_05.png')
t4 = sheet('Props/Static/Trees/Model_01/Size_04.png')
p4 = sheet('Props/Static/Trees/Model_02/Size_04.png')
p3 = sheet('Props/Static/Trees/Model_02/Size_03.png')
p5 = sheet('Props/Static/Trees/Model_02/Size_05.png')
b3 = sheet('Props/Static/Trees/Model_03/Size_03.png')
add('oak_big', crop(t5, 1, 0, 106, 160))
add('oak_big_gold', crop(t5, 113, 0, 106, 160))
add('oak', crop(t4, 3, 2, 73, 126))
add('oak_gold', crop(t4, 83, 2, 73, 126))
add('pine_big', crop(p5, 97, 3, 92, 157))
add('pine', crop(p4, 68, 121, 54, 103))
add('pine_dark', crop(p4, 4, 9, 54, 103))
add('pine_small', crop(p3, 52, 84, 37, 76))
add('birch', crop(b3, 0, 1, 63, 143))
add('stump', crop(t5, 23, 326, 61, 42))

# ---------- the Ancient Tree (composited from oak parts, leaves recoloured to blossom) ----------
BLOSSOM = ['#6B383B', '#941366', '#AA5E56', '#B57972', '#C49D85', '#D8D0E0', '#F8F8F8']
oak_src = crop(t5, 1, 0, 106, 160)
canopy = ramp_swap(oak_src, BLOSSOM, greenish)
_p, _c = oak_src.load(), canopy.load()
for _x in range(canopy.width):            # keep only the leaves (drop trunk and outline that aren't leaf-coloured)
    for _y in range(canopy.height):
        if _p[_x, _y][3] and not greenish(_p[_x, _y][:3]) and _y > 70: _c[_x, _y] = (0, 0, 0, 0)
bare = crop(t5, 225, 2, 100, 158)
AT = Image.new('RGBA', (300, 270), (0, 0, 0, 0))
for dx in (70, 100, 130):                       # three bare trunks fused into one giant trunk
    AT.alpha_composite(bare, (dx, 270 - 158 - 2))
for (x, y) in [(10, 58), (184, 58), (50, 10), (144, 10), (97, 0), (97, 52), (30, 90), (164, 90)]:
    AT.alpha_composite(canopy, (x, y))
add('ancient_tree', AT, (150, 268))

# ---------- vegetation ----------
veg = sheet('Props/Static/Vegetation.png')
VB = json.load(open(os.path.join(os.path.dirname(__file__), 'valley_boxes', 'vegetation.json')))
def vb(i): return crop(veg, *VB[i])
add('bush_a', vb(0)); add('bush_b', vb(4)); add('bush_c', vb(12)); add('bush_d', vb(13)); add('bush_big', vb(17)); add('bush_lime', vb(5))
add('fern_a', vb(21)); add('fern_b', vb(22)); add('fern_c', vb(45)); add('fern_d', vb(46))
add('reeds', vb(34)); add('cattail', vb(35)); add('cattail_s', vb(36)); add('foxglove', vb(27)); add('foxglove_s', vb(31))
add('sprout_a', vb(24)); add('sprout_b', vb(29)); add('sprout_c', vb(43)); add('sprout_d', vb(38))
add('mushroom_big', vb(108)); add('mushroom_red', vb(116)); add('mushroom_blue', vb(117))
add('deadbranch', vb(90))
for k, i in enumerate([122, 123, 125, 126, 133, 135, 137, 144, 146, 147, 159, 161, 163]):
    add(f'flower_{k}', vb(i))

# ---------- rocks & crystals ----------
rocks = sheet('Props/Static/Rocks.png')
RB = json.load(open(os.path.join(os.path.dirname(__file__), 'valley_boxes', 'rocks.json')))
def rb(i): return crop(rocks, *RB[i])
add('rock_big', rb(10)); add('rock_tall', rb(9)); add('rock_a', rb(11)); add('rock_b', rb(5)); add('rock_c', rb(17)); add('rock_d', rb(19))
for k, i in enumerate([29, 27, 25, 33, 42, 47]):
    add(f'pebble_{k}', rb(i))
cr = Image.new('RGBA', (48, 56), (0, 0, 0, 0))
cr.alpha_composite(rb(11), (8, 40))
for i, (x, y) in [(107, (6, 20)), (109, (32, 30)), (103, (16, 0)), (108, (27, 14))]:
    s = rb(i); cr.alpha_composite(s, (x, 52 - s.height - (0 if i == 103 else 6)))
add('crystal', cr, (24, 54))

# ---------- farm ----------
farm = sheet('Props/Static/Farm.png')
FB = json.load(open(os.path.join(os.path.dirname(__file__), 'valley_boxes', 'farm.json')))
def fb(i): return crop(farm, *FB[i])
CROPS = {'carrot': [13, 12, 10, 5], 'beet': [24, 23, 21, 17], 'lettuce': [46, 45, 43, 44], 'broccoli': [71, 70, 69, 68], 'onion': [81, 79, 77, 74]}
for name, ids in CROPS.items():
    for k, i in enumerate(ids): add(f'{name}_{k}', fb(i))
add('scarecrow', fb(14))
add('sack', fb(8)); add('crate_lid', fb(4))

# ---------- house (front wall + gable roof + chimney + door + windows) ----------
roofs = sheet('Structures/Buildings/Roofs.png'); walls = sheet('Structures/Buildings/Walls.png'); bp = sheet('Structures/Buildings/Props.png')
H = Image.new('RGBA', (140, 170), (0, 0, 0, 0))
wall = crop(walls, 288, 184, 96, 56); wall_end = crop(walls, 288, 184, 32, 56)
H.alpha_composite(crop(bp, 4, 73, 24, 103), (98, 8))           # chimney
for y in (48, 104):
    H.alpha_composite(wall, (6, y)); H.alpha_composite(wall_end, (102, y))
H.alpha_composite(crop(roofs, 0, 6, 128, 89), (6, 30))
H.alpha_composite(crop(bp, 101, 29, 22, 34), (59, 126))          # door
for x in (20, 96): H.alpha_composite(crop(bp, 132, 99, 24, 25), (x, 120))
add('house', H, (70, 159))

# ---------- small structures ----------
add('fence_h', crop(bp, 22, 176, 36, 16), (18, 15))
add('fence_post', crop(bp, 6, 188, 4, 40), (2, 39))
add('bench', crop(bp, 83, 160, 58, 32))
add('planter', crop(bp, 50, 154, 28, 17))
wb = sheet('Structures/Stations/Workbench/Workbench.png')
add('workbench', crop(wb, *json.load(open(os.path.join(os.path.dirname(__file__), 'valley_boxes', 'workbench.json')))[4]))
bon = sheet('Structures/Stations/Bonfire/Bonfire_01-Sheet.png')
add('campfire', [crop(bon, 32 * k, 0, 32, 32) for k in range(4)], (16, 30))
fire = sheet('Structures/Stations/Bonfire/Fire_01-Sheet.png')
add('torch_fire', [crop(fire, 32 * k, 0, 32, 48) for k in range(4)], (16, 44))
logs = sheet('Props/Static/Resources.png')
add('log', crop(logs, 32, 68, 32, 7)); add('log_short', crop(logs, 20, 69, 9, 6))

# ---------- existing game atlas (farmer, creatures, villagers) from the Hollow prototype ----------
html = open(os.path.join(ROOT, 'prototypes', 'Hollow-expedition.html'), encoding='utf-8').read()
old = Image.open(io.BytesIO(base64.b64decode(re.search(r'data:image/png;base64,([A-Za-z0-9+/=]+)', html).group(1)))).convert('RGBA')
i = html.find('const frames=') + len('const frames='); j = html.find('};', i) + 1
OF = json.loads(html[i:j])
for k in ['right', 'left', 'back', 'front', 'fox', 'worker', 'blue_slime']:
    fr = [crop(old, *b) for b in OF[k]]
    w = max(f.width for f in fr); h = max(f.height for f in fr)
    norm = []
    for f in fr:
        c = Image.new('RGBA', (w, h), (0, 0, 0, 0)); c.alpha_composite(f, ((w - f.width) // 2, h - f.height)); norm.append(c)
    add('farmer_' + k if k in ('right', 'left', 'back', 'front') else k, norm)

# ---------- pack atlas (simple shelf packer) ----------
items = [(n, k, f) for n, fr in S.items() for k, f in enumerate(fr)]
items.sort(key=lambda t: -t[2].height)
W = 1024; x = y = row = 0; place = {}
for n, k, f in items:
    if x + f.width > W: x = 0; y += row + 1; row = 0
    place[(n, k)] = (x, y); x += f.width + 1; row = max(row, f.height)
atlas = Image.new('RGBA', (W, y + row + 1), (0, 0, 0, 0))
for n, k, f in items: atlas.alpha_composite(f, place[(n, k)])
meta = {n: {'f': [[*place[(n, k)], f.width, f.height] for k, f in enumerate(fr)], 'a': list(ANCHOR[n])} for n, fr in S.items()}
buf = io.BytesIO(); atlas.save(buf, 'PNG', optimize=True)
b64 = base64.b64encode(buf.getvalue()).decode()
os.makedirs(os.path.join(ROOT, 'build'), exist_ok=True); atlas.save(os.path.join(ROOT, 'build', 'valley-atlas.png'))

tpl = open(os.path.join(ROOT, 'src', 'valley', 'index.html'), encoding='utf-8').read()
js = open(os.path.join(ROOT, 'src', 'valley', 'game.js'), encoding='utf-8').read()
page = tpl.replace('/*SPRITES*/', 'const ATLAS_SRC="data:image/png;base64,' + b64 + '";\nconst SPR=' + json.dumps(meta, separators=(',', ':')) + ';').replace('/*GAME*/', js)
open(OUT, 'w', encoding='utf-8').write(page)
print(f'{len(S)} sprites, atlas {atlas.size[0]}x{atlas.size[1]}, page {len(page) // 1024} KB -> {os.path.relpath(OUT, ROOT)}')
