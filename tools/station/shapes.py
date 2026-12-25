"""أدوات بناء الأشكال: كل قطعة تنكتب بمحاور اللعبة (x يمين، y فوق، z للخلف، متر بشري) وتطلع مثلثات جاهزة للخبز."""
import math
import numpy as np
TILED = {1: 1.2192, 2: 2.4, 3: 2.4, 4: 1.0}   # الخامات: ٠ أطلس، ١ كاشي، ٢ أرضية، ٣ خشن، ٤ دهان. والرقم = متر لكل تكرار
MEAN = {0: (.45, .43, .38), 1: (.74, .72, .65), 2: (.42, .41, .39), 3: (.52, .50, .46), 4: (.74, .72, .70)}
V = lambda *a: np.array(a, 'f8')
unit = lambda a: a / (np.linalg.norm(a) or 1)
def srgb(c):
    if isinstance(c, str):
        if len(c) == 4: c = '#' + ''.join(k * 2 for k in c[1:])
        c = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = np.asarray(c, 'f8'); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
class Shape:
    lift = .003                                 # بعد الرسم عن وجه الصندوق: أكبر من دقة المواضع (١٫٢٥ ملم)
    """big: مستطيلات كبيرة ضوؤها بصورة. small: قطع ضوؤها باللون على الرؤوس."""
    def __init__(self, rects):
        self.rects, self.M, self.stack, self.solids, self.lights = rects, np.eye(4), [], [], []
        self.big, self.small, self.lm = ([], []), ([], []), []; self.count = [0, 0]
    # ---- المكان ----
    def push(self, x=0, y=0, z=0, ry=0, rx=0, rz=0):
        self.stack.append(self.M); c, s = math.cos, math.sin
        Ry = np.array([[c(ry), 0, s(ry)], [0, 1, 0], [-s(ry), 0, c(ry)]]); Rx = np.array([[1, 0, 0], [0, c(rx), -s(rx)], [0, s(rx), c(rx)]]); Rz = np.array([[c(rz), -s(rz), 0], [s(rz), c(rz), 0], [0, 0, 1]])
        T = np.eye(4); T[:3, :3] = Ry @ Rx @ Rz; T[:3, 3] = x, y, z; self.M = self.M @ T; return self
    def __enter__(self): return self
    def __exit__(self, *_): self.M = self.stack.pop()
    def solid(self, x0, x1, y0, y1, z0, z1):
        p = np.array([[x, y, z, 1] for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]) @ self.M.T; a, b = p[:, :3].min(0), p[:, :3].max(0); self.solids.append([round(float(v), 3) for v in (a[0], b[0], a[1], b[1], a[2], b[2])])
    def light(self, c, u, v, power, color=(1, .97, .9)):  # مستطيل يضوّي باتجاه u×v
        R = self.M[:3, :3]; self.lights.append((R @ c + self.M[:3, 3], R @ u, R @ v, power, color))
    # ---- الأساس ----
    def add(self, P, N, UV, T, mat=4, c='#ffffff', gl=0., e=0., lm=None, out=False):
        P, N, UV, T = np.asarray(P, 'f8'), np.asarray(N, 'f8'), np.asarray(UV, 'f8'), np.asarray(T, 'i4'); n = len(P); k = 0 if lm is not None else 1
        bucket = self.small if k else self.big; R = self.M[:3, :3]
        row = np.zeros((n, 16)); row[:, :3] = P @ R.T + self.M[:3, 3]; row[:, 3:6] = N @ R.T; row[:, 6:8] = UV; row[:, 8:11] = srgb(c); row[:, 11] = gl; row[:, 12] = -1 if out else e
        if lm is not None: row[:, 13:15] = lm
        w = np.einsum('ij,ij->i', np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), N[T].sum(1)) < 0; T = np.where(w[:, None], T[:, ::-1], T)   # الوجه دائماً لبرّه
        bucket[0].append(row); bucket[1].append(np.concatenate([T + self.count[k], np.full((len(T), 1), mat, 'i4')], 1)); self.count[k] += n
    def quad(self, o, u, v, mat=4, r=None, dens=None, res=None, fit=False, **k):
        """زاوية وضلعين. dens = بكسلات الضوء للمتر (سطح كبير)، وبلاها ينقسم مربعات بحجم res وضوؤه على الرؤوس."""
        o, u, v = V(*o), V(*u), V(*v); lu, lv = np.linalg.norm(u), np.linalg.norm(v); n = unit(np.cross(u, v)); R, t = self.M[:3, :3], self.M[:3, 3]
        nu, nv = (1, 1) if dens else (max(1, math.ceil(lu / (res or .6))), max(1, math.ceil(lv / (res or .6))))
        a, b = [g.ravel() for g in np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1))]; P = o + a[:, None] * u + b[:, None] * v
        if mat in TILED and not fit:
            W = P @ R.T + t; up = R @ unit(v); side = unit(R @ unit(u)); s = TILED[mat]; UV = np.stack([W @ side / s, -W @ up / s], 1); UV -= np.floor(UV.min(0))
        else: x, y, w, h = self.rects[r or 'white']; UV = np.stack([x + a * w, y + (1 - b) * h], 1)
        i = np.arange(nu * nv); q = i // nu * (nu + 1) + i % nu; T = np.concatenate([np.stack([q, q + 1, q + nu + 2], 1), np.stack([q, q + nu + 2, q + nu + 1], 1)]); lm = None
        if dens: lm = np.stack([np.full(4, len(self.lm)), np.arange(4)], 1); self.lm.append((lu * dens, lv * dens))
        self.add(P, np.tile(n, (len(P), 1)), UV, T, mat, lm=lm, **k)
    def box(self, x, y, z, w, h, d, b=.006, mat=4, faces=None, **k):
        """مركز وأبعاد، وحوافه مشطوفة بـb حتى تلقط الضوء مثل الحقيقي. faces: رسم من الأطلس لوجه (F K R L T)"""
        half = V(w, h, d) / 2; b = min(b, *(half * .8)); P, N, UV, at = [], [], [], {}; s = TILED.get(mat, 1)
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    for ax in range(3):
                        p = V(sx, sy, sz) * (half - b); p[ax] += (sx, sy, sz)[ax] * b; n = V(0, 0, 0); n[ax] = (sx, sy, sz)[ax]; at[sx, sy, sz, ax] = len(P); P.append(p); N.append(n)
                        q = p + V(x, y, z); UV.append([(q[2] if ax == 0 else q[0]) / s, -(q[2] if ax == 1 else q[1]) / s])
        F = []; S = (-1, 1)
        def face(*ids):
            m = V(*np.mean([P[i] for i in ids], 0)); n = np.cross(P[ids[1]] - P[ids[0]], P[ids[2]] - P[ids[0]]); ids = ids if n @ m > 0 else ids[::-1]; F.append(ids[:3]); len(ids) == 4 and F.append((ids[0], ids[2], ids[3]))
        for ax in range(3):
            o = [i for i in range(3) if i != ax]
            def I(s0, s1, s2, a, ax=ax, o=o): k3 = [0] * 3; k3[ax], k3[o[0]], k3[o[1]] = s0, s1, s2; return at[(*k3, a)]
            for s0 in S: face(I(s0, -1, -1, ax), I(s0, 1, -1, ax), I(s0, 1, 1, ax), I(s0, -1, 1, ax))
            for s1 in S:
                for s2 in S: face(I(-1, s1, s2, o[0]), I(1, s1, s2, o[0]), I(1, s1, s2, o[1]), I(-1, s1, s2, o[1]))
        for a in S:
            for c in S:
                for d2 in S: face(at[a, c, d2, 0], at[a, c, d2, 1], at[a, c, d2, 2])
        P = np.array(P) + V(x, y, z); self.add(P, N, UV if mat in TILED else self.white(len(P)), F, mat, **k); e = b + .0006
        for f, r in (faces or {}).items():
            o = dict(mat=0, r=r, gl=k.get('gl', 0)) if isinstance(r, str) else {'mat': 0, **r}; X, Y, Z = w / 2, h / 2, d / 2; t = self.lift
            q = dict(F=((-X + e, -Y + e, Z + t), (w - 2 * e, 0, 0), (0, h - 2 * e, 0)), K=((X - e, -Y + e, -Z - t), (-w + 2 * e, 0, 0), (0, h - 2 * e, 0)), R=((X + t, -Y + e, Z - e), (0, 0, -d + 2 * e), (0, h - 2 * e, 0)), L=((-X - t, -Y + e, -Z + e), (0, 0, d - 2 * e), (0, h - 2 * e, 0)), T=((-X + e, Y + t, Z - e), (w - 2 * e, 0, 0), (0, 0, -d + 2 * e)))[f]; self.quad(V(*q[0]) + V(x, y, z), q[1], q[2], res=.4, **o)
    def white(self, n): x, y, w, h = self.rects['white']; return np.tile([x + w / 2, y + h / 2], (n, 1))
    def lathe(self, prof, seg=16, mat=4, arc=(0, 2 * math.pi), **k):
        """مقطع (نصف قطر، ارتفاع) من تحت لفوگ يدور حول المحور العمودي"""
        rows = []
        for (r0, y0), (r1, y1) in zip(prof, prof[1:]): d = unit(V(r1 - r0, y1 - y0)); rows.append(((r0, y0), (r1, y1), V(d[1], -d[0])))
        P, N, UV, T = [], [], [], []; L = 0
        for i, (p, q, n) in enumerate(rows):
            a = rows[i - 1][2] if i and rows[i - 1][2] @ n > .8 else n; b = rows[i + 1][2] if i + 1 < len(rows) and rows[i + 1][2] @ n > .8 else n; s = len(P); l = math.dist(p, q)
            for (r, y), m, w in ((p, unit(n + a), L), (q, unit(n + b), L + l)):
                for j in range(seg + 1): t = arc[0] + (arc[1] - arc[0]) * j / seg; c, z = math.cos(t), -math.sin(t); P.append((r * c, y, r * z)); N.append((m[0] * c, m[1], m[0] * z)); UV.append((j / seg * max(1, round(6.3 * max(p[0], q[0]))), -w))
            for j in range(seg): a0, b0 = s + j, s + j + seg + 1; T += [(a0, a0 + 1, b0 + 1), (a0, b0 + 1, b0)]
            L += l
        self.add(P, N, UV if mat in TILED else self.white(len(P)), T, mat, **k)
    def tube(self, pts, r, seg=8, mat=4, bend=0, caps=True, **k):
        """أنبوب يمشي على نقاط، وbend نصف قطر الكوع"""
        pts = [V(*p) for p in pts]
        if bend:
            out = [pts[0]]
            for a, p, b in zip(pts, pts[1:], pts[2:]):
                u, v = unit(a - p), unit(b - p); d = min(bend, np.linalg.norm(a - p) / 2, np.linalg.norm(b - p) / 2)
                for i in range(6): t = i / 5; out.append((1 - t) ** 2 * (p + u * d) + 2 * t * (1 - t) * p + t * t * (p + v * d))
            pts = out + [pts[-1]]
        P, N, UV, T = [], [], [], []; d = unit(pts[1] - pts[0]); a = unit(np.cross(d, V(0, 1, 0) if abs(d[1]) < .9 else V(1, 0, 0))); L = 0
        for i, p in enumerate(pts):
            d = unit((pts[min(i + 1, len(pts) - 1)]) - pts[max(i - 1, 0)]); a = unit(a - d * (a @ d)); b = np.cross(d, a); L += np.linalg.norm(p - pts[i - 1]) if i else 0
            for j in range(seg + 1): t = 2 * math.pi * j / seg; n = a * math.cos(t) + b * math.sin(t); P.append(p + n * r); N.append(n); UV.append((j / seg * max(.15, 6.28 * r), L))
        w = seg + 1
        for i in range(len(pts) - 1):
            for j in range(seg): q = i * w + j; T += [(q, q + 1, q + w + 1), (q, q + w + 1, q + w)]
        for i, s in ((0, -1), (len(pts) - 1, 1)) if caps else ():
            m = len(P); d = unit(pts[i] - pts[i - 1] if i else pts[1] - pts[0]) * s
            for j in range(seg): P.append(P[i * w + j]); N.append(d); UV.append((0, 0))
            T += [(m, m + j, m + j + 1) if s > 0 else (m, m + j + 1, m + j) for j in range(1, seg - 1)]
        self.add(P, N, UV if mat in TILED else self.white(len(P)), T, mat, **k)
    def extrude(self, poly, z0, z1, mat=4, caps=True, soft=.8, step=99, **k):
        """مقطع مغلق (x, y) عكس الساعة يمتد على z"""
        poly = [V(*p) for p in poly]; n = len(poly); E = [unit(poly[(i + 1) % n] - poly[i]) for i in range(n)]; M = [V(e[1], -e[0]) for e in E]; s = TILED.get(mat, 1); P, N, UV, T = [], [], [], []; L = 0; cut = np.linspace(z0, z1, max(1, math.ceil((z1 - z0) / step)) + 1)
        for i in range(n):
            a, b, m = poly[i], poly[(i + 1) % n], M[i]; ma = unit(m + M[i - 1]) if m @ M[i - 1] > soft else m; mb = unit(m + M[(i + 1) % n]) if m @ M[(i + 1) % n] > soft else m; l = np.linalg.norm(b - a)
            for q, z in enumerate(cut):
                P += [(*a, z), (*b, z)]; N += [(*ma, 0), (*mb, 0)]; UV += [(z / s, L / s), (z / s, (L + l) / s)]
                if q: j = len(P) - 4; T += [(j + 1, j, j + 2), (j + 1, j + 2, j + 3)]
            L += l
        T = [t[::-1] for t in T]
        if caps:
            ids = list(range(n)); tri = []; cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            while len(ids) > 2:
                for i in range(len(ids)):
                    a, b, c = (poly[ids[(i + q) % len(ids)]] for q in (-1, 0, 1))
                    if cr(a, b, c) <= 1e-12 and len(ids) > 3: continue
                    if any(cr(a, b, poly[q]) > 0 and cr(b, c, poly[q]) > 0 and cr(c, a, poly[q]) > 0 for q in ids if q not in (ids[i - 1], ids[i], ids[(i + 1) % len(ids)])): continue
                    tri.append((ids[i - 1], ids[i], ids[(i + 1) % len(ids)])); ids.pop(i); break
                else: break
            for z, s2 in ((z1, 1), (z0, -1)): m = len(P); P += [(*p, z) for p in poly]; N += [(0, 0, s2)] * n; UV += [tuple(p / s) for p in poly]; T += [tuple(m + i for i in (t if s2 > 0 else t[::-1])) for t in tri]
        self.add(P, N, UV if mat in TILED else self.white(len(P)), T, mat, **k)
    def grid(self, us, vs, holes, place, **k):
        """لوح بفتحات: us وvs حدود، وholes مستطيلات (u0,u1,v0,v1) تنترك فارغة. place يحول (u,v) إلى نقطة"""
        us = sorted({*us, *(h[i] for h in holes for i in (0, 1))}); vs = sorted({*vs, *(h[i] for h in holes for i in (2, 3))})
        for a, b in zip(us, us[1:]):
            for c, d in zip(vs, vs[1:]):
                if any(h[0] <= (a + b) / 2 <= h[1] and h[2] <= (c + d) / 2 <= h[3] for h in holes): continue
                o = V(*place(a, c)); self.quad(o, V(*place(b, c)) - o, V(*place(a, d)) - o, **k)
    # ---- الخلاصة ----
    def pack(self, size, pad=2):                # يرص مستطيلات الضوء بصورة وحدة
        order = sorted(range(len(self.lm)), key=lambda i: -self.lm[i][1]); at = {}; x = y = tall = 0; full = 0
        for i in order:
            w, h = (max(4, math.ceil(v)) + 2 * pad for v in self.lm[i]); w = min(w, size)
            if x + w > size: x, y, tall = 0, y + tall, 0
            at[i] = (x + pad, y + pad, w - 2 * pad, h - 2 * pad); x += w; tall = max(tall, h)
        assert y + tall <= size, ('صورة الضوء امتلت', y + tall); return at, y + tall
    def out(self, which, size=0):
        rows, tris = np.concatenate(which[0]), np.concatenate(which[1])
        if size:
            at, used = self.pack(size); print('صورة الضوء', used, '/', size)
            for i, (x, y, w, h) in at.items():
                m = rows[:, 13] == i
                for r in np.nonzero(m)[0]: c = int(rows[r, 14]); rows[r, 13:15] = (x + (c % 2) * w) / size, (y + (c // 2) * h) / size; rows[r, 15] = 1
            # العلامة ١٥ تمنع خلط رقم المستطيل ويا الإحداثي بعد التحويل
        return rows, tris
