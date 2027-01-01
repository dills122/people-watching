// The live painter: WebGL 2 by hand. Colours add up as pigment and turn into light only at the end, as in watercolour.
import { noise2 } from './paint.js'
const HEAD = `#version 300 es
precision highp float; precision highp sampler2DArray;
const vec3 PAPER = vec3(.992, .976, .937);
uniform sampler2D uNoise;
vec4 lattice(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return textureLod(uNoise, (i + f + .5) / 256., 0.) * 2. - 1.; }
float fbm(int c, vec2 p) { return lattice(p)[c] * .53 + lattice(p * 2.1 + vec2(7., 3.))[c] * .27 + lattice(p * 4.3 + vec2(1., 9.))[c] * .13 + lattice(p * 8.7)[c] * .07; }
float ss(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
`
const FULL = HEAD + `uniform vec4 uRect; uniform vec4 uView; out vec2 p; void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); p = uRect.xy + c * uRect.zw; gl_Position = vec4((p * uView.xy + uView.zw) * vec2(1., -1.), 0., 1.); }`

const SKY = HEAD + `in vec2 p; out vec4 o; uniform float uA[8]; uniform vec4 uSun; uniform vec4 uMoon; uniform vec4 uAir; uniform vec2 uStars; uniform vec3 uStorm;
const vec3 cobalt = vec3(1.481, 1.099, .466), indigo = vec3(1.803, 1.629, .945), teal = vec3(.987, .447, .298), rose = vec3(.18, .897, .742), orange = vec3(.061, .466, 1.447);
void main() {
  float x = p.x, y = p.y, v = y / 292., cx = x - uAir.x;
  float sx = exp(-pow((x - uSun.x) / 470., 2.)); sx = mix(sx, .42, uSun.w);
  vec2 w = vec2(cx + 60. * fbm(0, vec2(cx / 190., y / 90.)), y + 26. * lattice(vec2(cx / 150., y / 60.)).y);
  float cloud = ss(.02 - uAir.y, .5 - uAir.y, fbm(3, vec2(w.x / 330. + 2. + uAir.z, w.y / 62.)) + .12 * lattice(vec2(cx / 40., y / 20.)).x);
  float bl = 0.; vec4 B[4] = vec4[4](vec4(210., 40., 120., .26), vec4(1420., 70., 90., .3), vec4(660., 10., 80., .22), vec4(470., 118., 60., .16));
  for (int i = 0; i < 4; i++) { float d = length(vec2(x - B[i].x, (y - B[i].y) * 1.35)) / B[i].z + .34 * fbm(2, p / 26.) + .16 * lattice(p / 7.).y; bl += B[i].w * (-.75 * ss(1., .35, d) + 1.1 * exp(-pow(d - 1.02, 2.) / .008) * ss(-.5, .5, lattice(vec2(x / 60., y / 50.)).x)); }
  float white = 1. - uA[7] * cloud * ss(1.05, .5, v);
  vec3 od = cobalt * max(0., (uA[0] * ss(1.02, -.15, v) * (1. - .62 * cloud * ss(1., .3, v)) + .12 * uA[0] * ss(.9, .1, v) * lattice(vec2(x / 300., y / 60.)).x) * (1. + bl) * (1. - .3 * sx * v)) * white;
  od += indigo * uA[1] * ss(150., -30., y + 40. * fbm(1, vec2(x / 260., y / 120.)) - 330. * uStars.y) * (1. + .5 * bl);
  od += teal * uA[2] * exp(-pow((v - .62) / .26, 2.)) * (1. - .8 * sx) * white;
  od += rose * (uA[4] * cloud * ss(.12, .55, v) * ss(1.15, .8, v) + uA[3] * exp(-pow((v - .78) / .2, 2.))) * (.45 + .75 * sx);
  od += orange * (uA[5] * exp(-pow((v - 1.02) / (.2 + .16 * sx), 2.)) * (.35 + .85 * sx) + uA[6] * cloud * sx * ss(.3, .8, v));
  // undersides of day clouds
  od += vec3(.5, .42, .25) * uA[7] * .22 * cloud * ss(.1, .5, fbm(1, w / vec2(120., 30.)) + .25);
  // broad brush washes, dried at the edge
  float e = fbm(0, vec2(x / 210. + 3., y / 44.)) + .25 * lattice(p / 34.).z, band = exp(-pow((e - .12) / .035, 2.)) + .5 * exp(-pow((e + .2) / .03, 2.)); od *= 1. + .16 * band * ss(1., .4, v);
  // the sun low in the west, and the moon
  float ds = length((p - uSun.xy) * vec2(1., 1.04)) + 1.2 * lattice(p / 6.).x; if (uSun.z > 0.) { od *= mix(1., .06, uSun.z * ss(17., 14.5, ds)); od *= 1. - .6 * uSun.z * exp(-ds / 42.); od += orange * .3 * uSun.z * exp(-ds / 90.); }
  vec2 m = p - uMoon.xy; float dm = length(m) + .5 * lattice(p / 5.).y; if (uMoon.w > 0.) { float ph = uMoon.z * 6.28318, k = cos(ph), lim = sqrt(max(0., 1. - m.y * m.y / 121.)), q = m.x / 11., lit = ph < 3.14159 ? ss(-.06, .06, q - k * lim) : ss(-.06, .06, -q - k * lim); od *= 1. - .3 * uMoon.w * exp(-dm / 38.); od = mix(od, od * .06 + vec3(.0, .02, .1), uMoon.w * lit * ss(12., 10.6, dm)); }
  if (uStars.x > 0.) for (int k = 0; k < 2; k++) { float g = k == 0 ? 15. : 34.; vec2 c = floor(p / g), f = p / g - c - .5, r = lattice(c * 1.37 + 3.3 + float(k) * 50.).xy * .42, h = lattice(c * 1.71 + 40.3).zw; float size = (k == 0 ? .75 : 1.25) * (1. + .45 * h.y); od *= 1. - uStars.x * ss(.0, .5, h.x) * (k == 0 ? .62 : .9) * ss(size + .5, size - .4, length(f - r) * g) * ss(.98, .7, v) * (1. - cloud); }
  // a storm: heavy grey washes run in from the west, with a ragged pale band left under them along the mountains
  if (uStorm.x > .005) { vec2 q = vec2(x - uStorm.y, y); float n = fbm(2, vec2(q.x / 300., y / 95.) + .5 * lattice(q / 170.).xy), m = fbm(1, vec2(q.x / 90. + 4., y / 40.)), low = ss(1.12, .55, v + .22 * n), k = uStorm.x * ss(1.25 - 1.7 * uStorm.x, 1.6 - 1.5 * uStorm.x, .75 + .55 * n + .3 * (1. - v));
    vec3 grey = vec3(.72, .62, .43) * (.42 + .62 * low + .34 * n * low + .13 * m) * mix(1., 1.35, uStorm.z); od = mix(od, od * mix(.62, .3, low) + grey * mix(.45, 1., low), clamp(k, 0., 1.)); }
  o = vec4(PAPER * exp(-max(od, 0.)), 1.);
}`

