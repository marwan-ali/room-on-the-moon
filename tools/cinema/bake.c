// تتبع أشعة لممرات السينما: مئات المصابيح، فكل شعاع يختار كم مصباح حسب قربه وقوته. الاستعمال: ./bake عقد عينات
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
typedef struct{float x,y,z;}v;
#define F static inline
F v V(float a,float b,float c){v r={a,b,c};return r;}F v ad(v a,v b){return V(a.x+b.x,a.y+b.y,a.z+b.z);}F v sb(v a,v b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}F v ml(v a,float s){return V(a.x*s,a.y*s,a.z*s);}F v mm(v a,v b){return V(a.x*b.x,a.y*b.y,a.z*b.z);}F float dt(v a,v b){return a.x*b.x+a.y*b.y+a.z*b.z;}F v cr(v a,v b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}F v nm(v a){return ml(a,1/sqrtf(dt(a,a)+1e-20f));}
#define S 15
static float*P,*A;static int*I;static int nv,nt;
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
typedef struct{float k;v p,u,w,n,c;}L;static L*ls;static int nl; // ٠ كرة (نصف قطرها u.x)، ١ مستطيل
static v direct(v p,v n,int picks,unsigned*s){v o={0,0,0};float W[512],sum=0;
 for(int i=0;i<nl;i++){v d=sb(ls[i].p,p);float r2=dt(d,d),r=sqrtf(r2),c=dt(d,n)/r+(ls[i].k?.35f:.05f);if(ls[i].k&&dt(d,ls[i].n)>.3f)c=0;W[i]=sum+=c>0?(ls[i].c.x+ls[i].c.y+ls[i].c.z)*fminf(c,1)/fmaxf(r2,.05f):0;}
 if(sum<=0)return o;
 for(int q=0;q<picks;q++){float x=(q+R(s))/picks*sum;int a=0,b=nl-1;while(a<b){int m=(a+b)/2;if(W[m]>x)b=m;else a=m+1;}
  float pr=(W[a]-(a?W[a-1]:0))/sum;if(pr<=0)continue;L*l=&ls[a];v z;float g=1;
  if(!l->k){v d;do d=V(R(s)*2-1,R(s)*2-1,R(s)*2-1);while(dt(d,d)>1);z=ad(l->p,ml(d,l->u.x));}else z=ad(ad(l->p,ml(l->u,R(s)-.5f)),ml(l->w,R(s)-.5f));
  v d=sb(z,p);float r2=dt(d,d),r=sqrtf(r2);d=ml(d,1/r);float c=dt(d,n);if(c<=0)continue;if(l->k){g=-dt(d,l->n)*2;if(g<=0)continue;}
  float m=r-fmaxf(.004f,l->k?0:l->u.x*1.05f);if(m>0&&hit(p,d,&m,1)>=0)continue;o=ad(o,ml(l->c,c*g/fmaxf(r2,.03f)/pr/picks));}return o;}
F v hemi(v n,float a,float b){float r=sqrtf(a),f=6.2831853f*b;v u=nm(cr(fabsf(n.x)>.5f?V(0,1,0):V(1,0,0),n)),w=cr(n,u);return nm(ad(ad(ml(u,r*cosf(f)),ml(w,r*sinf(f))),ml(n,sqrtf(1-a))));}
static void*rd(const char*k,const char*e,int*n){char f[64];snprintf(f,64,"%s%s.bin",k,e);FILE*h=fopen(f,"rb");if(!h){perror(f);exit(1);}fseek(h,0,2);long s=ftell(h);rewind(h);void*p=malloc(s);if(fread(p,1,s,h)!=(size_t)s)exit(1);fclose(h);*n=s/4;return p;}
int main(int c,char**a){int n;P=rd("P",a[1],&nv);nv/=S;I=rd("I",a[1],&nt);nt/=3;A=rd("A",a[1],&n);ls=rd("lights",a[1],&nl);nl/=16;if(nl>512)return puts("مصابيح أكثر من ٥١٢"),1;
 int q=sqrtf(atoi(a[2]));t=malloc(nt*sizeof(T));int m=0;v miss=V(.10f,.10f,.10f);            // الممر مفتوح من طرفيه: الي يطلع يلگي ممراً مضوي
 for(int i=0;i<nt;i++){if(A[i*4+3]>0)continue;v k[3];for(int j=0;j<3;j++)k[j]=*(v*)&P[I[i*3+j]*S];T x={k[0],sb(k[1],k[0]),sb(k[2],k[0]),{0,0,0},i};x.n=nm(cr(x.e,x.f));t[m++]=x;}
 nd=malloc(2*m*sizeof(N));build(0,m);float*O=malloc(nv*12);unsigned char*K=calloc(nv,1);
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<nv;i++){unsigned s=i*2654435761u+12345;v n=nm(*(v*)&P[i*S+3]),p=ad(*(v*)&P[i*S],ml(n,.004f));int nr=0;v e={0,0,0};
  if(P[i*S+12]>0){O[i*3]=O[i*3+1]=O[i*3+2]=1;continue;}
  for(int j=0;j<q*q;j++){e=ad(e,direct(p,n,2,&s));v o=p,th={1,1,1},d=hemi(n,((j%q)+R(&s))/q,((j/q)+R(&s))/q);
   for(int b=0;b<4;b++){float x=1e9;int h=hit(o,d,&x,0);if(!b&&h>=0&&(x<.012f||(dt(t[h].n,d)>0&&x<.2f)))nr++;if(h<0){e=ad(e,mm(th,miss));break;}T*k=&t[h];v g=k->n;if(dt(g,d)>0)g=ml(g,-1);o=ad(ad(o,ml(d,x)),ml(g,.002f));th=mm(th,*(v*)&A[k->id*4]);e=ad(e,mm(th,direct(o,g,1,&s)));d=hemi(g,R(&s),R(&s));}}
  K[i]=nr>q*q*.6f;e=ml(e,1.f/(q*q));O[i*3]=e.x;O[i*3+1]=e.y;O[i*3+2]=e.z;}
 char f[64];snprintf(f,64,"E%s.bin",a[1]);FILE*h=fopen(f,"wb");fwrite(O,12,nv,h);fclose(h);snprintf(f,64,"K%s.bin",a[1]);h=fopen(f,"wb");fwrite(K,1,nv,h);fclose(h);}
