import os
HERE=os.path.dirname(os.path.abspath(__file__));os.chdir(HERE)
W=os.path.join(HERE,'../../assets/')
from playwright.sync_api import sync_playwright
import base64,numpy as np,io
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);g=b.new_page()
    g.on('console',lambda m:print(m.text)); g.on('pageerror',lambda e:print('ERR',e))
    N='../node_modules/'
    FILES={'author.html':'author.html','three.module.js':N+'three/build/three.module.js','lib/d3-array.js':N+'d3-array/dist/d3-array.js','lib/d3-geo.js':N+'d3-geo/dist/d3-geo.js',
      'lib/topojson.js':N+'topojson-client/dist/topojson-client.js','lib/world50.json':N+'world-atlas/countries-50m.json','lib/us.json':N+'us-atlas/states-10m.json','moon-horizon.jpg':W+'moon-horizon.jpg','earth.jpg':W+'earth.jpg'}
    def own(r): r.fulfill(path=FILES[r.request.url.split('test/')[1]])
    g.route('http://x.test/**',own); g.goto('http://x.test/author.html'); g.wait_for_function('window.ready',timeout=60000)
    for k,t in(('V','f4'),('I','i4'),('A','f4')):
        s=g.evaluate("k=>{const a=k==='I'?new Int32Array(out[k]):new Float32Array(out[k]);const u=new Uint8Array(a.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}",k)
        d=np.frombuffer(base64.b64decode(s),t);d.tofile(k+'.bin');print(k,d.size)
    for k in('atlas','wood','carpet'):
        im=Image.open(io.BytesIO(base64.b64decode(g.evaluate('k=>tex[k]',k).split(',')[1]))).convert('RGB')
        im.save(W+'room-'+k+'.jpg',quality=88 if k=='atlas' else 82)
    b.close()
