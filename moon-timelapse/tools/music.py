"""Original cinematic score, fully synthesised. Hits at 2, 8, 14 and 18 s match the cuts."""
import numpy as np, sys
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=48000; D=28.0; n=int(SR*D); rng=np.random.default_rng(3)
dry=np.zeros((n+SR*5,2)); wet=np.zeros_like(dry); f=lambda m:440*2**((m-69)/12)
filt=lambda s,c,k='low',o=2: sosfilt(butter(o,c,k,fs=SR,output='sos'),s)
def put(s,t,g=1,pan=0,send=.5):
    i=int(t*SR); s=s[:len(dry)-i]; a=(pan+1)*np.pi/4; st=np.stack([s*np.cos(a),s*np.sin(a)],1)*g
    dry[i:i+len(s)]+=st; wet[i:i+len(s)]+=st*send
def saw(m,t,dets=(-.08,-.03,.03,.08)): return sum(2*((f(m)*2**(d/12)*t+rng.random())%1)-1 for d in dets)
def pad(m,d,cut,g,pan,att=.5):
    t=np.arange(int(SR*(d+1)))/SR; s=filt(saw(m,t),cut)
    put(s*np.minimum(1,t/att)*np.clip((d+1-t),0,1),T,g,pan,.7)
def braam(t0,m,g,d=3.2):
    t=np.arange(int(SR*d))/SR; s=0
    for k in(0,12,19): s=s+np.tanh(1.5*saw(m+k,t))*(1,.6,.3)[k//10]
    lo,hi=filt(s,320),filt(s,2200); e=np.exp(-t*2.2); s=lo*(1-e)+hi*e
    put(s*np.minimum(1,t/.02)*np.exp(-t*1.1),t0,g,0,.5)
def boom(t0,g):
    t=np.arange(int(SR*2.5))/SR; put(np.sin(2*np.pi*(36*t+70*(1-np.exp(-t*18))/18))*np.exp(-t*2.1),t0,g,0,.25)
    put(filt(rng.standard_normal(len(t)),900)*np.exp(-t*14),t0,g*.5,0,.8)
def taiko(t0,g,pan=0):
    t=np.arange(int(SR*.8))/SR; put((np.sin(2*np.pi*(62*t+55*(1-np.exp(-t*30))/30))+.35*filt(rng.standard_normal(len(t)),600))*np.exp(-t*8),t0,g,pan,.45)
def riser(t1,d,g):
    t=np.arange(int(SR*d))/SR; put(filt(rng.standard_normal(len(t)),[900,8000],'band')*(t/d)**3,t1-d,g,0,.5)
    put(np.sin(2*np.pi*np.cumsum(180*2**(2*t/d))/SR)*(t/d)**2.5,t1-d,g*.5,0,.8)
def pluck(m,t0,g,pan,cut):
    t=np.arange(int(SR*.45))/SR; put(filt(saw(m,t,(-.05,.05)),cut)*np.minimum(1,t/.004)*np.exp(-t*8),t0,g,pan,.45)
def bell(m,t0,g):
    t=np.arange(int(SR*4))/SR; put(sum(a*np.sin(2*np.pi*f(m)*r*t)*np.exp(-k*t) for r,a,k in((1,1,1.2),(2,.4,2),(3.01,.2,4))),t0,g,rng.uniform(-.4,.4),1)
# chords (root, tones): (start, end, bass, notes, brightness)
CH=[(2,5,38,(50,57,65),500),(5,8,34,(50,58,65),700),(8,11,31,(55,58,62,70),1000),(11,14,33,(57,61,64,69),1400),(14,17.5,38,(50,57,65,69),700),
    (18,20,38,(50,57,62,65,69,74),2600),(20,22,34,(50,58,62,65,70,74),2600),(22,24,41,(53,57,60,65,72,77),2800),(24,25.9,36,(52,55,60,64,72,76),2800),(25.9,28,38,(50,57,62,66,69,74),1800)]
for a,b,bs,ns,cut in CH:
    T=a
    for i,m in enumerate(ns): pad(m,b-a,cut,.018,(i/(len(ns)-1)-.5)*1.3)
    t=np.arange(int(SR*(b-a+.3)))/SR; put((np.sin(2*np.pi*f(bs)*t)+.4*np.sin(4*np.pi*f(bs)*t))*np.minimum(1,t/.05)*np.clip((b-a+.3-t)/.3,0,1),a,.10,0,.1)
    if a!=14 and a<25:
        k=int((b-a)/.25); o=[0,1,2,1,-1,1,2,1]
        for q in range(k): pluck(ns[o[q%8]]+12,a+q*.25,(.03 if a<8 else .045 if a<14 else .06)*(1.25 if q%4==0 else .85),.5*np.sin(q),1200+cut)
t=np.arange(int(SR*17.6))/SR
for q in range(int(23.5/.25)):                                # clock tick: time passing
    x=2+q*.25
    if 17.4<x<18: continue
    k=np.arange(int(SR*.03))/SR; put(filt(rng.standard_normal(len(k)),[3500,9000],'band')*np.exp(-k*260),x,.09 if q%2==0 else .045,.25*(-1)**q,.35)
for q in range(12): taiko(8+q*.5,.20+.012*q,.2*(-1)**q)
for q in range(4): taiko(13+q*.25+.0,.2+.03*q)
for q in range(32):
    if q%4 in(0,3) or q%8==6 or q>27: taiko(18+q*.25,.36 if q%4==0 else .24,.25*(-1)**q)
for m,x in((74,18),(77,19),(76,19.5),(74,20),(70,21),(72,22),(77,23),(79,23.5),(76,24),(72,25),(74,25.9),(81,25.95),(69,14.2),(74,15.2),(77,16.2)): bell(m+12,x,.05 if x>=18 else .04)
for x,g in((2,.55),(8,.55),(14,.45),(18,.8),(25.9,.7)): boom(x,g)
for x,m,g in((2,38,.06),(8,31,.075),(18,38,.10),(22,41,.07),(25.9,38,.07)): braam(x,m,g)
riser(2,1.4,.10); riser(8,1.6,.10); riser(14,1.6,.12); riser(17.75,2.6,.17)
w=filt(rng.standard_normal(n),[120,600],'band'); t=np.arange(n)/SR; put(w*(.6+.4*np.sin(t*.8))*np.minimum(1,t/.4),0,.03,0,.3)
L=int(SR*4);t=np.arange(L)/SR; ir=filt(rng.standard_normal((2,L)),6000,o=1).T*np.exp(-t*1.6)[:,None]*np.minimum(1,t/.02)[:,None]; ir/=np.sqrt((ir**2).sum(0))
m=dry+.6*np.stack([fftconvolve(wet[:,i],ir[:,i])[:len(dry)] for i in(0,1)],1); m=sosfilt(butter(2,28,'high',fs=SR,output='sos'),m[:n],axis=0)
m*=np.clip((D-np.arange(n)/SR)/1.6,0,1)[:,None]; m=np.tanh(m/np.percentile(np.abs(m),99.9)*1.1)*.85
wavfile.write(sys.argv[1],SR,(m*32767).astype(np.int16))
