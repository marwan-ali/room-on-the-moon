"""المحطة: رصيف جانبي على طراز مترو نيويورك الأول، وصالة تذاكر، ودرج لباب الشارع.
المحاور: x=0 حافة الرصيف (السكة بالسالب)، z=0 باب القطار، y=0 أرض الرصيف. متر بشري."""
import math, random
from shapes import Shape, V
CAR = -1.36; PITCH = 1.524; END = 36; WALL = 5.0; TOP = 3.4
ALC = (-5.5, 5.5); BACK = 12.0; STAIR = (8.7, 11.1); LANE = 6.4
RISE, RUN, N = .175, .29, 14; Z1 = 5.8; Z2 = Z1 + RUN * N; Z3 = Z2 + 1.5; Z4 = Z3 + RUN * N; Z5 = Z4 + 2.0; H1 = RISE * N; H2 = 2 * H1
STEEL, GREEN, DARK, CHROME = '#c4c6c8', '#33483f', '#2b3236', '#d8dadb'
def zones(f):                                  # النص بدقة عالية، والأطراف المظلمة بدقة قليلة
    for a, b, k in ((-END, -18, .3), (-18, -6, 1), (-6, 6, 1), (6, 18, 1), (18, END, .3)): f(a, b, k)

def build(rects):
    S = Shape(rects); q, box, solid = S.quad, S.box, S.solid; rnd = random.Random(12)
    # ================= الهيكل =================
    def shell(a, b, k):
        L = b - a; q((.62, 0, b), (WALL - .62, 0, 0), (0, 0, -L), 2, dens=46 * k, gl=.3)
        q((-12.4, 0, b), (12.4 - 6.42, 0, 0), (0, 0, -L), 2, dens=14 * k, gl=.12)
        q((-12.4, TOP, a), (12.4 + WALL, 0, 0), (0, 0, L), 3, dens=18 * k, c='#e9e4d8')
        q((-6.6, -1.34, b), (6.6, 0, 0), (0, 0, -L), 3, dens=26 * k, c='#6e685e')
        q((-.12, -1.34, a), (0, 0, L), (0, 1.24, 0), 3, dens=20 * k, c='#9a948a')                         # وجه الرصيف، للسكة
        q((-6.3, -1.34, b), (0, 0, -L), (0, 1.24, 0), 3, dens=14 * k, c='#9a948a')
        q((-12.4, 0, b), (0, 0, -L), (0, TOP, 0), 1, dens=14 * k, gl=.3)
    zones(shell)
    # حائط الرصيف: كاشي، وفوگه إفريز أطوار القمر. فتحة الصالة بالنص
    for a, b, k in ((-END, -18, .3), (-18, ALC[0], 1), (ALC[1], 18, 1), (18, END, .3)):
        L = b - a; q((WALL, .16, a), (0, 0, L), (0, 2.14, 0), 1, dens=46 * k, gl=.42); q((WALL, 2.7, a), (0, 0, L), (0, TOP - 2.7, 0), 3, dens=24 * k, c='#cfcabd')
        n = max(1, round(L / 3.2)); [q((WALL - .012, 2.3, a + L * i / n), (0, 0, L / n), (0, .4, 0), 0, 'frieze', dens=24 * k, gl=.36) for i in range(n)]
        S.long(WALL - .025, .08, (a + b) / 2, .05, .16, L, .012, c='#6b6a66', gl=.3); S.long(WALL - .02, 2.3, (a + b) / 2, .04, .03, L, .008, c='#b98a3a', gl=.4)
    for z in (-7.95, 12.55): box(WALL - .015, 1.92, z, .05, .52, 2.42, .01, c='#1d3350'); q((WALL - .046, 1.67, z - 1.17), (0, 0, 2.34), (0, .5, 0), 0, 'tablet', dens=60, gl=.4)
    for z in (-7.5, 7.5): q((-12.39, 1.5, z + 1.4), (0, 0, -2.8), (0, .6, 0), 0, 'tablet', dens=22, gl=.35)
    # حافة الرصيف: خشبة، وبلاط أصفر بنتوءات
    for i in range(int(2 * END / .61)):
        z = -END + i * .61; q((.03, .004, z + .61), (.6, 0, 0), (0, 0, -.61), 0, 'domes', gl=.12, res=.61)
    S.long(-.045, -.09, 0, .15, .18, 2 * END, .012, c='#5a4632'); S.long(-6.37, -.09, 0, .15, .18, 2 * END, .012, c='#5a4632')
    q((-6.98, .004, END), (.6, 0, 0), (0, 0, -2 * END), 4, res=3, c='#b08a1c')
    # عوارض السقف: حديد I كل خمس أقدام، مثل ما بنوها ١٩٠٤
    for i in range(-23, 24):
        z = i * PITCH; far = abs(z) > 18
        S.box(-3.7, 3.115, z, 17.4, .03, .16, .004, c=DARK); q((-12.4, 3.13, z + .012), (17.4, 0, 0), (0, .27, 0), 4, res=1.4, c=DARK); q((WALL, 3.13, z - .012), (-17.4, 0, 0), (0, .27, 0), 4, res=1.4, c=DARK)
        with S.push(-3.2, 0, z): hcol(S, -1.34, 3.1, DARK, res=3 if far else 1)
        if i % 3 == 0:
            with S.push(-7.4, 0, z): hcol(S, 0, 3.1, GREEN, res=2)
    for i in range(-7, 8):                      # أعمدة الرصيف، وبعضها عليها اسم المحطة
        z = (i + .5) * 4.572
        if abs(z) > END: continue
        with S.push(1.55, 0, z): hcol(S, 0, 3.1, GREEN, .26, .24, gl=.3); box(0, .03, 0, .34, .06, .32, .01, c=GREEN); box(0, 2.98, 0, .4, .05, .36, .008, c=GREEN); S.solid(-.14, .14, 0, 3.1, -.13, .13)
        if i % 2: box(1.55, 1.95, z + .135, .5, .11, .012, .003, c='#17171a', faces=dict(F='plate')); box(1.55, 1.95, z - .135, .5, .11, .012, .003, c='#17171a', faces=dict(K='plate'))
    # ================= السكة =================
    for cx in (CAR, -5.02):
        for r in (-.7175, .7175):
            S.extrude([(cx + r + x, -1.29 + y) for x, y in ((-.07, 0), (.07, 0), (.07, .012), (.012, .03), (.012, .12), (.036, .135), (.036, .175), (-.036, .175), (-.036, .135), (-.012, .12), (-.012, .03), (-.07, .012))], -END, END, c='#6d5a48', caps=False, soft=.95, step=2)
            q((cx + r - .03, -1.114, END), (.06, 0, 0), (0, 0, -2 * END), 4, res=2, c='#d6d8da', gl=.86)
        for i in range(int(2 * END / .62)): box(cx, -1.33, -END + .3 + i * .62, 2.35, .09, .22, .006, 3, c='#6b5a48')
        q((cx - .26, -1.318, END), (.52, 0, 0), (0, 0, -2 * END), 3, dens=14, c='#28251f', gl=.55)                     # ماي واقف بنص السكة
        t = cx - 1.12 if cx == CAR else cx + 1.12; S.long(t, -1.16, 0, .07, .12, 2 * END, .01, c='#5a5048'); S.long(t, -1.0, 0, .24, .035, 2 * END, .01, c='#8f7a55')
    for _ in range(70):                         # زبالة السكة: ورق وعلب
        z = rnd.uniform(-15, 15); x = CAR + rnd.uniform(-1, 1)
        with S.push(x, -1.27, z, rnd.uniform(0, 6), rnd.uniform(-.3, .3)):
            if rnd.random() < .6: q((-.08, 0, .06), (.16, 0, 0), (0, 0, -.12), 0, rnd.choice(['paper', 'candy', 'white']), c=rnd.choice(['#b8b0a0', '#8f8778']))
            else: S.push(0, .02, 0, 0, 0, 1.57); S.lathe([(0, 0), (.032, 0), (.032, .12), (0, .12)], 9, c=rnd.choice(['#a33', '#aaa', '#357']), gl=.6); S.M = S.stack.pop()
    # ================= الضوء =================
    for i in range(-12, 13):                    # فلورسنت فوگ الرصيف، وبعضها محروق
        z = i * 3.048; dead = i in (-3, 4) or abs(z) > 15.5 and i not in (-9, 10); fixture(S, 2.75, 3.02, z, dead, 0 if dead else (5 if abs(z) > 15.5 else 23))
    for z, w in ((6.1, 7), (-9.1, 3)): fixture(S, -8.6, 3.02, z, False, w)
    # أنابيب وكيبلات
    for x, r, c in ((4.5, .055, '#6f6a60'), (4.32, .03, '#8a8578'), (4.22, .03, '#5b564c'), (.55, .045, '#5d5a52')):
        S.tube([(x, 3.05 - r, z) for z in range(-END, END + 1, 2)], r, 8, c=c, gl=.25)
    for z in (-13.95, 15.4): S.tube([(4.5, 2.97, z), (4.86, 2.97, z), (4.86, .2, z)], .055, 10, bend=.18, c='#6f6a60', gl=.25); [S.lathe_ring(4.86, y, z, .075) for y in (.5, 1.6, 2.6)]
    # ================= الصالة =================
    a0, a1 = ALC; q((WALL, .0, a1), (BACK - WALL, 0, 0), (0, 0, a0 - a1), 2, dens=46, gl=.3); q((WALL, 2.95, a0), (BACK - WALL, 0, 0), (0, 0, a1 - a0), 3, dens=24, c='#fbf6ea')
    q((BACK, 0, a0), (0, 0, a1 - a0), (0, 2.95, 0), 1, dens=46, gl=.42); q((WALL, 0, a0), (BACK - WALL, 0, 0), (0, 2.95, 0), 1, dens=46, gl=.42)
    for x0, x1 in ((WALL, STAIR[0]), (STAIR[1], BACK)): q((x1, 0, a1), (x0 - x1, 0, 0), (0, 2.95, 0), 1, dens=46, gl=.42)
    q((WALL, 2.7, a0), (0, 0, a1 - a0), (0, TOP - 2.7, 0), 3, dens=24, c='#cfcabd'); q((WALL + .005, 2.7, a1), (0, 0, a0 - a1), (0, .25, 0), 3, dens=20, c='#cfcabd'); S.long(WALL + .1, 2.78, 0, .24, .2, 11, .01, c=GREEN, gl=.25)
    for z in (a0 + .1, -1.95, 1.95, a1 - .1):
        with S.push(WALL + .1, 0, z): hcol(S, 0, 2.7, GREEN, .24, .22, gl=.3); box(0, .03, 0, .32, .06, .3, .01, c=GREEN); S.solid(-.13, .13, 0, 2.7, -.12, .12)
    for x0, x1, z in ((WALL, BACK, a0 + .025), (WALL, STAIR[0], a1 - .025), (STAIR[1], BACK, a1 - .025)): box((x0 + x1) / 2, .08, z, x1 - x0, .16, .05, .012, c='#6b6a66', gl=.3)
    S.long(BACK - .025, .08, 0, .05, .16, 11, .012, c='#6b6a66', gl=.3)
    for x, z in ((7.6, -3.6), (7.6, 0), (7.6, 3.6), (10.2, -.9), (10.2, 2.9)): fixture(S, x, 2.86, z, False, 20, across=x < 8)
    solid(BACK, BACK + 1, 0, 9, a0 - 1, a1 + 1); solid(WALL, BACK + 1, 0, 9, a0 - 1, a0); solid(WALL, STAIR[0], 0, 9, a1, a1 + 1); solid(STAIR[1], BACK + 1, 0, 9, a1, a1 + 1)
    solid(WALL, WALL + 1, 0, 9, -END, a0); solid(WALL, WALL + 1, 0, 9, a1, END)
    turnstiles(S); booth(S); machines(S); stairs(S); kiosk(S); platform(S, rnd); gates(S)
    return S

