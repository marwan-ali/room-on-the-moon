"""خامات المحطة ورسومها: كاشي، أرضية، خشن، دهان، وأطلس اليافطات. python3 textures.py
كل خامة تنعاد بلا خط فاصل، لأن الضجيج ينحسب بفورييه."""
import os, sys, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); OUT = '../../assets/station/'; os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(1904)
N = 1024
def noise(beta, lo=0, n=N, stretch=(1, 1)):   # ضجيج طبيعي: beta أعلى = غيوم أنعم
    f = np.fft.fft2(rng.standard_normal((n, n))); y, x = np.fft.fftfreq(n) * n * stretch[0], np.fft.fftfreq(n) * n * stretch[1]
    r = np.hypot(y[:, None], x[None]); r[0, 0] = 1; a = r ** (-beta / 2); a[r < lo] = 0; a[0, 0] = 0
    z = np.fft.ifft2(f * a).real; return (z - z.mean()) / z.std()
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def save(name, a, q=84): Image.fromarray(np.clip(a * 255, 0, 255).astype('u1')).save(OUT + name + '.jpg', quality=q, optimize=True)
def mix(a, b, t): return a * (1 - t[..., None]) + np.asarray(b) * t[..., None]
Y, X = np.mgrid[0:N, 0:N] / N

def tile():                                    # كاشي المترو: ٣×٦ إنش، صفوف متداخلة. الخامة = ١٫٢١٩ م (٨ × ١٦)
    v = Y * 16; row = np.floor(v); u = X * 8 + (row % 2) * .5; col = np.floor(u) % 8; fu, fv = u % 1, v % 1
    du, dv = np.minimum(fu, 1 - fu) * 152.4, np.minimum(fv, 1 - fv) * 76.2; d = np.minimum(du, dv)      # ملم عن الحافة
    k = (row * 8 + col).astype(int); tone, warm, crack = rng.normal(0, .013, 128)[k], rng.normal(0, .012, 128)[k], rng.random(128)[k]
    c = np.stack([.83 + tone + warm, .82 + tone, .765 + tone - warm * 1.5], -1)
    # الحافة المدورة: فوگها يلمع وجوّاها يغمق
    edge = 1 - ss(1.1, 5, d); top = (fv * 76.2 < 5) & (dv < du); c += (edge * np.where(top, .07, -.075))[..., None]
    craze = np.exp(-(np.abs(noise(1.9, 6)) / .035) ** 2) * (crack > .84); c = mix(c, [.55, .5, .42], craze * .35)
    c = mix(c, [.60, .54, .42], np.clip(noise(2.6) * .10 + .06, 0, .34))                                 # صفار السنين
    c = mix(c, [.45, .39, .30], ss(.9, 2.6, noise(2.2, 3, stretch=(2.6, .3))) * .33)                 # نزلات ماي وسخ
    grout = 1 - ss(.7, 1.5, d); c = mix(c, [.36, .33, .28], grout * np.clip(.88 + .1 * noise(2), 0, 1)); save('tile', c, 86)
def floor():                                   # كونكريت مصبوب بمربعات ٦٠ سم، وعلچ يابس أسود، ولمعة دوس. ٢٫٤ م
    n = noise(2.4); f = noise(.7, 12); g = .47 + .035 * n + .028 * f; c = np.stack([g * 1.02, g, g * .955], -1)
    spk = noise(.2, 60); c += (np.where(spk > 1.9, .09, 0) - np.where(spk < -2, .09, 0))[..., None]
    e = np.minimum((X * 4) % 1, 1 - (X * 4) % 1), np.minimum((Y * 4) % 1, 1 - (Y * 4) % 1); j = np.minimum(*e) * 600; c = mix(c, [.13, .125, .115], (1 - ss(2.2, 5.5, j)) * .85); c = mix(c, [.27, .26, .24], (1 - ss(5, 60, j)) * .28)
    for _ in range(95):
        x, y, r = rng.random(), rng.random(), rng.uniform(.004, .0105); dx, dy = (X - x + .5) % 1 - .5, (Y - y + .5) % 1 - .5; a = np.arctan2(dy, dx); q = np.hypot(dx, dy * rng.uniform(.8, 1.2)) / (r * (1 + .07 * np.sin(a * 3 + x * 9) + .05 * np.sin(a * 5 + y * 40))); c = mix(c, [.105, .1, .095], (1 - ss(.8, 1.08, q)) * rng.uniform(.5, .92))
    c = mix(c, [.20, .185, .16], ss(.8, 2.4, noise(2.8)) * .5); crack = np.exp(-(np.abs(noise(2.9, 1)) / .008) ** 2) * ss(.2, 1.2, noise(3)); c = mix(c, [.1, .1, .09], crack * .8); save('floor', c, 84)
