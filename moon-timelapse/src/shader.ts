const head = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform float T;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
export const VERT = `#version 300 es
in vec2 a; out vec2 uv; void main(){uv=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}`;
// Pass 1: footage + time-lapse sky (moon, star trails, racing clouds) + title
export const SCENE = head + `
uniform sampler2D plate,skyM,moonT; uniform vec2 C,Mc; uniform float Wd,rot,Mr,trail,ct,cover,starA,rise,lit,spin,ecl,bolt; uniform float M[6];
float fbm6(vec2 p){float a=.5,s=0.;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<6;i++){s+=a*n2(p);p=m*p*2.07+3.7;a*=.5;}return s;}
float clouds(vec2 p,float t){
  vec2 q=vec2(p.x*.0105,p.y*.023)*mix(1.,.8,cover); q.x-=t*.34; q.y+=t*.035;
  vec2 w=vec2(fbm(q*1.1+vec2(0.,t*.06)),fbm(q*1.1+5.2)); float d=fbm6(q+w*1.15);
  float big=n2(vec2(p.x*.004-t*.13,p.y*.007+t*.02));
  return smoothstep(.44,.92,d+big*.34-.13+cover*.12);}
vec3 starTrails(vec2 p){
  vec2 r=p-vec2(150.,250.); float R=length(r),an=atan(r.y,r.x)-T*.045; vec3 c=vec3(0);
  float cell=2.3,ri=floor(R/cell),fr=(fract(R/cell)-.5)*cell;
  for(int k=0;k<4;k++){float h=h2(vec2(ri,float(k)*7.7)); if(h<.40)continue; float h3=h1(ri*3.1+float(k)*17.);
    float th=h3*6.2832, da=mod(an-th+6.2832*4.,6.2832); da=6.2832-da; float L=trail*(.75+.5*h);            // tail behind the star
    float along=da<L?pow(1.-da/max(L,1e-3),1.3):0.; float dist=min(da,6.2832-da)*R; float head=exp(-dist*dist*2.2);
    float w=exp(-pow((fr-(h-.7)*1.2)/.42,2.)); float b=pow((h-.4)/.6,2.)*.85+.12;
    c+=mix(vec3(.65,.80,1.),vec3(1.,.86,.68),step(.72,h3))*w*b*(head*1.2+along*.75);} return c;}
void main(){
  vec2 q=(uv-.5)*vec2(1.,16./9.); float cr=cos(rot),sr=sin(rot); q=mat2(cr,sr,-sr,cr)*q; vec2 p=C+q*Wd;
  if(lit<.5){vec2 k=vec2(239.,425.); vec2 j=vec2(M[0]*k.x+M[1]*k.y+M[2],M[3]*k.x+M[4]*k.y+M[5]); p+=(j-vec2(226.,522.))*.35*clamp((Wd-300.)/178.,0.,1.);} // keep some of the handheld shake
  
  vec2 u=(p-vec2(-60.,250.))/vec2(560.,740.); vec3 c=texture(plate,clamp(u,.001,.999)).rgb;
  float m0=p.y<256.?1.:texture(skyM,clamp(u,.001,.999)).r;
  float ridge=(fbm(vec2(p.x*.55,p.y*.25))-.45)*.62*step(100.,p.x);                   // tree line on the hill
  float sky=smoothstep(.36,.64,m0+ridge*(1.-abs(m0*2.-1.)));
  vec3 raw=pow(c,vec3(1./.55))*(p.y<250.?.8:1.);
  float l=dot(c,vec3(.25,.55,.2)); vec3 g=mix(vec3(l),c,mix(.50,1.12,smoothstep(.20,.62,max(c.r,max(c.g,c.b)))));
  g*=mix(vec3(.84,1.0,1.04),vec3(1.03,1.,1.),smoothstep(.08,.55,l));
  g=max(g-.06,0.)*1.1; g=mix(g*g*1.7,g,smoothstep(.02,.42,max(g.r,max(g.g,g.b)))*.75+.25);
  // --- sky
  float md=length(p-Mc), e=md/Mr; float hz=clamp((p.y-60.)/620.,0.,1.);
  vec3 warm=mix(vec3(1.,.70,.40),vec3(1.,.955,.88),rise);                             // golden at the horizon, silver when high
  vec3 sk=mix(vec3(.004,.010,.028),vec3(.022,.050,.105),pow(hz,1.5))*(.6+.7*rise);
  sk+=mix(vec3(.30,.16,.07),vec3(.05,.10,.17),rise)*exp(-pow((p.y-690.)/130.,2.))*.35;
  float moonGlow=exp(-md/(Mr*1.2+10.))*.42+exp(-md/(Mr*2.2+75.))*.34;
  float cl=clouds(p,ct), cl2=clouds(p*1.5+vec2(300.,90.),ct*1.35)*.6;
  float veil=clamp(cl+cl2*.5,0.,1.);
  sk+=starTrails(p)*starA*(1.-smoothstep(.0,.5,veil))*smoothstep(700.,560.,p.y)*(1.-.8*clamp(moonGlow*1.6,0.,1.))*step(1.,e);
  sk+=warm*mix(vec3(.55,.75,1.),vec3(1.),.45)*moonGlow*.62*(1.-ecl);
  // moon disc with real lunar map
  float disc=smoothstep(Mr+.35,Mr-.35,md);
  if(e<1.03){vec2 n=(p-Mc)/Mr; float ca=cos(-.35),sa=sin(-.35); vec2 nr=mat2(ca,sa,-sa,ca)*n; float z=sqrt(max(0.,1.-min(1.,dot(nr,nr))));
    vec2 tuv=vec2(fract(.5+(atan(nr.x,z)+spin)/6.2832),.5+asin(clamp(nr.y,-1.,1.))/3.1416);
    float a0=textureLod(moonT,tuv,.4).r, a1=textureLod(moonT,tuv,3.2).r;
    float al=a1+1.15*(a0-a1); al=clamp((al-.30)/.60,0.,1.); al=.13+.80*pow(al,1.35); al*=mix(.74,1.,pow(z,.45));
    sk=mix(sk,warm*al*mix(1.12,1.02,smoothstep(45.,72.,Mr)),disc);}
  if(ecl>.001){ // the dark disc slides over the moon, corona bursts out
    vec2 sd=Mc+Mr*vec2(2.1,-.9)*(1.-ecl); float ds=length(p-sd)/Mr; float cov=smoothstep(1.012,.992,ds); float tot=smoothstep(.72,1.,ecl);
    sk=mix(sk,vec3(.004,.004,.008),cov*max(disc,step(1.,e)*tot));
    vec2 cd=normalize(p-Mc+1e-4); float an=atan(cd.y,cd.x); float rays=fbm(vec2(cos(an)*3.1+7.,sin(an)*3.1+T*.35)*1.7)*.65+fbm(vec2(cos(an)*9.,sin(an)*9.+T*.5)*1.6)*.55;
    float x=max(e-1.,0.); vec3 cor=vec3(1.,.93,.86)*(exp(-x*9.)*1.5+exp(-x*2.6)*rays*rays*1.9)+vec3(1.,.25,.2)*exp(-x*34.)*.9;
    sk+=cor*step(.995,e)*tot; vec2 bp=Mc+Mr*vec2(-.80,.60); float bd=length(p-bp)/Mr; float dia=smoothstep(.70,.93,ecl)*(1.15-.35*ecl);
    sk+=vec3(1.,.97,.92)*(exp(-bd*bd*160.)*2.6+exp(-bd*5.5)*.55)*dia; }
  // clouds: dark bodies, silver edges lit by the moon
  float li=exp(-md/(Mr*1.5+60.)); float edge=veil*(1.-veil)*4.;
  float tex=fbm(p*vec2(.035,.07)+vec2(-ct*1.1,0.)); vec3 cc=mix(vec3(.035,.050,.080),vec3(.060,.085,.125),hz)*(.55+.9*rise)*(.45+1.1*tex)+warm*li*(.20+.35*tex+.62*edge)+warm*vec3(.8,.9,1.)*edge*(.05+.06*rise);
  float op=veil*mix(.90,.62-.34*smoothstep(45.,72.,Mr),disc); op*=1.-.75*smoothstep(.0,.4,ecl);
  float fl=bolt*pow(max(0.,sin(T*31.)*sin(T*13.+1.)),2.); cc+=vec3(.70,.66,1.)*fl*veil*smoothstep(.35,.8,fbm(p*.012+floor(T*5.)*3.7))*1.5; sk=mix(sk,cc,op);
  // the real clouds from the clip stay near the horizon
  float ps=smoothstep(.16,.45,l)*smoothstep(35.,95.,distance(p,vec2(250.,640.)))*smoothstep(330.,430.,p.y);
  sk+=g*ps*.45;
  // --- land: moonlight grows, cloud shadows sweep over
  float sh=clouds(vec2(p.x*1.2,p.y*.4+200.),ct); g*=mix(.62,1.,smoothstep(.15,.5,l))*(.86+.35*rise*(1.-.8*sh));
  g+=warm*vec3(.6,.8,1.)*.030*rise*(1.-sh)*smoothstep(.02,.2,l);
  g=mix(g,sk,sky);
  vec3 col=mix(raw,g,lit);
  o=vec4(col,1.);
}`;
// Pass 2: bright areas only, mip-mapped afterwards for bloom
export const BRIGHT = head + `
uniform sampler2D src; void main(){vec3 c=texture(src,vec2(uv.x,1.-uv.y)).rgb; float m=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.45,.95,m),1.);}`;
// Pass 3: beat effects (zoom blur, RGB split, shockwave, kaleidoscope, shake), lake, grade
export const FINAL = head + `
uniform sampler2D src,br; uniform float lake,wl,moonK,lit,blur,split,ring,ringA,invert,kal,flash,dark,pulse,tk; uniform vec2 mp; uniform vec3 sh,ta,tb;
const float AR=16./9.;
vec3 S(vec2 u){u=1.-abs(1.-mod(u,2.)); return texture(src,vec2(u.x,1.-u.y)).rgb;}      // mirrored edges, never black
vec3 blo(vec2 u,float l){u=1.-abs(1.-mod(u,2.)); u.y=1.-u.y; vec2 s=vec2(textureSize(br,0))/exp2(l); vec2 q=u*s-.5,i=floor(q),f=q-i; vec2 w=f*f*(3.-2.*f);
  vec2 e=1./s; return mix(mix(textureLod(br,(i+.5)*e,l).rgb,textureLod(br,(i+vec2(1.5,.5))*e,l).rgb,w.x),mix(textureLod(br,(i+vec2(.5,1.5))*e,l).rgb,textureLod(br,(i+1.5)*e,l).rgb,w.x),w.y);}
vec3 glow(vec2 u){vec3 b=blo(u,2.)*.22+blo(u,3.)*.22+blo(u,4.)*.26+blo(u,5.)*.30+blo(u,6.)*.35; return b*mix(.2,.62+.55*pulse,lit);}
vec3 screen(vec3 a,vec3 b){return 1.-(1.-min(a,1.))*(1.-min(b,.95));}
vec3 look(vec2 u){return screen(S(u),glow(u));}
vec3 water(vec2 u){ float d=u.y-wl, z=1./(d*2.2+.035);
  float a=n2(vec2(u.x*5.*z*.35+T*.5,z*5.5+T*2.2))-.5, b=n2(vec2(u.x*13.*z*.35-T*.7,z*13.+T*3.4))-.5;
  float amp=smoothstep(0.,.25,d); vec2 rp=vec2(a*.022+b*.010,(a*.030+b*.022))*(.18+amp); rp.x+=pulse*.012*sin(d*90.-T*30.)*amp;
  vec3 c=vec3(0.); float W=0.; for(int i=-3;i<=3;i++){float k=float(i)*1.3+(h2(gl_FragCoord.xy*.37+float(i)*3.1+fract(T))-.5),w=exp(-k*k*.12); vec2 m=vec2(u.x+rp.x,2.*wl-u.y+rp.y+k*(.0016+.0055*amp)); m.y=min(m.y,wl-.001); c+=look(m)*w;W+=w;}
  c/=W; c*=mix(vec3(.80,.88,1.),vec3(.52,.62,.80),amp); float sp=pow(max(0.,a+b+.15),3.); c+=c*sp*2.2;
  float path=exp(-pow((u.x-mp.x)/(.05+d*.36),2.)); float gl=smoothstep(.50,.86,n2(vec2(u.x*16.*z*.30+T*.6,z*17.+T*3.6))*.62+n2(vec2(u.x*34.*z*.30-T*.9,z*39.-T*4.1))*.42);
  c+=vec3(1.,.93,.80)*path*(gl*(1.1+.8*pulse)+.05)*moonK*smoothstep(0.,.03,d); return c*(smoothstep(0.,.006,d)*.6+.4)+vec3(.05,.08,.13)*exp(-d*70.);}
void main(){
  vec2 u=(uv-.5)*vec2(1.,AR); float cr=cos(sh.z),sr=sin(sh.z); u=mat2(cr,sr,-sr,cr)*u*(1.-.02*pulse)+sh.xy;
  float pn=0.,bar=0.; if(kal>0.){float y=(u.y/AR+.5)*3.; pn=clamp(floor(y),0.,2.); float l=fract(y)-.5; bar=smoothstep(.478,.488,abs(l)); u=vec2(u.x*(pn==1.?-1.:1.),l*AR/3.)*(pn==1.?.62:.86)+vec2((pn-1.)*(.16-.55*kal),(pn-1.)*.13);}
  vec2 m=(mp-.5)*vec2(1.,AR);
  vec2 dm=u-m; float R=length(dm); float wv=exp(-pow((R-ring)/.055,2.))*ringA; u-=dm/max(R,1e-3)*wv*.075;      // shockwave
  vec2 q=u/vec2(1.,AR)+.5; vec3 c;
  if(lake>.5&&q.y>wl){ c=water(q); }
  else { vec2 ctr=mp; vec2 dir=(q-ctr); float am=blur*.32; vec3 sum=vec3(0.),ws=vec3(0.); float jt=h2(gl_FragCoord.xy+fract(T)*53.);
    for(int i=0;i<11;i++){float k=(float(i)+jt)/11.; vec3 w=vec3(smoothstep(.0,.75,k)+.12,1.-abs(k*2.-1.)+.12,smoothstep(1.,.25,k)+.12);   // spectral taps: zoom blur + colour fringe
      float kk=k-.5; vec2 o=dir*(am*k+split*.011*kk*2.)*-1.; vec2 pp=q+o; if(lake>.5) pp.y=min(pp.y,wl-.001); sum+=S(pp)*w; ws+=w;}
    c=screen(sum/ws,glow(q)); }
  c+=wv*vec3(.55,.75,1.)*.22;
  c=mix(c,1.-exp(-c*(1.+c*.55)),lit); c=min(c*mix(1.,1.30,lit),1.); c=mix(c,c*c*(3.-2.*c),.55*lit);
  // duotone grade
  float l=dot(c,vec3(.32,.52,.16)); l=mix(l,smoothstep(.07,1.02,l),tk); vec3 duo=l<.5?mix(vec3(0.),ta+(tb-ta)*l*1.1,smoothstep(0.,.34,l)):mix(ta+(tb-ta)*.55,mix(tb,vec3(1.),.14),(l-.5)*2.); if(pn==1.&&kal>0.) duo=vec3(smoothstep(.06,.8,l)); c=mix(c,duo,tk); c*=1.-bar;
  if(invert>.5){float li=1.-dot(c,vec3(.33)); c=vec3(smoothstep(.10,.95,li));}
  vec2 vg=uv-.5; c*=1.-.95*pow(dot(vg,vg)*1.5,1.4)*lit*(1.-invert);
  c=mix(c,vec3(1.),flash*.85); c*=smoothstep(-.02,.25,T)*(1.-dark);
  c+=(h2(gl_FragCoord.xy*.731+fract(T*7.13)*91.)-.5)*.035*(1.-dark);
  o=vec4(c,1.);
}`;
