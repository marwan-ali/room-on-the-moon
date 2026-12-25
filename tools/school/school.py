"""المدرسة: مربع ناقص ضلع، مثل ما وصفها صاحب المشروع. متر بشري.
المحاور: x=0 نص الممر الواسع، z=0 حائط الضلع الوسط على الساحة، والساحة بالسالب، y=0 أرض الطرمة والساحة أوطى بـDROP.
باب غرفة المعلمين (DOOR) هو نفسه باب الدرج الطويل."""
import math, random, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../station'))
import shapes
from shapes import Shape, V
import station                                  # يضيف lathe_at و long وغيرهن على Shape
shapes.TILED.update({1: 2.0, 2: 4.8, 3: 2.0, 4: 1.0, 5: 2.0}); shapes.MEAN.update({0: (.5, .46, .38), 1: (.58, .56, .52), 2: (.26, .24, .20), 3: (.24, .19, .11), 4: (.60, .59, .57), 5: (.33, .24, .12)})
PASS, DEEP, YARD, WING, OUT, END, DROP = 2.5, 7.5, 12.0, 15.0, 21.0, -38.5, .15   # نص الممر، عمقه، نص الساحة، حايط الصفوف، ظهر الصفوف، نهاية الجناح
TOP, ROOF, FENCE, FAR, FRONT, SIDE = 3.3, 4.15, 2.5, -46.0, 13.0, 25.0; T = .25; ROOM = 7.0
DOOR = (-PASS, 0, 2.2); DW, DH = 1.0, 2.1
CREAM, GREEN, WHITE, METAL, RUST = '#efe3c2', '#7f9c84', '#f4efe2', '#5d7f86', '#6d4a33'
OPEN = {'a': (1, 1), 'b': (-1, 2), 'gym': (-1, 4)}   # الجناح ورقم الصف من الممر
POLE = (0, -20.0); NET = (4.9, -29.0); HOOP = (11.2, -29.0)
class School(Shape):                            # المستطيل الواگف ينام على جنبه بصورة الضوء، حتى ترص
    lift = .005                                 # المكان واسع فدقة المواقع ٢ ملم، والرسم لازم يطلع أبعد منها
    def pack(self, size, pad=2):
        self.lay = [h > w for w, h in self.lm]; keep = self.lm; self.lm = [(h, w) if h > w else (w, h) for w, h in keep]
        try: return super().pack(size, pad)
        finally: self.lm = keep
    def out(self, which, size=0):
        if size:
            self.pack(size)
            for row in which[0]:
                if self.lay[int(row[0, 13])] and not row[0, 15]: row[:, 14] = [0, 2, 1, 3]
        return super().out(which, size)
def wall(S, x, z, dx, dz, L, y0, y1, holes=(), bands=((9, CREAM, 0.),), dens=30, mat=1):
    """حائط من (x,z) باتجاه (dx,dz)، ووجهه على يسار الماشي... الناظم = (-dz, dx). bands: (لحد ارتفاع، لون، لمعة)"""
    a = y0
    for top, c, gl in bands:
        b = min(top, y1)
        if b > a: S.grid([0, L], [a, b], [(h[0], h[1], max(h[2], a), min(h[3], b)) for h in holes if h[2] < b and h[3] > a], lambda u, v: (x + dx * u, v, z + dz * u), mat=mat, dens=dens, c=c, gl=gl)
        a = max(a, b)
def reveal(S, x, z, dx, dz, h, t=T, c=WHITE, floor=True, dens=24):   # سماكة الفتحة
    u0, u1, v0, v1 = h; nx, nz = -dz, dx; P = lambda u, v, d: V(x + dx * u - nx * d, v, z + dz * u - nz * d)
    for (o, a, b) in ((P(u0, v0, 0), P(u0, v0, t) - P(u0, v0, 0), V(0, v1 - v0, 0)), (P(u1, v0, t), P(u1, v0, 0) - P(u1, v0, t), V(0, v1 - v0, 0)), (P(u0, v1, t), P(u1, v1, t) - P(u0, v1, t), P(u0, v1, 0) - P(u0, v1, t))): S.quad(o, a, b, 1, dens=dens, c=c)
    if floor: S.quad(P(u0, v0, 0), P(u1, v0, 0) - P(u0, v0, 0), P(u0, v0, t) - P(u0, v0, 0), 4 if v0 > .1 else 3, dens=dens, c='#cfc8b8' if v0 > .1 else '#ffffff')
def dark(S, x, z, dx, dz, h, t):                # ظلمة ورا الباب والشباك المقفول، حتى ما تبين السما من الشگوگ
    u0, u1, v0, v1 = h; e = .02; S.quad((x + dx * (u0 - e) + dz * t, v0 - e, z + dz * (u0 - e) - dx * t), (dx * (u1 - u0 + 2 * e), 0, dz * (u1 - u0 + 2 * e)), (0, v1 - v0 + 2 * e, 0), 4, res=9, c='#0b0d0d')
def bars(S, x, z, dx, dz, h, blind=0, rnd=None, c=METAL):   # شباك حديد بمشبك. blind: ٠ مفتوح للهوا، ١ جام مصبوغ وظلمة وراه
    u0, u1, v0, v1 = h; W, H = u1 - u0, v1 - v0; ry = math.atan2(-dz, dx)
    with S.push(x + dx * u0, v0, z + dz * u0, ry):
        n = max(2, round(W / .6)); q = -.12
        for y in (.02, H - .02, H * .62): S.box(W / 2, y, q, W, .04, .04, .004, c=c, gl=.2)
        for i in range(n + 1): S.box(W * i / n, H / 2, q, .04, H, .04, .004, c=c, gl=.2)
        for i in range(1, n * 4):
            if i % 4: S.tube([(W * i / n / 4, 0, q + .05), (W * i / n / 4, H, q + .05)], .006, 4, caps=False, c=c)
        for y in (H * .22, H * .44, H * .8): S.box(W / 2, y, q + .05, W, .014, .006, .001, c=c)
        for i in range(n):
            for a, b in ((0, H * .62), (H * .62, H)):
                k = rnd.random() if rnd else 1
                if blind: S.quad((W * i / n, a, q - .015), (W / n, 0, 0), (0, b - a, 0), 4, res=.4, c='#1d2426' if k < .55 else '#8f9d94' if k < .88 else '#3b4a4c', gl=.45)
                elif k < .16: S.quad((W * i / n, a, q - .012), (W / n, 0, 0), (0, b - a, 0), 0, 'carton', res=.4); S.quad((W * (i + 1) / n, a, q - .014), (-W / n, 0, 0), (0, b - a, 0), 0, 'carton', res=.4)