def rough():                                   # سقف وجدران النفق: كونكريت وسخ، صدأ، وأملاح بيضا. ٢٫٤ م
    g = .60 + .05 * noise(2.2) + .045 * noise(.9, 10); c = np.stack([g * 1.03, g, g * .93], -1); pit = noise(.9, 25); c = mix(c, [.12, .11, .1], ss(1.7, 2.6, pit) * .7)
    c = mix(c, [.16, .145, .125], ss(.4, 2.3, noise(2.6)) * .5); c = mix(c, [.33, .19, .09], ss(1.2, 2.6, noise(2.3, 2, stretch=(2.4, .3))) * .55); c = mix(c, [.68, .66, .6], ss(1.5, 2.8, noise(2.1, 3)) * .5)
    save('rough', c, 78)
def paint():                                   # طبقة فوگ كل دهان ومعدن: رمادي حوالي ٠٫٨، يضرب بلون القطعة. ١ م
    g = .80 + .035 * noise(1.7) + .02 * noise(.5, 40); c = np.stack([g] * 3, -1); c = mix(c, [.50, .43, .35], ss(1.0, 2.8, noise(2.4)) * .5)
    c = mix(c, [.30, .17, .09], ss(2.35, 2.9, noise(1.9, 5)) * .75); c += (np.where(np.abs(noise(1.6, 8, stretch=(3, .25))) < .012, .10, 0))[..., None]; save('paint', c, 78)

# ================= أطلس الرسوم =================
SIZE = 2048; atlas = Image.new('RGB', (SIZE, SIZE), '#777'); rects = {}; shelves = []
SANS = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'; THIN = SANS.replace('-Bold', '-Regular'); SERIF = SANS.replace('Sans', 'Serif')
F = lambda size, path=SANS: ImageFont.truetype(path, int(size))
pending = {}
def put(name, im): pending[name] = im
def place(name, im):
    w, h = im.size; row = next((r for r in shelves if r[0] + w + 4 <= SIZE and h + 4 <= r[2]), None)
    if not row: row = [0, sum(r[2] for r in shelves), h + 4]; shelves.append(row)
    x, y, _ = row; row[0] += w + 4; assert y + h + 4 <= SIZE, ('الأطلس امتلأ', name)
    pad = ImageOps.expand(im.convert('RGB'), 2); a = np.array(pad); a[:2] = a[2]; a[-2:] = a[-3]; a[:, :2] = a[:, 2:3]; a[:, -2:] = a[:, -3:-2]
    atlas.paste(Image.fromarray(a), (x, y)); rects[name] = [(x + 2.5) / SIZE, (y + 2.5) / SIZE, (w - 1) / SIZE, (h - 1) / SIZE]
def text(d, xy, s, f, fill, anchor='mm', track=0):
    if not track: d.text(xy, s, font=f, fill=fill, anchor=anchor); return
    w = sum(d.textlength(c, f) + track for c in s) - track; x = xy[0] - (w / 2 if anchor[0] == 'm' else 0)
    for c in s: d.text((x, xy[1]), c, font=f, fill=fill, anchor='l' + anchor[1]); x += d.textlength(c, f) + track
def aged(im, k=.10):
    a = np.asarray(im.convert('RGB'), 'f4') / 255; n = noise(2.3)[:im.height, :im.width] if max(im.size) <= N else np.array(Image.fromarray(noise(2.3).astype('f4')).resize(im.size)); a = a * (1 - k * np.clip(n * .5 + .5, 0, 1.6))[..., None]; return Image.fromarray(np.clip(a * 255, 0, 255).astype('u1'))
def bullet(d, x, y, r, s='12'):                # رمز الخط: دائرة رمادية مثل القمر
    d.ellipse((x - r, y - r, x + r, y + r), fill='#a9a7a0'); text(d, (x, y + r * .02), s, F(r * 1.12), '#111')
