"""أيقونة التطبيق: لقطة من اللعبة نفسها، الباب مفتوح على القمر. python3 tools/icon.py"""
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__));os.chdir(HERE+'/test');sys.path.insert(0,'.')
from playwright.sync_api import sync_playwright
from PIL import Image
from touch import start,touch,DOOR
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    g=b.new_context(viewport={'width':512,'height':512},device_scale_factor=2,has_touch=True,is_mobile=True).new_page()
    g.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',lambda r:r.fulfill(path='../node_modules/three/'+r.request.url.split('three@0.170.0/')[1],content_type='text/javascript',headers={'access-control-allow-origin':'*'}))
    g.route('http://x.test/**',lambda r:r.abort() if '/icon-' in r.request.url else r.fulfill(path='../../'+(r.request.url.split('test/')[1] or 'index.html')))
    g.route('http://x.test/js/layers/player.js',lambda r:r.fulfill(content_type='text/javascript',body=open('../../js/layers/player.js').read().replace('  spawn();\n\n  return','  spawn();\n  window.jumpTo=(x,z,a,q=0)=>{pos.x=x;pos.z=z;vel.set(0,0,0);yaw=a;pitch=q;changed=true;};\n\n  return')))
    g.goto('http://x.test/'); g.wait_for_function('window.world?.shared.room?.ready',timeout=60000); start(g)
    g.evaluate('jumpTo(0,.5,0,0)'); g.wait_for_timeout(500); touch(g,DOOR); g.wait_for_timeout(2500)
    g.evaluate(f"jumpTo({sys.argv[1] if len(sys.argv)>1 else '.16,1.15,.13,-.02'})"); g.wait_for_timeout(3500); g.add_style_tag(content='#finder,#zoom{display:none!important}'); g.wait_for_timeout(300)
    g.screenshot(path='out/icon.png'); b.close()
i=Image.open('out/icon.png').convert('RGB'); A='../../assets/'
def cut(x,y,w,size,name): i.crop([round(v*1024) for v in (x,y,x+w,y+w)]).resize((size,size),Image.LANCZOS).save(A+name,optimize=True)
cut(.11,.04,.78,512,'icon-512.png'); cut(.11,.04,.78,192,'icon-192.png')
cut(.15,.18,.7,512,'icon-maskable.png')          # أندرويد يقصها دائرة: الباب كله داخل المنطقة الأمينة