const LAND = `uniform vec3 uShadeOD; uniform vec4 uShade; uniform vec3 uVeilOD; uniform vec4 uSunK; uniform float uLampK;
const vec3 WARM = vec3(0., .354, 1.278);
`
// mountains and town: baked pigment, relit
const WALLS = HEAD + LAND + `in vec2 p; out vec4 o; uniform sampler2D uPig, uMap, uTooth; uniform vec4 uCell; uniform vec4 uSide; uniform vec4 uTown; uniform float uFar; uniform vec4 uHour;
void main() {
  vec2 uv = (p - uCell.xy) / uCell.zw; vec4 a = texture(uPig, uv); if (a.a < .004) discard; vec3 b = texture(uMap, uv).rgb * 1.6; vec3 od = a.rgb * 3.;
  float k = ss(-.35, .35, uSide.x), side = mix(b.g, b.r, k), sh = mix(side, max(b.r, b.g), uSide.y * .75), str = mix(uShade.x, uShade.y, uSide.y);
  if (uFar > .5) { // the Atlas: haze, and snow that comes and goes with the season
    float snow = ss(uHour.w - .15, uHour.w + .25, b.b * .9 + (246. - p.y) / 90. + .35 * lattice(p / 9.).x); od = mix(od + vec3(.46, .36, .12) * (1. - .85 * uHour.z) * ss(272., 250., p.y) * (1. + .3 * lattice(p / 13.).y), od * .22, snow);
    od = od * uTown.x + uShadeOD * sh * str * .5 * uTown.x + uVeilOD * uTown.z; od *= 1. - .35 * ss(262., 300., p.y) * uTown.w; float al = a.a * mix(1., .62, uHour.x); o = vec4(PAPER * exp(-od) * al, al); return; }
  float sun = uSide.z * (1. - .85 * sh) * uSide.w; od *= mix(1., uSunK.y, sun); od += WARM * uSunK.z * sun;
  od += uShadeOD * sh * str * mix(1., 1.25, uHour.x);
  float foot = ss(262., 356., p.y) * ss(1330., 1290., p.x), warm = foot * uTown.y * (.55 + .5 * lattice(vec2(p.x / 46., 3.)).x); if (p.x > 1300.) warm = uTown.y * 1.3 * ss(230., 380., p.y);
  od += uVeilOD * uTown.x * (1. - .55 * warm); od = mix(od, od * .7 + WARM * .55, clamp(warm, 0., 1.) * .62);
  od *= 1. + .17 * (texture(uTooth, p * 1.5 / 512.).r - .5) * 2.;
  float v = b.b / 1.45, on = v < .2 ? 0. : ss(1.02 - uHour.y, 1.06 - uHour.y, v) * ss(.0, .2, uHour.y); od = mix(od, od * .1 + WARM * (.42 + .2 * v), on * .95);
  o = vec4(PAPER * exp(-od) * a.a, a.a);
}`