# العتبة DH + .031: نازلة ٤ ملم عن سماكة الفتحة، وإلا يرتعشن
def door(S, x, z, dx, dz, u, c=METAL, ajar=0, r=None, w=DW, sign=None):   # باب حديد بإطاره. u بداية الفتحة
    with S.push(x + dx * u, 0, z + dz * u, math.atan2(-dz, dx)):
        for s in (-.03, w + .03): S.box(s, DH / 2, -.1, .07, DH, .14, .006, c='#4d5a58', gl=.2)
        S.box(w / 2, DH + .031, -.1, w + .13, .07, .14, .006, c='#4d5a58', gl=.2)
        with S.push(0, 0, -.13, ajar):
            S.box(w / 2, DH / 2 + .01, 0, w - .02, DH - .03, .04, .005, c=c, gl=.3)
            for s in (-1, 1):
                for y0, y1 in ((.14, .72), (.80, 1.30), (1.38, 1.96)): S.box(w / 2, (y0 + y1) / 2, s * .022, w - .24, y1 - y0, .012, .008, c=c, gl=.3)
                S.tube([(w - .09, 1.04, s * .02), (w - .09, 1.04, s * .075), (w - .20, 1.04, s * .075)], .011, 7, bend=.02, c='#b9b4a4', gl=.6); S.box(w - .09, 1.0, s * .024, .045, .19, .01, .003, c='#a39c88', gl=.5)
        if r: W, H = (.62, .22) if r not in ('teachers', 'affairs') else (.56, .20); y = DH + .26; S.box(w / 2, y, .012, .60 if len(r) > 6 or r in ('sports', 'store') else .36, .19 if r[:5] != 'class' else .20, .018, .003, c='#2b2b28', faces=dict(F=r))
def desk(S, x, z, ry, c, rnd, copy=None):      # رحلة: حديد وخشب، ومقعدها ملزوگ بيها. وجه الطالبة باتجاه -z المحلي
    with S.push(x, 0, z, ry):
        m = '#3a3f40'
        for s in (-.52, .52):
            for (y, zz, h, d) in ((.36, -.30, .72, .035), (.36, .06, .70, .035), (.21, .34, .42, .035), (.40, .56, .80, .035)): S.box(s, y, zz, .035, h, d, .003, c=m, gl=.25)
            S.box(s, .05, .13, .035, .035, .92, .003, c=m, gl=.25); S.box(s, .40, .45, .03, .03, .26, .003, c=m)
        with S.push(0, .735, -.12, 0, .10): S.box(0, 0, 0, 1.2, .025, .42, .005, c=c, gl=.42, faces=dict(T=dict(r='wood', c=c, gl=.42)))
        S.box(0, .60, -.13, 1.12, .015, .36, .003, c=c); S.box(0, .66, -.31, 1.12, .13, .015, .003, c=c); S.box(0, .43, .44, 1.2, .025, .28, .005, c=c, gl=.38, faces=dict(T=dict(r='wood', c=c, gl=.38))); S.box(0, .70, .575, 1.2, .18, .02, .005, c=c, gl=.3)
        if copy:
            with S.push(rnd.uniform(-.35, .3), .755, -.10, rnd.uniform(-.3, .3), .10): S.box(0, .004, 0, .17, .008, .22, .001, c='#cbb98f'); S.quad((-.085, .0095, .11), (.17, 0, 0), (0, 0, -.22), 0, copy, res=.3); S.box(.12, .004, .0, .007, .007, .15, .001, c='#b5472e')
def fan(S, x, z, a):
    with S.push(x, 0, z, a):
        S.tube([(0, TOP, 0), (0, 2.86, 0)], .014, 6, c='#d6d0bd'); S.lathe_at(0, 2.76, 0, [(0, 0), (.10, .01), (.115, .05), (.10, .10), (.03, .12), (0, .12)], '#ddd6c2', 16)
        for i in range(3):
            with S.push(0, 2.80, 0, i * 2.0944, 0, 0): S.box(.38, 0, 0, .60, .008, .13, .003, c='#d3ccb6'); S.box(.11, 0, 0, .12, .012, .04, .003, c='#8a8370')
def tubelight(S, x, z, ry=0):
    with S.push(x, TOP - .05, z, ry): S.box(0, .02, 0, 1.24, .05, .06, .006, c='#d8d3c2'); S.tube([(-.58, -.022, 0), (.58, -.022, 0)], .015, 7, c='#e6e6dc', gl=.3)
