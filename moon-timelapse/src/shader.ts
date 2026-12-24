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
uniform sampler2D plate,skyM,txt,moonT; uniform vec2 C,Mc; uniform float Wd,rot,Mr,trail,ct,cover,starA,rise; uniform float M[6];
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
  vec2 s=uv*vec2(478.,850.); vec2 pr=vec2(M[0]*s.x+M[1]*s.y+M[2],M[3]*s.x+M[4]*s.y+M[5]);
  p=mix(p,pr,smoothstep(2.6,1.7,T));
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
  sk+=warm*mix(vec3(.55,.75,1.),vec3(1.),.45)*moonGlow*.62;
  // moon disc with real lunar map
  float disc=smoothstep(Mr+.35,Mr-.35,md);
  if(e<1.03){vec2 n=(p-Mc)/Mr; float ca=cos(-.35),sa=sin(-.35); vec2 nr=mat2(ca,sa,-sa,ca)*n; float z=sqrt(max(0.,1.-min(1.,dot(nr,nr))));
    vec2 tuv=vec2(.5+atan(nr.x,z)/6.2832,.5+asin(clamp(nr.y,-1.,1.))/3.1416);
    float a0=textureLod(moonT,tuv,.4).r, a1=textureLod(moonT,tuv,3.2).r;
    float al=a1+.42*(a0-a1); al=smoothstep(.22,.80,al); al=.34+.72*al; al*=mix(.74,1.,pow(z,.45));
    sk=mix(sk,warm*al*mix(1.02,.80,smoothstep(62.,78.,Mr)),disc);}
  // clouds: dark bodies, silver edges lit by the moon
  float li=exp(-md/(Mr*1.5+60.)); float edge=veil*(1.-veil)*4.;
  float tex=fbm(p*vec2(.035,.07)+vec2(-ct*1.1,0.)); vec3 cc=mix(vec3(.035,.050,.080),vec3(.060,.085,.125),hz)*(.55+.9*rise)*(.45+1.1*tex)+warm*li*(.20+.35*tex+.62*edge)+warm*vec3(.8,.9,1.)*edge*(.05+.06*rise);
  float op=veil*mix(.90,.62,disc); sk=mix(sk,cc,op);
  // the real clouds from the clip stay near the horizon
  float ps=smoothstep(.16,.45,l)*smoothstep(35.,95.,distance(p,vec2(250.,640.)))*smoothstep(330.,430.,p.y);
  sk+=g*ps*.45;
  // --- land: moonlight grows, cloud shadows sweep over
  float sh=clouds(vec2(p.x*1.2,p.y*.4+200.),ct); g*=mix(.62,1.,smoothstep(.15,.5,l))*(.86+.35*rise*(1.-.8*sh));
  g+=warm*vec3(.6,.8,1.)*.030*rise*(1.-sh)*smoothstep(.02,.2,l);
  g=mix(g,sk,sky);
  float Rr=(T-1.97)*1000., dd=distance(p,vec2(250.,640.)); float lit=smoothstep(0.,160.,Rr-dd);
  vec3 col=mix(raw,g,lit);
  float tx=texture(txt,uv).r; col=mix(col,vec3(1.,.97,.92),tx);
  o=vec4(col,1.);
}`;
// Pass 2: bright areas only, mip-mapped afterwards for bloom
export const BRIGHT = head + `
uniform sampler2D src,txt; void main(){vec3 c=texture(src,vec2(uv.x,1.-uv.y)).rgb; float m=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.45,.95,m),1.);}`;
// Pass 3: bloom, lake, snow, bokeh, finish
export const FINAL = head + `
uniform sampler2D src,br; uniform float lake,wl,moonX,moonK;
vec3 blo(vec2 u,float l){u.y=1.-u.y; vec2 s=vec2(textureSize(br,0))/exp2(l); vec2 q=u*s-.5,i=floor(q),f=q-i; vec2 w=f*f*(3.-2.*f);
  vec2 e=1./s; vec3 r=vec3(0); r+=mix(mix(textureLod(br,(i+.5)*e,l).rgb,textureLod(br,(i+vec2(1.5,.5))*e,l).rgb,w.x),mix(textureLod(br,(i+vec2(.5,1.5))*e,l).rgb,textureLod(br,(i+1.5)*e,l).rgb,w.x),w.y); return r;}
