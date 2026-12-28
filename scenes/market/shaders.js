// The live painting's shaders. Picture coordinates are 1600 x 900 throughout; world coordinates are metres.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
const float HZ = 140., CAM = 12.2, FL = 1300.;
uniform vec4 uView;
vec4 at(vec2 p, float Z) { return vec4(p * uView.xy + uView.zw, 1. - 2. * clamp(14. / Z, 0., 1.), 1.); }
`
const SHADOW = `
uniform sampler2DShadow uShadow; uniform mat4 uSunM;
float sunAt(vec3 p, float r) { vec3 q = (uSunM * vec4(p, 1.)).xyz * .5 + .5; float v = 0.; for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) v += texture(uShadow, vec3(q.xy + vec2(i, j) * r, q.z - .0012)); return v / 9.; }
`
const HASH = `float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`
// ---- the shape of the place, kept as normals and distance
export const SHAPE = [HEAD + `in vec3 aP, aN; out vec3 vN; out float vZ; uniform float uOwn;
void main() { vec2 p = vec2(800. + aP.x * FL / aP.z, HZ + (CAM - aP.y) * FL / aP.z); vec4 q = uOwn > .5 ? vec4(p.x / 800. - 1., 1. - p.y / 450., 1. - 28. / aP.z, 1.) : at(p, aP.z); gl_Position = q * aP.z; vN = aN; vZ = aP.z; }`,
HEAD + `in vec3 vN; in float vZ; out vec4 o; void main() { o = vec4(vN, 100. / vZ); }`]
export const DEPTH = [HEAD + `in vec3 aP; uniform mat4 uSunM; void main() { gl_Position = uSunM * vec4(aP, 1.); }`, HEAD + `void main() {}`]
const QUAD = HEAD + `out vec2 vUv; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; vUv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`
// ---- where the sun reaches, with a soft hand-drawn edge
export const REACH = [QUAD, HEAD + SHADOW + `in vec2 vUv; out vec4 o; uniform sampler2D uShape, uClouds;
void main() { vec2 p = vec2(vUv.x * 1600., (1. - vUv.y) * 900.); vec4 g = texelFetch(uShape, ivec2(vUv * vec2(1600., 900.)), 0); if (g.w < .7) { o = vec4(1.); return; }
  float Z = 100. / g.w; vec3 w = vec3((p.x - 800.) * Z / FL, CAM - (p.y - HZ) * Z / FL, Z), n = normalize(g.xyz);
  vec2 j = texture(uClouds, vec2(p.x / 420., p.y / 150.)).rb - .5, k = texture(uClouds, vec2(p.x / 90., p.y / 40.) + .3).gb - .5; w.xz += (j * .55 + k * .30) * (n.y > .8 ? 1. : .35);
  o = vec4(sunAt(w + n * .22, .0011), 0., 0., 1.); }`]
// ---- lamps and fires on the ground and walls
export const LAMPS = `uniform vec4 uLamp[40]; uniform vec4 uLampC[40]; uniform int uLamps;
vec3 lampAt(vec3 p, vec3 n, float wrap) { vec3 s = vec3(0.); for (int i = 0; i < uLamps; i++) { vec3 d = uLamp[i].xyz - p; float r = uLamp[i].w, q = dot(d, d) / (r * r), a = 1. / (1. + 5. * q) - .045; if (a <= 0.) continue; float f = clamp((dot(normalize(d), n) + wrap) / (1. + wrap), 0., 1.); s += uLampC[i].rgb * a * f; } return s / (1. + .30 * max(s.r, max(s.g, s.b))); }
`
export const POOL = [QUAD, HEAD + LAMPS + `in vec2 vUv; out vec4 o; uniform sampler2D uShape; uniform float uWet;
void main() { vec2 p = vec2(vUv.x * 1600., (1. - vUv.y) * 900.); vec4 g = texture(uShape, vUv); if (g.w < .7) { o = vec4(0.); return; } float Z = 100. / g.w; vec3 w = vec3((p.x - 800.) * Z / FL, CAM - (p.y - HZ) * Z / FL, Z), n = normalize(g.xyz);
  float s = 0.; if (uWet > .01 && n.y > .92 && w.y < .25) for (int i = 0; i < uLamps; i++) { vec4 l = uLamp[i]; float m = FL / l.z, x = 800. + l.x * m, y0 = HZ + CAM * m, y1 = y0 + l.y * m, d = (p.x - x) / (3. + .055 * abs(p.y - y0)); s += uLampC[i].r * exp(-d * d) * smoothstep(y0 - 3., y0 + 8., p.y) * exp(-max(0., p.y - y1) / (1.6 * m)); }
  o = vec4(lampAt(w, n, .35), s * uWet); }`]
// ---- shadows of people and beasts, laid on the ground
// Two pictures of the same figure can lie over each other, one giving way to the other: from step to step, in a turn, or from pose to pose.
export const FIGURE = `in vec4 aA, aR, aO, aF; in uvec4 aC, aD; in vec4 aG, aI; uniform vec2 uPeople, uThings; out vec2 vT, vU; flat out vec4 vBoxA, vBoxB; flat out vec2 vMix;
float far() { return aO.z + (aF.w > 5. ? aF.w - 10. : 0.); } // somebody can be drawn a little nearer or further off than they stand; their light and shadow stay where they are
vec2 corner(vec2 c, vec2 sheet) { vec2 k = aA.z * vec2(aF.z, 1.), ka = k * vec2(aF.x, 1.), kb = k * vec2(aI.z, 1.), a0 = -aO.xy * ka, a1 = (aR.zw - aO.xy) * ka, lo = min(a0, a1), hi = max(a0, a1);
  if (aI.w > 0.) { vec2 b0 = -aI.xy * kb, b1 = (aG.zw - aI.xy) * kb; lo = min(lo, min(b0, b1)); hi = max(hi, max(b0, b1)); }
  vec2 l = mix(lo, hi, c); vT = (aR.xy + aO.xy + l / ka) / sheet; vU = aI.w > 0. ? (aG.xy + aI.xy + l / kb) / sheet : vec2(0.); vBoxA = vec4(aR.xy, aR.xy + aR.zw) / sheet.xyxy; vBoxB = vec4(aG.xy, aG.xy + aG.zw) / sheet.xyxy; vMix = vec2(aI.w, aI.z * aF.x); return l; }
