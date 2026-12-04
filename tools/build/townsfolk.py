"""Townsfolk and a child for the opening dream, from LimeZu Modern Interiors (the developer's own licensed copy, 4 Dec 2026).
The pack's files are kept in art_private/modern_interiors (git-ignored, like the other packs: the repo is public and the licence forbids
passing the files on). Only small cut sheets go into the game build. Without the pack on this machine nothing is returned and the
sheets already in the build stay.
Each sheet is 24 x 2 cells of 16 x 32: row 0 standing, row 1 walking, six frames each facing right, up, left, down.
  tf_0 .. tf_9  ten premade characters, chosen for clothes that suit the valley
  tf_kid        a child, put together from the kids' body, outfit, hair and eyes layers"""
import os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(ROOT, 'art_private', 'modern_interiors')
PICK = [2, 3, 4, 6, 8, 10, 11, 13, 14, 17]            # Premade_Character_NN
KID = ('Body_1_kid.png', 'Outfit_kid_1.png', 'Hairstyle_kid_1_1.png', 'Eyes_kids_1.png')
def townsfolk_assets(uri):
    if not os.path.isdir(os.path.join(D, '0_Premade_Characters')): return {}
    A = {}
    for i, n in enumerate(PICK):
        im = Image.open(os.path.join(D, '0_Premade_Characters', 'Premade_Character_%02d.png' % n)).convert('RGBA')
        A['tf_%d' % i] = uri(im.crop((0, 32, 384, 96)))   # rows 1 (standing) and 2 (walking) of the generator layout
    kid = Image.new('RGBA', (384, 128))
    for d, f in zip(('Bodies_kids', 'Outfits_kids', 'Hairstyles_kids', 'Eyes_kids'), KID): kid.alpha_composite(Image.open(os.path.join(D, d, f)).convert('RGBA'))
    A['tf_kid'] = uri(kid.crop((0, 32, 384, 96)))
    return A
