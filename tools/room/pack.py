import os
HERE=os.path.dirname(os.path.abspath(__file__));os.chdir(HERE)
W=os.path.join(HERE,'../../assets/')
import base64
import numpy as np,json
V=np.fromfile('V.bin','f4').reshape(-1,13);win=(V[:,12]>0)&(np.abs(V[:,2]+3.42)<.002)&(V[:,11]==0);assert win.sum()==4;V[win,:3]=[1.76,1.5,-3.6]
I=np.fromfile('I.bin','i4').reshape(-1,3);E=np.fromfile('E.bin','f4').reshape(-1,3)
K=np.fromfile('K.bin','u1').astype(bool);ed=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]);ed=np.concatenate([ed,ed[:,::-1]])
for _ in range(40):
    if not K.any(): break
    m=~K[ed[:,1]]&K[ed[:,0]];a=np.zeros_like(E);n=np.zeros(len(E));np.add.at(a,ed[m,0],E[ed[m,1]]);np.add.at(n,ed[m,0],1)
    g=n>0;E[g]=a[g]/n[g,None];K[g]=False
print('E pct',np.percentile(E.mean(1),[5,25,50,75,95]))
k=.62*E/3.14159*np.array([1,1.06,1.22]) # توازن لون قريب من عين تعودت على ضوء المصباح
t=1.25*(1-np.exp(-k*1.0/1.0*2.0)) 
e=V[:,12:13]; c=V[:,8:11]*np.where(e>0,1.15,t); c=np.clip(c/2,0,1)**.5
pos=np.rint(V[:,:3]*8000).astype('<i2'); mat=V[:,11].astype(int)
# ترتيب المثلثات حسب المادة
tm=mat[I[:,0]];o=np.argsort(tm,kind='stable');I=I[o];n=[int((tm==m).sum()*3) for m in range(7)] # ٣ مواد، وبعدها ٤ ألواح الخزانة
uv=V[:,6:8].astype('<f4');col=np.concatenate([np.rint(c*255),np.full((len(c),1),255)],1).astype('u1')
raw=pos.tobytes()+(b'' if len(pos)*6%4==0 else b'\0\0')+uv.tobytes()+col.tobytes()+I.astype('<u4').tobytes()
json.dump({'vertices':len(V),'groups':n,'base64':base64.b64encode(raw).decode()},open(W+'room.json','w'))
print(len(V),n)
