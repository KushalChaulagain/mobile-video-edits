"""Original phonk edit track, 150 BPM, fully synthesised. music.py out.wav vox.wav
Beats: 0-8 intro, 8 drop, 24-28 break, 28 second drop, 40 end."""
import numpy as np, sys
from scipy.signal import fftconvolve, butter, sosfilt, resample
from scipy.io import wavfile
SR=48000; B=.4; D=40*B; n=int(SR*D); rng=np.random.default_rng(5)
f=lambda m:440*2**((m-69)/12)
def filt(s,c,k='low',o=2): return sosfilt(butter(o,c,k,fs=SR,output='sos'),s)
def bus(): return np.zeros((n+SR*3,2))
drums,bass,mel,fx,vox=bus(),bus(),bus(),bus(),bus()
def put(b,s,beat,g=1,pan=0):
    i=int(beat*B*SR); 
    if i<0: s=s[-i:]; i=0
    s=s[:len(b)-i]; a=(pan+1)*np.pi/4; b[i:i+len(s)]+=np.stack([s*np.cos(a),s*np.sin(a)],1)*1.414*g
T=lambda d:np.arange(int(SR*d))/SR
def kick():
    t=T(.32); s=np.sin(2*np.pi*(48*t+190*(1-np.exp(-t*38))/38))*np.exp(-t*8); return np.tanh(s*4.5)*np.minimum(1,(.32-t)/.03)+filt(rng.standard_normal(len(t)),[2000,9000],'band')*np.exp(-t*220)*.6
def clap():
    t=T(.28); e=sum(np.exp(-np.maximum(t-d,0)*(130 if d<.02 else 17))*(t>=d) for d in(0,.010,.022)); return np.tanh(filt(rng.standard_normal(len(t)),[900,6500],'band')*e*1.6)
def hat(d=.05): t=T(d); return filt(rng.standard_normal(len(t)),7500,'high')*np.exp(-t*(3.2/d))
def sub(m,d,glide=0):
    t=T(d); fr=f(m)*2**(glide*np.clip((t-.08)/.12,0,1)/12); ph=2*np.pi*np.cumsum(fr)/SR
    s=np.tanh((np.sin(ph)+.25*np.sin(2*ph))*3.6*np.exp(-t*1.4)); return s*np.minimum(1,t/.004)*np.clip((d-t)/.03,0,1)
def bell(m,d=.34):                                    # 808-style cowbell, tuned
    t=T(d); F=f(m); sq=lambda x:np.sign(np.sin(2*np.pi*x*t)); s=sq(F)+.75*sq(F*1.504)+.3*sq(F*2)
    s=filt(s,[500,5200],'band'); return np.tanh(s*1.5)*(np.exp(-t*9)+.5*np.exp(-t*60))
K,CL=kick(),clap()
# riff in F# minor (16th grid, two bars of 4)
R=66; riff=[0,None,0,3,None,0,None,-2, 0,None,7,None,5,3,None,1, 0,None,0,3,None,0,None,5, 7,None,8,7,None,3,1,None]
BS=[30,30,33,29]
def bar_riff(b0,beats,g,b=mel,up=0,drive=1):
    for i in range(int(beats*4)):
        r=riff[(i)%32]
        if r is not None: put(b,bell(R+r+up),b0+i*.25,g*(1.15 if i%4==0 else .9),.25*np.sin(i*1.7))
