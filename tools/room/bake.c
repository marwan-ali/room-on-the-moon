// تتبع أشعة: إضاءة مباشرة من المصابيح + ارتدادات، لكل رأس
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
typedef struct{float x,y,z;}v;
#define F static inline
F v V(float a,float b,float c){v r={a,b,c};return r;}F v ad(v a,v b){return V(a.x+b.x,a.y+b.y,a.z+b.z);}F v sb(v a,v b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}F v ml(v a,float s){return V(a.x*s,a.y*s,a.z*s);}F v mm(v a,v b){return V(a.x*b.x,a.y*b.y,a.z*b.z);}F float dt(v a,v b){return a.x*b.x+a.y*b.y+a.z*b.z;}F v cr(v a,v b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}F v nm(v a){return ml(a,1/sqrtf(dt(a,a)+1e-20f));}
static float*P;static int*I;static float*A;static int nv,nt;
typedef struct{v a,e,f,n;int id;}T;static T*t;
typedef struct{float lo[3],hi[3];int l,r;}N;static N*nd;static int nn;
static int ax;static int cmp(const void*a,const void*b){const T*p=a,*q=b;float x=((float*)&p->a)[ax]*3+((float*)&p->e)[ax]+((float*)&p->f)[ax],y=((float*)&q->a)[ax]*3+((float*)&q->e)[ax]+((float*)&q->f)[ax];return x<y?-1:x>y;}
static int build(int a,int b){int k=nn++;N m;for(int i=0;i<3;i++)m.lo[i]=1e9,m.hi[i]=-1e9;
 for(int j=a;j<b;j++)for(int i=0;i<3;i++){float o=((float*)&t[j].a)[i],p=o+((float*)&t[j].e)[i],q=o+((float*)&t[j].f)[i];m.lo[i]=fminf(m.lo[i],fminf(o,fminf(p,q)));m.hi[i]=fmaxf(m.hi[i],fmaxf(o,fmaxf(p,q)));}
 if(b-a<=4){m.l=-a-1;m.r=b;nd[k]=m;return k;}
 ax=0;for(int i=1;i<3;i++)if(m.hi[i]-m.lo[i]>m.hi[ax]-m.lo[ax])ax=i;qsort(t+a,b-a,sizeof(T),cmp);int c=(a+b)/2;m.l=build(a,c);m.r=build(c,b);nd[k]=m;return k;}
static int hit(v o,v d,float*mx,int any){int st[64],s=0,best=-1;st[s++]=0;float id[3]={1/d.x,1/d.y,1/d.z},O[3]={o.x,o.y,o.z};
 while(s){N*m=&nd[st[--s]];float a=1e-4f,b=*mx;for(int i=0;i<3;i++){float p=(m->lo[i]-O[i])*id[i],q=(m->hi[i]-O[i])*id[i];if(p>q){float w=p;p=q;q=w;}if(p>a)a=p;if(q<b)b=q;}if(a>b*1.00001f)continue;
  if(m->l<0){for(int j=-m->l-1;j<m->r;j++){T*k=&t[j];v p=cr(d,k->f);float e=dt(k->e,p);if(fabsf(e)<1e-12f)continue;e=1/e;v w=sb(o,k->a);float u=dt(w,p)*e;if(u<0||u>1)continue;v q=cr(w,k->e);float z=dt(d,q)*e;if(z<0||u+z>1)continue;float x=dt(k->f,q)*e;if(x>1e-4f&&x<*mx){*mx=x;best=j;if(any)return j;}}}
  else{st[s++]=m->l;st[s++]=m->r;}}return best;}
F float R(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return *s*2.3283064e-10f;}
typedef struct{int k;v p;float r,w,h;v c;v n;}L; // 0 كرة 1 مستطيل
static L ls[]={{0,{1.03,2.10,-1.675},.085,0,0,{4.6,3.85,2.75},{0,0,0}},{0,{1.46,.95,-3.15},.035,0,0,{1.75,1.25,.68},{0,0,0}},
 {1,{-.08,1.06,-3.1},0,.33,.26,{.22,.30,.42},{0,0,1}},{1,{2.64,1.085,-.52},0,.1,.4,{.32,.40,.42},{0,-1,0}},{1,{1.76,1.5,-3.4},0,.74,1.0,{.05,.07,.14},{0,0,1}}};
