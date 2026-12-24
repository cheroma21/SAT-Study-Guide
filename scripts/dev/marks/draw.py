# Draws the marks and app icons of the two editions (ink line over watercolor), in the sheet layout aulaMark.css expects:
# 8 x 3 cells. Row 1 draws itself in, row 2 is four idle frames + waiting, done, paused, offline, row 3 is the working loop.
#   python3 scripts/dev/marks/draw.py
import math, os, random
import cairocffi as cairo, cv2, numpy as np
from PIL import Image
S = 336
def noise(size, scale, seed):
    r = np.random.default_rng(seed); n = r.random((max(2, size // scale), max(2, size // scale)), dtype=np.float32)
    return cv2.resize(n, (size, size), interpolation=cv2.INTER_CUBIC)
def mask(size, draw):
    s = cairo.ImageSurface(cairo.FORMAT_A8, size, size); c = cairo.Context(s); c.scale(size / 100, size / 100); draw(c); s.flush()
    return np.frombuffer(s.get_data(), np.uint8).reshape(size, s.get_stride())[:, :size].astype(np.float32) / 255
def poly(c, pts, closed=True):
    c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]
    if closed: c.close_path()
def dense(pts, closed, step=1.6):
    out = []; P = pts + [pts[0]] if closed else pts
    for a, b in zip(P, P[1:]):
        n = max(1, int(math.dist(a, b) / step)); out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    return out + [P[-1]]
def circle(x, y, r, n=40, a0=0): return [(x + r * math.cos(a0 + 2 * math.pi * i / n), y + r * math.sin(a0 + 2 * math.pi * i / n)) for i in range(n)]
def rrect(x, y, w, h, r):
    o = []
    for cx, cy, a in [(x + w - r, y + r, -90), (x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180)]:
        o += [(cx + r * math.cos(math.radians(a + k * 15)), cy + r * math.sin(math.radians(a + k * 15))) for k in range(7)]
    return o
class Cell:
    def __init__(s, size, seed, inkc): s.z = size; s.seed = seed; s.rgb = np.zeros((size, size, 3), np.float32); s.a = np.zeros((size, size), np.float32); s.k = 0; s.inkc = inkc
    def over(s, color, m):
        c = np.array(color, np.float32); m3 = m[..., None]; na = m + s.a * (1 - m)
        s.rgb = np.where(na[..., None] > 1e-4, (c * m3 + s.rgb * s.a[..., None] * (1 - m3)) / np.maximum(na[..., None], 1e-4), 0); s.a = na
    def wash(s, pts, color, strength=1.0):
        s.k += 1; r = random.Random(s.seed * 97 + s.k)
        P = [(x + r.uniform(-.7, .7), y + r.uniform(-.7, .7)) for x, y in dense(pts, True, 5)]
        m = mask(s.z, lambda c: (poly(c, P), c.fill()))
        m = cv2.GaussianBlur(m, (0, 0), s.z * .004)
        t = noise(s.z, s.z // 9, s.seed * 31 + s.k); t2 = noise(s.z, s.z // 26, s.seed * 53 + s.k)
        edge = m - cv2.GaussianBlur(m, (0, 0), s.z * .018)
        s.over(color, np.clip(m * (.70 + .32 * t + .12 * (t2 - .5)) + .30 * np.clip(edge, 0, 1) * m, 0, 1) * strength)
        s.over([c * .72 for c in color], np.clip(m * np.clip(t - .62, 0, 1) * .9, 0, 1) * strength)
    def ink(s, pts, closed=False, w=2.3, upto=1.0):
        if upto <= 0: return
        s.k += 1; r = random.Random(s.seed * 131 + s.k); P = dense(pts, closed); P = P[:max(2, int(len(P) * upto))]
        ph = [r.uniform(0, 6.28) for _ in range(4)]
        def d(c):
            c.set_line_cap(cairo.LINE_CAP_ROUND)
            for i, (a, b) in enumerate(zip(P, P[1:])):
                j = lambda i: (.32 * math.sin(i * .5 + ph[0]) + .2 * math.sin(i * 1.7 + ph[1]), .32 * math.sin(i * .6 + ph[2]) + .2 * math.sin(i * 1.4 + ph[3]))
                c.set_line_width(w * (1 + .16 * math.sin(i * .35 + ph[0]) + r.uniform(-.06, .06)))
                p, q = j(i), j(i + 1); c.move_to(a[0] + p[0], a[1] + p[1]); c.line_to(b[0] + q[0], b[1] + q[1]); c.stroke()
        s.over(s.inkc, mask(s.z, d) * .95)
    def img(s): return Image.fromarray(np.dstack([np.clip(s.rgb, 0, 255), np.clip(s.a, 0, 1) * 255]).astype(np.uint8), 'RGBA')
def sym(c, kind, x, y, k=1.0):
    if kind == 'waiting': c.ink([(x - 5*k, y - 5*k), (x - 3*k, y - 10*k), (x + 2*k, y - 11*k), (x + 6*k, y - 7*k), (x + 4*k, y - 2*k), (x, y + 1*k), (x, y + 4*k)]); c.ink([(x, y + 9*k), (x + .4, y + 9.4*k)], w=3)
    if kind == 'done': c.ink([(x - 8*k, y), (x - 2*k, y + 7*k), (x + 9*k, y - 9*k)], w=2.8)
    if kind == 'paused': c.ink([(x - 4*k, y - 7*k), (x - 4*k, y + 7*k)], w=2.8); c.ink([(x + 4*k, y - 7*k), (x + 4*k, y + 7*k)], w=2.8)
WOOD, RED, BLUE, GOLD = (214, 150, 84), (214, 92, 70), (92, 136, 176), (240, 178, 62)
def abacus(c, state='idle', p=1.0, t=0.0, small=False):
    q = lambda a, b: max(0, min(1, (p - a) / (b - a))); col = q(.35, .8)
    out, inn = rrect(10, 12, 80, 76, 7), rrect(20, 22, 60, 56, 3)
    if col:
        ring = out + [out[0]] + (inn + [inn[0]])[::-1]; c.wash(ring, WOOD, col)
    rows = [(35, RED, 3), (50, GOLD, 2), (65, BLUE, 4)] if not small else [(37, RED, 2), (62, BLUE, 2)]
    for i, (y, color, n) in enumerate(rows):
        if state in ('waiting', 'done', 'paused') and (i == 1 or small and i == 0): continue
        c.ink([(20, y), (80, y)], w=1.5, upto=q(.3 + i * .08, .5 + i * .08))
        if state == 'offline' or not q(.55, .9): continue
        r = 6.4 if not small else 9.5; gap = r * 1.72
        slide = (0.5 - 0.5 * math.cos(2 * math.pi * (t + i / 3))) if state == 'working' else (0 if i % 2 == 0 else 1)
        free = 60 - 2 * r - gap * (n - 1) - 1
        for k in range(n):
            # one bead rests at the other end, as on a real abacus mid-count
            off = free * slide if not (state != 'working' and k == n - 1 and i % 2 == 0) else free
            x = 20.5 + r + gap * k + off
            pts = [(x + r * .82 * math.cos(a), y + r * 1.12 * math.sin(a)) for a in [2 * math.pi * j / 26 for j in range(26)]]
            c.wash(pts, color, q(.55, .9)); c.ink(pts, True, w=1.9 if not small else 2.8)
    w = 2.4 if not small else 4
    c.ink(out, True, w=w, upto=q(0, .34)); c.ink(inn, True, w=w * .86, upto=q(.18, .45)); sym(c, state, 50, 50 if not small else 38, 1 if not small else 1.2)
def star(x, y, R, r, rot=0): return [(x + (R if i % 2 == 0 else r) * math.sin(math.pi * i / 4 + rot), y - (R if i % 2 == 0 else r) * math.cos(math.pi * i / 4 + rot) * (1.12 if i % 4 == 0 else 1)) for i in range(8)]
SKY, SEA = (112, 150, 190), (56, 98, 140)
def lodestar(c, state='idle', p=1.0, t=0.0, small=False):
    q = lambda a, b: max(0, min(1, (p - a) / (b - a))); col = q(.4, .8); disc = circle(50, 50, 40, 60, -math.pi / 2)
    if col:
        c.wash(disc, SKY, col * .62); sea = [(50 + 40 * math.cos(a), 50 + 40 * math.sin(a)) for a in [math.radians(27 + 126 * i / 30) for i in range(31)]]; c.wash(sea, SEA, col * .9)
    rise = 0.5 - 0.5 * math.cos(2 * math.pi * t) if state == 'working' else .55
    y = 50 - 14 * rise if state == 'working' else 41; R, r = (24, 9.5) if not small else (29, 12.5)
    st = star(50, y, R, r)
    if state != 'offline' and q(.6, .9): c.wash(st, GOLD, q(.6, .9))
    if state != 'offline': c.ink(st, True, w=2.1 if not small else 3.6, upto=q(.3, .75))
    if not small:
        for k, (x0, x1, yy) in enumerate([(33, 47, 76), (55, 69, 79), (43, 57, 84)]):
            d = 2.5 * math.sin(2 * math.pi * (t + k / 3)) if state == 'working' else 0
            c.ink([(x0 + d + i * (x1 - x0) / 8, yy + 1.1 * math.sin(i * 1.3)) for i in range(9)], w=1.5, upto=q(.7, .95))
    c.ink([(14.5, 68), (85.5, 68)], w=2.1 if not small else 3.4, upto=q(.35, .6)); c.ink(disc, True, w=2.4 if not small else 4, upto=q(0, .4)); 
    if state in ('waiting', 'done', 'paused'): sym(c, state, 50, 42, .62 if not small else .9)
def sheet(fn, dark, small):
    z = 192 if small else S; out = Image.new('RGBA', (z * 8, z * 3)); ink = (236, 232, 222) if dark else (30, 28, 27)
    for row in range(3):
        for k in range(8):
            state = 'working' if row == 2 else 'idle' if row == 0 or k < 4 else ['waiting', 'done', 'paused', 'offline'][k - 4]
            c = Cell(z, 1 + (k % 4 if row == 1 and k < 4 else 0), ink); fn(c, state, (k + 1) / 8 if row == 0 else 1.0, k / 8, small); out.paste(c.img(), (z * k, z * row))
    return out.resize((768, 288), Image.LANCZOS) if small else out
def icon(fn, small=False, size=1024, bg=(250, 246, 238)):
    c = Cell(int(size * .74), 3, (30, 28, 27)); fn(c, 'idle', 1.0, 0, small); m = c.img(); im = Image.new('RGBA', (size, size)); s = cairo.ImageSurface(cairo.FORMAT_A8, size, size); x = cairo.Context(s); x.scale(size / 100, size / 100); poly(x, rrect(4, 4, 92, 92, 21)); x.fill(); s.flush()
    a = Image.fromarray(np.frombuffer(s.get_data(), np.uint8).reshape(size, s.get_stride())[:, :size].copy()); im.paste(Image.new('RGBA', (size, size), bg + (255,)), (0, 0), a); o = (size - m.size[0]) // 2; im.alpha_composite(m, (o, o)); return im
ROOT = os.path.join(os.path.dirname(__file__), '../../..')
for name, fn in [('mathcounts', abacus), ('sat', lodestar)]:
    d = os.path.join(ROOT, 'editions', name); os.makedirs(d + '/icons', exist_ok=True)
    for dark in (0, 1):
        for sm in (0, 1): sheet(fn, dark, sm).save(f"{d}/mark{'-small' if sm else ''}-{'dark' if dark else 'light'}.webp", quality=88, method=4)
    big, sm = icon(fn), icon(fn, True); big.save(d + '/icon.png')
    for n in (16, 32, 48, 64, 128, 256, 512): (sm if n <= 48 else big).resize((n, n), Image.LANCZOS).save(f'{d}/icons/{n}x{n}.png')
    # each size is embedded as drawn: the small ones use the simpler version
    fr = {n: Image.open(f'{d}/icons/{n}x{n}.png') for n in (16, 32, 48, 64, 128, 256)}
    fr[256].save(d + '/icon.ico', sizes=[(n, n) for n in fr], append_images=[fr[n] for n in fr if n != 256])
    fr[32].save(d + '/tray.png'); fr[64].save(d + '/tray@2x.png')
