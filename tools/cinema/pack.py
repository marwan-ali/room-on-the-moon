"""يضغط الممرات المخبوزة إلى assets/cinema/N.json. python3 pack.py [عقد...]"""
import os, sys, json, base64
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
EXPOSURE = [0.62, 0.6, 0.55, 1.2, 0.85, 1.25, 0.95]  # فتحة العدسة لكل عقد
for era in [int(a) for a in sys.argv[1:]] or range(7):
    V = np.fromfile(f'P{era}.bin', 'f4').reshape(-1, 15); I = np.fromfile(f'I{era}.bin', 'i4').reshape(-1, 3)
    E = np.fromfile(f'E{era}.bin', 'f4').reshape(-1, 3); K = np.fromfile(f'K{era}.bin', 'u1').astype(bool)
    ed = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); ed = np.concatenate([ed, ed[:, ::-1]])
    for _ in range(40):                        # نقاط مدفونة داخل جسم ثاني: تاخذ ضوء جارتها
        m = ~K[ed[:, 1]] & K[ed[:, 0]]
        if not m.any(): break
        a = np.zeros_like(E); n = np.zeros(len(E)); np.add.at(a, ed[m, 0], E[ed[m, 1]]); np.add.at(n, ed[m, 0], 1)
        g = n > 0; E[g] = a[g] / n[g, None]; K[g] = False
    glow = V[:, 12:13]
    t = 1.3 * (1 - np.exp(-E * EXPOSURE[era])); c = np.clip(V[:, 8:11] * np.where(glow > 0, glow, t) / 2, 0, 1) ** 0.5
    pos = np.zeros((len(V), 4), '<i2'); pos[:, :3] = np.rint(V[:, :3] * 2000)
    nor = np.zeros((len(V), 4), 'i1'); nor[:, :3] = np.rint(V[:, 3:6] * 127); nor[:, 3] = V[:, 14] * 40
    col = np.concatenate([np.rint(c * 255), np.rint(V[:, 13:14] * 255)], 1).astype('u1')
    tm = V[I[:, 0], 11].astype(int); I = I[np.argsort(tm, kind='stable')]; groups = [int((tm == k).sum() * 3) for k in range(8)]
    raw = pos.tobytes() + nor.tobytes() + col.tobytes() + V[:, 6:8].astype('<f4').tobytes() + I.astype('<u4').tobytes()
    out = dict(vertices=len(V), groups=groups, **json.load(open(f'meta{era}.bin')), base64=base64.b64encode(raw).decode())
    path = f'../../assets/cinema/{era}.json'; json.dump(out, open(path, 'w'), separators=(',', ':'))
    print(era, len(V), len(I), 'E', np.percentile(E[glow[:, 0] == 0].mean(1), [5, 25, 50, 75, 95]).round(2), f'{os.path.getsize(path) / 1e6:.1f}MB')
