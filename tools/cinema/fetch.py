"""ينزّل البوسترات الحرة من ويكيميديا كومنز إلى posters/ (مو محفوظة بالمستودع)، ويكتب posters/credits.json.
يرفض أي ملف رخصته مو ملك عام أو CC BY / BY-SA. الموقع يحدد عدد الطلبات، فالمهلة الي يطلبها ننتظرها."""
import os, json, time, re, html, urllib.request, urllib.parse, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/posters/'; os.makedirs(OUT, exist_ok=True)
API = 'https://commons.wikimedia.org/w/api.php?'
WANT = {
    # ٢٠١٠
    'sintel': 'Sintel poster.jpg', 'tears': 'Tos-poster.png', 'cosmos': 'Cosmos Laundromat Victor Poster.jpg',
    'monsters': 'Monsters University poster.jpg', 'seder': 'SederMasochismPoster.jpg',
    # ٢٠٠٠
    'elephants': 'Elephants Dream - Final Poster Source.png', 'bunny': 'Big buck bunny poster big.jpg',
    'dancer': 'Dancer in the Dark (2000) - Fine Line poster.jpg', 'sita': 'Sita STB Poster Agni A2.png',
    # ١٩٨٠
    'koyaanisqatsi': 'Koyaanisqatsi (1982 poster).jpg', 'buffalo': 'Where the Buffalo Roam*', 'burden': 'Burden of Dreams (1982 poster - Monte Dolack).jpg',
    # ١٩٧٠
    'jaws': 'Jaws movie poster.jpg', 'sting': 'The Sting (1973 alt poster).jpeg', 'mash': 'M*A*S*H (1970 film poster).jpg', 'eraserhead': 'Eraserhead.jpg',
    'wicker': 'The Wicker Man - 1977 US poster.jpg', 'star': 'A Star Is Born (1976 film poster).jpg', 'nashville': 'Nashville (1975) - One Sheet Poster.jpg',
    'zabriskie': 'Zabriskie Point (1970 Milton Glaser poster).jpg', 'python': 'And Now for Something Completely Different*', 'influence': 'A Woman Under the Influence (1974 poster).jpg',
    # ١٩٦٠
    'psycho': 'Psycho (1960) theatrical poster (retouched).jpg', 'westside': 'West Side Story 1961 film poster.jpg', 'lawrence': 'Lawrence of arabia ver3 xxlg.jpg',
    'birds': 'The Birds original poster.jpg', 'tiffany': "Breakfast at Tiffany's (1961 poster).jpg", 'seven': 'The Magnificent Seven (1960 poster).jpg',
    'mockingbird': 'To Kill a Mockingbird (1963 US theatrical poster).jpg', 'spartacus': 'Spartacus - 1960 - poster.png', 'apartment': 'The Apartment (1960 poster).jpg',
    'cleopatra': 'Cleopatra poster.jpg', 'marooned': 'Marooned 1969 poster.jpg',
}
def get(url):
    for _ in range(200):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'poster-license-check/1.0'}), timeout=40).read()
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(max(10, int(e.headers.get('Retry-After') or 10)) + 2)
    raise SystemExit('الموقع يرفض الطلبات، جرب بعدين')
def query(**k): return json.loads(get(API + urllib.parse.urlencode(dict(k, format='json', action='query'))))
plain = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', '', s or ''))).strip()
credits = {}
CACHE = OUT + 'info.json'
if os.path.exists(CACHE): info, WANT = json.load(open(CACHE))
else:
    for key, name in WANT.items():             # النجمة: أول ملف يبدي بهالاسم
        if name.endswith('*'): WANT[key] = query(list='allimages', aiprefix=name[:-1], ailimit=1)['query']['allimages'][0]['title'][5:]
    pages = query(titles='|'.join('File:' + n for n in WANT.values()), prop='imageinfo', iiprop='url|size|extmetadata', iiurlwidth=960)['query']['pages'].values()
    info = {p['title'][5:]: p['imageinfo'][0] for p in pages if 'imageinfo' in p}
    json.dump([info, WANT], open(CACHE, 'w'))
for key, name in WANT.items():
    if name not in info: print('ماكو', name); continue
    i = info[name]; m = i['extmetadata']; licence = m['LicenseShortName']['value']
    assert re.match(r'Public domain|CC0|CC BY( |-SA )', licence), (name, licence)
    credits[key] = dict(file=name, licence=licence, artist=plain(m.get('Artist', {}).get('value'))[:120], page=i['descriptionurl'])
    path = OUT + key + '.img'
    if not os.path.exists(path):               # الموقع يمنع سحب الأصول الكبيرة ويطلب المصغرات بقياساته: ٩٦٠، أو ٥٠٠ للصور الأصغر
        source = i['url'].split('?')[0]; folder, file = source.rsplit('/', 1)
        thumb = f"{folder.replace('/commons/', '/commons/thumb/')}/{file}/{960 if i['width'] > 960 else 500}px-{file}"
        try: data = get(thumb)
        except OSError as error: print(key, error, flush=True); continue
        open(path, 'wb').write(data); time.sleep(5)
    print(key, licence, i['width'], i['height'], os.path.getsize(path), flush=True)
json.dump(credits, open(OUT + 'credits.json', 'w'), ensure_ascii=False, indent=1); print('DONE', len(credits))
