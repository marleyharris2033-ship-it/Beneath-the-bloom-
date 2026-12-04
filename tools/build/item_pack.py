"""Tool icons from the free 16x16 item pack (items.zip), the developer's choice on 4 Dec 2026.
The pack's files are kept in art_private/item_pack (git-ignored, like the other packs): only the cut, recoloured icons
are built into the game. Each is moved onto the Art Bible palette with the slate outline #3A3A50 (CLAUDE.md: new packs
are recoloured to the palette). Without the private folder this returns nothing and the game keeps the icons it has."""
import os, re, numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(ROOT, 'art_private', 'item_pack', 'tools')
USE = {'i_hoe': 'hoe_steel', 'i_axe': 'axe_steel', 'i_pickaxe': 'pickaxe_steel', 'i_scythe': 'sickle_steel'}   # the starting tools: the steel set

def recolour(path):
    P = np.array([tuple(map(int, l.split()[:3])) for l in open(os.path.join(ROOT, 'art', 'fablemon_sampled_palette.gpl')) if re.match(r'\s*\d+\s+\d+\s+\d+', l)])
    a = np.asarray(Image.open(path).convert('RGBA')).copy()
    for y in range(a.shape[0]):
        for x in range(a.shape[1]):
            if a[y, x, 3] < 128: a[y, x] = 0; continue
            c = a[y, x, :3].astype(int); a[y, x, :3] = (0x3A, 0x3A, 0x50) if c.sum() < 150 else P[((P - c) ** 2).sum(1).argmin()]; a[y, x, 3] = 255
    return Image.fromarray(a, 'RGBA')

def item_pack_assets(uri):
    return {k: uri(recolour(os.path.join(D, f + '.png'))) for k, f in USE.items() if os.path.exists(os.path.join(D, f + '.png'))}
