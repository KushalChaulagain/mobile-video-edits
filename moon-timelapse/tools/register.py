"""Align every frame to one reference (handheld -> tripod). Usage: register.py video outdir"""
import cv2, numpy as np, sys
from concurrent.futures import ThreadPoolExecutor
v,out=sys.argv[1:3]
cap=cv2.VideoCapture(v); F=[]
while True:
    ok,f=cap.read()
    if not ok: break
    F.append(f)
F=np.array(F); print(F.shape)
def feat(f):
    g=f.max(2).astype(np.float32)/255
    g=cv2.GaussianBlur(g,(0,0),1.0)
    return (np.clip(g,0,1)**0.45*255).astype(np.uint8)
REF=630
ref=feat(F[REF])
sift=lambda:cv2.SIFT_create(1500,contrastThreshold=0.015)
kr,dr=sift().detectAndCompute(ref,None)
def reg(i):
    k,d=sift().detectAndCompute(feat(F[i]),None)
    m=cv2.BFMatcher().knnMatch(d,dr,k=2)
    g=[a for a,b in m if a.distance<0.8*b.distance]
    if len(g)<8: return None,0,9
    p=np.float32([k[a.queryIdx].pt for a in g]); q=np.float32([kr[a.trainIdx].pt for a in g])
    M,inl=cv2.estimateAffinePartial2D(p,q,ransacReprojThreshold=1.5,maxIters=5000)
    if M is None: return None,0,9
    e=np.linalg.norm((p@M[:,:2].T+M[:,2])-q,axis=1)[inl[:,0]>0]
    return M,int(inl.sum()),float(e.mean())
cv2.setNumThreads(1)
with ThreadPoolExecutor(4) as ex: R=list(ex.map(reg,range(len(F))))
n=np.array([r[1] for r in R]); print("inliers",np.percentile(n,[0,5,50,95]),"err",np.median([r[2] for r in R]))
Ms=np.array([r[0] if r[0] is not None else np.full((2,3),np.nan) for r in R])
for i in range(0,len(F),100): print(i,n[i],np.round(Ms[i].ravel(),3))
np.savez(out+"/reg.npz",M=Ms,n=n); np.save(out+"/frames.npy",F)
