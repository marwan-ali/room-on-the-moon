"""خامات المدرسة ورسومها. python3 textures.py [اسم]
الأشكال والألوان من صور مدارس عراقية حقيقية، كمرجع بس: كشف البنك الدولي P171165. ماكو صورة منقولة، كلها تتولد هنا. الكتابة إنكليزية بطلب صاحب المشروع."""
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../station')
import numpy as np
import importlib.util; spec = importlib.util.spec_from_file_location('base', HERE + '/../station/textures.py'); T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
globals().update({k: getattr(T, k) for k in ('noise', 'ss', 'mix', 'X', 'Y', 'F', 'THIN', 'SERIF', 'text', 'aged', 'put', 'Image', 'ImageDraw', 'ImageFont', 'ImageFilter', 'ImageOps')})
os.chdir(HERE); OUT = '../../assets/school/'; os.makedirs(OUT, exist_ok=True)
T.rng = rng = np.random.default_rng(1995)
def save(name, a, q=82): Image.fromarray(np.clip(a * 255, 0, 255).astype('u1')).save(OUT + name + '.jpg', quality=q, optimize=True)
def wall():                                    # بياض ودهن قديم: يضرب بلون الحايط. ٢ م
    g = .80 + .022 * noise(2.2) + .012 * noise(.8, 20); c = np.stack([g] * 3, -1)
    c = mix(c, [.60, .55, .46], ss(.7, 2.8, noise(2.7)) * .32); c = mix(c, [.42, .38, .32], ss(1.6, 3, noise(1.5, 8)) * .5)
    peel = noise(2.0, 2); edge = np.exp(-((peel - 1.95) / .07) ** 2); c = mix(c, [.86, .84, .78], ss(1.92, 1.98, peel) * .85); c = mix(c, [.38, .35, .30], edge * .45)      # گشور
    c = mix(c, [.45, .42, .38], np.exp(-(np.abs(noise(2.8, 1)) / .006) ** 2) * ss(.3, 1.2, noise(3)) * .8); c = mix(c, [.92, .91, .88], (np.abs(noise(1.5, 6, stretch=(1, .22))) < .006) * .4); save('wall', c, 80)
def yard():                                    # صبة: مربعات ٢٫٤ م بفواصل ترابية، شگوگ، ورقع. ٤٫٨ م
    n = 1536; Y, X = np.mgrid[0:n, 0:n] / n; N_ = lambda *a, **k: noise(*a, n=n, **k); f = N_(.6, 14)
    slab = np.array([[.012, -.018], [-.01, .02]])[(Y * 2).astype(int), (X * 2).astype(int)]; g = .56 + slab + .028 * N_(2.3) + .030 * f; c = np.stack([g * 1.03, g, g * .925], -1)
    grit = N_(.15, 90); c += (np.where(grit > 1.7, .10, 0) - np.where(grit < -1.8, .13, 0))[..., None]                                                           # حصو طالع: الي يوگع ينجرح
    c = mix(c, [.38, .34, .28], ss(.6, 2.6, N_(2.6)) * .5); c = mix(c, [.70, .66, .58], ss(1.1, 2.6, N_(2.2, 2)) * .45)
    j = np.minimum(np.minimum(X * 2 % 1, 1 - X * 2 % 1), np.minimum(Y * 2 % 1, 1 - Y * 2 % 1)) * 2400 + 3.5 * N_(1.6, 6); c = mix(c, [.20, .17, .13], (1 - ss(7, 15, j)) * .9); c = mix(c, [.46, .39, .29], (1 - ss(12, 90, j)) * .35)
    for lo, w, a in ((1, .0055, .9), (2, .004, .7)): c = mix(c, [.17, .15, .12], np.exp(-(np.abs(N_(2.7, lo)) / w) ** 2) * ss(.1, 1.0, N_(3)) * a)
    save('yard', c, 80)