def groove(b0,beats,double=False):
    for i in range(int(beats)):
        b=b0+i; put(drums,K,b,1.0)
        if i%4==3 or (double and i%2==1): put(drums,K,b+.5,.8)
        if i%2==1: put(drums,CL,b,.62)
        for h in range(4 if not double else 8): 
            q=4 if not double else 8; put(drums,hat(.04 if h%2==0 else .025),b+h/q,.20 if h*2%q==0 else .12,.35*(-1)**h)
        put(drums,hat(.16),b+.5,.20)
        r=BS[(i//2)%4]; put(bass,sub(r,B*.92,7 if i%8==7 else 0),b,.62)
        if i%4==1: put(bass,sub(r+12,B*.22),b+.75,.4)
# intro: riff heard through a wall + swelling
intro=bus(); bar_riff(0,7,.5,intro); t=np.arange(len(intro))/SR
lo,mid=filt(intro.T,380).T*1.6,filt(intro.T,1800).T; w=np.clip(t/(7*B),0,1)[:,None]**2; mel+=lo*(1-w)+mid*w
for b in(0,2,4,6): put(bass,sub(30,B*1.6),b,.20+.03*b)
for i,b in enumerate((4,5,6,6.5)): put(drums,K,b,.25+.1*i)
groove(8,16); bar_riff(8,16,.40); bar_riff(16,8,.13,up=12)
groove(28,12,True); bar_riff(28,12,.42); bar_riff(28,12,.16,up=12)
# break: slowed-down riff, air
for i,m in enumerate((0,3,7,5)): put(mel,filt(bell(R-12+m,1.2),1400),24+i*.9,.55,(-.3,.3)[i%2])
t=T(4.2*B); put(fx,filt(sum(2*((f(m)*2**(d/12)*t+rng.random())%1)-1 for m in(42,54,57,61) for d in(-.06,.06)),700)*np.minimum(1,t/.2)*np.clip((4.2*B-t)/.3,0,1),24,.07)
# vocal: pitched down, driven, doubled an octave lower
sr,v=wavfile.read(sys.argv[2]); v=v.astype(float)/32768; nz=np.where(np.abs(v)>.02)[0]; v=v[nz[0]:nz[-1]]
def voice(semi,stretch=1.): return resample(v,int(len(v)*SR/sr*2**(-semi/12)*stretch))
def say(b,g):
    a,c=voice(-3.5),voice(-9); a=np.tanh(filt(a/np.abs(a).max(),140,'high')*2.6); c=np.tanh(filt(c/np.abs(c).max(),2600)*2.2)
    put(vox,a,b,g); put(vox,c,b,g*.38,-.3); print('vox',b,'->',b+len(a)/SR/B,'beats')
    for k in(1,2,3): put(vox,filt(a,[500,3000],'band'),b+k*.5,g*.22*.6**k,.6*(-1)**k)
say(4.1,.62); say(24.65,.66)
cook=voice(-3.5); cook=np.tanh(cook[int(len(cook)*.56):]/np.abs(cook).max()*2.4)
for b in(15.5,23.0,23.25,35.5): put(vox,cook[:int(B*.5*SR)]*np.linspace(1,0,min(len(cook),int(B*.5*SR)))**.4,b,.33)
# risers, impacts, whooshes on the cuts
def riser(b1,beats,g): t=T(beats*B); x=t/t[-1]; put(fx,filt(rng.standard_normal(len(t)),[1200,9000],'band')*x**3+.5*np.sin(2*np.pi*np.cumsum(200*2**(2.5*x))/SR)*x**3,b1-beats,g)
riser(7.55,4,.38); riser(27.55,2.5,.40)
for b,g in((8,.9),(28,1.0),(24,.45)): t=T(1.6); put(fx,np.sin(2*np.pi*(33*t+90*(1-np.exp(-t*14))/14))*np.exp(-t*2.4)+filt(rng.standard_normal(len(t)),4500)*np.exp(-t*6)*.45,b,g*.6)
for b in(10,12,14,16,18,20,22,30,31,32,33,34,36,37,38): t=T(.22); put(fx,filt(rng.standard_normal(len(t)),[700,6000],'band')*(t/.22)**2,b-.55,.20)
t=np.arange(len(mel))/SR/B; duck=np.ones(len(t))
for b in list(range(8,24))+list(range(28,40)): m=(t>=b)&(t<b+.6); duck[m]=np.minimum(duck[m],.30+.70*np.clip((t[m]-b)/.55,0,1))
mel*=duck[:,None]
L=int(SR*1.1); q=np.arange(L)/SR; ir=rng.standard_normal((L,2))*np.exp(-q*6)[:,None]; ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve((mel*.8+vox*.9)[:,i],ir[:,i])[:len(mel)] for i in(0,1)],1)
m=drums*.95+bass*.8+mel*.75+fx+vox*1.15+rv*.22
gate=np.ones(len(m))                                   # dead silence right before each drop
for b in(8,28): a,z=int((b-.42)*B*SR),int(b*B*SR); gate[a-400:a]=np.linspace(1,0,400); gate[a:z]=0
m=(m*gate[:,None])[:n]; m=sosfilt(butter(2,30,'high',fs=SR,output='sos'),m,axis=0)
m=np.tanh(m*1.25)*.86; m[-240:]*=np.linspace(1,0,240)[:,None]
wavfile.write(sys.argv[1],SR,(m*32767).astype(np.int16))