// the ground's own unevenness never changes, so it is worked out once for each size of picture and looked up after that
const GRAIN = HEAD + `in vec2 p; out vec4 o; uniform float uPart;
void main() { float x = p.x, y = p.y; vec3 v = uPart < .5 ? vec3(fbm(1, vec2(x / 120., y / 13.)) * .6 + lattice(vec2(x / 40., y / 4.5)).w * .22, lattice(vec2(x / 18., y / 9.)).x, lattice(vec2(x / 22., y / 10.)).y) : vec3(lattice(vec2(x / 30., y / 8.)).z, lattice(p / 7.).xy); o = vec4(v * .5 + .5, 1.); }`

const GROUND = HEAD + LAND + `in vec2 p; out vec4 o; uniform sampler2D uMarks, uLit, uCast, uImage, uGrainA, uGrainB, uBack, uSkyT; uniform vec4 uSkyR; uniform vec4 uCell; uniform vec4 uG; uniform vec4 uView2; uniform vec4 uFrom; uniform vec4 uWet; uniform float uTime;
const vec3 ochre = vec3(.069, .371, .916), rose = vec3(.263, .878, 1.064), blue = vec3(1.041, .956, .417), deep = vec3(1.803, 1.629, .945);
void main() {
  float x = p.x, y = p.y, gy = (x > 1313. ? 398. + (x - 1313.) * .29 : 352.) + 1.2 * lattice(p / 20.).x, gm = ss(gy - 1.5, gy + 1.5, y + (x > 1313. ? 4. : 0.)); if (gm < .01) discard;
  float s = (y - 292.) / 7., Z = 1657. / s, X = (x - 885.) / s;
  vec2 cuv = (p * uView2.xy + uView2.zw) * .5 + .5; cuv.y = 1. - cuv.y; vec3 g1 = texture(uGrainA, cuv).rgb * 2. - 1., g2 = texture(uGrainB, cuv).rgb * 2. - 1.;
  vec2 q = p + vec2(7., 4.) * g1.yz;
  float l = clamp(texture(uLit, q / vec2(1600., 900.)).r * 2. * uLampK + .1 * uLampK * g2.x, 0., 1.);
  float st = g1.x;
  vec3 marks = texture(uMarks, (p - uCell.xy) / uCell.zw).rgb * 2.;
  vec3 thrown = texture(uCast, cuv + g2.yz * .0009).rgb;
  // the shadow of our roof in the morning, of the far town in the evening
  float tan_ = uFrom.w, sun = uSunK.x, sky = 7.5; if (abs(uFrom.y) > .05 && sun > 0.) sky += 2.2 * lattice(vec2(X / 9. + Z * uFrom.x / 9., 1.)).x + 1.2 * step(0., lattice(vec2(X / 2.4, 5.)).y);
  if (uFrom.y > .05) { float d = (193. - Z) / uFrom.y; sun *= ss(sky - .5, sky + .5, d * tan_ + .3); float mx = X + d * uFrom.x * 1.33 - 15. + .5 * lattice(vec2(Z / 2.6, 2.)).x + .22 * lattice(vec2(Z / .7, 8.)).y; sun *= 1. - ss(4., 3.6, abs(mx)) * ss(46., 44., d * 1.33 * tan_); } else if (uFrom.y < -.05) sun *= ss(sky, sky + 1., (Z - 17.) / -uFrom.y * tan_);
  if (uFrom.x > .05) sun *= ss(5.6, 7.6, (27. - X) / uFrom.x * tan_ + (X > 24. ? 9. : 0.));
  float shade = uSunK.x > .02 ? max(uSunK.x - sun, sun * thrown.r) : thrown.r * .55 * uFrom.z;
  vec3 od = ochre * (uG.x + (.62 * pow(l, .8) * (1. - .45 * l)) + .05 * st) + rose * (max(0., uG.y - .05) * pow(1. - l, 1.1) + .05 + .1 * st * (.4 + .6 * uG.z * 2.));
  od += blue * (uG.z * ss(.62, .02, l) * mix(.5, 1., ss(370., 700., y)) * (1. + .28 * st) + .26 * uG.z * ss(700., 880., y) + .13 * uG.z * ss(260., 0., x));
  od += deep * uG.w * (1. - l) * mix(.6, 1., ss(360., 640., y));
  float un = 1. - ss(.2, .6, l); od += mix(rose * .16 + ochre * .1, blue * .16 + rose * .06, clamp(uG.z * 2.2, 0., 1.)) * marks.r * un * (1.5 + .5 * uSunK.x) + mix(rose, blue, .35 + .3 * clamp(uG.z * 2., 0., 1.)) * marks.g * (.13 + .06 * uSunK.x) * (.4 + .6 * un) + deep * marks.b * (.1 + .14 * uSunK.x * un);
  od *= mix(1., uSunK.y, sun * (1. - thrown.r)); od += WARM * uSunK.z * .5 * sun * (1. - thrown.r);
  od += uShadeOD * shade * mix(.5, .54, ss(380., 760., y)) * (1. + .3 * st);
  od += vec3(1.293, 1.355, .705) * thrown.g * 1.02 + vec3(1.713, 1.803, 1.099) * thrown.b * .5;
  if (uWet.x < .004) { o = vec4(PAPER * exp(-max(od, 0.)) * gm, gm); return; }
  // rained on: the earth goes darker, water stands in the hollows, and both give back the sky, the town and whoever stands there
  float hollow = fbm(2, vec2(X / 3.4 + 3., Z / 7.)) + .3 * lattice(vec2(X / 11., Z / 23.)).y + .1 * g2.y - .5 * exp(-dot(vec2((X + 4.4) / 4.2, (Z - 27.6) / 2.1), vec2((X + 4.4) / 4.2, (Z - 27.6) / 2.1))) - .4 * exp(-dot(vec2(X + 5.2, Z - 33.) / 3., vec2(X + 5.2, Z - 33.) / 3.)), th = mix(.66, .2, uWet.y), pud = uWet.y * ss(th, th + .07, hollow), film = uWet.x * mix(.16, .5, ss(640., 372., y)) * (1. + .5 * st);
  od = od * (1. + .2 * uWet.x * (1. - pud)) + (deep * .05 + blue * .14 + rose * .05) * uWet.x * (1. - pud); vec3 c = PAPER * exp(-max(od, 0.));
  float rip = lattice(vec2(p.x / 26., p.y / 3.2 - uTime * .5)).x, my = 704. - y + 5. * rip * uWet.w + 2. * rip; vec2 ruv = vec2((p.x + 3. * rip) * uView2.x + uView2.z, my * uView2.y + uView2.w) * .5 + .5; ruv.y = min(.999, 1. - ruv.y);
  // above the roofs only the great minaret is mirrored; the rest is given back as plain sky
  float open_ = ss(268., 250., my) * (1. - ss(935., 950., p.x) * ss(1035., 1020., p.x));
  vec3 sky_ = mix(texture(uBack, ruv).rgb, texture(uSkyT, vec2(p.x + 3. * rip - uSkyR.x, my - uSkyR.y) / uSkyR.zw).rgb, open_); vec4 im = texture(uImage, cuv + vec2(.0016 * rip, 0.) + g2.yz * .0009); float body = im.a; sky_ = sky_ * (1. - .92 * body) + im.rgb * .96; float edge = pud * (1. - pud) * 4.;
  c = mix(c, sky_ * vec3(.93, .94, .96), clamp(film * (1. + .5 * body) + .74 * pud, 0., .82) * (1. - .45 * l * (1. - .7 * body))); c *= 1. - .16 * edge - .06 * body * uWet.x * (1. - pud);
  if (uWet.w > .01 && Z < 70.) { // drops striking: little pale crowns, each lasting an instant
    vec2 g = vec2(X * 2.6, Z * 1.5), cell = floor(g); vec4 h = textureLod(uNoise, (cell + .5) / 256., 0.); float ph = uTime * 2.6 + h.x * 9., tick = floor(ph), age = fract(ph); vec4 j = textureLod(uNoise, (cell + tick * vec2(17., 31.) + .5) / 256., 0.); vec2 d = (g - cell - .3 - .4 * j.xy) * vec2(1., .9);
    float rr_ = length(d) , ring = exp(-pow((rr_ - .06 - .2 * age) / .035, 2.)) * (1. - age); c = mix(c, PAPER * mix(vec3(.72, .74, .82), vec3(.95, .96, .98), uSunK.x + .5 * l + .35 * (1. - uG.z)), .5 * uWet.w * step(.42, j.z) * ring * ss(70., 34., Z)); }
  o = vec4(c * gm, gm);
}`