`, FIGURE_IN = `in vec2 vT, vU; flat in vec4 vBoxA, vBoxB; flat in vec2 vMix; float inside(vec2 t, vec4 b) { vec2 q = step(b.xy, t) * step(t, b.zw); return q.x * q.y; }
`
export const CAST = [HEAD + FIGURE + `uniform vec3 uSunDir; uniform float uReach; flat out float vMode;
void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); vMode = aO.w; vec2 l = corner(c, vMode > .5 && vMode < 1.5 ? uPeople : uThings); float a = aA.w, m = FL / far(); l = vec2(l.x * cos(a) - l.y * sin(a), l.x * sin(a) + l.y * cos(a)) / m;
  float H = aF.y - l.y; vec2 s = -normalize(uSunDir.xz), w = vec2(-s.y, s.x); if (w.x < 0.) w = -w; vec2 g = vec2((aA.x - 800.) / m, far()) + w * l.x + s * H * uReach;
  g.y = max(g.y, 15.); vec2 p = vec2(800. + g.x * FL / g.y, HZ + CAM * FL / g.y); gl_Position = vec4(p.x / 800. - 1., 1. - p.y / 450., 0., 1.); if (aF.w < .5) gl_Position = vec4(2., 2., 2., 1.); }`,
HEAD + FIGURE_IN + `flat in float vMode; out vec4 o; uniform sampler2D uP0, uP1, uP2, uThing;
float dark(vec2 t, vec2 dx, vec2 dy) { return min(1., vMode > .5 ? dot(textureGrad(uP0, t, dx, dy).rgb + textureGrad(uP1, t, dx, dy).rgb, vec3(1.)) + textureGrad(uP2, t, dx, dy).r : textureGrad(uThing, t, dx, dy).a) * (vMode > 1. && vMode < 1.5 ? 1. - (vMode - 1.) / .4 : 1.); }
void main() { vec2 dx = dFdx(vT) * 2.2, dy = dFdy(vT) * 2.2, ex = dFdx(vU) * 2.2, ey = dFdy(vU) * 2.2; float ia = inside(vT, vBoxA), ib = vMix.x > 0. ? inside(vU, vBoxB) : 0.; if (ia + ib < .5) discard; float a = ia > 0. ? dark(vT, dx, dy) : 0.; if (vMix.x > 0.) a = mix(a, ib > 0. ? dark(vU, ex, ey) : 0., vMix.x); o = vec4(a, 0., 0., 1.); }`]
export const TOUCH = [HEAD + `in vec4 aA; out vec2 vC; void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vC = c; vec2 p = aA.xy + c * aA.zw; gl_Position = vec4(p.x / 800. - 1., 1. - p.y / 450., 0., 1.); }`, HEAD + `in vec2 vC; out vec4 o; void main() { o = vec4(0., 1. - smoothstep(.1, 1., length(vC)), 0., 1.); }`]
// ---- how the ground lies: where puddles gather (x), how even it is (y), the ways people beat through the snow (z), grit (w)
export const LIE = [QUAD, HEAD + `in vec2 vUv; out vec4 o; uniform sampler2D uShape, uClouds;
float way(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
void main() { vec2 p = vec2(vUv.x * 1600., (1. - vUv.y) * 900.); float Z = 100. / max(texture(uShape, vUv).w, .2); vec2 w = vec2((p.x - 800.) * Z / FL, Z); vec4 a = texture(uClouds, w * .023), b = texture(uClouds, w * .11 + .4); float grain = texture(uClouds, w * .43).b;
  float d = min(min(way(w, vec2(24., 57.), vec2(6.5, 45.)), way(w, vec2(9., 82.), vec2(6.5, 45.))), min(way(w, vec2(6.5, 45.), vec2(5., 21.)), min(way(w, vec2(-15., 43.), vec2(-1.5, 41.)), way(w, vec2(-12.5, 82.), vec2(-15., 26.)))));
  o = vec4(a.r * .34 + b.g * .42 + a.b * .24 + .07 * (grain - .5), a.r * .5 + b.g * .3 + a.b * .2, (1. - smoothstep(.5, 2.6, d + (b.r - .5) * 2.4)) * .62 + .16 * smoothstep(.45, .6, b.b), grain); }`]
// ---- shared by the town and anything laid flat upon it
const TOWN = SHADOW + HASH + `
uniform sampler2D uMarks, uShape, uReachT, uCast, uPool, uClouds, uGround; uniform vec3 uSunDir, uSun, uAmb, uBounce, uTop, uMid, uLow, uCloudLit, uCloudDim, uHaze, uGlowC, uMoon; uniform vec2 uGlow; uniform float uGlowK, uStars, uCover, uTime, uDark, uMist, uAge, uUp, uWet, uSnow, uRain, uFog; uniform float uLit[48];
vec3 sky(vec2 p) {
  float t = clamp(p.y / 172., 0., 1.); vec3 c = mix(mix(uTop, uMid, smoothstep(0., .55, t)), uLow, smoothstep(.4, 1., t));
  if (uStars > 0.) for (int k = 0; k < 2; k++) { float s = k < 1 ? 17. : 29.; vec2 g = floor(p / s), f = vec2(hash(g + 3.), hash(g + 9.)) * .8 + .1; float h = hash(g + float(k) * 40.); if (h > .80) { float d = length(p - (g + f) * s); c += uStars * (1. - smoothstep(.25, 1.25, d)) * (.22 + .70 * pow(fract(h * 31.), 2.)) * (1. - t * .8) * vec3(.95, .95, .85); } }
  vec2 g = (p - uGlow) * vec2(.8, 1.35); float gl = uGlowK * exp(-length(g) / 260.); c = mix(c, uGlowC, clamp(gl, 0., .85));
  if (uMoon.z > 0.) { float r = 11., d = length(p - uMoon.xy); float x = (p.x - uMoon.x) / r, y = (p.y - uMoon.y) / r, e = sqrt(max(0., 1. - y * y)) * cos(uAge * 6.2832); float on = uAge < .5 ? smoothstep(-.12, .12, x - e) : smoothstep(-.12, .12, -x - e); c += uMoon.z * vec3(.30, .32, .34) * exp(-d / 34.) * .7; c = mix(c, vec3(.96, .93, .80) * (.93 + .09 * texture(uClouds, p / 90.).r), uMoon.z * (1. - smoothstep(r - 1.2, r + .4, d)) * mix(.10, 1., on)); }
  float h = max(.10, (205. - p.y) / 205.); vec2 q = vec2((p.x - 800.) / 1600. / h * .42 + uTime * .000011, .30 / h);
  vec4 a = texture(uClouds, q * vec2(1.15, .26)), b = texture(uClouds, q * vec2(2.3, .50) + vec2(uTime * .000006 + .37, .2)); float st = texture(uClouds, vec2(p.x / 760., p.y / 210.)).b - .5;
  float v = a.r * .62 + a.g * .20 + b.g * .16 + st * .14, th = mix(.80, .12, uCover), den = smoothstep(th - .20, th + .24, v), core = smoothstep(th + .06, th + .56, v);
  vec3 cl = mix(uCloudLit, uCloudDim, clamp(core * 1.05 + (b.r - .5) * .5, 0., 1.)); cl += uGlowC * gl * .35; c = mix(c, cl, den * mix(.92, .55, t * t));
  return c + st * .035 * (1. - uDark * .7);
}
struct Lit { vec3 light, glow; };
Lit townLight(vec2 uv, vec2 p, vec4 g) {
  float Z = 100. / max(g.w, .2); vec3 n = normalize(g.xyz + vec3(0., 1e-4, 0.)); float Y = CAM - (p.y - HZ) * Z / FL; bool far = g.w < .7, ground = !far && n.y > .92 && Y < .25;
  vec3 w3 = vec3((p.x - 800.) * Z / FL, Y, Z); vec2 s = texture(uCast, uv).rg; float vis = texture(uReachT, uv).r; if (ground) vis *= 1. - .84 * s.r; if (far) { n = vec3(0., 1., 0.); vis = mix(.80, 1., smoothstep(.30, .58, texture(uClouds, vec2(p.x / 1500. + uTime * .00002, p.y / 260.)).r)); }
  float w = smoothstep(-.16, .24, dot(n, uSunDir)); w *= mix(1., .84, ground || far ? 0. : smoothstep(.0, .9, -n.z) * (1. - w));
  if (w3.x < -15. && n.y > .3 && Y > 3.) vis *= .5; float wall = ground ? 0. : 1. - uDark; vec3 L = uAmb * (ground ? mix(1.02, 1.06, uDark) : far ? mix(1.14, 1., uDark) : mix(.94, 1.03, clamp(Y / 12., 0., 1.)) + .37 * wall) + uSun * vis * w * (far ? vec3(1.38) : ground ? mix(vec3(1.06, 1.00, 1.00), vec3(1.), uDark) : vec3(1. - .26 * wall)) + (n.y < .5 && !far ? uBounce : uBounce * .25); if (ground) L *= 1. - .25 * s.g * (1. - s.r * vis * .4);
  Lit o; o.light = L; o.glow = texture(uPool, uv).rgb; return o;
}
// Nine looks at the shadow for the houses, four are enough for somebody small.
float sunNear(vec3 p, float r) { vec3 q = (uSunM * vec4(p, 1.)).xyz * .5 + .5; q.z -= .0012; return .25 * (texture(uShadow, vec3(q.xy + vec2(r, r * .4), q.z)) + texture(uShadow, vec3(q.xy + vec2(-r * .4, r), q.z)) + texture(uShadow, vec3(q.xy - vec2(r, r * .4), q.z)) + texture(uShadow, vec3(q.xy + vec2(r * .4, -r), q.z))); }
float thick(float z) { return uMist * smoothstep(mix(26., 16., uFog), mix(120., 76., uFog), z) * mix(.62, .84, uFog); }
// What rain and snow do to the painted ground and roofs. Where puddles gather and feet have trodden is worked out once (LIE). Returns the paint; .a is how much of a mirror the ground is.
vec4 weathered(vec3 c, vec2 p, vec4 g, bool sky_) {
  if (uWet + uSnow < .01 || sky_) return vec4(c, 0.); float Z = 100. / max(g.w, .2), lum = dot(c, vec3(.3, .59, .11)), up = normalize(g.xyz + vec3(0., 1e-4, 0.)).y, mirror = 0.; vec3 w = vec3((p.x - 800.) * Z / FL, CAM - (p.y - HZ) * Z / FL, Z); bool far = g.w < .7, ground = !far && up > .92 && w.y < .25;
  if (far) { // fields white, hedges and woods dusted, brick and wood and water left as they are
    float land = smoothstep(40., 118., p.y), field = smoothstep(.34, .60, lum), red = smoothstep(.07, .18, c.r - c.g), water = smoothstep(.0, .08, c.b - c.r) * smoothstep(100., 125., p.y), n = texture(uClouds, p / vec2(300., 60.)).r, k = uSnow * (.30 + .62 * field) * mix(.52, 1., land) * (1. - .85 * red) * (1. - .55 * water) * (.86 + .5 * (n - .5));
    return vec4(mix(c, vec3(.83, .87, .925) * (.86 + .16 * lum), clamp(k * 1.1, 0., .9)), 0.); }
  if (ground) {
    vec4 lay = texture(uGround, vec2(p.x / 1600., 1. - p.y / 900.)); float n = lay.y, grain = lay.w;
    if (uWet > .01) { c = mix(c, c * (.62 + .22 * lum) + .02, uWet * (.75 + .25 * n)); float q = lay.x, th = .705 - .135 * uWet, pud = smoothstep(th, th + .022, q) * smoothstep(.15, .5, uWet) * (1. - .55 * smoothstep(46., 84., Z)); c *= 1. - .22 * uWet * smoothstep(th - .035, th, q) * (1. - pud); mirror = uWet * (.07 + .07 * grain) + pud * .70; }
    if (uSnow > .01) { float trod = lay.z;
      float k = clamp(smoothstep(.0, .30, uSnow * 1.25 - n * .62 + .12 - trod * .30 * (1.3 - uSnow)), 0., 1.) * (1. - trod * .38); vec3 s = vec3(.875, .90, .935) * (.90 + .16 * n + .10 * (grain - .5)) * (1. - trod * .20 * (.6 + grain)); c = mix(c, s, k * .96); mirror *= 1. - k; }
  } else if (uSnow > .01 && up > .22) { float n = texture(uClouds, p / vec2(120., 46.)).g; c = mix(c, vec3(.88, .905, .935) * (.70 + .46 * lum + .10 * n), smoothstep(.08, .34, uSnow * 1.2 - n * .38) * .90); }
  return vec4(c, mirror);
}
vec3 wrapUp(vec3 c, vec3 L, vec3 pool, vec2 p, float invZ) { c = c * L + c * pool * (1. - .55 * min(L, vec3(1.))) ; float d = invZ < .7 ? 1. : smoothstep(60., 190., 100. / invZ); float hz = d * mix(.10, .34, uDark) + thick(100. / max(invZ, .2)); c = mix(c, min(c, uHaze * .98), smoothstep(.35, .7, hz)); return mix(c, uHaze, clamp(hz, 0., .93)); }
`
export const TOWNS = [QUAD, HEAD + TOWN + `in vec2 vUv; out vec4 o; uniform sampler2D uLand; uniform vec4 uBack;
void main() { vec2 p = vUv * uBack.xy + uBack.zw; p.y = uBack.w + (1. - vUv.y) * uBack.y; vec2 uv = p / vec2(1600., 900.), fuv = vec2(uv.x, 1. - uv.y); vec4 m = texture(uMarks, uv), r = texelFetch(uMarks, clamp(ivec2(uv * vec2(3200., 1800.)), ivec2(0), ivec2(3199, 1799)), 0); vec3 c = texture(uLand, uv).rgb; vec4 g = texture(uShape, fuv); float invZ = g.w; bool sky_ = r.b > .96 || (r.r < .02 && r.b > .02 && r.g < .02);
  Lit l = townLight(fuv, p, g); vec4 q = weathered(c, p, g, sky_); c = q.rgb; vec3 k;
  if (q.a > .01) { // the ground as a mirror: sky, the hall and the houses upside down, lamps drawn out into long streaks
    float Z = 100. / invZ, zw = 83., h = (zw - Z) * CAM / Z, x = (p.x - 800.) / FL * zw; vec2 b = vec2(800. + x * FL / zw, HZ + (CAM - h) * FL / zw), wob = (texture(uClouds, p / vec2(70., 26.) + uTime * .02).rg - .5) * vec2(7., 12.); vec3 sk = mix(mix(uLow, uMid, clamp((h - 7.) / 16., 0., 1.)), uCloudDim, .75 * uCover * smoothstep(.35, .7, texture(uClouds, vec2(p.x / 900. + uTime * .0004, p.y / 170.)).r)), im = mix(texture(uLand, clamp((b + wob) / vec2(1600., 900.), 0., 1.)).rgb * (uAmb + uSun * .25), sk, smoothstep(6.6, 8.2, h + wob.y * .05));
    if (uRain > .01) { vec2 w2 = vec2((p.x - 800.) * Z / FL, Z) * 1.7, id = floor(w2); float t = uTime * 1.3 + hash(id) * 9., n = floor(t), f = t - n; vec2 at = vec2(hash(id + n * 1.7), hash(id + n * 2.3 + 5.)) * .6 + .2; float d = length(w2 - id - at) / .36; im += (smoothstep(.12, .0, abs(d - f)) * (1. - f) * .24 * uRain) * (.35 + .65 * (1. - uDark)); }
    c = c * (1. - q.a * .55); k = wrapUp(c, l.light, l.glow, p, invZ); k += im * q.a * mix(.62, .50, uDark) + vec3(1., .66, .30) * texture(uPool, fuv).a * (.12 + q.a) * .85; } else k = wrapUp(c, l.light, l.glow, p, invZ);
  if (r.r > .02) { int h = int(r.g * 51. + .5); float lit = h < 48 ? uLit[h] : 0., room = r.b * 1.27, on = smoothstep(room - .02, room + .02, lit * 1.04) * step(.01, lit), lum = dot(c, vec3(.3, .59, .11)); vec3 w = mix(vec3(1., .66, .27), vec3(1., .80, .46), fract(room * 13.)) * (.70 + .5 * lum) * (.94 + .06 * sin(uTime * (1.1 + room) + room * 40.)); k = mix(k, w, m.r * on * smoothstep(.05, .75, uDark)); }
  if (sky_) k = mix(k, mix(sky(p), uHaze, clamp(uMist * mix(.25, .92, uFog), 0., .92)), smoothstep(.0, .9, m.b));
  o = vec4(k, 1.); }`]
// ---- people, beasts, stalls
export const SPRITES = [HEAD + FIGURE + LAMPS + `out vec2 vPic; out vec3 vW, vLamp; flat out float vMode, vFlip; flat out vec2 vLSide; flat out vec3 c0, c1, c2, c3, c4, c5;
vec3 un(uint c) { return vec3(float(c >> 16), float((c >> 8) & 255u), float(c & 255u)) / 255.; }
void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); vMode = aO.w; vFlip = aF.x; vec2 l = corner(c, vMode > .5 && vMode < 1.5 ? uPeople : uThings); float a = aA.w; l = vec2(l.x * cos(a) - l.y * sin(a), l.x * sin(a) + l.y * cos(a));
  vec2 p = aA.xy + l; float m = FL / far(); vPic = p; vW = vec3((p.x - 800.) / m, aF.y - l.y / m, far()); gl_Position = at(p, vMode > 1.5 && vMode < 2.5 ? 14. : aO.z - .02);
  c0 = un(aC.x); c1 = un(aC.y); c2 = un(aC.z); c3 = un(aC.w); c4 = un(aD.x); c5 = un(aD.y); vec3 mid = vec3((aA.x - 800.) / m, aF.y + 1.1, far()); vec3 A = lampAt(mid, vec3(-.8, .1, -.6), .5), B = lampAt(mid, vec3(.8, .1, -.6), .5); vLamp = max(A, B) + .25 * min(A, B); float s = dot(A + B, vec3(1.)); vLSide = vec2(s > .001 ? dot(B, vec3(1.)) / s : .5, min(s, 1.)); }`,
HEAD + TOWN + FIGURE_IN + `in vec2 vPic; in vec3 vW, vLamp; flat in float vMode, vFlip; flat in vec2 vLSide; flat in vec3 c0, c1, c2, c3, c4, c5; out vec4 o; uniform sampler2D uP0, uP1, uP2, uThing; uniform float uFace, uSide;
vec3 tint(vec3 c, float s) { float l = dot(c, vec3(.3, .59, .11)); vec3 d = c * vec3(.56 + .14 * l, .44 + .22 * l, .46 + .20 * l), h = mix(c, vec3(1., .968, .894), .42); return s < .5 ? mix(d, c, s * 2.) : mix(c, h, s * 2. - 1.); }
void main() { vec2 dx = dFdx(vT) * .8, dy = dFdy(vT) * .8, ex = dFdx(vU) * .8, ey = dFdy(vU) * .8; vec3 c; float a, two = vMix.x, ia = inside(vT, vBoxA), ib = two > 0. ? inside(vU, vBoxB) : 0.; if (ia + ib < .5) discard;
  if (vMode > 1.5) { vec4 t = textureGrad(uThing, vT, dx, dy); if (t.a < .01) discard; vec2 uv = vec2(vPic.x / 1600., 1. - vPic.y / 900.); vec4 g = texture(uShape, uv); Lit l = townLight(uv, vPic, g); o = vec4(wrapUp(t.rgb / t.a, l.light, l.glow, vPic, g.w) * t.a, t.a) * (vMode < 2.5 ? 1. - (vMode - 2.) / .4 : 1.); return; }
  // The empty parts of the box go first: only what is painted is worth asking the sun about.
  bool who = vMode > .5; vec3 p, q, r; float s = 0.; vec4 t;
  if (who) { p = textureGrad(uP0, vT, dx, dy).rgb * ia; q = textureGrad(uP1, vT, dx, dy).rgb * ia; r = textureGrad(uP2, vT, dx, dy).rgb * ia;
    if (two > 0.) { vec3 z = textureGrad(uP2, vU, ex, ey).rgb * ib; if (vMix.y < 0.) z = z.rbg; p = mix(p, textureGrad(uP0, vU, ex, ey).rgb * ib, two); q = mix(q, textureGrad(uP1, vU, ex, ey).rgb * ib, two); r = mix(r, z, two); } s = dot(p + q, vec3(1.)); a = min(1., s + r.r) * (1. - (vMode - 1.) / .4); if (a < .02) discard; }
  else { t = textureGrad(uThing, vT, dx, dy) * ia; if (two > 0.) t = mix(t, textureGrad(uThing, vU, ex, ey) * ib, two); if (vMode > .01) t *= (vMode - .02) / .4; a = t.a; if (a < .01) discard; } // between 0 and a half the mode says how far something has faded
  vec3 to = uSunDir * .55; float vis = vW.z > 120. ? 1. : sunNear(vW + to + vec3(0., .12, -.25), .0008), side = uSide; vec3 key = uSun * vis * uFace;
  vec3 L = uAmb * mix(1.44 - .42 * vis * uUp, 1.16, uDark) + key + uBounce * .8;
  if (who) { side = mix(side, vLSide.x, clamp(vLSide.y * 1.2 - dot(key, vec3(.9)), 0., 1.)); if (vFlip < 0.) side = 1. - side; float form = s > .003 ? clamp(mix(r.g, r.b, side) / s, 0., 1.) : .5; form = mix(.5, form, .72 + .28 * max(vis * uUp, vLSide.y));
    c = tint(c0, form) * p.r + tint(c1, form) * p.g + tint(c2, form) * p.b + tint(c3, form) * q.r + tint(c4, form) * q.g + tint(c5, form) * q.b; c = (c / max(s, 1.) + vec3(.150, .094, .063) * r.r) * (1. - (vMode - 1.) / .4); } else c = t.rgb;
  L *= mix(.86, 1., smoothstep(-.1, 1.0, vW.y)); c = c * L + c * vLamp * (1. - .55 * min(L, vec3(1.)));
  float hz = thick(vW.z) + smoothstep(60., 190., vW.z) * mix(.10, .34, uDark); o = vec4(mix(c, uHaze * a, clamp(hz, 0., .93)), a); }`]
// ---- smoke, flames, haloes, water
export const SOFT = [HEAD + `in vec4 aA, aB; in vec2 aC; out vec2 vC; out vec4 vK; flat out vec2 vS; void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vC = c; vK = aB; vS = vec2(aC.y, aC.y); gl_Position = at(aA.xy + c * aA.zw, aC.x); vS.x = aC.y; }`,
HEAD + `in vec2 vC; in vec4 vK; flat in vec2 vS; out vec4 o; void main() { if (vS.x < 0.) { // one tongue of fire: a leaf that leans and licks, pale at the heart
    float u = (1. - vC.y) * .5, x = vC.x + .75 * u * u * sin(u * 3.0 - vK.r), w = 1.55 * pow(u + .015, .55) * pow(1. - u, .95), d = abs(x) / max(w, .001), a = (1. - smoothstep(.80, 1., d)) * step(d, 1.) * vK.a, heat = (1. - d) * .85 + (1. - u) * .75 - .42;
    o = vec4(mix(mix(vec3(.80, .25, .07), vec3(.98, .58, .16), smoothstep(-.1, .32, heat)), vec3(1., .90, .56), smoothstep(.42, .82, heat)) * a, a); return; }
  float d = length(vC); if (vS.x < .001) { float a = vK.a * pow(max(0., 1. - d), 2.2); o = vec4(vK.rgb * a, 0.); } else { float a = vK.a * (1. - smoothstep(vS.x, 1., d)); o = vec4(vK.rgb * a, a); } }`]
// ---- the varnish over everything
export const VARNISH = [QUAD, HEAD + HASH + `in vec2 vUv; out vec4 o; uniform sampler2D uScene, uFinish; uniform vec4 uBack; uniform float uFore, uWarm;
void main() { vec3 c = texture(uScene, vUv).rgb; vec2 p = vec2(vUv.x * uBack.x + uBack.z, uBack.w + (1. - vUv.y) * uBack.y);
  c = mix(c, vec3(.157, .102, .094), clamp((p.y - 690.) / 210., 0., 1.) * uFore);
  float t = clamp((length(p - vec2(885., 470.)) - 220.) / 780., 0., 1.); vec4 v = t < .42 ? mix(vec4(1., .894, .612, .2 * uWarm), vec4(1., .863, .588, .06 * uWarm), t / .42) : t < .62 ? mix(vec4(1., .863, .588, .06 * uWarm), vec4(.235, .141, .118, .04), (t - .42) / .2) : mix(vec4(.235, .141, .118, .04), vec4(.149, .086, .102, .36), (t - .62) / .38); c = mix(c, v.rgb, v.a);
  float l = dot(c, vec3(.3, .59, .11)); c = clamp(l + (c - l) * 1.14, 0., 1.); c = c + .16 * (c - c * c) + .44 * (c - .45) * c * (1. - c);
  float m = .8 + .3 * texture(uFinish, p / vec2(1600., 900.)).r + (hash(floor(p * 2.)) - .5) * .03; c = c * m * vec3(1.03, 1., .945) + vec3(.008, .004, .008); o = vec4(c, 1.); }`]
