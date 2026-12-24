import os
HERE=os.path.dirname(os.path.abspath(__file__));os.chdir(HERE)
W=os.path.join(HERE,'../../assets/')
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
lin=lambda a:(a/255.)**2.2
M=lin(np.asarray(Image.open('../node_modules/three-globe/example/img/earth-blue-marble.jpg').convert('RGB').resize((4096,2048))).astype(np.float32))
n=1024;c=(np.arange(n)+.5-n/2)/(n/2*.9);x,y=np.meshgrid(c,-c);r2=x*x+y*y;z=np.sqrt(np.clip(1-r2,0,1))
D=np.array([-.36*.89/.997,.454,-.93*.89/.997]);D/=np.linalg.norm(D);R=np.cross(D,[0,1,0]);R/=np.linalg.norm(R);U=np.cross(R,D)
S=np.array([-3,1.7,2.2]);S/=np.linalg.norm(S)
N=x[...,None]*R+y[...,None]*U-z[...,None]*D;mu=N@S
# الخريطة: وسط القرص على الشرق الأوسط، خط ٣٥ شرقاً، مع ميل المحور
t=np.radians(23);X=x*np.cos(t)+y*np.sin(t);Y=-x*np.sin(t)+y*np.cos(t);a=np.radians(12)
Y2=Y*np.cos(a)+z*np.sin(a);Z2=-Y*np.sin(a)+z*np.cos(a)
lat=np.arcsin(np.clip(Y2,-1,1));lon=np.arctan2(X,Z2)+np.radians(35)
u=(lon/(2*np.pi)+.5)%1*4095;v=(.5-lat/np.pi)*2047
C=np.stack([map_coordinates(M[...,k],[v,u],order=1,mode='nearest') for k in range(3)],-1)
g=np.random.default_rng(5);fx=np.fft.fftfreq(512)*512;f=np.hypot(*np.meshgrid(fx,fx));f[0,0]=1
def nz(p): h=np.fft.ifft2(np.fft.fft2(g.normal(size=(512,512)))*np.where(f<2,0,f**-p)).real;return h/h.std()
from scipy.ndimage import zoom
wx,wy=zoom(nz(2)*26,n/512,order=1),zoom(nz(2)*14,n/512,order=1);gy,gx=np.mgrid[:n,:n]*512./n
cl=map_coordinates(nz(1.5),[gy*1.5+wy,gx*.8+wx],order=1,mode='wrap');cl=np.clip((cl-.15)/1.6,0,1)**.8*.9
C=C*1.25*(1-cl[...,None])+cl[...,None]*.95
C=C+np.array([.10,.22,.5])*((1-z)**2.5)[...,None]*.7
lit=np.clip((mu+.05)/.8,0,1)**1.55
r=np.sqrt(r2);e=np.clip((1-r)*n*.45+.5,0,1)
o=C*lit[...,None]*e[...,None]+np.array([.08,.2,.5])*(np.exp(-np.clip(r-1,0,9)*45)*(r>1)*np.clip(mu+.15,0,1)*.6)[...,None]
Image.fromarray((np.clip(o,0,1)**(1/2.2)*255).astype(np.uint8)).save(W+'earth.jpg',quality=90)
