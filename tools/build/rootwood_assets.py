"""Art for the Rootwood expedition (3 Dec 2026).

rootwood_assets(uri) returns ASSETS entries:
  en_<id>   enemy sheets, every frame in a 64x64 cell with the feet on y=56, rows listed in ui_rw (JSON)
  rw_*      Pixel Crawler trees, bushes, rocks, crystals, twigs and leaf litter (art/pixel_crawler, recoloured)
  rw_log*   fallen logs drawn here in Art Bible colours
  npc_bram  the blacksmith you rescue at depth 3 (LimeZu Character Generator, farmer layout)
Enemy sources are private (no redistribution): art_private/cute_fantasy_recoloured (Kenmi) and
art_private/enemies (Minifolks animals and the ASSET v1.0 slimes). Without them only the rw_* art is returned.
"""
import json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
PC = os.path.join(ROOT, 'art', 'pixel_crawler')
KEN = os.path.join(ROOT, 'art_private', 'cute_fantasy_recoloured')
ENS = os.path.join(ROOT, 'art_private', 'enemies')
C, BASE = 64, 56   # enemy cell and feet line

PAL = [tuple(int(v) for v in l.split()[:3]) for l in open(os.path.join(ROOT, 'art', 'fablemon_sampled_palette.gpl')) if l.strip()[:1].isdigit()]
def d2(a, b): return sum((x - y) ** 2 for x, y in zip(a, b))
def art_bible(im):
    """near-black outline -> #3A3A50, second darkest -> #46465E, other colours snapped to the palette when close"""
    im = im.convert('RGBA'); px = im.load(); cache = {}
    def m(c):
        if sum(c) < 90: return (58, 58, 80)
        if sum(c) < 130: return (70, 70, 94)
        p = min(PAL, key=lambda q: d2(q, c)); return p if d2(p, c) <= 24 ** 2 else c
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a: k = (r, g, b); cache.setdefault(k, m(k)); px[x, y] = cache[k] + (a,)
    return im

# ---------- enemies ----------
def frames_in_row(im, y, cell, maxn=12):
    out = []
    for i in range(maxn):
        if (i + 1) * cell > im.width: break
        f = im.crop((i * cell, y, (i + 1) * cell, y + cell))
        if not f.getbbox(): break
        out.append(f)
    return out