def classroom(S, key, side, k, rnd):           # صف مفتوح. محاوره: السبورة على جهة الممر، والرحلات تباوعلها
    z1 = -3.5 - k * ROOM; z0 = z1 - ROOM; xa, xb = (WING + T, OUT) if side > 0 else (-OUT, -WING - T); L = xb - xa; Z = ROOM - .2; b0, b1 = z0 + .1, z1 - .1; cx = (xa + xb) / 2
    B = ((1.25, GREEN, .22), (9, CREAM, .04)); q = S.quad
    q((xa, 0, b1), (L, 0, 0), (0, 0, -Z), 3, dens=34, gl=.24); q((xa, TOP, b0), (L, 0, 0), (0, 0, Z), 1, dens=18, c=WHITE)
    win = [(1.0, 3.0, 1.35, 2.55), (3.8, 5.8, 1.35, 2.55)]
    inner = OPENINGS[key]                       # فتحات حائط الطرمة، بمحور z من بداية الصف
    if side > 0: wall(S, xa, b1, 0, -1, Z, 0, TOP, [(a - .1, b - .1, c, d) for a, b, c, d in inner], B, 32); wall(S, xb, b0, 0, 1, Z, 0, TOP, win, B, 32); [(reveal(S, OUT, b0, 0, 1, h, .3), bars(S, OUT, b0, 0, 1, h, 0, rnd)) for h in win]
    else: wall(S, xb, b0, 0, 1, Z, 0, TOP, [(Z + .1 - b, Z + .1 - a, c, d) for a, b, c, d in inner], B, 32); wall(S, xa, b1, 0, -1, Z, 0, TOP, win, B, 32); [(reveal(S, -OUT, b1, 0, -1, h, .3), bars(S, -OUT, b1, 0, -1, h, 0, rnd)) for h in win]
    wall(S, xa, b0, 1, 0, L, 0, TOP, (), B, 30); wall(S, xb, b1, -1, 0, L, 0, TOP, (), B, 30)
    S.solids += [[xa - 1, xb + 1, 0, 9, z0 - .1, b0], [xa - 1, xb + 1, 0, 9, b1, z1 + .1]] + ([[OUT, OUT + 1, 0, 9, z0, z1]] if side > 0 else [[-OUT - 1, -OUT, 0, 9, z0, z1]])
    if key == 'gym': return gym(S, xa, xb, b0, b1, cx, rnd)
    with S.push(cx, 0, b1, math.pi):            # حائط السبورة
        S.box(0, 1.55, .03, 3.4, 1.62, .05, .012, c='#5b4028', gl=.2); q((-1.62, .81, .057), (3.24, 0, 0), (0, 1.48, 0), 0, 'board_' + key, res=.4, gl=.12); S.box(0, .72, .08, 3.4, .03, .12, .005, c='#5b4028')
        for i in range(5): S.tube([(-1.2 + i * .19, .742, .08), (-1.2 + i * .19 + rnd.uniform(.03, .07), .742, .09)], .0055, 5, c='#f2efe4')
        S.box(.9, .755, .08, .15, .045, .06, .008, c='#4b4f58'); q((-2.55, 1.35, .008), (.62, 0, 0), (0, .84, 0), 0, 'alphabet' if key == 'a' else 'times', res=.3); q((1.98, 1.35, .008), (.62, 0, 0), (0, .84, 0), 0, 'times' if key == 'a' else 'alphabet', res=.3)
    s = 1 if side > 0 else -1; tx = cx + s * 1.9; tz = b1 - 1.15          # ميز المعلمة وكرسيها
    S.box(tx, .74, tz, 1.2, .035, .62, .006, c='#8a6238', gl=.35, faces=dict(T=dict(r='wood', gl=.35))); [S.box(tx + a, .36, tz + b, .045, .72, .045, .004, c='#6e4a26') for a in (-.54, .54) for b in (-.26, .26)]; S.box(tx, .56, tz - .27, 1.05, .3, .02, .004, c='#7a5530'); S.solid(tx - .6, tx + .6, 0, .8, tz - .31, tz + .31)
    with S.push(tx, 0, tz + .52, .25): [S.box(a, .22 if b < 0 else .42, b, .035, .44 if b < 0 else .86, .035, .003, c='#6e4a26') for a in (-.18, .18) for b in (-.17, .17)]; S.box(0, .45, 0, .42, .03, .40, .006, c='#8a6238', gl=.3); S.box(0, .76, .17, .38, .16, .02, .005, c='#8a6238', gl=.3)
    if key == 'a':
        for i in range(6): S.box(tx - .35 + rnd.uniform(-.01, .01), .765 + i * .011, tz, .18, .010, .24, .002, c=('#3f6b8e', '#b7a57d')[i % 2])
        q((tx - .44, .8275, tz + .12), (.18, 0, 0), (0, 0, -.24), 0, 'cover', res=.3); S.lathe_at(tx + .3, .757, tz - .05, [(0, 0), (.028, 0), (.033, .075), (.030, .075), (0, .02)], '#c9b48f', 12, gl=.5)
    wood = ('#b98a52', '#a87440', '#9fa39a', '#8e5b34', '#b98a52')
    for col in range(3):
        for row in range(4):
            if (col, row) == (2 if s > 0 else 0, 3): continue                                             # رحلة ناقصة من زمان
            x, z = cx + (col - 1) * 1.75, b1 - 2.75 - row * 1.12; desk(S, x + rnd.uniform(-.04, .04), z + rnd.uniform(-.04, .04), rnd.uniform(-.03, .03) + math.pi, rnd.choice(wood), rnd, rnd.choice(['copy0', 'copy1', 'cover']) if key == 'a' and rnd.random() < .6 else None); S.solid(x - .6, x + .6, 0, .8, z - .6, z + .34)
    fan(S, cx, b1 - 2.3, .4); fan(S, cx, b1 - 5.0, 1.3); tubelight(S, cx, b1 - 3.6); tubelight(S, cx - s * 1.8, b1 - 3.6)
    S.lathe_at(cx - s * 2.6, 0, b1 - .5, [(.0, .01), (.12, .01), (.155, .32), (.145, .32), (.11, .03), (0, .03)], '#a33a2c', 14)
def gym(S, xa, xb, b0, b1, cx, rnd):           # غرفة الرياضة: مخزن وفوضى مرتبة
    for i, c in enumerate(('#2f5d7c', '#2f5d7c', '#3a6b52', '#2f5d7c', '#8b3a2e')): S.box(xa + 1.3, .09 + i * .17, b0 + 1.1, 2.0, .16, 1.25, .035, c=c, gl=.3)
    S.solid(xa + .3, xa + 2.3, 0, .9, b0 + .45, b0 + 1.75)
    for y in (.35, .95, 1.55): S.box(cx + 1.0, y, b0 + .28, 2.4, .03, .5, .004, c='#6b6f6c', gl=.2)
    for a in (-.18, 1.0, 2.18):
        for d in (.06, .5): S.box(cx + a, .85, b0 + d, .04, 1.7, .04, .003, c='#4e5553', gl=.2)
    S.solid(cx - .2, cx + 2.2, 0, 1.7, b0, b0 + .55)
    def ball(x, y, z, r, rect):
        X, Y, w, h = S.rects[rect]; import numpy as np; P, UV, F = [], [], []; n, m = 16, 10; a = rnd.uniform(0, 6)
        for j in range(m + 1):
            for i in range(n + 1): t, p = i * 2 * math.pi / n + a, j * math.pi / m; P.append((math.cos(t) * math.sin(p), math.cos(p), math.sin(t) * math.sin(p))); UV.append((X + w * i / n, Y + h * j / m))
        for j in range(m):
            for i in range(n): k = j * (n + 1) + i; F += [(k, k + 1, k + n + 2), (k, k + n + 2, k + n + 1)]
        P = np.array(P); S.add(P * r + V(x, y, z), P, UV, F, 0, gl=.2)
    for i, r in enumerate(('volley', 'volley', 'basket', 'volley', 'basket')): ball(cx + .05 + i * .42, .365 + .115, b0 + .28, .115, r)
    for i, r in enumerate(('volley', 'basket', 'volley')): ball(cx + 1.2 + i * .33, .965 + .115, b0 + .28, .115, r)
    ball(cx + .3, .115, b0 + 2.2, .115, 'volley')
    for i in range(6): S.lathe_at(cx + .1, .965 + i * .022, b0 + .28, [(.11, 0), (.12, .01), (.11, .02), (.10, .01), (.11, 0)], ('#c8a22c', '#b5472e', '#3a6b52')[i % 3], 16)
    for i, c in enumerate(('#c8a22c', '#b5472e', '#3f6b8e')):            # أطواق معلّقة
        with S.push(xb - .05 - i * .012, 1.75 - i * .03, b0 + 2.3 + i * .22, math.pi / 2, math.pi / 2): S.lathe([(.39, -.009), (.408, 0), (.39, .009), (.372, 0), (.39, -.009)], 34, c=c, gl=.4)
    for i in range(5): S.tube([(xb - .06, 1.7, b0 + 3.6 + i * .1), (xb - .09, 1.05, b0 + 3.57 + i * .1), (xb - .05, 1.68, b0 + 3.65 + i * .1)], .006, 5, bend=.12, c=('#c9bd99', '#b5472e', '#c9bd99')[i % 3])
    S.box(xb - .03, 1.72, b0 + 3.8, .03, .06, .7, .004, c='#6e4a26'); S.box(cx - .9, .42, b1 - .35, 1.9, .05, .32, .006, c='#8a6238', gl=.3); [S.box(cx - .9 + a, .2, b1 - .35, .05, .40, .28, .004, c='#5d4228') for a in (-.8, .8)]; S.solid(cx - 1.85, cx + .05, 0, .45, b1 - .52, b1 - .18)
    for i in range(4):
        with S.push(xa + .12, .95, b0 + 2.6 + i * .16, 0, 0, .09): S.tube([(0, -.95, 0), (0, .95, 0)], .014, 6, c=('#d9d2bd', '#b5472e')[i % 2])
    tubelight(S, cx, (b0 + b1) / 2)
