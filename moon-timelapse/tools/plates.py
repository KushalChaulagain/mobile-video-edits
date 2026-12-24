"""Write one denoised, stabilised, shadow-lifted plate per reel frame. plates.py workdir outdir k n"""
import cv2, numpy as np, sys, json, os
d,out,k,nw=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
S=3; X0,Y0,W,H=-60,250,560,740
cv2.setNumThreads(1); os.makedirs(out,exist_ok=True)
F=np.load(d+"/frames.npy",mmap_mode="r"); r=np.load(d+"/reg.npz"); M,n=r["M"],r["n"]; N=len(F)
P=np.array([[S,0,-X0*S],[0,S,-Y0*S],[0,0,1.]])
h,w=F.shape[1:3]; yy,xx=np.mgrid[0:h,0:w]
fe=np.clip(np.minimum.reduce([xx,yy,w-1-xx,h-1-yy])/30.,0,1).astype(np.float32)+1e-4
st=np.load(d+"/stack.npy",mmap_mode="r"); ox,oy=(X0+80)*S,(Y0+80)*S
base=np.zeros((H*S,W*S,3),np.float32); c=st[oy:oy+H*S,ox:ox+W*S]; base[:c.shape[0],:c.shape[1]]=c
cov=np.load(d+"/cov.npy",mmap_mode="r")[oy:oy+H*S,ox:ox+W*S]
hole=np.ones((H*S,W*S),np.uint8); hole[:c.shape[0],:c.shape[1]]=(cov<0.5)
# fill never-seen corners by push-pull blur
a=base*(1-hole[...,None]); b=(1-hole).astype(np.float32)
for s in (8,30,100,300):
    A=cv2.resize(cv2.GaussianBlur(cv2.resize(a,None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA),(0,0),s/8),(W*S,H*S))
    B=cv2.resize(cv2.GaussianBlur(cv2.resize(b,None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA),(0,0),s/8),(W*S,H*S))
    g=(hole>0)&(B>0.02); base[g]=(A/np.maximum(B,1e-4)[...,None])[g]; hole[g]=0
def warp(i):
    m=(P@np.vstack([M[i],[0,0,1]]))[:2]
    q=cv2.warpAffine(fe,m,(W*S,H*S))
    f=cv2.warpAffine(np.asarray(F[i],np.float32),m,(W*S,H*S),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    return f*q[...,None],q
def lum(x): return x.max(2)
def guided(I,p,r,e):
    bx=lambda z:cv2.blur(z,(r,r)); mi,mp=bx(I),bx(p); a=(bx(I*p)-mi*mp)/(bx(I*I)-mi*mi+e); b=mp-a*mi
    return bx(a)*I+bx(b)
T=json.load(open(os.path.dirname(os.path.abspath(__file__))+"/timeline.json"))
jobs=[(f,sh["src"]+(f-sh["from"])*sh["step"]) for sh in T["shots"] for f in range(sh["from"],sh["to"])]
L=len(jobs); jobs=jobs[k*L//nw:(k+1)*L//nw]
BIG,SM=8,2; cache={}
for f,s in jobs:
    ix=[i for i in range(max(0,s-BIG),min(N,s+BIG+1)) if n[i]>=50]
    for i in list(cache):
        if i not in ix: del cache[i]
    for i in ix:
        if i not in cache: cache[i]=warp(i)
    def avg(js):
        return sum(cache[i][0] for i in js),sum(cache[i][1] for i in js)
    (la,lq),(sa,sq)=avg(ix),avg([i for i in ix if abs(i-s)<=SM] or ix)
    q=np.clip(lq/len(ix)*1.05-0.05,0,1)[...,None]
    big=la/np.maximum(lq,1e-4)[...,None]; sm=sa/np.maximum(sq,1e-4)[...,None]
    l=cv2.GaussianBlur(lum(sm),(0,0),4)
    t=np.clip((l-22)/40,0,1)[...,None]
    x=big*(1-t)+sm*t
    x=x*q+base*(1-q)
    # smooth compression blocks in the deep shadows only
    y=cv2.resize(x,None,fx=1/3,fy=1/3,interpolation=cv2.INTER_AREA); g=y.mean(2)
    y=np.dstack([guided(g,y[...,j],25,3.0) for j in range(3)]); y=cv2.resize(y,(W*S,H*S),interpolation=cv2.INTER_CUBIC)
    u=np.clip((cv2.GaussianBlur(lum(x),(0,0),3)-14)/18,0,1)[...,None]; x=y*(1-u)+x*u
    x=x+0.5*np.maximum(x-cv2.GaussianBlur(x,(0,0),3.5),-5)*t           # light sharpening on lit detail
    v=np.clip((x-1.5)/253.5,0,1)**0.55*255
    v+=np.random.default_rng(f).random(v.shape[:2],np.float32)[...,None]-0.5
    cv2.imwrite(f"{out}/{f:04d}.jpg",np.clip(v,0,255).astype(np.uint8),[1,90])