def hcol(S, y0, y1, c, w=.2, d=.2, t=.016, res=.8, **k):  # عمود حديد H ببرشامه
    for x in (-w / 2, w / 2): S.box(x, (y0 + y1) / 2, 0, t, y1 - y0, d, .003, c=c, **k)
    for s in (1, -1): S.quad((-w / 2 * s, y0, s * t / 2), (w * s, 0, 0), (0, y1 - y0, 0), 4, res=res, c=c, **k)
def fixture(S, x, y, z, dead, power, across=False):
    with S.push(x, y, z, math.pi / 2 if across else 0):
        S.box(0, .045, 0, .19, .06, 1.3, .012, c='#c9c7bd', gl=.2); S.box(0, .012, .64, .11, .05, .02, .004, c='#8d8b83'); S.box(0, .012, -.64, .11, .05, .02, .004, c='#8d8b83')
        for s in (-.045, .045): S.tube([(s, -.012, -.62), (s, -.012, .62)], .019, 8, c='#59564d' if dead else '#f3fbf0', e=0 if dead else 1.9)
        if power: S.light(V(0, -.05, 0), V(.16, 0, 0), V(0, 0, 1.2), power, (1, .985, .90)); S.light(V(0, .085, 0), V(0, 0, 1.2), V(.24, 0, 0), power * .16, (1, .985, .90))   # والسقف فوگها يلگط شوية
