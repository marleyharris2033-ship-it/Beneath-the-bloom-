"""Clean the raid defence pictures (14 Dec 2026) to the Art Bible.

ChatGPT drew 36 small pictures for the Settlement Crystal, its seed and bud, and every raid defence
(watchtowers, braziers, frost spires, traps, walls, gates, guard posts, shrines, decoys, bells; three tiers
each). They came at game size but with soft edges and hundreds of shades each, and were pasted into
src/raids.js. Their originals are kept in art/props/raid/source/; this tool writes art/props/raid/<name>.png,
which build.py loads (over the older tw_watch, tw_brazier, tw_trap and raid_crystal pictures).

For each picture: alpha is made hard (no half-see-through pixels), its colours are cut back to a few
real shades (k-means, NCOL by size), each shade close to the project palette is snapped onto it, the
darkest shades become the slate outline #3A3A50, and any dark pixel on the outer edge is slate too.
Pixels are never moved.

    python3 tools/art/cut_raid_defences.py
"""
import os, numpy as np
from PIL import Image
from scipy.cluster.vq import kmeans2

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'art', 'props', 'raid', 'source')
OUT = os.path.join(ROOT, 'art', 'props', 'raid')
SLATE = np.array([58, 58, 80])
SNAP = 22       # a shade this close to a palette colour becomes it
DARK = 62       # a shade whose brightest channel is below this is outline
EDGE_DARK = 95  # on the outer edge, darker than this is outline


def palette():
    out = []
    for line in open(os.path.join(ROOT, 'art', 'fablemon_sampled_palette.gpl')):
        p = line.split()
        if len(p) >= 3 and all(x.isdigit() for x in p[:3]): out.append([int(x) for x in p[:3]])
    return np.array(out, float)


def clean(img, pal):
    a = np.array(img.convert('RGBA')).astype(float)
    solid = a[..., 3] >= 128
    px = a[solid][:, :3]
    n = int(np.clip(np.sqrt(solid.sum()) * .9, 10, 22))          # about 10 shades for a 16 px icon, 22 for the big pieces
    np.random.seed(1)
    cen, lab = kmeans2(px, n, minit='++', seed=1)
    for i, c in enumerate(cen):
        d = np.sqrt(((pal - c) ** 2).sum(1))
        if c.max() < DARK: cen[i] = SLATE
        elif d.min() < SNAP: cen[i] = pal[d.argmin()]
    out = np.zeros(a.shape, np.uint8)
    out[solid, :3] = np.round(cen[lab]).astype(np.uint8)
    out[solid, 3] = 255
    # the outer edge: a solid pixel beside an empty one, dark in the source -> slate
    pad = np.pad(solid, 1)
    ring = solid & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    out[ring & (a[..., :3].max(-1) < EDGE_DARK), :3] = SLATE
    return Image.fromarray(out)


def main():
    pal = palette()
    for f in sorted(os.listdir(SRC)):
        if not f.endswith('.png'): continue
        im = clean(Image.open(os.path.join(SRC, f)), pal)
        im.save(os.path.join(OUT, f))
        cols = len({p for p in im.getdata() if p[3]})
        print(f'{f[:-4]:14s} {im.width}x{im.height} {cols} colours')


if __name__ == '__main__':
    main()