vec3 look(vec2 u){vec3 c=texture(src,vec2(u.x,1.-u.y)).rgb;
  vec3 b=blo(u,2.)*.22+blo(u,3.)*.22+blo(u,4.)*.26+blo(u,5.)*.30+blo(u,6.)*.35;
  float on=smoothstep(1.95,2.6,T); b*=mix(.15,.8,on)*(1.+1.6*exp(-pow((T-2.18)/.22,2.)));
  return 1.-(1.-min(c,1.))*(1.-min(b,.95));}
void main(){
  vec2 u=uv; vec3 c; float d=(u.y-wl);
  if(lake>.5&&d>0.){
    float z=1./(d*2.2+.035);
    float a=n2(vec2(u.x*5.*z*.35+T*.35,z*5.5+T*1.5))-.5, b=n2(vec2(u.x*13.*z*.35-T*.5,z*13.+T*2.4))-.5;
    float amp=smoothstep(0.,.25,d); vec2 rp=vec2(a*.022+b*.010,(a*.030+b*.022))*(.18+amp);
    c=vec3(0.); float W=0.; for(int i=-4;i<=4;i++){float k=float(i)+(h2(gl_FragCoord.xy*.37+float(i)*3.1+fract(T))-.5),w=exp(-k*k*.12); vec2 m=vec2(u.x+rp.x+(h2(gl_FragCoord.xy+k)-.5)*.004*amp,2.*wl-u.y+rp.y+k*(.0016+.0055*amp)); m.y=min(m.y,wl-.001); c+=look(clamp(m,.001,.999))*w;W+=w;}
    c/=W; c*=mix(vec3(.80,.88,1.),vec3(.52,.62,.80),amp);
    float sp=pow(max(0.,a+b+.15),3.); c+=c*sp*2.2; c+=vec3(.01,.02,.05)*(1.-amp*.5);
    float path=exp(-pow((u.x-moonX)/(.035+d*.34),2.)); float gl=smoothstep(.50,.86,n2(vec2(u.x*16.*z*.30+T*.6,z*17.+T*2.6))*.62+n2(vec2(u.x*34.*z*.30-T*.9,z*39.-T*3.1))*.42); c+=vec3(1.,.93,.80)*path*(gl*1.15+.05)*moonK*smoothstep(0.,.03,d); c*=smoothstep(0.,.006,d)*.6+.4; c+=vec3(.09,.14,.22)*exp(-d*70.)*.45;           // mist on the shoreline
  } else { c=look(u); if(lake>.5) c+=vec3(.09,.14,.22)*exp(d*55.)*.35; }
  float on=smoothstep(2.05,3.2,T);
  // finish
  c=1.-exp(-c*(1.+c*.55)); c=min(c*1.27,1.); c=mix(c,c*c*(3.-2.*c),.30*on);
  vec2 vg=(u-.5)*vec2(1.,1.15); c*=1.-on*.75*pow(dot(vg,vg)*1.5,1.5);
  for(int i=0;i<3;i++){float b=i==0?8.:(i==1?14.:18.); c+=vec3(.55,.60,.70)*exp(-pow((T-b)/.09,2.))*.55;}   // flash on each musical hit
  c*=smoothstep(28.,27.1,T)*smoothstep(-.05,.35,T);
  c+=(h2(gl_FragCoord.xy*.731+fract(T*7.13)*91.)-.5)*.022;
  o=vec4(c,1.);
}`;