def roll(S):                                   # الشبكة ملفوفة، بعد ما انشالت
    xb = -WING - T; cx = (-OUT + xb) / 2; z = -3.5 - 4 * ROOM - .45
    S.tube([(cx - 1.75, .53, z), (cx - .05, .53, z)], .085, 12, c='#39403c'); S.tube([(cx - 1.80, .53, z), (cx, .53, z)], .05, 10, c='#ded8c6')
    for i in range(7): S.tube([(cx - 1.6 + i * .24 + 0, .53 + math.sin(a) * .088, z + math.cos(a) * .088) for a in [k * math.pi / 5 for k in range(11)]], .006, 4, caps=False, c='#a49c84')
    S.tube([(cx - .05, .56, z), (cx + .05, .30, z - .16), (cx - .1, .02, z - .34), (cx - .5, .012, z - .42), (cx - .7, .012, z - .30)], .007, 5, bend=.1, c='#cfc7ae')
OPENINGS = {k: [(.45, .45 + DW, 0, DH), (2.3, 4.1, 1.55, 2.55), (4.7, 6.5, 1.55, 2.55)] for k in ('a', 'b', 'gym')}
def build(rects):
    S = School(rects); q, box = S.quad, S.box; rnd = random.Random(1995); B = ((1.25, GREEN, .22), (9, CREAM, .03))
    # ---- أرضيات وسقوف ----
    for x in (-WING, YARD): q((x, 0, -3), (3, 0, 0), (0, 0, END + 3), 3, dens=44, gl=.2); q((x, TOP, END), (3, 0, 0), (0, 0, -END - 3), 1, dens=14, c=WHITE)
    q((-WING, 0, 0), (2 * WING, 0, 0), (0, 0, -3), 3, dens=44, gl=.2); q((-WING, TOP, -3), (2 * WING, 0, 0), (0, 0, 3), 1, dens=16, c=WHITE)
    q((-PASS, 0, DEEP), (2 * PASS, 0, 0), (0, 0, -DEEP), 3, dens=44, gl=.26); q((-PASS, TOP, 0), (2 * PASS, 0, 0), (0, 0, DEEP), 1, dens=22, c=WHITE)
    # ---- الممر الواسع: أربع أبواب ----
    P = {-1: ((2.2, 'teachers'), (5.6, 'affairs')), 1: ((2.2, 'principal'), (5.6, 'personnel'))}
    for s in (-1, 1):
        hs = [(z - DW / 2, z + DW / 2, 0, DH) for z, _ in P[s]]
        if s < 0: x0, z0, dz = -PASS, DEEP, -1; hs = [(DEEP - b, DEEP - a, c, d) for a, b, c, d in hs]
        else: x0, z0, dz = PASS, 0, 1
        wall(S, x0, z0, 0, dz, DEEP, 0, TOP, hs, B, 36)
        for h, (z, r) in zip(hs, P[s]):
            reveal(S, x0, z0, 0, dz, h, .2, floor=True)
            if r == 'teachers': S.box(s * PASS - .0, DH + .28, z, .02, .22, .62, .003, c='#2b2b28', faces=dict(R=r)); S.box(-PASS - .1, DH + .031, z, .14, .07, DW + .13, .006, c='#59636a', gl=.2); [S.box(-PASS - .1, DH / 2, z + t, .14, DH, .07, .006, c='#59636a', gl=.2) for t in (-DW / 2 - .03, DW / 2 + .03)]
            else: door(S, x0, z0, 0, dz, h[0], '#7a5a3a', r=r); dark(S, x0, z0, 0, dz, h, .2)
        S.solids.append([*sorted((s * PASS, s * WING)), 0, 9, 0, DEEP + .3])
    with S.push(PASS - .012, 1.55, 3.9, -math.pi / 2): box(0, 0, 0, 1.36, .98, .03, .008, c='#4f3622', faces=dict(F='notices'))
    with S.push(-PASS + .006, 2.72, 3.9, math.pi / 2): q((-1.15, -.16, 0), (2.3, 0, 0), (0, .30, 0), 0, 'slogan1', res=.4)
    box(PASS - .28, .43, 3.9, .34, .05, 1.7, .008, c='#8a6238', gl=.3); [box(PASS - .28, .2, 3.9 + t, .3, .4, .05, .004, c='#5d4228') for t in (-.7, .7)]; S.solid(PASS - .45, PASS, 0, .5, 3.05, 4.75)
    tubelight(S, 0, 2, math.pi / 2); tubelight(S, 0, 5.4, math.pi / 2)
    # البوابة: مشبك حديد مسدود، ووراه الحوش الأمامي
    for i in range(-20, 21): x = i * .122; S.tube([(x, 0, DEEP + .05), (x, TOP - .02, DEEP + .05)], .011, 5, caps=False, c='#4f7067', gl=.2)
    for y in (.05, 1.1, 2.15, TOP - .05): box(0, y, DEEP + .05, 5, .05, .035, .004, c='#4f7067', gl=.2)
    box(0, 1.1, DEEP + .0, .12, .2, .05, .006, c='#7a7f7c', gl=.4); S.solid(-PASS, PASS, 0, 9, DEEP - .05, DEEP + .3)
    # ---- حائط الضلع الوسط على الطرمة ----
    for s in (-1, 1):
        a, b = (-WING, -PASS) if s < 0 else (PASS, WING); L = b - a; hs = [(a0, a0 + 2.2, 1.2, 2.45) for a0 in ((1.6, 5.2, 8.8) if s < 0 else (1.5, 5.1, 8.7))]
        wall(S, b, 0, -1, 0, L, 0, TOP, [(L - y, L - x, c, d) for x, y, c, d in hs], B, 32); [(reveal(S, b, 0, -1, 0, (L - h[1], L - h[0], h[2], h[3]), .16, dens=14), dark(S, b, 0, -1, 0, (L - h[1], L - h[0], h[2], h[3]), .16), bars(S, b, 0, -1, 0, (L - h[1], L - h[0], h[2], h[3]), 1, rnd)) for h in hs]
    with S.push(8.8, 2.86, -.012, math.pi): q((-1.7, -.2, 0), (3.4, 0, 0), (0, .42, 0), 0, 'slogan2', res=.5)
    # ---- جناحين: حيطان الصفوف ----
    keys = {v: k for k, v in OPEN.items()}; names = iter(range(9))
    for s in (1, -1):
        holes = []
        for k in range(5):
            o = .5 + k * ROOM + 3.0; key = keys.get((s, k)); [holes.append((a + o, b + o, c, d, key, i)) for i, (a, b, c, d) in enumerate(OPENINGS['a'])]
        L = -END; F = [(h[0], h[1], h[2], h[3]) for h in holes]; x = s * WING
        # الحائط يبدي من z=0
        if s > 0: O = (x, END, 0, 1); G = [(L - b, L - a, c, d) for a, b, c, d in F]
        else: O = (x, 0, 0, -1); G = F
        wall(S, *O, L, 0, TOP, G, B, 32)
        for g, h in zip(G, holes):
            key, i = h[4], h[5]; reveal(S, *O, g, T if key else .16, dens=26 if key else 14)
            if not key: dark(S, *O, g, .16)
            if i == 0:
                r = 'sports' if key == 'gym' else f'class{next(names)}'
                if s > 0: door(S, *O, g[0], METAL, r=r) if not key else ajar(S, x, h[0], s, r)
                else: door(S, *O, g[0], METAL, r=r) if not key else ajar(S, x, h[0], s, r)
            else: bars(S, *O, g, 0 if key else 1, rnd)
        for k in range(5):                      # كل صف مقفول كتلة وحدة، والمفتوح إله حيطانه
            z1 = -3.5 - k * ROOM; a, b = sorted((s * WING, s * OUT))
            if (s, k) not in keys: S.solids.append([a, b, 0, 9, z1 - ROOM, z1])
            else:
                z = z1 - .45; a, b = sorted((s * WING, s * (WING + T))); S.solids += [[a, b, 0, 9, z1 - ROOM, z - DW], [a, b, 0, 9, z, z1]]
        S.solids.append([*sorted((s * WING, s * OUT)), 0, 9, -3.5, .5])
        for key in ('a', 'b', 'gym'):
            if OPEN[key][0] == s: classroom(S, key, s, OPEN[key][1], rnd)
    # ---- عمدان وروافد ----
    def column(x, z): q0 = .23; [wall(S, x + dx, z + dz, ax, az, .46, -DROP, 2.92, (), ((1.1, GREEN, .15), (9, CREAM, 0)), 26) for dx, dz, ax, az in ((-q0, q0, 1, 0), (q0, -q0, -1, 0), (q0, q0, 0, -1), (-q0, -q0, 0, 1))]; S.solids.append([x - q0, x + q0, -1, 9, z - q0, z + q0])
    zs = [-3 - i * 3.55 for i in range(11)]
    for s in (-1, 1): [column(s * (YARD + .22), z - .22 if i == 0 else z) for i, z in enumerate(zs)]
    for x in (-8.6, -5.4, -2.9, 2.9, 5.4, 8.6): column(x, -2.78)   # طالع سنتيم عن حافة الطرمة: إذا انطبقن ينخبز أسود
    E = END - .0; f = lambda *a, **k: q(*a, 1, **{**dict(dens=20, c='#e8dcbc'), **k})
    for s in (-1, 1):                           # واجهة السگف على الساحة، وداخلها، وجوّاها
        x = s * YARD; L = -3 - E
        if s < 0: f((x, 2.92, -3), (0, 0, -L), (0, ROOF - 2.92, 0)); f((x - .46, 2.92, E), (0, 0, L + .46), (0, TOP - 2.92, 0), dens=16); f((x - .46, 2.92, E), (.46, 0, 0), (0, 0, L + .46), dens=14)
        else: f((x, 2.92, E), (0, 0, L), (0, ROOF - 2.92, 0)); f((x + .46, 2.92, -2.54), (0, 0, -L - .46), (0, TOP - 2.92, 0), dens=16); f((x, 2.92, E), (.46, 0, 0), (0, 0, L + .46), dens=14)
        S.long(x + s * .1, ROOF + .04, (E - 3) / 2, .34, .08, L, .01, c='#cbbf9f')
    f((YARD, 2.92, -3), (-2 * YARD, 0, 0), (0, ROOF - 2.92, 0)); f((-YARD - .46, 2.92, -2.54), (2 * YARD + .92, 0, 0), (0, TOP - 2.92, 0), dens=16); f((-YARD, 2.92, -3), (2 * YARD, 0, 0), (0, 0, .46), dens=14); [box(-11 + i * 2, ROOF + .04, -2.9, 2, .08, .34, .01, c='#cbbf9f') for i in range(12)]
    for x in (-YARD, YARD):               # مزاريب
        z = -3.3; S.tube([(x - (.05 if x > 0 else -.05), 3.0, z), (x - (.05 if x > 0 else -.05), .05, z)], .045, 8, c='#8b8f86', gl=.2)
    # حافة الطرمة ودرجتها
    for x0, z0, u, v in ((-YARD, -3, (0, 0, E + 3), None), (YARD, E, (0, 0, -3 - E), None), (YARD, -3, (-2 * YARD, 0, 0), None)): q((x0, -DROP, z0), u, (0, DROP, 0), 2, dens=24)
    for s in (-1, 1): q((s * WING if s > 0 else -YARD, -DROP, E), (-3, 0, 0), (0, DROP, 0), 2, dens=20)
    # ---- برّه: طابوق ----
    for s in (-1, 1):
        win = [(a + k * ROOM + 3.6, b + k * ROOM + 3.6, 1.35, 2.55) for k in range(5) for a, b in ((1.0, 3.0), (3.8, 5.8))]; L = -E + DEEP; o = DEEP
        W = [(a + o, b + o, c, d) for a, b, c, d in win]
        if s < 0: wall(S, -OUT - .3, E, 0, 1, L, -DROP, ROOF, [(L - b, L - a, c, d) for a, b, c, d in W], ((9, '#fff', 0),), 10, 5)
        else: wall(S, OUT + .3, DEEP, 0, -1, L, -DROP, ROOF, W, ((9, '#fff', 0),), 10, 5)
        x0, x1 = sorted((s * WING, s * (OUT + .3))); q((x1, -DROP, E), (x0 - x1, 0, 0), (0, ROOF + DROP, 0), 5, dens=20)
        xa, xb = sorted((s * YARD, s * WING)); q((xb, TOP, E), (xa - xb, 0, 0), (0, ROOF - TOP, 0), 1, dens=12, c='#e8dcbc'); q((YARD + .46 if s > 0 else -YARD, 2.92, E), (-.46, 0, 0), (0, TOP - 2.92, 0), 1, dens=12, c='#e8dcbc')   # نهاية الجسر
        for k in range(5):                       # الي ورا شبابيك المقفول ظلمة
            if (s, k) in keys: continue
            z1 = -3.6 - k * ROOM; [box(s * (OUT + .2), 1.95, z1 - (a + b) / 2, .04, 1.3, 2.1, .004, c='#20282a') for a, b in ((1, 3), (3.8, 5.8))]
        # باب حديد بين الجناح والسياج
        xa, xb = sorted((s * (OUT + .3), s * SIDE)); box((xa + xb) / 2, .95, E + .1, xb - xa, 2.2, .05, .01, c='#4f7067', gl=.2); [box((xa + xb) / 2 + t, .95, E + .06, .05, 2.2, .05, .006, c='#42605a') for t in (-1.7, -.85, 0, .85, 1.7)]; S.solids.append([xa, xb, -1, 9, E, E + .3]); S.solids.append([*sorted((s * WING, s * OUT)), -1, 9, E - .02, E + .05])
        q((OUT if s > 0 else -SIDE, -DROP, DEEP), (SIDE - OUT, 0, 0), (0, 0, E - DEEP), 2, dens=5, c='#cdbf9f')
        # السياج
        x = s * SIDE; Q = FRONT - FAR
        q((x, -DROP, FRONT if s < 0 else FAR), (0, 0, s * Q), (0, FENCE + DROP, 0), 5, dens=8); S.long(x, FENCE + .03, (FRONT + FAR) / 2, .3, .07, Q, .01, c='#b5a98c', step=6); S.solids.append([*sorted((x, x + s)), -1, 9, FAR, FRONT])
    q((-SIDE, -DROP, FAR), (2 * SIDE, 0, 0), (0, FENCE + DROP, 0), 5, dens=20); [box(-SIDE + 2.5 + i * 5, FENCE + .03, FAR, 5, .07, .3, .01, c='#b5a98c') for i in range(10)]; S.solids.append([-SIDE, SIDE, -1, 9, FAR - 1, FAR])
    q((-SIDE, -DROP, END - .8), (2 * SIDE, 0, 0), (0, 0, FAR - END + .8), 2, dens=14, c='#d6c6a4')                                   # الضلع المفتوح: تراب مدكوك فوگ صبة
    for x in (-SIDE, YARD): q((x, -DROP, END), (SIDE - YARD, 0, 0), (0, 0, -.8), 2, dens=14, c='#d6c6a4')      # يكمل الأرض يم نهاية الجناحين
    # الواجهة الأمامية من ورا المشبك
    q((-SIDE, -DROP, FRONT), (2 * SIDE, 0, 0), (0, 0, DEEP - FRONT), 2, dens=9, c='#d6c6a4'); q((SIDE, -DROP, FRONT), (-2 * SIDE, 0, 0), (0, FENCE + DROP, 0), 5, dens=12); box(0, .85, FRONT - .05, 3.6, 2.0, .06, .01, c='#42605a', gl=.2); [box(x, .85, FRONT - .1, .06, 2.0, .06, .006, c='#36504b') for x in (-1.8, -.9, 0, .9, 1.8)]
    [box(s * 1.98, 1.15, FRONT - .1, .34, 2.6, .34, .02, 1, c=CREAM) for s in (-1, 1)]
    # ---- الساحة: السارية، عمود السلة، وعمودين الشبكة ----
    x, z = POLE; S.lathe_at(x, -DROP, z, [(0, .30), (.5, .30), (.5, .15), (.8, .15), (.8, 0)][::-1], '#c9bfa6', 4, gl=0); S.tube([(x, 0, z), (x, 4.2, z)], .04, 10, c='#b9bdb6', gl=.4); S.tube([(x, 4.2, z), (x, 7.4, z)], .027, 10, c='#b9bdb6', gl=.4); S.lathe_at(x, 7.4, z, [(0, 0), (.04, .01), (.055, .05), (.04, .09), (0, .1)], '#b99a4a', 10); S.solids.append([x - .55, x + .55, -1, 3, z - .55, z + .55])
    S.tube([(x + .045, 7.3, z), (x + .09, 4.0, z), (x + .05, 1.1, z)], .005, 4, caps=False, c='#d8d2bf'); S.box(x + .045, 1.1, z, .03, .14, .02, .004, c='#777')
    for s in (-1, 1): S.tube([(s * NET[0], -DROP, NET[1]), (s * NET[0], 2.42, NET[1])], .038, 10, c='#b5472e', gl=.25); S.tube([(s * NET[0], .3, NET[1]), (s * NET[0], .32, NET[1])], .046, 10, c='#7b3022'); S.lathe_at(s * NET[0], -DROP, NET[1], [(.16, 0), (.16, .04), (.05, .06)], '#8f8874', 12, gl=0); S.solids.append([s * NET[0] - .06, s * NET[0] + .06, -1, 3, NET[1] - .06, NET[1] + .06])
    x, z = HOOP; S.tube([(x, -DROP, z), (x, 2.7, z), (x - .9, 3.35, z)], .055, 10, bend=.5, c='#6f8a80', gl=.2); S.tube([(x, 2.0, z), (x - .9, 2.95, z)], .025, 8, c='#6f8a80'); S.box(x - .94, 3.25, z, .04, 1.05, 1.8, .006, c='#e2ddcd'); [S.quad((x - .962, a, z + b), (0, 0, c), (0, d, 0), 4, res=.3, c='#a8392c') for a, b, c, d in ((3.02, -.3, .6, .04), (3.42, -.3, .6, .04), (3.02, -.3, .04, .44), (3.02, .26, .04, .44))]
    with S.push(x - 1.2, 2.92, z): S.lathe([(.225, -.009), (.234, 0), (.225, .009), (.216, 0), (.225, -.009)], 22, c='#b5472e'); [S.tube([(math.cos(a) * .22, 0, math.sin(a) * .22), (math.cos(a + .3) * .14, -.34, math.sin(a + .3) * .14)], .004, 3, caps=False, c='#cfc8b4') for a in [i * .628 for i in range(3, 9)]]
    S.solids.append([x - .08, x + .08, -1, 4, z - .08, z + .08])
    # حوض الحنفيات عند السياج البعيد، والحمامات
    box(-6, .22, FAR + .42, 6, .1, .6, .02, c='#b9ae95'); box(-6, .02, FAR + .42, 5.8, .34, .45, .02, c='#a89d84'); box(-6, .32, FAR + .70, 6, .12, .06, .01, c='#b9ae95'); S.tube([(-8.9, .95, FAR + .08), (-3.1, .95, FAR + .08)], .022, 8, c='#8b8f86', gl=.3); S.solids.append([-9, -3, -1, 1, FAR, FAR + .75])
    for i in range(7): x = -8.6 + i * .87; S.tube([(x, .95, FAR + .08), (x, .95, FAR + .20), (x, .87, FAR + .20)], .013, 7, bend=.03, c='#b59a55', gl=.5); S.box(x, .985, FAR + .15, .05, .012, .014, .003, c='#b59a55')
    x0, x1, z0, z1 = 15, 23, FAR + .0, FAR + 3.2; wall(S, x0, z1, 1, 0, SIDE - x0, -DROP, 2.9, (), ((1.1, GREEN, .1), (9, CREAM, 0)), 22); wall(S, x0, z0, 0, 1, 3.2, -DROP, 2.9, (), ((1.1, GREEN, .1), (9, CREAM, 0)), 18); box((x0 + SIDE) / 2, 2.95, (z0 + z1) / 2, SIDE - x0 + .3, .14, 3.5, .02, c='#b5a98c'); S.solids.append([x0, SIDE, -1, 9, z0, z1])
    for i in range(3):
        with S.push(x0 + 1.2 + i * 2.4, -DROP, z1 + .02): S.box(.45, 1.0, 0, .9, 2.0, .04, .006, c='#4f7067', gl=.2); S.box(.45, 2.35, 0, .6, .3, .03, .005, c='#20282a'); S.box(.8, 1.0, .03, .1, .03, .03, .004, c='#a39c88')
    # حانوت مسدود بطرف الطرمة، ومصطبتين
    for x, z, r in ((-10.8, -.32, 0), (11, -.32, 0)): box(x, .43, z, 2.2, .05, .34, .008, c='#8a6238', gl=.3); [box(x + t, .2, z, .05, .4, .3, .004, c='#5d4228') for t in (-.9, .9)]; S.solids.append([x - 1.1, x + 1.1, 0, .5, z - .2, 0])
    for x, z in ((-WING + .4, -1.2), (YARD + .5, -20.8)): S.lathe_at(x, 0, z, [(0, .02), (.20, .02), (.235, .62), (.245, .64), (.225, .64), (.19, .05), (0, .05)], '#4f7067', 18, gl=.25); S.solids.append([x - .24, x + .24, 0, .6, z - .24, z + .24])
    for i in range(10): z = -5 - i * 3.55; [tubelight(S, s * 13.5, z, math.pi / 2) for s in (-1, 1) if i % 3 == 0]
    S.tube([(-WING + .02, 2.95, -.1), (-WING + .02, 2.95, END + .5)], .012, 5, c='#cfc6ad'); S.tube([(WING - .02, 2.95, -.1), (WING - .02, 2.95, END + .5)], .012, 5, c='#cfc6ad')
    for _ in range(26):                          # ورق وگشور على الأرض
        x, z = rnd.uniform(-11, 11), rnd.uniform(-37, -4)
        with S.push(x, .006 - DROP, z, rnd.uniform(0, 6)): q((-.05, 0, .035), (.1, 0, 0), (0, .004, -.07), 4, c=rnd.choice(['#e6dcc0', '#c9b48f', '#8f9d84']))
    town(S, rnd); return S