def place(frames, cell, base=None):
    """centre each source cell in a CxC cell; put the row's feet (median bottom) on BASE"""
    if base is None:
        bots = sorted(f.getbbox()[3] for f in frames); base = bots[len(bots) // 2]
    out = []
    for f in frames:
        d = Image.new('RGBA', (C, C)); d.alpha_composite(f, ((C - cell) // 2, BASE - base)); out.append(d)
    return out

def white(f):
    w = f.copy(); px = w.load()
    for y in range(w.height):
        for x in range(w.width):
            if px[x, y][3]: px[x, y] = (248, 248, 248, px[x, y][3])
    return w

def squash(f, n=4):   # a death for sprites that have none: sink and fade into the ground
    bb = f.getbbox(); out = []
    for i in range(n):
        k = 1 - (i + 1) / (n + 1); body = f.crop(bb); h = max(1, round(body.height * k))
        s = body.resize((body.width + i, h), Image.NEAREST); a = s.split()[3].point(lambda v: int(v * (1 - i * .2))); s.putalpha(a)
        d = Image.new('RGBA', (C, C)); d.alpha_composite(s, (bb[0] - i // 2, bb[3] - h)); out.append(d)
    return out

ROW_NAMES = ['idle_d', 'idle_s', 'idle_u', 'walk_d', 'walk_s', 'walk_u', 'atk_d', 'atk_s', 'atk_u', 'hit', 'die']

def kenmi(path, cell):
    im = Image.open(path).convert('RGBA')
    get = lambda r: frames_in_row(im, r * cell, cell)
    idle = [get(0), get(1), get(2)]
    rows = {'idle_d': idle[0], 'idle_s': idle[1], 'idle_u': idle[2], 'walk_d': get(3), 'walk_s': get(4), 'walk_u': get(5),
            'atk_d': get(6), 'atk_s': get(7), 'atk_u': get(8), 'hit': get(11), 'die': get(9)}
    base = sorted(f.getbbox()[3] for f in idle[0])[len(idle[0]) // 2]
    return {k: place(v, cell, base) for k, v in rows.items()}

def kenmi_orc(path):   # the big orc sheets mix 32 px move cells with 64 px attack cells
    im = Image.open(path).convert('RGBA')
    g32 = lambda y: frames_in_row(im, y, 32); g64 = lambda y: frames_in_row(im, y, 64)
    idle_d = g32(0); base = sorted(f.getbbox()[3] for f in idle_d)[len(idle_d) // 2]
    rows = {'idle_d': (idle_d, 32), 'idle_s': (g32(32), 32), 'idle_u': (g32(64), 32), 'walk_d': (g32(96), 32), 'walk_s': (g32(128), 32), 'walk_u': (g32(160), 32),
            'atk_d': (g64(192), 64), 'atk_s': (g64(256), 64), 'atk_u': (g64(320), 64), 'hit': (g32(448)[:2], 32), 'die': (g32(384), 32)}
    # a 64 px attack cell holds the body where a 32 px cell would sit centred in it
    return {k: place(v, c, base + (16 if c == 64 else 0)) for k, (v, c) in rows.items()}

def side_sheet(path, rows_json, atk, die, hit):   # Minifolks animals: 32 px cells, one side view facing right
    im = art_bible(Image.open(path)); g = lambda r: frames_in_row(im, r * 32, 32)
    idle = g(0); base = sorted(f.getbbox()[3] for f in idle)[len(idle) // 2]
    R = {'idle_s': g(0), 'walk_s': g(1), 'atk_s': g(atk), 'hit': g(hit), 'die': g(die)}
    out = {k: place(v, 32, base) for k, v in R.items()}
    for a in ('idle', 'walk', 'atk'): out[a + '_d'] = out[a + '_u'] = out[a + '_s']
    return out

def slime(path):   # ASSET v1.0 (labels cropped off): 32 px cells; rows attack+fx, attack, fx, walk, idle; no hit or death
    im = art_bible(Image.open(path)); g = lambda r: frames_in_row(im, r * 32, 32)
    idle = g(4); base = sorted(f.getbbox()[3] for f in idle)[len(idle) // 2]
    out = {'idle_s': place(idle, 32, base), 'walk_s': place(g(3), 32, base), 'atk_s': place(g(0), 32, base)}
    out['hit'] = [out['idle_s'][0], white(out['idle_s'][0])]; out['die'] = squash(out['idle_s'][0])
    for a in ('idle', 'walk', 'atk'): out[a + '_d'] = out[a + '_u'] = out[a + '_s']
    return out

def pack(rows):
    """unique rows into one sheet; meta maps each row name to [sheet row, frame count]"""
    uniq, meta = [], {}
    for n in ROW_NAMES:
        fr = rows[n]; ix = next((i for i, u in enumerate(uniq) if u is fr), None)
        if ix is None: uniq.append(fr); ix = len(uniq) - 1
        meta[n] = [ix, len(fr)]
    cols = max(len(u) for u in uniq); sh = Image.new('RGBA', (cols * C, len(uniq) * C))
    for r, u in enumerate(uniq):
        for i, f in enumerate(u): sh.alpha_composite(f, (i * C, r * C))
    return sh, cols, meta

def enemies():
    if not os.path.isdir(KEN) or not os.path.isdir(ENS): return {}, {}
    K = lambda n: os.path.join(KEN, n + '.png'); E = lambda n: os.path.join(ENS, n + '.png')
    src = {
        'en_slime': lambda: slime(E('bog_slime')),
        'en_slime_b': lambda: slime(E('mire_slime')),
        'en_wolf': lambda: side_sheet(E('rootwood_briar_wolf'), None, atk=3, hit=6, die=7),
        'en_boar': lambda: side_sheet(E('rootwood_tusk_boar'), None, atk=3, hit=4, die=5),
        'en_stag': lambda: side_sheet(E('rootwood_wild_stag'), None, atk=3, hit=5, die=6),
        'en_bear': lambda: side_sheet(E('rootwood_bramble_bear'), None, atk=3, hit=6, die=7),
        'en_gob_thief': lambda: kenmi(K('Goblins/Goblin_Thief'), 32),
        'en_gob_mace': lambda: kenmi(K('Goblins/Goblin_Maceman'), 32),
        'en_gob_spear': lambda: kenmi(K('Goblins/Goblin_Spearman'), 48),
        'en_gob_archer': lambda: kenmi(K('Goblins/Goblin_Archer'), 48),
        'en_orc_archer': lambda: kenmi(K('Orcs/Orc_Archer'), 48),
        'en_orc_grunt': lambda: kenmi_orc(K('Orcs/Orc_Grunt')),
        'en_orc_chief': lambda: kenmi_orc(K('Orcs/Orc_Chief')),
    }
    A, M = {}, {}
    for k, f in src.items():
        sh, cols, meta = pack(f()); A[k] = sh; M[k] = {'cols': cols, 'rows': meta, 'side': k in ('en_slime', 'en_slime_b', 'en_wolf', 'en_boar', 'en_stag', 'en_bear')}
    # harmless forest animals (wander, flee): the deer and bunny
    for k, n, die in (('wl_deer', 'wildlife_deer', 5), ('wl_bunny', 'wildlife_bunny', 3)):
        rows = side_sheet(E(n), None, atk=1, hit=die - 1, die=die); sh, cols, meta = pack(rows); A[k] = sh; M[k] = {'cols': cols, 'rows': meta, 'side': True}
    return A, M

# ---------- scenery ----------
def boxes_of(name): return json.load(open(os.path.join(PC, name + '_boxes.json')))
def comps(im, gap=1, min_area=30):
    a = im.split()[3].load(); W, H = im.size; seen = set(); out = []
    for y in range(H):
        for x in range(W):
            if a[x, y] and (x, y) not in seen:
                st = [(x, y)]; seen.add((x, y)); x0 = x1 = x; y0 = y1 = y
                while st:
                    cx, cy = st.pop(); x0 = min(x0, cx); x1 = max(x1, cx); y0 = min(y0, cy); y1 = max(y1, cy)
                    for dx in range(-gap, gap + 1):
                        for dy in range(-gap, gap + 1):
                            nx, ny = cx + dx, cy + dy
                            if 0 <= nx < W and 0 <= ny < H and a[nx, ny] and (nx, ny) not in seen: seen.add((nx, ny)); st.append((nx, ny))
                if (x1 - x0 + 1) * (y1 - y0 + 1) >= min_area: out.append((x0, y0, x1 + 1, y1 + 1))
    return out

def log_sprite(n):
    """a fallen log lying across the ground (front-facing, 16 px tall): bark ramp, cut end with rings, moss and a fungus"""
    w = [40, 56, 30][n]; im = Image.new('RGBA', (w + 2, 18)); px = im.load()
    OUT, B0, B1, B2, B3 = (58, 58, 80), (92, 74, 68), (107, 75, 48), (123, 91, 58), (170, 143, 90)
    END0, END1, END2 = (182, 156, 133), (218, 164, 99), (224, 184, 112)
    M0, M1, M2 = (23, 112, 75), (38, 139, 73), (73, 169, 47)
    for x in range(1, w - 6):
        for y in range(3, 16):
            c = B0 if y >= 13 else B1 if y >= 10 else B2 if y >= 5 else B3
            if (x * 7 + y * 3) % 11 == 0 and 5 <= y < 13: c = B0   # bark grooves
            px[x, y] = c + (255,)
        px[x, 2] = OUT + (255,); px[x, 16] = OUT + (255,)
    for y in range(3, 16): px[0, y] = OUT + (255,)
    cx, cy = w - 6, 9   # the cut end: an ellipse with rings
    for y in range(1, 18):
        for x in range(w - 12, w + 2):
            dx, dy = (x - cx) / 6.0, (y - cy) / 7.5; r = dx * dx + dy * dy
            if r <= 1.0: px[x, y] = (OUT if r > .78 else END0 if r > .55 else END1 if r > .25 else END2 if r > .06 else END0) + (255,)
    for x in range(2, w - 10):   # moss on top
        if (x * 13) % 7 < 4: px[x, 3] = (M1 if x % 3 else M2) + (255,)
        if (x * 5) % 9 < 2: px[x, 2] = M0 + (255,); px[x, 4] = M0 + (255,)
    if n != 2:   # a little bracket fungus
        fx = w // 3
        for x in range(fx, fx + 5): px[x, 9] = (242, 178, 43, 255); px[x, 10] = (202, 136, 84, 255)
        px[fx - 1, 9] = OUT + (255,); px[fx + 5, 9] = OUT + (255,)
    return im

def scenery():
    A = {}
    veg, rock = Image.open(os.path.join(PC, 'vegetation.png')).convert('RGBA'), Image.open(os.path.join(PC, 'rocks.png')).convert('RGBA')
    vb, rb = boxes_of('vegetation'), boxes_of('rocks')
    cut = lambda im, b: im.crop((b[0], b[1], b[0] + b[2], b[1] + b[3]))
    for name, i in {'bush_g0': 0, 'bush_g1': 4, 'bush_g2': 8, 'bush_g3': 12, 'bush_g4': 13, 'bush_g5': 17, 'bush_l0': 1, 'bush_l1': 5, 'bush_l2': 14, 'bush_l3': 18,
                    'bush_o0': 2, 'bush_o1': 6, 'bush_r0': 7, 'deadtree_a': 92, 'deadtree_b': 90, 'twig_a': 88, 'twig_b': 89, 'twig_c': 93, 'twig_d': 94,
                    'branch_a': 100, 'branch_b': 101, 'branch_c': 102, 'mush_patch': 109, 'leaves_a': 115, 'leaves_b': 118, 'leaves_c': 119, 'leaves_d': 121,
                    'stones_a': 140, 'stones_b': 143, 'stones_c': 157}.items():
        A['rw_' + name] = cut(veg, vb[i])
    for name, i in {'boulder_a': 6, 'boulder_b': 7, 'boulder_c': 57, 'boulder_d': 58, 'boulder_g': 9, 'boulder_h': 10, 'rock_a': 4, 'rock_b': 5, 'rock_c': 8,
                    'rock_d': 11, 'rock_e': 56, 'rock_f': 59, 'crystal_a': 103, 'crystal_b': 107, 'crystal_c': 108}.items():
        A['rw_' + name] = cut(rock, rb[i])
    T = os.path.join(PC, 'trees'); L = lambda n: Image.open(os.path.join(T, n + '.png')).convert('RGBA')
    m1 = L('model01_size05'); b1 = comps(m1)
    for name, i in {'oak_g': 0, 'oak_y': 1, 'oak_dead': 2, 'oak_r': 4, 'oak_o': 5, 'stump': 8, 'stump_moss': 11}.items(): A['rw_' + name] = m1.crop(b1[i])
    m1s = L('model01_size04'); b1s = comps(m1s)
    for name, i in {'oak_g_s': 0, 'oak_y_s': 1, 'oak_dead_s': 2, 'oak_o_s': 9}.items(): A['rw_' + name] = m1s.crop(b1s[i])
    m2 = L('model02_size05'); b2 = comps(m2)
    for name, i in {'pine_dark': 0, 'pine': 1, 'pine_dead': 2, 'pine_b': 3, 'pine_c': 4}.items(): A['rw_' + name] = m2.crop(b2[i])
    m2s = L('model02_size04'); b2s = comps(m2s)
    for name, i in {'pine_s': 1, 'pine_dark_s': 0}.items(): A['rw_' + name] = m2s.crop(b2s[i])
    m3 = L('model03_size05')   # tall pines: pairs touch, so cut them on the grid
    for name, box in {'tall_g': (0, 0, 128, 256), 'tall_y': (128, 0, 256, 256), 'tall_dead': (256, 0, 384, 256), 'tall_b': (0, 256, 128, 512)}.items():
        t = m3.crop(box); A['rw_' + name] = t.crop(t.getbbox())
    for n in range(3): A[f'rw_log{n}'] = log_sprite(n)
    return A

def bram():
    try:
        import limezu_npc as LN
        if len(LN.FS) < 432: return None
        return smith(LN)
    except Exception:
        return None

def smith(LN, body=90, eyes=96, outfit=336, hair=214, beard=55):   # 4 Dec 2026: skin 89 was the grey one; warm skin, brown hair, orange beard
    """Bram Ironwood the blacksmith: charcoal work clothes under a leather apron, brown hair and an orange beard.
    The apron is drawn per frame on the outfit's own pixels: a bib and skirt down the front when he faces you,
    a strip on the leading side when he's side-on, and crossed straps from behind."""
    import numpy as np
    Li = lambda i: np.asarray(Image.open(LN.FS[i]).convert('RGBA'))
    O, E = Li(outfit), Li(eyes)
    base = Image.new('RGBA', (896, 640))
    for i in (body, eyes, outfit): base.alpha_composite(Image.open(LN.FS[i]).convert('RGBA'))
    B = np.asarray(base).copy()
    DK, MID, HI, BUCK = (107, 75, 48), (123, 91, 58), (181, 117, 77), (230, 174, 85)
    for r in range(3):
        for c in range(56):
            y0, x0 = r * 32, c * 16; om = O[y0:y0 + 32, x0:x0 + 16, 3] > 0; em = E[y0:y0 + 32, x0:x0 + 16, 3] > 0
            if om.sum() < 20: continue
            ys, xs = np.nonzero(om); top, bot = ys.min(), ys.max(); cx = (xs.min() + xs.max()) / 2
            leg = bot - 1                                  # leave the boots alone
            paint = np.zeros_like(om)
            if em.any():
                ex = np.nonzero(em)[1]; side = ex.mean() - cx
                if abs(side) < 1.5:                        # facing you: a bib from the chest and a skirt to the knee
                    for y in range(top + 2, leg):
                        half = 2 if y < top + 4 else 3
                        for x in range(int(cx - half + .5), int(cx + half + .5) + 1): paint[y, x] = True
                else:                                      # side-on: the apron's edge on the side he faces
                    xs_ = np.nonzero(om[top + 2:leg].any(0))[0]
                    edge = xs_.max() if side > 0 else xs_.min()
                    for y in range(top + 2, leg):
                        for x in (edge - 2, edge - 1, edge) if side > 0 else (edge, edge + 1, edge + 2): paint[y, x] = True
            else:                                          # from behind: two straps crossing on the back
                for k, y in enumerate(range(top + 2, min(top + 7, leg))):
                    paint[y, int(cx - 2 + k * .9)] = paint[y, int(cx + 2 - k * .9)] = True
            paint &= om
            cell = B[y0:y0 + 32, x0:x0 + 16]
            for y, x in zip(*np.nonzero(paint)):
                edge = not all(paint[y + dy, x + dx] if 0 <= y + dy < 32 and 0 <= x + dx < 16 else False for dy, dx in ((0, 1), (0, -1), (1, 0)))
                old = cell[y, x, :3].astype(int).sum()
                cell[y, x, :3] = DK if (edge or old < 200) else (HI if y == top + 2 else MID)
            if em.any() and abs(np.nonzero(em)[1].mean() - cx) < 1.5:   # a brass buckle at the waist
                wy = top + 5
                if wy < leg and paint[wy, int(cx)]: cell[wy, int(cx), :3] = BUCK
    top_l = Image.fromarray(B, 'RGBA')
    for i in (hair, beard): top_l.alpha_composite(Image.open(LN.FS[i]).convert('RGBA'))
    big = Image.new('RGBA', (56 * 48, 3 * 64))
    for r in range(3):
        for c in range(56): big.alpha_composite(top_l.crop((c * 16, r * 32, c * 16 + 16, r * 32 + 32)), (c * 48 + 16, r * 64 + 32))
    return big

# Rootwood's other villagers (6 Dec 2026, the developer's ask: "use the character creator to make them like the others"):
# body, eyes, outfit, hair, then any hat or glasses, in the same 48x64 farmer layout as Bram
VILLAGERS = {
    'iris': (90, 96, 354, 156),         # Iris Fenwick, the healer: long ginger hair, a green and white healer's top
    'rowan': (87, 96, 384, 241, 48),    # Rowan Vale, the rancher: a red beanie and a red work shirt (the brown hat and green shirt looked too much like Hollis)
    'abel': (90, 96, 403, 195, 63),     # Abel Ashgrove, the carpenter (was Mabel; the developer wanted a man): grey hair, round glasses, work dungarees
    # run surprises (7 Dec 2026): Bloombeast trainers met in the Rootwood (three looks, all in peaked caps) and the wandering trader (maroon hat, beard)
    'trainer_a': (84, 97, 300, 200, 19), 'trainer_b': (85, 95, 330, 140, 27), 'trainer_c': (87, 93, 360, 170, 31),
    'trader': (85, 96, 385, 150, 50, 46),
    # the Sunken Hollows villagers (10 Dec 2026, the developer: "make them in the creator", then "mix and match from both, I preferred the other ones"):
    # a name is a piece from the Modern Farm Farmer Generator (art_private/limezu_farmer_gen), a number a Character Generator layer as above;
    # the two generators share the same body and frames, so their pieces line up
    'fern': ('Body_2', 'Eyes_Green', 'Outfit_Dungarees_Green', 'Hairstyle_Long_Orange'),                  # Fern Mossley, the gardener: long ginger hair, green dungarees
    'arthur': ('Body_3', 'Eyes_Gray', 'Outfit_Laborer_Blue', 'Hairstyle_Balding_Gray', 52, 'Accessory_Straw_Hat_Black'),   # Arthur Deepwell, the fisherman: a white beard (Character Generator) under a straw hat, a blue work shirt
    'pip': ('Body_2', 'Eyes_Blue', 'Outfit_Vest_Brown_Light', 'Hairstyle_Unkept_Blonde', 66),             # Pip Thistledown, the shopkeeper: scruffy blond hair, round glasses (Character Generator), a light brown waistcoat
    'hazel': ('Body_4', 'Eyes_Brown', 'Outfit_Vest_Brown', 175),                                        # Hazel Copperpot, the tavern keeper: a grey-brown bun (Character Generator), a brown waistcoat
}
def villager(LN, layers):
    top_l = Image.new('RGBA', (896, 640))
    for i in layers:
        im = Image.open(LN.FS[i] if isinstance(i, int) else os.path.join(ROOT, 'art_private', 'limezu_farmer_gen', i + '.png')).convert('RGBA')
        top_l.alpha_composite(im.crop((0, 0, 896, min(im.height, 640))), (0, 0))
    big = Image.new('RGBA', (56 * 48, 3 * 64))
    for r in range(3):
        for c in range(56): big.alpha_composite(top_l.crop((c * 16, r * 32, c * 16 + 16, r * 32 + 32)), (c * 48 + 16, r * 64 + 32))
    return big
def villagers():
    try:
        import limezu_npc as LN
        if len(LN.FS) < 432: return {}
        fg = os.path.isdir(os.path.join(ROOT, 'art_private', 'limezu_farmer_gen'))
        return {k: villager(LN, v) for k, v in VILLAGERS.items() if fg or all(isinstance(i, int) for i in v)}
    except Exception:
        return {}

def _unused():
    try:
        pass
    except Exception:
        return None

def rootwood_assets(uri):
    A = {k: uri(v) for k, v in scenery().items()}
    E, M = enemies()
    for k, v in E.items(): A[k] = uri(v)
    b = bram()
    if b is not None: A['npc_bram'] = uri(b)
    for k, v in villagers().items(): A['npc_' + k] = uri(v)
    if M: A['ui_rw'] = json.dumps({'cell': C, 'base': BASE, 'en': M})
    return A

if __name__ == '__main__':   # preview sheet of everything
    import io
    A = scenery(); E, M = enemies()
    out = os.path.join(sys.argv[1] if len(sys.argv) > 1 else '/tmp', 'rootwood_preview.png')
    ims = list(A.values()) + [Image.open(io.BytesIO(b)) if isinstance(b, bytes) else b for b in []]
    W = 1400; x = y = rowh = 0; canvas = Image.new('RGBA', (W, 1600), (71, 151, 87, 255))
    for im in ims:
        if x + im.width > W: x = 0; y += rowh + 4; rowh = 0
        canvas.alpha_composite(im, (x, y)); x += im.width + 4; rowh = max(rowh, im.height)
    y += rowh + 8; x = 0
    for k, sh in E.items():
        r = M[k]['rows']; row = Image.new('RGBA', (C * 4 * 3, C), (0, 0, 0, 0))
        for j, n in enumerate(['idle_s', 'walk_s', 'atk_s', 'hit', 'die', 'atk_d']):
            ri, cnt = r[n]; f = sh.crop((0, ri * C, C, ri * C + C)); row.alpha_composite(f, (j * C, 0))
        if x + row.width > W: x = 0; y += C
        canvas.alpha_composite(row, (x, y)); x += 6 * C
    canvas.crop((0, 0, W, y + C)).save(out); print(out, len(A), 'scenery,', len(E), 'sheets')
