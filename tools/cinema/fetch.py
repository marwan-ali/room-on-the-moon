"""ينزّل البوسترات الحرة من ويكيميديا كومنز إلى posters/ (مو محفوظة بالمستودع)، ويكتب posters/credits.json.
يرفض أي ملف رخصته مو ملك عام أو CC BY / BY-SA. الموقع يحدد عدد الطلبات، فالمهلة الي يطلبها ننتظرها."""
import os, json, time, re, html, urllib.request, urllib.parse, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/posters/'; os.makedirs(OUT, exist_ok=True)
API = 'https://commons.wikimedia.org/w/api.php?'
WANT = {
    # ١٩٧٠
    'jaws': 'Jaws movie poster.jpg', 'sting': 'The Sting (1973 alt poster).jpeg', 'mash': 'M*A*S*H (1970 film poster).jpg', 'eraserhead': 'Eraserhead.jpg',
    'wicker': 'The Wicker Man - 1977 US poster.jpg', 'star': 'A Star Is Born (1976 film poster).jpg', 'nashville': 'Nashville (1975) - One Sheet Poster.jpg',
    'zabriskie': 'Zabriskie Point (1970 Milton Glaser poster).jpg', 'python': 'And Now for Something Completely Different*', 'influence': 'A Woman Under the Influence (1974 poster).jpg',
    # ١٩٦٠
    'psycho': 'Psycho (1960) theatrical poster (retouched).jpg', 'westside': 'West Side Story 1961 film poster.jpg', 'lawrence': 'Lawrence of arabia ver3 xxlg.jpg',
    'birds': 'The Birds original poster.jpg', 'tiffany': "Breakfast at Tiffany's (1961 poster).jpg", 'seven': 'The Magnificent Seven (1960 poster).jpg',
    'mockingbird': 'To Kill a Mockingbird (1963 US theatrical poster).jpg', 'spartacus': 'Spartacus - 1960 - poster.png', 'apartment': 'The Apartment (1960 poster).jpg',
    'cleopatra': 'Cleopatra poster.jpg',
    # ١٩٥٠
    'singin': "Singin' in the Rain (1952 poster).jpg", 'vertigo': 'Vertigomovie restoration.jpg', 'godzilla': 'Gojira 1954 Japanese poster.jpg',
    'somelike': 'Some Like It Hot (1959 poster).png', 'sunset': 'Sunset Boulevard (1950 poster).jpg', 'forbidden': 'Forbiddenplanetposter.jpg',
    'roman': 'Roman Holiday (1953 poster).jpg', 'rebel': 'Rebel Without a Cause (1955 poster).jpg', 'fifty': 'Attackofthe50ftwoman.jpg', 'lagoon': 'Creature from the Black Lagoon poster.jpg',
    # ١٩٤٠
    'falcon': 'The Maltese Falcon (1941 film poster).jpg', 'casablanca': 'CasablancaPoster-Gold.jpg', 'kane': 'Citizen Kane poster, 1941 (Style B, unrestored).jpg',
    'wonderful': "It's a Wonderful Life (1946 poster).jpeg", 'indemnity': 'Double Indemnity (1944 poster).jpg', 'laura': 'Laura (1944 film poster).jpg',
    'notorious': 'Notorious (1946 film poster).jpg', 'past': 'Out of the Past (1947 poster).jpg', 'cat': 'Cat People (1942 poster).jpg', 'dictator': 'The Great Dictator (1940) poster.jpg',
    # ١٩٣٠
    'oz': 'WIZARD OF OZ ORIGINAL POSTER 1939.jpg', 'frankenstein': 'Frankenstein poster 1931.jpg', 'kong': 'Kingkongposter.jpg', 'dracula': 'Dracula (1931 film poster - Style F).jpg',
    'wind': 'Poster - Gone With the Wind 01.jpg', 'modern': 'Modern Times poster.jpg', 'city': 'City Lights (1931 theatrical poster - retouched).jpg',
    'freaks': 'Freaks (1932 film poster).jpg', 'bride': 'The Bride of Frankenstein (1935 poster).jpg', 'mummy': 'The Mummy 1932 film poster.jpg',
    # ١٩٢٠
    'phantom': 'The Phantom of the Opera (1925 film).jpg', 'metropolis': 'Boris Bilinski (1900-1948) Plakat für den Film Metropolis (3).jpg', 'potemkin': 'Vintage Potemkin.jpg',
    'gold': 'Gold rush poster.jpg', 'sherlock': 'Sherlock jr poster.jpg', 'lost': 'The Lost World (1925) - film poster.jpg', 'jazz': 'The Jazz Singer 1927 Poster.jpg',
    'wings': 'Wings poster.jpg', 'benhur': 'Ben-Hur-1925.jpg', 'kid': 'The Kid Brother (Eric Rohman Poster).jpg',
    # القاعة
    'voyage': 'Voyage dans la Lune affiche.jpg',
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
    names, info = list(WANT.values()), {}
    for k in range(0, len(names), 40):         # الموقع يقبل ٥٠ عنوان بالطلب
        pages = query(titles='|'.join('File:' + n for n in names[k:k + 40]), prop='imageinfo', iiprop='url|size|extmetadata', iiurlwidth=960)['query']['pages'].values()
        info.update({p['title'][5:]: p['imageinfo'][0] for p in pages if 'imageinfo' in p})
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