def floor():                                   # كاشي موزائيك ٢٥ سم: أصفر وجوزي وأحمر باهت، بحبيبات مرمر. ٢ م
    i, j = (X * 8).astype(int), (Y * 8).astype(int); k = j * 8 + i; pal = np.array([[.60, .51, .33], [.56, .49, .36], [.50, .44, .35], [.62, .50, .27], [.49, .37, .29]]); pick = rng.choice(5, 64, p=[.34, .28, .18, .12, .08])[k]
    c = pal[pick] * (1 + rng.normal(0, .05, 64)[k])[..., None]; s = noise(.9, 34); c = mix(c, [.80, .75, .64], ss(.9, 1.3, s) * .42); c = mix(c, [.26, .22, .18], ss(1.0, 1.4, -s) * .36)
    d = np.minimum(np.minimum(X * 8 % 1, 1 - X * 8 % 1), np.minimum(Y * 8 % 1, 1 - Y * 8 % 1)) * 250; c = mix(c, [.23, .20, .16], (1 - ss(1.3, 3.2, d)) * .9); c = mix(c, [.33, .28, .22], ss(.5, 2.6, noise(2.5)) * .45); c = mix(c, [.62, .56, .45], ss(1, 2.6, noise(2.3, 2)) * .3); save('floor', c, 82)
def brick():                                   # طابوق جف قيم: أصفر، ٢٥ × ٨٫٣ سم ويا المونة. ٢ م
    v = Y * 24; row = np.floor(v); u = X * 8 + (row % 2) * .5; col = np.floor(u) % 8; fu, fv = u % 1, v % 1; k = (row * 8 + col).astype(int)
    d = np.minimum(np.minimum(fu, 1 - fu) * 250, np.minimum(fv, 1 - fv) * 83.3) + 1.3 * noise(1.2, 20); t = rng.normal(0, .05, 192)[k]; w = rng.normal(0, .022, 192)[k]
    g = .60 + t + .03 * noise(1.1, 12); c = np.stack([g * 1.10 + w, g * .93, g * .66 - w], -1); c = mix(c, [.34, .28, .19], ss(1.4, 2.4, noise(.6, 40)) * .5)
    top = (fv * 83.3 < 14); c += ((1 - ss(6, 12, d)) * np.where(top, .05, -.09))[..., None]; c = mix(c, [.40, .36, .29], (1 - ss(4.2, 6.5, d)) * .95); c = mix(c, [.70, .66, .57], ss(1.2, 2.7, noise(2.4)) * .5); c = mix(c, [.33, .29, .22], ss(1.1, 2.8, noise(2.6)) * .4); save('brick', c, 82)
# ================= الأطلس =================
NODE = '../node_modules/@fontsource/'; W = lambda n, z, wt=400: ImageFont.truetype(f'{NODE}{n}/files/{n}-latin-{wt}-normal.woff2', int(z)); CASUAL = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
def plate(s, w=420, h=130, bg='#1f4a3c', fg='#efe9d6', z=50):
    im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im); d.rectangle((7, 7, w - 8, h - 8), outline=fg, width=3); ls = s.split('|'); [text(d, (w / 2, h / 2 + (i - (len(ls) - 1) / 2) * z * 1.1), l, F(z), fg) for i, l in enumerate(ls)]; return aged(im, .22)
def chalk(w, h, draw):                         # سبورة خضرة: ممسوحة مية مرة، والطباشير خشن
    n = np.array(Image.fromarray(T.noise(2.2, 1, stretch=(1.6, .5)).astype('f4')).resize((w, h))); a = np.zeros((h, w, 3)) + np.array([.115, .205, .165]); a += (np.clip(n, -1.2, 2.4) * .020 + .035)[..., None]
    im = Image.new('L', (w, h), 0); draw(ImageDraw.Draw(im), w, h); m = np.asarray(im.filter(ImageFilter.GaussianBlur(.7)), 'f4') / 255; g = np.array(Image.fromarray(T.noise(.5, 30).astype('f4')).resize((w, h), Image.NEAREST)); a = a * (1 - m[..., None] * .8 * (g > -1)[..., None]) + np.array([.86, .86, .80]) * (m * .8 * (g > -1))[..., None]; return Image.fromarray(np.clip(a * 255, 0, 255).astype('u1'))
