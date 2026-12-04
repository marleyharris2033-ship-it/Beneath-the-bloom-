"""The village in the opening dream, laid out from LimeZu's free Serene Village (revamped) tileset (the developer sent it on 4 Dec 2026:
"Just use these to create a village"). Two pictures, each 608 x 304:
  dream_town  the village in its prime: two rows of houses either side of a dirt street, lanes, a cobbled square left clear in the
              middle of the back row for the Rootgate, fences, planters, mailboxes, signs and trees
  dream_ruin  the same ground years later: no houses or roads, only grass, trees, rocks and bits of fence
The pack is kept in art_private/serene_village (git-ignored); it already uses the game's outline colour. Without it nothing is returned
and the pictures already in the build stay. The scene (Dream in src/game.js) puts the Rootgate, people and Fablemon on top:
the middle of the street is at the picture's (304, 160)."""
import os, random, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(ROOT, 'art_private', 'serene_village', 'SERENE_VILLAGE_REVAMPED')
W, H, T = 608, 304, 16
def parts():
    """Every separate drawing on the sheet, numbered the same way each time (by row of 16, then by x)."""
    im = Image.open(os.path.join(D, 'Serene_Village_16x16.png')).convert('RGBA'); a = np.asarray(im)
    lab, n = ndimage.label(a[..., 3] > 0, structure=np.ones((3, 3))); sl = ndimage.find_objects(lab)
    items = [(i, s) for i, s in enumerate(sl) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) >= 60]; items.sort(key=lambda t: (t[1][0].start // 16, t[1][1].start)); out = []
    for i, s in items:
        piece = im.crop((s[1].start, s[0].start, s[1].stop, s[0].stop)); m = Image.fromarray(((lab[s] == i + 1) * 255).astype(np.uint8)); pc = Image.new('RGBA', piece.size); pc.paste(piece, (0, 0), m); out.append(pc)
    return im, out
def dream_town_assets(uri):
    if not os.path.isdir(D): return {}
    sheet, P = parts(); auto = Image.open(os.path.join(D, 'Construct 3', 'Autotiles_no_inner_corners_16x16.png')).convert('RGBA'); rnd = random.Random(7)
    at = lambda c, r: auto.crop((c * T, r * T, c * T + T, r * T + T)); GRASS = at(0, 0); DIRT = sheet.crop((160, 32, 176, 48)); COB = sheet.crop((16, 64, 32, 80))
    def base():
        im = Image.new('RGBA', (W, H))
        for y in range(0, H, T):
            for x in range(0, W, T): im.paste(GRASS, (x, y))
        return im
    put = lambda im, p, x, by: im.alpha_composite(p, (int(x), int(by - p.height)))   # x = left edge, by = the line its foot stands on
    third = lambda p, k: p.crop((0, k * p.height // 3, p.width, (k + 1) * p.height // 3)).crop(p.crop((0, k * p.height // 3, p.width, (k + 1) * p.height // 3)).getbbox())
    tree1 = lambda k: P[10].crop((k * P[10].width // 4, 0, (k + 1) * P[10].width // 4, P[10].height))
    # ---- in its prime ----
    A = base()
    def hroad(y, x0, x1):   # a street two tiles deep: grass above fades into it, and out of it below
        for x in range(x0, x1, T): A.paste(at(2, 3), (x, y - T)); A.paste(DIRT, (x, y)); A.paste(DIRT, (x, y + T)); A.paste(at(2, 1), (x, y + 2 * T))
    def vroad(x, y0, y1):   # a lane two tiles wide
        for y in range(y0, y1, T): A.paste(at(3, 2), (x - T, y)); A.paste(DIRT, (x, y)); A.paste(DIRT, (x + T, y)); A.paste(at(1, 2), (x + 2 * T, y))
    vroad(208, 192, H); vroad(368, 192, H); vroad(64, 48, 128); vroad(512, 48, 128); hroad(144, 0, W)
    for x in (64, 80, 512, 528): A.paste(DIRT, (x, 128))
    for x in (208, 224, 368, 384): A.paste(DIRT, (x, 176))
    for y in (112, 128):   # the square under the Rootgate: bare earth with cobbles down the middle
        A.paste(at(3, 2), (224, y)); A.paste(at(1, 2), (368, y))
        for x in range(240, 368, T):
            A.paste(DIRT, (x, y))
            if 256 <= x < 352: A.alpha_composite(COB, (x, y))
    for x in range(240, 368, T): A.paste(at(2, 3), (x, 96))
    for x in range(0, W, 96): put(A, P[3] if (x // 96) % 2 else P[24], x - 10, 44)   # the wood behind the village
    for x in (-8, 150, 420, 560): put(A, P[15], x, 300)
    back = [(37, 4), (43, 100), (61, 150), (50, 392), (40, 466), (59, 540)]; front = [(35, 14), (46, 62), (58, 148), (52, 408), (38, 458), (64, 548)]
    for i, x in back: put(A, P[i], x, 136)
    for i, x in front: put(A, P[i], x, 252)
    for k, x in enumerate((84, 226, 372, 524)): put(A, tree1(k), x, 110)
    for i, x, by in [(31, 134, 140), (32, 196, 140), (31, 444, 140), (33, 506, 140), (32, 46, 258), (31, 132, 258), (33, 446, 258), (32, 528, 258), (9, 228, 196), (9, 366, 196), (9, 2, 140), (9, 592, 140),
                     (4, 222, 268), (6, 240, 284), (5, 356, 270), (7, 386, 286), (8, 20, 198), (6, 580, 200), (12, 248, 262), (12, 330, 262), (21, 300, 292), (14, 196, 198), (19, 396, 198)]: put(A, P[i], x, by)
    for k, (x, by) in enumerate([(82, 142), (382, 142), (118, 258), (500, 258)]): put(A, third(P[23], 1 + k % 2), x, by)
    put(A, third(P[23], 0), 344, 140)
    # ---- years later ----
    B = base()
    for x in range(0, W, 96): put(B, P[3] if (x // 96) % 2 else P[24], x - 10, 44)
    for x in (-8, 150, 420, 560): put(B, P[15], x, 300)
    for k, x in enumerate((84, 226, 372, 524)): put(B, tree1(k), x, 110)
    for i, x, by in [(15, 18, 150), (15, 470, 146), (15, 96, 262), (15, 548, 268), (29, 150, 136), (28, 402, 134), (25, 60, 250), (26, 430, 252), (16, 520, 140), (20, 200, 196), (21, 372, 200), (20, 300, 292), (9, 120, 196), (9, 470, 204),
                     (9, 250, 250), (9, 340, 262), (17, 34, 140), (18, 150, 256), (17, 580, 256), (54, 262, 160), (56, 336, 172), (55, 300, 184), (11, 196, 150)]: put(B, P[i], x, by)
    for _ in range(26): put(B, P[rnd.choice((47, 48, 49))], rnd.randrange(8, W - 16), rnd.randrange(60, H - 6))   # mushrooms where the streets were
    return { 'dream_town': uri(A), 'dream_ruin': uri(B) }
if __name__ == '__main__':
    import io, base64
    out = dream_town_assets(lambda im: im)
    for k, im in out.items(): im.save('/tmp/' + k + '.png'); print(k, im.size)
