# Draws the site's printed pictures: the sky for the home page room, and the wide
# pictures for the company, the models, the bench and the lab note. Two or three flat inks,
# halftone shading, worn paper. Needs numpy and Pillow. Run: python3 src/print.py
import numpy as np
from PIL import Image
OUT = 'src/static/assets/art/'
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
C = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)

def perlin(rng, h, w, ny, nx):
    """Gradient noise that repeats at the edges."""
    a = rng.uniform(0, 2 * np.pi, (ny, nx)); gx, gy = np.cos(a), np.sin(a)
    y = np.arange(h) / h * ny; x = np.arange(w) / w * nx
    yi, xi = y.astype(int), x.astype(int); fy, fx = (y - yi)[:, None], (x - xi)[None]
    e = lambda t: t ** 3 * (t * (t * 6 - 15) + 10); u, v = e(fx), e(fy); out = 0
    for dy in (0, 1):
        for dx in (0, 1):
            Y, X = np.ix_((yi + dy) % ny, (xi + dx) % nx)
            out = out + (gx[Y, X] * (fx - dx) + gy[Y, X] * (fy - dy)) * (u if dx else 1 - u) * (v if dy else 1 - v)
    return out.astype(np.float32)

def fbm(rng, h, w, n, octaves, k=.5, ridge=False):
    s, a = 0, 1.
    for i in range(octaves):
        m = min(n * 2 ** i, h // 2); v = perlin(rng, h, w, m, max(1, m * w // h)); s = s + a * ((.45 - 1.6 * np.abs(v)) if ridge else v); a *= k
    return s

def warp(img, dy, dx):
    h, w = img.shape; yy, xx = np.mgrid[0:h, 0:w]; y, x = yy + dy, xx + dx
    y0, x0 = np.floor(y).astype(int), np.floor(x).astype(int); fy, fx = y - y0, x - x0
    g = lambda a, b: img[a % h, b % w]
    return (g(y0, x0) * (1 - fx) + g(y0, x0 + 1) * fx) * (1 - fy) + (g(y0 + 1, x0) * (1 - fx) + g(y0 + 1, x0 + 1) * fx) * fy

def field(seed, h, w, n=3):
    """Cloud cover, 0 to 1. It repeats at the edges, so it can scroll forever."""
    rng = np.random.default_rng(seed)
    a = fbm(rng, h, w, n, 7, .52); b = fbm(rng, h, w, n + 2, 5, .55, True); k = h / 1024
    wy, wx = fbm(rng, h, w, n, 4) * 150 * k, fbm(rng, h, w, n, 4) * 150 * k
    wy2, wx2 = fbm(rng, h, w, 9, 3) * 42 * k, fbm(rng, h, w, 9, 3) * 42 * k
    v = warp(a + .34 * b, wy + wy2, wx + wx2)
    return (np.argsort(np.argsort(v.ravel())).reshape(v.shape) / v.size) * .65 + .35 * (v - v.min()) / np.ptp(v)

def walls(n=1536, p=8):
    """The sky on the four walls of the home page room: one square that repeats both ways"""
    v = field(21, n, n, 4); rng = np.random.default_rng(5); y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    fine = perlin(rng, n, n, 192, 192) * .6 + perlin(rng, n, n, 512, 512) * .5
    dot = lambda c, o=0: (np.cos(2 * np.pi * (x + y + o) / c) + np.cos(2 * np.pi * (x - y) / c)) / 4 + .5
    img = np.broadcast_to(C('#5BA0C8'), (n, n, 3)).copy(); v2 = v + fine * .09; up = np.roll(v, -46, 0)
    def ink(t, c, o=0):
        nonlocal img; a = np.clip((t * 1.06 - dot(p * 2, o)) * p + .5, 0, 1)[..., None]; img = img * (1 - a) + C(c) * a
    ink(ss(.28, .04, v2) * .5, '#2F7FB0', p); ink(ss(.34, .58, v2), '#F4EFD8'); ink(ss(.03, .24, up - v) * ss(.50, .68, v2) * .55, '#8DBBD3', p)
    sp = perlin(rng, n, n, 384, 384); img = np.where(((sp > .47) & (v < .55))[..., None], C('#F4EFD8'), img); img = np.where(((sp < -.49) & (v > .55))[..., None], C('#3E8AB8'), img)
    Image.fromarray(np.clip(img + rng.normal(0, 2.5, (n, n, 1)), 0, 255).astype('u1')).save(OUT + 'walls.webp', quality=58, method=6)

class Print:
    def __init__(s, w, h, paper, seed):
        s.w, s.h, s.rng = w, h, np.random.default_rng(seed); s.y, s.x = np.mgrid[0:h, 0:w].astype(np.float32)
        s.img = np.broadcast_to(C(paper), (h, w, 3)).copy(); H, W = h // 16 * 16, w // 16 * 16
        f = lambda n, o, k=.55: np.pad(fbm(s.rng, H, W, n, o, k), ((0, h - H), (0, w - W)), 'edge')
        s.fine, s.big = f(64, 3, .7), f(3, 6, .6); s.wear = ss(.50, .62, s.fine * .9 + s.big * .5)
    def dots(s, ang, cell=7.):
        c, q = np.cos(ang), np.sin(ang); k = 2 * np.pi / cell
        return (np.cos(k * (s.x * c + s.y * q)) + np.cos(k * (-s.x * q + s.y * c))) / 4 + .5
    def ink(s, mask, color, tone=1., ang=.785, cell=7., wear=1.):
        """mask: 0..1 coverage of the shape; tone: how dense the halftone is inside it"""
        t = np.clip(tone + s.fine * .10, 0, 1) if not np.isscalar(tone) or tone < 1 else np.ones_like(s.x)
        d = np.where(t > .97, 1, np.clip((t * 1.06 - s.dots(ang, cell)) * cell * .55 + .5, 0, 1))
        a = (mask * d * (1 - .85 * s.wear * wear))[..., None]; s.img = s.img * (1 - a) + C(color) * a
    def soft(s, sdf): return np.clip(.5 - (sdf + s.fine * 1.6), 0, 1)
    def disc(s, cx, cy, r): return s.soft(np.hypot(s.x - cx, s.y - cy) - r)
    def poly(s, pts):
        m = -1e9 * np.ones_like(s.x); n = len(pts)
        for i in range(n):
            (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % n]; l = np.hypot(x1 - x0, y1 - y0)
            m = np.maximum(m, ((s.x - x0) * (y1 - y0) - (s.y - y0) * (x1 - x0)) / l)
        return s.soft(m)
    def save(s, name, dark, light):
        for col, n, lo, hi in ((dark, 420, .8, 3.4), (light, 520, .8, 3.0)):
            for _ in range(n):
                x, y, r = s.rng.integers(6, s.w - 6), s.rng.integers(6, s.h - 6), s.rng.uniform(lo, hi) * s.rng.uniform(.5, 1.6); e = s.rng.uniform(.4, 1)
                q = int(r + 3); Y, X = np.mgrid[max(0, y - q):min(s.h, y + q), max(0, x - q):min(s.w, x + q)]; a = np.clip(r - np.hypot((X - x) * e, Y - y) + .5, 0, 1)[..., None] * .8
                p = s.img[Y[0, 0]:Y[-1, 0] + 1, X[0, 0]:X[0, -1] + 1]; p[:] = p * (1 - a) + C(col) * a
        s.img += s.rng.normal(0, 3.2, (s.h, s.w, 1)) + s.big[..., None] * 7
        Image.fromarray(np.clip(s.img, 0, 255).astype('u1')).save(OUT + name, quality=62, method=6)

def ball(p, cx, cy, r, base, shade, lx=-.5, ly=-.62, rim=None):
    """A sphere shaded with dots, lit from the upper left"""
    m = p.disc(cx, cy, r); X, Y = (p.x - cx) / r, (p.y - cy) / r; Z = np.sqrt(np.clip(1 - X * X - Y * Y, 0, 1))
    l = X * lx + Y * ly + Z * .6; p.ink(m, base); p.ink(m, shade, ss(.62, -.30, l), .785); 
    if rim: p.ink(m, rim, ss(.80, 1.0, l) * .9, .26)

def models(w=1800, h=1012):
    p = Print(w, h, '#C9B6E8', 4); night, mint = '#1B1438', '#F4EFDC'
    for i in range(9): p.ink(p.disc(w * .64, h * .46, 760 - i * 62), '#8E6FD0' if i % 2 == 0 else '#C9B6E8', .20 + i * .09, .26 + i * .1)
    p.ink(p.poly([(0, h * .80), (w, h * .70), (w, h), (0, h)]), '#3A2A78'); p.ink(p.poly([(0, h * .80), (w, h * .70), (w, h), (0, h)]), night, ss(h * .72, h * 1.02, p.y) * .9)
    sh = lambda cx, cy, rx, ry: p.soft((np.hypot((p.x - cx) / rx, (p.y - cy) / ry) - 1) * ry)
    p.ink(sh(w * .70, h * .905, 470, 62), night); p.ink(sh(w * .225, h * .875, 190, 30), night)
    ball(p, w * .62, h * .46, 400, '#FF6A3D', night, rim='#FFD9A0'); ball(p, w * .20, h * .715, 148, mint, night, rim='#FFFFFF')
    p.save('models.webp', night, mint)

def bench(w=1800, h=1012):
    p = Print(w, h, '#0F6B52', 9); cream, dark, lime = '#F3EFDC', '#06281F', '#B9E36B'
    p.ink(np.ones_like(p.x), dark, ss(-.2, 1.25, p.y / h - p.x / w * .5) * .8, .26)
    gx, gy = w / 6.15, h / 4.55; r = gy * .405
    for j in range(4):
        for i in range(5):
            cx, cy = w * .5 + (i - 2) * gx * .98, h * .5 + (j - 1.5) * gy * 1.03
            p.ink(p.disc(cx + 20, cy + 22, r), dark); ball(p, cx, cy, r, '#FFB224' if (i, j) == (3, 1) else (lime if (i + j) % 3 == 0 else cream), '#0A3B2D' if (i, j) != (3, 1) else '#7A2E00')
    p.save('bench.webp', dark, cream)

def note(w=1800, h=1012):
    p = Print(w, h, '#FFB224', 6); ink, cream, red = '#17130C', '#FBF3DF', '#E4451F'
    cx, cy = w * .5, h * .5
    for i in range(44):
        a0, a1 = i / 44 * 2 * np.pi, (i + .5) / 44 * 2 * np.pi; R = 1500
        p.ink(p.poly([(cx, cy), (cx + R * np.cos(a0), cy + R * np.sin(a0)), (cx + R * np.cos(a1), cy + R * np.sin(a1))]), red, .22 + .5 * ss(300, 1050, np.hypot(p.x - cx, p.y - cy)), .785)
    lens = lambda k, H: p.soft(np.maximum(np.hypot(p.x - cx, p.y - (cy + k)) - (k + H), np.hypot(p.x - cx, p.y - (cy - k)) - (k + H)))
    p.ink(lens(700, 372), ink); p.ink(lens(760, 318), cream)
    p.ink(lens(760, 318), ink, ss(cy - 60, cy - 330, p.y) * .62)
    p.ink(p.disc(cx, cy, 296), ink)
    an, rr = np.arctan2(p.y - cy, p.x - cx), np.hypot(p.x - cx, p.y - cy); iris = p.disc(cx, cy, 276)
    p.ink(iris, '#2E6FB7'); p.ink(iris, '#BFE0F2', (ss(.05, .9, np.cos(an * 36 + np.sin(rr / 22) * .9)) * ss(285, 150, rr)) * .95, .26); p.ink(iris, ink, ss(195, 290, rr) * .85)
    p.ink(p.disc(cx, cy, 138), ink); p.ink(p.disc(cx - 74, cy - 82, 44), cream, wear=0)
    p.save('note.webp', ink, cream)

def still():
    """The same sky as one flat picture, for the company page"""
    v = field(21, 1024, 2048)
    p = Print(1600, 900, '#5BA0C8', 2); t = v[:900, :1600]; up = np.roll(v, -40, 0)[:900, :1600]
    p.ink(np.ones_like(p.x), '#2F7FB0', ss(.35, .05, t) * .5, .26, 6.); p.ink(np.ones_like(p.x), '#F4EFD8', ss(.42, .74, t), .785, 6.); p.ink(np.ones_like(p.x), '#9CC4D6', ss(.02, .22, up - t) * ss(.6, .8, t) * .7, .26, 6.)
    p.save('sky.webp', '#2F7FB0', '#F4EFD8')

if __name__ == '__main__':
    walls(); still(); models(); bench(); note()