def ajar(S, x, z0, s, r):                       # باب مفتوح على حائط الصف من جوّه
    z = -z0
    S.box(x + s * .1, DH + .031, z - DW / 2, .14, .07, DW + .13, .006, c='#4d5a58', gl=.2); [S.box(x + s * .1, DH / 2, z + t, .14, DH, .07, .006, c='#4d5a58', gl=.2) for t in (.03, -DW - .03)]
    with S.push(x - s * .012, DH + .26, z - DW / 2, -s * math.pi / 2): S.box(0, 0, 0, .60 if r == 'sports' else .36, .2, .018, .003, c='#2b2b28', faces=dict(F=r))
    with S.push(x + s * T, 0, z - DW, 0 if s > 0 else math.pi):     # الدفة على المفصل البعيد، راجعة ويا الحائط
        with S.push(0, 0, 0, 1.45 if s > 0 else -1.45):
            w = DW; S.box(w / 2, DH / 2 + .01, 0, w - .02, DH - .03, .04, .005, c=METAL, gl=.3)
            for g in (-1, 1):
                for y0, y1 in ((.14, .72), (.80, 1.30), (1.38, 1.96)): S.box(w / 2, (y0 + y1) / 2, g * .022, w - .24, y1 - y0, .012, .008, c=METAL, gl=.3)
                S.tube([(w - .09, 1.04, g * .02), (w - .09, 1.04, g * .075), (w - .20, 1.04, g * .075)], .011, 7, bend=.02, c='#b9b4a4', gl=.6)
