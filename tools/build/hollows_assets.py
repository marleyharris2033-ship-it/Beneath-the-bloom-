"""Foes and trainers for the Sunken Hollows (10 Dec 2026).

hollows_assets(A, uri) works on the ASSETS already in the build and returns new entries:
  en_sh_eye, en_sh_fly, en_sh_turtle, en_sh_hydra   Ranitaya Studio's Swamp Monsters (art_private/swamp_monsters, never committed;
                                                   credit Ranitaya Studio), put on the game's 64 px foe cells, feet on y = 56
  en_sh_gob, en_sh_spear, en_sh_slime, en_sh_hound,  older foes recoloured for the swamp (their sheets are taken from the build,
  en_sh_hunter, en_sh_brute, en_sh_chief             so this works without the private packs)
  npc_sh_trainer_a/b/c                               the trainers' looks recoloured into bog clothes (skin, hair and outlines kept)
and adds the new foes' rows to ui_rw. Without the swamp pack only the recoloured pieces are made; any already built stay.
"""
import base64, colorsys, io, json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from rootwood_assets import place, pack, art_bible, white, squash, C
SWAMP = os.path.join(ROOT, 'art_private', 'swamp_monsters')

def dec(u): return Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')

def recolour(im, fn):
    """fn(h, s, v) -> (h, s, v) in 0..1, for every pixel that isn't outline (dark and grey) or near white"""
    im = im.copy(); px = im.load(); cache = {}
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            k = (r, g, b)
            if k not in cache:
                h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                if (v < .38 and s < .45) or (s < .08 and v > .9): cache[k] = k
                else: h2, s2, v2 = fn(h, s, v); cache[k] = tuple(round(c * 255) for c in colorsys.hsv_to_rgb(h2 % 1, max(0, min(1, s2)), max(0, min(1, v2))))
            px[x, y] = cache[k] + (a,)
    return im

GREEN = lambda h: .17 < h < .5   # goblin and orc skin
def drowned(h, s, v):   # waterlogged: grey-teal skin, washed-out blue-grey cloth
    return (.5, s * .42, min(1, v * 1.05)) if GREEN(h) else (h * .25 + .58 * .75, s * .45, v * .82)
def boghunter(h, s, v):   # mud-brown skin, reed-green cloth
    return (.09, s * .7, v * .9) if GREEN(h) else (.23, s * .6 + .1, v * .85)
def mireogre(h, s, v):   # mossy grey-green hide, rotten teal cloth
    return (.3, s * .5, min(1, v * 1.12)) if GREEN(h) else (.47, s * .55, v * .95)
def warlord(h, s, v):   # drowned blue skin, dark bog-green cloth
    return (.53, s * .55, min(1, v * 1.15)) if GREEN(h) else (.33, s * .6, v * .95)
def sludge(h, s, v): return (.2 + (h - .3) * .3, s * .55, v * .78)   # murky olive slime
def fenhound(h, s, v): return (.22, s * .5 + .25, v * .88)   # a wolf gone mossy
RECOLOUR = {'en_sh_gob': ('en_gob_thief', drowned), 'en_sh_spear': ('en_gob_spear', drowned), 'en_sh_slime': ('en_slime', sludge), 'en_sh_hound': ('en_wolf', fenhound),
            'en_sh_hunter': ('en_orc_archer', boghunter), 'en_sh_brute': ('en_orc_grunt', mireogre), 'en_sh_chief': ('en_orc_chief', warlord)}

def strip(path, fw, flip=False):
    im = art_bible(Image.open(path)); n = im.width // fw
    fr = [im.crop((i * fw, 0, (i + 1) * fw, im.height)) for i in range(n)]
    fr = [f for f in fr if f.getbbox()]
    return [f.transpose(Image.FLIP_LEFT_RIGHT) for f in fr] if flip else fr

