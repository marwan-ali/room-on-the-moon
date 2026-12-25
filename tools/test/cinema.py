"""جولة السينما: من المصعد إلى القاعة مشياً، وصورة من كل عقد. الصور داخل out/cinema.png
رقم من ٠ إلى ٦ = ينقل اللاعب مباشرة إلى ذاك الممر ويصوره بس (أسرع).
slow = نت موبايل مقطوع: القاعة ما توصل، فلازم ستارة مو سواد، وترتفع من يرجع النت."""
import os,re,sys,math
HERE=os.path.dirname(os.path.abspath(__file__));os.chdir(HERE);os.makedirs('out',exist_ok=True)
from playwright.sync_api import sync_playwright
from PIL import Image
from touch import start,touch,DOOR,CLOSET,PLATE
SLOW='slow' in sys.argv; ONLY=[int(a) for a in sys.argv[1:] if a!='slow']
shots=[];bad=[]
def check(ok,what):
    print('ok ' if ok else 'BAD',what,flush=True); ok or bad.append(what)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport={'width':390,'height':760},device_scale_factor=1,has_touch=True,is_mobile=True); g=c.new_page(); g.set_default_timeout(8000)
    g.on('console',lambda m:'Driver' in m.text or print(m.text)); g.on('pageerror',lambda e:bad.append(str(e)) or print('ERR',e))
    g.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',lambda r:r.fulfill(path='../node_modules/three/'+r.request.url.split('three@0.170.0/')[1],content_type='text/javascript',headers={'access-control-allow-origin':'*'}))
    g.route('http://x.test/**',lambda r:r.fulfill(path='../../'+(r.request.url.split('test/')[1] or 'index.html')))
    # طابق واحد، ومصعد أسرع؛ ومفتاح للفحص ينقل اللاعب
    g.route('http://x.test/js/config.js',lambda r:r.fulfill(content_type='text/javascript',body=re.sub(r'floors: \d+','floors: 1',open('../../js/config.js').read())))
    g.route('http://x.test/js/layers/player.js',lambda r:r.fulfill(content_type='text/javascript',body=open('../../js/layers/player.js').read().replace('  spawn();\n\n  return','  spawn();\n  window.jumpTo=(x,z,a,q=0)=>{pos.x=x;pos.z=z;vel.set(0,0,0);yaw=a;pitch=q;changed=true;};\n\n  return')))
    g.goto('http://x.test/'); g.wait_for_function('window.world?.shared.room?.ready',timeout=60000); start(g)
    k=.5/1.75; st=lambda:g.evaluate('world.shared.cinema.state')
    def S(n): g.screenshot(path=f'out/cinema-{n}.png'); shots.append(n)
    def until(cond,t=60000):
        try: g.wait_for_function(cond,timeout=t); return True
        except Exception: print('timeout',cond,st(),g.evaluate('world.shared.elevator.state')); bad.append(cond); return False
    def jump(x,z,a=0,q=0): g.evaluate(f'jumpTo({x*k},{z*k},{a},{q})')
    jump(0,1.6); g.wait_for_timeout(300); touch(g,DOOR); g.wait_for_timeout(1600)
    jump(0,.4); g.wait_for_timeout(200); g.keyboard.down('KeyW'); until('world.shared.room.inside',20000); g.keyboard.up('KeyW')
    jump(1.6,-.9,math.pi); g.wait_for_timeout(500); touch(g,CLOSET); until('world.shared.elevator.state.doors===1'); jump(1.65,.95); g.wait_for_timeout(300)
    until('world.shared.elevator.state.travel>2.3',120000); S('arriving')
    until('world.shared.elevator.state.landed&&world.shared.elevator.state.doors===1',120000); S('landed'); check(st()['states'][0]=='ready','أول ممر جاهز')
    T=[0,1,-1,-1,1,1,-1]; halls=[]; h=0; x,z=1.65,-1.6
    for i,t in enumerate(T):
        if i: x-=round(math.sin(h))*14; z-=round(math.cos(h))*14
        h-=t*math.pi/2; halls.append((x,z,h))
    out=lambda i,lx,lz:(halls[i][0]+lx*round(math.cos(halls[i][2]))+lz*round(math.sin(halls[i][2])),halls[i][1]-lx*round(math.sin(halls[i][2]))+lz*round(math.cos(halls[i][2])))
    def ready(i): until(f"world.shared.cinema.state.at==={i}&&world.shared.cinema.state.states[{i}]==='ready'"+(f"&&world.shared.cinema.state.states[{i+1}]==='ready'" if i<6 else '')); g.wait_for_timeout(900)
    def view(i,name,lx,lz,a=0,q=0): jump(*out(i,lx,lz),halls[i][2]+a,q); g.wait_for_timeout(1000); S(f'{i}{name}')
    def film(i):                                # صور الممر من نقاط ثابتة
        if i<6:
            view(i,'a',0,1.1); print(i,g.evaluate('({calls:world.renderer.info.render.calls,triangles:world.renderer.info.render.triangles})'))
            view(i,'b',.5,-3,.75); view(i,'c',-.6,-6.2,-.8); view(i,'d',.2,-7,0,-.35); view(i,'e',0,-11,0)
        else:
            view(6,'a',0,1.1); view(6,'b',0,-1.0); until('world.shared.cinema.state.swing===1',20000); S('6c'); view(6,'d',0,-2.6,0,.1); g.wait_for_timeout(6500); view(6,'e',.6,-7,0,.2); view(6,'f',0,-12,math.pi,.12)
    if SLOW:
        held=[]; g.route(re.compile(r'cinema/6\.json'),lambda r:held.append(r))   # تعلگ لحد ما نطلقها
        for i in range(6): jump(*out(i,0,0),halls[i][2]); until(f"world.shared.cinema.state.at==={i}&&world.shared.cinema.state.states[{i}]==='ready'"); g.wait_for_timeout(500)
        jump(*out(5,0,-8),halls[5][2]); g.wait_for_timeout(1500); S('slow-shut'); check(st()['drape']==0 and st()['states'][6]!='ready','الستارة تسد مكان القاعة'); check(bool(held),'القاعة معلگة فعلاً')
        g.keyboard.down('KeyW'); g.wait_for_timeout(5000); g.keyboard.up('KeyW'); check(st()['at']==5,'ما يعبر الستارة'); S('slow-near')
        g.unroute(re.compile(r'cinema/6\.json')); [r.continue_() for r in held]; until('world.shared.cinema.state.drape>0&&world.shared.cinema.state.drape<1'); S('slow-rise'); until('world.shared.cinema.state.drape===1'); jump(*out(5,0,-8),halls[5][2]); g.wait_for_timeout(800); S('slow-open')
    elif ONLY:
        for i in range(max(ONLY)+1): jump(*out(i,0,0),halls[i][2]); ready(i); i in ONLY and film(i)
    else:                                      # مشي حقيقي: كل ممر من أوله إلى مربع الي بعده
        d=c.new_cdp_session(g); g.keyboard.down('KeyW')
        for i in range(7):
            until(f'world.shared.cinema.state.at==={i}',30000)
            while True:                        # يمشي على خط النص: يتوجه دائماً لنقطة قدامه بمتر ونص
                s=st(); X,Z,H=halls[i]; c,n=round(math.cos(H)),round(math.sin(H)); lz=(s['x']-X)*n+(s['z']-Z)*c
                if lz<(-13.4 if i<6 else -12.5): break
                gx,gz=out(i,0,lz-1.5); g.evaluate(f"jumpTo(world.camera.position.x,world.camera.position.z,{math.atan2(s['x']-gx,s['z']-gz)})")
                g.wait_for_timeout(120)
                if g.evaluate('performance.now()')>420000: bad.append(f'علگ بالممر {i}'); print('علگ',i,s); break
            print('عبر',i,st()['states'],flush=True)
            if i==3: S('walk3')
        g.keyboard.up('KeyW'); check(st()['at']==6,'وصل القاعة مشياً'); S('hall'); check(g.evaluate('world.shared.elevator.state.doors===0'),'المصعد انسد وراه')
        for i in range(5,-1,-1): jump(*out(i,0,0)); ready(i)
        jump(1.65,-2.2,math.pi); until('world.shared.elevator.state.doors===1'); S('back'); g.keyboard.down('KeyW'); until('world.shared.elevator.state.z>.8',20000); g.keyboard.up('KeyW')
        until('world.shared.elevator.state.riding'); until('!world.shared.elevator.state.travel&&world.shared.elevator.state.doors===1',120000); g.wait_for_timeout(400); S('room'); check(st()['at']==-1 and not g.evaluate('world.shared.age||world.shared.film.active'),'رجع للغرفة وكاميرا ٢٠٠٨')
    b.close()
name='cinema-slow' if SLOW else 'cinema' if not ONLY else 'cinema-'+''.join(map(str,ONLY))
o=Image.new('RGB',(min(6,len(shots))*330,-(-len(shots)//6)*645))
for n,q in enumerate(shots): o.paste(Image.open(f'out/cinema-{q}.png').convert('RGB').resize((328,640)),(n%6*330,n//6*645))
o.save(f'out/{name}.png'); print(shots); print('FAILED' if bad else 'PASSED',bad); sys.exit(bool(bad))
