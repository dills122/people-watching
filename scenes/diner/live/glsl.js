// The light and the brushwork, in GLSL. Every pass counts pixels from the top left of the whole picture: 2400 x 1350 of them at its full size, fewer on a machine that cannot keep up.
export const head = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D; precision highp sampler2DArrayShadow; precision highp sampler2DArray;
#define PI 3.14159265
`
export const quad = head + `
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`

// Only the squares that need it: see tiles.js.
export const tileV = head + `layout(location=0) in vec4 aT; uniform vec2 uSize; void main() { gl_Position = vec4(min(aT.xy + vec2(gl_VertexID & 1, gl_VertexID >> 1) * aT.zw, uSize) / uSize * 2. - 1., 0., 1.); }`

// puts the empty place back in those squares, before the people are drawn over it
export const cleanF = head + `uniform sampler2D uFloor; layout(location=0) out vec4 a; layout(location=1) out vec4 b; layout(location=2) out vec4 c; void main() { a = b = c = vec4(0.); gl_FragDepth = texelFetch(uFloor, ivec2(gl_FragCoord.xy), 0).r; }`

export const camera = `
uniform ivec2 uOff; uniform float uRes; // pixels per unit of the 1600 x 900 picture
const vec3 EYE = vec3(0., 1.7, -1.6);
vec3 ray(vec2 p) { return vec3((p.x / uRes - 800.) / 1800., -(p.y / uRes - 478.) / 1800., 1.); }
vec3 unoct(vec2 e) { vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y)); float t = max(-n.z, 0.); n.x += n.x >= 0. ? -t : t; n.y += n.y >= 0. ? -t : t; return normalize(n); }
vec2 enoct(vec3 n) { n /= abs(n.x) + abs(n.y) + abs(n.z); return n.z >= 0. ? n.xy : (1. - abs(n.yx)) * vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.); }`

export const noise = `
uniform sampler2D uNoise;
float vn(vec2 p, int c) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); vec4 t = texture(uNoise, (i + f + .5) / 256.); return c == 0 ? t.x : t.y; }
float N1(vec2 p) { return vn(p, 0); } float N2(vec2 p) { return vn(p, 1); }
float fbm(vec2 p) { return N1(p) * .6 + N2(p * 2.1) * .3 + N1(p * 4.3) * .15; }`

// The railcar's own frame of reference.
const diner = `
const vec3 DO = vec3(4.73, 0., 8.15), DX = vec3(-.9658747, 0., .2590124), DZ = vec3(-.2590124, 0., -.9658747);
vec2 inDiner(vec3 p) { return vec2(dot(p - DO, DX), dot(p - DO, DZ)); }
uniform vec4 uWash; // the washing truck: where its spray is along the front, how wet the street was before it, how hard it rains, seconds
float wetHere(float wet, vec3 p) { return uWash.x > 90. ? wet : mix(uWash.y, wet, smoothstep(.2, 1.7, uWash.x - inDiner(p).x)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
bool within(vec3 p) { vec2 d = inDiner(p); return p.y > .9 && p.y < 3.46 && d.x > -.02 && d.x < 8.42 && d.y < -.03 && d.y > -4.05; }`

// ---- the empty place, laid into the depth buffer once
export const floorDepth = head + `
uniform usampler2D uInv; uniform ivec2 uOff; const float NEAR = .5;
void main() { gl_FragDepth = 1. - NEAR * float(texelFetch(uInv, ivec2(gl_FragCoord.xy) + uOff, 0).r) / 262140.; }`

// ---- brush strokes for the empty place: each pixel learns which stroke it belongs to and where that stroke took its colour
export const strokeV = head + camera + `
uniform sampler2D uColour, uFacing, uGrain; uniform usampler2D uCode; uniform sampler2D uKinds; uniform ivec2 uGrid, uFull; uniform float uK; uniform vec4 uBrush; uniform vec4 uRule; uniform float uSeed; uniform vec2 uSize; // width, length, spacing, jitter | need, by size, error, layer
flat out ivec2 vSeat; flat out vec3 vMix; out vec3 vAt; flat out float vObj; flat out float vHold;
uint h(uint x) { x ^= x >> 16; x *= 0x45d9f3bu; x ^= x >> 15; x *= 0x2c1b3c6du; return x ^ x >> 16; }
void main() {
  int id = gl_InstanceID, v = gl_VertexID; uint s = h(uint(id) * 7u + uint(uSeed) * 65537u); float r[6]; for (int i = 0; i < 6; i++) { s = h(s + 0x9e3779b9u); r[i] = float(s & 0xffffffu) / 16777216.; }
  int n = uGrid.x * uGrid.y; int k = int((uint(id) * 2654435761u >> 1) % uint(n)); // a shuffled grid, so no stroke pattern shows
  vec2 c = (vec2(k % uGrid.x, k / uGrid.x) + vec2(r[0], r[1])) * uBrush.z; ivec2 q = ivec2(c);
  gl_Position = vec4(2., 2., 2., 1.); if (q.x >= uFull.x || q.y >= uFull.y) return;
  vec3 f = texelFetch(uFacing, q, 0).rgb; float ob = f.b * 255.; vec2 kind = texelFetch(uKinds, ivec2(int(ob + .5), 0), 0).rg * vec2(2., 1.);
  if (uRule.w > 3. && kind.y < uRule.x) return; if (uRule.w == 2. && kind.x < .55) return;
  if (uRule.z > 0.) { vec3 a = texelFetch(uColour, q, 0).rgb; float e = 0.; int R = int(uBrush.x * 1.1 + 1.); for (int i = 0; i < 8; i++) { float t = float(i) * .785; ivec2 o = clamp(q + ivec2(vec2(cos(t), sin(t)) * float(R)), ivec2(0), uFull - 1); vec3 g = texelFetch(uFacing, o, 0).rgb; vec3 d = abs(texelFetch(uColour, o, 0).rgb - a); e = max(e, d.r + d.g + d.b + (abs(g.b - f.b) > .002 ? .5 : 0.) + length(unoct(g.rg * 2. - 1.) - unoct(f.rg * 2. - 1.)) * .35); } if (e < uRule.z * (1.2 - kind.y * .8)) return; }
  float sz = (uRule.y > 0. ? kind.x : 1.) * (.7 + r[2] * .6), w = max(2.7 * uK, uBrush.x * sz), L = max(w * .9, uBrush.y * sz * (.6 + r[3] * .8)), jit = (r[4] - .5) * uBrush.w;
  // walk out from the middle, following the grain
  int seg = v / 2; float side = float(v & 1) * 2. - 1., t = float(seg - 3) / 3.; vec2 p = c, dir = vec2(1., 0.), last = vec2(0.);
  int steps = abs(seg - 3); float way = seg < 3 ? -1. : 1.;
  for (int i = 0; i <= steps; i++) { vec2 g = texelFetch(uGrain, clamp(ivec2(p / (4. * uK)), ivec2(0), ivec2(599, 336)), 0).rg * 2. - 1.; float a = atan(g.y, g.x) * .5 + jit; vec2 d = vec2(cos(a), sin(a)); if (i == 0) dir = d; else { if (dot(d, last) < 0.) d = -d; dir = normalize(mix(last, d, .6)); } last = dir; if (i < steps) p += dir * way * L / 6.; }
  vec2 o = p + vec2(-dir.y, dir.x) * side * w * .5; vSeat = q; vAt = vec3(t, side, L); vMix = vec3(r[5], w, r[2] * 7. + r[0]); vObj = ob; vHold = uRule.w;
  gl_Position = vec4((o - vec2(uOff)) / uSize * 2. - 1., 0., 1.); }`
export const strokeF = head + camera + `
uniform sampler2D uColour, uFacing, uBristle; uniform usampler2D uCode;
flat in ivec2 vSeat; flat in vec3 vMix; in vec3 vAt; flat in float vObj; flat in float vHold; out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) + uOff; vec3 g = texelFetch(uFacing, p, 0).rgb, f = texelFetch(uFacing, vSeat, 0).rgb;
  float br = texture(uBristle, vec2((vAt.x * vAt.z * .5 + vMix.z * 91.) / 680., vAt.y * .5 * min(1., vMix.y / 26.) + vMix.x)).r, u = vAt.x * .5 + .5, av = abs(vAt.y);
  if (vHold > 1.) { if (abs(g.b - f.b) > .002) discard; vec3 d = abs(texelFetch(uColour, p, 0).rgb - texelFetch(uColour, vSeat, 0).rgb); if (d.r + d.g + d.b > .13) discard; if (dot(unoct(g.rg * 2. - 1.), unoct(f.rg * 2. - 1.)) < .82) discard; if (texelFetch(uCode, p, 0).r != texelFetch(uCode, vSeat, 0).r) discard; }
  else { vec3 d = abs(texelFetch(uColour, p, 0).rgb - texelFetch(uColour, vSeat, 0).rgb); if (abs(g.b - f.b) > .002 || d.r + d.g + d.b > .2 || texelFetch(uCode, p, 0).r != texelFetch(uCode, vSeat, 0).r) discard; }
  uint what = texelFetch(uCode, p, 0).r; if (what >= 13u && what <= 15u) { vec3 d = abs(texelFetch(uColour, p, 0).rgb - texelFetch(uColour, vSeat, 0).rgb); if (d.r + d.g + d.b > .02) discard; } // no paint strays over the lettering
  float end = 1. - abs(vAt.x) + .12 * vMix.y / vAt.z; if (br - .5 * u * u * .9 < -.05 || end * 6. < av * av - (br - .5) * .8 + .1 || av > .93 + (br - .5) * .5) discard;
  o = vec4((vec2(vSeat - p) + 127.) / 254., clamp((br * .7 + av * av * .3) * min(1., .35 + vMix.y / 34.), 0., 1.), vMix.x); }`

// The empty place at a smaller size, for machines that cannot keep up: the nearest shape and matter, and the colour averaged over whatever belongs to the same thing.
export const shrinkF = head + `uniform sampler2D uColour, uFacing; uniform usampler2D uInv, uCode; uniform float uBy; layout(location=0) out vec4 oColour; layout(location=1) out vec4 oFacing; layout(location=2) out uvec4 oInv; layout(location=3) out uvec4 oCode;
void main() { vec2 s = gl_FragCoord.xy * uBy; ivec2 lim = textureSize(uColour, 0) - 1, q = min(ivec2(s), lim); oFacing = texelFetch(uFacing, q, 0); oInv = texelFetch(uInv, q, 0); oCode = texelFetch(uCode, q, 0); vec4 c = vec4(0.);
  for (int i = 0; i < 9; i++) { ivec2 g = clamp(ivec2(s + (vec2(i % 3, i / 3) - 1.) * uBy * .33), ivec2(0), lim); if (texelFetch(uCode, g, 0).r == oCode.r && abs(texelFetch(uFacing, g, 0).b - oFacing.b) < .002) c += vec4(texelFetch(uColour, g, 0).rgb, 1.); } oColour = vec4(c.rgb / c.a, 1.); }`

// ---- light
export const lights = `
const int NL = 22; uniform int uLights; uniform vec4 uLP[NL], uLC[NL], uLE[NL], uLK[NL]; // place + r2, colour + reach, wrap/zone/map/unmapped, cone axis + c0
uniform float uLC1[NL]; uniform mat4 uLM[6]; uniform vec2 uLB[6]; uniform sampler2DArrayShadow uLampMap; uniform ivec4 uSpan; // the first half of each map's layers hold the empty place, the rest the people
uniform sampler2DArrayShadow uSunMap; uniform mat4 uSunM[2]; uniform vec3 uSun, uSunC; uniform vec4 uSkyTop, uSkyLow, uGroundUp, uNight; // night: strength of lamp-hour ambience, x
uniform float uInside, uDay, uWet, uGlassK, uHaze; uniform vec3 uFog;
${['', 'Folk'].map(who => `
float lamp${who}(int m, vec3 p, float none) { vec4 c = uLM[m] * vec4(p, 1.); if (c.w < .06) return none; vec3 q = c.xyz / c.w; if (abs(q.x) > .998 || abs(q.y) > .998) return none; float d = 1. - .1 / (c.w - uLB[m].x); return texture(uLampMap, vec4(q.xy * .5 + .5, float(m${who && ' + 4'}), d)); }
float sun${who || 'At'}(vec3 p, vec3 n${who && ', vec3 a, vec3 b'}) { float s = 1.; for (int i = 0; i < 2; i++) { vec3 q = (uSunM[i] * vec4(p${who && ' - (i == 0 ? a : b)'} + n * (i == 0 ? .03 : .09), 1.)).xyz; if (max(abs(q.x), abs(q.y)) < .985) { vec3 c = q * .5 + .5; float d = c.z - (i == 0 ? .0002 : .0005), k = i == 0 ? .00085 : .0005; s = 0.; for (int j = 0; j < 4; j++) { vec2 o = vec2(j & 1, j >> 1) * 2. - 1.; s += texture(uSunMap, vec4(c.xy + o * k, float(i${who && ' + 2'}), d)); } return s * .25; } } return 1.; }`).join('')}
// both at once: the empty place's shadow and the people's
float lampBoth(int m, vec3 p, float none) { vec4 c = uLM[m] * vec4(p, 1.); if (c.w < .06) return none; vec3 q = c.xyz / c.w; if (abs(q.x) > .998 || abs(q.y) > .998) return none; float d = 1. - .1 / (c.w - uLB[m].x), k = texture(uLampMap, vec4(q.xy * .5 + .5, float(m), d)); return k > 0. ? k * texture(uLampMap, vec4(q.xy * .5 + .5, float(m + 4), d)) : 0.; }
float rake(float d) { return d <= 0. ? 0. : mix(d, 1.3 * d / (d + .24), uNight.y); } // a low sun rakes: what it only grazes still catches it
bool zone(float z, vec3 p, bool in_) { if (z < .5) return true; if (z < 1.5) return in_; if (z < 2.5) return !in_; if (z < 3.5) return !in_ && p.x < -3.4; if (z < 4.5) return !in_ && p.y < 2.6; return !in_ && p.x < -3.; }`

const shine = `
vec3 skyAt(vec3 d, vec2 s) { // s: where on the picture, in 1600 x 900 units
  float t = clamp(s.y / 480., 0., 1.), n = fbm(vec2(s.x * .003 + 5., s.y * .009)), g = exp(-pow((s.x - 300.) / 700., 2.));
  vec3 night = vec3(mix(.008, .075 + .05 * g, t * t) + .012 * n, mix(.03, .085 + .03 * g, pow(t, 1.7)) + .014 * n, mix(.036, .062, pow(t, 1.3)) + .012 * n);
  float e = clamp(d.y * 2.2, 0., 1.); vec3 day = mix(uSkyLow.rgb, uSkyTop.rgb, pow(e, .6));
  float cl = smoothstep(.02, .42, fbm(vec2(d.x / (d.y + .25) * 1.7 + uSkyTop.w, 1.3 / (d.y + .25))) + uSkyLow.w * 1.2 - .5); vec3 lit = mix(uSkyLow.rgb * 1.05, vec3(dot(uSkyLow.rgb, vec3(.33))) + uSunC * .1, .55);
  float sd = max(0., dot(normalize(d), uSun)); day = mix(day, lit, cl * .75) + uSunC * (pow(sd, 6.) * .09 + pow(sd, 60.) * .25);
  return night * uNight.x + day * uDay; }
