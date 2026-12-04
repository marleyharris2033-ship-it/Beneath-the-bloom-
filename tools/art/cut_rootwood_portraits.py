"""Menu portraits of the ten Rootwood Fablemon (the user's ChatGPT concept pictures, 4 Dec 2026), for the journal, the rescue
pop-up and the team list. Art Bible s.4 allows a larger front still for menus "drawn in the same pixel style".
Each source is a smooth-shaded sticker about 1,000 px tall. It is rebuilt on a real 96-pixel grid with cut_dialogue.pixelize:
the creature is cut from its see-through background (loose sparkles, hearts and motion marks are dropped: effects are kept
separate from the creature, Art Bible s.4), the colours are cut to a short palette, the commonest colour in each block wins,
near-black lines become the slate outline #3A3A50 and lone pixels are cleaned.
Output: art/fablemon/portraits/<name>.png, 96x96, feet on y = 92. Usage: python3 tools/art/cut_rootwood_portraits.py"""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
import cut_dialogue as D
SRC, OUT = os.path.join(ROOT, 'art', 'fablemon', 'source', 'portraits'), os.path.join(ROOT, 'art', 'fablemon', 'portraits')
# name: colours kept. keep: also keep loose pieces at least this share of the body (Brookdart's crest drops, Whisperlynx's wisps)
NAMES = { 'cragbadger': 18, 'acorrel': 20, 'brookdart': 22, 'fernhart': 20, 'sootander': 18, 'joltpick': 24, 'timberusk': 20, 'duskowl': 16, 'whisperlynx': 22, 'quartzstag': 18 }
def body(path):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(int); fg = a[..., 3] >= 128
    lab, n = ndimage.label(fg); sz = ndimage.sum(fg, lab, range(1, n + 1)); keep = lab == (int(np.argmax(sz)) + 1)   # the creature itself: the biggest piece
    a[..., 3] = np.where(keep, 255, 0); im = Image.fromarray(a.astype(np.uint8)); return im.crop(im.getbbox())
def build(name, size=96):
    k = body(os.path.join(SRC, name + '.png')); b = max(k.size) / (size - 4)
    o = D.pixelize(k, NAMES[name], b); o = o.crop(o.getbbox()); c = Image.new('RGBA', (size, size)); c.alpha_composite(o, ((size - o.width) // 2, max(0, size - 4 - o.height)))
    os.makedirs(OUT, exist_ok=True); c.save(os.path.join(OUT, name + '.png')); print(name, 'block', round(b, 2), o.size, 'colours', len(set(c.getdata())) - 1)
if __name__ == '__main__':
    for n in NAMES: build(n)
