// People, bent by their bones and coloured by what they wear. Writes colour, facing and brushwork; the light comes later.
import { KIND, SLOT, SLOTS } from './dress.js'
import { BONES } from './rig.js'
const head = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`
const skin = `uniform sampler2D uFolk; uniform highp usampler2D uRoll; uniform int uLine, uStarts[96]; ivec2 who; // which person, and the bone this piece hangs from
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in uvec4 aB; layout(location=3) in vec4 aW; layout(location=4) in uvec4 aT;
mat3x4 bone(uint b) { int x = (int(b) + who.y) * 3; return mat3x4(texelFetch(uFolk, ivec2(x, who.x), 0), texelFetch(uFolk, ivec2(x + 1, who.x), 0), texelFetch(uFolk, ivec2(x + 2, who.x), 0)); }
mat3x4 bent() { who = ivec2(texelFetch(uRoll, ivec2(uStarts[PIECE] + gl_InstanceID, uLine), 0).rg); mat3x4 m = bone(aB.x) * aW.x; if (aW.y > 0.) m += bone(aB.y) * aW.y; if (aW.z > 0.) m += bone(aB.z) * aW.z; if (aW.w > 0.) m += bone(aB.w) * aW.w; return m; }
`
export const folkCastV = head + skin + `uniform mat4 uM; uniform float uPersp; void main() { vec4 c = uM * vec4(vec4(aP / 12000., 1.) * bent(), 1.); gl_Position = c; if (uPersp > .5) gl_Position.z = (1. - 2. * .1 / c.w) * c.w; }`
export const folkV = head + skin + `uniform mat4 uM; out vec3 vP, vN, vR; out float vX; flat out ivec4 vT;
void main() { vec3 p = aP / 12000.; mat3x4 m = bent(); vec3 w = vec4(p, 1.) * m; vP = p; vR = aN; vN = vec4(aN, 0.) * m; vX = float(aT.z) / 255.; vT = ivec4(aT.xyz, who.x); gl_Position = uM * vec4(w, 1.); }`
export const folkF = head + `
uniform sampler2D uFolk, uNoise, uTile; in vec3 vP, vN, vR; in float vX; flat in ivec4 vT;
layout(location=0) out vec4 oColour; layout(location=1) out vec4 oFacing; layout(location=2) out vec4 oMark;
const float HS = 1.12;
vec2 enoct(vec3 n) { n /= abs(n.x) + abs(n.y) + abs(n.z); return n.z >= 0. ? n.xy : (1. - abs(n.yx)) * vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.); }
float N1(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return texture(uNoise, (i + f + .5) / 256.).x; }
vec4 slot(int s) { return texelFetch(uFolk, ivec2(${BONES * 3} + s, vT.w), 0); }
vec4 style(int s) { return texelFetch(uFolk, ivec2(${BONES * 3 + SLOTS} + s, vT.w), 0); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a, q = p - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
float px; // one pixel, in the face's own units
float ink(float d, float w) { w = max(w, 1.5 * px); return clamp((w * .5 - d) / px + .5, 0., 1.); }
vec3 face(vec3 L, inout float gloss) {
  vec4 m = style(2), g = style(3), w = style(4), s0 = style(0); float fem = s0.w, x = L.x, y = L.y, z = L.z, a = abs(x), s = x < 0. ? -1. : 1.; vec3 skin = slot(${SLOT.SKIN}).rgb, c = skin, lip = slot(${SLOT.LIP}).rgb, hair = slot(${SLOT.HAIR}).rgb;
  float blush = exp(-(pow(a - .044, 2.) + pow(y + .03, 2.)) * 1500.) * step(.0, z) * (.55 + .5 * w.w) + exp(-(x * x + pow(y + .03, 2.)) * 4200.) * step(.07, z) * .5; c *= vec3(1. + .08 * blush, 1. - .27 * blush, 1. - .3 * blush);
  if (z < .0) return c; float deep = smoothstep(.16, .05, dot(skin, vec3(.3, .55, .15))); vec3 dark = c * mix(vec3(.30, .20, .20), vec3(.46, .36, .34), deep), line = c * mix(vec3(.16, .11, .13), vec3(.2, .15, .16), deep), brow = mix(hair, skin, .35 * deep + .25 * g.z); // on deep skin the drawing is softer, so a face never turns to a mask
  if (w.y > 0. && y < .02 && !(abs(y + .068) < .006 && a < .022)) { float edge = mix(.0, -.047, smoothstep(.005, .07, L.z)) + .005 * N1(vec2(L.z * 160., y * 60.)), k = smoothstep(.003, -.004, y - edge) * smoothstep(-.022, -.008, L.z); c = mix(c, slot(${SLOT.WHISKER}).rgb * (1. + .4 * N1(vec2((x + L.z) * 380., y * 90.))), w.y * k); } // down from the ear, along the cheek, and round the mouth
  else if (fem < .5 && y < -.045) c *= vec3(.91, .90, .93);
  float ew = mix(.0172, .0186, fem), t = (a - .032) / ew, k = 1. - t * t, up = .004 + .0068 * k * (1. - 1.55 * m.w) - .001 * t, lo = .004 - .0062 * k; vec2 iris = vec2(.032 * s + g.x * .0085, .0035 + g.y * .004);
  c = mix(c, c * vec3(.80, .66, .66), .75 * exp(-pow((y - .017) / .0085, 2.)) * smoothstep(1.35, .6, abs(t))); // the hollow under the brow
  if (abs(t) < 1.) { float in_ = clamp((up - y) / px + .5, 0., 1.) * clamp((y - lo) / px + .5, 0., 1.); vec3 e = mix(c, vec3(.86, .82, .74), .72 - .2 * deep); e = mix(e, line * .8, clamp((.0072 - length(vec2(x, y) - iris)) / px + .5, 0., 1.)); e = mix(e, vec3(.9, .88, .8), clamp((.0019 - length(vec2(x, y) - iris - vec2(.0024, .0026))) / px + .5, 0., 1.) * .8); e *= mix(1., .62, clamp((y - up + .0045) / .0045, 0., 1.)); c = mix(c, e, in_); if (in_ > .5) gloss = .5; }
  if (abs(t) < 1.12) { c = mix(c, line, ink(abs(y - up), .0052 + .0022 * fem) * .95); c = mix(c, dark, ink(abs(y - lo), .0028) * .55 * step(abs(t), .95)); c = mix(c, dark, ink(abs(y - up - .0062), .0026) * .4 * step(abs(t), .8)); }
  float br = m.y; vec2 q = vec2(a, y), b0 = vec2(.0125, .0265 - .006 * max(0., -br) + .002 * br), b1 = vec2(.03, .0345 + .006 * br), b2 = vec2(.054, .027 + .003 * br); c = mix(c, mix(brow, line, .3), ink(min(seg(q, b0, b1), seg(q, b1, b2)), mix(.0092, .0058, fem) * mix(1., .6, smoothstep(.03, .054, a))) * .92);
  c = mix(c, dark, ink(seg(q, vec2(0., -.0415), vec2(.0125, -.0405)), .0058) * .62); c = mix(c, line, ink(length(q - vec2(.0075, -.0405)), .0052) * .6); c = mix(c, c * vec3(.75, .62, .62), ink(seg(q, vec2(.0165, -.027), vec2(.0175, -.038)), .004) * .6);
  // mouth
  float sm = m.x, op = m.z, mw = mix(.0245, .0215, fem) * (1. + .22 * max(0., sm)), v = x / mw, my = -.0675 + .009 * sm * (v * v - .35), kk = max(0., 1. - v * v);
  float upL = my + (.0052 + .0015 * fem) * sqrt(kk) * (1. - .28 * exp(-v * v * 26.)), loL = my - (.0078 + .001 * fem) * sqrt(kk) - .013 * op * kk;
  if (abs(v) < 1.) { float in_ = clamp((upL - y) / px + .5, 0., 1.) * clamp((y - loL) / px + .5, 0., 1.); c = mix(c, y < my ? lip * 1.12 : lip * .86, in_ * mix(.55, .92, fem)); float gap = .0125 * op * kk; if (op > .06) { float o_ = clamp((my + .0008 - y) / px + .5, 0., 1.) * clamp((y - my + gap) / px + .5, 0., 1.); vec3 mouth = mix(vec3(.10, .02, .02), vec3(.8, .74, .62), clamp((y - my + .0042) / px + .5, 0., 1.) * step(abs(v), .72) * step(.2, op)); c = mix(c, mouth, o_); } }
  c = mix(c, line * vec3(1.3, .9, .9), ink(abs(y - my), .0044) * step(abs(v), 1.02) * .85); c = mix(c, dark, ink(length(q - vec2(mw * 1.05, my)), .006) * .4);
  c = mix(c, c * vec3(.8, .68, .66), ink(abs(y + .0835 + .012 * op), .005) * step(a, .012) * .55);
  float fold = max(g.z, .35 * max(0., sm)); c = mix(c, c * vec3(.66, .52, .5), ink(min(seg(q, vec2(.021, -.036), vec2(.033, -.052)), seg(q, vec2(.033, -.052), vec2(.0365, -.069))), .0045) * fold * .8); c = mix(c, c * vec3(.7, .58, .58), ink(min(seg(q, vec2(.018, -.013), vec2(.032, -.0175)), seg(q, vec2(.032, -.0175), vec2(.046, -.012))), .0036) * g.z * .8);
  if (g.z > .5) c = mix(c, c * vec3(.74, .62, .62), max(ink(abs(y - .055 - .002 * cos(x * 60.)), .003), ink(abs(y - .067 - .002 * cos(x * 50.)), .003)) * step(a, .038) * .6);
  if (w.x > .0) { float d = min(seg(q, vec2(.0, -.0505), vec2(.018, -.052)), seg(q, vec2(.018, -.052), vec2(.034, -.0605))); c = mix(c, slot(${SLOT.WHISKER}).rgb * (1. + .35 * N1(vec2(x * 300., y * 120.))), ink(d, (.0145 - .14 * max(0., a - .012)) * w.x) * .88); }
  if (g.w > .5) { float d = min(abs(length((q - vec2(.032, .002)) * vec2(1., 1.12)) - .0225), min(seg(q, vec2(0., .008), vec2(.0105, .006)), seg(q, vec2(.054, .008), vec2(.08, .008)))); c = mix(c, vec3(.05, .035, .03), ink(d, .0036) * .9); }
  return c; }
vec3 weave(vec4 col, vec3 p, float pat) { // cloth with its pattern: 1 pinstripe, 2 check, 3 herringbone, 4 broad stripe
  vec3 c = col.rgb * (1. + .13 * N1(vec2(p.x * 11. + 3., p.y * 9. + p.z * 8.)) + .07 * N1(vec2(p.x * 40. + p.z * 31., p.y * 36.)));
  if (pat > .5) { float u = p.x + p.z * .6; if (pat < 1.5) c *= 1. + .5 * smoothstep(.86, .98, sin(u * 260.)); else if (pat < 2.5) c *= 1. - .22 * step(.55, sin(u * 88.)) - .22 * step(.55, sin(p.y * 88.)) + .12 * step(.93, sin(u * 88. + 1.6)); else if (pat < 3.5) c *= 1. + .2 * sin((u + abs(fract(p.y * 14.) - .5) * .05) * 420.); else c = mix(c, col.rgb * .35, step(.0, sin(p.y * 105.)) * .8); }
  return c; }
void main() {
  int kind = vT.x, sl = vT.y; vec4 s0 = style(0), s1 = style(1), s5 = style(5); vec3 n = normalize(vN), p = vP, c; float gloss = 0., fine = 1., scale = s5.x; int code = 1;
  vec3 dx = dFdx(vP), dy = dFdy(vP);
  if (kind == ${KIND.FACE}) { vec3 L = p / HS; px = max(length(vec2(dx.x, dy.x)), length(vec2(dx.y, dy.y))) / HS; px = clamp(px, .0002, .012); c = face(L, gloss); code = 27; fine = L.z > .03 ? .16 : .5; scale *= .45; }
  else if (kind == ${KIND.SKIN}) { vec4 q = slot(sl); c = q.rgb * (1. + .06 * N1(p.xy * 40.)); code = sl == ${SLOT.STOCKING} ? 1 : 27; fine = sl == ${SLOT.STOCKING} ? .5 : .3; scale *= .45; }
  else if (kind == ${KIND.HAIR}) { vec3 L = p / HS; c = slot(sl).rgb * (1. + .55 * N1(vec2(atan(L.x, L.z + .02) * 16., L.y * 26. + L.z * 14.)) + .25 * N1(vec2(L.x * 130., L.y * 60.))); code = 2; fine = .7; scale *= .55; }
  else if (kind == ${KIND.HAT}) { vec3 L = p / HS; vec3 m = slot(${SLOT.HAT}).rgb, b = slot(${SLOT.BAND}).rgb; c = m; float sy = L.y - L.z * .12; fine = .34; scale *= .6;
    if (vT.z == 1 && L.y > .06 && L.y < .089 && L.x * L.x + L.z * L.z * .75 < .0094) c = b; if (vT.z == 1 && L.y > .06 && L.y < .1 && L.x > .07 && abs(L.z) < .012) c = b * 1.3;
    if (vT.z == 2 && L.z > .06 && L.y < .062) c = m * .72;
    if (vT.z == 3) { if (L.z > .085 && L.y < .074) { c = vec3(.012, .012, .015); code = 4; } else if (sy > .055 && sy < .085) c = b; if (s5.w > .5 && abs(L.x) < .015 && L.y > .083 && L.y < .118 && L.z > .07) { c = vec3(.62, .46, .16); code = 4; fine = .1; } if (L.z > .085 && abs(L.y - .072) < .004) { c = vec3(.6, .48, .2); code = 5; } }
    c *= 1. + .12 * N1(vec2(L.x * 30., L.y * 30. + L.z * 20.)); }
  else if (kind == ${KIND.TRUNK}) {
    float u = p.x, v = p.y - 1.47, w = p.z, front = s1.x, deep = s1.y, a = abs(u); vec4 top = slot(${SLOT.TOP}), sc = slot(${SLOT.SHIRT}), tc = slot(${SLOT.TIE}), bc = slot(${SLOT.BUTTON}); bool tie = tc.w > .5; c = weave(top, p, s1.z);
    if (vX > .5) { vec4 sv = slot(${SLOT.SLEEVE}); if (sv.w > .5) c = weave(sv, p, 0.); c *= 1. - .35 * smoothstep(.62, .5, vX) * step(.2, top.w); }
    else if (w > .015) {
      float V = .012 + .078 * clamp((v + deep) / deep, 0., 1.);
      if (front < 1.5) { // jacket open on shirt and tie
        if (v > -deep - .03 && a < V + .05) fine = .3; if (v > -deep && a < V) { c = sc.rgb * (1. + .08 * N1(p.xy * 30.)); if (tie && a < (v > -.06 ? .024 : .017 - v * .035)) c = tc.rgb * (v > -.062 ? .8 : 1.) * (1. + .5 * s5.z * step(.4, sin((u * .8 + v) * 150.))); }
        else if (v > -deep - .02 && a < V + .036) { c *= 1.32; if (a > V + .031 || abs(v + .13 + a * .5) < .004) c *= .55; } else if (abs(u - .004) < .005) c *= .42; else if (bc.w > .5 && abs(u + .012) < .0095 && abs(fract(v * 7.5) - .5) < .075) { c = bc.rgb; code = 4; }
        if (v < -.44 && v > -.46 && a > .06 && a < .15) c *= .5; if (u > .06 && u < .12 && abs(v + .20 - u * .1) < .005) c *= .5; }
      else if (front < 2.5) { if (a < .13) fine = .4; if (a < .006) c *= .66; else if (abs(a - .017) < .003) c *= .82; if (abs(u) < .0065 && abs(fract(v * 9.) - .5) < .07) c = vec3(.75, .7, .6) ; if (tie && a < (v > -.06 ? .02 : .014 - v * .05) && v > -.34) c = tc.rgb; if (s5.y > .5 && a > .07 && a < .098) c = vec3(.05, .03, .02); if (s5.y < .5 && abs(v + .19) < .004 && a > .05 && a < .13) c *= .72; }
      else if (front < 3.5) { if (a < .08) fine = .35; if (v > -.115 && a < .062 * clamp((v + .115) / .09, 0., 1.)) c = slot(${SLOT.SKIN}).rgb * vec3(.97, .92, .9); else if (a < .005 && v > -.45) c *= .7; else if (bc.w > .5 && a < .0085 && abs(fract(v * 11.) - .5) < .095 && v < -.13) { c = bc.rgb; code = 4; } }
      else if (front < 4.5) { if (abs(u - .055) < .005) c *= .5; if (bc.w > .5 && abs(a - .045) < .0095 && abs(fract(v * 9.) - .5) < .085 && v < -.06) { c = bc.rgb; code = 5; } if (v > -.06 && a < .02) c = tie ? tc.rgb : sc.rgb; }
    } else if (front > 1.5 && front < 2.5 && s5.y > .5 && abs(abs(u) - .02 - clamp(v + .4, 0., 1.) * .19) < .014) c = vec3(.05, .03, .02);
    n += vec3(0.); }
  else { vec4 q = slot(sl); c = weave(q, p, sl == ${SLOT.LEG} ? s1.w : 0.); if (sl == ${SLOT.SHOE}) { code = 4; fine = .45; scale *= .5; if (p.y < -.066) c *= .4; } if (sl == ${SLOT.BELT}) { code = 3; fine = .15; if (abs(p.x) < .024 && p.z > 0.) { c = vec3(.6, .48, .2); code = 5; } } if (sl == ${SLOT.APRON}) c *= 1. - .12 * smoothstep(.2, .9, sin(p.x * 60. + p.y * 5.)); if (sl == ${SLOT.COLLAR} || sl == ${SLOT.SHIRT}) fine = .6; }
  oColour = vec4(sqrt(clamp(c, 0., 1.)), float(code) / 255.);
  // the brush: which stroke this point belongs to, and how far off its middle is on the picture
  vec3 r = abs(vR); vec2 q, qx, qy; if (r.x > r.y * 1.1 && r.x > r.z * 1.1) { q = p.zy + 3.1; qx = dx.zy; qy = dy.zy; } else if (r.y > r.z * 1.25) { q = p.xz + 7.7; qx = dx.xz; qy = dy.xz; } else { q = p.xy; qx = dx.xy; qy = dy.xy; }
  if (vX > .5 && kind == ${KIND.TRUNK}) { float cs = .72, sn = p.x > 0. ? .69 : -.69; mat2 R = mat2(cs, sn, -sn, cs); q = R * q; qx = R * qx; qy = R * qy; }
  vec4 st = texture(uTile, q / (.5 * scale)); vec2 d = (st.xy * 2. - 1.) * .08 * scale * fine; float det = qx.x * qy.y - qx.y * qy.x; vec2 off = abs(det) > 1e-9 ? vec2(d.x * qy.y - d.y * qy.x, qx.x * d.y - qx.y * d.x) / det : vec2(0.); float ol = length(off); off *= min(1., 35. / max(ol, 1e-3));
  if (s0.x > .5 && .3 * st.a + .7 * (kind == ${KIND.HAT} ? .9 : clamp((1.5 - p.y) / 1.3, 0., .85)) > (s0.x - 1.) * 1.01) discard; // a coat on its way on or off: it goes on stroke by stroke, from the shoulders down, and the hat last
  oFacing = vec4(enoct(normalize(n)) * .5 + .5, s0.y, st.a); oMark = vec4((off + 127.) / 254., st.b, float(vT.w + 1) / 255.);
}`