def turnstiles(S):
    x = LANE; zs = [-3.05 + i * .9 for i in range(5)]
    for i, z in enumerate(zs):                  # خزانة ستيل، عمود مايل، وقوس أنبوب فوگها: من صورة محطة ٨٦
        with S.push(x, 0, z):
            S.extrude([(-.5, 0), (.5, 0), (.5, .84), (.42, .92), (-.3, .92), (-.5, .74)], -.13, .13, c=STEEL, gl=.8, soft=.99); S.box(0, .03, 0, 1.03, .06, .29, .006, c='#3a3a3a')
            S.extrude([(.02, .92), (.30, .92), (.30, 1.30), (.24, 1.34), (.10, 1.34)], -.075, .075, c=STEEL, gl=.8)
            for k, c in enumerate(('#39d24a', '#2a2d2f', '#2a2d2f')): S.quad((.018 + k * .025 - .004, 1.0 + k * .1, -.03), (0, 0, .06), (.018, .07, 0), 4, res=.2, c=c, e=1.6 if k == 0 and 0 < i else 0)
            S.box(-.30, .955, .02, .34, .05, .05, .01, c='#1b1c1f', gl=.4); S.quad((-.501, .16, -.10), (0, 0, .20), (0, .46, 0), 0, 'ad_' + ('wings', 'dracula', 'metropolis', 'phantom', 'mummy')[i], res=.3)
            S.tube([(.38, .9, 0), (.38, 1.72, 0), (.38, 1.72, -.9), (.38, .9, -.9)] if i else [(.38, .9, 0), (.38, 1.0, 0)], .021, 10, bend=.16, c=CHROME, gl=.85)
            S.solid(-.5, .5, 0, 1.0, -.13, .13)
    S.arms = [[x + .02, .86, z + .13] for z in zs[:-1]]
    # سياج أسود على الجانبين، وباب الطوارئ
    def fence(z0, z1, h=1.25):
        n = max(2, round((z1 - z0) / .115))
        for y in (.12, h): S.box(x, y, (z0 + z1) / 2, .035, .04, z1 - z0, .004, c='#17191b', gl=.3)
        for i in range(n + 1): S.box(x, h / 2 + .06, z0 + (z1 - z0) * i / n, .018, h - .12, .018, .002, c='#17191b', gl=.3)
        S.solid(x - .05, x + .05, 0, 1.6, z0, z1)
    fence(ALC[0] + .02, zs[0] - .14); fence(1.72, ALC[1] - .02)
    for z in (.70, 1.70): S.box(x, 1.02, z, .06, 2.04, .06, .006, c='#17191b', gl=.3)
    S.box(x, 2.02, 1.2, .06, .05, 1.0, .006, c='#17191b'); fence(.74, 1.66, 1.95); S.box(x - .05, 1.02, 1.2, .05, .09, .84, .012, c='#b3201c', gl=.35)
    for z in (-1.25, 3.6):
        with S.push(5.55, 2.44, z): S.box(0, 0, 0, .05, .38, 2.3, .006, c='#17171a', faces=dict(L='exit', R='entry')); [S.tube([(0, .19, s), (0, .52, s)], .009, 6, c='#444') for s in (-.9, .9)]
