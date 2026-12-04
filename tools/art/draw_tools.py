"""The hoe, pickaxe and scythe icons, redrawn finer (4 Dec 2026) so the tool row looks like one set: a slim two-pixel
handle running corner to corner with a steel head, in the axe icon's own wood and steel colours with the slate
outline (Art Bible s.3, s.4: native 16x16 item icons). These are our own drawings; no pack file is used or traced.
Each tool is given as its filled pixels only; the outline is added round them."""
import os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = os.path.join(ROOT, 'art', 'icons')
C = {'H': '#AA6851', 'h': '#916662', 'd': '#6B5052', 'k': '#565972', 'n': '#6C6E85', 'm': '#8B8BAB', 'b': '#B1BAC8', 'l': '#C6BDD5'}
OUTLINE = (0x3A, 0x3A, 0x50, 255)
T = {
 'i_hoe': ['................',
           '..........nmmb..',
           '..........dnmbl.',
           '.........hd.mbl.',
           '........hd..mbl.',
           '.......hd...kml.',
           '......hd....kkm.',
           '.....hd.........',
           '....Hd..........',
           '...Hd...........',
           '..Hd............',
           '.Hd.............',
           '.d..............',
           '................',
           '................',
           '................'],
 'i_pickaxe': ['................',
               '.....kmmbb......',
               '....km..nmbl....',
               '...k.....dmbl...',
               '........hd.mbl..',
               '.......hd...mb..',
               '......hd....nm..',
               '.....hd......m..',
               '....Hd.......k..',
               '...Hd...........',
               '..Hd............',
               '.Hd.............',
               '.d..............',
               '................',
               '................',
               '................'],
 'i_scythe': ['................',
              '....kmbbbbmn....',
              '..kmbllbmmnndh..',
              '.kml........hd..',
              '.k.........hd...',
              '..........hd....',
              '.........hd.....',
              '........hd......',
              '.......Hd.......',
              '......Hd........',
              '.....Hd.........',
              '....Hd..........',
              '...Hd...........',
              '...d............',
              '................',
              '................'],
}
def draw(rows):
    assert len(rows) == 16 and all(len(r) == 16 for r in rows), [len(r) for r in rows]
    im = Image.new('RGBA', (16, 16)); px = im.load(); fill = {(x, y) for y, r in enumerate(rows) for x, ch in enumerate(r) if ch in C}
    for (x, y) in fill: px[x, y] = tuple(int(C[rows[y][x]][i:i + 2], 16) for i in (1, 3, 5)) + (255,)
    for (x, y) in fill:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q not in fill and 0 <= q[0] < 16 and 0 <= q[1] < 16: px[q] = OUTLINE
    return im
if __name__ == '__main__':
    for k, rows in T.items(): draw(rows).save(os.path.join(OUT, k + '.png'))
