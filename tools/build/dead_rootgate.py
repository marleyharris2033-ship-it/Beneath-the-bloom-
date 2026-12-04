"""The Rootgate as it stands after the town fell, for the end of the opening dream: the same tree (art/ancient_site/tree.png), recoloured
dead (the developer, 4 Dec 2026: "Just recolour the rootgate to look dead"). Nothing is redrawn: each pixel keeps its place and its
light and dark, and only its colour changes. Blossom turns to withered grey-brown, leaves and vines to dry olive, the bark greys, and
the light in the hollow goes out. The outline is left as it is."""
import os, colorsys, numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def dead_rootgate():
    im = Image.open(os.path.join(ROOT, 'art', 'ancient_site', 'tree.png')).convert('RGBA'); a = np.asarray(im).astype(float) / 255; out = a.copy()
    for y, x in zip(*np.nonzero(a[..., 3] > 0)):
        r, g, b = a[y, x, :3]; h, s, v = colorsys.rgb_to_hsv(r, g, b); deg = h * 360
        if max(r, g, b) < .36 and s < .45: continue                                   # the slate outline
        if (deg >= 290 or deg < 15) and s > .12: h, s, v = 28 / 360, s * .32, v * .66      # blossom: withered
        elif 150 <= deg < 250 and v > .45: h, s, v = 232 / 360, .28, v * .30              # the light in the hollow: out
        elif 60 <= deg < 170: h, s, v = 52 / 360, s * .45, v * .62                        # leaves, moss and vines: dry
        elif s < .12 and v > .7: h, s, v = 30 / 360, .12, v * .62                         # pale petals and glints
        else: s, v = s * .55, v * .78                                                    # bark and stone: greyer
        out[y, x, :3] = colorsys.hsv_to_rgb(h, min(1, s), min(1, v))
    return Image.fromarray((out * 255).round().astype(np.uint8), 'RGBA')
def dead_rootgate_assets(uri): return { 'dream_tree_dead': uri(dead_rootgate()) }
if __name__ == '__main__': dead_rootgate().save('/tmp/dream_tree_dead.png')