def booth(S):                                  # غرفة الموظف: مضوية، وماكو أحد
    x0, x1, z0, z1 = 9.1, BACK, ALC[0], -2.9; c = '#7c2f22'
    for (ax, az, bx, bz) in ((x0, z0, x0, z1), (x0, z1, x1, z1)):
        L = math.hypot(bx - ax, bz - az); ry = 0 if az == bz else -math.pi / 2
        with S.push(ax, 0, az, ry):
            S.box(L / 2, .5, 0, L, 1.0, .09, .01, c=c, gl=.25); S.box(L / 2, 2.42, 0, L, .3, .09, .01, c=c, gl=.25); S.box(L / 2, 1.02, .04, L + .1, .045, .30, .008, c=STEEL, gl=.8)
            n = max(2, round(L / .95)); [S.box(L * i / n, 1.65, 0, .06, 1.3, .08, .006, c=STEEL, gl=.75) for i in range(n + 1)]
            if az == bz: S.box(L / 2, 2.42, .055, 1.7, .26, .02, .004, c='#17171a', faces=dict(F='booth')); S.quad((.3, 1.25, .012), (.42, 0, 0), (0, .28, 0), 0, 'closed', res=.3); [S.lathe_at(L * .5, 1.05, .12, [(0, 0), (.07, 0), (.07, .02), (.05, .03), (0, .03)], CHROME)]
            else: S.quad((.95, 1.22, .05), (.42, 0, 0), (0, .28, 0), 0, 'closed', res=.3)
    S.quad((x0, 2.57, z1), (x1 - x0, 0, 0), (0, 0, z0 - z1), 4, dens=20, c=c); S.quad((x0, 2.27, z0), (x1 - x0, 0, 0), (0, 0, z1 - z0), 4, dens=16, c='#d9d5c8'); S.light(V(10.5, 2.24, -4.2), V(.5, 0, 0), V(0, 0, 1.2), 16, (1, .86, .62)); S.quad((10.25, 2.262, -4.8), (.5, 0, 0), (0, 0, 1.2), 4, c='#ffe9bf', e=1.7)
    S.box(10.4, .95, z1 - .42, 2.3, .05, .6, .01, c='#8a7350'); S.box(11.5, 1.2, -4.6, .5, .9, .4, .01, c='#5d6a63'); S.box(9.9, 1.12, -3.35, .3, .28, .3, .02, c='#c9c4b4'); S.box(11.0, 1.06, -3.4, .34, .16, .26, .02, c='#3a3a3a')
    with S.push(10.4, 0, -4.1, .5): chair(S)
    with S.push(11.985, 1.25, -4.2, -math.pi / 2): S.quad((-.3, 0, 0), (.6, 0, 0), (0, .75, 0), 0, 'map', res=.3)
    S.solid(x0 - .05, x1, 0, 3, z0, z1 + .16)
def chair(S):
    S.box(0, .48, 0, .44, .07, .42, .03, c='#26282b'); S.box(0, .82, .2, .40, .42, .06, .028, c='#26282b'); S.tube([(0, .06, 0), (0, .46, 0)], .025, 8, c=CHROME, gl=.7)
    for i in range(5): a = i * 1.2566; S.tube([(0, .07, 0), (math.cos(a) * .27, .04, math.sin(a) * .27)], .018, 6, c='#222')
