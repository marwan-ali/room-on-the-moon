"""يضغط المخبوز (station.npz و train.npz) إلى assets/station. ينفصل عن الخبز حتى تنضبط فتحة العدسة بلا إعادة."""
import os, sys, json
import numpy as np
from PIL import Image
sys.argv = sys.argv[:1] + ['0', 'none']; import bake
from bake import *
K = 3.8                                         # فتحة العدسة
S = station.build(RECTS); big, Tb = S.out(S.big, SIZE); small, Ts = S.out(S.small); z = np.load('station.npz')
px = tone(smooth(z['px'].astype('f8'), z['mask']), K); Image.fromarray(np.rint(np.clip(px / 2, 0, 1) ** .5 * 255).astype('u1')).save(OUT + 'light.jpg', quality=90, optimize=True, subsampling=0)
meta = dict(solids=S.solids, arms=S.arms, phone=S.phones, stair=[station.Z1, station.Z2, station.Z3, station.Z4, station.Z5, station.H1, station.H2, *station.STAIR])
json.dump(dict(big=pack(big, Tb, np.ones((len(big), 3)), 1 / 800, True), small=pack(small, Ts, tone(z['E'], K), 1 / 800), **meta), open(OUT + 'station.json', 'w'), separators=(',', ':'))
z = np.load('train.npz'); parts = [train.body(RECTS), train.leaves(RECTS, -1), train.leaves(RECTS, 1)]; out = {}
for i, (n, S) in enumerate(zip(('body', 'near', 'far'), parts)): r, T = S.out(S.small); out[n] = pack(r, T, tone(z[f'E{i}'], K), 1 / 2000)
json.dump(out, open(OUT + 'train.json', 'w'), separators=(',', ':'))
for f in ('station.json', 'train.json', 'light.jpg'): print(f, round(os.path.getsize(OUT + f) / 1e6, 2), 'MB')