def town(S, rnd):                               # بيوت ونخل من ورا السياج: خيال بس، والغبرة تاكل تفاصيله
    for x, z, w, d, h in ((-19, -58, 11, 8, 6.4), (-6, -60, 9, 8, 5.2), (5, -57, 10, 8, 6.8), (17, -59, 12, 8, 5.4), (30, -55, 9, 9, 6.2), (-34, -52, 9, 10, 5.4), (36, -36, 9, 12, 6.0), (37, -18, 9, 13, 5.0), (36, 0, 9, 12, 6.6), (-36, -34, 9, 13, 6.5), (-37, -16, 9, 12, 5.2), (-36, 2, 9, 12, 5.8), (-12, 24, 11, 8, 6), (2, 25, 11, 8, 5.2), (15, 24, 10, 8, 6.6)):
        c = rnd.choice(['#cdbb93', '#d8cbab', '#bda67c', '#c8bca4']); S.box(x, h / 2, z, w, h, d, .03, 1, c=c); S.box(x, h + .25, z, w + .3, .12, d + .3, .02, c=c)
        for s in (-1, 1):
            for lv in (h * .32, h * .78): S.box(x + s * w * .25, lv, z + (d / 2 if z < 0 else -d / 2), 1.6, 1.1, .06, .01, c='#3b4448')
        tx = x + rnd.uniform(-w / 3, w / 3); S.tube([(tx - .7, h + 1.25, z), (tx + .7, h + 1.25, z)], .55, 10, c='#b9bab2'); [S.box(tx + s * .5, h + .6, z, .06, .9, .8, .01, c='#77756c') for s in (-1, 1)]
        if rnd.random() < .7: ax = x - rnd.uniform(-2, 2); S.tube([(ax, h, z), (ax, h + 3, z)], .025, 4, c='#6d6d68'); [S.box(ax, h + 2.4 + i * .22, z, 1.0 - i * .2, .025, .025, .004, c='#6d6d68') for i in range(3)]
    for x, z, h in ((-27.5, -50, 9.5), (-29, -40, 8), (11, -50.5, 10.5), (13.4, -51.5, 8.2), (28.5, -46, 9), (29, -26, 8.4), (-28.5, -8, 9.2), (-2, -52, 7.6)):   # نخل
        S.tube([(x, -DROP, z), (x + .15, h * .5, z), (x + .1, h, z)], .2, 8, c='#6b5a42', caps=False)
        for i in range(26):
            a = i * 2.4; el = .95 - (i / 26) * 1.6; L = 2.9; prev = None; d = V(math.cos(a), 0, math.sin(a)); w = V(-d[2], 0, d[0])
            for k in range(6): t = k / 5; p = V(x + .1, h, z) + d * (L * t * math.cos(el * (1 - t * .5))) + V(0, L * (math.sin(el) * t - .55 * t * t), 0); g = .30 * math.sin(math.pi * min(1, .12 + t * .9)) + .015; cur = (p - w * g + V(0, -.12, 0) * (g > .1), p, p + w * g + V(0, -.12, 0) * (g > .1)); prev is not None and frond(S, prev, cur); prev = cur
