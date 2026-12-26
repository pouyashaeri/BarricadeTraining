# Draws the app icons from the header logo. Run: python tools/make_icons.py
from PIL import Image, ImageDraw

def icon(size, out):
    S = size * 4  # draw big, then shrink for smooth edges
    img = Image.new("RGB", (S, S))
    px = img.load()
    c0, c1 = (0x32, 0x5a, 0x94), (0x18, 0x2e, 0x4e)
    for yy in range(S):
        for xx in range(S):
            t = (xx + yy) / (2 * S)
            px[xx, yy] = tuple(int(a + (b - a) * t) for a, b in zip(c0, c1))
    d = ImageDraw.Draw(img)
    k = S * 0.60 / 28          # logo fills the middle 60%, safe for maskable icons
    ox = oy = S * 0.20
    P = lambda a, b: (ox + a * k, oy + b * k)
    w = int(3 * k)
    line = (0xa4, 0xca, 0xff)
    for (a, b) in [((3, 4), (16, 4)), ((23, 4), (23, 19)), ((4, 24), (23, 24))]:
        d.line([P(*a), P(*b)], fill=line, width=w)
        for e in (a, b):
            x, y = P(*e)
            d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=line)
    x, y = P(10, 14)
    r = 5 * k
    d.ellipse([x - r, y - r, x + r, y + r], fill="white")
    img.resize((size, size), Image.LANCZOS).save(out)

icon(180, "icons/apple-touch-icon.png")
icon(192, "icons/icon-192.png")
icon(512, "icons/icon-512.png")