def art():
    T.pending.clear(); T.rects.clear(); T.shelves.clear(); hand = lambda z: W('permanent-marker', z)
    put('teachers', plate("TEACHERS'|ROOM", h=150, z=52)); put('principal', plate('PRINCIPAL')); put('personnel', plate('PERSONNEL')); put('affairs', plate('STUDENT|AFFAIRS', h=150, z=48)); put('sports', plate('SPORTS ROOM', z=46)); put('store', plate('SCHOOL SHOP', z=46, bg='#5a2b22'))
    for i, s in enumerate(('1-A', '1-B', '2-A', '3-A', '4-A', '4-B', '5-A', '5-B', '6-A')): put(f'class{i}', plate(s, 190, 110, z=54))
    def lesson(d, w, h):
        text(d, (w - 60, 46), 'Tuesday', hand(34), 235, 'rm'); text(d, (w / 2, 60), 'The Moon', hand(58), 255); d.line((w / 2 - 150, 100, w / 2 + 150, 98), fill=225, width=4)
        for i, l in enumerate(('The moon has no light', 'of its own.', 'It shows us only', 'one face.')): text(d, (60, 160 + i * 58), l, hand(37), 240, 'lm')
        x, y = 800, 270; d.ellipse((x - 105, y - 105, x + 105, y + 105), outline=235, width=5)
        for a, r, q in ((-40, -30, 22), (35, -52, 14), (22, 34, 27), (-52, 44, 12)): d.ellipse((x + a - q, y + r - q, x + a + q, y + r + q), outline=205, width=3)
        text(d, (60, 440), 'Homework:  draw what you see tonight', hand(30), 215, 'lm')
    put('board_a', chalk(1000, 480, lesson)); put('board_b', chalk(1000, 480, lambda d, w, h: text(d, (w / 2, h * .47), 'Thursday', hand(104), 240)))
    im = Image.new('RGB', (560, 400), '#7b5a38'); a = np.asarray(im, 'f4') / 255 * (1 + .10 * T.noise(.8, 20)[:400, :560])[..., None]; im = Image.fromarray(np.clip(a * 255, 0, 255).astype('u1')); d = ImageDraw.Draw(im)
    def note(x, y, w, h, bg, lines, z, f=None):
        d.rectangle((x + 4, y + 5, x + w + 4, y + h + 5), fill='#4c3520'); d.rectangle((x, y, x + w, y + h), fill=bg); [text(d, (x + w / 2, y + 26 + i * z * 1.28), l, (f or F)(z), '#26221c') for i, l in enumerate(lines)]; d.ellipse((x + w / 2 - 5, y + 3, x + w / 2 + 5, y + 13), fill='#9c2a20')
    note(30, 34, 250, 160, '#ece4cb', ('THURSDAY', 'Morning assembly', '', 'The net must be', 'removed.'), 23); note(310, 26, 220, 130, '#d9cfae', ('Exam timetable', 'Grade 6', 'Sat   Mathematics', 'Mon  English'), 20, lambda z: F(z, THIN)); note(320, 190, 200, 170, '#e6dfc9', ('LOST', 'One blue bag.', 'Ask the', 'principal.'), 24); note(60, 226, 210, 140, '#dcd9cf', ('Clean school,', 'happy school.'), 25); put('notices', im)
    def slogan(s, col): im = Image.new('RGB', (1000, 128), '#e9dfc4'); d = ImageDraw.Draw(im); text(d, (500, 64), s, W('oswald', 74 if len(s) < 20 else 60, 700), col, track=5 if len(s) < 20 else 2); [d.line((20, y, 980, y), fill=col, width=4) for y in (9, 118)]; return aged(im, .16)
    put('slogan1', slogan('KNOWLEDGE IS LIGHT', '#8c3328')); put('slogan2', slogan('OUR SCHOOL IS OUR SECOND HOME', '#2c5a4b'))
    im = Image.new('RGB', (400, 540), '#ded5b8'); d = ImageDraw.Draw(im); text(d, (200, 34), 'THE ALPHABET', F(32), '#7d2a22')
    for i in range(26): x, y = 52 + i % 5 * 74, 96 + i // 5 * 76; d.rectangle((x - 32, y - 32, x + 32, y + 36), outline='#8a7c5c', width=2); text(d, (x, y), chr(65 + i) + chr(97 + i), F(31), ('#23415f', '#7d2a22', '#2c5a4b')[i % 3])
    put('alphabet', aged(im, .16)); im = Image.new('RGB', (400, 540), '#d9dcc9'); d = ImageDraw.Draw(im); text(d, (200, 32), 'MULTIPLICATION', F(32), '#23415f')
    for t in range(6):
        for m in range(10): d.text((24 + t % 3 * 126, 66 + t // 3 * 236 + m * 22), f'{t + 2} x {m + 1} = {(t + 2) * (m + 1)}', font=F(18, THIN), fill='#26221c')
    put('times', aged(im, .16))
    for i, (bg, ink) in enumerate((('#c8b48a', '#4a3b28'), ('#bfae8b', '#34424f'))):   # دفاتر ورقها أسمر
        im = Image.new('RGB', (200, 260), bg); d = ImageDraw.Draw(im); [d.line((14, 40 + r * 15, 186, 40 + r * 15), fill='#a08f6b') for r in range(14)]; [d.line((26, 36 + r * 15, 26 + rng.integers(70, 150), 36 + r * 15), fill=ink, width=3) for r in range(9)]; put(f'copy{i}', aged(im, .2))
    im = Image.new('RGB', (200, 260), '#3f6b8e'); d = ImageDraw.Draw(im); d.rectangle((26, 60, 174, 130), fill='#e8e0c6'); text(d, (100, 82), 'COPY BOOK', F(20), '#222'); text(d, (100, 110), 'Name ........', F(15, THIN), '#222'); put('cover', aged(im, .2))
    im = Image.new('RGB', (256, 256), '#7d5a34'); a = np.asarray(im, 'f4') / 255 * (1 + .15 * T.noise(2, 1, stretch=(.12, 3))[:256, :256] + .06 * T.noise(1, 8)[:256, :256])[..., None]; put('wood', Image.fromarray(np.clip(a * 255, 0, 255).astype('u1')))
    im = Image.new('RGB', (300, 200), '#a98455'); d = ImageDraw.Draw(im); d.line((0, 96, 300, 100), fill='#8b693f', width=3); text(d, (150, 60), 'THIS SIDE UP', F(26), '#6b4a28'); put('carton', aged(im, .3))
    im = Image.new('RGB', (64, 64), '#fff'); put('white', im)
    ball = Image.new('RGB', (256, 128), '#e6dfcb'); d = ImageDraw.Draw(ball); [d.line((x, 0, x, 128), fill='#8d8672', width=2) for x in range(0, 256, 43)]; [d.line((0, y, 256, y), fill='#8d8672', width=2) for y in (32, 64, 96)]; put('volley', aged(ball, .3))
    ball = Image.new('RGB', (256, 128), '#a8522a'); d = ImageDraw.Draw(ball); [d.line((x, 0, x, 128), fill='#221712', width=3) for x in (0, 64, 128, 192)]; d.line((0, 64, 256, 64), fill='#221712', width=3); put('basket', aged(ball, .35))
    for k in sorted(T.pending, key=lambda k: -T.pending[k].height): T.place(k, T.pending[k])
    T.atlas.save(OUT + 'art.jpg', quality=87, optimize=True); json.dump(T.rects, open('rects.json', 'w')); print('الأطلس', T.shelves, len(T.rects))
if __name__ == '__main__':
    for f in (globals()[k] for k in sys.argv[1:] or ('wall', 'yard', 'floor', 'brick', 'art')): f()
