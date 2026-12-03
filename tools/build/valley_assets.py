"""Extra valley art for the Beneath the Bloom demo: the blossoming Rootgate and small ground decorations.

Source: Pixel Crawler - Free Pack by Anokolisa (commercial use and edits allowed; credit optional),
already recoloured to the Art Bible palette and kept in art/pixel_crawler/.
Used by build_demo.py and build_demo_lite.py: valley_assets(uri) -> {key: data-uri}.
"""
import json, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PC = os.path.join(ROOT, 'art', 'pixel_crawler')


def _L(n):
    return Image.open(os.path.join(PC, n)).convert('RGBA')


def _hex(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def _lum(c):
    return .299 * c[0] + .587 * c[1] + .114 * c[2]


def _greenish(c):
    return c[1] > c[0] + 8 and c[1] >= c[2] - 10


def _blossom(im):
    """Leaves -> blossom pinks and creams (Art Bible colours), matched by brightness order; trunk pixels removed."""
    ramp = [_hex(h) for h in ('#6B383B', '#7D3846', '#941366', '#AA5E56', '#B57972', '#C49D85', '#D8D0E0', '#EBE4F2')]
    out = im.copy(); px = out.load(); src = im.load()
    cols = sorted({src[x, y][:3] for x in range(im.width) for y in range(im.height) if src[x, y][3] and _greenish(src[x, y][:3])}, key=_lum)
    lo, hi = _lum(cols[0]), _lum(cols[-1])
    m = {c: ramp[min(len(ramp) - 1, int((_lum(c) - lo) / max(1, hi - lo) * len(ramp)))] for c in cols}
    for x in range(im.width):
        for y in range(im.height):
            p = src[x, y]
            if not p[3]: continue
            if p[:3] in m: px[x, y] = m[p[:3]] + (p[3],)
            elif _lum(p[:3]) > 70: px[x, y] = (0, 0, 0, 0)  # trunk and branches (the dark outline stays)
    return out


def rootgate():
    """The Rootgate in bloom: three bare oak trunks fused into one, crowned with blossoming canopies (224 x 232)."""
    oak = _L('oak_big.png')
    leaves = _blossom(oak.crop((1, 0, 107, 160)))
    bare = oak.crop((225, 2, 325, 160))
    im = Image.new('RGBA', (224, 232), (0, 0, 0, 0))
    for dx in (40, 62, 84):
        im.alpha_composite(bare, (dx, 232 - 158))
    for x, y in [(24, 8), (94, 4), (0, 52), (118, 52), (59, 44)]:
        im.alpha_composite(leaves, (x, y))
    return im


DECO = {   # key: (sheet, box index)
    'dc_fern_a': ('vegetation', 21), 'dc_fern_b': ('vegetation', 22), 'dc_fern_c': ('vegetation', 45), 'dc_fern_d': ('vegetation', 46),
    'dc_sprout_a': ('vegetation', 24), 'dc_sprout_b': ('vegetation', 29), 'dc_sprout_c': ('vegetation', 43), 'dc_sprout_d': ('vegetation', 38),
    'dc_reeds': ('vegetation', 34), 'dc_cattail': ('vegetation', 35), 'dc_cattail_s': ('vegetation', 36),
    'dc_foxglove': ('vegetation', 27), 'dc_foxglove_s': ('vegetation', 31),
    'dc_mush_big': ('vegetation', 108), 'dc_mush_red': ('vegetation', 116), 'dc_mush_blue': ('vegetation', 117),
    'dc_pebble_a': ('rocks', 29), 'dc_pebble_b': ('rocks', 27), 'dc_pebble_c': ('rocks', 33), 'dc_pebble_d': ('rocks', 42),
}
WEEDS = [38, 21, 35, 59]
FLOWERS = [122, 123, 125, 126, 133, 135, 137, 144, 146, 147, 159, 161, 163]


def valley_assets(uri):
    sheets = {n: _L(n + '.png') for n in ('vegetation', 'rocks')}
    boxes = {n: json.load(open(os.path.join(PC, n + '_boxes.json'))) for n in ('vegetation', 'rocks')}
    crop = lambda n, i: sheets[n].crop((boxes[n][i][0], boxes[n][i][1], boxes[n][i][0] + boxes[n][i][2], boxes[n][i][1] + boxes[n][i][3]))
    A = {}
    # the ancient site round the Rootgate: the user's sheet, cut to native pixels by cut_ancient_site.py
    AS = os.path.join(ROOT, 'art', 'ancient_site')
    for n in json.load(open(os.path.join(AS, 'pieces.json'))):
        A['site_' + n] = uri(Image.open(os.path.join(AS, n + '.png')).convert('RGBA'))
    for k, (n, i) in DECO.items():
        A[k] = uri(crop(n, i))
    for j, i in enumerate(FLOWERS):
        A[f'dc_flower_{j}'] = uri(crop('vegetation', i))
    # harvestable tall grass (cut it for fiber): Pixel Crawler plants turned straw-gold with a slate outline, so it stands out from the green ground and the plants that are only decoration
    STRAW = [(123, 91, 58), (181, 117, 77), (218, 164, 99), (224, 184, 112), (248, 210, 57)]
    for j, i in enumerate(WEEDS):
        im = crop('vegetation', i); w, h = im.size; out = Image.new('RGBA', (w + 2, h + 2)); px = im.load(); o = out.load()
        lum = sorted(sum(px[x, y][:3]) for y in range(h) for x in range(w) if px[x, y][3] > 128); lo, hi = lum[0], lum[-1]
        for y in range(h):
            for x in range(w):
                if px[x, y][3] > 128: o[x + 1, y + 1] = STRAW[min(4, int((sum(px[x, y][:3]) - lo) / max(1, hi - lo) * 4.99))] + (255,)
        for y in range(h + 2):
            for x in range(w + 2):
                if o[x, y][3] == 0 and any(0 <= x + dx < w + 2 and 0 <= y + dy < h + 2 and o[x + dx, y + dy][3] == 255 and o[x + dx, y + dy][:3] != (58, 58, 80) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): o[x, y] = (58, 58, 80, 254)
        A[f'wd_{j}'] = uri(out)
    return A
