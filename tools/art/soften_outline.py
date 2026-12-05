#!/usr/bin/env python3
"""Softer dark lines on a Fablemon sheet, to sit beside the LimeZu people (the developer, 5 Dec 2026: "soften the blacks in the fablemon
to more match the characters, it's only subtle but you can tell"). The farmer's outline is the same slate (#3A3A50) but there is much
less of it: about a sixth of his pixels against a quarter to a half of a Fablemon's, his upper edges use the lighter slate (#46465E),
and the lines inside him are a dark shade of the colour beside them, not slate. This does the same to a cut sheet, changing colours only
(no pixel is added, moved or removed):
  - a slate pixel inside the body (no see-through pixel beside it) becomes a dark shade of the colours round it;
  - a slate pixel on the outline with open air above it and body below (a top edge, where light falls) becomes the lighter slate;
  - eyes are left alone: slate touching a bright pixel (a glint, a glow) stays slate.
build.py runs every mon_<name> sheet through soften() as it is packed, so the sheets in art/fablemon/ stay as they were cut."""
import numpy as np
from PIL import Image
SLATE = np.array([0x3A, 0x3A, 0x50]); LIGHT = np.array([0x46, 0x46, 0x5E]); INNER = .55; SHADE = .58   # inner line: this much of the neighbours' colour (darkened to SHADE), the rest slate

def soften(im):
    a = np.asarray(im.convert('RGBA')).copy(); rgb = a[..., :3].astype(float); op = a[..., 3] > 127; H, W = op.shape
    slate = op & (a[..., :3] == SLATE).all(2); P = np.pad(op, 1); air4 = ~(P[:-2, 1:-1] & P[2:, 1:-1] & P[1:-1, :-2] & P[1:-1, 2:])
    bright = op & (a[..., :3].max(2) >= 235) & ~slate; B = np.pad(bright, 1); near_bright = np.zeros_like(op)
    for dy in (0, 1, 2):
        for dx in (0, 1, 2): near_bright |= B[dy:dy + H, dx:dx + W]
    fill = op & ~slate; F = np.pad(fill, 1); C = np.pad(rgb * fill[..., None], ((1, 1), (1, 1), (0, 0))); n = np.zeros((H, W)); tot = np.zeros((H, W, 3))
    for dy in (0, 1, 2):
        for dx in (0, 1, 2): n += F[dy:dy + H, dx:dx + W]; tot += C[dy:dy + H, dx:dx + W]
    inner = slate & ~air4 & ~near_bright & (n >= 2); mean = tot / np.maximum(n, 1)[..., None]
    rgb[inner] = (1 - INNER) * SLATE + INNER * mean[inner] * SHADE
    top = slate & air4 & ~near_bright & ~P[:-2, 1:-1] & P[2:, 1:-1] & np.pad(fill, 1)[2:, 1:-1]   # air above, body below
    rgb[top] = LIGHT
    a[..., :3] = rgb.round().clip(0, 255).astype(np.uint8); return Image.fromarray(a, 'RGBA')

if __name__ == '__main__':
    import sys
    for f in sys.argv[1:]: soften(Image.open(f)).save(f.replace('.png', '_soft.png'))