def frond(S, a, b):
    import numpy as np
    for i in (0, 1):
        P = [a[i], a[i + 1], b[i + 1], b[i]]; n = np.cross(P[1] - P[0], P[3] - P[0]); n = n / (np.linalg.norm(n) or 1); n = n if n[1] > 0 else -n
        for s in (1, -1): S.add(P, [n * s] * 4, S.white(4), [(0, 1, 2), (0, 2, 3)], 4, c='#5f6b3c' if s > 0 else '#48522e')
def net(S):                                    # للظل بس. الشكل نفسه ينرسم حي داخل school.js لأنه يتحرك
    x, z = NET; S.box(0, 2.27, z, 2 * x, .07, .012, .002, c='#eee'); S.box(0, 1.30, z, 2 * x, .03, .012, .002, c='#eee')
    for i in range(int(2 * x / .12)): S.box(-x + i * .12, 1.78, z, .010, .96, .004, .001, c='#222')
    for i in range(8): S.box(0, 1.36 + i * .12, z, 2 * x, .010, .004, .001, c='#222')
LINES, GAP = 9, 1.2
def bags(S):                                   # تسع صفوف على الصبة، وجه الكل للسارية
    rnd = random.Random(7); cols = ('#2d3f5e', '#6b2f2a', '#3b4a35', '#7a6a48', '#272a30', '#5d3a5a', '#8b5a30', '#3f6b7e', '#a08a5c', '#7e2f3f', '#46505c')
    for i in range(LINES):
        for j in range(8):
            if (i, j) == (6, 4): continue        # فراغ واحد بالصف، بگد جنطة
            x, z = (i - LINES // 2) * GAP + rnd.uniform(-.04, .04), -15.8 + j * .98 + rnd.uniform(-.05, .05); c = rnd.choice(cols); kind = rnd.choice('bbbbssk')
            with S.push(x, -DROP, z, rnd.uniform(-.16, .16)):
                if kind == 'b':                  # جنطة ظهر
                    h = rnd.uniform(.38, .45); lean = rnd.uniform(-.10, .02)
                    with S.push(0, 0, 0, 0, lean): S.box(0, h / 2, 0, .30, h, .15, .05, c=c); S.box(0, h * .34, .092, .23, h * .5, .06, .025, c=c); S.box(0, h * .63, .078, .27, .012, .012, .003, c='#b9b2a0'); S.tube([(-.04, h - .01, -.03), (-.04, h + .045, -.03), (.04, h + .045, -.03), (.04, h - .01, -.03)], .008, 5, bend=.02, c='#1f1f1f'); [S.tube([(s * .08, h - .03, -.08), (s * .10, h * .55, -.16), (s * .11, .05, -.08)], .014, 5, bend=.12, c=c) for s in (-1, 1)]
                elif kind == 's':                # جنطة كتف قماش بغطاء
                    S.box(0, .15, 0, .36, .30, .10, .03, c=c); S.box(0, .22, .055, .35, .17, .02, .008, c=c); [S.box(s * .10, .17, .068, .025, .15, .008, .002, c='#8a6a3f') for s in (-1, 1)]; S.tube([(-.17, .28, 0), (-.22, .12, .10), (-.05, .012, .20), (.12, .012, .19), (.22, .14, .08), (.17, .28, 0)], .011, 5, bend=.12, c='#8a6a3f')
                else:                            # جنطة جلد بيد
                    S.box(0, .15, 0, .38, .28, .11, .016, c='#5a3a22', gl=.3); S.box(0, .20, .058, .37, .16, .012, .004, c='#66442a', gl=.3); S.tube([(-.07, .285, 0), (-.06, .335, 0), (.06, .335, 0), (.07, .285, 0)], .010, 6, bend=.03, c='#33210f'); [S.box(s * .11, .14, .066, .03, .045, .008, .002, c='#b59a55', gl=.6) for s in (-1, 1)]
def court(S, dens):                             # الساحة نفسها: مستطيل واحد وصورة ضوء لوحدها، تتبدل ويا الشبكة والجنط
    S.quad((-YARD, -DROP, -3), (2 * YARD, 0, 0), (0, 0, END - .8 + 3), 2, dens=dens)
