// The shaders. Units on the canvas are those of the concept: 1600 x 900. The world is in metres; the eye is at (0, 2.3, 0) and looks along +z.
export const FRAME = 80
const HEAD = multi => `#version 300 es
${multi ? '#extension GL_ANGLE_multi_draw : require\n' : ''}precision highp float; precision highp int; precision highp sampler2DShadow; precision highp usampler2D;
layout(std140) uniform Fr { vec4 F[${FRAME}]; };
`
const MATHS = `
float s2l1(float v){ return v<=.04045 ? v/12.92 : pow((v+.055)/1.055, 2.4); }
vec3 s2l(vec3 v){ return vec3(s2l1(v.r), s2l1(v.g), s2l1(v.b)); }
vec3 l2s(vec3 v){ return mix(max(v,0.)*12.92, 1.055*pow(max(v,1e-6), vec3(1./2.4))-.055, step(.0031308, v)); }
vec3 toLab(vec3 c){ c=s2l(c); float l=pow(max(0.,dot(c,vec3(.4122214708,.5363325363,.0514459929))),1./3.), m=pow(max(0.,dot(c,vec3(.2119034982,.6806995451,.1073969566))),1./3.), s=pow(max(0.,dot(c,vec3(.0883024619,.2817188376,.6299787005))),1./3.);
  return vec3(.2104542553*l+.793617785*m-.0040720468*s, 1.9779984951*l-2.428592205*m+.4505937099*s, .0259040371*l+.7827717662*m-.808675766*s); }
vec3 fromLab(vec3 q){ float l=pow(q.x+.3963377774*q.y+.2158037573*q.z,3.), m=pow(q.x-.1055613458*q.y-.0638541728*q.z,3.), s=pow(q.x-.0894841775*q.y-1.291485548*q.z,3.);
  return clamp(l2s(vec3(4.0767416621*l-3.3077115913*m+.2309699292*s, -1.2684380046*l+2.6097574011*m-.3413193965*s, -.0041960863*l-.7034186147*m+1.707614701*s)),0.,1.); }
uint pack8(vec4 v){ uvec4 q=uvec4(clamp(v,0.,1.)*255.+.5); return q.x|(q.y<<8)|(q.z<<16)|(q.w<<24); }
vec4 unpack8(uint q){ return vec4(q&255u,(q>>8)&255u,(q>>16)&255u,q>>24)/255.; }
uint hash(uint x){ x^=x>>16u; x*=0x45d9f3bu; x^=x>>15u; x*=0x2c1b3c6du; x^=x>>16u; return x; }
vec4 rnd4(uint i){ uint a=hash(i*4u+1u), b=hash(a+0x9e3779b9u); return vec4(a&65535u, a>>16u, b&65535u, b>>16u)/65535.; }
float h21(vec2 p){ uvec2 q=uvec2(ivec2(floor(p))+32768); return float(hash(q.x*1973u+q.y*9277u)&65535u)/32767.5-1.; }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
// The concept bends its picture a little so nothing is ruler-straight. bend() says where a painted point looks in the straight view.
vec2 bend(vec2 p){ vec2 q=p/vec2(1600.,900.); return vec2(9.*sin(q.y*5.+q.x*2.)+26.*(q.x-.42)*(q.y-.55)+5.*sin(q.x*9.), 8.*sin(q.x*6.5+1.)+5.*sin(q.x*15.+q.y*4.))/1.5; }
vec2 unbend(vec2 P){ vec2 p=P-bend(P); p=P-bend(p); return P-bend(p); }
vec2 straight(vec3 P){ return vec2(800.+P.x/P.z*960., 492.-(P.y-2.3)/P.z*960.); }
vec4 place(vec2 u, float z){ vec2 n=(u-F[0].xy)/F[0].zw*2.-1.; return vec4(n.x*z, -n.y*z, (140.5*z-140.)/139.5, z); } // near .5, far 140
float depthOf(float z){ return ((140.5*z-140.)/139.5/z)*.5+.5; }
// Filmic shoulder and a slightly richer colour, as in the concept. F[4].w is the exposure.
vec3 tone(vec3 c){ float l=dot(c,vec3(.3,.5,.2)); vec3 v=max(vec3(0.), c+(c-l)*.1)*F[4].w; return l2s(clamp(v*(1.+v/9.)/(1.+v*.82),0.,1.)); }
// Colour the way a loaded brush leaves it: hue wanders, shade leans violet, light leans gold, and now and then a stroke is the opposite colour.
vec3 tint(vec3 c, float amt, float brk, float f, vec4 r, vec2 at){ vec3 q=toLab(c); float n=vn(at*vec2(.02,.025)+5.), C=length(q.yz), h=atan(q.z,q.y)+((r.x-.5)*.5+n*.22)*amt*f, k=C*(1.12+(r.y-.5)*.3*f); q.x+=(r.z-.5)*.07*amt*(.4+.6*f);
  float a=cos(h)*k, b=sin(h)*k; if(q.x<.5) b-=.01*(.4+.6*f); else if(b>0.) b+=.012;
  float t=fract(r.w*17.3); if(r.w<brk*f){ float g=.4+.6*smoothstep(.3,.62,q.x); if(b<-.005){ a+=(.05+.04*t)*g; b+=.055*g; } else { a+=(t<.5 ? -.05 : .025)*g; b-=.075*g; } }
  return fromLab(vec3(clamp(q.x,.05,.985),a,b)); }
`
export const LIGHT = `
uniform sampler2DShadow uNear, uFar, uLive, uSpill;
bool inside(vec3 P){ return P.z>12.55 && P.y<3.5 && (P.x+3.6)*-.88276-(P.z-12.5)*.46987<-.05 && (P.x-1.)*.88276-(P.z-12.5)*.46987<-.05; }
#ifdef SOFT
// Eight looks round a small circle: a stroke that a shadow passes over darkens over several frames, not all at once.
float tap4(sampler2DShadow m, vec3 q, float r){ r*=SOFT; return (texture(m,q+vec3(r,r*.2,0.))+texture(m,q+vec3(-r*.2,r,0.))+texture(m,q+vec3(-r,-r*.2,0.))+texture(m,q+vec3(r*.2,-r,0.))+texture(m,q+vec3(r*.55,r*.35,0.))+texture(m,q+vec3(-r*.35,r*.55,0.))+texture(m,q+vec3(-r*.55,-r*.35,0.))+texture(m,q+vec3(r*.35,-r*.55,0.)))*.125; }
float tapf(sampler2DShadow m, vec3 q, float r){ r*=1.7; return (texture(m,q+vec3(-r,-r*.4,0.))+texture(m,q+vec3(r*.4,-r,0.))+texture(m,q+vec3(r,r*.4,0.))+texture(m,q+vec3(-r*.4,r,0.)))*.25; }
#define LIFT .055
#define BIAS 1.4
#elif defined(QUICK)
float tap4(sampler2DShadow m, vec3 q, float r){ return texture(m,q); }
#else
float tap4(sampler2DShadow m, vec3 q, float r){ return (texture(m,q+vec3(-r,-r*.4,0.))+texture(m,q+vec3(r*.4,-r,0.))+texture(m,q+vec3(r,r*.4,0.))+texture(m,q+vec3(-r*.4,r,0.)))*.25; }
#endif
#ifndef LIFT
#define tapf tap4
#define LIFT .03
#define BIAS .7
#endif
vec3 nearUV(vec3 P){ vec4 p=vec4(P,1.); return vec3(dot(F[10],p),dot(F[11],p),dot(F[12],p))*.5+.5; }
float still(vec3 P, vec3 N){ // sunlight that the place itself lets through
  vec3 q=nearUV(P+N*.02); if(all(lessThan(abs(q.xy-.5),vec2(.495)))) return tap4(uNear, vec3(q.xy,q.z-F[3].w), .0005);
  vec4 p=vec4(P+N*.05,1.); q=vec3(dot(F[13],p),dot(F[14],p),dot(F[15],p))*.5+.5; if(any(greaterThan(abs(q.xy-.5),vec2(.495)))) return 1.; return tapf(uFar, vec3(q.xy,q.z-.0014), .0007); }
float moving(vec3 P, vec3 N, float r){ vec3 q=nearUV(P+N*LIFT); if(any(greaterThan(abs(q.xy-.5),vec2(.495)))) return 1.; return tap4(uLive, vec3(q.xy,q.z-F[3].w*BIAS), r); }
vec3 sky2(vec3 N){ float k=.5+.5*N.y, u=.5+.5*N.x; return mix(F[5].rgb,F[4].rgb,k)+F[6].rgb*u; }
vec3 ambient(vec3 P, vec3 N){ return inside(P) ? F[7].rgb : sky2(N); }
// Lamps: F[20+3i] place and reach, colour and softness, aim (xyz, 0 for all round) and wrap.
vec3 lamps(vec3 P, vec3 N){ vec3 s=vec3(0.); int n=int(F[19].x); for(int i=0;i<n;i++){ vec4 a=F[20+3*i], b=F[21+3*i], c=F[22+3*i]; vec3 l=a.xyz-P; float d2=dot(l,l); if(d2>a.w*a.w) continue; l*=inversesqrt(d2+1e-6); float k=b.w/(d2+b.w)*(1.-d2/(a.w*a.w)), nl=(dot(N,l)+c.w)/(1.+c.w); if(nl<=0.) continue; if(dot(c.xyz,c.xyz)>.1) k*=smoothstep(-.1,.75,-dot(l,c.xyz)); s+=b.rgb*nl*k; } return s; }
// The light that falls out of the cafe through its windows, with the shadows of whoever sits in it.
vec3 spill(vec3 P, vec3 N){ if(F[19].y<=0.) return vec3(0.); vec4 a=F[57], p=vec4(P+N*.03,1.); vec3 l=a.xyz-P; float d2=dot(l,l), d=sqrt(d2), nl=(dot(N,l)/d+.25)/1.25; if(nl<=0.) return vec3(0.); float w=-(P.z-a.z); if(w<.3) return vec3(0.);
  vec3 q=vec3(dot(F[16],p),dot(F[17],p),0.)/w*.5+.5; if(any(greaterThan(abs(q.xy-.5),vec2(.498)))) return vec3(0.); float z=(30.3*w-18.)/(29.7*w)*.5+.5; return F[58].rgb*F[19].y*nl*tapf(uSpill, vec3(q.xy, z-.0009), .0012)*F[58].w/(d2+F[58].w)*max(0.,1.-d2/900.); }
void fog(inout vec3 c, vec3 P){ float k=F[6].w*(1.-exp(-max(0.,P.z-F[7].w)*F[5].w)); c=mix(c, P.x<0. ? F[8].rgb : F[9].rgb, k); }
`
const OBJECT = multi => `
uniform sampler2D uObj;
${multi ? '#define DRAW gl_DrawID' : 'uniform int uDraw;\n#define DRAW uDraw'}
mat3x4 bone(uint i, int r){ int x=int(i)*3; return mat3x4(texelFetch(uObj,ivec2(x,r),0),texelFetch(uObj,ivec2(x+1,r),0),texelFetch(uObj,ivec2(x+2,r),0)); }
mat3x4 skin(uvec4 b, vec4 w, int r){ mat3x4 m=bone(b.x,r)*w.x; if(w.y>0.) m+=bone(b.y,r)*w.y; if(w.z>0.) m+=bone(b.z,r)*w.z; if(w.w>0.) m+=bone(b.w,r)*w.w; return m; }
vec3 go(mat3x4 m, vec3 p){ vec4 q=vec4(p,1.); return vec3(dot(m[0],q),dot(m[1],q),dot(m[2],q)); }
vec3 turn(mat3x4 m, vec3 n){ return normalize(vec3(dot(m[0].xyz,n),dot(m[1].xyz,n),dot(m[2].xyz,n))); }
vec3 dye(uint slot, vec3 own, int r){ return slot==255u ? s2l(own) : texelFetch(uObj,ivec2(66+int(slot),r),0).rgb; }
#define INFO(k) texelFetch(uObj,ivec2(88+k,DRAW),0)
`
const MESHIN = `
layout(location=0) in vec3 aP; layout(location=1) in vec2 aK; layout(location=2) in vec4 aN; layout(location=3) in uvec4 aB; layout(location=4) in vec4 aW; layout(location=5) in vec4 aC;
#define POS (aP/2000.)
`
export const programs = {
  // --- underpainting: the lit body itself
  mesh: { vs: m => HEAD(m) + '#define QUICK\n' + MATHS + LIGHT + OBJECT(m) + MESHIN + `
    uniform float uMir; out vec3 vC;
    void main(){ mat3x4 b=skin(aB,aW,DRAW); vec3 P=go(b,POS), N=turn(b,aN.xyz), E=normalize(vec3(0.,2.3,0.)-P); vec4 i0=INFO(1); if(dot(N,E)<0.) N=-N; float ao=(aN.w<0. ? aN.w*127.+256. : aN.w*127.)/255.;
      vec3 L=ambient(P,N)*ao+F[3].rgb*max(0.,dot(N,-F[2].xyz))*(F[2].w>0. ? still(P,N)*moving(P,N,.0006) : 0.)+(lamps(P,N)+spill(P,N))*mix(.6,1.,ao); vec3 c=dye(uint(aK.x*255.+.5),aC.rgb,DRAW)*aK.y*2.*i0.x*(L+i0.y); fog(c,P); vC=tone(c);
      vec3 Q=P; if(uMir>.5) Q.y=-Q.y; gl_Position=place(unbend(straight(Q)),Q.z); }`,
  fs: () => HEAD() + `in vec3 vC; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main(){ o0=vec4(vC,1.); o1=vec4(.12,0.,0.,1.); }` },
  // --- the same bodies seen by the sun or by a lamp
  shade: { vs: m => HEAD(m) + MATHS + OBJECT(m) + MESHIN + `
    uniform int uWhich; void main(){ vec3 P=go(skin(aB,aW,DRAW),POS); vec4 p=vec4(P,1.); if(uWhich==0) gl_Position=vec4(dot(F[10],p),dot(F[11],p),dot(F[12],p),1.); else { p.y-=2.3*smoothstep(13.7,14.35,P.z); float w=-(P.z-F[57].z); gl_Position=vec4(dot(F[16],p),dot(F[17],p),(30.3*w-18.)/29.7,w); } }`,
  fs: () => HEAD() + 'void main(){}' },
  // --- a drawn line round each form: its back faces, pushed out a little, uneven like a brush line
  line: { vs: m => HEAD(m) + MATHS + OBJECT(m) + MESHIN + `
    out vec4 vC; void main(){ mat3x4 b=skin(aB,aW,DRAW); vec3 P=go(b,POS), N=turn(b,aN.xyz); vec4 i1=INFO(1), i2=INFO(2); vec2 u=unbend(straight(P)), n=vec2(N.x,-N.y); float l=length(n), g=.5+.5*vn(aP.xy/2000.*9.+aP.z/2000.*7.+i2.x*31.); n=l>1e-3 ? n/l : vec2(0.);
      float t=i1.z*(.35+1.1*smoothstep(.15,.8,g)); u+=n*t; gl_Position=place(u,P.z+.004); vec3 c=dye(uint(aK.x*255.+.5),aC.rgb,DRAW); vec3 lit=tone(c*(mix(F[5].rgb,F[4].rgb,.5)*.8+vec3(.03)));
      float L=toLab(lit).x; vC=vec4(i2.x<.68 ? fromLab(vec3(.12+L*.3,.008,-.04)) : fromLab(vec3(.13+L*.32,.035,.02)), 1.); }`,
  fs: () => HEAD() + 'in vec4 vC; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main(){ o0=vec4(vC.rgb,.92); o1=vec4(.1,0.,0.,.5); }' },
  // --- strokes that belong to the surface and travel with it
  // First each stroke is placed and lit once, one small dot apiece on a sheet; then the strokes are drawn from that sheet.
  // The sheet is filled in one call: each body's run of strokes is at most three rectangles (the end of a row, whole rows, the start of a row).
  ink: { vs: () => HEAD() + `
    uniform sampler2D uObj; flat out ivec2 vB;
    void main(){ int b=gl_InstanceID/3, part=gl_InstanceID%3, k=gl_VertexID; vec4 q=texelFetch(uObj,ivec2(90,b),0); int s=int(q.y), n=int(q.z), e=s+n, r0=s>>9, r1=(e-1)>>9; ivec4 r=part==0 ? ivec4(s&511,r0,r0==r1 ? ((e-1)&511)+1 : 512,r0+1) : part==1 ? ivec4(0,r0+1,512,r1) : ivec4(0,r1,((e-1)&511)+1,r1+1);
      vB=ivec2(b,s); gl_Position=n<1||(part==1&&r1<=r0+1)||(part==2&&r1==r0) ? vec4(2.,2.,2.,1.) : vec4(vec2((k&1)==0 ? r.x : r.z,(k>>1)==0 ? r.y : r.w)/vec2(256.,160.)-1.,0.,1.); }`,
  fs: () => HEAD() + '#define SOFT 2.6\n' + MATHS + LIGHT + OBJECT(false).replace('uniform int uDraw;\n#define DRAW uDraw', '#define DRAW vB.x').replace('uniform sampler2D uObj;', 'uniform sampler2D uObj; flat in ivec2 vB;') + `
    uniform usampler2D uStr; layout(location=0) out vec4 vP; layout(location=1) out vec4 vS; layout(location=2) out vec4 vC;
    ivec3 s16(uvec2 q){ return ivec3(int(q.x<<16)>>16, int(q.x)>>16, int(q.y<<16)>>16); }
    vec3 s8(uint q){ return vec3(int(q<<24)>>24, int(q<<16)>>24, int(q<<8)>>24)/127.; }
    vec4 u8(uint q){ return vec4(q&255u,(q>>8)&255u,(q>>16)&255u,q>>24)/255.; }
    void main(){ vec4 i0=INFO(0), i1=INFO(1); ivec2 px=ivec2(gl_FragCoord.xy); int nth=px.y*512+px.x-vB.y, id=int(i0.x)+nth; vP=vec4(0.); vS=vec4(0.); vC=vec4(0.); int tx=(id&2047)*2, ty=id>>11; uvec4 a=texelFetch(uStr,ivec2(tx,ty),0), b=texelFetch(uStr,ivec2(tx+1,ty),0);
      vec3 p=vec3(s16(a.xy))/2000., n=s8(a.z), d=s8(b.z); float ao=float(a.z>>24)/255., k=float(a.y>>24)/255.*2.; uint slot=(a.y>>16)&255u, fl=b.z>>24; vec4 sz=u8(b.w); // width, length, tone, age
      mat3x4 m=skin(uvec4(a.w&255u,(a.w>>8)&255u,(a.w>>16)&255u,a.w>>24),u8(b.x),DRAW); vec3 P=go(m,p), N=turn(m,n), D=turn(m,d), E=normalize(vec3(0.,2.3,0.)-P); if(P.z<.6) return; float nv=dot(N,E); bool two=(fl&1u)==1u; if(two&&nv<0.){ N=-N; nv=-nv; } if(nv<.03) return;
      vec4 r=rnd4(uint(id)), r2=rnd4(uint(id)+7919u); float ppm=960./P.z, grow=i0.z*clamp((i0.y-float(nth))/(i0.y*.12+1.),0.,1.);
      vec2 s=straight(P), s2=straight(P+D*.02)-s; float fore=length(s2)/(.02*ppm), th=atan(s2.y,s2.x); vec2 q=vec2(N.x,-N.y); float n2=dot(q,q), flat_=i0.w>.5 ? 1. : 0., ws=(1.-flat_)*smoothstep(.12,.75,n2)*1.5/(n2+1e-5); vec2 dd=vec2(cos(2.*th),sin(2.*th))*mix(.25+.75*fore,1.,flat_)-vec2(q.x*q.x-q.y*q.y,2.*q.x*q.y)*ws;
      float an=atan(dd.y,dd.x)*.5+(r2.x-.5)*mix(.3,.08,flat_); vec2 e=vec2(cos(an),sin(an)), f=vec2(-e.y,e.x); float W=max(sz.x*.1275*ppm*grow*i1.w*smoothstep(0.,.45,nv),.35), L=max(sz.y*.51*ppm*grow*i1.w*mix(mix(.55,1.,fore)*mix(.6,1.,nv),max(fore,.08),flat_),W*mix(1.1,.6,flat_));
      vP=vec4(unbend(s-normalize(q+1e-5)*min(W*.6,1.4)*smoothstep(.4,.9,n2)),P.z-min(.05,.02+W/ppm),an); vS=vec4(L,W,float(id),smoothstep(.03,.2,nv));
      vec3 al=dye(slot,u8(b.y).rgb,DRAW);
      vec3 L3=ambient(P,N)*ao+F[3].rgb*max(0.,dot(N,-F[2].xyz))*(F[2].w>0. ? still(P,N)*moving(P,N,.0011) : 0.)+(lamps(P,N)+spill(P,N))*mix(.6,1.,ao);
      vec3 col=al*k*i1.x*(L3+i1.y); fog(col,P); col=tint(tone(col),1.,.045,.62,r,P.xy*90.); vC=vec4(col,1.); }` },
  // four corners a stroke; the numbers they share travel packed, for there are a hundred thousand of them
  stroke: { vs: () => HEAD() + MATHS + `
    uniform sampler2D uA, uB, uG; out vec2 vQ; flat out highp uvec4 vS;
    void main(){ gl_Position=vec4(2.,2.,2.,1.); int to=gl_VertexID>>2, k=gl_VertexID&3; ivec2 at=ivec2(to&511,to>>9); vec4 b=texelFetch(uB,at,0); float L=b.x, W=b.y; if(W<=0.) return; vec4 a=texelFetch(uA,at,0); vec2 e=vec2(cos(a.w),sin(a.w)), f=vec2(-e.y,e.x);
      vec2 c=vec2((k&1)*2-1, (k>>1)*2-1); gl_Position=place(a.xy+e*c.x*(L+W*.5)+f*c.y*W*1.15,a.z); vQ=vec2(c.x*(L+W*.5),c.y*1.15); vS=uvec4(floatBitsToUint(b.xy),pack8(vec4(texelFetch(uG,at,0).rgb,b.w)),uint(b.z)); }`,
  fs: () => HEAD() + MATHS + `
    uniform sampler2D uBr; in vec2 vQ; flat in uvec4 vS; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
    void main(){ float L=uintBitsToFloat(vS.x), W=uintBitsToFloat(vS.y); vec4 vC=unpack8(vS.z), vR=rnd4(vS.w+7919u); float t=vQ.x, v=vQ.y+(vR.y-.5)*.9*((t/L)*(t/L)-.35)*min(1.,L/W*.12), av=abs(v), px=F[1].x; float br=texture(uBr,vec2((t+vR.w*300.)*1.5/512.,(v*.5+.5)*min(1.,W*3./64.+.2)+vR.z)).r, uu=t/L*.5+.5;
      float edge=clamp((1.-av)*W*px+.15,0.,1.), end=clamp((1.-(abs(t)-L)/(W*.6)-v*v*.5+(br-.5)*.7)*1.6,0.,1.), dry=clamp((br-.38*uu*uu)*6.+1.,0.,1.), a=vC.a*.94*edge*end*dry; if(a<.01) discard;
      o0=vec4(vC.rgb*(1.+(br-.5)*.2),a); o1=vec4(br*.28+av*av*.1,0.,0.,a*.85); }` },
  // --- faces: each touch has three points and mixes its colour from the light on that face
  face: { vs: () => HEAD() + MATHS + LIGHT + `
    layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; layout(location=2) in vec4 a2; layout(location=3) in vec4 a3; layout(location=4) in vec4 a4; layout(location=5) in vec4 a5; layout(location=6) in vec4 a6;
    // a0 p0, width m | a1 p1, taper | a2 p2, alpha | a3 normal, mix | a4 skin | a5 multiply | a6 add
    out vec2 vQ; flat out vec4 vC; flat out vec3 vS;
    void main(){ int i=gl_VertexID>>1; float sd=float((gl_VertexID&1)*2-1), t=float(i)/6.; vec2 A=unbend(straight(a0.xyz)), M=unbend(straight(a1.xyz)), B=unbend(straight(a2.xyz)), C=2.*M-.5*(A+B); float ppm=960./a1.z, W=max(a0.w*.5*ppm,.42);
      float L=distance(A,M)+distance(M,B), ex=W/max(L,.01)*.7; t=mix(-ex,1.+ex,t); vec2 p=mix(mix(A,C,t),mix(C,B,t),t), d=mix(C-A,B-C,clamp(t,0.,1.)); if(dot(d,d)<1e-8) d=vec2(1.,0.); d=normalize(d);
      p+=vec2(-d.y,d.x)*sd*(W+.6); gl_Position=place(p,a1.z-.035); vec3 P=a1.xyz, N=normalize(a3.xyz); float w=.45;
      vec3 L3=ambient(P,N)+F[3].rgb*max(0.,(dot(N,-F[2].xyz)+.15)/1.15)*(F[2].w>0. ? still(P+N*.03,N)*moving(P+N*.05,N,.002) : 0.)+lamps(P,N)+spill(P,N); vec3 sk=a4.rgb*(L3+.02); fog(sk,P); sk=tone(sk); float l=dot(sk,vec3(.3,.55,.15)); vec3 s0=l2s(a4.rgb), base=mix(sk,s0*l/max(.05,dot(s0,vec3(.3,.55,.15))),.35);
      vC=vec4(clamp(mix(base*a5.rgb,a6.rgb*min(1.,.22+l*1.05),a3.w),0.,1.),a2.w); vQ=vec2(t,sd*(W+.6)); vS=vec3(W,a1.w,L); }`,
  fs: () => HEAD() + `in vec2 vQ; flat in vec4 vC; flat in vec3 vS; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
    void main(){ float u=clamp(vQ.x,0.,1.), wd=vS.x*(1.-vS.y*(2.*u-1.)*(2.*u-1.)), o=max(0.,max(-vQ.x,vQ.x-1.))*vS.z, d=length(vec2(vQ.y,o)), a=vC.a*clamp((wd-d)*F[1].x+.5,0.,1.); if(a<.01) discard; o0=vec4(vC.rgb,a); o1=vec4(.3,0.,0.,a*.5); }` },
  // --- the last pass: raised paint catches the light, and the canvas shows through a little
  finish: { vs: () => HEAD() + 'void main(){ gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.); }',
  fs: () => HEAD() + `uniform sampler2D uC, uH, uA; out vec4 o;
    void main(){ ivec2 p=ivec2(gl_FragCoord.xy), n=textureSize(uC,0)-1; vec2 g=gl_FragCoord.xy; vec3 c=texelFetch(uC,p,0).rgb; float a=texelFetch(uH,p,0).r, b=texelFetch(uH,max(p-ivec2(1,0),ivec2(0)),0).r, d=texelFetch(uH,min(p+ivec2(0,1),n),0).r;
      float k=1.+clamp(((a-b)*.55+(a-d)*.8)*4.,-.5,.5)*F[59].x; vec2 w=(F[0].xy+vec2(g.x,float(n.y+1)-g.y)/F[1].x)*1.5; k*=1.+F[59].y*(textureLod(uA,w/128.,0.).r*2.-1.); o=vec4(c*k,1.); }` }
}
export { HEAD, MATHS }
