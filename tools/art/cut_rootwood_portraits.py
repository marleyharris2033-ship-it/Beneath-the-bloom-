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
NAMES = { 'cragbadger': 20, 'acorrel': 22, 'brookdart': 20, 'fernhart': 20, 'sootander': 24, 'joltpick': 22, 'timberusk': 22, 'duskowl': 24, 'whisperlynx': 16, 'quartzstag': 20 }
# Whisperlynx is tall and pale, so its head is only about 25 pixels wide; choosing the commonest colour in each block lost its narrow
# eyes, nose and mouth. For it each block takes the average colour instead (thin dark lines survive as darker pixels), then the palette
# is cut and near-black becomes the slate outline. AVG: name -> (colour boost, contrast boost).
AVG = { 'whisperlynx': (1.3, 1.15), **{ n: (1.15, 1.1) for n in ['cragbadger', 'acorrel', 'brookdart', 'fernhart', 'sootander', 'joltpick', 'timberusk', 'duskowl', 'quartzstag'] } }   # 4 Dec: the user preferred this look, so all ten use it
# By hand, in final pixel coordinates: eye colours the average or the short palette washed out.
TOUCH = { 'duskowl': [(43, 35, '#F2C83A'), (44, 35, '#F2C83A'), (45, 35, '#F2C83A'), (46, 35, '#F2C83A'), (44, 36, '#F2C83A'), (45, 36, '#F2C83A'), (46, 36, '#F2C83A'), (47, 36, '#F2C83A'), (48, 36, '#F2C83A'), (43, 34, '#C98A2A'), (44, 34, '#C98A2A'), (45, 34, '#C98A2A'), (46, 34, '#C98A2A'), (65, 36, '#F2C83A'), (66, 36, '#F2C83A'), (64, 37, '#F2C83A'), (65, 37, '#F2C83A'), (63, 36, '#F2C83A'), (64, 36, '#F2C83A'), (65, 35, '#C98A2A'), (65, 34, '#C98A2A')],   # its yellow eyes, which the short palette turned pink
  'whisperlynx': [(40, 39, '#7C8C34'), (40, 40, '#7C8C34'), (39, 40, '#9BAA4A'), (38, 39, '#F8F8F8'), (54, 37, '#7C8C34'), (54, 38, '#9BAA4A'), (54, 36, '#F8F8F8'), (35, 43, '#E8B4A8'), (36, 43, '#E8B4A8')] }
def average(k, ncol, b, boost):
    from PIL import ImageEnhance
    w, h = round(k.width / b), round(k.height / b); al = k.getchannel('A'); kk = ImageEnhance.Contrast(ImageEnhance.Color(k.convert('RGB')).enhance(boost[0])).enhance(boost[1])
    a = np.asarray(kk).astype(float); m = (np.asarray(al) >= 128).astype(float)   # weight by coverage so the see-through background doesn't bleed in
    pm = np.asarray(Image.fromarray((a * m[..., None]).astype(np.uint8)).resize((w, h), Image.BOX)).astype(float); ma = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((w, h), Image.BOX)).astype(float) / 255
    rgb = np.where(ma[..., None] > 0, pm / np.maximum(ma[..., None], 1e-3), 0).clip(0, 255).astype(np.uint8)
    qa = np.asarray(Image.fromarray(rgb).quantize(ncol, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')).copy(); qa[qa.max(2) < 95] = (0x3A, 0x3A, 0x50)
    return Image.fromarray(np.dstack([qa, (ma >= .5).astype(np.uint8) * 255]), 'RGBA')
def body(path):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(int); fg = a[..., 3] >= 128
    lab, n = ndimage.label(fg); sz = ndimage.sum(fg, lab, range(1, n + 1)); keep = lab == (int(np.argmax(sz)) + 1)   # the creature itself: the biggest piece
    a[..., 3] = np.where(keep, 255, 0); im = Image.fromarray(a.astype(np.uint8)); bb = im.getbbox(); return im.crop(bb), bb
def build(name, size=96):
    k, bb = body(os.path.join(SRC, name + '.png')); b = max(k.size) / (size - 4)
    o = average(k, NAMES[name], b, AVG[name]) if name in AVG else D.pixelize(k, NAMES[name], b); o = o.crop(o.getbbox())
    c = Image.new('RGBA', (size, size)); c.alpha_composite(o, ((size - o.width) // 2, max(0, size - 4 - o.height)))
    for x, y, col in TOUCH.get(name, []): assert c.getpixel((x, y))[3] == 255, (name, x, y); c.putpixel((x, y), tuple(int(col[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    os.makedirs(OUT, exist_ok=True); c.save(os.path.join(OUT, name + '.png')); print(name, 'block', round(b, 2), o.size, 'colours', len(set(c.getdata())) - 1)
if __name__ == '__main__':
    for n in NAMES: build(n)