const SPRITE_V = HEAD + `layout(location=0) in vec4 aO; layout(location=1) in vec4 aM; layout(location=2) in vec4 aUV; layout(location=3) in vec4 aT1; layout(location=4) in vec4 aT2; layout(location=5) in vec4 aL;
uniform vec4 uView; out vec2 c; out vec2 uv; out vec2 p; flat out vec4 t1, t2, L; flat out float layer;
void main() { c = vec2(gl_VertexID & 1, gl_VertexID >> 1); p = aO.xy + aM.xy * c.x + aM.zw * c.y; uv = mix(aUV.xy, aUV.zw, c); layer = aO.z; t1 = vec4(aT1.rgb, aO.w); t2 = aT2; L = aL; gl_Position = vec4((p * uView.xy + uView.zw) * vec2(1., -1.), 0., 1.); }`
const SPRITE_F = HEAD + LAND + `in vec2 c; in vec2 uv; in vec2 p; flat in vec4 t1, t2, L; flat in float layer; out vec4 o; uniform sampler2DArray uPig, uMap; uniform sampler2D uPuff;
const vec3 INK = vec3(1.757, 1.977, 1.456);
void main() {
  float kind = t1.w;
  if (kind > 2.5) {
    vec2 q = c * 2. - 1.; float r = length(q);
    if (kind > 6.5) { // a lamp seen in wet ground: a long broken smear
      float n = lattice(vec2(p.x / 17. + t1.x, p.y / 2.6 - t1.y)).x, w = abs(q.x + .3 * n * (.4 + c.y)), mid = exp(-pow((c.y - .42) / .3, 2.)), a = ss(1., .1, w) * mid * ss(-.75, .5, n + .55 * mid) * t2.a; o = vec4(mix(vec3(.98, .66, .26), vec3(1., .93, .72), ss(.5, .0, w) * mid) * a, a); return; }
    if (kind < 3.5) { // lamp: paper left white in the middle, a warm ring where the wash ran
      if (t1.z > .001) r *= .62; float n = .1 * lattice(p / 9. + t1.x).x; r += n * r; float mid = exp(-r * r * mix(15., 70., t1.y)), ring = ss(.0, .2, r) * ss(1., .3, r);
      float a = clamp(mid, 0., 1.) * t2.a; vec3 col = mix(vec3(.99, .74, .34), vec3(1., .965, .87), ss(.35, .85, mid)); float a2 = mix(ring * .3 + .08 * ss(1., .5, r), .62 * exp(-r * r * 6.) * ss(1., .7, r) + .06 * ss(1., .5, r), t1.y) * t2.a; if (t1.z > .001) a2 *= t1.z * ss(.6, .45, r); else if (t1.z < -.001) { a2 = 1. - (1. - a2) / (1. + a2 * t1.z); a = 0.; } float al = a + (1. - a) * a2;
      o = vec4(col * a + vec3(.965, .6, .24) * a2 * (1. - a), al); return; }
    if (kind < 4.5) { // smoke: pigment lifted off with a damp brush
      if (r > 1.75) discard; float n = (textureLod(uPuff, (p / vec2(34., 30.) + t1.xy) / 32., 0.).r * 2. - 1.) * .9 + .35 * (textureLod(uPuff, (p / 11. + t1.yx) / 32., 0.).g * 2. - 1.); float a = ss(1., .0, r + n * .55) * t2.a; o = vec4(t2.rgb * a, a); return; }
    if (kind < 5.5) { o = vec4(PAPER * exp(-t2.rgb - uVeilOD) * t2.a * ss(1., .9, abs(q.y)), t2.a * ss(1., .9, abs(q.y))); return; } // a plain stroke: thread, rope
    float a = ss(1., .75, r + .12 * lattice(p / 5.).x) * t2.a; o = vec4(PAPER * exp(-t2.rgb) * a, a); return; // a spot
  }
  vec4 a = texture(uPig, vec3(uv, layer)); if (a.a < .01) discard; vec3 b = texture(uMap, vec3(uv, layer)).rgb * 1.6; vec3 od; float I = L.z, sun = L.w;
  float k = ss(-.35, .35, L.x), sh = mix(mix(b.g, b.r, k), max(max(b.r, b.g), kind < .5 ? .62 : .5 * min(1., sun * 2.)), L.y * .72), str = mix(uShade.x, uShade.y, L.y) * (1. - .15 * I), warm, light = 0., veil = 1.;
  if (kind < .5) { vec3 m = a.rgb * 2.4; float pale = ss(.5, .12, dot(t1.rgb, vec3(.33))); od = m.r * t1.rgb * mix(1., .78, I) + m.g * t2.rgb + m.b * INK; od += uShadeOD * (sh * str * mix(1., .46, pale) + b.b * uShade.z * mix(1., .5, pale) * (1. - .25 * I)); warm = min(1., I * mix(1., 1.7, pale)) * (1. - .85 * sh); veil = 1. - .5 * pale; }
  else { od = a.rgb * 3. * mix(1., .8, I) + t2.rgb; od += uShadeOD * sh * str; light = clamp(b.b * t1.x, 0., 1.); od -= uShadeOD * sh * str * light * .7; warm = max(I * (1. - .8 * sh) * .8, light); }
  od = mix(od, od * .78 + WARM * (.3 + .62 * light) + vec3(.02, .16, .0) * light, clamp(warm, 0., 1.)); od *= 1. - .12 * light;
  od += uVeilOD * veil * (1. - clamp(I * 1.1 + light, 0., 1.) * .92);
  float s = sun * (1. - .9 * sh); od *= mix(1., uSunK.y, s); od += WARM * uSunK.z * s;
  float al = a.a * t2.a; o = vec4(PAPER * exp(-od) * al, al);
}`
// lamplight falling on the ground
const LAMP_V = HEAD + `layout(location=0) in vec4 aLamp; out vec2 g; flat out vec4 l; void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); l = aLamp; float r = 15.; float z0 = max(13., aLamp.y - r), z1 = aLamp.y + r, y0 = 292. + 7. * 1657. / z1, y1 = min(905., 292. + 7. * 1657. / z0); float sn = 1657. / z0; vec2 p = vec2(885. + aLamp.x * 1657. / aLamp.y + (c.x - .5) * 2. * r * sn * 1.3, mix(y0, y1, c.y)); g = p; gl_Position = vec4(p.x / 800. - 1., p.y / 450. - 1., 0., 1.); }`
const LAMP_F = HEAD + `in vec2 g; flat in vec4 l; out vec4 o; void main() { float s = max(.01, (g.y - 292.) / 7.), Z = 1657. / s, X = (g.x - 885.) / s; vec2 d = vec2(X, Z) - l.xy; float d2 = dot(d, d); o = vec4(.5 * l.z / (1. + pow(d2 / 7.5, 1.25)) * ss(225., 120., d2)); }`
// shadows laid on the ground: the outline of the thing, stood across the light and tipped over
const CAST_V = HEAD + `layout(location=0) in vec4 aP; layout(location=1) in vec4 aBox; layout(location=2) in vec4 aUV; layout(location=3) in vec4 aS; layout(location=4) in vec4 aK;
uniform vec4 uView; out vec2 uv; out vec2 c; flat out vec4 K;
void main() { c = vec2(gl_VertexID & 1, gl_VertexID >> 1); float u = mix(aBox.x, aBox.z, c.x), w = mix(aBox.y, aBox.w, c.y), z = aP.w > .5 ? w : 0.; w = aP.w > .5 ? aP.z : w; vec2 s = aS.xy, n = length(s) > 1e-4 ? normalize(s) : vec2(0., 1.), a = aP.w > .5 ? vec2(1., 0.) : abs(n.y) > .15 ? vec2(abs(n.y), -n.x * sign(n.y)) : vec2(-n.y, n.x);
  vec2 g = aP.xy + a * u + s * w + vec2(0., z); g.y = max(12., g.y); float k = 1657. / g.y; vec2 p = vec2(885. + g.x * k, 292. + 7. * k); uv = mix(aUV.xy, aUV.zw, c); K = aK; gl_Position = vec4((p * uView.xy + uView.zw) * vec2(1., -1.), 0., 1.); }`
