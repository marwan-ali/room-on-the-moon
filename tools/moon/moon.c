// يولّد تضاريس القمر ويخبز ضوءها. الإحداثيات بالمتر، ونفس اتجاه الشمس في CONFIG.moon.sun
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define F float
static const F SX=-3,SY=1.7,SZ=2.2;
static unsigned hs(int x,int y,int s){unsigned h=x*374761393u+y*668265263u+s*2147483647u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static F gr(int x,int y,int s,F dx,F dy){F a=(hs(x,y,s)&1023)*.006135923f;return cosf(a)*dx+sinf(a)*dy;}
static F q(F t){return t*t*t*(t*(t*6-15)+10);}
static F ns(F x,F y,int s){int X=floorf(x),Y=floorf(y);x-=X;y-=Y;F u=q(x),v=q(y);
 F a=gr(X,Y,s,x,y),b=gr(X+1,Y,s,x-1,y),c=gr(X,Y+1,s,x,y-1),d=gr(X+1,Y+1,s,x-1,y-1);return 1.4f*(a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v);}
static F fb(F x,F y,int o,int s){F a=1,r=0;while(o--){r+=a*ns(x,y,s++);x=x*2.03f+7.1f;y=y*2.03f-3.7f;a*=.5f;}return r;}
static F ss(F a,F b,F x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
static double U(){return rand()/(RAND_MAX+1.0);}
typedef struct{F x,z,r,f;}C;
static void stamp(F*H,int N,F E,C c){F s=E/N,R=c.r*2.6f;
 int i0=(c.x-R+E/2)/s,i1=(c.x+R+E/2)/s,j0=(c.z-R+E/2)/s,j1=(c.z+R+E/2)/s;
 if(c.r<1.2f*s)return; if(i0<0)i0=0;if(j0<0)j0=0;if(i1>N-1)i1=N-1;if(j1>N-1)j1=N-1;
 F dep=c.r*.30f*c.f,rim=c.r*.085f*c.f;
 for(int j=j0;j<=j1;j++)for(int i=i0;i<=i1;i++){F x=(i+.5f)*s-E/2-c.x,z=(j+.5f)*s-E/2-c.z;
  F t=sqrtf(x*x+z*z)/c.r;t*=1+.07f*ns(x/c.r*1.3f+c.x,z/c.r*1.3f+c.z,5);if(t>2.6f)continue;
  F h=t<1?-dep+(dep+rim)*powf(t,2.4f):rim*expf(-(t-1)*2.6f)*ss(2.6f,1.8f,t);
  H[j*N+i]+=h;}}
// ضوء الشمس + ظلالها بمسح واحد على طول اتجاه الشمس
static void shade(F*H,F*O,int N,F E,F alb){F s=E/N,l=sqrtf(SX*SX+SY*SY+SZ*SZ),k=SZ/-SX,drop=s*sqrtf(1+k*k)*SY/sqrtf(SX*SX+SZ*SZ);
 F*S=malloc(4L*N*N);
 for(int i=0;i<N;i++)for(int j=0;j<N;j++){F h=H[j*N+i],p=-1e9;
  if(i){F z=j+k;int a=z;F w=z-a;if(a+1<N)p=S[a*N+i-1]*(1-w)+S[(a+1)*N+i-1]*w-drop;}
  S[j*N+i]=h>p?h:p;
  F lit=1-ss(0,s*1.6f,p-h);
  int a=i?i-1:0,b=i<N-1?i+1:i,c=j?j-1:0,d=j<N-1?j+1:j;
  F nx=-(H[j*N+b]-H[j*N+a])/((b-a)*s),nz=-(H[d*N+i]-H[c*N+i])/((d-c)*s),n=sqrtf(1+nx*nx+nz*nz);
  F m=(nx*SX+SY+nz*SZ)/(n*l);if(m<0)m=0;
  F x=(i+.5f)*s-E/2,z=(j+.5f)*s-E/2;
  F al=1+.22f*fb(x/(alb*1.),z/(alb*1.),4,90)+.1f*fb(x/(alb*.13f),z/(alb*.13f),3,70);
  O[j*N+i]=al*(.76f*m*lit+.010f+.010f/n);}
 free(S);}
static void wr(const char*f,void*d,long n){FILE*o=fopen(f,"wb");fwrite(d,1,n,o);fclose(o);}
static C near_[60000];static int nn;
static void nearH(F*H,int N,F E){F s=E/N;
 #pragma omp parallel for
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){F x=(i+.5f)*s-E/2,z=(j+.5f)*s-E/2;
  H[j*N+i]=.22f*fb(x/7,z/7,3,11)+.035f*fb(x/.9f,z/.9f,5,31);}
 for(int c=0;c<nn;c++)stamp(H,N,E,near_[c]);
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){F x=(i+.5f)*s-E/2,z=(j+.5f)*s-E/2,r=sqrtf(x*x+z*z),o=r-9;
  H[j*N+i]*=.02f+.98f*ss(.75f,2.f,r); if(o>0)H[j*N+i]-=.008f*o*o;}}
