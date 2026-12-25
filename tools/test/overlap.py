"""كاشف السطوح المتطابقة: سطحين بنفس المستوى ونفس الوجهة ولونين مختلفين = يرتعشن على الشاشة.
السينما: كل ممر وحده، وكل ممر ويا الي بعده. وبعدها المدرسة. يطبع المكان بمتر الممر."""
import base64,json,os,sys
import numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/../../assets')
CELL,NEAR=.03,.0012
def mesh(b,unit,light=False):   # يرجع المثلثات ورقم خامة كل واحد
    raw=base64.b64decode(b['base64']);n=b['vertices']
    P=np.frombuffer(raw,'<i2',n*4).reshape(n,4)[:,:3]*unit;C=np.frombuffer(raw,'u1',n*4,n*12).reshape(n,4)[:,:3];U=np.frombuffer(raw,'<f4',n*2,n*16).reshape(n,2)
    T=np.frombuffer(raw,'<u4',-1,n*(28 if light else 24)).reshape(-1,3);g=np.repeat(np.arange(len(b['groups'])),b['groups'])[:len(T)//1] if sum(b['groups'])==len(T) else np.repeat(np.arange(len(b['groups'])),np.array(b['groups'])//3)
    return P[T].astype(float),g
def cells(T,owner,seen,found):
    N=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);A=np.linalg.norm(N,axis=1);ok=A>2*CELL*CELL
    for i in np.nonzero(ok)[0]:
        n=N[i]/A[i];ax=abs(n).argmax()
        if abs(n[ax])<.9999: continue
        u,v=[k for k in range(3) if k!=ax];q=T[i][:,[u,v]];lo=np.ceil(q.min(0)/CELL-.5).astype(int);hi=np.floor(q.max(0)/CELL-.5).astype(int)
        if (hi<lo).any(): continue
        X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1));p=np.stack([X.ravel(),Y.ravel()],1);c=(p+.5)*CELL;s=np.sign((q[1]-q[0])[0]*(q[2]-q[0])[1]-(q[1]-q[0])[1]*(q[2]-q[0])[0]);m=np.ones(len(c),bool)
        for k in range(3): e=q[(k+1)%3]-q[k];d=c-q[k];m&=s*(e[0]*d[:,1]-e[1]*d[:,0])>1e-7
        d=T[i][:,ax].mean();key=(ax,n[ax]>0)
        for a,b in p[m]:
            box=seen.setdefault((*key,a,b),[])
            for d2,o2 in box:
                if abs(d-d2)<NEAR and o2!=owner: found.setdefault((ax,n[ax]>0,round(d,2),owner[0],o2[0]),[]).append(((a+.5)*CELL,(b+.5)*CELL))
            box.append((d,owner))
def report(name,parts):
    seen,found={},{}
    for owner,T in parts: cells(T,owner,seen,found)
    big={k:v for k,v in found.items() if len(v)*CELL*CELL>.004}
    for (ax,up,d,a,b),v in sorted(big.items(),key=lambda e:-len(e[1]))[:12]: v=np.array(v);print('  ',('+' if up else '-'),f"{a}×{b} {'xyz'[ax]}={d} مساحة {len(v)*CELL*CELL:.3f} م² من {v.min(0).round(2)} إلى {v.max(0).round(2)}")
    print(name,'متطابق' if big else 'سليم',len(big),flush=True); return len(big)
bad=0;TURNS=[0,1,-1,-1,1,1,-1];only=[int(a) for a in sys.argv[1:] if a.isdigit()] or ([] if "rest" in sys.argv else range(6))
def hall(i):
    d=json.load(open(f'cinema/{i}.json'));T,_=mesh(d,UNIT);return T
UNIT=float([l for l in open('../js/layers/cinema.js') if 'UNIT =' in l][0].split('UNIT =')[1].split(';')[0].split(',')[0].replace('1 / ','1/').replace('1/','') or 1);UNIT=1/UNIT if UNIT>1 else UNIT
for i in only:
    A,B=hall(i),hall(i+1);t=TURNS[i+1]*-np.pi/2;c,s=round(np.cos(t)),round(np.sin(t))   # الممر الجاي بمحاور هذا
    B=np.stack([B[...,0]*c+B[...,2]*s,B[...,1],-B[...,0]*s+B[...,2]*c-14],-1);A=A[(A[...,2].min(1)<-11.5)];B=B[(abs(B[...,0]).min(1)<1.9)&(B[...,2].max(1)>-12.7)]
    bad+=report(f'ممر {i} ويا {i+1}',[((i,),A),((i+1,),B)])
for name,keys in (('station',('station','train')),('school',('big','court','small'))):
    for f in ([f'{name}/{k}.json' for k in keys] if name=='station' else [f'{name}/school.json']):
        if not os.path.exists(f): print('ماكو',f); continue
        d=json.load(open(f)); parts=[]
        for k,b in (d.items() if name=='school' else [(k,b) for k,b in d.items() if isinstance(b,dict)]):
            if isinstance(b,dict) and 'base64' in b and (name!='school' or k in keys): T,g=mesh(b,b['unit'],b.get('light')); parts+=[((k,int(m)),T[g==m]) for m in np.unique(g)]
        report(f,parts)
sys.exit(bool(bad))