def machines(S):
    for z in (-1.75, -.65):                    # مكائن التذاكر
        with S.push(BACK - .36, 0, z, -math.pi / 2):
            S.box(0, .98, 0, .92, 1.92, .7, .02, c='#aeb2b8', gl=.72); S.quad((-.42, .24, .353), (.84, 0, 0), (0, 1.52, 0), 0, 'machine', res=.25, gl=.25); S.quad((-.34, 1.18, .3545), (.44, 0, 0), (0, .33, 0), 4, res=.3, c='#2c63d0', e=.55)
            S.quad((-.34, 1.18, .355), (.44, 0, 0), (0, .33, 0), 0, 'machine_screen', res=.3, e=1.25); S.box(0, .03, .01, .95, .06, .74, .008, c='#333'); S.box(0, 1.98, -.02, .92, .06, .62, .012, c='#1b3f86', gl=.3); S.box(0, .30, .40, .5, .02, .1, .006, c=STEEL, gl=.8); S.solid(-.47, .47, 0, 2, -.4, .4)
    with S.push(BACK - .02, 0, .75, -math.pi / 2): frame(S, 0, 1.55, .86, 1.08, 'map', glow=False)
    with S.push(BACK - .02, 0, 2.3, -math.pi / 2): frame(S, 0, 1.55, .84, 1.24, 'ad_metropolis')
    with S.push(BACK - .02, 0, 3.6, -math.pi / 2): frame(S, 0, 1.55, .84, 1.24, 'ad_wings')
    with S.push(7.0, 0, ALC[0] + .02): frame(S, 0, 1.55, .84, 1.24, 'ad_dracula')
    with S.push(6.95, 0, ALC[1] - .02, math.pi): frame(S, 0, 1.55, .84, 1.24, 'ad_phantom')
    with S.push(8.2, 0, 5.2): can(S)
def frame(S, x, y, w, h, r, glow=False):
    S.box(x, y, .015, w + .09, h + .09, .035, .008, c='#3b3f41', gl=.6); S.quad((x - w / 2, y - h / 2, .0345), (w, 0, 0), (0, h, 0), 0, r, res=.25, gl=.3)
def can(S):                                    # سلة شبك حديد
    for i in range(26): a = i * 2 * math.pi / 26; c, s = math.cos(a), math.sin(a); S.tube([(c * .20, .04, s * .20), (c * .245, .78, s * .245)], .006, 4, caps=False, c='#4d5752', gl=.35)
    for y, r in ((.05, .205), (.3, .218), (.55, .233), (.78, .249)): S.tube([(math.cos(i * .3307) * r, y, math.sin(i * .3307) * r) for i in range(20)], .009, 5, caps=False, c='#4d5752', gl=.35)
    S.lathe([(.0, .06), (.195, .06), (.23, .72), (.21, .74), (.12, .69), (0, .66)], 18, c='#16171a', gl=.45); S.solid(-.25, .25, 0, .9, -.25, .25)
    for i in range(5): S.lathe_at(math.cos(i * 1.4) * .1, .69, math.sin(i * 1.4) * .1, [(0, 0), (.032, 0), (.042, .11), (.04, .11), (0, .1)], ('#e4dfd2', '#a33327', '#d9d9d9', '#e4dfd2', '#45639a')[i])
