"""جولة المدرسة. الصور داخل out/school.png
بلا كلمة: من نص الدرج، الباب، الممر، الصفين، الشبكة تنشال، غرفة الرياضة، الجنط، والرجوع المحفوظ.
look = زوايا المدرسة بس. وأسماء زوايا بعدها = هي وحدها. up = الدرج كامل مشي (دقيقة). wall = يعبر الباب ويحك بالحيطان بكل اتجاه، وما لازم يطلع منها."""
import os,re,sys,math
HERE=os.path.dirname(os.path.abspath(__file__));os.chdir(HERE);os.makedirs('out',exist_ok=True)
from playwright.sync_api import sync_playwright
from PIL import Image
from touch import start
MODE='look' if 'look' in sys.argv else 'up' if 'up' in sys.argv else 'wall' if 'wall' in sys.argv else 'full'; shots=[];bad=[]
def check(ok,what):
    print('ok ' if ok else 'BAD',what,flush=True); ok or bad.append(what)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    c=b.new_context(viewport={'width':390,'height':760},device_scale_factor=1,has_touch=True,is_mobile=True); g=c.new_page(); g.set_default_timeout(20000)
    g.on('console',lambda m:'Driver' in m.text or print(m.text)); g.on('pageerror',lambda e:bad.append(str(e)) or print('ERR',e))
    c.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',lambda r:r.fulfill(path='../node_modules/three/'+r.request.url.split('three@0.170.0/')[1],content_type='text/javascript',headers={'access-control-allow-origin':'*'}))
    asked=[]; js='../../js/'
    c.route('http://x.test/**',lambda r:asked.append(r.request.url) or (lambda f:r.fulfill(path=f) if os.path.isfile(f) else print('ناقص',f) or r.abort())('../../'+(r.request.url.split('test/')[1] or 'index.html')))
    c.route('http://x.test/js/layers/player.js',lambda r:r.fulfill(content_type='text/javascript',body=open(js+'layers/player.js').read().replace('  spawn();\n\n  return','  spawn();\n  window.jumpTo=(x,z,a,q=0)=>{pos.x=x;pos.z=z;pos.y=Math.max(pos.y-.2,world.floorAt(x,z));vel.set(0,0,0);yaw=a;pitch=q;changed=true;};\n\n  return')))
    st=lambda w='school':g.evaluate(f'world.shared.{w}?.state')
    def S(n): g.screenshot(path=f'out/school-{n}.png'); shots.append(n)
    def until(cond,t=60000):
        try: g.wait_for_function(cond,timeout=t); return True
        except Exception: print('timeout',cond,st(),st('station')); bad.append(cond); return False
    def jump(x,z,a=0,q=0,w='school'): g.evaluate("([x,z,a,q,w])=>{const r=world.shared[w].root,v=world.camera.position.clone().set(x,0,z).applyMatrix4(r.matrixWorld);jumpTo(v.x,v.z,a+r.rotation.y,q)}",[x,z,a,q,w])
    def tap(x,y,z,w='school'): v=g.evaluate("([x,y,z,w])=>{const c=world.camera;c.updateMatrixWorld();const v=c.position.clone().set(x,y,z).applyMatrix4(world.shared[w].root.matrixWorld).project(c);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]}",[x,y,z,w]); g.touchscreen.tap(*v)
    def walk(points,w='school'):
        g.wait_for_timeout(250)                  # الكاميرا توصل للمكان الجديد بعد إطار
        g.keyboard.down('KeyW')
        for X,Z in points:
            for _ in range(500):
                s=st(w); d=math.hypot(X-s['x'],Z-s['z'])
                if d<.35: break
                g.evaluate("([a,w])=>{const c=world.camera.position;jumpTo(c.x,c.z,a+world.shared[w].root.rotation.y)}",[math.atan2(s['x']-X,s['z']-Z),w]); g.wait_for_timeout(100)
            else: bad.append(f'علگ قبل {X},{Z}'); print('علگ',s); break
        g.keyboard.up('KeyW')
    E=-math.pi/2; W=math.pi/2; info=lambda:g.evaluate('({calls:world.renderer.info.render.calls,triangles:world.renderer.info.render.triangles,textures:world.renderer.info.memory.textures,geometries:world.renderer.info.memory.geometries})')
    VIEWS=dict(a=(-1.4,2.2,E),b=(0,6.6,0),c=(0,2,math.pi),d=(0,-1.6,0),e=(-13.5,-8,0),f=(13.3,-9,.35),g=(6,-30,E+2.6),h=(0,-37.5,math.pi),i=(-9,-24,E-.35),j=(1.9,4.9,W+.25),k=(-1.2,3.9,E),
        l=(17.2,-16.2,math.pi+.2,-.05),m=(18.2,-11.9,.1,-.08),n=(-18.2,-23.6,math.pi),o=(-17.4,-19.2,.4,-.1),p=(-17,-33,-.0+.5,-.12),q=(-19.8,-37.4,math.pi-.55,-.12),r=(13.4,-19.5,-2.2),s=(0,-9.5,0,-.12),t=(5.6,-20,W,-.15),u=(-13.6,-36,E,-.05),v=(1.2,-13.9,.25,-.5))
    seed=lambda v:g.evaluate(f"localStorage.setItem('room-on-the-moon.stage','{v}')")
    if MODE=='look':
        c.add_init_script("localStorage.setItem('room-on-the-moon.stage','school')"); g.goto('http://x.test/'); g.wait_for_function('window.world?.shared.school?.state.inside',timeout=60000); start(g); g.wait_for_timeout(500)
        want=[v for v in sys.argv[1:] if v!='look']
        for n,v in VIEWS.items():
            if want and n not in want: continue
            if n=='p': g.evaluate('world.shared.school.set(1)')
            if n in 'stuv' : g.evaluate('world.shared.school.set(2)')
            jump(*v); g.wait_for_timeout(1500 if n in 'lmnopq' else 700); S(n)
        print(info())
    else:
        g.route('http://x.test/seed',lambda r:r.fulfill(body='<html></html>',content_type='text/html')); g.goto('http://x.test/seed'); seed('station')
        g.goto('http://x.test/'); g.wait_for_function('window.world?.shared.station?.state.inside',timeout=60000); start(g); X=9.35
        n,Z0,L,U,R=26,11.36,6.096,2.4384,2.45; top=Z0+n*L
        if MODE=='up':
            import time
            jump(X,5,math.pi,.3,'station'); g.wait_for_timeout(500); S('up0'); t=time.time(); g.evaluate('window.t0=performance.now()'); walk([(X,Z0+12*L+.5)],'station'); S('up1'); g.keyboard.down('KeyW'); g.keyboard.up('KeyW'); walk([(X,top+.9)],'station'); print('الدرج مشي',round(time.time()-t),'ث (بهالجهاز البطيء)'); s=st('station'); check(abs(s['y']-1.63-s['top'])<.25,'وصل فوگ'); S('up2')
        elif MODE=='wall':
            jump(9.9,top+.5,math.pi,0,'station'); until("world.shared.school.state.state==='ready'"); g.wait_for_timeout(500); tap(9.9,st('station')['top']+1.1,top+1.95,'station'); until('world.shared.school.state.swing===1')
            g.keyboard.down('KeyW'); until('world.shared.school.state.inside',20000); g.keyboard.up('KeyW'); trail=[]
            for keys in ('D','A','A','D','WD','SA','SD','WA','S','SD','SA','WD','WA','D','A'):
                for k in keys: g.keyboard.down('Key'+k)
                for _ in range(7): g.wait_for_timeout(100); q=st(); trail.append((round(q['x'],2),round(q['z'],2)))
                for k in keys: g.keyboard.up('Key'+k)
            out=[t for t in trail if t[1]>7.6 or t[1]>0 and abs(t[0])>2.5]; print(trail[::5]); check(not out,f'ما يطلع من الحيطان {out[:3]}'); S('wall')
        else:
            jump(X,Z0+8*L+5.2,math.pi,.3,'station'); g.wait_for_timeout(900); S('01stairs'); jump(X,Z0+8*L+5.2,0,-.45,'station'); g.wait_for_timeout(500); S('02down')
            until("world.shared.school.state.state==='ready'"); check(True,'المدرسة تحملت وهو يصعد'); jump(X+.2,top-9,math.pi,.35,'station'); g.wait_for_timeout(800); S('03near')
            walk([(9.9,top+.35)],'station'); jump(9.9,top+.35,math.pi,-.05,'station'); g.wait_for_timeout(700); S('04door'); g.keyboard.down('KeyW'); g.wait_for_timeout(1500); g.keyboard.up('KeyW'); check(st('station')['inside'],'الباب مسدود لحد ما ينلمس'); jump(9.9,top+.5,math.pi,-.05,'station'); g.wait_for_timeout(300)
            tap(9.9,st('station')['top']+1.1,top+1.95,'station'); until('world.shared.school.state.swing>.45'); S('05open'); until('world.shared.school.state.swing===1'); g.wait_for_timeout(500); S('06through'); q=Image.open('out/school-06through.png').convert('RGB').crop((120,250,270,600)); check(len(q.getcolors(99999))>4000 and sum(q.resize((1,1)).getpixel((0,0)))<690,'المدرسة تبين من فتحة الباب'); before=info()
            g.keyboard.down('KeyW'); until('world.shared.school.state.inside',20000); S('07in'); until('world.shared.school.state.x>-1.75',20000); g.keyboard.up('KeyW'); jump(-1.6,2.2,W+.3); g.wait_for_timeout(400); S('08back')
            walk([(0,2.6)]); jump(0,2.6,W); until('world.shared.school.state.swing===0',20000); g.wait_for_timeout(600); S('09shut'); after=info(); print('قبل',before,'بعد',after); check(not g.evaluate('!!world.shared.station'),'المحطة انحذفت'); check(after['geometries']<before['geometries'] and after['textures']<before['textures'],'الذاكرة خفت')
            g.keyboard.down('KeyW'); g.wait_for_timeout(2000); g.keyboard.up('KeyW'); check(st()['x']>-2.5,'ماكو رجعة'); tap(-2.6,1.1,2.2)
            g.evaluate('world.shared.school.laugh()'); g.wait_for_timeout(400); print(st())
            jump(11.6,-1.5,0); walk([(13.5,-3.2),(13.5,-10.95),(15.6,-10.95),(16.4,-11.2)]); check(st()['room']=='a','دخل الصف الأول'); jump(17.4,-15.8,math.pi+.2); g.wait_for_timeout(1900); S('10class'); check(st()['act']==0,'الشبكة باقية'); jump(16.4,-11.0,W); walk([(13.5,-10.95)]); check(st()['room'] is None,'طلع من الصف'); jump(11,-22,1.0); g.wait_for_timeout(900); S('11net')
            jump(-13.5,-17.95,W); walk([(-15.6,-17.95),(-16.4,-18.2)]); check(st()['room']=='b','دخل الصف الثاني'); jump(-18,-22.5,math.pi); until("world.shared.school.state.act===1",20000); g.wait_for_timeout(900); S('12thursday'); jump(-16.4,-18.0,E); walk([(-13.5,-17.95)]); jump(-11,-22,-1.0); g.wait_for_timeout(900); S('13gone')
            jump(-13.5,-31.95,W); walk([(-15.6,-31.95),(-16.4,-32.2)]); check(st()['room']=='gym','دخل غرفة الرياضة'); jump(-17,-33,W); g.wait_for_timeout(1500); S('14gym'); until('world.shared.school.state.rang',20000); check(st()['act']==1,'الجرس قبل الجنط'); until('world.shared.school.state.act===2',20000); jump(-16.4,-32.0,E); walk([(-13.5,-31.95)]); jump(-12.6,-26,-.95); g.wait_for_timeout(900); S('15bags'); jump(0,-8.8,0,-.12); g.wait_for_timeout(900); S('16rows')
            asked.clear(); g.reload(); g.wait_for_function('window.world?.shared.school?.state.inside',timeout=60000); g.wait_for_timeout(500); S('17again'); check(not any('station/' in u and 'paint' not in u or 'moon-' in u for u in asked if '/assets/' in u),'الرجوع ما يحمل المراحل القديمة'); check(g.is_visible('#again'),'زر من البداية')
    b.close()
w,h=330,643; im=[Image.open(f'out/school-{n}.png').resize((w,h)) for n in shots]; cols=6; o=Image.new('RGB',(cols*(w+2),-(-len(im)//cols)*(h+2)))
for n,q in enumerate(im): o.paste(q,(n%cols*(w+2),n//cols*(h+2)))
o.save('out/school.png'); print(shots); print('FAILED' if bad else 'PASSED',bad)
sys.exit(1 if bad else 0)