vec3 steelSees(vec3 r, bool in_, vec3 p) { // what polished metal has in it
  if (in_) { float k = r.y > .2 ? 1.5 : .55 + .3 * sin(r.x * 7. + r.y * 9.); return vec3(.8, .66, .38) * k * uInside + uSkyLow.rgb * uDay * .25 * (.5 + .5 * sin(r.x * 7. + r.y * 9.)); }
  float s = sin(r.x * 9. + 1.3) * .5 + .5; vec3 o;
  if (r.y < -.06) { float k = exp(-pow(r.y + .32, 2.) * 14.) * (.35 + .4 * s); o = vec3(.62, .5, .26) * k + vec3(.02, .03, .03); } else { float k = exp(-pow(r.y - .1, 2.) * 60.) * mix(.12, .8, smoothstep(.35, .95, s)); o = vec3(.03, .06, .06) + vec3(.5, .52, .36) * k; }
  vec3 up = mix(uSkyLow.rgb, uSkyTop.rgb, clamp(r.y * 1.6, 0., 1.)), wall = uGroundUp.rgb * (1.1 + .5 * s) + uSunC * .05 * s, road = uGroundUp.rgb * .8;
  vec3 dd = r.y < -.04 ? road : mix(wall, up, smoothstep(.22, .34, r.y + .06 * sin(r.x * 23.) + .05 * sin(r.x * 9.)));
  return o * uNight.x + dd * uDay; }`

// ---- snow. Where it lies: on whatever faces up and sees the sky, worn thin by wheels and feet; and in a cap on every ledge.
const snow = `uniform float uSnow; uniform sampler2D uCaps; const vec3 SNOW = vec3(.7, .77, .82);
float capped(vec2 cap, vec2 pic) { return cap.x > 0. && cap.x < uSnow * (.62 + .3 * N1(vec2(pic.x * .045, cap.y * 40.)) + .16 * N2(vec2(pic.x * .16, 3.))) ? 1. : 0.; }
float lies(vec3 P, vec3 n, float open, int code, out float worn) { worn = 0.; float up = smoothstep(.4, .8, n.y); if (up <= 0. || uSnow < .01) return 0.;
  float a = fbm(P.xz * .9), b = N2(P.xz * 5.5), deep = uSnow * 1.35 * smoothstep(.06, .4, open); if (P.y < .3) { vec2 q = inDiner(P); float w = .12 * a, av = (P.x + 9.) * .9824 + (P.z - 11.4) * .1867;
    if (code == ${10}) { vec2 r = abs(vec2(q.y - 2.72, q.y - 4.1) + w); worn = q.x < 8.5 + a ? smoothstep(.34, .1, min(r.x, min(r.y, min(abs(q.y - 6.0 + w), abs(q.y - 7.45 + w))))) : smoothstep(.36, .12, min(abs(abs(av) - .45 + w), abs(abs(av) - 1.85 + w))); worn = max(worn, .75 * smoothstep(.35, .0, abs(q.y - 2.05))); }
    else worn = smoothstep(.95, .35, abs(q.y - 1.0 - .25 * a)) * (.62 + .5 * b); deep -= worn * (code == ${10} ? 1.3 : .85 * (1.15 - .5 * uSnow)); }
  return up * smoothstep(.1, .34, deep + .22 * a + .1 * b - .12 + .12 * uSnow); }`

// Three uses of one light. still: the empty place, kept and only refreshed as the hour moves. live: people in full, and on the empty place only what people change: their
// shadows and the wet road. wet: the whole street upside down, for the road to mirror.
export const lightF = kind => { const calmWet = kind === 'wet still', wet = kind === 'wet' || calmWet, still = kind === 'still', live = kind === 'live'; return head + camera + noise + diner + lights + shine + (wet ? '' : snow) + `
uniform float uMist, uFlurry;
uniform sampler2D uColour, uFacing, uShade${live ? '' : ', uFloor'}; uniform usampler2D uCode; uniform sampler2D uMatter;
${still ? 'uniform sampler2D uSkySeen;' : 'uniform sampler2D uDepth, uManColour, uManFacing, uManMark;'}
${live ? 'uniform sampler2D uStreak, uStill, uGround; uniform vec2 uWetFrom;' : wet && !calmWet ? 'uniform sampler2D uStill;' : ''}
out vec4 o;
const float NEAR = .5;
#define SHADY mix(vec3(1.), vec3(.5, .56, .66), uNight.y * uDay)
${still ? '' : '#define gone(m) texelFetch(uMatter, ivec2(who, 2 + (m)), 0).rgb // how far whoever this is has walked since the near (0) or far (1) shadows of the sun were drawn, so that a coat does not fall into its own old shadow'}
void main() {
  ivec2 f = ivec2(gl_FragCoord.xy), p = f + uOff; ${still ? 'const bool man = false;' : 'float tag = texelFetch(uManMark, f, 0).a; bool man = tag > .5 / 255.; int who = int(tag * 255. + .5); if (who > 127) who = 0;'} ${wet && !calmWet ? 'if (!man) { o = texelFetch(uStill, f, 0); return; }' : ''} float inv = (1. - ${still ? 'texelFetch(uFloor, f, 0).r' : live ? 'texelFetch(uDepth, f, 0).r' : '(man ? texelFetch(uDepth, f, 0).r : texelFetch(uFloor, f, 0).r)'}) / NEAR; vec3 v = ray(vec2(p) + .5); vec2 pic = (vec2(p) + .5) / uRes;
  ${still ? 'vec2 cap = texelFetch(uCaps, p, 0).rg; bool heap = capped(cap, pic) > .5; if (heap) inv = cap.y;' : live ? 'vec2 cap = texelFetch(uCaps, p, 0).rg; if (capped(cap, pic) > .5 && inv < cap.y * 1.01) { o = texelFetch(uStill, f, 0); return; }' : ''}
  if (inv < .0005) { o = ${live ? 'texelFetch(uStill, f, 0)' : wet ? 'vec4(skyAt(vec3(v.x, abs(v.y), v.z), pic), 0.)' : 'vec4(skyAt(v, pic), 0.)'}; return; }
  float z = 1. / inv, fk = .75 * uHaze * (1. - exp(-max(0., z - 13.) / 60.)); vec3 P = EYE + v * z, n, alb; int code; vec3 see = normalize(v);
  ${wet ? 'P.y = (EYE.y + v.y * z) / -.36; see.y = -see.y;' : ''}
  float open = 1.;
  ${live ? `
  if (!man) {
    vec3 b = texelFetch(uStill, f, 0).rgb, cut = vec3(0.), c = b; bool in_ = within(P);
    if (uSunC.r > .001) { float k = sunFolk(P, vec3(0.), vec3(0.), vec3(0.)); if (k < .999) { n = unoct(texelFetch(uFacing, p, 0).rg * 2. - 1.); if (dot(n, v) > 0.) n = -n; float ndl = rake(dot(n, uSun)); if (ndl > 0.) cut += uSunC * ndl * (1. - k) * sunAt(P, n); } }
    int from = in_ ? 0 : uSpan.y, near_ = P.y < 2.8 && z < 14. ? from + (in_ ? uSpan.z : uSpan.w) : 0; // nobody's shadow climbs higher than that
    for (int i = from; i < near_; i++) { vec3 l = uLP[i].xyz - P; float d2 = dot(l, l), reach = uLC[i].w; if (d2 > reach * reach || !zone(uLE[i].y, P, in_)) continue; float k = lampFolk(int(uLE[i].z), P, 1.); if (k > .999) continue; l /= sqrt(d2 + 1e-6); n = unoct(texelFetch(uFacing, p, 0).rg * 2. - 1.); if (dot(n, v) > 0.) n = -n;
      float a = uLP[i].w / (d2 + uLP[i].w) * (1. - d2 / (reach * reach)); if (uLK[i].w > 0.) a *= smoothstep(uLK[i].w, uLC1[i], -dot(l, uLK[i].xyz)); float w = uLE[i].x, nl = (dot(n, l) + w) / (1. + w); if (nl <= 0. || a <= .001) continue;
      cut += uLC[i].rgb * nl * a * (1. - k) * lamp(int(uLE[i].z), P + n * .02, uLE[i].w); }
    if (in_) cut *= SHADY; if (cut.r > 0.) { code = int(texelFetch(uCode, p, 0).r); vec4 M = texelFetch(uMatter, ivec2(code, 0), 0); c = max(c - texelFetch(uColour, p, 0).rgb * M.z * (1. - M.y * .6) * (1. - fk) * cut, c * .08); }
    vec2 u = gl_FragCoord.xy / vec2(textureSize(uDepth, 0)); vec2 sh = texture(uShade, u).rg; c *= mix(1., min(1., (sh.r + .02) / (sh.g + .02)), .5);
    code = P.y < .3 ? int(texelFetch(uCode, p, 0).r) : 0;
    if ((code == ${10} || code == ${11})) { bool road = code == ${10}; n = unoct(texelFetch(uFacing, p, 0).rg * 2. - 1.); if (road || n.y > .5) { float soak = wetHere(uWet, P); c *= 1. + (1. - soak) * (road ? .5 : .35) * (1. - uNight.x * .4) * (1. - fk);
      vec4 G = texelFetch(uGround, f, 0); float a = G.y, w = G.x; w *= smoothstep(0., 1., soak * 1.7 - .35 * (1. - a) - .1) * (1. - .72 * smoothstep(.0, .5, uSnow));
      if (w > .01) { // wet ground: every light in it is pulled down into a long streak
        vec3 r = texture(uStreak, (pic + G.zw - uWetFrom) / vec2(textureSize(uStreak, 0))).rgb; r *= r; float l = dot(r, vec3(.3, .55, .15)); r *= smoothstep(-.02, .3, l) / (1. + l * (road ? .22 : 1.1)); w *= .55 + .45 * smoothstep(.02, .25, l); // the dark between the lights stays dark
        c = c * (1. - w * .7) + r * w * (1. - fk);
        if (uWash.z > .02 && z < 16.) { vec2 g = P.xz / .19, id = floor(g); float t = uWash.w * 2.3 + hash(id) * 9., b = hash(id + floor(t) * 7.); if (b < uWash.z * .5) { vec2 d = fract(g) - .5 - (vec2(hash(id + 3.1 + floor(t)), hash(id + 8.7 + floor(t))) - .5) * .5; float k = fract(t), l = length(d); c += (.5 * r + .12 * (uSkyLow.rgb * uDay + .1)) * smoothstep(.07, .0, abs(l - k * .34)) * (1. - k) * .9; } } } } } // rain on the ground
    o = vec4(c, 1.); return; }` : ''}
  if (man) { ${still ? '' : 'vec4 a = texelFetch(uManColour, f, 0); alb = a.rgb * a.rgb; code = int(a.a * 255. + .5); vec4 g = texelFetch(uManFacing, f, 0); n = unoct(g.xy * 2. - 1.); open = g.z;'} }
  else { alb = texelFetch(uColour, p, 0).rgb; vec4 g = texelFetch(uFacing, p, 0); n = unoct(g.rg * 2. - 1.); code = int(texelFetch(uCode, p, 0).r); open = ${still ? 'texelFetch(uSkySeen, f >> 1, 0).r' : '.7'}; }
  ${wet ? '' : 'if (dot(n, v) > 0.) n = -n;'}
  vec4 plain = vec4(0.); ${still ? 'if (heap) { n = normalize(vec3(.05, .75, -.66)); alb = SNOW; code = 1; open = .8; } else { float worn, k = within(P) ? 0. : lies(P, n, open, code, worn); if (k > .01) { alb = mix(alb, mix(SNOW, vec3(.3, .3, .29), worn * .65), k); plain = vec4(k); } }' : live ? 'if (uFlurry + uSnow > .01 && !within(P)) { float k = smoothstep(.55, .9, n.y) * smoothstep(-.1, .5, (code == 29 ? uSnow : uFlurry * .55) + .35 * fbm(P.xz * 9.) - .1); alb = mix(alb, SNOW, k); plain = vec4(k); }' : ''}
  vec4 M = texelFetch(uMatter, ivec2(code, 0), 0), M2 = texelFetch(uMatter, ivec2(code, 1), 0); M = mix(M, vec4(.05, 0., 1., 0.), plain); // gloss, metal, share, glow | pane
  bool in_ = within(P); vec3 Q = P + n * .02; float ao = ${wet ? '.85' : `texture(uShade, (gl_FragCoord.xy) / vec2(textureSize(${still ? 'uFloor' : 'uDepth'}, 0))).r`};
  // what comes from all round
  vec3 E; if (in_) E = vec3(.44, .36, .2) * uInside; else E = mix(vec3(.018, .03, .03), vec3(.022, .046, .046), .5 + .5 * n.y) * uNight.x;
  E += uDay * (open * mix(uSkyLow.rgb, uSkyTop.rgb * .6 + uSkyLow.rgb * .4, .5 + .5 * n.y) + uGroundUp.rgb * (in_ ? .16 : .13 + .16 * (.5 - .5 * n.y))); E *= ao; vec3 spec = vec3(0.);
  float ndl = rake(dot(n, uSun)); if (uSunC.r > .001 && ndl > 0.) { float k = sunAt(P, n)${still ? '' : ' * sunFolk(P, n, gone(0), gone(1))'}; E += uSunC * ndl * k; if (M.x > 0.) { vec3 h = normalize(uSun - see); spec += uSunC * pow(max(0., dot(h, n)), 28.) * M.x * k * .32; } }
  ${still ? '' : 'bool kerb = abs(tag * 255. - 248.) < .5; // whatever is parked in front of the steps: so far from the lamps in the diner that nobody near them throws an edge on it. A shadow there would be three times his size and gone in half a second'}
  for (int i = in_ ? 0 : uSpan.x, end = in_ ? uSpan.y : uLights; i < end; i++) { if (!zone(uLE[i].y, P, in_)) continue;
    vec3 l = uLP[i].xyz - P; float d2 = dot(l, l), reach = uLC[i].w; if (d2 > reach * reach) continue; l /= sqrt(d2 + 1e-6);
    float k = uLP[i].w / (d2 + uLP[i].w) * (1. - d2 / (reach * reach)); if (uLK[i].w > 0.) k *= smoothstep(uLK[i].w, uLC1[i], -dot(l, uLK[i].xyz));
    float w = uLE[i].x, nl = (dot(n, l) + w) / (1. + w); if (nl <= 0. || k <= .001) continue;
    if (uLE[i].z > -.5) { int m = int(uLE[i].z); k *= ${still ? '' : 'kerb ? lamp(m, Q, uLE[i].w) : '}${still ? 'lamp' : 'lampBoth'}(m, Q, uLE[i].w); if (k <= 0.) continue; }
    E += uLC[i].rgb * nl * k; if (M.x > 0.) { vec3 h = normalize(l - see); spec += uLC[i].rgb * pow(max(0., dot(h, n)), 28.) * M.x * k; } }
  ${still ? 'if (in_) E *= SHADY; // while the sun is low the room itself keeps to the shade, so that whoever is in it stands out' : ''}
  vec3 c = alb * M.z * E + alb * M.w + spec;
  if (code >= 64) { // a window: curtains with the lamp behind them, or dark glass holding the sky
    vec3 r = reflect(see, n); float fr = .10 + .5 * pow(1. - abs(dot(n, see)), 3.); c = alb * (E * .16 + M2.x) + (skyAt(vec3(r.x, abs(r.y) + .15, r.z), vec2(700., 200.)) * .55 + vec3(.012, .03, .032) * uNight.x) * fr * 1.6 * (1. - .7 * min(1., M2.x)); }
  if (M.y > 0.) { vec3 r = reflect(see, n); c = c * (1. - M.y * .6) + steelSees(r, in_, P) * M.y; }
  ${wet ? '' : `
  // the diner's own glass, between the street and whoever is inside
  if (inDiner(P).y < -.05) { vec3 e = EYE - DO; float dz = dot(v, DZ), t = -dot(e, DZ) / dz; vec3 g = EYE + v * t; vec2 q = inDiner(g); if (t > 0. && t < z && g.y > 1.55 && g.y < 3.08 && q.x > .74 && q.x < 6.68) { vec3 r = reflect(see, -DZ * -1.); float fr = .035 + .5 * pow(1. - abs(dot(see, DZ)), 4.); float band = smoothstep(.35, .75, .5 + .5 * sin((q.x * 1.1 + g.y * .9) * 2.2)) ; c = mix(c, steelSees(vec3(r.x, r.y * 1.6 + .1, r.z), false, g) * (1. + band), fr * uGlassK);
    if (uMist > .01) { float px = fract(q.x / 1.187 - .1), e = min(min(px, 1. - px) * 1.2, (g.y - 1.55) * .75) + .13 * fbm(vec2(q.x * 2.4, g.y * 2.)) - .1 * smoothstep(2.6, 3.08, g.y), k = uMist * smoothstep(.3, .0, e) * .62; c = mix(c, vec3(.52, .44, .28) * uInside + (uSkyLow.rgb * .5) * uDay, k); } } }`}
  c = mix(c, uFog, fk);
  o = vec4(max(c, vec3(0.)), 1.); }` }

// ---- how the ground lies: which spots hold water, and how the water bends what it shows. It never changes, so it is worked out once for each size of window.
export const groundF = head + camera + noise + `uniform sampler2D uFacing, uFloor; uniform usampler2D uCode; out vec4 o;
void main() { ivec2 f = ivec2(gl_FragCoord.xy), p = f + uOff; int code = int(texelFetch(uCode, p, 0).r); o = vec4(0.); if (code != 10 && code != 11) return; float inv = (1. - texelFetch(uFloor, f, 0).r) / .5; if (inv < .0005) return; vec2 pic = (vec2(p) + .5) / uRes; vec3 P = EYE + ray(vec2(p) + .5) / inv; bool road = code == 10;
  float a = fbm(road ? vec2(P.x * .55 + 4., P.z * .8) : vec2(P.x * .6, P.z * .9 + 7.)), w = road ? mix(.34, .8, smoothstep(-.35, .3, N2(vec2(pic.x * .017, pic.y * .004 + 3.)) + a * .5 - .5 * max(0., N1(vec2(pic.x * .021 + P.x, P.z * 5.))))) : mix(.05, .3, smoothstep(-.05, .35, a));
  float n1 = N1(vec2(P.x * 1.7, P.z * 3.1)), n2 = N2(vec2(P.x * 6., P.z * 11.)); o = vec4(w, a, vec2(n1 * 2.4 + n2 * 1.6, n2 * 5.) * (road ? 1. : 1.6)); }`
// Every light in the wet is pulled down into a long streak, longer the nearer it is. One texel here is one unit of the 1600 x 900 picture.
// The reflection is read a third larger than life from its top left corner, not from straight below each lamp: that is how the approved picture was made, and what gives it its clean columns of colour.
export const streakF = head + `uniform sampler2D uWetLit; uniform usampler2D uCode; uniform vec4 uWetBox; uniform vec2 uWetFrom; uniform float uFullRes; out vec4 o;
void main() { vec2 pic = gl_FragCoord.xy + uWetFrom; bool path = texelFetch(uCode, min(ivec2(pic * uFullRes), textureSize(uCode, 0) - 1), 0).r == 11u; float sp = (path ? .6 * 900. / (1.54 * 1800.) : .8 * 900. / (1.7 * 1800.)) * max(1., pic.y - 478.); vec3 r = vec3(0.); float ws = 0.;
  for (int i = 0; i < 11; i++) { float t = float(i) / 10. * 2. - 1., k = exp(-t * t * 2.2); r += texture(uWetLit, ((pic + vec2(0., t * sp)) * uFullRes / 1.5 - uWetBox.xy) / uWetBox.zw).rgb * k; ws += k; } o = vec4(sqrt(r / ws), 1.); }` // kept as its square root, so that easing from one drawing to the next goes evenly to the eye

// The reflection is drawn afresh ten or twenty times a second, and eased over from one drawing to the next in between.
export const easeF = head + `uniform sampler2D uFresh; out vec4 o; void main() { o = vec4(texelFetch(uFresh, ivec2(gl_FragCoord.xy), 0).rgb, 1.); }`

// ---- shade where things meet, at quarter size
export const shadeF = head + camera + `
uniform sampler2D uDepth, uManFacing, uManMark, uFacing; out float o; const float NEAR = .5;
float dep(ivec2 q) { return (1. - texelFetch(uDepth, q, 0).r) / NEAR; }
void main() {
  ivec2 f = ivec2(gl_FragCoord.xy) * 4 + 1, lim = textureSize(uDepth, 0) - 1; f = min(f, lim); float i0 = dep(f); if (i0 < .0005) { o = 1.; return; } float z = 1. / i0; bool man = texelFetch(uManMark, f, 0).a > .5 / 255.;
  vec3 n = man ? unoct(texelFetch(uManFacing, f, 0).xy * 2. - 1.) : unoct(texelFetch(uFacing, f + uOff, 0).rg * 2. - 1.); vec3 v = ray(vec2(f + uOff)); if (dot(n, v) > 0.) n = -n;
  float R = .4, pr = clamp(R * 1800. * uRes / z, 4., 230.), oc = 0.; ivec2 j = ivec2(gl_FragCoord.xy) & 3; float a0 = float((j.x * 5 + j.y * 7) % 16) / 16. * 6.283, r0 = float((j.x * 3 + j.y * 11) % 16) / 16.;
  for (int i = 0; i < 9; i++) { float t = a0 + float(i) * 2.4, k = pr * sqrt((float(i) + r0) / 9.); ivec2 s = f + ivec2(cos(t) * k, sin(t) * k); if (any(lessThan(s, ivec2(0))) || any(greaterThan(s, lim))) continue; float iz = dep(s); if (iz < .0005) continue; vec3 d = ray(vec2(s + uOff)) / iz - v * z; float l = length(d) + 1e-5; oc += max(0., dot(d, n) / l - .12) * (l < R ? 1. : max(0., 1. - (l - R) / R)); }
  o = clamp(1. - oc / 9. * 2.2, 0., 1.); }`
export const calmF = head + `uniform sampler2D uShade, uShadeStill; out vec2 o; void main() { ivec2 f = ivec2(gl_FragCoord.xy), lim = textureSize(uShade, 0) - 1; float s = 0.; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) s += texelFetch(uShade, clamp(f + ivec2(x, y), ivec2(0), lim), 0).r; o = vec2(s / 16., texelFetch(uShadeStill, f, 0).r); }`

// ---- how much sky each part of the empty place can see, gathered once from many directions
export const skySeenF = head + camera + `
uniform sampler2D uFacing; uniform usampler2D uInv; uniform sampler2DArrayShadow uSunMap; uniform mat4 uSunM[2]; uniform vec3 uSun; uniform float uShareK; out vec4 o;
void main() { ivec2 p = ivec2(gl_FragCoord.xy) * 2 + uOff; float inv = float(texelFetch(uInv, p, 0).r) / 262140.; if (inv < .0005) { o = vec4(0.); return; } vec3 v = ray(vec2(p)), P = EYE + v / inv, n = unoct(texelFetch(uFacing, p, 0).rg * 2. - 1.); if (dot(n, v) > 0.) n = -n;
  float k = max(0., dot(n, uSun)), s = 1.; for (int i = 0; i < 2; i++) { vec3 q = (uSunM[i] * vec4(P + n * .08, 1.)).xyz; if (max(abs(q.x), abs(q.y)) < .99) { s = texture(uSunMap, vec4(q.xy * .5 + .5, float(i), q.z * .5 + .5 - .0006)); break; } } o = vec4(s * k * uShareK); }`

// ---- steam from the manhole: soft, lit by the diner, drawn into the light so the brush breaks it up with everything else
export const steamV = head + camera + `uniform vec2 uSize; uniform vec3 uAt; uniform float uTall, uBroad; out vec2 vQ; out vec2 vPix; void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); float z = uAt.z - EYE.z; vec2 c = vec2(800. + uAt.x * 1800. / z, 478. - (uAt.y - EYE.y) * 1800. / z), s = vec2(uTall * uBroad, uTall) * 1800. / z; vec2 p = (c + vec2((q.x - .5) * s.x, -q.y * s.y)) * uRes; vQ = q; vPix = p; gl_Position = vec4((p - vec2(uOff)) / uSize * 2. - 1., 0., 1.); }`
export const steamF = head + noise + `uniform vec4 uAir; uniform vec3 uTint; uniform sampler2D uDepth, uDue; in vec2 vQ; out vec4 o; // time, strength, lean, depth
void main() { if (texelFetch(uDue, ivec2(gl_FragCoord.xy) / 32, 0).r < .5 || texelFetch(uDepth, ivec2(gl_FragCoord.xy), 0).r < uAir.w) discard; float t = uAir.x, h = vQ.y, x = (vQ.x - .5) - uAir.z * h * h - .06 * N1(vec2(h * 3. - t * .5, 7.)) * h; float wide = .07 + .3 * h, body = exp(-x * x / (wide * wide) * 3.); float n = fbm(vec2(x * 5. + 3., h * 4.5 - t * .62)) * .5 + .5, m = fbm(vec2(x * 9. - t * .1, h * 8. - t * .95)) * .5 + .5; float a = body * smoothstep(0., .06, h) * pow(1. - h, 1.4) * smoothstep(.28, .85, n * .65 + m * .35 + .1) * uAir.y; o = vec4(uTint * a, a); }`

// ---- the washing truck's water: jets thrown back from the bar, breaking into mist on the road
export const waterF = head + noise + `uniform vec4 uAir; uniform vec3 uTint; uniform sampler2D uDepth, uDue; in vec2 vQ; out vec4 o;
void main() { if (texelFetch(uDue, ivec2(gl_FragCoord.xy) / 32, 0).r < .5 || texelFetch(uDepth, ivec2(gl_FragCoord.xy), 0).r < uAir.w) discard; float t = uAir.x, x = vQ.x, fall = 1. - vQ.y / .8, s = sqrt(max(fall, .0)), u = x / max(s, .06);
  float jets = 0.; if (fall > 0.) { float a = .5 + .5 * N1(vec2(u * 17., s * 2.4 - t * 5.)), b = .5 + .5 * N1(vec2(u * 43. + 9., s * 4. - t * 8.)); jets = (.25 + a * b * 1.4) * smoothstep(.98, .8, u) * smoothstep(0., .06, x); }
  float m = fbm(vec2(x * 5. - t * .7, vQ.y * 5. - t * 1.1)) * .5 + .5, mist = m * m * smoothstep(.62, .0, vQ.y) * smoothstep(.0, .25, x) * smoothstep(1., .55, x) * 1.5; float k = clamp(jets * .8 + mist * .7, 0., .88); o = vec4(uTint * (.7 + .5 * jets) * k, k); }`

// ---- ledges, found once: how far each spot is above the nearest edge that could hold snow (0 to 1 of a hand's breadth), and how deep that edge lies
export const capsF = head + camera + diner + `
uniform sampler2D uFacing, uSkySeen; uniform usampler2D uInv, uCode; out vec4 o;
void main() { ivec2 p = ivec2(gl_FragCoord.xy), lim = textureSize(uInv, 0) - 1; float mine = float(texelFetch(uInv, p, 0).r) / 262140.; o = vec4(0.);
  for (int j = 1; j < 30; j++) { ivec2 q = p + ivec2(0, j); if (q.y > lim.y) return; float inv = float(texelFetch(uInv, q, 0).r) / 262140.; if (inv < mine * 1.025 + .0008) continue; vec3 P = EYE + ray(vec2(q) + .5) / inv; if (P.y < .3 || inv < .012 || within(P) || texelFetch(uCode, q, 0).r == 15u) return;
    float high = .085 * 1800. * inv * uRes, h = float(j) / high; if (h > 1.) return; ivec2 s = (q - uOff + ivec2(0, 2)) >> 1; if (any(lessThan(s, ivec2(0))) || any(greaterThanEqual(s, textureSize(uSkySeen, 0))) || texelFetch(uSkySeen, s, 0).r < .06) return; o = vec4(h, inv, 0., 0.); return; } }`

// ---- soft light round lamps and signs
export const glowF = head + `uniform sampler2D uLit, uColour, uManColour, uManMark, uMatter; uniform usampler2D uCode; uniform ivec2 uOff; uniform vec2 uStep; uniform int uFirst; out vec4 o;
void main() { vec2 s = 1. / vec2(textureSize(uLit, 0)); if (uFirst == 1) { ivec2 lim = textureSize(uLit, 0) - 1; vec3 c = vec3(0.);
    for (int i = 0; i < 4; i++) { ivec2 f = min(ivec2(gl_FragCoord.xy) * 4 + ivec2(i & 1, i >> 1) * 2 + (i ^ i >> 1 & 1), lim); bool man = texelFetch(uManMark, f, 0).a > .5 / 255.; vec4 m = texelFetch(uManColour, f, 0); int code = man ? int(m.a * 255. + .5) : int(texelFetch(uCode, f + uOff, 0).r); vec4 M = texelFetch(uMatter, ivec2(code, 0), 0);
      float k = code >= 64 ? texelFetch(uMatter, ivec2(code, 1), 0).x * .12 : 0.; if (M.w > .2) { vec3 a = man ? m.rgb * m.rgb : texelFetch(uColour, f + uOff, 0).rgb; k += dot(a, vec3(.33)) * M.w * .5; } if (k > .15) c += min(texelFetch(uLit, f, 0).rgb, vec3(4.)) * smoothstep(.15, .6, k); } o = vec4(c / 4., 1.); return; }
  vec2 u = gl_FragCoord.xy * s; vec3 c = texture(uLit, u).rgb * .16; float w = .16; for (int i = 1; i < 9; i++) { float k = exp(-float(i * i) / 26.) * .15; c += (texture(uLit, u + uStep * s * float(i) * 1.6).rgb + texture(uLit, u - uStep * s * float(i) * 1.6).rgb) * k; w += 2. * k; } o = vec4(c / w, 1.); }`

// ---- how light becomes paint
export const tones = `uniform vec4 uGrade;
vec3 toLab(vec3 c) { float l = pow(.4122214708 * c.r + .5363325363 * c.g + .0514459929 * c.b, 1. / 3.), m = pow(.2119034982 * c.r + .6806995451 * c.g + .1073969566 * c.b, 1. / 3.), s = pow(.0883024619 * c.r + .2817188376 * c.g + .6299787005 * c.b, 1. / 3.); return vec3(.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s); }
vec3 fromLab(vec3 c) { float l = pow(c.x + .3963377774 * c.y + .2158037573 * c.z, 3.), m = pow(c.x - .1055613458 * c.y - .0638541728 * c.z, 3.), s = pow(c.x - .0894841775 * c.y - 1.291485548 * c.z, 3.); return clamp(vec3(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s), 0., 1.); }
vec3 srgb(vec3 v) { vec3 a = sqrt(v), b = sqrt(a), c = sqrt(b); return max(vec3(0.), .585122381 * a + .783140355 * b - .368262736 * c); }
vec3 tone(vec3 c) { float l = dot(c, vec3(.3, .55, .15)); vec3 v = max(vec3(0.), c + (c - l) * .08) * uGrade.x + vec3(.0035, .0085, .0085); return clamp(v * (1. + v / 12.) / (1. + v * .78), 0., 1.); }
`

// ---- the brush: every pixel takes the light its stroke picked up, then the paint itself catches a little
export const paintF = head + camera + diner + noise + snow + `
uniform sampler2D uLit, uStroke, uManMark, uManFacing, uManColour, uGlow, uTile, uDepth; uniform highp usampler2D uCode; uniform float uWet, uGlassWet; ${tones} uniform vec4 uAirs; out vec4 o; // falling snow, slant of the rain, drift of the snow, heat over the road
vec4 mark(ivec2 f) { vec4 m = texelFetch(uManMark, f, 0); return m.a > .5 / 255. ? m : vec4(texelFetch(uStroke, f, 0).rgb, 0.); }
void main() {
  ivec2 lim = textureSize(uLit, 0) - 1, f = ivec2(gl_FragCoord.xy); vec2 full = vec2(f + uOff) / uRes / vec2(1600., 900.);
  vec2 sway = vec2(3.3 * sin(full.y * 4. + full.x * 2.), 3.3 * sin(full.x * 5. + 1.)); f = clamp(f + ivec2(sway * uRes * .5), ivec2(0), lim);
  if (uAirs.w > .01) { float iz = max(1e-4, (1. - texelFetch(uDepth, f, 0).r) * 2.), far = (1. - smoothstep(.03, .05, iz)) * (1. - smoothstep(1.2, 3., 1.7 + ray(vec2(f + uOff)).y / iz)), t = uWash.w; f = clamp(f + ivec2(round(vec2(sin(full.y * 260. + t * 2.6 + 3. * N1(full * 24. + t * .4)), .4 * sin(full.x * 170. - t * 2.1)) * far * uAirs.w * 1.5 * uRes)), ivec2(0), lim); } // heat over the road, a long way off
  vec4 man = texelFetch(uManMark, f, 0), st = texelFetch(uStroke, f, 0); bool heap = false; if (uSnow > .01) { vec2 cap = texelFetch(uCaps, f + uOff, 0).rg; heap = capped(cap, (vec2(f + uOff) + .5) / uRes) > .5 && (1. - texelFetch(uDepth, f, 0).r) * 2. < cap.y * 1.01; }
  bool is = man.a > .5 / 255. && !heap; vec4 m = is ? man : st; float seed = m.a; if (is) seed = texelFetch(uManFacing, f, 0).a;
  ivec2 off = heap ? ivec2(0) : ivec2(round(m.rg * 254. - 127.)), q = f; bool pulled = false;
  if (!is && uWet > .02 && texelFetch(uCode, f + uOff, 0).r == 10u) { vec2 pull = vec2(200., 506.7) * uRes; vec4 t = texture(uTile, vec2(f + uOff) / pull); vec3 v = ray(vec2(f + uOff)), P = EYE + v * (EYE.y / max(1e-3, -v.y)); float worn, white = uSnow > .01 ? smoothstep(.08, .4, lies(P, vec3(0., 1., 0.), .8, 10, worn)) : 0.; if (t.a < wetHere(uWet, P) * 1.4 * (1. - white) * (1. - smoothstep(.05, .35, uSnow))) { m = vec4(t.rgb, 0.); seed = t.a; pulled = true; ivec2 o2 = ivec2(round((t.xy * 2. - 1.) * .16 * pull * (1. - .6 * smoothstep(0., .3, uSnow)))), g = clamp(f + o2, ivec2(0), lim); for (int i = 0; i < 3 && texelFetch(uCode, g + uOff, 0).r != 10u; i++) { o2 /= 2; g = clamp(f + o2, ivec2(0), lim); } off = o2; } } // on a wet road the brush is pulled straight down, except where snow lies
  // a stroke never fetches its colour from someone else, nor skin from cloth
  float me = is ? man.a : 0., made = texelFetch(uManColour, f, 0).a;
  for (int i = 0; i < 3; i++) { ivec2 g = clamp(f + off / (1 << i), ivec2(0), lim); if (abs(texelFetch(uManMark, g, 0).a - me) < .5 / 255. && (!is || abs(texelFetch(uManColour, g, 0).a - made) < .5 / 255.)) { q = g; break; } }
  ivec2 bend = ivec2(0); float bead = 0.;
  if (uGlassWet > .02) { // rain on the diner's windows: beads that sit, and others that gather and run
    vec3 v = ray(vec2(f + uOff)); float t = -dot(EYE - DO, DZ) / dot(v, DZ); vec3 g = EYE + v * t; vec2 w = vec2(inDiner(g).x, g.y); float z = .5 / (1. - texelFetch(uDepth, f, 0).r);
    if (w.y > 1.55 && w.y < 3.08 && w.x > .74 && w.x < 6.68 && z > t * 1.004) {
      for (int i = 0; i < 2; i++) { float wide = i == 0 ? .085 : .05, x = w.x / wide, col = floor(x), r = hash(vec2(col, float(i) * 9. + 2.)); if (r > uGlassWet * .8) continue; float run = uWash.w * (.05 + .13 * r) + r * 7., n = floor(run), y0 = 3.12 - fract(run) * 1.75, bendy = .28 * sin(w.y * 9. + r * 40.) + .16 * sin(w.y * 23. + r * 9.), dx = fract(x) - .5 - bendy * .6, dy = w.y - y0; if (hash(vec2(col, n)) > .7) continue;
        float drop = smoothstep(.2, .08, length(vec2(dx, dy / wide * (dy > 0. ? .45 : .9)))), trail = dy > 0. && dy < .7 ? smoothstep(.1, .03, abs(dx)) * (1. - dy / .7) * .7 : 0.; float k = max(drop, trail); bend += ivec2(vec2(dx * 46., drop * 7.) * k * uRes * .8); bead += k * (dx < 0. ? .5 : -.35); }
      vec2 c2 = w / .032, id = floor(c2); float r = hash(id); if (r < uGlassWet * .34) { vec2 d = fract(c2) - .5 - (vec2(hash(id + 5.), hash(id + 11.)) - .5) * .5; float k = smoothstep(.26, .12, length(d)); bend += ivec2(d * 26. * k * uRes); bead += k * (d.y > 0. ? .35 : -.3); } } }
  vec4 near_ = texelFetch(uLit, clamp(f + bend, ivec2(0), lim), 0), far_ = texelFetch(uLit, clamp(q + bend, ivec2(0), lim), 0); if (!is && !heap && !pulled) { uint what = texelFetch(uCode, q + uOff, 0).r; if (what == 10u || what == 11u) for (int i = -1; i < 2; i += 2) { ivec2 g = clamp(q + ivec2(i * int(19. * uRes), 0), ivec2(0), lim); if (texelFetch(uCode, g + uOff, 0).r == what && texelFetch(uManMark, g, 0).a < .5 / 255.) far_ = mix(far_, texelFetch(uLit, g, 0), i < 0 ? .4 : .28); } } // the long strokes on the ground pick their light up from three places, so that they darken by degrees when a shadow crosses them
  vec3 c = mix(near_.rgb, far_.rgb, is ? .72 : .85);
  c += texture(uGlow, (vec2(f) + .5) / vec2(lim + 1)).rgb * uGrade.z;
  vec3 lab = toLab(tone(c)); float r1 = fract(seed * 17.3), r2 = fract(seed * 41.7), r3 = fract(seed * 97.1), fine = is ? .35 : 1., hue = ((r2 - .5) * .2 + N1(vec2(full.x * 24. + 5., full.y * 18.)) * .1) * fine;
  lab.x += ((r1 - .5) * .03 + N1(vec2(full.x * 24., full.y * 18. + 9.)) * .012) * fine; lab.yz = (lab.yz + vec2(-lab.z, lab.y) * hue) * (1.1 + (r3 - .5) * .16 * fine); if (lab.x < .42) { lab.y -= .008 * uGrade.w; lab.z += .002; } lab.x = clamp(lab.x, .05, .985); c = srgb(fromLab(lab)) * (1. + bead * .22);
  float h = m.b, hx = mark(max(f - ivec2(1, 0), ivec2(0))).b, hy = mark(max(f - ivec2(0, 1), ivec2(0))).b; float k = 1. + clamp((h - hx) * .55 + (h - hy) * .8, -.4, .4) * (is ? .12 : .16);
  k *= 1. + .014 * (sin(float(f.x) * 1.43) * sin(float(f.y) * 1.43) * .5 + N1(vec2(f + uOff) * .53) * .5);
  k *= 1. - uGrade.y * smoothstep(.46, .8, length((full - vec2(.47, .5)) * vec2(1., .95))); o = vec4(clamp(c * k, 0., 1.), 1.); }`
// The finished picture goes to the window; what falls through the air goes over it, each flake and drop a small dab of its own. That way rain and snow never cause anything to be painted again.
export const showF = head + `uniform sampler2D uPic; uniform vec2 uScale; out vec4 o; void main() { vec2 u = gl_FragCoord.xy * uScale; u.y = 1. - u.y; o = vec4(texture(uPic, u).rgb, 1.); }`
export const DROPS = [0, 1, 2].map(i => { const k = 1 + i * .8; return [Math.ceil((1600 + 900 * .8) * k / 17) + 2, Math.ceil(900 * k / 170) + 2] }), FLAKES = [0, 1, 2, 3, 4, 5].map(i => { const cell = 118 / (1 + i * .62); return [Math.ceil(1640 / cell) + 2, Math.ceil(900 / cell) + 2] })
const layer = list => `const ivec2 GRID[${list.length}] = ivec2[${list.length}](${list.map(g => `ivec2(${g})`).join(', ')}); int lay(out ivec2 at) { int n = gl_InstanceID; for (int i = 0; i < ${list.length}; i++) { int m = GRID[i].x * GRID[i].y; if (n < m) { at = ivec2(n % GRID[i].x, n / GRID[i].x); return i; } n -= m; } return 0; }`
const place = `uniform vec2 uSize; uniform vec4 uAirs; flat out vec4 vK; out vec2 vQ; const vec2 AWAY = vec2(-9.); void put(vec2 s) { vec2 p = (s * uRes - vec2(uOff)) / uSize * 2. - 1.; gl_Position = vec4(p.x, -p.y, 0., 1.); }` // uAirs: falling snow, slant of the rain, drift of the snow, heat over the road
const under = `uniform sampler2D uPic, uGlow, uDepth; uniform vec2 uScale; uniform vec4 uGrade; in vec2 vQ; flat in vec4 vK; out vec4 o;
vec3 below(out vec2 u, out float edge) { u = gl_FragCoord.xy * uScale; u.y = 1. - u.y; vec2 full = (u * vec2(textureSize(uPic, 0)) + vec2(uOff)) / uRes / vec2(1600., 900.); edge = 1. - uGrade.y * smoothstep(.46, .8, length((full - vec2(.47, .5)) * vec2(1., .95))); return texture(uPic, u).rgb / edge; }`
// rain: near and quick, then finer behind
export const rainV = head + camera + diner + layer(DROPS) + place + `
void main() { ivec2 at; int i = lay(at); float fi = float(i), k = 1. + fi * .8, col = floor(min(0., 900. * uAirs.y) * k / 17.) + float(at.x), r = hash(vec2(col, fi + .5)), down = uWash.w * (5.2 + r * 1.6) + r * 31., row = floor(-down) + float(at.y), r2 = hash(vec2(col + fi * 31., row)); if (r2 > uWash.z * .95) { gl_Position = vec4(AWAY, 0., 1.); return; }
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vQ = vec2(q.x * 2. - 1., q.y); vK = vec4(r2, .68 - .15 * fi, 0., 0.); vec2 g = vec2(col + .5 + (r2 - .5) * .7 + vQ.x * .085, row + down + q.y * (.4 + .35 * r2)), s = g * vec2(17., 170.) / k; s.x -= s.y * uAirs.y; put(s); }`
export const rainF = head + camera + under + `
void main() { vec2 u; float edge; vec3 c = below(u, edge); float y = vQ.y * (.4 + .35 * vK.x), a = smoothstep(.085, .02, abs(vQ.x) * .085) * smoothstep(0., .2, y) * smoothstep(.4 + .35 * vK.x, .2, y) * vK.y; o = vec4(max(c, c * .75 + vec3(.21, .235, .23) + min(texture(uGlow, u).rgb, vec3(.6)) * .5) * edge, min(a, .8)); }`
// snow: a few big flakes near by, more and finer behind, and none indoors
export const snowV = head + camera + diner + layer(FLAKES) + place + `
void main() { ivec2 at; int i = lay(at); float fi = float(i), cell = 118. / (1. + fi * .62), fall = uWash.w * 95. * (1. - .09 * fi), side = uAirs.z * (150. - 17. * fi); vec2 id = floor(vec2(side - 11., -fall) / cell + fi * 17.3) + vec2(at); float r = hash(id + fi * 3.7); if (r > uAirs.x * .97) { gl_Position = vec4(AWAY, 0., 1.); return; }
  float R = (.05 - .003 * fi) * (.6 + .7 * hash(id + 2.2)); vec2 g = id + .5 + (vec2(hash(id + 5.1), hash(id + 9.7)) - .5) * .62 - vec2(.06 * sin(uWash.w * 1.3 + r * 40.), 0.), s = (g - fi * 17.3) * cell + vec2(-side, fall); s.x -= 11. * sin(s.y * .011 + uWash.w * .5 + fi);
  vQ = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vK = vec4(3.6 + fi * fi * .62 + fi * .6, .95 - .09 * fi, 0., 0.); put(s + vQ * R * cell * vec2(1., 1. / .86)); }`
export const snowfallF = head + camera + under + `
void main() { vec2 u; float edge; vec3 c = below(u, edge); if (.5 / max(1e-5, 1. - texture(uDepth, u).r) < vK.x) discard; float a = smoothstep(1., .55, length(vQ)) * vK.y; if (a <= 0.) discard; o = vec4(max(c * 1.15, vec3(.52, .58, .57) + vec3(.26) * (1. - uGrade.w) + min(texture(uGlow, u).rgb, vec3(.6)) * .7) * edge, a); }`

// ---- shadow maps
export const castV = head + `uniform mat4 uM; uniform float uPersp; layout(location=0) in vec3 aP; void main() { vec4 c = uM * vec4(aP * 131.068, 1.); gl_Position = c; if (uPersp > .5) gl_Position.z = (1. - 2. * .1 / c.w) * c.w; }`
export const castF = head + `void main() {}`
