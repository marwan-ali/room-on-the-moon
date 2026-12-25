"""جولة المصعد: يدخل الغرفة، يفتح الخزانة، يركب، ينزل، يصعد، يطلع. الصور داخل out/lift.png
الرقم = كم طابق ينزل (الأصل ٢: بطابق واحد يوصل قبل ما نلمس اللوحة بالطريق)."""
import os,re,sys,math
HERE=os.path.dirname(os.path.abspath(__file__));os.chdir(HERE);os.makedirs('out',exist_ok=True)
from playwright.sync_api import sync_playwright
from PIL import Image
from touch import start,touch,DOOR,CLOSET,PLATE
FLOORS=int(sys.argv[1]) if len(sys.argv)>1 else 2
shots=[];bad=[]
def check(ok,what):
    print('ok ' if ok else 'BAD',what); ok or bad.append(what)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport={'width':390,'height':760},device_scale_factor=1,has_touch=True,is_mobile=True); g=c.new_page(); g.set_default_timeout(5000)
    g.on('console',lambda m:'Driver' in m.text or print(m.text)); g.on('pageerror',lambda e:bad.append(str(e)) or print('ERR',e))
    def lib(r): r.fulfill(path='../node_modules/three/'+r.request.url.split('three@0.170.0/')[1],content_type='text/javascript',headers={'access-control-allow-origin':'*'})
    g.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',lib)
    g.route('http://x.test/**',lambda r:r.fulfill(path='../../'+(r.request.url.split('test/')[1] or 'index.html')))
    # عدد الطوابق يتغير بالملف نفسه: أول تحميل لازم يشتغل وحده، بلا إطفاء وتشغيل
    g.route('http://x.test/js/config.js',lambda r:r.fulfill(content_type='text/javascript',body=re.sub(r'floors: \d+',f'floors: {FLOORS}',open('../../js/config.js').read())))
    g.goto('http://x.test/'); g.wait_for_function('window.world?.shared.room?.ready||/ما اشتغل/.test(msg.textContent)',timeout=60000); start(g)
    g.evaluate("world.toggle('cinema')")          # السينما إلها فحصها (cinema.py)، وهنا نفحص المصعد وحده وجدار قاعه
    d=c.new_cdp_session(g); st=lambda:g.evaluate('world.shared.elevator.state')
    def S(n): g.screenshot(path=f'out/lift-{n}.png'); shots.append(n)
    def until(cond,t=60000):
        try: g.wait_for_function(cond,timeout=t); return True
        except Exception: print('timeout',cond,st()); bad.append(cond); return False
    def face(yaw):
        g.wait_for_timeout(250);cur=g.evaluate("(()=>{const e=world.camera.rotation.clone();e.reorder('YXZ');return e.y})()")
        dx=(math.remainder(cur-yaw,2*math.pi))/.005
        while abs(dx)>1:
            s=max(-90,min(90,dx))
            for t,q in(('touchStart',[{'x':295,'y':400}]),('touchMove',[{'x':295+s,'y':430}]),('touchMove',[{'x':295+s,'y':400}]),('touchEnd',[])): d.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':q})
            dx-=s
        g.wait_for_timeout(500)
    def go(x,z,near=.05):                       # يمشي إلى نقطة بمقياس العالم
        px,pz=g.evaluate('[world.camera.position.x,world.camera.position.z]'); face(math.atan2(px-x,pz-z)); g.keyboard.down('KeyW')
        dx,dz=x-px,z-pz; until(f'(world.camera.position.x-({x}))*({dx})+(world.camera.position.z-({z}))*({dz})>-{near*math.hypot(dx,dz)}',25000); g.keyboard.up('KeyW'); g.wait_for_timeout(300)
    k=.5/1.75
    go(0,.72); go(0,.5); touch(g,DOOR); g.wait_for_timeout(1800); go(0,-.3)
    go(1.6*k,-1.15*k); face(math.pi); S('closet')
    touch(g,CLOSET); g.wait_for_timeout(700); S('folding'); until('world.shared.elevator.state.doors>.35'); S('opening'); until('world.shared.elevator.state.doors===1'); S('open')
    check(not st()['sound']['playing'],'الموسيقى ساكتة قبل الركوب')
    go(1.65*k,.95*k); S('inside'); face(0); until('world.shared.elevator.state.riding'); S('closing')
    until('world.shared.elevator.state.speed>.5'); g.wait_for_timeout(1500); s=st(); print(s); check(s['sound']['playing'] and s['sound']['gain']>.3 and s['sound']['context']=='running','الموسيقى تشتغل بالنزول'); S('down'); print('رسم المقصورة',g.evaluate('({calls:world.renderer.info.render.calls,triangles:world.renderer.info.render.triangles})'))
    face(-.62); touch(g,PLATE); g.evaluate('world.camera.zoom=2.6;world.camera.updateProjectionMatrix()'); g.wait_for_timeout(900); S('plate'); g.evaluate('world.camera.zoom=1;world.camera.updateProjectionMatrix()'); face(1.57); S('left'); face(-1.2); S('paper'); face(3.14); S('back'); face(0)
    until('!world.shared.elevator.state.speed&&world.shared.elevator.state.doors===1',200000); S('bottom'); s=st(); check(s['travel']==FLOORS*3.4,'وصل للقاع')
    z0=s['z']; g.keyboard.down('KeyW'); g.wait_for_timeout(1500); g.keyboard.up('KeyW'); check(st()['z']>.3,'جدار البئر يمنع المرور')
    g.wait_for_timeout(300); go(1.65*k,1.1*k); face(-.62); touch(g,PLATE); until('world.shared.elevator.state.riding'); go(1.65*k,1.0*k) ; face(0)
    until('!world.shared.elevator.state.travel&&world.shared.elevator.state.doors===1',200000); S('top'); g.wait_for_timeout(2500)
    check(not st()['riding'],'ما يرجع ينزل وحده'); go(1.6*k,-1.1*k); g.wait_for_timeout(600); check(not st()['sound']['playing'],'الموسيقى توقف بالطلعة')
    face(math.pi); touch(g,CLOSET); until('world.shared.elevator.state.closet===0'); S('closed')
    g.evaluate("world.toggle('elevator')"); g.wait_for_timeout(500); g.evaluate("world.toggle('elevator')"); g.wait_for_timeout(500); check(st()['closet']==0,'إطفاء وتشغيل الطبقة')
    b.close()
o=Image.new('RGB',(7*330,-(-len(shots)//7)*645))
for n,q in enumerate(shots): o.paste(Image.open(f'out/lift-{q}.png').resize((328,640)),(n%7*330,n//7*645))
o.save('out/lift.png'); print(shots); print('FAILED' if bad else 'PASSED',bad); sys.exit(bool(bad))