static v direct(v p,v n,unsigned*s){v o={0,0,0};for(int i=0;i<5;i++){L*l=&ls[i];v q;float g=1;
  if(l->k==0){v d;do d=V(R(s)*2-1,R(s)*2-1,R(s)*2-1);while(dt(d,d)>1);q=ad(l->p,ml(d,l->r));}
  else{float a=(R(s)-.5f)*l->w,b=(R(s)-.5f)*l->h;q=l->n.y?V(l->p.x+a,l->p.y,l->p.z+b):V(l->p.x+a,l->p.y+b,l->p.z);}
  v d=sb(q,p);float r2=dt(d,d),r=sqrtf(r2);d=ml(d,1/r);float c=dt(d,n);if(c<=0)continue;if(l->k){g=-dt(d,l->n)*2.f;if(g<=0)continue;}
  float m=r-.002f;if(hit(p,d,&m,1)>=0)continue;o=ad(o,ml(l->c,c*g/fmaxf(r2,.012f)));}return o;}
F v hemi(v n,float a,float b){float r=sqrtf(a),f=6.2831853f*b;v u=nm(cr(fabsf(n.x)>.5f?V(0,1,0):V(1,0,0),n)),w=cr(n,u);return nm(ad(ad(ml(u,r*cosf(f)),ml(w,r*sinf(f))),ml(n,sqrtf(1-a))));}
static void*rd(const char*f,int*n){FILE*h=fopen(f,"rb");fseek(h,0,2);long s=ftell(h);rewind(h);void*p=malloc(s);fread(p,1,s,h);fclose(h);*n=s/4;return p;}
int main(int c,char**a){int SP=atoi(a[1]),n;P=rd("V.bin",&nv);nv/=13;I=rd("I.bin",&nt);nt/=3;A=rd("A.bin",&n);t=malloc(nt*sizeof(T));int m=0;
 for(int i=0;i<nt;i++){if(A[i*4+3]>0)continue;v q[3];for(int k=0;k<3;k++)q[k]=*(v*)&P[I[i*3+k]*13];T x={q[0],sb(q[1],q[0]),sb(q[2],q[0]),{0,0,0},i};x.n=nm(cr(x.e,x.f));t[m++]=x;}
 nd=malloc(2*m*sizeof(N));build(0,m);float*O=malloc(nv*12);unsigned char*K=calloc(nv,1);
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<nv;i++){unsigned s=i*2654435761u+12345;v p=*(v*)&P[i*13],n=nm(*(v*)&P[i*13+3]);p=ad(p,ml(n,.003f));
  p.x=fminf(fmaxf(p.x,-.797f),2.857f);p.z=fminf(p.z>-3.35f?fmaxf(p.z,-3.347f):p.z,p.z<.0f?-.003f:-.003f);p.y=fminf(fmaxf(p.y,.003f),2.437f);
  int nr=0;v e={0,0,0};int q=sqrtf(SP);for(int j=0;j<q*q;j++){e=ad(e,direct(p,n,&s));
   v o=p,nn=n,th={1,1,1};v d=hemi(n,((j%q)+R(&s))/q,((j/q)+R(&s))/q);
   for(int b=0;b<3;b++){float x=1e9;int h=hit(o,d,&x,0);if(!b&&(h<0?0:x<.03f))nr++;if(h<0)break;T*k=&t[h];v g=k->n;if(dt(g,d)>0)g=ml(g,-1);o=ad(ad(o,ml(d,x)),ml(g,.002f));th=mm(th,*(v*)&A[k->id*4]);e=ad(e,mm(th,ml(direct(o,g,&s),.31831f*1.f)));nn=g;d=hemi(nn,R(&s),R(&s));}}
  K[i]=nr>q*q*.6f;e=ml(e,1.f/(q*q));O[i*3]=e.x;O[i*3+1]=e.y;O[i*3+2]=e.z;}
 FILE*f=fopen("E.bin","wb");fwrite(O,12,nv,f);fclose(f);f=fopen("K.bin","wb");fwrite(K,1,nv,f);fclose(f);}
