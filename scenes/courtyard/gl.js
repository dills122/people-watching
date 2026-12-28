// The stage: layers and triangles in, a sheet of printed paper out. WebGL 2 by hand.
import { W, H, ROOF, EYE, CORNER } from './place.js'
import { lattice } from './art.js'

const GLSL = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
#define W ${W}.
#define ROOF ${ROOF}.
uniform sampler2D uBrush, uZones; uniform vec4 uView; uniform vec3 uDir, uSunMul, uSunAdd; uniform vec4 uSun; uniform float uTime, uShade, uWind;
`
// Everything drawn on the building goes through here.
const VERT = GLSL + `
layout(location=0) in vec2 aP; layout(location=1) in vec4 aC; layout(location=2) in vec4 aC2; layout(location=3) in vec2 aUV; layout(location=4) in uvec4 aM;
out vec4 vC, vC2; out vec2 vUV, vP; flat out uvec4 vM; flat out vec4 z0, z1, z2, z3;
void main() {
  vec2 p = aP; vec2 uv = aUV; if ((aM.w & 4u) != 0u) { p += vec2(sin(uTime * 1.3 + aUV.x) * 1.6 + sin(uTime * .47 + aUV.x * .31) * 2.2, cos(uTime * 1.1 + aUV.x * 1.7) * .8) * aUV.y * uWind; uv = vec2(0); }
  vC = aC; vC2 = aC2; vUV = uv; vP = p; vM = aM; int z = int(aM.y);
  z0 = texelFetch(uZones, ivec2(z, 0), 0); z1 = texelFetch(uZones, ivec2(z, 1), 0); z2 = texelFetch(uZones, ivec2(z, 2), 0); z3 = texelFetch(uZones, ivec2(z, 3), 0);
  gl_Position = vec4(p * uView.xy + uView.zw, 0, 1);
}`
const FRAG = GLSL + `
in vec4 vC, vC2; in vec2 vUV, vP; flat in uvec4 vM; flat in vec4 z0, z1, z2, z3; uniform sampler2D uImg; out vec4 o;
const vec3 INK = vec3(.118, .102, .145);
float band(float t, float duty) { float w = fwidth(t) + 1e-4, f = fract(t); return smoothstep(0., w, f) * (1. - smoothstep(duty, duty + w, f)); }
vec2 turn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c + p.y * s, -p.x * s + p.y * c); }
// Height of the roofline behind us, whose shadow climbs the wall: it steps, and it carries a tank and a chimney.
float ours(float x) { return 667. + .197 * x + 26. * step(300., x) - 20. * step(760., x) + 54. * step(420., x) * step(x, 478.) + 40. * step(905., x) * step(x, 930.); }
float sunWall(vec2 p) {
  if (uDir.z <= .02 || uSun.x <= 0.) return 0.;
  float up = 822. - p.y, far = 560., a = uDir.x / uDir.z, b = uDir.y / uDir.z, k = up + far * b - ours(p.x + far * a); if (k < -34.) return 0.; // well inside the shadow: no need to ask the brush
  float s = textureLod(uBrush, turn(p, -.16) / 820., 0.).r;
  float lit = smoothstep(-10., 10., k + (s - .5) * 46.);
  if (uDir.x > .01) { float d = 1292. - p.x, e = up + d * uDir.y / uDir.x - 680., g = d * uDir.z / uDir.x - 600.; lit *= smoothstep(-9., 9., max(e, g) + (s - .5) * 40.); }
  return lit * mix(1., .42 + .58 * s, uSun.y) * smoothstep(.02, .22, uDir.z);
}
float sunYard(vec2 p) {
  if (uDir.y <= .02 || uSun.x <= 0.) return 0.; float z = (p.y - 822.) * 6., k = 1e4;
  if (uDir.z > .001) k = (560. - z) * uDir.y / uDir.z - ours(p.x + (560. - z) * uDir.x / uDir.z); else if (uDir.z < -.001) k = z * uDir.y / -uDir.z - 680.;
  if (uDir.x > .01) { float d = 1292. - p.x; k = min(k, max(d * uDir.y / uDir.x - 680., (z + d * uDir.z / uDir.x - 600.))); }
  if (k < -96.) return 0.; float s = textureLod(uBrush, p / vec2(700., 400.), 0.).r;
  return smoothstep(-30., 30., k + (s - .5) * 130.) * (.7 + .3 * s);
}
vec3 light(vec3 c, float a, vec2 p) {
  vec3 mul = z0.rgb; int kind = int(z0.a + .5); float lit = 0.;
  if (kind == 5) { // a room: one flat colour of light, and a pool of it round the lamp, laid on with the same brush
    if (z3.a > 0.) { vec2 q = (p - z2.xy) / z2.zw; float d = length(q) + (texture(uBrush, p / 300.).r - .5) * .12; mul = mix(mul, z3.rgb, (smoothstep(1.03, .97, d) * .55 + smoothstep(.63, .57, d) * .45) * z3.a); }
  } else if (kind == 1) { lit = sunWall(p); if (uShade > 0.) { float d = max(smoothstep(-8., 8., p.x - (p.y < 420. ? mix(1010., 960., (p.y - ROOF) / 278.) : mix(960., 890., (p.y - 420.) / 450.))) * .6 * step(p.x, 1290.), 0.); float e = smoothstep(-8., 8., p.y - (p.x < 540. ? mix(560., 640., p.x / 540.) : mix(640., 600., (p.x - 540.) / 752.))) * .62;
    mul *= mix(vec3(1), mix(vec3(1), vec3(.541, .478, .612), d) * mix(vec3(1), vec3(.522, .478, .596), e), uShade * (1. - .8 * lit) * (1. - smoothstep(.42, .6, dot(c, vec3(.3, .55, .15)) / max(a, .01)))); } }
  else if (kind == 2) lit = uSun.x * (uDir.z > 0. ? 1. : .12) * (.7 + .3 * texture(uBrush, p / 500.).r);
  else if (kind == 3) lit = sunYard(p);
  else if (kind == 4 && uDir.x < 0. && uDir.z > 0.) { float t = (p.x - 1292.) / 308., z = t * 480., up = 822. - (470. + (p.y - 470.) / (1. + t * .34)); lit = smoothstep(-10., 10., up + (560. - z) * uDir.y / uDir.z - ours(1292. + (560. - z) * uDir.x / uDir.z) + (texture(uBrush, p / 500.).r - .5) * 46.) * .7; }
  else if (kind == 6) lit = sunWall(p); else if (kind == 7) lit = 1.;
  vec3 r = c * mul + z1.rgb * a; if (lit > 0.) r = mix(r, min(c * uSunMul + uSunAdd * a, mix(c, vec3(1., .965, .87) * a, .6)), lit * uSun.x * z1.a); return r; // sunlight bleaches pale paint, it does not turn it yellow
}
void main() {
  int mode = int(vM.x); vec4 c = vC; float g = float(vM.z) / 1000.;
  if (mode == 7) c = texture(uImg, vUV) * vec4(vC.rgb * vC.a, vC.a);
  else {
    if (mode == 1) c.rgb = mix(c.rgb, vC2.rgb, band(vUV.x / g, .36));
    else if (mode == 4) c.rgb = mix(c.rgb, vC2.rgb, band(vUV.y / g + .1, .36));
    else if (mode == 3) c.rgb = mix(mix(c.rgb, vC2.rgb, band(vUV.x / g, .34)), vC2.rgb, band(vUV.y / g, .34) * .6);
    else if (mode == 2) { vec2 q = vUV / vec2(g, g * .84); float row = floor(q.y); q.x += .5 * mod(row, 2.); vec2 e = (fract(q) - .5) * vec2(1., .84); float d = length(e), w = fwidth(q.x); c.rgb = mix(c.rgb, vC2.rgb, 1. - smoothstep(.17 - w * .6, .17 + w * .6, d)); }
    else if (mode == 5) { vec3 b = texture(uBrush, vUV).rgb; float k = vM.z == 0u ? b.r : vM.z == 1u ? b.g : b.b; c.rgb = mix(c.rgb, vC2.rgb, k * vC2.a); }
    else if (mode == 6) { vec3 b = texture(uBrush, vUV).rgb; c.a *= vM.z == 0u ? b.r : vM.z == 1u ? b.g : b.b; }
    if ((vM.w & 2u) != 0u) { float e = -.035 + max(0., vUV.y + .12) * .09, w = fwidth(vUV.x) + 1e-4; c.rgb = mix(c.rgb, INK, .132 * (1. - smoothstep(e - w, e + w, vUV.x))); }
    c.rgb *= c.a;
  }
  c.rgb = light(c.rgb, c.a, vP); o = vec4(min(c.rgb, vec3(c.a)), c.a);
}`
// Sky, moon and the city: the concept's brushwork with today's paint.
const SKYV = `#version 300 es
layout(location=0) in vec2 aP; uniform vec4 uView; out vec2 vP; void main() { vP = aP; gl_Position = vec4(aP * uView.xy + uView.zw, 0, 1); }`
const SKYF = GLSL + `
in vec2 vP; out vec4 o; uniform sampler2D uCity; uniform vec3 uPal[8]; uniform vec4 uSunDisc, uMoon; uniform vec3 uSunCol; uniform vec2 uAge; uniform vec4 uTown; uniform vec4 uDrift;
vec2 turn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c + p.y * s, -p.x * s + p.y * c); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float st(vec2 p, float a, float s, vec2 off) { return texture(uBrush, turn(p, a) / (512. * s) + off).r; }
float cloud(vec2 p, vec4 b) { vec2 q = (p - b.xy) / b.zw; return smoothstep(1.03, .97, length(q) + (texture(uBrush, p / 380.).r - .5) * .2); }
void main() {
  vec2 p = vP; float drift = uDrift.x; vec3 c = mix(uPal[0], uPal[1], .8 * st(p + vec2(drift, 0), -.035, 1.6, vec2(.1, .3)));
  float edge = p.x < 380. ? mix(72., 44., smoothstep(-20., 380., p.x)) : p.x < 700. ? mix(44., 66., smoothstep(380., 700., p.x)) : p.x < 1010. ? mix(66., 40., smoothstep(700., 1010., p.x)) : p.x < 1300. ? mix(40., 58., smoothstep(1010., 1300., p.x)) : mix(58., 34., smoothstep(1300., 1620., p.x));
  edge += uDrift.y; float up = smoothstep(.8, -.8, p.y - edge); vec3 u = mix(uPal[2], uPal[3], .7 * st(p + vec2(drift, 0), -.035, 1.5, vec2(.6, .1))); u = mix(u, uPal[0], uDrift.z * st(p + vec2(drift * 1.4, 0), -.035, 1.1, vec2(.2, .8))); 
  if (uSun.w > 0. && p.y < 150.) { vec2 cell = floor(p / 17.), f = fract(p / 17.) - .5; float h = hash(cell); vec2 off = (vec2(hash(cell + 3.1), hash(cell + 7.7)) - .5) * .7; u += step(.72, h) * smoothstep(.075, .03, length(f - off)) * uSun.w * (.35 + .65 * hash(cell + 9.)) * vec3(.95, .9, .75); }
  c = mix(c, u, up);
  vec2 q = p + vec2(drift, 0); c = mix(c, uPal[4], .9 * cloud(q, vec4(770., 57., 210., 10.))); c = mix(c, uPal[5], .7 * max(cloud(q, vec4(260., 72., 140., 9.)), cloud(q, vec4(1250., 70., 170., 9.))));
  if (uSunDisc.w > 0.) c = mix(c, uSunCol, smoothstep(.7, -.7, length(p - uSunDisc.xy) - uSunDisc.z) * uSunDisc.w);
  if (uMoon.w > 0.) { vec2 m = (p - uMoon.xy) / uMoon.z; float inside = smoothstep(.05, -.05, length(m) - 1.); float k = cos(uAge.x * 6.2832), w = sqrt(max(0., 1. - m.y * m.y)), lit = uAge.x < .5 ? smoothstep(-.06, .06, m.x - w * k) : smoothstep(-.06, .06, -m.x - w * k); c = mix(c, mix(mix(c, uPal[3], .4), vec3(.984, .953, .878), lit), inside * uMoon.w * (lit > .02 ? 1. : .5)); }
  vec2 cs = vec2(textureSize(uCity, 0)); vec4 t = texture(uCity, p / vec2(1600., 172.)); ivec2 ci = ivec2(p / vec2(1600., 172.) * cs); float hi = 0.; for (int i = 0; i < 9; i++) hi = max(hi, texelFetch(uCity, clamp(ci + ivec2(i % 3 - 1, i / 3 - 1), ivec2(0), ivec2(cs) - 1), 0).b); float solid = max(t.r, t.g), near = t.g / max(solid, .01); vec3 b = mix(uPal[6], uPal[7], near);
  if (hi > .1) { float n = (hi - .15) / .85, on = step(n, uTown.x) * step(.001, uTown.x); hi = smoothstep(.3, .7, t.b / hi); vec3 w = mix(uTown.yzw, vec3(.965, .69, .415), step(.7, fract(n * 7.3))); b = mix(b, mix(mix(b, uPal[3], .25), w, on), hi); }
  o = vec4(mix(c, b, solid), 1);
}`
// Paper, press and hand: edges wander, grain shows through. The map is worked out once per size.
const FULL = `#version 300 es
out vec2 vUV; void main() { vUV = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(vUV * 2. - 1., 0, 1); }`
const PAPER = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 vUV; out vec4 o; uniform sampler2D uNoise; uniform vec4 uMap;
float n(int k, vec2 p) { ivec2 i = ivec2(floor(p)); vec2 f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(texelFetch(uNoise, i & 255, 0)[k], texelFetch(uNoise, (i + ivec2(1, 0)) & 255, 0)[k], f.x), mix(texelFetch(uNoise, (i + ivec2(0, 1)) & 255, 0)[k], texelFetch(uNoise, (i + 1) & 255, 0)[k], f.x), f.y); }
void main() {
  vec2 p = (gl_FragCoord.xy * uMap.xy + uMap.zw) * 1.5, q = p / 3.; float dx = n(0, q / 4.) + .7 * n(1, q / 16.), dy = n(1, q / 4. + vec2(30, 0)) + .7 * n(0, q / 16. + vec2(0, 40));
  float g = .05 * n(2, p / 2.4) + .035 * n(0, p / 5.5) + .03 * n(1, p / vec2(70, 50)); o = vec4(dx / 3.6 + .5, dy / 3.6 + .5, g * 3.6 + .5, .5 + .5 * n(2, p / 1.7 + vec2(50, 0)));
}`
const POST = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 vUV; out vec4 o; uniform sampler2D uScene, uPaper; uniform vec4 uAmount, uMap, uAir, uAir2;
// uAir: how hard it is falling, snow or rain, drops on our glass, lightning. uAir2: the clock for what falls, and for the glass.
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
// One sheet of rain: short strokes of a dry brush, all leaning one way. s: the size of its cells, v: how fast, w: how thick.
float strokes(vec2 p, vec2 s, float v, float w, float share) {
  p.x += p.y * .13; float col = floor(p.x / s.x), y = p.y / s.y - uAir2.x * v + hash(vec2(col, 7.)) * 9.; vec2 id = vec2(col, floor(y)); float h = hash(id); if (h > share) return 0.;
  float x = p.x - (col + .5 + (hash(id + 3.7) - .5) * .7) * s.x, f = fract(y), len = .35 + .4 * hash(id + 9.1); return smoothstep(w, w * .35, abs(x)) * smoothstep(0., .14, f) * smoothstep(len, len * .55, f);
}
float flakes(vec2 p, float s, float v, float rad, float share) {
  p.y -= uAir2.x * v; float row = floor(p.y / s); p.x += sin(uAir2.x * .7 + row * 1.7) * s * .22 + uAir2.x * v * .22; vec2 id = vec2(floor(p.x / s), row); if (hash(id) > share) return 0.;
  vec2 c = (hash2(id + 5.3) - .5) * .55; return smoothstep(rad, rad * .55, length((fract(p / s) - .5 - c) * s));
}
// Drops on the glass. xy: how far each one bends what is behind it. z: light on its top edge, w: dark under it.
vec4 drops(vec2 p, float k) {
  vec4 r = vec4(0);
  for (int n = 0; n < 2; n++) { float s = n == 0 ? 34. : 71.; vec2 q = p / s + float(n) * 11.3, id = floor(q); float h = hash(id + float(n) * 31.), life = uAir2.y / (46. + 60. * h) + h * 7., age = fract(life); vec2 g = hash2(id + floor(life) * 3.1); if (g.x > k * (n == 0 ? .5 : .62)) continue;
    vec2 c = (hash2(id + floor(life) * 1.7 + 4.) - .5) * .5; float rad = (n == 0 ? 2.2 : 3.6) * (.7 + .9 * g.y) * smoothstep(0., .08, age) * smoothstep(1., .82, age); if (rad < .4) continue;
    vec2 d = (fract(q) - .5 - c) * s; d.y *= d.y < 0. ? .82 : 1.08; float l = length(d) / rad; if (l < 1.) r = vec4(-d * 1.7, smoothstep(.25, .7, dot(normalize(d + .001), vec2(-.5, -.86))) * smoothstep(.3, .75, l), smoothstep(.55, 1., l) * step(0., d.y)); }
  float col = floor(p.x / 118.), hc = hash(vec2(col, 41.)), run = uAir2.y / (15. + 22. * hc) + hc * 9., f = fract(run); if (hash(vec2(col, floor(run))) < k * .55) { // and now and then one lets go and runs down
    float x = p.x - (col + .2 + .6 * hash(vec2(col, floor(run) + 9.))) * 118. - 3. * sin(p.y * .035 + hc * 20.) - 1.4 * sin(p.y * .11), y = f * f * 1050. - 60., head = length(vec2(x, (p.y - y) * .7)); if (head < 4.4) r = vec4(-x * 1.8, -(p.y - y) * 1.4, step(p.y, y - .8) * smoothstep(1.4, 3., head), step(y + 1., p.y) * .8); else if (abs(x) < 1.7 && p.y < y && p.y > y - 330.) r = vec4(x * 2.2, 0., .22 * step(x, -.4), 0.) * smoothstep(y - 330., y - 80., p.y); }
  return r;
}
void main() {
  vec4 m = texture(uPaper, vUV); vec2 d = (m.xy - .5) * 3.6 * .85 / 1.5 * uAmount.x, uv = vUV + d * uAmount.yz; vec4 s = texture(uScene, uv); vec3 z = s.rgb;
  if (uAir.x + uAir.z + uAir.w > 0. && s.a > .5) { // our own curtain, sill and flowers are on this side of the glass
    vec2 p = gl_FragCoord.xy * uMap.xy + uMap.zw + d / uAmount.x; vec4 g = uAir.z > 0. ? drops(p, uAir.z) : vec4(0); if (g.x != 0. || g.y != 0.) { vec4 b = texture(uScene, uv + g.xy * uAmount.x * uAmount.yz); z = b.a > .5 ? b.rgb : z; }
    if (uAir.x > 0.) { float k = uAir.x; vec3 c = mix(vec3(.80, .86, .90), z, .25) * mix(.62, 1., smoothstep(.05, .55, dot(z, vec3(.33)) + uAir.y * .5));
      float r = uAir.y > .5 ? max(max(flakes(p, 26., 34., 1.5, .5 * k + .1) * .8, flakes(p + 71., 47., 52., 2.6, .55 * k + .05)), flakes(p + 13., 118., 86., 4.8, .4 * k)) : max(max(strokes(p, vec2(9., 66.), 7.4, .75, .20 + .34 * k) * .5, strokes(p + 40., vec2(23., 104.), 6.6, 1.15, .12 + .42 * k) * .72), strokes(p + 17., vec2(74., 190.), 5.2, 1.9, .05 + .4 * k) * .8);
      z = mix(z, uAir.y > .5 ? vec3(.93, .95, .97) * mix(.72, 1., smoothstep(0., .4, dot(z, vec3(.4)))) : c, r * (uAir.y > .5 ? .92 : .62 + .2 * k)); }
    z = mix(z, z * .55, g.w * .5); z = mix(z, vec3(.94, .97, .98), g.z * .7); z += uAir.w * (vec3(.10, .12, .17) + z * .38) * (1. - z);
  }
  float g = 1. + (m.z - .5) / 3.6, lift = (1. + m.w * 8.) / 255.; o = vec4(z * g + lift * (1. - z), 1);
}`
// A list of rectangles: where each goes, in pixels, and how far away its paint is in the texture it comes from.
const RECTV = `#version 300 es
layout(location=0) in vec4 aR; uniform vec2 uSize; flat out ivec2 vOff; out vec2 vUV; void main() { vUV = aR.xy / uSize; vOff = ivec2(aR.zw); gl_Position = vec4(vUV * 2. - 1., 0, 1); }`
const COPY = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; flat in ivec2 vOff; uniform sampler2D uFrom; out vec4 o; void main() { o = texelFetch(uFrom, ivec2(gl_FragCoord.xy) + vOff, 0); }`