def stairs(S):
    x0, x1 = STAIR; w = x1 - x0; q = S.quad
    for z0, y0 in ((Z1, 0), (Z3, H1)):
        for i in range(N):
            z, y = z0 + i * RUN, y0 + i * RISE; q((x1, y, z), (-w, 0, 0), (0, RISE, 0), 2, dens=40, c='#cfcac0'); q((x0, y + RISE, z + RUN), (w, 0, 0), (0, 0, -RUN), 2, dens=40, gl=.25); S.box((x0 + x1) / 2, y + RISE - .008, z + .022, w, .022, .05, .004, c='#8d8f90', gl=.7)
    for a, b, y in ((ALC[1], Z1, 0), (Z2, Z3, H1), (Z4, Z5, H2)): q((x0, y, b), (w, 0, 0), (0, 0, a - b), 2, dens=46, gl=.3)
    for a, b, y, t in ((ALC[1], Z2 + .6, 0, 5.05), (Z2 + .6, Z5, H1 - .3, H2 + 2.5)):
        q((x0, y, b), (0, 0, a - b), (0, t - y, 0), 1, dens=38, gl=.42); q((x1, y, a), (0, 0, b - a), (0, t - y, 0), 1, dens=38, gl=.42)
    for a, ya, b, yb in ((ALC[1], 2.95, Z1, 2.95), (Z1, 2.95, Z2, H1 + 2.55), (Z2, H1 + 2.55, Z3 - .3, H1 + 2.55), (Z3 - .3, H1 + 2.55, Z4, H2 + 2.45), (Z4, H2 + 2.45, Z5, H2 + 2.45)): q((x0, ya, a), (w, 0, 0), (0, yb - ya, b - a), 3, dens=26, c='#fbf6ea')
    for x in (x0 + .07, x1 - .07, (x0 + x1) / 2):   # درابزين
        mid = x == (x0 + x1) / 2; p = [(x, .9, Z1 - .25), (x, .9, Z1), (x, H1 + .9, Z2), (x, H1 + .9, Z3), (x, H2 + .9, Z4), (x, H2 + .9, Z4 + .3)]; S.tube(p, .022, 10, c=CHROME, gl=.84)
        for z, y in ((Z1, 0), ((Z1 + Z2) / 2, H1 / 2), (Z2, H1), (Z3, H1), ((Z3 + Z4) / 2, H1 * 1.5), (Z4, H2)): S.tube([(x, y + .9, z), (x, y if mid else y + .82, z)] if mid else [(x, y + .88, z), (x + (.07 if x > 10 else -.07), y + .84, z)], .016, 8, c=CHROME, gl=.8)
        if mid: S.solids.append([x - .03, x + .03, 0, 6, Z1 - .2, Z4 + .3])
    S.solids += [[x0 - 1, x0, 0, 9, ALC[1], Z5 + 1], [x1, x1 + 1, 0, 9, ALC[1], Z5 + 1], [x0, x1, 0, 9, Z5 - .06, Z5 + 1]]
    for z, y, p in ((Z2 + .55, H1 + 2.47, 17), (Z4 + .8, H2 + 2.37, 9)): fixture(S, (x0 + x1) / 2, y, z, False, p, across=True)
    with S.push((x0 + x1) / 2, 2.68, ALC[1] - .06, math.pi): S.box(0, 0, 0, 2.3, .38, .05, .006, c='#17171a', faces=dict(F='exit'))
    # باب الشارع: مسدود. ثلج الليلة يبين من زجاجه، وذايب شوية گدامه
    q((x1, H2, Z5), (-w, 0, 0), (0, 2.6, 0), 1, dens=46, gl=.42); cx = (x0 + x1) / 2
    with S.push(cx, H2, Z5 - .01, math.pi):
        for s in (-.99, .99): S.box(s, 1.06, .03, .1, 2.12, .1, .01, c=GREEN, gl=.3)
        S.box(0, 2.13, .03, 2.08, .1, .1, .01, c=GREEN, gl=.3)
        for s in (-1, 1):
            def P(u, v, s=s): return (s * .47 + u, v, .055)
            S.grid([-.455, .455], [.02, 2.07], [(-.28, .28, 1.15, 1.85)], P, res=.3, c='#3d5a4d', gl=.3); S.quad((s * .47 - .28, 1.15, .03), (.56, 0, 0), (0, .70, 0), 0, 'street_' + 'ab'[s > 0], res=.12, c='#c8d4f0', e=.95)
            for i in range(9): S.tube([(s * .47 - .28 + i * .07, 1.15, .034), (s * .47 - .28 + i * .07, 1.85, .034)], .0016, 4, caps=False, c='#222')
            for i in range(10): S.tube([(s * .47 - .28, 1.15 + i * .075, .034), (s * .47 + .28, 1.15 + i * .075, .034)], .0016, 4, caps=False, c='#222')
            for a, b in (((-.29, 1.14), (.29, 1.14)), ((-.29, 1.86), (.29, 1.86)), ((-.29, 1.14), (-.29, 1.86)), ((.29, 1.14), (.29, 1.86))): S.tube([(s * .47 + a[0], a[1], .056), (s * .47 + b[0], b[1], .056)], .012, 6, c='#2f473c', gl=.3)
            S.tube([(s * .47 - .36, 1.0, .06), (s * .47 - .36, 1.0, .14), (s * .47 + .36, 1.0, .14), (s * .47 + .36, 1.0, .06)], .018, 8, bend=.05, c=CHROME, gl=.85); S.box(s * .47, .17, .06, .84, .26, .006, .002, c=STEEL, gl=.75)
        S.light(V(0, 1.5, .1), V(1.5, 0, 0), V(0, .7, 0), 7, (.42, .60, 1)); S.box(0, 2.33, .05, .62, .24, .1, .01, c='#1b1b1b'); S.quad((-.28, 2.23, .102), (.56, 0, 0), (0, .2, 0), 0, 'exit_word', res=.2, e=1.9)
        r = random.Random(5)
        for i in range(34): a = r.uniform(-.95, .95); d = r.random() ** 2; S.lathe_at(a, 0, .10 + d * .5, [(R := r.uniform(.03, .11) * (1.2 - d), 0), (R * .75, R * .28), (R * .3, R * .42), (0, R * .45)], '#e8eef6', 9)
