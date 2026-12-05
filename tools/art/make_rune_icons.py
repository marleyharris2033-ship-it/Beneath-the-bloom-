#!/usr/bin/env python3
"""Runestone item icons (5 Dec 2026): each of the ten gems (art/combat/gem_<element>.png, 16 px) set in each of the five rarity frames
(art/combat/rar_<rarity>.png, 24 px), all cut from the developer's own icon sheet by tools/art/cut_combat_icons.py. Nothing is drawn here:
the two pictures are only laid one on the other. Out: art/combat/i_rune_<element>_<0-4>.png (0 Common ... 4 Legendary), 24 px."""
import os
from PIL import Image
D = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'art', 'combat')
ELS = ['ember', 'tide', 'leaf', 'stone', 'gale', 'spark', 'frost', 'shade', 'glow', 'wild']; RAR = ['common', 'uncommon', 'rare', 'epic', 'legendary']
for e in ELS:
    g = Image.open(os.path.join(D, f'gem_{e}.png')).convert('RGBA'); bb = g.getbbox(); g = g.crop(bb)
    for r, n in enumerate(RAR):
        f = Image.open(os.path.join(D, f'rar_{n}.png')).convert('RGBA'); out = f.copy(); out.alpha_composite(g, ((24 - g.width) // 2, (24 - g.height) // 2))
        out.save(os.path.join(D, f'i_rune_{e}_{r}.png'))
print(len(ELS) * len(RAR), 'rune icons')
