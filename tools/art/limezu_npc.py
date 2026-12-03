"""Compose LimeZu Character Generator layers (art_private/limezu_generator, 16x32 cells,
56 cols x 20 rows) into an NPC sheet in the game's farmer layout (48x64 cells, body
bottom-centred like Farmer_1_16x16). Layers are private: never commit the outputs."""
import glob, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FS = sorted(glob.glob(os.path.join(ROOT, 'art_private', 'limezu_generator', '*_896x640.png')))
# layer index ranges in FS: 0-83 accessories (49-58 beards, 63-68 glasses, hats 17-48), 84-92 bodies,
# 93-99 eyes, 100-281 hair, 282-299 costumes, 300-431 outfits

def compose(layers, rows=10):
    out = Image.new('RGBA', (896, 640))
    for i in layers: out.alpha_composite(Image.open(FS[i]).convert('RGBA'))
    big = Image.new('RGBA', (56 * 48, rows * 64))
    for r in range(rows):
        for c in range(56):
            big.alpha_composite(out.crop((c * 16, r * 32, c * 16 + 16, r * 32 + 32)), (c * 48 + 16, r * 64 + 32))
    return big
