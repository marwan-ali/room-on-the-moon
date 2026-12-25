"""يضغط school.npz إلى assets/school. فتحة العدسة K تتغير هنا بلا خبز."""
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bake import B, base, HERE, RECTS, SIZE, SUN, school, part, court
os.chdir(HERE); OUT = '../../assets/school/'; K = float(os.environ.get('K', 1.1)); DRY = 'dry' in sys.argv
z = None if DRY else np.load('school.npz')   # dry = الأشكال بلا ضوء، لفحص الفراغات قبل الخبز
ease = lambda E: B.tone(np.maximum(E, 0) ** .72, K)   # فرق الشمس والصفوف سبعين ضعف، والشاشة ما تحمله
def image(px, mask, name): e = ease(B.smooth(px.astype('f8'), mask)); Image.fromarray(np.rint(np.clip(e / 2, 0, 1) ** .5 * 255).astype('u1')).save(OUT + name + '.jpg', quality=88, optimize=True, subsampling=0)
if not DRY: image(z['px'], z['mask'], 'light')
for i in range(0 if DRY else 3): image(z[f'c{i}'], np.zeros(z['c0'].shape[:2], int), f'court{i}')
S = school.build(RECTS); big, Tb = S.out(S.big, SIZE); small, Ts = S.out(S.small); one = lambda n: np.ones((n, 3)); r, T = court()
lit = lambda k, n: np.full((n, 3), .4) if DRY else ease(z[k])
def loose(f, k): L = part(f); r, T = L.out(L.small); return B.pack(r, T, lit(k, len(r)), 1 / 1500)
def door():                                     # دفة الدرج نفسها، وضوؤها هنا ضوء الممر
    st = base('steps'); L = st.make(RECTS, st.leaf); r, T = L.out(L.small); e = ease(np.full((len(r), 3), .4)) * np.where(r[:, 5:6] > .5, 1.0, .75); return B.pack(r, T, e, 1 / 2000)
bags = part(school.bags); b, _ = bags.out(bags.small)
meta = dict(solids=[[round(float(v), 3) for v in q] for q in S.solids], net=school.NET, pole=school.POLE, door=school.DOOR, wide=school.DW, high=school.DH, sun=SUN, drop=school.DROP, yard=school.YARD, wing=school.WING, end=school.END, deep=school.DEEP, passage=school.PASS, open=school.OPEN, room=school.ROOM, gap=[school.LINES, school.GAP], rows=[float(b[:, 0].min()), float(b[:, 0].max()), float(b[:, 2].min()), float(b[:, 2].max())])
U = 1 / 480                                     # البيوت لحد ٦٤ م، وعدد صحيح ١٦ بت
json.dump(dict(big=B.pack(big, Tb, one(len(big)), U, True), court=B.pack(r, T, one(len(r)), U, True), small=B.pack(small, Ts, lit('E', len(small)), U), bags=loose(school.bags, 'bags'), roll=loose(school.roll, 'roll'), leaf=door(), **meta), open(OUT + 'school.json', 'w'), separators=(',', ':'))
for f in sorted(os.listdir(OUT)): print(f, round(os.path.getsize(OUT + f) / 1e6, 2), 'MB')
