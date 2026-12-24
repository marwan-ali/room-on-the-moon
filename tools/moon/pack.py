import os
HERE=os.path.dirname(os.path.abspath(__file__));os.chdir(HERE)
W=os.path.join(HERE,'../../assets/')
import numpy as np, json
from PIL import Image
def srgb(a): a=np.clip(a,0,1);return np.where(a<.0031308,a*12.92,1.055*a**(1/2.4)-.055)
T=np.array([1.03,1.0,.955],np.float32)
def img(a,f,q=86): Image.fromarray((srgb(a[...,None]*T)*255+.5).astype(np.uint8)).save(f,quality=q,progressive=True)
L=lambda f,h,w:np.fromfile(f,np.float32).reshape(h,w)
i=L('in.o',2048,2048);img(i,W+'moon-ground.jpg')
o=L('out.o',2048,2048).reshape(1024,2,1024,2).mean((1,3));img(o,W+'moon-around.jpg')
P=L('pan.o',4096,16384);p=P.reshape(1024,4,4096,4).mean((1,3));img(p,W+'moon-horizon.jpg')
print('means',i.mean(),o.mean(),p[700:].mean())
# شريط الجبال بضعف الدقة للزوم: الأرقام 432 و1342 نفسها داخل js/layers/moon.js
f=P[432:1342].reshape(455,2,8192,2).mean((1,3))
for q in range(2): img(f[:,q*4096:q*4096+4096],W+f'moon-far-{q+1}.jpg',84)
from scipy.ndimage import map_coordinates,uniform_filter
def grid(f,E,n):
    h=uniform_filter(L(f,2048,2048),5 if E==24 else 3,mode='nearest');c=np.linspace(0,2048,n)-.5
    y,x=np.meshgrid(c,c,indexing='ij');return map_coordinates(h,[y,x],order=1,mode='nearest')
a=grid('in.h',24,145);b=grid('out.h',60,121)
e=b[36:85,36:85]; t=np.linspace(0,48,145); k=np.arange(49)
for ax in (0,-1): a[ax]=np.interp(t,k,e[ax]);a[:,ax]=np.interp(t,k,e[:,ax])
json.dump([{'id':'near','size':24,'n':145,'mm':np.rint(a*1000).astype(int).ravel().tolist()},{'id':'around','size':60,'n':121,'mm':np.rint(b*1000).astype(int).ravel().tolist()}],open(W+'moon-heights.json','w'),separators=(',',':'))
print('height',a.min(),a.max(),b.min())
# نسيج التربة الدقيق، يتكرر بلا حواف
r=np.random.default_rng(3);n=512;fx=np.fft.fftfreq(n)*n;f=np.hypot(*np.meshgrid(fx,fx));f[0,0]=1
h=np.fft.ifft2(np.fft.fft2(r.normal(size=(n,n)))*np.where(f<4,0,f**-1.35)*np.exp(-(f/170)**2)).real;h/=h.std();h*=1.5
yy,xx=np.mgrid[:n,:n]
for _ in range(420):
    R=3/np.sqrt(1-r.random()*.95);cx,cy=r.random(2)*n;d=np.hypot((xx-cx+n/2)%n-n/2,(yy-cy+n/2)%n-n/2)/R
    s=1 if r.random()<.6 else -.8
    h+=s*R*np.where(d<1,-.32+.42*d**2.4,.10*np.exp(-(d-1)*3))
gx=(np.roll(h,-1,1)-np.roll(h,1,1))/2;gz=(np.roll(h,-1,0)-np.roll(h,1,0))/2
S=np.array([-3,1.7,2.2]);S/=np.linalg.norm(S);g=.42
m=np.clip((-gx*g*S[0]+S[1]-gz*g*S[2])/np.sqrt(1+g*g*(gx**2+gz**2)),.02,None);m/=m.mean();print('detail',m.std())
Image.fromarray((srgb(m*.42)*255).astype(np.uint8)).save(W+'moon-soil.jpg',quality=84)
