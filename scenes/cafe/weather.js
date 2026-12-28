// What the air carries. Rain: slanting touches of a thin brush in the air, drips along the edge of the awning, and rings opening on the wet stone.
import { HEAD, MATHS, LIGHT } from './glsl.js'
import { COVER } from './glsl-place.js'
const ROOF = `
// How far a point is out from under the awning; below nought it is dry there.
float open3(vec3 P){ float l=(P.x+3.6)*-.8827+(P.z-12.5)*-.4699, r=(P.x-1.)*.8827+(P.z-12.5)*-.4699; return max(max(l,r),12.5-P.z)-1.8; }
`
const SOURCES = {
  drop: { vs: () => HEAD() + '#define QUICK\n' + MATHS + LIGHT + ROOF + `out vec2 vQ; flat out vec3 vS; flat out vec4 vR; flat out vec4 vC;
    void main(){ gl_Position=vec4(2.,2.,2.,1.); uint i=uint(gl_InstanceID); vec4 a=rnd4(i+5001u); float t=F[1].y, rain=F[1].w, slant=-.1-.13*F[1].z, len, al; vec3 P, D; bool drip=i<130u;
      if(drip){ float c=t/(.62+.5*a.x)+a.y*7., f=fract(c); vec4 r=rnd4(i*131u+uint(floor(c))*977u+17u); if(r.x>rain*1.3) return; float e=a.z*13.6; vec2 q=e<2.8 ? vec2(-4.71,10.65)+vec2(-.47,.883)*e : e<9.6 ? vec2(-4.71+(e-2.8),10.63) : vec2(2.11,10.65)+vec2(.47,.883)*(e-9.6); P=vec3(q.x,2.24-2.1*f*f,q.y); D=vec3(0.,1.,0.); len=.04+.14*f; al=.55; }
      else { if(a.w>rain*1.05) return; float z=2.7+25.*pow(a.z,1.5), top=2.3+.56*z+.5, H=top-2.3+min(2.3,.44*z), c=t*(8.+2.5*a.x)/H+a.y*7.; vec4 r=rnd4(i*131u+uint(floor(c))*977u+17u); float y=top-H*fract(c), x=(r.y*2.-1.)*(z*.88+.8); P=vec3(x+(top-y)*slant,y,z); if(P.y<.05||P.y<3.2&&P.z>9.5&&open3(P)<0.) return; D=normalize(vec3(-slant,1.,0.)); len=.14+.18*r.z; al=mix(.46,.3,smoothstep(3.,14.,z))*(.6+.4*r.w); }
      vec2 s0=unbend(straight(P)), s1=unbend(straight(P+D*len)), e=s1-s0; float L=length(e), W=max(.0042*960./P.z,.5); e/=L; vec2 n=vec2(-e.y,e.x), c2=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)*2.-1.); gl_Position=place(s0+e*(c2.x*(L+W)-W*.5)+n*c2.y*(W+.4),P.z);
      vec3 li=F[4].rgb*1.25+F[5].rgb*.4+(lamps(P,vec3(0.,.6,-.8))+lamps(P,vec3(0.,.6,.8)))*.55; fog(li,P); vec3 k=tone(li); vC=vec4(mix(k,vec3(dot(k,vec3(.33))),.12)*vec3(.88,.93,1.),al); vQ=vec2(c2.x*(L+W)-W*.5,c2.y*(W+.4)/W); vS=vec3(L,W,.5); vR=a; }`,
    fs: () => HEAD() + COVER + `flat in vec4 vC; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main(){ float a=cover()*vC.a; if(a<.02) discard; o0=vec4(vC.rgb*(1.+(gBr-.5)*.2),a); o1=vec4(gBr*.4,0.,0.,a*.5); }` },
  // Leaves let go and come down turning; snow; petals; chestnut smoke. Each has a whole number of falls in the thousand seconds the clock counts.
  air: { vs: () => HEAD() + '#define QUICK\n' + MATHS + LIGHT + ROOF + `out vec2 vQ; flat out vec3 vS; flat out vec4 vR; flat out vec4 vC; uniform int uKind; uniform float uAmt, uSlow; uniform vec3 uAt;
    void main(){ gl_Position=vec4(2.,2.,2.,1.); uint i=uint(gl_InstanceID), K=uint(uKind)*7919u; vec4 a=rnd4(i+K+3001u), b=rnd4(i*3u+K+77u); float t=F[1].y/1000., wind=F[1].z, al=smoothstep(0.,.05,uAmt-a.w), L, W, turn; if(al<=0.) return; vec3 P, C;
      if(uKind==1){ float z=2.6+25.*pow(a.z,1.35), top=2.3+.56*z+.5, H=top-2.3+min(2.3,.44*z), n=floor(1000.*(.85+.5*a.x)*uSlow/H), c=t*n+a.y, f=fract(c), k=mod(floor(c),n); vec4 r=rnd4(i*131u+uint(k)*977u+17u); float y=top-H*f, x=(r.y*2.-1.)*(z*.9+1.2)+.28*sin(f*H*2.2+r.z*6.3)-(top-y)*(.12+.5*wind)+1.; P=vec3(x,y,z); if(P.y<.05||P.y<3.2&&P.z>9.5&&open3(P)<0.) return; float q=.015+.021*b.x*b.x; L=max(q*960./z,.8); W=L*.55; L*=.5; turn=b.y*6.3; C=vec3(.95,.97,1.); al*=.9; }
      else if(uKind==5){ float c=a.x*2.-1., g=a.y*6.283, sp=(.75+.35*a.z)*(1.-pow(1.-uSlow,2.6)); P=uAt+vec3(sqrt(1.-c*c)*vec2(cos(g),sin(g)),c).xzy*sp*11.*(.75+.4*fract(uAt.x*7.3))-vec3(.6*wind*uSlow*3.,4.5*uSlow*uSlow,0.); float hue=fract(uAt.x*3.71+uAt.y); C=(hue<.25 ? vec3(1.,.3,.12) : hue<.5 ? vec3(1.,.72,.2) : hue<.75 ? vec3(.35,.75,1.) : vec3(.5,1.,.35))*(b.x<.25 ? 1.6 : 1.); al=smoothstep(0.,.02,uSlow)*(1.-smoothstep(.45,.95,uSlow+.25*b.y))*(uSlow>.5 ? .55+.45*sin(F[1].y*(20.+20.*b.z)+b.w*6.) : 1.); if(al<=.01) return; L=(.8*(1.-uSlow)+.1)*960./P.z; W=max(.1*960./P.z*.6,.8); vec2 s0=unbend(straight(P)), s1=unbend(straight(uAt)), e=normalize(s0-s1+vec2(.01,0.)), n2=vec2(-e.y,e.x), c2=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)*2.-1.); gl_Position=place(s0+e*(c2.x*(L+W*2.)-W-L)+n2*c2.y*(W+.4),P.z); vC=vec4(tone(C*1.1),al); vQ=vec2(c2.x*(L+W*2.)-W,c2.y*(W+.4)/W); vS=vec3(L,W,.75); vR=a; return; }
      else if(uKind==6){ if(i>0u) return; P=uAt+vec3(-26.,-9.,0.)*uSlow; L=78.*sin(3.1416*min(1.,uSlow)); W=.8; vec2 s0=unbend(straight(P)), e=normalize(vec2(-26.,9.)), n2=vec2(-e.y,e.x), c2=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)*2.-1.); gl_Position=place(s0+e*(c2.x*(L+W*2.)-W-L)+n2*c2.y*(W+.4),P.z); vC=vec4(.98,.97,.86,.85*sin(3.1416*min(1.,uSlow))); vQ=vec2(c2.x*(L+W*2.)-W,c2.y*(W+.4)/W); vS=vec3(L,W,.75); vR=a; return; }
      else if(uKind==3){ float n=floor(170.+60.*a.x), c=t*n+a.y, f=fract(c); P=uAt+vec3(-(.25+.8*wind)*f*(.7+.6*b.x)+.1*sin(f*7.+b.y*6.3),1.5*f*(.8+.4*b.z),.12*(b.w-.5)); L=0.; W=(.05+.2*f)*960./P.z; turn=0.; C=vec3(.62,.64,.7); al*=.2*smoothstep(0.,.12,f)*pow(1.-f,1.4); }
      else { bool run=uKind==0&&b.w>.8; float n=floor((run ? 80.+40.*a.x : uKind==2 ? 55.+30.*a.x : 80.+55.*a.x)*uSlow), c=t*n+a.y, f=fract(c), k=mod(floor(c),n); vec4 r=rnd4(i*131u+uint(k)*977u+17u); float spin=f*(18.+16.*r.x)+r.y*6.3, s=uKind==2 ? (uAt.x>.5 ? .055 : .042) : .062+.03*r.z;
        if(run){ if(r.x>wind*1.1) return; P=vec3(10.-21.*f,.03+.16*abs(sin(f*38.+r.w*6.))*r.z,4.9+3.4*r.y+.4*sin(f*9.)); al*=1.; }
        else { float w=r.x, e=r.y*6.283, q=sqrt(r.z); vec3 o; if(uKind==2) o=vec3(-7.+16.*r.y,6.2+1.8*r.z,4.2+9.*r.w*r.w); else { o=w<.6 ? vec3(6.3,6.1,9.3) : w<.8 ? vec3(-14.6,6.,27.) : vec3(10.4,5.4,24.); o+=vec3(cos(e)*q,(r.w-.5)*.7,sin(e)*q)*3.1; }
          float u=min(1.,f/.84), H=o.y-.16; P=o+vec3(-(.9+3.4*wind)*u*(.6+.8*b.y)+.38*sin(u*11.+r.w*6.3),-H*u,.3*cos(u*8.+r.z*6.3)); if(P.z>9.5&&P.y<3.2&&open3(P)<0.) return; if(P.z<8.4&&P.y<.16) P.y=.02+(P.y-.02)*.4; al*=smoothstep(0.,.03,f)*(1.-smoothstep(.9,1.,f)); if(f>.84) spin=18.+16.*r.x+r.y*6.3; }
        if(P.z<1.6) return; turn=spin*.5; float flat_=.3+.7*abs(sin(spin)); L=max(s*960./P.z,1.); W=max(L*.42*flat_,.55);
        C=uKind==2 ? (uAt.x>.5 ? (r.w<.2 ? vec3(.9,.15,.12) : r.w<.4 ? vec3(.95,.72,.1) : r.w<.6 ? vec3(.1,.5,.75) : r.w<.8 ? vec3(.2,.65,.3) : vec3(.95,.9,.85)) : mix(vec3(.96,.8,.82),vec3(.98,.95,.92),r.w)) : r.w<.3 ? vec3(.72,.42,.07) : r.w<.55 ? vec3(.62,.24,.06) : r.w<.8 ? vec3(.78,.55,.1) : vec3(.4,.36,.1); }
      vec2 s0=unbend(straight(P)), e=vec2(cos(turn),sin(turn)), n2=vec2(-e.y,e.x), c2=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)*2.-1.); gl_Position=place(s0+e*(c2.x*(L+W*2.)-W-L*.5)+n2*c2.y*(W+.4),P.z);
      vec3 li=(F[4].rgb*1.3+F[5].rgb*.35+F[3].rgb*F[2].w*(P.z<12. ? .3 : .12)+(lamps(P,vec3(0.,.6,-.8))+lamps(P,vec3(0.,.6,.8)))*.6)*C; fog(li,P); vC=vec4(tone(li),al); vQ=vec2(c2.x*(L+W*2.)-W,c2.y*(W+.4)/W); vS=vec3(L,W,uKind==3 ? 9. : .75); vR=a; }`,
    fs: () => HEAD() + COVER + `flat in vec4 vC; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main(){ if(vS.z>5.){ float d=length(vec2(vQ.x/vS.y,vQ.y)); float s=(1.-smoothstep(.1,1.,d))*vC.a; if(s<.01) discard; o0=vec4(vC.rgb,s); o1=vec4(0.,0.,0.,s*.5); return; } vec2 q=vec2((vQ.x-vS.x*.5)/(vS.x*.5+vS.y),vQ.y); float d=length(q), a=(1.-smoothstep(.72,1.02,d))*vC.a; if(a<.02) discard; float br=texture(uBr,vec2(vR.x+vQ.x*.01,vR.y+vQ.y*.06)).r; o0=vec4(vC.rgb*(.86+br*.3),a); o1=vec4(br*.45,0.,0.,a*.7); }` },
  // The bow stands opposite the sun, forty-two degrees round the shadow of our own head, whenever the sun breaks through at the end of a shower.
  bow: { vs: () => HEAD() + `out vec2 vP; void main(){ vec2 c=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(c*2.-1.,.99995,1.); vP=vec2(F[0].x+c.x*F[0].z,F[0].y+(1.-c.y)*F[0].w); }`,
    fs: () => HEAD() + MATHS + `in vec2 vP; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main(){ vec2 p=bend(vP)+vP; vec3 d=normalize(vec3((p.x-800.)/960.,-(p.y-492.)/960.,1.)); float a=degrees(acos(clamp(dot(d,F[2].xyz),-1.,1.))), n=vn(vP*.045)*.5+vn(vP*vec2(.013,.02)), b=(a+n*.22-40.)/2.4, k=smoothstep(-.12,.2,b)*(1.-smoothstep(.85,1.1,b)); float b2=(54.2-a-n*.3)/3.2, k2=smoothstep(0.,.3,b2)*(1.-smoothstep(.7,1.,b2))*.22;
      vec3 c=clamp(vec3(abs(b*1.1-.78)<.42 ? 1.-pow(abs(b*1.1-.85)/.5,2.) : 0.,1.-pow(abs(b-.5)/.34,2.),1.-pow(abs(b-.18)/.3,2.)),0.,1.)+vec3(.12,0.,.1)*(1.-smoothstep(0.,.3,b)); float s=max(k*max(c.r,max(c.g,c.b)),k2)*F[71].w*(.55+.25*n)*(1.-smoothstep(425.,478.,p.y)); if(s<.01) discard; // the stones leave no depth behind them, so it ends above the horizon
      o0=vec4(k>k2 ? c/max(.3,max(c.r,max(c.g,c.b))) : vec3(.9,.85,.95),s*.62); o1=vec4(.2,0.,0.,s*.3); }` },
  ring: { vs: () => HEAD() + '#define QUICK\n' + MATHS + LIGHT + ROOF + `out vec2 vQ; flat out vec4 vC; flat out vec3 vI; uniform float uSlow;
    void main(){ gl_Position=vec4(2.,2.,2.,1.); uint i=uint(gl_InstanceID); vec4 a=rnd4(i+9001u); if(a.w>F[1].w*1.05) return; float c=F[1].y*uSlow/(.5+.35*a.x)+a.y*9., f=fract(c); vec4 r=rnd4(i*173u+uint(floor(c))*1301u+29u); float z=1./mix(1./5.1,1./21.,pow(r.x,.8)), x=(r.y*2.-1.)*z*.86; vec3 P=vec3(x,z>8.6&&x>-5.6&&x<4.3||x<-8.&&z>8. ? .15 : .01,z); if(z>9.5&&open3(P)<.05) return;
      float R=mix(.025,.21,sqrt(f))*(.7+.6*a.z); vec2 q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1)*1.1; vec2 s=unbend(straight(P+vec3(q.x*R,0.,q.y*R))); gl_Position=place(s,P.z); vec3 up=vec3(0.,1.,0.), li=F[4].rgb*1.35+lamps(P,up)*1.1+spill(P,up)*.5; fog(li,P); vC=vec4(tone(li),(1.-f)*mix(.85,.5,smoothstep(6.,18.,z))); vQ=q; vI=vec3(f,r.z*40.,960./z*R); }`,
    fs: () => HEAD() + MATHS + `in vec2 vQ; flat in vec4 vC; flat in vec3 vI; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
    void main(){ float d=length(vQ), g=vn(vec2(atan(vQ.y,vQ.x)*1.6+vI.y,vI.y)), w=max(.17,1.3/vI.z), a=(1.-smoothstep(w*.5,w,abs(d-.86)))*clamp(.75+g*1.1,0.,1.); a=max(a,(1.-smoothstep(.2,.36,d))*(1.-smoothstep(.12,.3,vI.x))); a*=vC.a; if(a<.02) discard; o0=vec4(vC.rgb*(1.+g*.08),a); o1=vec4(.5,0.,0.,a*.5); }` }
}
export async function rainfall(R, mode) {
  const { G, gl } = R, p = await G.programs(SOURCES, { uNear: 3, uFar: 4, uLive: 5, uSpill: 6, uBr: 2 })()
  const many = (q, n) => gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n)
  const air = (kind, amount, n, at = [0, 0, 0], age = mode.calm ? .4 : 1) => { if (amount < .01) return; const { u } = p.air; gl.uniform1i(u.uKind, kind); gl.uniform1f(u.uAmt, amount * 1.05); gl.uniform1f(u.uSlow, age); gl.uniform3f(u.uAt, ...at); many(p.air, n) }
  return {
    // show: fireworks (5), a falling star (6) or paper confetti (2), each with a place and an age from 0 to 1
    // w: the sky now (rain, flakes, falling, petals); smoke: places it rises from; bow: how strong the rainbow is
    draw(scale, w, smoke, show) {
      const { calm } = mode
      if (!(w.rain > .01 || w.flakes > .01 || w.falling > .01 || w.petals > .01 || w.bow > .01 || smoke.length || show.length)) return
      R.ready(); gl.bindVertexArray(R.none)
      if (w.bow > .01) { gl.useProgram(p.bow.p); gl.drawArrays(gl.TRIANGLES, 0, 3) }
      if (w.falling > .01 || w.petals > .01 || w.flakes > .01 || smoke.length || show.length) { gl.useProgram(p.air.p); air(0, w.falling, calm ? 60 : 130); air(2, w.petals, calm ? 150 : 420); air(1, w.flakes, calm ? 700 : 2100); for (const q of smoke) air(3, 1, 16, q); for (const q of show) air(q.kind, q.much ?? 1, q.kind === 5 ? 110 : q.kind === 6 ? 1 : 1100, q.at, q.age) }
      if (w.rain < .01) return
      gl.useProgram(p.ring.p); gl.uniform1f(p.ring.u.uSlow, calm ? .3 : 1); many(p.ring, calm ? 260 : 620); if (calm) return; gl.useProgram(p.drop.p); gl.uniform2f(p.drop.u.uPx, scale, 0); many(p.drop, 2000)
    }
  }
}
