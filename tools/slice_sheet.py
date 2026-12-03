"""Find separate sprites on a sheet (connected opaque areas) and draw a numbered preview.
Usage: python3 tools/slice_sheet.py sheet.png preview.png  -> prints JSON list of [x,y,w,h]"""
import sys, json
from PIL import Image, ImageDraw
def boxes(im, gap=1):
    a = im.getchannel('A'); W, H = im.size; px = a.load(); seen = bytearray(W * H); out = []
    for y in range(H):
        for x in range(W):
            if px[x, y] > 0 and not seen[y * W + x]:
                st = [(x, y)]; seen[y * W + x] = 1; x0 = x1 = x; y0 = y1 = y
                while st:
                    cx, cy = st.pop(); x0, x1, y0, y1 = min(x0, cx), max(x1, cx), min(y0, cy), max(y1, cy)
                    for dx in range(-gap, gap + 1):
                        for dy in range(-gap, gap + 1):
                            nx, ny = cx + dx, cy + dy
                            if 0 <= nx < W and 0 <= ny < H and not seen[ny * W + nx] and px[nx, ny] > 0:
                                seen[ny * W + nx] = 1; st.append((nx, ny))
                out.append([x0, y0, x1 - x0 + 1, y1 - y0 + 1])
    return [b for b in out if b[2] * b[3] >= 9]
if __name__ == '__main__':
    im = Image.open(sys.argv[1]).convert('RGBA'); bs = boxes(im)
    s = 3; bg = Image.new('RGBA', im.size, (60, 90, 70, 255)); bg.paste(im, (0, 0), im)
    bg = bg.resize((im.width * s, im.height * s), Image.NEAREST); d = ImageDraw.Draw(bg)
    for i, (x, y, w, h) in enumerate(bs):
        d.rectangle([x * s, y * s, (x + w) * s - 1, (y + h) * s - 1], outline=(255, 255, 0))
        d.text((x * s + 1, y * s + 1), str(i), fill=(255, 255, 255))
    bg.save(sys.argv[2]); print(json.dumps(bs))
