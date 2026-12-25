"""جولة المحطة. الصور داخل out/station.png
بلا رقم: من القاعة، الباب، العبور، القطار يروح، الحذف، البوابات، الدرج، والرجوع المحفوظ.
look = يبدي بالمحطة مباشرة ويصور زواياها بس (أسرع)."""
import os,re,sys,math
HERE=os.path.dirname(os.path.abspath(__file__));os.chdir(HERE);os.makedirs('out',exist_ok=True)
from playwright.sync_api import sync_playwright
from PIL import Image
from touch import start
LOOK='look' in sys.argv; shots=[];bad=[]; k=.5/1.75
def check(ok,what):
    print('ok ' if ok else 'BAD',what,flush=True); ok or bad.append(what)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport={'width':390,'height':760},device_scale_factor=1,has_touch=True,is_mobile=True); g=c.new_page(); g.set_default_timeout(20000)
    g.on('console',lambda m:'Driver' in m.text or print(m.text)); g.on('pageerror',lambda e:bad.append(str(e)) or print('ERR',e))
    c.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',lambda r:r.fulfill(path='../node_modules/three/'+r.request.url.split('three@0.170.0/')[1],content_type='text/javascript',headers={'access-control-allow-origin':'*'}))
    asked=[]
    c.route('http://x.test/**',lambda r:asked.append(r.request.url) or r.fulfill(path='../../'+(r.request.url.split('test/')[1] or 'index.html')))
    js='../../js/'
    c.route('http://x.test/js/layers/player.js',lambda r:r.fulfill(content_type='text/javascript',body=open(js+'layers/player.js').read().replace('  spawn();\n\n  return','  spawn();\n  window.jumpTo=(x,z,a,q=0)=>{pos.x=x;pos.z=z;pos.y=Math.max(pos.y,world.floorAt(x,z));vel.set(0,0,0);yaw=a;pitch=q;changed=true;};\n\n  return')))
    c.route('http://x.test/js/config.js',lambda r:r.fulfill(content_type='text/javascript',body=re.sub(r'floors: \d+','floors: 1',open(js+'config.js').read())))
    st=lambda:g.evaluate('world.shared.station.state')
    def S(n): g.screenshot(path=f'out/station-{n}.png'); shots.append(n)
    def until(cond,t=60000):
        try: g.wait_for_function(cond,timeout=t); return True
        except Exception: print('timeout',cond,st()); bad.append(cond); return False
    # النقل بمحاور المحطة: الجذر يعرف مكانه ودورانه
    def jump(x,z,a=0,q=0): g.evaluate("([x,z,a,q])=>{const r=world.shared.station.root,v=world.camera.position.clone().set(x,0,z).applyMatrix4(r.matrixWorld);jumpTo(v.x,v.z,a+r.rotation.y,q)}",[x,z,a,q])
    E=-math.pi/2; W=math.pi/2; info=lambda:g.evaluate('({calls:world.renderer.info.render.calls,triangles:world.renderer.info.render.triangles,textures:world.renderer.info.memory.textures,geometries:world.renderer.info.memory.geometries})')
    VIEWS=dict(a=(1.0,.3,E),b=(1.2,-9,math.pi+.35),c=(1.2,9,.3),d=(3.4,2.2,E-.25,-.05),e=(8.2,-1.4,E+.35),f=(7.9,2.4,E-1.0),g=(9.9,4.6,math.pi,.35),h=(2.6,10.5,E+.55),i=(3.0,-9.6,E+.45,-.1),j=(2.2,14.5,math.pi),k=(1.0,-3,W+.4),l=(8.6,0,W),m=(5.6,-.75,E,-.2))
    if LOOK:
        g.add_init_script("localStorage.setItem('room-on-the-moon.stage','station')"); g.goto('http://x.test/'); g.wait_for_function('window.world?.shared.station?.state.inside',timeout=60000); start(g); g.wait_for_timeout(700)
        want=[v for v in sys.argv[1:] if v!='look']
        for n,v in VIEWS.items():
            if want and n not in want: continue
            jump(*v); g.wait_for_timeout(900); S(n)
        if not want or 'top' in want: jump(10.5,16.4,math.pi,.0); g.wait_for_timeout(1000); S('top'); jump(10.5,12,0,-.35); g.wait_for_timeout(900); S('down')
        print(info())
    else:
        from touch import touch,DOOR,CLOSET
        room=lambda x,z,a=0,q=0:g.evaluate(f'jumpTo({x*k},{z*k},{a},{q})')
        g.goto('http://x.test/'); g.wait_for_function('window.world?.shared.room?.ready',timeout=60000); start(g)
        room(0,1.6); g.wait_for_timeout(300); touch(g,DOOR); g.wait_for_timeout(1500); room(0,.4); g.wait_for_timeout(200); g.keyboard.down('KeyW'); until('world.shared.room.inside',20000); g.keyboard.up('KeyW')
        room(1.6,-.9,math.pi); g.wait_for_timeout(500); touch(g,CLOSET); until('world.shared.elevator.state.doors===1'); room(1.65,.95)
        until('world.shared.elevator.state.landed&&world.shared.elevator.state.doors===1',120000)
        T=[0,1,-1,-1,1,1,-1]; halls=[]; h=0; x,z=1.65,-1.6
        for i,t in enumerate(T):
            if i: x-=round(math.sin(h))*14; z-=round(math.cos(h))*14
            h-=t*math.pi/2; halls.append((x,z,h))
        def out(i,lx,lz): X,Z,H=halls[i]; C,N=round(math.cos(H)),round(math.sin(H)); return X+lx*C+lz*N,Z-lx*N+lz*C
        for i in range(7): room(*out(i,0,0),halls[i][2]); until(f"world.shared.cinema.state.at==={i}&&world.shared.cinema.state.states[{i}]==='ready'"); g.wait_for_timeout(500)
        H=halls[6][2]; until("world.shared.station.state.state==='ready'"); check(True,'المحطة تحملت وهو بالقاعة')
        room(*out(6,-1.5,-13.3),H+math.pi/2,.05); g.wait_for_timeout(1500); S('1door')
        before=info(); heap=lambda:g.evaluate('performance.memory?.usedJSHeapSize/1e6|0')
        def tap(x,y,z):                          # لمسة على نقطة بمحاور القاعة
            X,Z=out(6,x,z); v=g.evaluate("([x,y,z])=>{const c=world.camera;c.updateMatrixWorld();const v=c.position.clone().set(x,y,z).project(c);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]}",[X*k,y*k,Z*k]); g.touchscreen.tap(*v)
        g.keyboard.down('KeyW'); g.wait_for_timeout(2600); g.keyboard.up('KeyW'); check(not st()['inside'],'الباب المسدود يمنع'); room(*out(6,-2.6,-13.3),H+math.pi/2)
        g.wait_for_timeout(600); tap(-5.15,1.1,-13.4); until('world.shared.station.state.swing>.4'); S('2opening'); until('world.shared.station.state.swing===1'); g.wait_for_timeout(900); S('3open')
        g.keyboard.down('KeyW'); until('world.shared.station.state.inside',30000); S('4in'); until('world.shared.station.state.x>.9',20000); g.keyboard.up('KeyW'); g.wait_for_timeout(900); S('5station'); g.wait_for_timeout(2500)
        check(st()['phase']=='wait','القطار ينتظر لحد ما يستدير'); jump(1.0,.0,W); g.wait_for_timeout(350); S('5car')
        jump(3.2,.6,W+.12); g.wait_for_timeout(500); S('6train'); until("world.shared.station.state.phase==='shut'",30000); g.wait_for_timeout(700); S('7shut'); until("world.shared.station.state.phase==='go'"); print(info())
        until('world.shared.station.state.travel>9'); S('8go'); until('world.shared.station.state.travel>30'); S('9fast'); jump(1.0,.6,.22); until('world.shared.station.state.travel>58'); S('9tail'); until('world.shared.station.state.travel>78'); S('9tail2')
        until("world.shared.station.state.phase==='gone'"); g.wait_for_timeout(800); after=info(); print('قبل',before,'بعد',after,'كومة',heap()); S('9gone')
        check(after['textures']<before['textures']-20 and after['geometries']<before['geometries'],'العالم القديم انحذف'); check(g.evaluate("!world.shared.room&&!world.shared.elevator&&!world.shared.cinema&&!world.isEnabled('moon')"),'الطبقات القديمة راحت')
        jump(1.2,0,W); g.keyboard.down('KeyW'); g.wait_for_timeout(2500); g.keyboard.up('KeyW'); s=st(); check(s['x']>.4 and abs(s['y']-1.63)<.2,'ما يوگع بالسكة')
        # من البوابة للدرج ولباب الشارع، مشي
        def walk(points):
            g.keyboard.down('KeyW')
            for X,Z in points:
                for _ in range(260):
                    s=st(); d=math.hypot(X-s['x'],Z-s['z'])
                    if d<.3: break
                    a=math.atan2(s['x']-X,s['z']-Z); g.evaluate("([a])=>{const c=world.camera.position;jumpTo(c.x,c.z,a+world.shared.station.root.rotation.y)}",[a]); g.wait_for_timeout(110)
                else: bad.append(f'علگ قبل {X},{Z}'); print('علگ',s); break
            g.keyboard.up('KeyW')
        walk([(5.6,-.8),(7.4,-.8)]); check(st()['x']>7,'عبر البوابة'); walk([(9.3,4.4),(9.3,9.9),(9.3,15.6)]); s=st(); check(s['y']>6.2,'صعد الدرج'); S('9street'); g.keyboard.down('KeyW'); jump(9.4,16.6,math.pi); g.wait_for_timeout(1500); g.keyboard.up('KeyW'); check(st()['z']<17.3,'باب الشارع مسدود'); print(st())
        # يسد اللعبة ويفتحها: يرجع للمحطة بلا ما يحمل القمر
        asked.clear(); g.reload(); g.wait_for_function('window.world?.shared.station?.state.inside',timeout=60000); g.wait_for_timeout(500); S('9again'); check(not any('moon-' in u or 'room' in u.split('/')[-1] for u in asked),'الرجوع ما يحمل المرحلة الأولى'); check(g.is_visible('#again'),'زر من البداية')
        g.tap('#again'); g.wait_for_function('window.world?.shared.room?.ready',timeout=60000); check(not g.is_visible('#again'),'من البداية يرجع للقمر')
    b.close()
w,h=330,643; im=[Image.open(f'out/station-{n}.png').resize((w,h)) for n in shots]; cols=7; o=Image.new('RGB',(cols*(w+2),-(-len(im)//cols)*(h+2)))
for n,q in enumerate(im): o.paste(q,(n%cols*(w+2),n//cols*(h+2)))
o.save('out/station.png'); print(shots); print('FAILED' if bad else 'PASSED',bad)
sys.exit(1 if bad else 0)
