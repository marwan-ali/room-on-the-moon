"""كاشف الفراغات: يلف كل مكان ينوصله مشي بالمدرسة، ويعدّ البكسلات الي يبين منها ظهر حائط أو أرض ناقصة.
يبدّل الخامات: الوجه أسود، الظهر أحمر، والسما تحت الأفق أزرق. أسوأ اللقطات بألوانها الحقيقية داخل out/holes.png
الرقم = المسافة بين النقاط (٣). MASK=1 يصور القناع نفسه."""
import os,sys,math,json,collections,base64,io
HERE=os.path.dirname(os.path.abspath(__file__));os.chdir(HERE);os.makedirs('out',exist_ok=True)
from playwright.sync_api import sync_playwright
from PIL import Image
STEP=float(sys.argv[1]) if len(sys.argv)>1 else 3.0
d=json.load(open('../../assets/school/school.json')); r=.2275; g=.1; dx,_,dz=d['door']
B=[b for b in d['solids'] if b[3]>.6 and b[2]<1.6]; free=lambda x,z:not any(b[0]-r<x<b[1]+r and b[4]-r<z<b[5]+r for b in B)
seen={(-14,22)};q=collections.deque(seen)
while q:
    i,j=q.popleft()
    for n in((i+1,j),(i-1,j),(i,j+1),(i,j-1)):
        if n not in seen and abs(n[0])<400 and abs(n[1])<700 and free(n[0]*g,n[1]*g): seen.add(n);q.append(n)