def put(rows, ref):
    """every frame on a 64 px cell, centred, the feet of the reference row on y = 56 (each view keeps its own feet line)"""
    out = {}
    for k, (fr, base) in rows.items():
        o = []
        for f in fr:
            d = Image.new('RGBA', (C, C)); d.alpha_composite(f, ((C - f.width) // 2, 56 - base)); o.append(d)
        out[k] = o
    return out

def feet(fr): b = sorted(f.getbbox()[3] for f in fr); return b[len(b) // 2]

def swamp_monsters():
    if not os.path.isdir(SWAMP): return {}
    P = lambda *p: os.path.join(SWAMP, *p); out = {}
    # the Three Eyed Ball: front 40 px frames, back 40, side 45 (faces right)
    E = lambda v, a, fw: strip(P('Three Eyed Ball', v, 'Three eyed Ball-%s.png' % a), fw)
    fd, fs, fu = E('Front Sheet', 'Idle', 40), E('Side Sheet', 'Idle', 45), E('Back Sheets', 'Idle', 40)
    rows = {'idle_d': (fd, feet(fd)), 'idle_s': (fs, feet(fs)), 'idle_u': (fu, feet(fu)), 'walk_d': (E('Front Sheet', 'Walk', 40), feet(fd)), 'walk_s': (E('Side Sheet', 'Walk', 45), feet(fs)),
            'walk_u': (E('Back Sheets', 'Walk', 40), feet(fu)), 'atk_d': (E('Front Sheet', 'Attack', 40), feet(fd)), 'atk_s': (E('Side Sheet', 'Attack', 45), feet(fs)), 'atk_u': (E('Back Sheets', 'Attack', 40), feet(fu)),
            'hit': (E('Front Sheet', 'Hit', 40), feet(fd)), 'die': (E('Front Sheet', 'Death', 40), feet(fd))}
    out['en_sh_eye'] = put(rows, None)
    # the Fly: 48 px frames, its side view faces left (mirrored); it flies, so its idle and walk are the same beat; it hovers off the ground
    F = lambda v, a, fl=False: strip(P('Fly', v, 'Fly-%s.png' % a), 48, fl)
    fd, fs, fu = F('Front Sheets', 'Fly'), F('Side Sheets', 'Fly', True), F('Back Sheets', 'Fly')
    hover = lambda fr: feet(fr) + 6
    rows = {'idle_d': (fd, hover(fd)), 'idle_s': (fs, hover(fs)), 'idle_u': (fu, hover(fu)), 'atk_d': (F('Front Sheets', 'Attack'), hover(fd)), 'atk_s': (F('Side Sheets', 'Attack', True), hover(fs)),
            'atk_u': (F('Back Sheets', 'Attack'), hover(fu)), 'hit': (F('Front Sheets', 'Hit'), hover(fd)), 'die': (F('Front Sheets', 'Death'), hover(fd))}
    o = put(rows, None); o['walk_d'], o['walk_s'], o['walk_u'] = o['idle_d'], o['idle_s'], o['idle_u']; out['en_sh_fly'] = o
    # the Spiky Turtle: 48 px frames, side faces right; idle is one frame
    U = lambda v, a: strip(P('Spikey Turtle', v, 'Spiky Turtle-%s.png' % a), 48)
    wd, ws, wu = U('Front Sheets', 'Walk'), U('Side Sheets', 'Walk'), U('Back Sheets', 'Walk')
    rows = {'idle_d': (U('Front Sheets', 'Idle'), feet(wd)), 'idle_s': (U('Side Sheets', 'Idle'), feet(ws)), 'idle_u': (U('Back Sheets', 'Idle'), feet(wu)), 'walk_d': (wd, feet(wd)), 'walk_s': (ws, feet(ws)), 'walk_u': (wu, feet(wu)),
            'atk_d': (U('Front Sheets', 'Attack'), feet(wd)), 'atk_s': (U('Side Sheets', 'Attack'), feet(ws)), 'atk_u': (U('Back Sheets', 'Attack'), feet(wu)), 'hit': (U('Front Sheets', 'Hit'), feet(wd)), 'die': (U('Front Sheets', 'Death'), feet(wd))}
    out['en_sh_turtle'] = put(rows, None)
    # the Plant Monster: rooted (no walk, one view), 92 px frames; it bites forward, left and right
    L = lambda a: strip(P('Plant Monster', 'Sheets', 'Plant Monster-%s.png' % a), 92)
    idle = L('Idle'); b = feet(idle)
    rows = {'idle_d': (idle, b), 'atk_d': (L('Front Attack'), b), 'atk_s': (L('Right Attack'), b), 'hit': (L('Hit'), b), 'die': (L('Death'), b)}
    o = put(rows, None); o['idle_s'] = o['idle_u'] = o['walk_d'] = o['walk_s'] = o['walk_u'] = o['idle_d']; o['atk_u'] = o['atk_d']; out['en_sh_hydra'] = o
    return out

def sheet_rows(sh, meta, cols):
    """undo pack(): the rows of an existing foe sheet as frame lists, by row name"""
    rows = {}
    for n, (r, k) in meta['rows'].items():
        rows[n] = [sh.crop((i * C, r * C, (i + 1) * C, (r + 1) * C)) for i in range(k)]
    return rows

def trainer_look(im, scheme):
    """clothes and hats into bog colours: each hue band of the outfit gets a new hue; skin, hair, outlines and whites stay"""
    def fn(h, s, v):
        if .02 < h < .12 and .2 < s < .62 and v > .55: return h, s, v   # skin
        for lo, hi, nh, sm, vm in scheme:
            if lo <= h < hi or (lo > hi and (h >= lo or h < hi)): return nh, s * sm, v * vm
        return h, s, v
    return recolour(im, fn)
TRAINERS = {   # hue band (0..1, may wrap) -> new hue, saturation and value multipliers
    'sh_trainer_a': [(.18, .45, .23, .85, .82), (.7, .95, .08, .6, .8)],     # green cap -> reed olive, purple shirt -> peat brown
    'sh_trainer_b': [(.5, .72, .45, .7, .8), (.95, .05, .14, .7, .85)],      # blue cap and coat -> murky teal, red shirt -> marigold
    'sh_trainer_c': [(.7, .95, .3, .55, .7), (.18, .45, .12, .8, .9)],       # purple cap and coat -> bog green, green trim -> mud
}

# stand-in pictures for the Hollows' items (10 Dec 2026, the loot plan): each the nearest existing picture recoloured, until drawn ones come
def hue_to(h2, sm=1, vm=1, only=None, grey=None):
    """a recolour: pixels whose hue is in `only` (lo, hi) (all if None) go to hue h2; greys (metal) go to h2 at saturation `grey` if given"""
    def fn(h, s, v):
        if grey is not None and s < .16: return h2, grey, v
        if only and not (only[0] <= h < only[1]): return h, s, v
        return h2, s * sm, min(1, v * vm)
    return fn
WOOD = (.02, .14)
ITEM_ART = {   # new key: (source key, recolour)
    'i_mirewillow_log': ('i_ironbark_log', hue_to(.17, .75, 1.15, grey=.35)), 'i_mirewillow_seed': ('i_ironbark_seed', hue_to(.19, .8)),
    'i_bog_reed': ('sh_reeds', None), 'i_peat': ('i_coal', hue_to(.07, 1, 1.25, grey=.45)),
    'i_marshlily': ('i_herb', hue_to(.94, .4, 1.15, only=(.6, .99))), 'i_s_marshlily': ('i_s_herb', hue_to(.94, .4, 1.15, only=(.6, .99))),
    'crops_marsh': ('crops_herb', hue_to(.94, .4, 1.15, only=(.6, .99))),
    'i_mirewillow_bow': ('i_bow', hue_to(.19, .8, 1, only=WOOD)), 'i_mirewillow_staff': ('i_oak_staff', hue_to(.19, .8, 1, only=WOOD)),
    'i_mirewillow_shield': ('i_wooden_shield', hue_to(.19, .8, 1, only=WOOD)), 'i_willow_rod': ('i_oak_staff', hue_to(.16, .6, 1.1, only=WOOD)),
    'i_reed_bait': ('i_s_herb', hue_to(.14, .7)), 'i_reed_net': ('sh_cattails', hue_to(.1, .6, .8)), 'i_reed_bedding': ('sh_reeds', hue_to(.12, .6, 1.1)),
    'o_reed_basket': ('fu_f_basket', hue_to(.14, .8, 1, only=WOOD)), 'o_willow_chair': ('fu_f_chair', hue_to(.13, .5, .95, only=WOOD)),
    'o_willow_bench': ('o_bench', hue_to(.13, .5, .95, only=WOOD)), 'o_swamp_lantern': ('sh_lantern_lit', None), 'o_reed_thatch': ('sh_reeds', None),
    'o_reed_net': ('sh_cattails', hue_to(.12, .7, .9)),
    'i_mire_fang': ('i_iron_dagger', hue_to(.5, .6, 1, grey=.35)), 'i_bogvine_trident': ('i_iron_trident', hue_to(.42, .6, 1, grey=.35)),
    'i_bm_helm': ('i_iron_helm', hue_to(.5, .6, 1, grey=.3)), 'i_bm_boots': ('i_leather_boots', hue_to(.33, .7)),
    'i_vine_hoe': ('i_iron_hoe', hue_to(.3, .6, 1, grey=.35)), 'i_angler_trident': ('i_iron_trident', hue_to(.58, .6, 1, grey=.35)),
    'i_pips_pack': ('i_bag', None), 'i_bog_pearl': ('i_crystal', lambda h, s, v: (.9, s * .18, min(1, v * 1.15))), 'i_glowfin': ('i_carp', hue_to(.48, 1.1, 1.15)), 'i_chef_hat': ('i_straw_hat', lambda h, s, v: (h, s * .08, min(1, v * 1.3))),
}
def hollows_items(A, uri):
    out = {}
    for k, (src, fn) in ITEM_ART.items():
        if src not in A: continue
        im = dec(A[src]); out[k] = uri(recolour(im, fn) if fn else im)
    if 'sh_cattails' in A:   # a reed screen: three cattail clumps side by side, 3 tiles wide
        c = dec(A['sh_cattails']); sc = Image.new('RGBA', (48, c.height))
        for i, x in enumerate((0, 15, 30)): sc.alpha_composite(c if i != 1 else c.transpose(Image.FLIP_LEFT_RIGHT), (x, 0))
        out['o_reed_screen'] = uri(sc)
    return out

def hollows_assets(A, uri):
    out = hollows_items(A, uri)
    M = json.loads(A['ui_rw']) if 'ui_rw' in A else None
    if M is None: return out
    # the swamp pack's four monsters
    for k, rows in swamp_monsters().items():
        sh, cols, meta = pack(rows); out[k] = uri(sh); M['en'][k] = {'cols': cols, 'rows': meta, 'side': False}
    # older foes recoloured
    for k, (src, fn) in RECOLOUR.items():
        if src not in A or src not in M['en']: continue
        out[k] = uri(recolour(dec(A[src]), fn)); M['en'][k] = dict(M['en'][src])
    # the developer's own drawings of six of them (10 Dec 2026, cut by tools/art/cut_swamp_foes.py) replace the recoloured stand-ins
    FD = os.path.join(ROOT, 'art', 'sunken_hollows', 'foes')
    for k in RECOLOUR:
        f = os.path.join(FD, k + '.png')
        if os.path.exists(f): out[k] = uri(Image.open(f).convert('RGBA')); M['en'][k] = json.load(open(os.path.join(FD, k + '.json')))
    # the Bog Mother (10 Dec 2026, the story: she is Marigold, Hollis's old partner, a great swamp toad driven mad by the King's seal). Until
    # her own art comes she is Croakle's sheet made bog-dark and half as big again, on the guardian's 64 px cells; Marigold calm (at Hollis's
    # camp afterwards) is the same toad in warm moss and marigold colours, on Croakle's own 40 px Bloombeast layout
    if 'mon_croakle' in A:
        cro = dec(A['mon_croakle']); CC = cro.width // 4
        def corrupt(h, s, v):
            if h < .06 or h > .9: return .27, s * .55, v * .5      # red hide -> black-green bog
            if h < .16: return .2, s * .7, v * .72                # fire belly -> sickly yellow-green
            return h, s, v
        def calm(h, s, v):
            if h < .06 or h > .9: return .26, s * .7, min(1, v * .95)   # moss green
            if h < .16: return .09, min(1, s * 1.05), min(1, v * 1.05)   # marigold belly
            return h, s, v
        big = recolour(cro, corrupt); S2 = round(CC * 1.5); rows = {}
        for name, (r, n) in {'idle_d': (10, 4), 'idle_s': (12, 4), 'idle_u': (13, 4), 'walk_d': (0, 4), 'walk_s': (2, 4), 'walk_u': (3, 4), 'atk_d': (4, 4), 'atk_s': (6, 4), 'atk_u': (7, 4), 'hit': (8, 2), 'die': (9, 4)}.items():
            fr = []
            for i in range(n):
                f = big.crop((i * CC, r * CC, (i + 1) * CC, (r + 1) * CC)).resize((S2, S2), Image.NEAREST); d = Image.new('RGBA', (C, C))
                d.alpha_composite(f, ((C - S2) // 2, 56 - round((CC - 3) * 1.5))); fr.append(d)
            rows[name] = fr
        if not os.path.exists(os.path.join(FD, 'en_sh_chief.png')):
            sh, cols, meta = pack(rows); out['en_sh_chief'] = uri(sh); M['en']['en_sh_chief'] = {'cols': cols, 'rows': meta, 'side': False}
    # their own drawings (10 Dec 2026, the developer's two ChatGPT sheets, cut by tools/art/cut_swamp_foes.py): the Bog Mother on the foe
    # layout (already picked up above, as en_sh_chief is in RECOLOUR) and Marigold freed, wl_marigold (64 px; rows idle, walk, eat, sleep, side)
    f = os.path.join(FD, 'wl_marigold.png')
    if os.path.exists(f): out['wl_marigold'] = uri(Image.open(f).convert('RGBA'))
    for k, sc in TRAINERS.items():
        s = 'npc_trainer_' + k[-1]
        if s in A: out['npc_' + k] = uri(trainer_look(dec(A[s]), sc))
    out['ui_rw'] = json.dumps(M)
    return out

if __name__ == '__main__':   # preview: each new foe's first idle frame and the trainers, beside the farmer
    sys.path.insert(0, '/tmp')
    s = open(os.path.join(ROOT, 'docs', 'index.html')).read(); i = s.index('const ASSETS = ') + 15
    A = json.JSONDecoder().raw_decode(s[i:])[0]
    U = lambda im: 'x'
    R = {}
    def keep(im): R[len(R)] = im; return 'data:image/png;base64,' + base64.b64encode((lambda b: (im.save(b, 'PNG'), b.getvalue())[1])(io.BytesIO())).decode()
    o = hollows_assets(A, keep); M = json.loads(o['ui_rw'])
    farmer = dec(A['farmer']).crop((0, 0, 64, 64))
    tiles = [farmer]
    for k in ['en_sh_eye', 'en_sh_fly', 'en_sh_turtle', 'en_sh_hydra', 'en_sh_gob', 'en_sh_spear', 'en_sh_slime', 'en_sh_hound', 'en_sh_hunter', 'en_sh_brute', 'en_sh_chief']:
        if k not in o: continue
        sh = dec(o[k]); m = M['en'][k]
        for row in ('idle_d', 'idle_s', 'atk_d'):
            r = m['rows'][row][0]; tiles.append(sh.crop((0, r * C, C, (r + 1) * C)))
    for k in ('npc_sh_trainer_a', 'npc_sh_trainer_b', 'npc_sh_trainer_c'):
        if k in o: f = 75; tiles.append(dec(o[k]).crop(((f % 56) * 48, (f // 56) * 64, (f % 56) * 48 + 48, (f // 56) * 64 + 64)))
    W = Image.new('RGBA', (len(tiles) * 66 if len(tiles) < 14 else 14 * 66, ((len(tiles) + 13) // 14) * 66), (83, 140, 80, 255))
    for n, t in enumerate(tiles): W.alpha_composite(t, ((n % 14) * 66, (n // 14) * 66))
    W.resize((W.width * 3, W.height * 3), Image.NEAREST).save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/hollows_foes.png')