const CAST_F = HEAD + `in vec2 uv; in vec2 c; flat in vec4 K; out vec4 o; uniform sampler2DArray uPig; void main() { float a; if (K.w < 0.) { vec2 q = c * 2. - 1.; a = K.w < -2.5 ? ss(1., .9, length(q)) : K.w < -1.5 ? ss(1., .82, abs(q.x)) * ss(1., .82, abs(q.y)) : ss(1., .35, length(q)); } else a = ss(.25, .7, texture(uPig, vec3(uv, K.w)).a); o = vec4(K.xyz * a, 1.); }`
// the same outline in its own colours, for wet ground
const IMAGE_F = HEAD + `in vec2 uv; in vec2 c; flat in vec4 K; out vec4 o; uniform sampler2DArray uPig; void main() { float a = ss(.25, .7, texture(uPig, vec3(uv, K.w)).a) * (1. - .35 * c.y); o = vec4(K.xyz * a, a); }`
// the paper itself: pigment settles in its valleys
const DRY = HEAD + `in vec2 p; out vec4 o; uniform sampler2D uScene, uTooth; uniform vec4 uView2; uniform vec4 uPaper; uniform vec4 uAir2; uniform vec4 uVeilC;
void main() { vec2 q = (p * uView2.xy + uView2.zw) * .5 + .5; if (uAir2.z > .01) { float k = uAir2.z * ss(300., 350., p.y) * ss(520., 385., p.y); q.x += .0011 * k * lattice(vec2(p.x / 60., p.y / 7. + uAir2.w * 1.7)).x; q.y += .0009 * k * lattice(vec2(p.x / 34. + 9., p.y / 5. + uAir2.w * 2.3)).y; } vec3 c = texture(uScene, vec2(q.x, 1. - q.y)).rgb; if (uPaper.x == 0.) { o = vec4(c, 1.); return; } vec2 tooth = texture(uTooth, p * 1.5 / 512.).rg;
  if (uAir2.y > .01) { float n = fbm(0, vec2(p.x / 260. + uAir2.w * .55, p.y / 46.)) , k = uAir2.y * (.13 + .6 * ss(620., 330., p.y) * ss(-160., 240., p.y) + (.1 + .22 * n) * ss(880., 420., p.y) + .14 * n) ; c = mix(c, uVeilC.rgb, clamp(k, 0., .8)); }
  if (uAir2.x > .004) { // rain, drawn as three veils of slanting strokes, the nearest longest
    float slant = uVeilC.w; c = mix(c, uVeilC.rgb, uAir2.x * (.07 + .4 * ss(600., 320., p.y) * ss(-60., 260., p.y)));
    for (int i = 0; i < 3; i++) { float w = i == 0 ? 6. : i == 1 ? 11. : 23., L = i == 0 ? 42. : i == 1 ? 84. : 170., x = (p.x + p.y * slant) / w + float(i) * 37.3, cx = floor(x); vec4 h = textureLod(uNoise, (vec2(cx, float(i) * 53.) + .5) / 256., 0.); float v = p.y / L - uAir2.w * (i == 0 ? 5.2 : i == 1 ? 5.6 : 6.4) * (.9 + .3 * h.x) + h.y * 40., cy = floor(v), f = v - cy; float on = textureLod(uNoise, (vec2(cx, cy * 7. + float(i) * 91.) + .5) / 256., 0.).z;
      float s = step(i == 2 ? .66 : .56, on) * ss(.0, .5, f) * ss(1., .9, f) * ss(i == 0 ? .16 : .1, .0, abs(x - cx - .3 - .4 * h.z)); c = mix(c, mix(uVeilC.rgb, vec3(.96, .97, .98), .55), s * uAir2.x * (i == 0 ? .3 : i == 1 ? .36 : .34)); } } float h = tooth.r, slope = (tooth.g - .5) / 1.5;
  vec3 od = -log(max(c, .004) / PAPER); float g = uPaper.x * mix(1., .72, ss(352., 420., p.y)); od *= 1. + g * (h - .5) * 2.; od += .05 * (h - .5) * vec3(.6, .8, 1.); o = vec4(PAPER * exp(-max(od, 0.)) * (1. + slope * .16), 1.); }`

