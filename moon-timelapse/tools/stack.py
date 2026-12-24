"""Multi-frame super-resolution stack on a 3x canvas."""
import cv2, numpy as np, sys
from concurrent.futures import ThreadPoolExecutor
d=sys.argv[1]; S=3; X0,Y0=-80,-80; W,H=600,1050
F=np.load(d+"/frames.npy",mmap_mode="r"); r=np.load(d+"/reg.npz"); M,n=r["M"],r["n"]
h,w=F.shape[1:3]
yy,xx=np.mgrid[0:h,0:w]; feather=np.clip(np.minimum.reduce([xx,yy,w-1-xx,h-1-yy])/40.,0.002,1).astype(np.float32)
P=np.array([[S,0,-X0*S],[0,S,-Y0*S],[0,0,1.]])
def full(i): return (P@np.vstack([M[i],[0,0,1]]))[:2]
ok=[i for i in range(len(F)) if n[i]>=55]
def sharp(i): return cv2.Laplacian(cv2.cvtColor(F[i],cv2.COLOR_BGR2GRAY),cv2.CV_32F).std()
cv2.setNumThreads(1)
if __name__=="__main__":
    with ThreadPoolExecutor(4) as ex:
        sh=np.array(list(ex.map(sharp,ok)))
    loc=np.array([np.median(sh[max(0,k-30):k+30]) for k in range(len(sh))])
    use=[i for i,s,l in zip(ok,sh,loc) if s>=l]; print(len(ok),len(use))
    def part(ix):
        A=np.zeros((H*S,W*S,3),np.float32);B=np.zeros((H*S,W*S),np.float32)
        for i in ix:
            f=cv2.warpAffine(np.asarray(F[i],np.float32),full(i),(W*S,H*S),flags=cv2.INTER_CUBIC)
            m=cv2.warpAffine(feather,full(i),(W*S,H*S)); A+=f*m[...,None];B+=m
        return A,B
    with ThreadPoolExecutor(4) as ex: R=list(ex.map(part,[use[k::4] for k in range(4)]))
    A=sum(r[0] for r in R);B=sum(r[1] for r in R)
    st=A/np.maximum(B,1e-3)[...,None]; np.save(d+"/stack.npy",st.astype(np.float32)); np.save(d+"/cov.npy",B)
    l=(np.clip(st/255,0,1)**0.5*255).astype(np.uint8); cv2.imwrite(d+"/stack.png",l)
    f=cv2.warpAffine(F[630],full(630),(W*S,H*S),flags=cv2.INTER_CUBIC); f=((f/255.)**0.5*255).astype(np.uint8)
    y=slice(2000,2760); cv2.imwrite(d+"/cmp.png",np.vstack([f[y],l[y]]))
