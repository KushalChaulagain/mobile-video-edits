# Original synthesized music bed: warm pad (Am-F-C-G), soft kick, shaker. 30 s, 48 kHz stereo.
import numpy as np, wave, sys
sr=48000; dur=30.0; bpm=100; beat=60/bpm; n=int(sr*dur); t=np.arange(n)/sr
def note(m): return 440*2**((m-69)/12)
chords=[[57,60,64,69],[53,57,60,65],[48,55,60,64],[55,59,62,67]]  # Am F C G
bar=4*beat; out=np.zeros((n,2))
for i in range(int(dur/bar)+1):
    s=int(i*bar*sr); e=min(n,int((i+1)*bar*sr)+int(0.4*sr))
    if s>=n: break
    tt=np.arange(e-s)/sr; env=np.minimum(1,tt/0.6)*np.exp(-np.maximum(0,tt-bar)/0.25)
    for k,m in enumerate(chords[i%4]):
        f=note(m)
        for d,pan in ((-0.07,0.25),(0.07,0.75)):
            ff=f*2**(d/12); w=np.sin(2*np.pi*ff*tt)+0.3*np.sin(4*np.pi*ff*tt)+0.12*np.sin(6*np.pi*ff*tt)
            out[s:e,0]+=w*env*(1-pan)*0.05; out[s:e,1]+=w*env*pan*0.05
    bass=note(chords[i%4][0]-12); out[s:e]+= (np.sin(2*np.pi*bass*tt)*env*0.12)[:,None]
for b in range(int(dur/beat)):
    s=int(b*beat*sr)
    if b%2==0:  # kick on 1 and 3
        L=int(0.35*sr); tt=np.arange(min(L,n-s))/sr
        ph=2*np.pi*np.cumsum(50+90*np.exp(-tt*30))/sr
        out[s:s+len(tt)]+=(np.sin(ph)*np.exp(-tt*9)*0.42)[:,None]
    for off in (0.5,):  # off-beat shaker
        s2=int((b+off)*beat*sr); L=int(0.06*sr)
        if s2+L<n:
            nz=np.random.default_rng(b).standard_normal(L); nz=np.diff(nz,prepend=0)
            out[s2:s2+L,0]+=nz*np.exp(-np.arange(L)/sr*60)*0.035; out[s2:s2+L,1]+=nz*np.exp(-np.arange(L)/sr*60)*0.05
fade=int(1.8*sr); out[-fade:]*=np.linspace(1,0,fade)[:,None]; out[:int(0.05*sr)]*=np.linspace(0,1,int(0.05*sr))[:,None]
out/=np.abs(out).max()/0.8
with wave.open(sys.argv[1],'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out*32767).astype('<i2').tobytes())
