"""Hollis's sprite sheet, made from LimeZu Character Generator layers (art_private/limezu_generator).
Chosen look (3 Dec 2026, option C): light skin, grey beard, grey hair, brown wide-brim hat, green coat.
Returns None when the private layers aren't on this machine."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'art'))
import limezu_npc as LN

HOLLIS = [90, 93, 344, 153, 57, 35]   # body, eyes, outfit, hair, beard, hat (indices into LN.FS)

def hollis_sheet():
    if len(LN.FS) < 432: return None
    return LN.compose(HOLLIS, rows=3)   # 56 x 3 cells of 48x64, the same layout as the old stand-in