int main(){srand(7);
 // --- الأرض القريبة ---
 C hand[]={{-4.6,-3.6,2.1,.95},{4.9,-4.6,1.35,.8},{3.6,5.2,.95,.9},{-5.8,4.2,1.2,.6},{-12,-14,4.2,.8},{13,9,3.4,.7},{-1.9,-7.1,.6,1}};
 for(int i=0;i<7;i++)near_[nn++]=hand[i];
 while(nn<30000){C c={(U()-.5)*64,(U()-.5)*64,.05/sqrt(1-U()*.9985),.35+.65*U()};
  F r=hypotf(c.x,c.z);if(c.r>1.1||(c.r>.12&&r-c.r<1.3))continue;near_[nn++]=c;}
 {int N=2048;F*H=malloc(4L*N*N),*O=malloc(4L*N*N);
  nearH(H,N,24);shade(H,O,N,24,5);wr("in.h",H,4L*N*N);wr("in.o",O,4L*N*N);
  nearH(H,N,60);shade(H,O,N,60,5);wr("out.h",H,4L*N*N);wr("out.o",O,4L*N*N);free(H);free(O);}
 // --- الأفق البعيد: شبكتان، دقيقة وواسعة ---
 int N=4096;F EN=1024,EF=14000;F*Hn=malloc(4L*N*N),*Hf=malloc(4L*N*N),*On=malloc(4L*N*N),*Of=malloc(4L*N*N);
 typedef struct{F a,d,h,w;}M;M ms[]={{.4,4300,620,1100},{.95,5200,820,1500},{1.5,4700,430,900},{2.35,3700,380,850},{2.9,5400,900,1600},{3.6,4600,560,1000},{4.0,3500,330,700},{4.45,5300,980,1500},{4.95,4500,520,1000},{5.6,5200,700,1300},{6.1,3900,300,800}};
 for(int g=0;g<2;g++){F*H=g?Hf:Hn,E=g?EF:EN,s=E/N;
  #pragma omp parallel for
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){F x=(i+.5f)*s-E/2,z=(j+.5f)*s-E/2;
   F h=9*fb(x/420,z/420,4,200)+.5f*fb(x/23,z/23,g?2:6,230);
   if(g){F wx=x+260*fb(x/1300,z/1300,4,300),wz=z+260*fb(x/1300,z/1300,4,320);
    for(int m=0;m<11;m++){F dx=wx-cosf(ms[m].a)*ms[m].d,dz=wz-sinf(ms[m].a)*ms[m].d;F t=(dx*dx+dz*dz)/(ms[m].w*ms[m].w);
     h+=ms[m].h*expf(-powf(t,.85f)*1.6f);}
    F e=ss(20,300,h);h+=e*(28*fb(x/330,z/330,6,400));}
   H[j*N+i]=h;}
  srand(21);
  for(long c=0;c<420000;c++){C k={(U()-.5)*EF,(U()-.5)*EF,5/sqrt(1-U()*.9994),.3+.6*U()};if(hypotf(k.x,k.z)-k.r<25)continue;stamp(H,N,E,k);}
  if(!g)for(long c=0;c<130000;c++){C k={(U()-.5)*EN,(U()-.5)*EN,.45/sqrt(1-U()*.99),.35+.65*U()};stamp(H,N,E,k);}
  shade(H,g?Of:On,N,E,g?900:60);}
 int W=16384,R=4096;F*P=calloc(4L*W*R,1);F top=22.5f*M_PI/180,rng=M_PI/2;F c0=Hn[(N/2)*N+N/2]+9;
 #pragma omp parallel for schedule(dynamic,32)
 for(int u=0;u<W;u++){F ph=(u+.5f)/W*2*M_PI,dx=-cosf(ph),dz=sinf(ph);int row=R;F d=1.5f;
  while(d<6900&&row>0){F x=dx*d,z=dz*d;F w=ss(380,490,d),h=0,o=0;
   for(int g=0;g<2;g++){F ww=g?w:1-w;if(ww<=0)continue;F E=g?EF:EN,*H=g?Hf:Hn,*O=g?Of:On;
    F a=(x+E/2)/E*N-.5f,b=(z+E/2)/E*N-.5f;int i=a,j=b;a-=i;b-=j;long q0=(long)j*N+i;
    #define B(A) ((A[q0]*(1-a)+A[q0+1]*a)*(1-b)+(A[q0+N]*(1-a)+A[q0+N+1]*a)*b)
    h+=ww*B(H);o+=ww*B(O);}
   F el=atanf((h-c0)/d);int r=(top-el)/rng*R;if(r<0)r=0;
   while(row>r){row--;P[(long)row*W+u]=o;}
   d+=d*.0006f>.05f?d*.0006f:.05f;}}
 wr("pan.o",P,4L*W*R);
}