const SLIP = 2 // units that the paper pass may pull paint sideways, so a repaint has to reach this much further
const TRAY = [2048, 1024] // fresh paint is mixed here, smoothed, then laid into the picture
export function stage(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: true })
  if (!gl) throw new Error('This painting needs WebGL 2')
  const made = { textures: [], buffers: [], programs: [], arrays: [], frames: [], renders: [] }
  const program = (vs, fs) => {
    const p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s) }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n'))
    made.programs.push(p); const at = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); at[name] = gl.getUniformLocation(p, name) } return { p, at }
  }
  const texture = (repeat, filter = gl.LINEAR) => { const t = gl.createTexture(); made.textures.push(t); gl.bindTexture(gl.TEXTURE_2D, t); const w = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; for (const [k, v] of [[gl.TEXTURE_WRAP_S, w], [gl.TEXTURE_WRAP_T, w], [gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? filter : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t }
  const paint = program(VERT, FRAG), sky = program(SKYV, SKYF), paper = program(FULL, PAPER), post = program(RECTV, POST), copy = program(RECTV, COPY)
  const layout = () => { gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 28, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 28, 12); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 28, 16); gl.enableVertexAttribArray(4); gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, 28, 24) }
  const buffers = () => { const a = gl.createVertexArray(), v = gl.createBuffer(), i = gl.createBuffer(); made.arrays.push(a); made.buffers.push(v, i); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, v); layout(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); return { a, v, i } }
  const skyA = gl.createVertexArray(), skyB = gl.createBuffer(), rectA = gl.createVertexArray(), rectB = gl.createBuffer(); made.arrays.push(skyA, rectA); made.buffers.push(skyB, rectB)
  gl.bindVertexArray(skyA); gl.bindBuffer(gl.ARRAY_BUFFER, skyB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, W, 0, 0, 172, W, 172]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindVertexArray(rectA); gl.bindBuffer(gl.ARRAY_BUFFER, rectB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null)
  const zones = texture(false, gl.NEAREST), zoneData = new Float32Array(256 * 4 * 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 256, 4, 0, gl.RGBA, gl.FLOAT, zoneData)
  const noise = texture(true, gl.NEAREST); { const l = [3, 4, 6].map(lattice), d = new Float32Array(65536 * 4); for (let i = 0; i < 65536; i++) for (let k = 0; k < 3; k++) d[i * 4 + k] = l[k][i]; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 256, 256, 0, gl.RGBA, gl.FLOAT, d) }
  const inner = texture(false), paperT = texture(false), tray = texture(false, gl.NEAREST), fMS = gl.createFramebuffer(), fIn = gl.createFramebuffer(), fTray = gl.createFramebuffer(), fPaper = gl.createFramebuffer(), rb = gl.createRenderbuffer(); made.frames.push(fMS, fIn, fPaper, fTray); made.renders.push(rb)
  gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), gl.RGBA8, ...TRAY); gl.bindFramebuffer(gl.FRAMEBUFFER, fMS); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb)
  gl.bindTexture(gl.TEXTURE_2D, tray); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ...TRAY, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fTray); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tray, 0)
  let size = [0, 0], view = [1, 1, 0, 0], unit = 1, from = [0, 0]
  const spare = [], pixel = r => { const x0 = Math.max(0, Math.floor((r[0] - from[0]) * unit) - 1), x1 = Math.min(size[0], Math.ceil((r[2] - from[0]) * unit) + 1), y1 = Math.min(size[1], size[1] - Math.floor((r[1] - from[1]) * unit) + 1), y0 = Math.max(0, size[1] - Math.ceil((r[3] - from[1]) * unit) - 1); return x1 > x0 && y1 > y0 ? [x0, y0, x1, y1] : null }
  const quads = list => { const d = new Float32Array(list.length * 24); list.forEach(([x0, y0, x1, y1, dx = 0, dy = 0], i) => d.set([x0, y0, dx, dy, x1, y0, dx, dy, x0, y1, dx, dy, x1, y0, dx, dy, x1, y1, dx, dy, x0, y1, dx, dy], i * 24)); gl.bindVertexArray(rectA); gl.bindBuffer(gl.ARRAY_BUFFER, rectB); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, list.length * 6) }
  const use = (unitNo, t) => { gl.activeTexture(gl.TEXTURE0 + unitNo); gl.bindTexture(gl.TEXTURE_2D, t) }
  const S = {
    gl, zoneData, brush: null, city: null,
    load(bitmap, repeat = false, raw = false) { const t = texture(repeat); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, raw ? gl.RGB8 : gl.RGBA8, raw ? gl.RGB : gl.RGBA, gl.UNSIGNED_BYTE, bitmap); if (repeat || !raw) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR) } bitmap.close?.(); return t },
    // left, top: picture units at the canvas corner. scale: device pixels per unit.
    resize(w, h, scale, left, top) {
      size = [w, h]; unit = scale; from = [left, top]; view = [2 * scale / w, -2 * scale / h, -1 - left * 2 * scale / w, 1 + top * 2 * scale / h]
      for (const [t, f] of [[inner, fIn], [paperT, fPaper]]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0) }
      gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.useProgram(paper.p); use(0, noise); gl.uniform1i(paper.at.uNoise, 0); gl.uniform4f(paper.at.uMap, 1 / scale, -1 / scale, left, top + h / scale); gl.bindVertexArray(skyA); gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    // One thing in the picture: its triangles stay on the card until it moves. `box` is where it is.
    thing(pen, was) {
      const b = was || spare.pop() || buffers(); gl.bindVertexArray(b.a); gl.bindBuffer(gl.ARRAY_BUFFER, b.v); gl.bufferData(gl.ARRAY_BUFFER, pen.f, gl.DYNAMIC_DRAW, 0, pen.n * 7); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, pen.index, gl.DYNAMIC_DRAW, 0, pen.m); b.m = pen.m; return b
    },
    drop(b) { spare.push(b) },
    // things: everything, back to front, as { box, b, image }. stale: the rectangles to paint again, in picture units.
    render(things, stale, L, look) {
      const P = L.pal, todo = []; for (const r of stale) { const q = pixel(r); if (!q) continue; for (let y = q[1]; y < q[3]; y += TRAY[1]) for (let x = q[0]; x < q[2]; x += TRAY[0]) todo.push([x, y, Math.min(q[2], x + TRAY[0]), Math.min(q[3], y + TRAY[1])]) }
      // What is between us and the wall (rain, the wet glass, lightning) is laid over the finished picture, all of it at once, twenty times a second at most.
      const beat = look.tick ? Math.floor(look.clock * 1000 / look.tick) : -1, all = beat !== S.beat || look.flash > 0 || S.lit; S.beat = beat; S.lit = look.flash > 0
      if (!todo.length && !all) return
      todo.sort((a, b) => b[3] - b[1] - a[3] + a[1])
      use(1, zones); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 4, gl.RGBA, gl.FLOAT, zoneData); use(0, S.brush); use(3, S.city)
      gl.useProgram(sky.p); gl.uniform1i(sky.at.uBrush, 0); gl.uniform1i(sky.at.uCity, 3); gl.uniform4f(sky.at.uView, ...view); gl.uniform4f(sky.at.uSun, L.sun.on, L.sun.low, 0, L.stars)
      gl.uniform3fv(sky.at.uPal, new Float32Array([P.low, P.lowS, P.up, P.upS, P.c1, P.c2, P.far, P.near].flat())); const d = L.disc, m = L.moon
      gl.uniform4f(sky.at.uSunDisc, d?.x ?? 0, d?.y ?? 0, d?.r ?? 1, d?.al ?? 0); gl.uniform3f(sky.at.uSunCol, ...(d?.c ?? [1, 1, 1])); gl.uniform4f(sky.at.uMoon, m?.x ?? 0, m?.y ?? 0, m?.r ?? 1, m?.al ?? 0); gl.uniform2f(sky.at.uAge, m?.age ?? .5, 0); gl.uniform4f(sky.at.uTown, look.town, .973, .851, .541); gl.uniform4f(sky.at.uDrift, look.drift, look.band, .5, 0)
      gl.useProgram(paint.p); const u = paint.at
      gl.uniform1i(u.uBrush, 0); gl.uniform1i(u.uZones, 1); gl.uniform1i(u.uImg, 2); gl.uniform4f(u.uView, ...view); gl.uniform3f(u.uDir, ...L.dir); gl.uniform4f(u.uSun, L.sun.on, L.sun.low, 0, 0); gl.uniform3f(u.uSunMul, ...L.sun.mul); gl.uniform3f(u.uSunAdd, ...L.sun.add); gl.uniform1f(u.uTime, look.time); gl.uniform1f(u.uShade, P.shade); gl.uniform1f(u.uWind, look.wind)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      let i = 0, bound
      while (i < todo.length) {
        const batch = []; let x = 0, y = 0, row = 0, wide = 0
        for (; i < todo.length; i++) { const r = todo[i], w = r[2] - r[0], h = r[3] - r[1]; if (x + w > TRAY[0]) { x = 0; y += row; row = 0 } if (y + h > TRAY[1]) break; batch.push([r, x, y]); x += w; wide = Math.max(wide, x); row = Math.max(row, h) }
        gl.bindFramebuffer(gl.FRAMEBUFFER, fMS); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST)
        for (const [r, tx, ty] of batch) {
          gl.viewport(tx - r[0], ty - r[1], ...size); gl.scissor(tx, ty, r[2] - r[0], r[3] - r[1])
          const x0 = r[0] / unit + from[0], x1 = r[2] / unit + from[0], y0 = (size[1] - r[3]) / unit + from[1], y1 = (size[1] - r[1]) / unit + from[1]
          gl.disable(gl.BLEND); if (y0 < 172) { gl.useProgram(sky.p); gl.bindVertexArray(skyA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
          gl.enable(gl.BLEND); gl.useProgram(paint.p)
          for (const t of things) { const b = t.box;  if (b[0] >= x1 || b[2] <= x0 || b[1] >= y1 || b[3] <= y0) continue; if (t.image && t.image !== bound) use(2, bound = t.image); gl.bindVertexArray(t.b.a); if (t.ours) gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.drawElements(gl.TRIANGLES, t.b.m, gl.UNSIGNED_INT, 0); if (t.ours) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA) }
        }
        gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fMS); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fTray); gl.blitFramebuffer(0, 0, ...TRAY, 0, 0, ...TRAY, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0])
        gl.bindFramebuffer(gl.FRAMEBUFFER, fIn); gl.viewport(0, 0, ...size); gl.useProgram(copy.p); use(0, tray); gl.uniform1i(copy.at.uFrom, 0); gl.uniform2f(copy.at.uSize, ...size); quads(batch.map(([r, tx, ty]) => [...r, tx - r[0], ty - r[1]])); use(0, S.brush)
      }
      const s = Math.ceil(SLIP * unit), out = all ? [[0, 0, ...size]] : todo.map(r => [Math.max(0, r[0] - s), Math.max(0, r[1] - s), Math.min(size[0], r[2] + s), Math.min(size[1], r[3] + s)])
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, ...size); gl.useProgram(post.p); use(0, inner); use(1, paperT); gl.uniform2f(post.at.uSize, ...size); gl.uniform1i(post.at.uScene, 0); gl.uniform1i(post.at.uPaper, 1); gl.uniform4f(post.at.uAmount, unit, 1 / size[0], -1 / size[1], 0); gl.uniform4f(post.at.uMap, 1 / unit, -1 / unit, from[0], from[1] + size[1] / unit); const at = (look.tick ? beat * look.tick : look.clock * 1000) / 1000; gl.uniform4f(post.at.uAir, look.fall, look.snow, look.glass, look.flash); gl.uniform4f(post.at.uAir2, at % 3600, Math.floor(at), 0, 0); quads(out); gl.bindVertexArray(null)
    },
    dispose() { made.textures.forEach(t => gl.deleteTexture(t)); made.buffers.forEach(b => gl.deleteBuffer(b)); made.programs.forEach(p => gl.deleteProgram(p)); made.arrays.forEach(a => gl.deleteVertexArray(a)); made.frames.forEach(f => gl.deleteFramebuffer(f)); made.renders.forEach(r => gl.deleteRenderbuffer(r)); gl.getExtension('WEBGL_lose_context')?.loseContext(); canvas.width = canvas.height = 1 }
  }
  return S
}