export function createGL(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('This painting needs WebGL 2')
  const made = [], keep = (kind, x) => (made.push([kind, x]), x)
  function program(v, f) { const p = keep('Program', gl.createProgram()); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); gl.deleteShader(h) }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name.replace('[0]', '')] = gl.getUniformLocation(p, name) } return { p, u } }
  const P = { sky: program(FULL, SKY), walls: program(FULL, WALLS), ground: program(FULL, GROUND), grain: program(FULL, GRAIN), sprite: program(SPRITE_V, SPRITE_F), lamp: program(LAMP_V, LAMP_F), cast: program(CAST_V, CAST_F), image: program(CAST_V, IMAGE_F), dry: program(FULL, DRY) }
  function texture(unit, target, wrap, min, mag = gl.LINEAR) { const t = keep('Texture', gl.createTexture()); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, t); gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, mag); return t }
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  function flat(unit, image, mips = true) { texture(unit, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image); if (mips) gl.generateMipmap(gl.TEXTURE_2D) }
  function stack(unit, images, size, [more, y]) { texture(unit, gl.TEXTURE_2D_ARRAY, gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 7, gl.RGBA8, size, size, images.length); images.forEach((im, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, im)); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, y, images.length - 1, more.width, more.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, more); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameterf(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAX_LOD, 6) }
  { const d = new Uint8Array(262144), n = [11, 22, 33, 44].map(s => noise2(s)); for (let y = 0, i = 0; y < 256; y++) for (let x = 0; x < 256; x++) for (let c = 0; c < 4; c++) d[i++] = Math.round((n[c](x, y) * .5 + .5) * 255); texture(0, gl.TEXTURE_2D, gl.REPEAT, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, d) }
  { const S = 512, d = new Uint8Array(S * S * 2), hs = new Float32Array(S * S), a = noise2(101, 119, 119), b = noise2(102, 223, 223), c = noise2(103, 128, 128), e = noise2(104, 46, 46), k = noise2(105, 238, 238); for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++) hs[i++] = Math.min(1, Math.max(0, .5 + .3 * a(x * 119 / S, y * 119 / S) + .34 * b(x * 223 / S, y * 223 / S) + .2 * k(x * 238 / S, y * 238 / S) + .12 * e(x * 46 / S, y * 46 / S)));
    // beside the height, how steeply the paper tilts there
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const x1 = (x + S - 1) % S, y1 = (y + S - 1) % S, back = (hs[i] * .2 + hs[y * S + x1] * .8) * .2 + (hs[y1 * S + x] * .2 + hs[y1 * S + x1] * .8) * .8; d[i * 2] = 255 * hs[i]; d[i * 2 + 1] = 255 * Math.min(1, Math.max(0, .5 + 1.5 * (hs[i] - back))) }
    texture(3, gl.TEXTURE_2D, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, S, S, 0, gl.RG, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D) }
  // the ragged edge of smoke
  { const S = 256, d = new Uint8Array(S * S * 2), n = [1, 2].map(s => [1, 2, 4, 8].map(k => [noise2(200 + s * 10 + k, 32 * k, 32 * k), k / 8])), part = [.53, .27, .13, .07]; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++) for (const o of n) { let v = 0; o.forEach(([f, k], j) => v += part[j] * f(x * k, y * k)); d[i++] = 255 * (v * .5 + .5) } texture(16, gl.TEXTURE_2D, gl.REPEAT, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, S, S, 0, gl.RG, gl.UNSIGNED_BYTE, d) }
  function target(unit) { const t = texture(unit, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE, gl.LINEAR), f = keep('Framebuffer', gl.createFramebuffer()); let w = 0, h = 0; return { unit, f, get w() { return w }, get h() { return h }, size(nw, nh) { if (nw === w && nh === h) return; w = nw; h = nh; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB10_A2, w, h, 0, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0) } } }
  function batch(sizes) { const stride = sizes.reduce((a, b) => a + b) * 4, vao = keep('VertexArray', gl.createVertexArray()), buf = keep('Buffer', gl.createBuffer()); let room = 0; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); let o = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, o); gl.vertexAttribDivisor(i, 1); o += n * 4 }); gl.bindVertexArray(null)
    return { draw(data, count) { if (!count) return; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); const floats = count * stride / 4; if (floats > room) { room = Math.ceil(floats * 1.4); gl.bufferData(gl.ARRAY_BUFFER, room * 4, gl.DYNAMIC_DRAW) } gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, floats); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count) } } }
  const none = keep('VertexArray', gl.createVertexArray())
  return { gl, P, flat, stack, target, batch, quad() { gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }, dispose() { for (const [k, x] of made) gl['delete' + k](x); gl.getExtension('WEBGL_lose_context')?.loseContext() } }
}