def kiosk(S):                                  # كشك جرايد بالحائط، ضواه بعده شاعل
    z0, z1 = 7.0, 10.0
    with S.push(WALL, 0, z0 + 1.5, -math.pi / 2):  # محاوره: x يمين، z لبرّه
        W, D = 2.9, 1.05; c = '#28483c'
        S.box(0, .5, D - .05, W, 1.0, .08, .012, c=c, gl=.3); S.box(0, 1.02, D - .22, W + .08, .05, .5, .01, c='#8a6a42', gl=.35); S.box(0, 2.42, D - .04, W, .34, .1, .012, c=c, gl=.3); S.quad((-1.3, 2.29, D + .012), (2.6, 0, 0), (0, .27, 0), 0, 'news', res=.3, gl=.2)
        for s in (-1, 1): S.box(s * W / 2, 1.3, D / 2, .08, 2.58, D, .012, c=c, gl=.3)
        S.box(0, 2.6, D / 2, W + .06, .05, D + .06, .01, c=c); S.quad((-W / 2, 0, .015), (W, 0, 0), (0, 2.58, 0), 4, res=.4, c='#7a6a50')
        for i in range(4): y = 1.12 + i * .28; S.box(0, y, .16, W - .1, .02, .28, .004, c='#8a6a42'); [S.quad((-W / 2 + .08 + k * .69, y + .012, .10 + i * .01), (.67, 0, 0), (0, .24, -.03), 0, 'candy', res=.25) for k in range(4)] if i < 2 else [S.quad((-W / 2 + .10 + k * .195, y + .012, .2), (.18, 0, 0), (0, .235, -.06), 0, ('paper', 'ad_sherlock', 'ad_metropolis', 'paper', 'ad_dracula', 'ad_mummy', 'ad_wings')[(k * 3 + i) % 7], res=.25) for k in range(14)]
        for k in range(5):                       # رزم جرايد على الكاونتر
            for j in range(3 + k % 3): S.box(-1.15 + k * .57, 1.055 + j * .017, D - .20, .30 + .01 * (j % 2), .016, .38, .003, c='#cfc8b4')
            j = 3 + k % 3; S.quad((-1.30 + k * .57, 1.049 + j * .017, D - .01), (.30, 0, 0), (0, 0, -.38), 0, 'paper', res=.2)
        S.light(V(0, 2.24, .55), V(1.2, 0, 0), V(0, 0, .16), 17, (1, .80, .50)); S.tube([(-.6, 2.23, .55), (.6, 2.23, .55)], .02, 8, c='#ffe2ae', e=1.9); S.box(0, 2.262, .55, 1.3, .03, .12, .006, c='#c9c4b4')
        S.box(-1.18, 1.17, .84, .22, .24, .2, .015, c='#3b3a37', gl=.35); S.quad((-1.27, 1.17, .942), (.18, 0, 0), (0, .08, 0), 4, res=.2, c='#1d3a22')
        S.lathe_at(1.2, 1.045, .85, [(0, 0), (.07, 0), (.075, .13), (.06, .15), (0, .15)], '#c8d2d0', 14); S.solid(-W / 2 - .04, W / 2 + .04, 0, 3, 0, D + .06)
