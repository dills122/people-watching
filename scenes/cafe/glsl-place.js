// Shaders for the unmoving place: read its shape, light it, repaint its strokes, and lay it behind the people.
import { HEAD, MATHS, LIGHT } from './glsl.js'
const FULL = () => HEAD() + 'void main(){ gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.); }'
// Everything about the place is stored with its top row first.
const SKY = `
uniform sampler2D uNz; float N1(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); ivec2 a=ivec2(i)&255, b=(a+1)&255; return mix(mix(texelFetch(uNz,a,0).r,texelFetch(uNz,ivec2(b.x,a.y),0).r,f.x),mix(texelFetch(uNz,ivec2(a.x,b.y),0).r,texelFetch(uNz,b,0).r,f.x),f.y); }
float N2(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); ivec2 a=ivec2(i)&255, b=(a+1)&255; return mix(mix(texelFetch(uNz,a,0).g,texelFetch(uNz,ivec2(b.x,a.y),0).g,f.x),mix(texelFetch(uNz,ivec2(a.x,b.y),0).g,texelFetch(uNz,b,0).g,f.x),f.y); }
float fbm(vec2 p){ return N1(p)*.6+N2(p*2.1)*.3+N1(p*4.3)*.15; }
float cloud(vec2 p){ p.x+=F[68].w; float v=fbm(p*vec2(.0042,.0105)+vec2(3.,2.))+.35*fbm(p*vec2(.013,.024)+vec2(0.,9.)); return smoothstep(F[67].w,F[67].w+.48,v); }
vec3 heaven(vec2 p){ float t=clamp(p.y/500.,0.,1.), w=1.-p.x/1600.; if(F[66].w<0.) w=p.x/1600.; vec3 c=mix(F[64].rgb,F[65].rgb,vec3(pow(t,1.6),pow(t,1.1),t)); c=mix(c,F[66].rgb,w*.25*abs(F[66].w)*vec3(1.,.35,1.));
  if(F[64].w>0.){ vec3 m=F[69].xyz; float d=distance(p,m.xy); c+=F[64].w*F[69].w*(vec3(.12,.13,.17)*exp(-d/70.)); }
  float k=cloud(p), li=clamp(.5+(cloud(p-vec2(14.,9.))<k ? .5 : -.35),0.,1.); return mix(c,mix(F[67].rgb,F[68].rgb,li),k*.85*F[65].w); }
`
const PATH = `
uniform usampler2D uSt; uniform int uFrom; uniform vec2 uPx;
struct St { vec2 p, a, b, c; float w, fine, z; int layer; bool sky, ground; uint id; };
float b8(uint v, int s){ return float(int(v<<(24-s))>>24); }
St stroke(int i){ uint id=uint(i); uvec4 q=texelFetch(uSt,ivec2(i&2047,i>>11),0); St s; s.id=id; s.p=vec2(q.x&65535u,q.x>>16)/24.; uint fl=q.z>>24; s.layer=int(fl&7u); s.sky=(fl&8u)!=0u; s.ground=(fl&16u)!=0u; float k=s.layer==0 ? .8333 : .41667;
  s.a=s.p+vec2(b8(q.y,0),b8(q.y,8))*k; s.b=s.p+vec2(b8(q.y,16),b8(q.y,24))*k; s.c=s.p+vec2(b8(q.z,0),b8(q.z,8))*k; s.w=float((q.z>>16)&255u)/7.5; s.fine=float(q.w&255u)/255.; s.z=float(q.w>>16)/400.; return s; }
// A ribbon through three points, seven pairs long, a little longer than its path so the ends can be ragged.
out vec2 vQ; flat out vec3 vS; flat out vec4 vR;
void ribbon(St s, float swell){ int i=gl_VertexID>>1; float sd=float((gl_VertexID&1)*2-1), W=max(s.w*.5*swell,.5), L=distance(s.a,s.b)+distance(s.b,s.c), ex=W*.7/max(L,.5), t=mix(-ex,1.+ex,float(i)/6.); vec2 C=2.*s.b-.5*(s.a+s.c), p=mix(mix(s.a,C,t),mix(C,s.c,t),t), d=mix(C-s.a,s.c-C,clamp(t,0.,1.)); if(dot(d,d)<1e-6) d=s.c-s.a+1e-4; d=normalize(d);
  p+=vec2(-d.y,d.x)*sd*(W+.4); vQ=vec2(t*L,sd*(W+.4)/W); vS=vec3(L,W,s.layer==6 ? .75 : s.layer==7 ? 0. : 0.); vR=rnd4(s.id+77777u); gl_Position=vec4(p/vec2(800.,450.)-1.,0.,1.); }
`
export const COVER = `
uniform sampler2D uBr; uniform vec2 uPx; in vec2 vQ; flat in vec3 vS; flat in vec4 vR; float gBr;
float cover(){ float L=vS.x, W=vS.y, t=vQ.x, av=abs(vQ.y), u=clamp(t/L,0.,1.), wd=1.-vS.z*(2.*u-1.)*(2.*u-1.); if(av>wd+.5/W) discard; gBr=texture(uBr,vec2((t*1.5+vR.x*512.)/512.,(vQ.y*.5+.5)*.98+vR.y)).r;
  float o=max(0.,max(-t,t-L)), end=clamp((1.-o/(W*.7))*2.2-vQ.y*vQ.y*.35*step(.001,o),0.,1.); return clamp((wd-av)*W*uPx.x*.9+.1,0.,1.)*end*clamp((gBr-(vS.z>0.||W<1.2 ? .35 : .5)*u*u*.9)*6.+1.,0.,1.); }
`
export const placePrograms = {
  // position, facing and kind of every point of the place; uMir = -1 looks at it from under the wet ground
  solid: { vs: () => HEAD() + MATHS + `layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; uniform float uMir; out vec3 vN; out float vZ; flat out float vK;
    void main(){ vec3 P=vec3(aP.x,aP.y*uMir,aP.z); vec2 u=vec2(800.*P.z+P.x*960., 492.*P.z-(P.y-2.3)*960.); gl_Position=vec4(u/vec2(800.,450.)-P.z, (140.5*P.z-140.)/139.5, P.z); vN=aN.xyz; vZ=P.z; vK=aN.w; }`,
    fs: () => HEAD() + `in vec3 vN; in float vZ; flat in float vK; out vec4 o; void main(){ if(vK>1.5/127.) discard; o=vec4(normalize(vN),vZ); }` },
  // what the sun or the cafe's own light can reach
  cast: { vs: () => HEAD() + `layout(location=0) in vec3 aP; uniform int uWhich; void main(){ vec4 p=vec4(aP,1.); if(uWhich==0) gl_Position=vec4(dot(F[10],p),dot(F[11],p),dot(F[12],p),1.); else if(uWhich==1) gl_Position=vec4(dot(F[13],p),dot(F[14],p),dot(F[15],p),1.); else { float w=-(aP.z-F[57].z); gl_Position=vec4(dot(F[16],p),dot(F[17],p),(30.3*w-18.)/29.7,w); } }`, fs: () => HEAD() + 'void main(){}' },
  castLeaf: { vs: () => HEAD() + MATHS + `layout(location=0) in vec4 aL; layout(location=1) in vec4 aM; uniform int uWhich; void main(){ float r=fract(aM.w); if(r>F[70].x){ gl_Position=vec4(2.,2.,2.,1.); return; } vec3 n=normalize(aM.xyz), u=normalize(cross(n,abs(n.y)>.9 ? vec3(1,0,0) : vec3(0,1,0))), v=cross(n,u); vec2 c=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1)*.6; vec4 p=vec4(aL.xyz+(u*c.x+v*c.y)*aL.w*1.15,1.); gl_Position=uWhich==0 ? vec4(dot(F[10],p),dot(F[11],p),dot(F[12],p),1.) : vec4(dot(F[13],p),dot(F[14],p),dot(F[15],p),1.); }`, fs: () => HEAD() + 'void main(){}' },
  // the lit study under the paint
  study: { vs: FULL, fs: () => HEAD() + MATHS + LIGHT + SKY + `
    uniform sampler2D uG, uOwn, uGlow, uAo, uMirror, uLit; uniform highp usampler2D uWhat; uniform int uM; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
    void main(){ vec2 u=gl_FragCoord.xy/(uM==1 ? .75 : 1.5), X=uM==1 ? u : u+bend(u); ivec2 sz=textureSize(uG,0), q=clamp(ivec2(X*(uM==1 ? .75 : 1.5)),ivec2(0),sz-1); vec4 g=texelFetch(uG,q,0); o1=o2=vec4(1.);
      if(g.w<=0.){ vec3 c=heaven(uM==1 ? vec2(u.x,984.-u.y) : u); // the street gives back the sky above it
        o0=vec4(uM==1 ? c : tone(c),1.); return; }
      float z=g.w; vec3 V=vec3((X.x-800.)/960.,-(X.y-492.)/960.,1.), P=vec3(0.,2.3,0.)+V*z; vec3 N=normalize(g.xyz); if(uM==1){ if(N.x*P.x+N.y*(2.3-P.y)+N.z*P.z>0.) N=-N; P.y=-P.y; } else if(dot(N,V)>0.) N=-N;
      vec3 al=s2l(texelFetch(uOwn,q,0).rgb), gl=s2l(texelFetch(uGlow,q,0).rgb)*2.6; uvec4 w=texelFetch(uWhat,q,0); float on=texelFetch(uLit,ivec2(int(w.r),0),0).r, glass=max(0.,float(w.g)/255.*2.-1.), gloss=w.g<128u ? float(w.g)/127. : .6, wet=float(w.b)/255., a=uM==1 ? .85 : texture(uAo,(vec2(q)+.5)/vec2(sz)).r;
      if(wet>.01){ float k=clamp((wet-.13)/.5,0.,1.); al*=mix(1./mix(1.,.6,k),1.,F[70].y); wet*=mix(.12,1.,F[70].y)*F[70].w; } // drier stones are paler and give nothing back
      vec3 E=vec3(0.,2.3,0.)-P; E=normalize(E); vec3 am=ambient(P,N)*a, sunL=vec3(0.); float nl=dot(N,-F[2].xyz), sp=0.; if(F[2].w>0.&&nl>0.){ float s=still(P,N); sunL=F[3].rgb*nl*s; vec3 h=normalize(E-F[2].xyz); sp=pow(max(0.,dot(h,N)),28.)*gloss*s; }
      vec3 lp=lamps(P,N), so=spill(P,N); vec3 em=gl*on+F[4].rgb*.5*glass*(1.-on);
      if(F[70].z>0.){ float sn=F[70].z*smoothstep(.55,.9,N.y+.25*vn(P.xz*3.+P.y))*step(g.w,200.); al=mix(al,vec3(.8,.82,.88),sn); }
      vec3 base=al*(am+lp)+em, C=base+al*so+al*sunL+F[3].rgb*sp, C0=base+al*so, C1=base+al*sunL+F[3].rgb*sp;
      if(uM==1){ vec3 c=C; fog(c,P); o0=vec4(c,1.); return; }
      if(wet>.01){ vec2 at=vec2(q); float n1=N1(P.xz*vec2(1.7,3.1)), n2=N2(P.xz*vec2(6.,11.)), st=.34*1350./z, ws=0.; vec3 rr=vec3(0.); for(int i=0;i<7;i++){ float t=(float(i)/6.-.5)*2., W=1.2-abs(t); rr+=texelFetch(uMirror,clamp(ivec2((at+vec2((n1*5.+n2*3.)*2.2,t*st+n2*5.))*.5),ivec2(0),textureSize(uMirror,0)-1),0).rgb*W; ws+=W; } rr*=1.45/ws; C=C*(1.-wet*.55)+rr*wet; C0=C0*(1.-wet*.55)+rr*wet; C1=C1*(1.-wet*.55)+rr*wet;
        // close by, the tilted setts catch the house front higher up than a flat mirror would, and in the evening it is gold
        float band=smoothstep(400.,560.,X.x+n1*70.)*smoothstep(1010.,850.,X.x+n1*70.)*smoothstep(792.,890.,X.y+n2*34.+n1*30.);
        if(band>.01){ vec3 F_=vec3(0.,0.,-1.), Q=vec3(-1.6,6.4,11.5); float nf=max(0.,F[2].z); vec3 sf=F[2].w>0.&&nf>0. ? F[3].rgb*nf*(still(Q,F_)+still(Q+vec3(1.8,1.5,0.),F_)+still(Q+vec3(-1.2,3.,0.),F_))/3. : vec3(0.), wall=vec3(.66,.5,.27)*wet*band*1.15; C0+=wall*ambient(Q,F_)*.5; C1+=wall*sf; C+=wall*(ambient(Q,F_)*.5+sf); } }
      fog(C,P); fog(C0,P); fog(C1,P); vec3 c=tone(C); o0=vec4(c,wet); o1=vec4(clamp(tone(C0)/max(c,.004),0.,1.),1.); o2=vec4(clamp(tone(C1)/max(c,.004),0.,1.),1.); }` },
  // the strokes themselves, each taking one colour from the study
  paint: { vs: () => HEAD() + MATHS + `uniform sampler2D uStudy;` + PATH + `flat out vec4 vC;
    const float LOD[8]=float[8](3.7,2.65,1.4,.4,0.,0.,1.4,2.); const float AMT[8]=float[8](1.1,1.,.9,.7,.4,.3,0.,0.); const float BRK[8]=float[8](.1,.1,.1,.05,0.,0.,0.,0.); 
    void main(){ St s=stroke(gl_InstanceID+uFrom); ribbon(s,1.); vec3 c=textureLod(uStudy,s.p/vec2(1600.,900.),LOD[s.layer]).rgb; vec4 r=rnd4(s.id); float op=.96;
      if(s.layer==6){ float L=toLab(c).x; c=r.x<.7 ? fromLab(vec3(min(.27,L*.55)+L*.16,.008,-.035)) : fromLab(vec3(min(.3,L*.6)+L*.16,.04,.025)); op=.72; } else if(s.layer==7){ float L=toLab(c).x, k=clamp((s.z-14.)/42.,0.,.8); c=mix(fromLab(vec3(.1+L*.22+.05*r.x,.0,-.022)),c*.8,k); op=.9*(1.-.6*k); } else { float brk=BRK[s.layer]*(s.sky ? .3 : s.ground ? .55 : 1.); c=tint(c,AMT[s.layer],brk,1.-.72*s.fine,r,s.p); }
      vC=vec4(c,op); }`,
    fs: () => HEAD() + COVER + `flat in vec4 vC; out vec4 o; void main(){ float a=vC.a*cover(); if(a<.01) discard; o=vec4(vC.rgb*(1.+(gBr-.5)*(vS.y<2.5 ? .14 : .27)),a); }` },
  // for each point of the finished surface: where its stroke took its colour, and how far away that is
  anchor: { vs: () => HEAD() + MATHS + PATH + `flat out vec4 vA; void main(){ St s=stroke(gl_InstanceID+uFrom); ribbon(s,1.); if(s.layer==6) gl_Position=vec4(2.,2.,2.,1.); vA=vec4(s.p,s.z,s.ground ? 1. : s.sky ? 2. : 0.); }`,
    fs: () => HEAD() + COVER + `flat in vec4 vA; layout(location=0) out vec4 o; void main(){ if(cover()<.5) discard; o=vA; }` },
  ridge: { vs: () => HEAD() + MATHS + PATH + `void main(){ St s=stroke(gl_InstanceID+uFrom); ribbon(s,1.); }`, fs: () => HEAD() + COVER + `out vec4 o; void main(){ float a=cover(), av=abs(vQ.y); o=vec4(clamp((gBr*.8+av*av*.35)*vS.y*.36*(vS.y<1.8 ? .6 : 1.),0.,4.)/4.,0.,0.,a*.85); }` },
  // How much sun, and how much of the cafe's light, gets past the people to each part of the place. A small sheet, looked up once for every stroke;
  // the edges are soft, softer further from the lamp where shadows sweep faster, so that each stroke turns dark or light over several frames.
  veil: { vs: FULL, fs: () => HEAD() + MATHS + LIGHT + `
    uniform sampler2D uG; uniform sampler2DShadow uShut; out vec4 o; const vec2 RING[8]=vec2[8](vec2(.95,.2),vec2(.1,.97),vec2(-.89,.4),vec2(-.65,-.72),vec2(.5,-.84),vec2(.35,.3),vec2(-.4,.1),vec2(.05,-.42));
    void main(){ o=vec4(1.); vec2 u=gl_FragCoord.xy*2.5, X=u+bend(u); vec4 g=texelFetch(uG,clamp(ivec2(X*1.5),ivec2(0),textureSize(uG,0)-1),0); float z=g.w; if(z<=0.||z>30.) return; vec3 P=vec3((X.x-800.)/960.*z,2.3-(X.y-492.)/960.*z,z), N=normalize(g.xyz); if(dot(N,vec3(0.,2.3,0.)-P)<0.) N=-N;
      if(F[2].w>0.){ vec3 q=nearUV(P+N*.03); if(all(lessThan(abs(q.xy-.5),vec2(.49)))){ float s=0.; for(int i=0;i<8;i++) s+=texture(uLive,vec3(q.xy+RING[i]*.0052,q.z-F[3].w*.7)); vec2 e=abs(q.xy-.5); o.r=mix(s/8.,1.,smoothstep(.45,.49,max(e.x,e.y))); } }
      if(F[19].y>0.){ vec4 p=vec4(P,1.); float w=-(P.z-F[57].z); if(w>.3){ vec2 q=vec2(dot(F[16],p),dot(F[17],p))/w*.5+.5; if(all(lessThan(abs(q-.5),vec2(.494)))){ vec2 e=abs(q-.5); float s=0., far=1.+3.4*smoothstep(.12,.42,max(e.x,e.y)); for(int i=0;i<8;i++) s+=texture(uShut,vec3(q+RING[i]*vec2(.0045,.007)*far,(30.3*w-18.)/(29.7*w)*.5+.5-.0009)); o.g=mix(s/8.,1.,smoothstep(.45,.494,max(e.x,e.y))); } } } }` },
  // the finished place under tonight's people: two moments of light blended, shadows and reflections laid stroke by stroke
  back: { vs: FULL, fs: () => HEAD() + MATHS + `
    uniform sampler2D uK0, uK1, uAnchor, uRidge, uR1, uR2, uGhost, uTouch, uStudy, uVeil; uniform float uMix; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
    void main(){ vec2 u=F[0].xy+vec2(gl_FragCoord.x, F[0].w*F[1].x-gl_FragCoord.y)/F[1].x, uv=u/vec2(1600.,900.); vec3 c=mix(textureLod(uK0,uv,0.).rgb,textureLod(uK1,uv,0.).rgb,uMix); vec4 A=texelFetch(uAnchor,clamp(ivec2(uv*vec2(textureSize(uAnchor,0))),ivec2(0),textureSize(uAnchor,0)-1),0); gl_FragDepth=1.; o1=vec4(textureLod(uRidge,uv,0.).r,0.,0.,1.);
      if(A.w>1.5&&F[64].w>0.){ // stars and moon, single loaded touches over the finished sky
        vec2 g=floor(u/24.), o=u-(g+.5+.32*vec2(h21(g+11.),h21(g+vec2(70.,31.))))*24.; float s=h21(g+vec2(5.,90.))*.5+.5, th=s*40.; o=vec2(o.x*cos(th)+o.y*sin(th),o.y*cos(th)-o.x*sin(th)); if(s>.72) c=mix(c,vec3(.98,.93,.72),F[64].w*(.35+.6*fract(s*77.))*(1.-smoothstep(.6,1.5,length(o*vec2(.55,1.)))));
        vec2 m=(u-F[69].xy)/F[69].z; float w=vn(u*.45)*.09, lit=(1.-smoothstep(.93,1.,length(m)+w))*smoothstep(-.06,.06,m.x*F[71].z-cos(F[71].y*6.2832)*sqrt(max(0.,1.-m.y*m.y))+w); c=mix(c,vec3(.99,.96,.82)*(.95+.06*vn(u*.3)),lit*clamp(F[69].w*1.6,0.,1.)); }
      if(A.z>0.){ vec2 X=A.xy+bend(A.xy), at=A.xy/vec2(1600.,900.); float z=A.z; vec3 P=vec3((X.x-800.)/960.*z,2.3-(X.y-492.)/960.*z,z); bool ground=A.w>.5; if(!ground) gl_FragDepth=clamp(depthOf(z)+.00001,0.,1.);
        if(z<30.){ vec2 v=textureLod(uVeil,at,0.).rg; if(F[2].w>0.) c*=mix(textureLod(uR1,at,0.).rgb,vec3(1.),v.r); if(F[19].y>0.) c*=mix(textureLod(uR2,at,0.).rgb,vec3(1.),v.g);
          if(ground){ c*=textureLod(uTouch,at,1.).r; float wet=textureLod(uStudy,at,0.).a; if(wet>.02){ float ws=0.; vec4 g=vec4(0.); float n1=vn(P.xz*vec2(1.7,3.1)), n2=vn(P.xz*vec2(6.,11.)+7.), st=.34*900./z; vec2 ou=(A.xy-F[0].xy)/F[0].zw, sc=1./F[0].zw; for(int i=0;i<5;i++){ float t=(float(i)/4.-.5)*2., W=1.2-abs(t); vec2 q=ou+vec2((n1*5.+n2*3.)*1.4,t*st+n2*3.)*sc; g+=textureLod(uGhost,vec2(q.x,1.-q.y),0.)*W; ws+=W; } g/=ws; c=mix(c,g.rgb/max(g.a,.01),min(.8,g.a*wet*1.05)); } } } }
      o0=vec4(c,1.); }` },
  // leaves: one touch each, stirring in the wind
  leaf: { vs: () => HEAD() + '#define QUICK\n' + MATHS + LIGHT + `uniform sampler2D uLeaf; out vec2 vQ; flat out vec3 vS; flat out vec4 vR; flat out vec4 vC; uniform vec3 uHue[10];
    void main(){ gl_Position=vec4(2.,2.,2.,1.); int id=gl_VertexID>>2, k=gl_VertexID&3; ivec2 tx=ivec2((id&511)*2,id>>9); vec4 aL=texelFetch(uLeaf,tx,0), aM=texelFetch(uLeaf,tx+ivec2(1,0),0); float r=fract(aM.w); int h=int(aM.w); vec4 R=rnd4(uint(id)+991u); float gone=F[70].x-r; if(gone<=0.) return; float t=F[1].y, wv=F[1].z; vec3 P=aL.xyz, N=normalize(aM.xyz); float g=sin(t*1.3+P.x*.9+P.z*.7)+.5*sin(t*2.9+P.x*2.3+P.y*1.7), fl=sin(t*(5.+4.*R.x)+R.y*40.); P+=vec3(.05*g+.012*fl,.02*g*R.z+.01*fl,.02*g)*wv; N=normalize(N+vec3(.25*fl,.1*fl,0.)*wv);
      vec3 E=normalize(vec3(0.,2.3,0.)-P); if(dot(N,E)<0.) N=-N; float ppm=960./P.z, th=1.5*vn(P.xy*vec2(.9,1.3)+P.z+3.)+(R.w-.5)*1.5-.15+.25*fl*wv; vec2 s=unbend(straight(P)), e=vec2(cos(th),sin(th)*.8), f=vec2(-e.y,e.x); float big=aL.w*ppm*min(1.,gone*12.), L=max(big*(.56+.3*R.y),.9), W=max(big*(.31+.09*R.x),.7); vec2 c=vec2((k&1)*2-1,(k>>1)*2-1); 
      gl_Position=place(s+e*c.x*(L+W*.4)+f*c.y*W*1.1,P.z); vec3 mass=P*vec3(.8,1.1,.8); int hm=int(clamp(vn(mass.xy+mass.z*.7)*2.4+2.,0.,4.)); if(R.z<.62) h=hm; vec3 al=mix(uHue[h],uHue[5+h],smoothstep(R.x*.6+r*.4-.2,R.x*.6+r*.4+.2,F[71].x)); float nl=dot(N,-F[2].xyz), thr=max(0.,nl)+.62*max(0.,-nl)+.16; float sun=F[2].w>0. ? still(P,N) : 0.; float deep=smoothstep(-.45,.5,vn(mass.xy*1.3+P.z+9.)+(R.y-.5)*.5); vec3 lt=sky2(N)*(.8+.4*N.y+.3*deep)+F[3].rgb*(thr*sun+.15*F[2].w*deep)+lamps(P,N)*.8+.05*F[4].rgb; vec3 col=al*lt; fog(col,P); col=tint(tone(col),.45,.02,.7,R,s); vC=vec4(col,1.); vQ=vec2((c.x*.5+.5)*L*2.+(c.x*W*.4),c.y*1.1); vS=vec3(L*2.,W,.17); vR=R; }`,
    fs: () => HEAD() + COVER + `flat in vec4 vC; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main(){ float a=cover(); if(a<.02) discard; o0=vec4(vC.rgb*(1.+(gBr-.5)*.25),a); o1=vec4(gBr*.5,0.,0.,a*.8); }` },
  // the soft darkness where something touches the ground
  touch: { vs: () => HEAD() + MATHS + `layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; out vec2 vQ; flat out float vA; void main(){ vec2 c=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1); vQ=c; vA=a1.z; float co=cos(a1.y), si=sin(a1.y); vec2 d=vec2(co*c.x*a0.w+si*c.y*a1.x,-si*c.x*a0.w+co*c.y*a1.x); vec3 P=vec3(a0.x+d.x,a0.y+.01,max(2.,a0.z+d.y)); vec2 u=unbend(straight(P)); gl_Position=vec4(u/vec2(800.,450.)-1.,0.,1.); }`, fs: () => HEAD() + `in vec2 vQ; flat in float vA; out vec4 o; void main(){ float d=dot(vQ,vQ), a=1.-vA*(1.-smoothstep(0.,1.,d)); o=vec4(a,a,a,1.); }` }
}
