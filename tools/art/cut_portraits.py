"""Menu portraits of the starters (the user's ChatGPT pictures, 4 Dec 2026), for the partner choice and the journal.
Art Bible s.4 allows a larger front still for menus "drawn in the same pixel style". The sources have blocky outlines
but smooth shading and thousands of colours, so each is rebuilt like the map sprites (cut_starters_v2): the see-through background kept, every pixel sorted into a material and onto that material's short ramp (the same colours as the map
sprite, plus a step or two), the commonest in each block wins, lone pixels are cleaned, and the silhouette gets the
slate outline. Inner lines use a dark tone of the creature, so Knellum's face hollow is dark bark, not black.
Output: art/fablemon/portraits/<name>.png, 96x96, feet on y = 92. Usage: python3 tools/art/cut_portraits.py [size]"""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
import cut_starters_v2 as V
SRC, OUT = os.path.join(ROOT, 'art', 'fablemon', 'source', 'portraits'), os.path.join(ROOT, 'art', 'fablemon', 'portraits')
P = {
  'flickit': dict(line='#5A2E36', eye='none', linecut=.6, mats=[
    ('glow', lambda h, s, v: 40 <= h <= 70 and v > .9 and s < .75, ['#FBE98A', '#FFF6C4']),
    ('flame', lambda h, s, v: 36 <= h <= 70 and s > .6 and v > .8, ['#F2B22B', '#F8D239']),
    ('pink', lambda h, s, v: (h >= 340 or h <= 14) and s < .62 and v > .75, ['#D9685F', '#F08C84']),
    ('cream', lambda h, s, v: 14 < h <= 50 and s < .5 and v > .75, ['#E3AE78', '#F0C48C', '#FBE3B8']),
    ('paw', lambda h, s, v: v < .58 or (s < .5 and v < .7), ['#5A2E36', '#6B383B', '#7D3846']),
    ('fur', lambda h, s, v: True, ['#B8452B', '#DC5A2C', '#EE7A3A', '#F59A4A'])]),
  'knellum': dict(line='#4E3B38', eye='none', linecut=.6, mats=[
    ('glint', lambda h, s, v: 40 <= h <= 65 and v > .9 and s > .5, ['#F8D239']),
    ('eye', lambda h, s, v: 20 <= h <= 50 and s > .75 and v > .78, ['#E8862A', '#F2B22B']),
    ('leaf', lambda h, s, v: 50 <= h <= 170, ['#1F6E45', '#268B49', '#49A92F', '#7FBF40', '#B5D95A']),
    ('bark', lambda h, s, v: True, ['#6B3F3A', '#8A4B3C', '#B5754D', '#CF9258'])]),
  'skimble': dict(line='#2A2838', eye='none', linecut=.6, mats=[
    ('white', lambda h, s, v: v > .93 and s < .08, ['#F8F8F8']),
    ('cream', lambda h, s, v: 15 <= h <= 60 and s < .4 and v > .7, ['#D9C29C', '#EAD9B8', '#F8EED6']),
    ('stone', lambda h, s, v: 190 <= h <= 235 and v > .78 and s < .5, ['#8FC4DE', '#B2D3E0', '#DDF0F4']),
    ('fur', lambda h, s, v: True, ['#24566F', '#2C6E8E', '#3A93B0', '#5BB9CF'])]),
}
def key_white(path):
    # the pictures come with a see-through background; drop faint specks and soft edge pixels
    a = np.asarray(Image.open(path).convert('RGBA')).astype(int); fg = a[..., 3] >= 128
    if fg.all():   # no alpha: key white from the edges instead
        lab, n = ndimage.label(a[..., :3].min(2) > 236); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}; fg = ~np.isin(lab, list(edge))
    fl, fn = ndimage.label(fg); sz = ndimage.sum(fg, fl, range(1, fn + 1)); fg = np.isin(fl, [i + 1 for i, z in enumerate(sz) if z >= 400])
    a[..., 3] = np.where(fg, 255, 0); im = Image.fromarray(a.astype(np.uint8)); return im.crop(im.getbbox())
def build(name, size=96):
    cfg = P[name]; k = key_white(os.path.join(SRC, name + '.png')); b = max(k.size) / (size - 4)
    o = V.snap(k, b, cfg); c = Image.new('RGBA', (size, size)); c.alpha_composite(o, ((size - o.width) // 2, size - 4 - o.height))
    os.makedirs(OUT, exist_ok=True); c.save(os.path.join(OUT, name + '.png')); print(name, 'block', round(b, 2), o.size, 'colours', len(set(o.getdata())) - 1)
if __name__ == '__main__':
    for n in P: build(n, int(sys.argv[1]) if len(sys.argv) > 1 else 96)
