"""يضغط المخبوز (station.npz و train.npz) إلى assets/station. ينفصل عن الخبز حتى تنضبط فتحة العدسة بلا إعادة."""
import os, sys, json
import numpy as np
from PIL import Image
sys.argv = sys.argv[:1] + ['0', 'none']; import bake
from bake import *
K = 3.8                                         # فتحة العدسة
def whole(name, S, size, light, unit=1 / 800):
    big, Tb = S.out(S.big, size); small, Ts = S.out(S.small); z = np.load(name + '.npz')
    px = tone(smooth(z['px'].astype('f8'), z['mask']), K); Image.fromarray(np.rint(np.clip(px / 2, 0, 1) ** .5 * 255).astype('u1')).save(OUT + light + '.jpg', quality=90, optimize=True, subsampling=0)
    return dict(big=pack(big, Tb, np.ones((len(big), 3)), unit, True), small=pack(small, Ts, tone(z['E'], K), unit))
S = station.build(RECTS); body = whole('station', S, SIZE, 'light')
meta = dict(solids=S.solids, arms=S.arms, phone=S.phones, stair=dict(foot=station.Z1, first=station.Z2, start=station.Z3, rise=station.H1, up=station.UP, long=station.LONG, run=station.RUN * station.N, flights=station.FLIGHTS, x=station.STAIR, door=steps.DOOR, wide=steps.DW, high=steps.DH))
json.dump(dict(**body, **meta), open(OUT + 'station.json', 'w'), separators=(',', ':'))
L = steps.make(RECTS, steps.leaf); r, T = L.out(L.small)
json.dump(dict(flight=whole('flight', steps.make(RECTS, steps.flight), 1024, 'flight'), top=whole('top', steps.make(RECTS, steps.top), 512, 'top'), leaf=pack(r, T, np.full((len(r), 3), .10), 1 / 2000)), open(OUT + 'steps.json', 'w'), separators=(',', ':'))
z = np.load('train.npz'); parts = [train.body(RECTS), train.leaves(RECTS, -1), train.leaves(RECTS, 1)]; out = {}
for i, (n, S) in enumerate(zip(('body', 'near', 'far'), parts)): r, T = S.out(S.small); out[n] = pack(r, T, tone(z[f'E{i}'], K), 1 / 2000)
json.dump(out, open(OUT + 'train.json', 'w'), separators=(',', ':'))
for f in ('station.json', 'train.json', 'steps.json', 'light.jpg', 'flight.jpg', 'top.jpg'): print(f, round(os.path.getsize(OUT + f) / 1e6, 2), 'MB')
