"""يرسم الممرات بمتصفح ويطلع الهندسة والصور. python3 author.py [عقد...]"""
import os, sys, io, json, base64
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); OUT = HERE + '/../../assets/cinema/'; os.makedirs(OUT, exist_ok=True)
ERAS = [int(a) for a in sys.argv[1:]] or range(7)
QUALITY = dict(posters=86, art=86, floor=80, wall=78, ceil=74, trim=78)
def own(r):
    f = r.request.url.split('test/')[1]
    if f == 'three.module.js': p = '../node_modules/three/build/three.module.js'
    elif f.startswith('fonts/'): p = f'../node_modules/@fontsource/{f[6:-6]}/files/{f[6:-6]}-latin-400-normal.woff2'
    else: p = f
    r.fulfill(path=p) if os.path.exists(p) else r.abort()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None); g = b.new_page()
    g.on('console', lambda m: print(m.text)); g.on('pageerror', lambda e: print('ERR', e))
    g.route('http://x.test/**', own); real = [f[:-4] for f in os.listdir('posters') if f.endswith('.img')]
    g.add_init_script(f'window.real={json.dumps(real)}'); g.goto('http://x.test/author.html'); g.wait_for_function('window.ready', timeout=30000)
    for era in ERAS:
        info = g.evaluate('e=>make(e)', era); json.dump(info['meta'], open(f'meta{era}.bin', 'w')); print(era, info['vertices'], info['triangles'], info['lights'])
        for k, t in (('P', 'f4'), ('I', 'i4'), ('A', 'f4'), ('lights', 'f4')):
            s = g.evaluate("k=>{const a=k==='I'?new Int32Array(out[k]):new Float32Array(out[k]);const u=new Uint8Array(a.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}", k)
            np.frombuffer(base64.b64decode(s), t).tofile(f'{k}{era}.bin')
        for k, q in QUALITY.items():
            im = Image.open(io.BytesIO(base64.b64decode(g.evaluate("k=>out.tex[k].toDataURL('image/png').split(',')[1]", k)))).convert('RGB'); im.save(f'{OUT}{era}-{k}.jpg', quality=q, optimize=True, progressive=False)
    b.close()