n=round(STEP/g); spots=[(i*g,j*g) for i,j in seen if i%n==0 and j%n==0]
near=[p for p in seen if not all((p[0]+a,p[1]+b) in seen for a,b in((3,0),(-3,0),(0,3),(0,-3)))]   # يم الحيطان، لأن الشگوگ تبين من قريب
got=set()
for i,j in sorted(near):
    k=(round(i*g/STEP),round(j*g/STEP),(i+3,j) in seen,(i,j+3) in seen)
    if k not in got: got.add(k); spots.append((i*g,j*g))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport={'width':320,'height':180}); c.add_init_script("localStorage.setItem('room-on-the-moon.stage','school')"); w=c.new_page(); w.on('pageerror',lambda e:print('ERR',e))
    c.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',lambda r:r.fulfill(path='../node_modules/three/'+r.request.url.split('three@0.170.0/')[1],content_type='text/javascript',headers={'access-control-allow-origin':'*'}))
    c.route('http://x.test/**',lambda r:(lambda f:r.fulfill(path=f) if os.path.isfile(f) else r.abort())('../../'+(r.request.url.split('test/')[1] or 'index.html')))
    w.goto('http://x.test/'); w.wait_for_function('window.world?.shared.school?.state.inside',timeout=60000)
    res=w.evaluate("""async ([spots,drop,MASK])=>{
      const T=await import('three'),R=world.renderer,root=world.shared.school.root,scene=root.parent,W=192,H=108; R.setAnimationLoop(null);
      const cam=new T.PerspectiveCamera(75,W/H,.01,300),rt=new T.WebGLRenderTarget(W,H,{colorSpace:T.SRGBColorSpace}),px=new Uint8Array(W*H*4),out=[];
      const flat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'void main(){gl_FragDepth=gl_FragCoord.z+(gl_FrontFacing?0.:2e-6);gl_FragColor=vec4(gl_FrontFacing?0.:1.,0.,0.,1.);}'});
      const sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;void main(){gl_FragColor=vec4(0.,0.,v.y<-.5?1.:0.,1.);}'});
      const all=[];root.traverse(m=>{if(m.isMesh)all.push([m,m.material])});
      const swap=on=>all.forEach(([m,mat])=>{if(m.geometry.type==='PlaneGeometry'&&m.material.transparent!==undefined&&m.material.alphaToCoverage)m.visible=!on;m.material=!on?mat:m.renderOrder===-1?sky:mat===undefined?mat:(Array.isArray(mat)?mat.map(()=>flat):flat)});
      const s=root.scale.x,eye=(x,z)=>cam.position.set(x+.037,((Math.abs(x)<12&&z<-3)||z<-38.5?-drop:0)+1.63,z+.029).applyMatrix4(root.matrixWorld);
      R.setRenderTarget(rt);swap(true);
      for(const [x,z] of spots)for(let k=0;k<8;k++)for(const pitch of [0,-.6,.5]){ if(pitch&&k%2)continue;
        eye(x,z);cam.rotation.set(pitch,k*Math.PI/4,0,'YXZ');cam.updateMatrixWorld();R.render(scene,cam);R.readRenderTargetPixels(rt,0,0,W,H,px);
        let red=0,blue=0;for(let i=0;i<px.length-W*4-4;i+=4)for(const c of [0,2])if(px[i+c]>128&&px[i+c+4]>128&&px[i+c+W*4]>128&&px[i+c+W*4+4]>128)c?blue++:red++; /* مربع كامل: الحافة بحجم بكسل مو فراغ */ if(red+blue)out.push([red+blue,red,blue,+x.toFixed(2),+z.toFixed(2),k,pitch]); }
      swap(false);out.sort((a,b)=>b[0]-a[0]); const picks=[]; for(const o of out){ if(picks.length>=16)break; if(!picks.some(p=>Math.hypot(p[3]-o[3],p[4]-o[4])<4))picks.push(o); }
      // اسم كل سطح مقلوب ومكانه بمتر المدرسة
      const ray=new T.Raycaster(),back=root.matrixWorld.clone().invert(); swap(true); R.setRenderTarget(rt);
      for(const o of picks){eye(o[3],o[4]);cam.rotation.set(o[6],o[5]*Math.PI/4,0,'YXZ');cam.updateMatrixWorld();R.render(scene,cam);R.readRenderTargetPixels(rt,0,0,W,H,px);
        const reds=[];for(let i=0;i<px.length;i+=4)if(px[i]>128)reds.push(i/4); const names=new Set();
        for(let n=0;n<4&&reds.length;n++){const i=reds[Math.floor((n+.5)/4*reds.length)];ray.setFromCamera(new T.Vector2((i%W+.5)/W*2-1,(Math.floor(i/W)+.5)/H*2-1),cam);
          const h=ray.intersectObject(root,true).find(h=>h.object.visible&&h.object.renderOrder!==-1); if(h){h.point.applyMatrix4(back);names.add(all.findIndex(a=>a[0]===h.object)+':'+h.point.toArray().map(v=>v.toFixed(2)));}}
        o.push([...names].join(' ')); }
      swap(false);
      const big=new T.WebGLRenderTarget(480,270),bp=new Uint8Array(480*270*4),shots=[]; R.setRenderTarget(big); swap(!!MASK); cam.aspect=16/9;cam.updateProjectionMatrix();
      for(const o of picks){eye(o[3],o[4]);cam.rotation.set(o[6],o[5]*Math.PI/4,0,'YXZ');cam.updateMatrixWorld();R.render(scene,cam);R.readRenderTargetPixels(big,0,0,480,270,bp);let t='';for(let i=0;i<bp.length;i+=8192)t+=String.fromCharCode(...bp.subarray(i,i+8192));shots.push(btoa(t));}
      swap(false); return {views:spots.length*16,bad:out.length,sum:out.reduce((a,o)=>a+o[0],0),picks,shots};
    }""",[spots,d['drop'],os.environ.get('MASK')]); b.close()
print('نقاط',len(spots),'لقطات',res['views'],'بيها فراغ',res['bad'],'بكسلات',res['sum']); [print(*o) for o in res['picks']]
if res['shots']:
    o=Image.new('RGB',(4*484,-(-len(res['shots'])//4)*274))
    for i,t in enumerate(res['shots']): o.paste(Image.frombytes('RGBA',(480,270),base64.b64decode(t)).convert('RGB').transpose(Image.FLIP_TOP_BOTTOM),(i%4*484,i//4*274))
    o.save('out/holes.png')
# مو كل أحمر عيب: ظهر سطح وراه سطح سليم ما يبين باللعبة. القرار بالعين من الصورة
