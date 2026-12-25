"""جولة كاملة بمتصفح حقيقي: يمشي، يفتح الباب، يدخل، يدور بالغرفة، يطلع. الصور داخل out/"""
import os,math
HERE=os.path.dirname(os.path.abspath(__file__));os.chdir(HERE);os.makedirs('out',exist_ok=True)
from playwright.sync_api import sync_playwright
from PIL import Image
from touch import start,touch,DOOR,CLOSET,PLATE
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport={'width':390,'height':760},device_scale_factor=1,has_touch=True,is_mobile=True); g=c.new_page()
    g.on('console',lambda m:'Driver' in m.text or print(m.text)); g.on('pageerror',lambda e:print('ERR',e))
    def lib(r): r.fulfill(path='../node_modules/three/'+r.request.url.split('three@0.170.0/')[1],content_type='text/javascript',headers={'access-control-allow-origin':'*'})
    g.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',lib)
    def own(r): r.fulfill(path='../../'+(r.request.url.split('test/')[1] or 'index.html'))
    g.route('http://x.test/**',own)
    g.goto('http://x.test/'); g.wait_for_function('window.world||/ما اشتغل/.test(msg.textContent)',timeout=60000); g.wait_for_timeout(1500); g.screenshot(path='out/start.png'); start(g); g.wait_for_timeout(3000)
    print('ملء الشاشة',g.evaluate('!!document.fullscreenElement'),'الظاهر',g.evaluate("[...document.body.children].filter(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed'&&getComputedStyle(e).display!=='none').map(e=>e.id||e.tagName)"))
    P=lambda n:print(n,g.evaluate("[...world.camera.position.toArray().map(v=>+v.toFixed(3)),!!world.enclosure(),world.currentGravity()]"))
    S=lambda n:g.screenshot(path='out/'+n+'.png')
    P('spawn'); d=c.new_cdp_session(g)
    def face(yaw):
        g.wait_for_timeout(500);cur=g.evaluate("(()=>{const e=world.camera.rotation.clone();e.reorder('YXZ');return e.y})()")
        dx=(cur-yaw)/.005
        while abs(dx)>1:
            st=max(-250,min(250,dx)); x=195+130*(1 if st<0 else -.0)+ (60 if st>0 else 0); x=300 if st<0 else 200
            for t,xx in(('touchStart',x),('touchMove',x+st)): d.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':xx,'y':400}]})
            d.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); dx-=st; g.wait_for_timeout(400)
    def walk(cond,key='KeyW'):
        g.keyboard.down(key)
        try: g.wait_for_function(cond,timeout=60000)
        except Exception as e: print('timeout',cond)
        g.keyboard.up(key); g.wait_for_timeout(600)
    S('s1'); walk('world.camera.position.z<1.4'); S('s2')
    R=g.evaluate("""async()=>{const o=[];for(let i=0;i<40;i++){const c=world.camera;o.push([c.position.y.toFixed(4),c.rotation.z.toFixed(4)]);await new Promise(r=>setTimeout(r,60))}return o}"""); print('idle',R[0],R[20],R[39],g.evaluate("[document.querySelector('canvas').className,world.renderer.getPixelRatio()]"))
    x,z=g.evaluate("[world.camera.position.x,world.camera.position.z]"); face(math.atan2(x-.0,z-.75))
    walk("world.camera.position.z<.72"); P('front'); face(0); x=g.evaluate("world.camera.position.x"); abs(x)<.09 or walk("Math.abs(world.camera.position.x)<.09",'KeyA' if x>0 else 'KeyD'); P('centred')
    touch(g,DOOR); g.wait_for_timeout(700); S('s3'); g.wait_for_timeout(5000); S('s4')
    walk("world.camera.position.z<.02"); S('s5'); walk("world.camera.position.z<-.12"); P('in'); S('s6'); print('ratio still',g.evaluate('world.renderer.getPixelRatio()'))
    face(-.75); S('s7'); face(-1.5); S('s8'); face(-2.4);S('s9'); face(-3.14); S('s10'); face(1.2); S('s11')
    # رجوع من الجهة الثانية
    face(-3.14); walk("world.camera.position.z>.3"); P('out'); 
    g.evaluate("world.toggle('handcam')"); g.wait_for_timeout(1500); S('s1'); print('off roll',g.evaluate('world.camera.rotation.z')); g.evaluate("world.toggle('ground')"); g.evaluate("world.toggle('handcam')"); g.wait_for_timeout(2500); S('s2')
    b.close()
im=['s%d'%i for i in range(1,12)]
o=Image.new('RGB',(6*330,2*645))
for n,k in enumerate(im): o.paste(Image.open('out/'+k+'.png').resize((328,640)),(n%6*330,n//6*645))
o.save('out/all.png')
