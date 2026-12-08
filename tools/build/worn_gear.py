"""Worn gear for the build (8 Dec 2026, the developer: "Put all of these in the game").

- The hand-drawn head pieces (tools/art/draw_headgear.py -> art/farmer_gear/headgear_drawn.png: hood, wizard hat, plumed helm, horned helm)
  become hg_<name>_<dir> like the developer's own headgear.
- ui_wear: for every picture a worn piece is recoloured from (an armour layer, a head piece or the shield), the darkest and lightest
  brightness of the colours that take the new material, and the colours that stay as they are (outlines, skin, a plume, horns). The game
  (wearPaint in src/game.js) maps each colour's brightness between those two onto the material's ramp, so a picture's colours land on the
  ramp the same way whichever farmer sheet it comes from.
- ui_hand: where the farmer's hand is in each standing and walking frame (the weapon you hold is drawn there, src/game.js syncGear).
- hd_<kind>_<front|side> and ui_held: the drawn weapons in the hand (tools/art/draw_held.py) and where the hand grips each.
"""
import base64, io, json, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIRS = ('down', 'left', 'right', 'up')
# never recoloured: the outline and its lighter partner, skin, and the drawn plume and horns
KEEP = [(58, 58, 80), (70, 70, 94), (255, 203, 176), (246, 174, 159)]
KEEP_MORE = {'plumed_helm': [(161, 79, 68), (107, 56, 59), (203, 42, 42)], 'horned_helm': [(182, 156, 133), (113, 100, 103), (235, 228, 242)]}
BODY = ('fiber_tunic', 'leather_vest', 'bark_armour', 'iron_chestplate', 'wool_cloak', 'fiber_boots', 'leather_boots', 'iron_boots')
HEAD = ('iron_helm', 'wooden_shield', 'hood', 'wizard_hat', 'plumed_helm', 'horned_helm')


def _img(A, k): return Image.open(io.BytesIO(base64.b64decode(A[k].split(',', 1)[1]))).convert('RGBA')


def _range(ims, keep):
    cs = set()
    for im in ims:
        for (n, c) in im.getcolors(1 << 20) or []:
            if c[3] and c[:3] not in keep: cs.add(c[:3])
    L = [r * .3 + g * .59 + b * .11 for r, g, b in cs]
    return [round(min(L), 2), round(max(L), 2)] if L else [0, 255]


def _hands(farmer, gear):
    """The farmer's hand in each standing and walking frame: a patch of skin below the head (rows 1 and 2 of the sheet, 6 frames a
    direction in the order right, up, left, down). Facing you it's the hand on your left (his right), facing away the one on your right,
    side on the one nearer you. Where that hand is hidden behind him, the frame before's (or after's) stands in."""
    px = farmer.load(); cols = farmer.width // 48; out = {}
    skin = lambda p: p[3] and p[0] > 200 and p[1] > 140 and p[2] > 100
    for row in (1, 2):
        for k, d in enumerate(('right', 'up', 'left', 'down')):
            got = []
            for i in range(6):
                n = row * 56 + k * 6 + i; r, c = divmod(n, cols); ax, ay = gear[str(n)][:2] if isinstance(gear, dict) else gear[n][:2]
                pts = [(x, y) for y in range(ay + 14, 64) for x in range(48) if skin(px[c * 48 + x, r * 64 + y])]
                blobs = []   # joined patches of at least two pixels (the shirt has single skin-coloured stitches)
                for p in pts:
                    for b in blobs:
                        if any(abs(p[0] - q[0]) <= 1 and abs(p[1] - q[1]) <= 1 for q in b): b.append(p); break
                    else: blobs.append([p])
                blobs = [b for b in blobs if len(b) >= 2]
                mid = lambda b: (sum(q[0] for q in b) / len(b), max(q[1] for q in b))
                pick = None
                if d == 'down': cand = [b for b in blobs if mid(b)[0] < ax - 2]; pick = min(cand, key=lambda b: mid(b)[0]) if cand else None
                elif d == 'up': cand = [b for b in blobs if mid(b)[0] > ax + 2]; pick = max(cand, key=lambda b: mid(b)[0]) if cand else None
                elif blobs: pick = max(blobs, key=lambda b: (len(b), -abs(mid(b)[0] - ax)))
                got.append((n, (round(mid(pick)[0] - .01), mid(pick)[1]) if pick else None))
            for j, (n, h) in enumerate(got):
                for step in (1, -1, 2, -2, 3):
                    if h is None: h = got[(j + step) % 6][1]
                out[n] = [int(h[0]), int(h[1])] if h else [24, 58]
    return out


def worn_gear_assets(A, uri):
    out = {}
    HG = Image.open(os.path.join(ROOT, 'art', 'farmer_gear', 'headgear_drawn.png')).convert('RGBA')
    names = json.load(open(os.path.join(ROOT, 'art', 'farmer_gear', 'headgear_drawn.json')))
    pics = {}
    for r, n in enumerate(names):
        for c, d in enumerate(DIRS):
            im = HG.crop((c * 32, r * 32, c * 32 + 32, r * 32 + 32)); out[f'hg_{n}_{d}'] = uri(im); pics.setdefault(n, []).append(im)
    wear = {}
    for s in BODY:
        keep = KEEP + KEEP_MORE.get(s, []); wear[s] = {'r': _range([_img(A, f'ar_{s}_farmer')], set(keep)), 'k': [list(c) for c in keep]}
    for s in HEAD:
        keep = KEEP + KEEP_MORE.get(s, []); ims = pics.get(s) or [_img(A, f'hg_{s}_{d}') for d in DIRS]
        wear[s] = {'r': _range(ims, set(keep)), 'k': [list(c) for c in keep]}
    out['ui_wear'] = json.dumps(wear)
    gear = json.loads(A['ui_gear'])['farmer']
    out['ui_hand'] = json.dumps(_hands(_img(A, 'farmer'), gear))
    # weapons in the hand (tools/art/draw_held.py): hd_<kind>_front and hd_<kind>_side, and where the hand holds each (ui_held)
    HP = Image.open(os.path.join(ROOT, 'art', 'farmer_gear', 'held_drawn.png')).convert('RGBA')
    held = json.load(open(os.path.join(ROOT, 'art', 'farmer_gear', 'held_drawn.json')))
    for k, m in held.items():
        for c, v in enumerate(('front', 'side')): out[f'hd_{k}_{v}'] = uri(HP.crop((c * 24, m['row'] * 24, c * 24 + 24, m['row'] * 24 + 24)))
    out['ui_held'] = json.dumps({k: {'front': m['front'], 'side': m['side']} for k, m in held.items()})
    return out