def platform(S, rnd):
    def bench(z):
        with S.push(WALL - .36, 0, z, -math.pi / 2):  # مصطبة خشب بفواصل، مثل مصاطب المترو
            for i in range(4): S.box(0, .45, -.16 + i * .115, 2.3, .032, .10, .008, c='#a8743f', gl=.35)
            for i in range(3): S.box(0, .60 + i * .125, -.262 - i * .022, 2.3, .10, .03, .008, c='#a8743f', gl=.35)
            for i in range(5):
                x = -1.12 + i * .56; S.box(x, .22, 0, .05, .43, .40, .01, c='#6e4a26', gl=.3); S.box(x, .68, -.05, .045, .05, .42, .012, c='#7d5630', gl=.4); S.box(x, .57, .14, .045, .20, .045, .008, c='#7d5630', gl=.35); S.box(x, .68, -.29, .045, .5, .04, .008, c='#6e4a26', gl=.3)
            S.solid(-1.17, 1.17, 0, .95, -.34, .26)
    bench(-7.4); bench(-12.6); bench(12.8)
    for z, r in ((-6.05, 'ad_sherlock'), (-11.35, 'ad_mummy'), (-14.8, 'ad_phantom'), (6.25, 'ad_metropolis'), (14.5, 'ad_wings')):
        with S.push(WALL - .012, 0, z, -math.pi / 2): frame(S, 0, 1.42, .80, 1.20, r)
    for z in (-8.98,):        # تلفونات عمومية
        for k in (0, .74):
            with S.push(WALL - .16, 0, z + k - 1.3, -math.pi / 2):
                S.box(0, 1.38, 0, .54, .78, .30, .02, c='#9fa4a8', gl=.72); S.quad((-.12, 1.10, .153), (.24, 0, 0), (0, .5, 0), 0, 'phone', res=.2, gl=.3); [S.box(s * .285, 1.42, .08, .022, .95, .5, .006, c='#2d5ea8', gl=.35) for s in (-1, 1)]
                S.box(-.19, 1.37, .18, .055, .24, .035, .014, c='#111', gl=.4); S.lathe_at(-.19, 1.24, .185, [(0, -.03), (.034, -.03), (.034, .02), (0, .02)], '#111', 10); S.lathe_at(-.19, 1.48, .185, [(0, -.02), (.034, -.02), (.034, .03), (0, .03)], '#111', 10); S.tube([(-.19, 1.22, .19), (-.17, .98, .24), (-.05, .92, .22), (.02, 1.02, .16)], .009, 6, bend=.1, c='#a8abad', gl=.8)
    S.phones = [WALL - .16, 1.35, -10.28]
    with S.push(4.5, 0, -5.95): can(S)
    with S.push(4.55, 0, 15.6): can(S)
    # ساعة معلقة وجهين
    with S.push(2.75, 2.42, 4.55):
        S.lathe_side(.27, .16, '#22282a'); [S.push(0, 0, 0, a) and (S.disc(.245, .083, 'clock', e=.62), S.pop()) for a in (0, math.pi)]; S.tube([(0, .27, 0), (0, .62, 0)], .02, 8, c='#22282a')
    for z in (-5.2, 8.3, -13.0):                 # يافطات معلقة عرض الرصيف
        with S.push(2.75, 2.46, z): S.box(0, 0, 0, 2.3, .385, .05, .006, c='#17171a', faces=dict(F='hang', K='hang')); [S.tube([(s, .19, 0), (s, .66, 0)], .009, 6, c='#444') for s in (-.95, .95)]
    with S.push(2.75, 2.5, .9): S.box(0, 0, 0, 1.5, .34, .12, .012, c='#101112', gl=.3); [S.quad((-.7 * s, -.13, .0615 * s), (1.4 * s, 0, 0), (0, .26, 0), 0, 'leds', res=.4, e=1.5) for s in (1, -1)]; [S.tube([(s, .17, 0), (s, .62, 0)], .009, 6, c='#444') for s in (-.6, .6)]
    for z in (-4.2, 11.2):                       # كاميرا قبة
        with S.push(3.4, 3.1, z): S.lathe([(0, -.24), (.05, -.23), (.085, -.18), (.09, -.13)], 14, c='#0c0d0f', gl=.6); S.lathe([(.09, -.13), (.10, -.12), (.10, -.05), (.06, 0)], 14, c='#dcdcd8', gl=.3)
    for _ in range(26):                          # تذاكر وورق على الأرض
        x, z = (rnd.uniform(1, 4.6), rnd.uniform(-14, 14)) if rnd.random() < .5 else (rnd.uniform(6.9, 11), rnd.uniform(-2.4, 5))
        with S.push(x, .004, z, rnd.uniform(0, 6)): S.quad((-.043, 0, .027), (.086, 0, 0), (0, 0, -.054), 4, c=rnd.choice(['#d8a824', '#d8a824', '#d8cfb8', '#2f5fa8']), gl=.3)
    with S.push(4.05, .005, -7.9, .4): S.quad((-.15, 0, .19), (.30, 0, 0), (0, 0, -.38), 0, 'paper', res=.2)
def gates(S):                                  # بوابة شبك تسد باقي الرصيف بالليل، والظلام وراها
    for s in (-1, 1):
        z = s * 16.9; S.box(2.52, 3.0, z, 5.0, .1, .08, .01, c='#23282a'); S.box(2.52, .05, z, 5.0, .06, .06, .008, c='#23282a', gl=.3)
        for i in range(46): S.box(.08 + i * .1085, 1.5, z, .014, 2.95, .014, .002, c='#4a5156', gl=.5)
        for y in (.75, 1.5, 2.25): S.box(2.52, y, z, 5.0, .03, .022, .004, c='#4a5156', gl=.5)
        S.solid(-1, WALL + .1, 0, 4, z - .06, z + .06)

# ---- إضافات صغيرة على Shape ----
def lathe_at(self, x, y, z, prof, c='#fff', seg=12, **k):
    with self.push(x, y, z): self.lathe(prof, seg, c=c, **{'gl': .4, **k})
def lathe_ring(self, x, y, z, r):
    with self.push(x, y, z): self.lathe([(r * .7, -.03), (r, -.03), (r, .03), (r * .7, .03)], 10, c='#59554c', gl=.3)
def lathe_side(self, r, d, c):
    with self.push(0, 0, 0, 0, math.pi / 2): self.lathe([(r - .03, -d / 2), (r, -d / 2 + .012), (r, d / 2 - .012), (r - .03, d / 2)], 32, c=c, gl=.4)
def disc(self, r, z, rect, e=0, seg=36):
    x, y, w, h = self.rects[rect]; P = [(0, 0, z)] + [(math.cos(i * 2 * math.pi / seg) * r, math.sin(i * 2 * math.pi / seg) * r, z) for i in range(seg)]
    self.add(P, [(0, 0, 1)] * len(P), [(x + w * (.5 + p[0] / r * .49), y + h * (.5 - p[1] / r * .49)) for p in P], [(0, i + 1, (i + 1) % seg + 1) for i in range(seg)], 0, gl=.2, e=e)
def long(self, x, y, z, w, h, d, b=.006, *a, step=1.6, **k):
    n = max(1, round(d / step)); [self.box(x, y, z - d / 2 + d * (i + .5) / n, w, h, d / n, b, *a, **k) for i in range(n)]
def pop(self): self.M = self.stack.pop(); return True
for f in (lathe_at, lathe_ring, lathe_side, disc, pop, long): setattr(Shape, f.__name__, f)