def sign(w, h, draw):                          # يافطة ١٩٧٠: أسود، وخط أبيض رفيع بأعلاها
    im = Image.new('RGB', (w, h), '#17171a'); d = ImageDraw.Draw(im); d.rectangle((0, h * .10, w, h * .125), fill='#eceae2'); draw(d, w, h); return aged(im).resize((w * 6 // 7, h * 6 // 7), Image.LANCZOS)

def mosaic(w, h, field, border, label=None):   # موزاييك المحطة: فصوص حقيقية، كل فص بلونه وميلانه
    s = 4; im = Image.new('RGB', (w // s * s, h // s * s), field); d = ImageDraw.Draw(im); W, H = im.size
    for i, c in enumerate(border): d.rectangle((i * 8, i * 8, W - 1 - i * 8, H - 1 - i * 8), fill=c)
    d.rectangle((len(border) * 8, len(border) * 8, W - 1 - len(border) * 8, H - 1 - len(border) * 8), fill=field)
    if label: label(d, W, H)
    small = np.asarray(im.resize((W // s, H // s), Image.BOX), 'f4') / 255; small = small * (1 + rng.normal(0, .085, small.shape[:2]))[..., None] + rng.normal(0, .012, small.shape)
    big = np.repeat(np.repeat(small, 6, 0), 6, 1); yy, xx = np.mgrid[0:big.shape[0], 0:big.shape[1]] % 6; g = (yy == 0) | (xx == 0); big[g] = big[g] * .35 + np.array([.42, .4, .36]) * .5; big[(yy == 1) & ~g] *= 1.12
    return aged(Image.fromarray(np.clip(big * 255, 0, 255).astype('u1')), .12)
def art():
    navy, blue, gold, cream, green = '#1d3350', '#3f6a8c', '#b98a3a', '#ddd3b8', '#3c5c4a'
    def name(d, W, H): text(d, (W / 2, H * .52), 'TRANQUILITY ST', F(H * .43, SERIF), cream, track=4)
    put('tablet', mosaic(672, 144, navy, [gold, cream, blue], name).resize((1000, 214), Image.LANCZOS))
    def moons(d, W, H):                        # أطوار القمر تمشي ويا الحائط
        r = H * .27
        for i in range(8):
            x, y = (i + .5) * W / 8, H / 2; p = i / 8; d.ellipse((x - r, y - r, x + r, y + r), fill=navy); c = math.cos(2 * math.pi * p)
            for k in range(int(-r), int(r) + 1):
                e = math.sqrt(max(0, r * r - k * k)); a, b = (x + c * e, x + e) if p < .5 else (x - e, x - c * e)
                if b > a: d.line((a, y + k, b, y + k), fill=cream)
    put('frieze', mosaic(1024, 128, '#6f8b86', [], lambda d, W, H: (d.rectangle((0, 0, W, 9), fill=navy), d.rectangle((0, 10, W, 17), fill=gold), d.rectangle((0, H - 10, W, H), fill=navy), d.rectangle((0, H - 18, W, H - 11), fill=gold), moons(d, W, H))).resize((1024, 128), Image.LANCZOS))
    put('hang', sign(900, 150, lambda d, w, h: (bullet(d, 82, 88, 46), text(d, (150, 66), 'Downtown', F(48), '#f4f2ea', 'lm'), text(d, (150, 116), 'Last train 11:55 pm', F(30, THIN), '#f4f2ea', 'lm'), text(d, (860, 88), 'Track 2', F(34), '#f4f2ea', 'rm'))))
    put('exit', sign(900, 150, lambda d, w, h: (d.rectangle((26, 40, 240, 134), fill='#b3201c'), text(d, (133, 88), 'EXIT', F(74), '#fff'), text(d, (270, 88), 'Tranquility St & 12 Av', F(46), '#f4f2ea', 'lm'), d.line((836, 118, 836, 60), fill='#f4f2ea', width=11), d.polygon([(836, 42), (808, 74), (864, 74)], fill='#f4f2ea'))))
    put('entry', sign(900, 150, lambda d, w, h: (text(d, (30, 88), 'Entry', F(60), '#f4f2ea', 'lm'), bullet(d, 250, 88, 44), text(d, (320, 66), 'Downtown', F(44), '#f4f2ea', 'lm'), text(d, (320, 114), 'Only', F(44), '#f4f2ea', 'lm'))))
    put('booth', sign(700, 116, lambda d, w, h: text(d, (w / 2, 68), 'Station Agent', F(54), '#f4f2ea')))
    put('plate', sign(520, 110, lambda d, w, h: text(d, (w / 2, 64), 'Tranquility St', F(56), '#f4f2ea')))
    im = Image.new('RGB', (900, 120), '#7c1512'); d = ImageDraw.Draw(im); text(d, (450, 62), 'NEWS · CANDY · TOBACCO', F(58), '#f3e3b4', track=3); d.rectangle((6, 6, 893, 113), outline='#d9b25a', width=4); put('news', aged(im))
    # بيان قطارات بالنقط
    im = Image.new('RGB', (640, 120), '#060706'); d = ImageDraw.Draw(im); f = ImageFont.truetype('../node_modules/@fontsource/vt323/files/vt323-latin-400-normal.woff2', 60); d.text((18, 0), '12 DOWNTOWN      0 MIN', font=f, fill='#8dff3a'); d.text((18, 56), '   NO MORE TRAINS', font=f, fill='#ffb02a'); put('leds', im)
    # ساعة: ١١:٥٥ مثل الغرفة
    im = Image.new('RGB', (420, 420), '#f1eddd'); d = ImageDraw.Draw(im); c = 210
    for i in range(60): a = i * math.pi / 30; r0 = 168 if i % 5 == 0 else 184; d.line((c + math.sin(a) * r0, c - math.cos(a) * r0, c + math.sin(a) * 196, c - math.cos(a) * 196), fill='#161616', width=9 if i % 5 == 0 else 3)
    for i in range(1, 13): a = i * math.pi / 6; text(d, (c + math.sin(a) * 140, c - math.cos(a) * 140), str(i), F(42), '#161616')
    for a, l, w in ((2 * math.pi * (11 + 55 / 60) / 12, 100, 17), (2 * math.pi * 55 / 60, 158, 11)): d.line((c - math.sin(a) * 26, c + math.cos(a) * 26, c + math.sin(a) * l, c - math.cos(a) * l), fill='#111', width=w)
    d.ellipse((c - 12, c - 12, c + 12, c + 12), fill='#111'); put('clock', aged(im, .05))
    # خارطة الخطوط: مدينة ما موجودة، ومحطات بأسماء بحار القمر الحقيقية
    im = Image.new('RGB', (560, 700), '#e9e3cf'); d = ImageDraw.Draw(im); d.polygon([(0, 90), (150, 90), (120, 260), (190, 420), (130, 560), (170, 700), (0, 700)], fill='#b9cfda'); d.polygon([(560, 90), (470, 90), (430, 250), (500, 400), (440, 540), (480, 700), (560, 700)], fill='#b9cfda'); d.polygon([(250, 200), (330, 190), (340, 300), (262, 306)], fill='#c4d2a4')
    for col, pts in (('#8a8880', [(300, 110), (300, 330), (240, 390), (240, 560), (300, 620), (300, 690)]), ('#c33a2c', [(200, 100), (200, 250), (300, 350), (400, 450), (400, 690)]), ('#2f62a8', [(400, 100), (400, 240), (220, 420), (220, 690)]), ('#e0a92c', [(150, 330), (450, 330)]), ('#3b8a4c', [(160, 520), (330, 520), (450, 640)])):
        d.line(pts, fill=col, width=9, joint='curve')
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            m = max(1, int(math.hypot(x1 - x0, y1 - y0) // 46))
            for i in range(m + 1): x, y = x0 + (x1 - x0) * i / m, y0 + (y1 - y0) * i / m; d.ellipse((x - 5, y - 5, x + 5, y + 5), fill='#fff', outline='#111', width=2)
    seas = ['Mare Serenitatis', 'Mare Crisium', 'Mare Imbrium', 'Mare Nubium', 'Mare Vaporum', 'Mare Frigoris', 'Mare Humorum', 'Mare Nectaris', 'Sinus Iridum', 'Lacus Somniorum', 'Palus Somni', 'Mare Cognitum']
    for (x, y), s in zip([(312, 150), (412, 160), (212, 170), (312, 250), (412, 520), (250, 470), (412, 600), (232, 640), (84, 318), (312, 660), (340, 512), (150, 540)], seas): d.text((x, y), s.split(' ', 1)[1] + ' St', font=F(13), fill='#111')
    d.rectangle((0, 0, 560, 84), fill='#17171a'); bullet(d, 48, 43, 28); d.text((90, 24), 'The Subway', font=F(38), fill='#fff'); d.text((330, 45), 'Winter 2008', font=F(18, THIN), fill='#fff'); d.ellipse((230, 545, 250, 565), outline='#c00', width=4); d.text((256, 545), 'YOU ARE HERE', font=F(15), fill='#c00'); put('map', im)
    # مكينة التذاكر: وجهها كامل
    im = Image.new('RGB', (420, 760), '#c9ccd0'); d = ImageDraw.Draw(im); d.rectangle((0, 0, 420, 96), fill='#1b3f86'); text(d, (210, 50), 'Farecard Tickets', F(42), '#fff')
    d.rounded_rectangle((34, 126, 262, 306), 8, fill='#101318'); d.rectangle((46, 138, 250, 294), fill='#15489c'); text(d, (148, 172), 'Please touch', F(27), '#fff'); text(d, (148, 200), 'START', F(27), '#ffe04a')
    d.rounded_rectangle((96, 226, 200, 272), 8, fill='#e9a11c'); text(d, (148, 249), 'Start', F(24), '#111')
    d.rounded_rectangle((286, 126, 392, 330), 6, fill='#e8c52f'); text(d, (339, 150), 'Bills', F(24), '#111'); d.rectangle((302, 200, 376, 212), fill='#111'); d.polygon([(339, 226), (325, 246), (353, 246)], fill='#111')
    d.rounded_rectangle((34, 336, 262, 470), 6, fill='#2f8a4b'); text(d, (148, 358), 'Cards', F(24), '#fff'); d.rectangle((66, 396, 230, 406), fill='#111')
    for i in range(12): x, y = 296 + i % 3 * 32, 350 + i // 3 * 30; d.rounded_rectangle((x, y, x + 25, y + 23), 3, fill='#8f949a'); text(d, (x + 12, y + 12), '123456789*0#'[i], F(15), '#111')
    d.rounded_rectangle((60, 540, 360, 668), 10, fill='#2a2c30'); d.rounded_rectangle((76, 556, 344, 652), 8, fill='#0c0d0e'); text(d, (210, 522), 'Change  &  Farecards', F(22), '#222'); text(d, (210, 712), 'Exact change only after midnight', F(18, THIN), '#333'); put('machine', aged(im))
    # الجرايد: عناوين الليلة نفسها، ٢٤ كانون الأول ٢٠٠٨. ذكرى أبولو ٨ حقيقية: ٢٤ كانون الأول ١٩٦٨
    im = Image.new('RGB', (300, 390), '#dcd6c4'); d = ImageDraw.Draw(im); text(d, (150, 28), 'THE EVENING ORBIT', F(26, SERIF), '#111'); d.line((10, 48, 290, 48), fill='#111', width=2); text(d, (150, 58), 'WEDNESDAY, DECEMBER 24, 2008', F(11, THIN), '#111'); text(d, (150, 92), '40 YEARS AGO TONIGHT,', F(22, SERIF), '#111'); text(d, (150, 118), 'MEN CIRCLED THE MOON', F(22, SERIF), '#111')
    earth = Image.open('../../assets/' + EARTH).convert('L'); q = min(earth.size); earth = earth.crop((0, 0, q, q)).resize((180, 150)); im.paste(ImageOps.colorize(earth, '#111', '#d8d2c0'), (60, 140))
    for c0 in range(3):
        for r in range(9): d.line((14 + c0 * 94, 304 + r * 8, 14 + c0 * 94 + (84 if r % 4 != 3 else 50), 304 + r * 8), fill='#77736a', width=3)
    put('paper', im)
    im = Image.new('RGB', (512, 256), '#222'); d = ImageDraw.Draw(im)                                   # رفوف حلويات: أغلفة بلا ماركات
    for r in range(4):
        x = 0
        while x < 512: w = int(rng.integers(20, 46)); col = tuple(int(v) for v in np.array([[190, 40, 40], [230, 180, 50], [40, 90, 170], [70, 140, 70], [225, 120, 40], [120, 60, 140], [225, 220, 205], [90, 50, 30]])[rng.integers(8)]); d.rounded_rectangle((x, r * 64 + 6, x + w, r * 64 + 60), 4, fill=col); d.rectangle((x + 4, r * 64 + 24, x + w - 4, r * 64 + 38), fill=tuple(min(255, v + 60) for v in col)); x += w + 2
        d.rectangle((0, r * 64 + 58, 512, r * 64 + 63), fill='#8b8b88')
    put('candy', im.resize((400, 200), Image.LANCZOS))
    im = Image.new('RGB', (128, 128), '#d9a81c'); d = ImageDraw.Draw(im)                                # بلاط الحافة الأصفر بنتوءاته
    for i in range(4):
        for j in range(4): x, y = 16 + i * 32, 16 + j * 32; d.ellipse((x - 9, y - 8, x + 9, y + 10), fill='#8f6c10'); d.ellipse((x - 9, y - 10, x + 9, y + 8), fill='#efc640')
    put('domes', aged(im.filter(ImageFilter.GaussianBlur(.8)), .4))
    im = Image.new('RGB', (256, 256), '#7d5a34'); a = np.asarray(im, 'f4') / 255 * (1 + .14 * noise(2, 1, stretch=(.12, 3))[:256, :256] + .05 * noise(1, 8)[:256, :256])[..., None]; put('wood', Image.fromarray(np.clip(a * 255, 0, 255).astype('u1')))
    im = Image.new('RGB', (300, 90), '#101010'); d = ImageDraw.Draw(im); bullet(d, 46, 45, 34); text(d, (92, 45), 'Last Stop', F(40), '#f4f2ea', 'lm'); put('roll', im)
    im = Image.new('RGB', (300, 200), '#e9e6da'); d = ImageDraw.Draw(im); text(d, (150, 40), 'BOOTH CLOSED', F(32), '#b3201c'); text(d, (150, 90), 'Agent will return', F(24), '#222'); text(d, (150, 120), 'after the holiday', F(24), '#222'); text(d, (150, 168), 'Have a quiet night.', F(20, THIN), '#444'); put('closed', im)
    im = Image.new('RGB', (180, 270), '#2b2f36'); d = ImageDraw.Draw(im); d.rectangle((14, 14, 166, 60), fill='#0a3f8f'); text(d, (90, 37), 'phone', F(34), '#fff')
    for i in range(12): x, y = 44 + i % 3 * 34, 90 + i // 3 * 34; d.rounded_rectangle((x, y, x + 27, y + 26), 4, fill='#c7cace'); text(d, (x + 13, y + 13), '123456789*0#'[i], F(17), '#111')
    d.rectangle((60, 238, 120, 246), fill='#0a0a0a'); put('phone', im)
    im = Image.new('RGB', (64, 64), '#fff'); put('white', im)
    street = Image.open('../../assets/window-street.jpg').convert('RGB'); w, h = street.size; put('street', ImageOps.fit(street.crop((int(w * .2), int(h * .15), int(w * .8), int(h * .9))), (236, 126)).filter(ImageFilter.GaussianBlur(.8)))   # نفس شارع شباك الغرفة، من ورا زجاج مضبب
    # بوسترات أفلام حقيقية وحرة: نفس الي شفناهن بالممرات، صارن إعلانات بالرصيف
    for k in ('wings', 'dracula', 'metropolis', 'sherlock', 'phantom', 'mummy'): i = Image.open(f'../cinema/posters/{k}.img').convert('RGB'); put('ad_' + k, aged(ImageOps.fit(i, (300, 450), Image.LANCZOS), .06))
    for k in sorted(pending, key=lambda k: -pending[k].height): place(k, pending[k])   # الأطول أول، حتى يوسعهن
    def part(name, of, x, y, w, h, W, H): X, Y, a, b = rects[of]; rects[name] = [X + a * x / W, Y + b * y / H, a * w / W, b * h / H]
    part('machine_screen', 'machine', 46, 138, 204, 156, 420, 760); part('street_a', 'street', 0, 0, 110, 126, 236, 126); part('street_b', 'street', 126, 0, 110, 126, 236, 126); part('exit_word', 'exit', 28, 42, 210, 90, 900, 150)
    atlas.save(OUT + 'art.jpg', quality=87, optimize=True); json.dump(rects, open('rects.json', 'w')); print('الأطلس', shelves, len(rects))
EARTH = 'earth.jpg'
if __name__ == '__main__':
    for f in (globals()[k] for k in sys.argv[1:] or ('tile', 'floor', 'rough', 'paint', 'art')): f()
