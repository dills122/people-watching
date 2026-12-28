// All the paint that runs on the graphics card. P is always a place in the 1600 x 900 picture, y down.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
`
export const FULL = HEAD + `void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`

const COMMON = `
const float HW = 19., END = 70., SPR = 21., RISE = 10., F = 980.; const vec2 V = vec2(905., 318.); const vec3 EYE = vec3(3., 8.7, 0.);
uniform vec4 uView;  // picture x, y of the corner, picture units per pixel, pixels high
vec2 here(){ return uView.xy + vec2(gl_FragCoord.x, uView.w - gl_FragCoord.y) * uView.z; }
float sat(float x){ return clamp(x, 0., 1.); } float lum(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec3 screen(vec3 a, vec3 b){ return 1. - (1. - a) * (1. - b); }
vec3 ramp(float l, vec3 a, vec3 b, vec3 c, vec3 d){ return l < .33 ? mix(a, b, l / .33) : l < .66 ? mix(b, c, (l - .33) / .33) : mix(c, d, sat((l - .66) / .34)); }
// the same paint with the lamps out, and with every lamp on it
vec3 deep(vec3 c){ float l = lum(c); return mix(ramp(l, vec3(.012,.04,.055), vec3(.035,.115,.145), vec3(.075,.235,.27), vec3(.2,.38,.39)), c * vec3(.17,.33,.39), .45); }
vec3 warm(vec3 c){ float l = lum(c); return mix(ramp(l, vec3(.07,.05,.04), vec3(.33,.215,.125), vec3(.76,.545,.3), vec3(1.,.88,.62)), c * vec3(1.12,.86,.56), .5); }
`
const PLAIN = COMMON.replace(/vec2 here.*\n/, '')  // vertex shaders have no pixel to ask about
const SUN = `
uniform vec3 uSunDir; uniform vec2 uSun;  // strength through the side windows and through the end one
float arch(vec2 q, float soft){ float d = q.y < 14.2 ? max(abs(q.x) - 4., 5.6 - q.y) : length(vec2(q.x, q.y - 14.2)) - 4.; return smoothstep(soft, -soft, d); }
float bay(float z){ return 12. + 13. * clamp(floor((z - 12.) / 13. + .5), -3., 4.); }
float bars(vec2 q, vec2 w){ // glazing bars, thinning out when they are too fine to see
  float a = 0.; vec2 s = max(w, vec2(.02));
  a = max(a, smoothstep(.15 + s.x, .15 - s.x, abs(q.x)) * min(1., .3 / s.x)); a = max(a, smoothstep(.07 + s.x, .07 - s.x, abs(abs(q.x) - 2.)) * min(1., .14 / s.x));
  float r = (q.y - 5.6) / 1.72, k = floor(r + .5); if (k > .5 && k < 5.5) { float h = k > 4.5 ? .17 : .06; a = max(a, smoothstep(h + s.y, h - s.y, abs(r - k) * 1.72) * min(1., h * 2. / s.y)); }
  return a; }
// how much sun reaches a point in the hall, through whichever window lies towards it
float sunAt(vec3 p, float soft){
  float s = 0.; if (abs(uSunDir.x) > .02 && uSun.x > 0.) { float t = (sign(uSunDir.x) * HW - p.x) / uSunDir.x, y = p.y + uSunDir.y * t, z = p.z + uSunDir.z * t; if (t >= 0. && z > -31.) s = arch(vec2(z - bay(z), y), soft) * uSun.x; }
  if (uSunDir.z > .02 && uSun.y > 0.) { float t = (END - p.z) / uSunDir.z, y = p.y + uSunDir.y * t, x = p.x + uSunDir.x * t; s = max(s, smoothstep(soft, -soft, max(length(vec2(x, y - 15.4)) - 13.2, 15.4 - y)) * uSun.y); }
  return s; }
`
const HALL = `
// where the line of sight meets the empty hall, and which way that surface faces
vec3 sight(vec2 P){ return vec3((P.x - V.x) / F, (V.y - P.y) / F, 1.); }
float inside(vec3 o, vec3 d, out vec3 n){
  float t = d.z > 1e-4 ? (END - o.z) / d.z : 1e4; n = vec3(0., 0., -1.);
  if (d.y < -1e-5) { float f = -o.y / d.y; if (f < t) { t = f; n = vec3(0., 1., 0.); } }
  if (abs(d.x) > 1e-5) { float w = (sign(d.x) * HW - o.x) / d.x; if (w < t && o.y + d.y * w <= SPR) { t = w; n = vec3(-sign(d.x), 0., 0.); } }
  if (d.y > 0.) { vec2 a = vec2(o.x / HW, (o.y - SPR) / RISE), b = vec2(d.x / HW, d.y / RISE); float A = dot(b, b), B = dot(a, b), C = dot(a, a) - 1., D = B * B - A * C; if (D > 0.) { float v = (-B + sqrt(D)) / A; if (v > 0. && v < t && o.y + d.y * v > SPR) { t = v; vec3 q = o + d * v; n = -normalize(vec3(q.x / HW / HW, (q.y - SPR) / RISE / RISE, 0.)); } } }
  return t; }
uniform vec4 uLamps; uniform vec3 uShopOn; uniform float uWindows[9];  // hall, kiosk, tickets, how far on in all
const float SZ[4] = float[4](18.5, 31.5, 44.5, 57.5);
float strip(float near, float z, float a, float b){ return exp(-abs(near) / 4.6) * smoothstep(-2.2, 1., z - a) * smoothstep(-2.2, 1., b - z); }
// lamplight thrown through a shop window (or a ticket window) in a fan across the floor, with the shadows of its frame
float thrown(float x, float z, vec2 lamp, float a, float b, vec2 y, float panes){ // x: metres from the glass; lamp: metres behind it, height
  float t = x / (x + lamp.x), h = lamp.y * t, c = mix(z, (a + b) * .5, t), s = .02 + .035 * x, w = (b - a) / panes;
  float v = smoothstep(a - s, a + s, c) * smoothstep(b + s, b - s, c) * smoothstep(y.x - s * .5, y.x + s * .5, h) * smoothstep(y.y + s * .5, y.y - s * .5, h);
  return v * (1. - .75 * smoothstep(.06 + s, .06, abs(fract((c - a) / w + .5) - .5) * w) * step(.5, panes - 1.)) * exp(-x / 5.5); }
float lampField(vec3 p, vec3 n){
  float I = .33 * uLamps.x; bool ground = n.y > .5;
  for (int i = 0; i < 4; i++) for (float s = -1.; s < 2.; s += 2.) { vec3 l = vec3(s * 17.7, 9.4, SZ[i]) - p; float r2 = dot(l, l), k = ground ? .8 : .35 + .65 * sat(dot(n, l) / sqrt(r2 + .01) + .25); I += uLamps.x * 15. * k / (r2 * (ground ? .75 : 1.) + (ground ? 26. : 8.)); }
  if (p.y > 15.) I += uLamps.x * (.05 + .75 * exp(-max(p.y - SPR, 0.) / 3.6)) * smoothstep(19., 21.5, p.y);  // light hidden behind the cornice, washing the vault
  vec2 k = p.xz - vec2(-4.2, 31.5); I += uLamps.y * .85 * exp(-dot(k, k) / 34.) * (ground ? 1. : .4);
  float low = ground ? 1. : exp(-p.y / 3.);
  I += .85 * uLamps.z * strip(p.x + 18.5, p.z, 22.4, 59.) * low;
  I += .95 * low * (uShopOn.x * strip(18.5 - p.x, p.z, 48.5, 55.5) + uShopOn.y * strip(18.5 - p.x, p.z, 35., 42.) + uShopOn.z * strip(18.5 - p.x, p.z, 21.5, 28.5));
  if (ground) { I += 1.5 * (uShopOn.x * thrown(18.5 - p.x, p.z, vec2(3., 3.4), 48.5, 55.5, vec2(.6, 3.1), 6.) + uShopOn.y * thrown(18.5 - p.x, p.z, vec2(3., 3.4), 35., 42., vec2(.6, 3.1), 6.) + uShopOn.z * thrown(18.5 - p.x, p.z, vec2(3., 3.4), 21.5, 28.5, vec2(.6, 3.1), 6.));
    float i = floor((p.z - 22.4) / 4.0667); for (float j = i - 1.; j < i + 2.; j++) if (j >= 0. && j < 9.) I += 1.1 * uWindows[int(j)] * uLamps.w * thrown(p.x + 18.5, p.z, vec2(1.6, 4.4), 22.4 + j * 4.0667 + .75, 22.4 + j * 4.0667 + 3.3167, vec2(1.22, 3.5), 1.); }
  for (float s = -1.; s < 2.; s += 2.) { vec3 l = vec3(s * 10., 4.4, 59.7) - p; I += uLamps.x * 2.6 / (dot(l, l) + 7.); }
  return I; }
`

// ---- the empty hall in the light of this minute ----
export const HALLPAINT = HEAD + COMMON + SUN + HALL + `
uniform sampler2D uM, uE, uC, uA, uB, uK, uD, uBoard; uniform vec3 uMix, uTint, uGild, uHaze; uniform vec3 uSky[6]; uniform float uDay, uDusk, uCity, uAwake, uMist, uLying, uTrain[5]; out vec4 o;
vec3 street(vec3 sky, vec2 q, float seed, float up){ // the town across the way, once it is dark enough for lit windows
  float c = floor(q.x / 11.), h = 13. + 30. * hash(vec2(c, seed)) + 9. * hash(vec2(floor(q.x / 5.5), seed + 3.)), e = fwidth(q.y) + .01, m = smoothstep(h + e, h - e, q.y);
  vec2 g = vec2(q.x / 2.1, q.y / 3.1), id = floor(g), f = fract(g), w = fwidth(g) + .001; float win = smoothstep(.22 - w.x, .22 + w.x, f.x) * smoothstep(.78 + w.x, .78 - w.x, f.x) * smoothstep(.25 - w.y, .25 + w.y, f.y) * smoothstep(.8 + w.y, .8 - w.y, f.y);
  float r = hash(id + seed), on = step(r, .13 + .3 * uAwake) * step(id.y * 3.1 + 3.1, h);
  vec3 wall = mix(sky, vec3(.02, .055, .075), .72); return mix(sky, mix(wall, mix(vec3(1., .74, .38), vec3(.95, .87, .66), step(.6, hash(id + 9.))) * (.5 + .45 * hash(id + 5.)), win * on * up), m * up); }
void main(){
  vec2 P = here(), uv = P / vec2(1600., 900.); vec3 C = texture(uC, uv).rgb;
  vec4 a = texture(uA, uv), b = texture(uB, uv), k = texture(uK, uv), d = texture(uD, uv);
  vec3 dir = sight(P), n; float t = inside(EYE, dir, n); vec3 p = EYE + dir * t;
  vec3 paint = texture(uM, uv).rgb * uMix.x + texture(uE, uv).rgb * uMix.y + C * uMix.z, day = paint * uTint;
  float solid = sat(1. - a.r - b.r - b.g - b.b);
  if (n.y < .5) { float far = abs(uSunDir.x) > .02 ? (sign(uSunDir.x) * HW - p.x) / uSunDir.x : 0.; float s = sunAt(p + n * .02, .05 + .016 * clamp(far, 0., 60.)) * solid * smoothstep(2.5, 6.5, 18.2 - uSunDir.y * 2. * HW / max(abs(uSunDir.x), .02)); day = mix(day, mix(day * 1.4, uGild * vec3(1., .933, .769), .6), s * .7); }
  float I = lampField(p, n); vec3 night = mix(deep(C), warm(C), sat(I)) * (1. + .5 * max(I - 1., 0.));
  if (a.r > 0.) { vec3 stone = mix(C * vec3(1.6, 1.32, 1.12), vec3(.93, .67, .38), .12 + .6 * smoothstep(.2, .95, I)); night = mix(night, mix(deep(C) * 1.15, stone, sat(I * .8)) * (1. + .35 * max(I - 1., 0.)), a.r); }
  vec3 col = mix(night, day, uDay * (1. - .5 * uDusk * smoothstep(.25, 1., I)));
  // windows
  float fog = sat((p.z - 14.) / 95.) * .36, h = 1. - sat((p.y - 5.6) / 12.6);
  if (b.r > 0.) { vec3 s = mix(uSky[0], uSky[1], h); if (uCity > 0.) { float w = -63. / dir.x; s = street(s, vec2(dir.z * w, EYE.y + dir.y * w - 6.), 7., uCity); } col = mix(col, mix(s, uHaze, fog), b.r); }
  if (b.g > 0.) { vec3 s = mix(uSky[2], uSky[3], h); if (uCity > 0.) { float w = 57. / dir.x; s = street(s, vec2(dir.z * w, EYE.y + dir.y * w - 6.), 31., uCity); } col = mix(col, mix(s, uHaze, fog * .4), b.g); }
  if (b.b > 0.) { vec2 q = P - vec2(863., 224.2); float r = length(q) / 184.8; vec3 s = mix(uSky[4], uSky[5], r * r); if (uCity > 0.) s = street(s, vec2(EYE.x + dir.x * 170., EYE.y + dir.y * 170. - 14.), 53., uCity); col = mix(col, s, b.b); }
  // snow on the ledges outside, deepest in the corners of the panes
  if (uLying > 0. && b.r + b.g > 0.) { float w = p.y - 5.6 - uLying * (.5 + .22 * sin(p.z * 1.9) + .12 * sin(p.z * 5.3 + 1.)); col = mix(col, vec3(.93, .95, .93) * mix(.16, 1., uDay), smoothstep(.1, -.1, w) * sat(b.r + b.g)); }
  col = mix(col, uHaze, uMist * sat((p.z - 12.) / 62.) * (1. - .6 * sat(b.r + b.g + b.b)));
  // the platforms beyond the doors
  if (d.g > 0.) { int i = P.x < 700. ? 0 : P.x < 820. ? 1 : P.x < 905. ? 2 : P.x < 990. ? 3 : 4; vec3 s = mix(warm(C) * vec3(.86, .78, .7), paint, uDay * .85 + .1); vec2 lamp = P - (i == 0 ? vec2(647.5, 397.) : i == 4 ? vec2(1067.5, 397.) : vec2(777. + 84. * float(i - 1), 344.));
    s = mix(s, vec3(.063, .22, .25) * mix(.45, 1., uDay), a.b * uTrain[i]); s = mix(s, vec3(1., .98, .9), uTrain[i] * smoothstep(2.4, 1.4, length(lamp))); col = mix(col, s, d.g); }
  // lamps, lit signs, open windows
  if (k.r > 0.) { float on = uWindows[int(clamp((p.z - 22.4) / 4.0667, 0., 8.))]; col = mix(col, mix(deep(C) * 1.25, C * mix(1.1, 1., uDay), on), k.r); }
  if (k.g > 0.) { float on = p.z > 45. ? uShopOn.x : p.z > 31. ? uShopOn.y : uShopOn.z; col = mix(col, mix(deep(C) * 1.2, C * mix(1.12, 1., uDay), on), k.g); }
  col = mix(col, C * vec3(1.04, 1., .92), k.b * uLamps.w * .92);
  col = mix(col, vec3(1., .955, .82), d.r * min(uLamps.w, uLamps.x * 1.4));
  vec2 q = (P - vec2(727.59, 243.38)) / vec2(270.33, 54.91); if (all(greaterThan(q, vec2(0.))) && all(lessThan(q, vec2(1.)))) { vec3 s = texture(uBoard, q).rgb; col = mix(s * mix(vec3(.82, .8, .74), vec3(1.), uDay), s, .5); }
  o = vec4(col, 1.); }`

const LIGHTING = `
uniform float uDay; uniform vec3 uHigh, uTint, uHaze, uSunny; uniform sampler2DArray uBeam;
vec3 beams(vec3 c, float z){ float j = -1. + step(7.5, z) + step(20.5, z) + step(33.5, z) + step(46.5, z) + step(59.5, z); if (j < 0.) return c; return screen(c, texture(uBeam, vec3(here() / vec2(1600., 900.), j)).rgb); }`

// ---- the floor: shaded and sunlit versions of every pixel, so shadows can choose between them ----
export const FLOOR = HEAD + COMMON + SUN + HALL + LIGHTING + `
uniform sampler2D uHall, uA; uniform vec3 uGild; uniform float uGleam, uDamp, uDusk, uMist; uniform vec4 uWet; layout(location = 0) out vec4 shade; layout(location = 1) out vec4 lit;
vec3 four(float t){ vec3 a = vec3(.961,.918,.816), b = vec3(.984,.918,.769), c = vec3(.969,.863,.651), d = vec3(.933,.773,.514); return t < .3 ? mix(a, b, t / .3) : t < .7 ? mix(b, c, (t - .3) / .4) : mix(c, d, (t - .7) / .3); }
void main(){
  vec2 P = here(), uv = P / vec2(1600., 900.); vec4 a = texture(uA, uv); vec2 at = gl_FragCoord.xy / vec2(textureSize(uHall, 0)); vec3 col = textureLod(uHall, at, 0.).rgb; if (P.y > 842.) a.r = 0.; shade = vec4(col, a.r); lit = vec4(0.);
  if (a.r < .004) { shade.rgb = beams(col, 99.); return; }
  vec3 dir = sight(P); vec3 p = EYE + dir * (-EYE.y / dir.y);
  // the lit hall upside down in the polish, drawn out towards us
  vec3 up = vec3(dir.x, -dir.y, 1.), n; float t = inside(p, up, n), k = 0.; vec3 q = p + up * t, sum = vec3(0.);
  for (int i = 0; i < 12; i++) { float v = float(i) - 5.5, w = exp(-v * v * .055); vec2 s = V + vec2(q.x - EYE.x, EYE.y - q.y) * F / max(q.z, 4.) + vec2((hash(P + float(i)) - .5) * 3., (v + hash(P.yx + float(i) * 3.) - .5) * 5.); s = (s - uView.xy) / uView.z; s.y = uView.w - s.y; sum += textureLod(uHall, s / vec2(textureSize(uHall, 0)), 2.).rgb * w; k += w; }
  // by day the windows lie in the stone too, but only as long soft streaks: each slab is polished a little differently
  if (uDay > .02) { vec2 slab = floor(p.xz / 1.6); float off = (hash(slab + 7.) - .5), g = 0.; vec3 far = vec3(0.); vec2 m = V + vec2(q.x - EYE.x, EYE.y - q.y) * F / max(q.z, 4.) + vec2(off * 3., (hash(slab + 3.) - .5) * 7.);
    for (int i = 0; i < 18; i++) { float v = (float(i) + hash(P + float(i))) / 18. * 2. - 1., w = 1. - v * v; vec2 s = m + vec2((hash(P.yx + float(i)) - .5) * 7., v * mix(26., 95., sat((P.y - 470.) / 330.))); s = (s - uView.xy) / uView.z; s.y = uView.w - s.y; far += textureLod(uHall, s / vec2(textureSize(uHall, 0)), 2.5).rgb * w; g += w; }
    far /= g; float l = lum(far); col = mix(col, screen(col, far * mix(vec3(.72, .86, .84), vec3(1.12, .72, .42), uDusk)), max(uDay * (1. - .5 * uGleam), 1.7 * uDusk) * smoothstep(mix(.42, .3, uDusk), mix(.86, .7, uDusk), l) * (1.05 + .22 * off) * (.2 + .5 * pow(1. - sat(-dir.y / length(dir)), 2.6))); }
  // where the mops have been: darker stone and a truer mirror, with a ragged edge
  vec2 e = abs(p.xz - uWet.xy) / uWet.zw; float ragged = .06 * (sin(p.x * 3.1 + p.z * 1.3) + sin(p.x * 1.7 - p.z * 4.3)), damp = uDamp * smoothstep(1., .9, max(e.x, e.y) + ragged); col *= 1. - .28 * damp;
  sum /= k; float gleam = (1. + 1.5 * damp) * uGleam * (.2 + .5 * pow(1. - sat(-dir.y / length(dir)), 3.)); col = screen(col, max(sum - .06, 0.) * gleam);
  // every lamp on the walls stands on its head in the polish, drawn out into a streak and broken a little from slab to slab
  if (uLamps.x > .01) { vec2 slab = floor(p.xz / 1.6); float g = 0.; for (int i = 0; i < 4; i++) for (float s = -1.; s < 2.; s += 2.) { vec2 d = P - V - vec2(s * 17.7 - EYE.x, 9.4 + EYE.y) * F / SZ[i]; d.x += (hash(slab) - .5) * 7.; float w = 300. / SZ[i]; g += exp(-d.x * d.x / (w * w)) * (d.y > 0. ? exp(-d.y / 95.) : exp(d.y / 60.)) + .3 * exp(-d.x * d.x / (w * w * 14.)) * exp(-abs(d.y) / 80.); }
    col = screen(col, mix(vec3(1., .74, .4), vec3(1., .62, .22), uDusk) * g * uLamps.x * (.34 + .14 * hash(slab + 11.)) * (1. - .35 * uGleam) * (1. + damp)); }
  vec3 ink = vec3(9., 36., 44.) / 255.; col = mix(col, ink * mix(.35, 1., uDay), a.g); col = mix(col, uHaze, uMist * .8 * sat((p.z - 12.) / 62.)); shade.rgb = mix(shade.rgb, col, a.r);
  float t0 = (sign(uSunDir.x) * HW - p.x) / uSunDir.x, z = p.z + uSunDir.z * t0, y = uSunDir.y * t0; vec2 w = vec2(fwidth(z), fwidth(y)) * .7; float on = sunAt(p, max(.035, max(w.x, w.y) * .8));
  vec3 s = four(sat((P.y - 439.8) / 460.2)) * uGild; s = mix(s, vec3(.275, .36, .33) * uGild, .3 * bars(vec2(z - bay(z), y), w) * step(.001, uSun.x)); s = mix(s, ink, a.g); lit = vec4(s, on * a.r); }`

// ---- shafts of light ----
export const BEAMV = HEAD + PLAIN + `in vec2 aP; out vec2 vP; void main(){ vP = aP; gl_Position = vec4(aP.x / 800. - 1., aP.y / 450. - 1., 0., 1.); }`
export const BEAMF = HEAD + `in vec2 vP; uniform vec4 uAxis; uniform vec4 uStops[3]; uniform float uMid; out vec4 o; void main(){ vec2 d = uAxis.zw - uAxis.xy; float t = clamp(dot(vP - uAxis.xy, d) / dot(d, d), 0., 1.); vec4 c = t < uMid ? mix(uStops[0], uStops[1], t / uMid) : mix(uStops[1], uStops[2], (t - uMid) / (1. - uMid)); o = vec4(c.rgb * c.a, 1.); }`

// ---- bodies: each part is the outline round a few balls ----
export const BODYV = HEAD + PLAIN + SUN + LIGHTING.replace(/\nvec3 beams.*/, '') + `
layout(location = 0) in uint aBalls; layout(location = 1) in vec4 aCol; layout(location = 2) in vec4 aNor; layout(location = 3) in vec2 aMore; layout(location = 4) in vec4 aLamp;
uniform sampler2D uBalls; uniform int uMode; uniform vec2 uRim; uniform vec2 uPix; uniform float uCast, uSides, uMist;
out float vT; out float vW; out vec4 vShine; flat out vec3 vCol; flat out vec3 vWarm; flat out vec3 vDeep; flat out int vKind; flat out vec4 vLamp; flat out vec3 vN; flat out float vFog;
void main(){
  int start = int(aBalls & 0xfffffu), count = int(aBalls >> 20u), kind = int(aCol.a * 255. + .5); vKind = kind; vCol = aCol.rgb; vN = aNor.xyz * 2. - 1.; vLamp = aLamp; vT = vW = 0.; vShine = vec4(0.); vec3 at = vec3(0.); float far = aMore.y;
  vFog = sat((far - 14.) / 95.) * mix(.24, .1, smoothstep(46., 54., far)) + uMist * .75 * sat((far - 12.) / 62.); if (uMode != 1 && kind != 3 && kind != 1) { vFog *= mix(.6, 1., uDay); vCol = mix(vCol, uHaze, vFog); if (uMode == 2) vCol = mix(vCol, vec3(.043, .141, .173), .3); vWarm = warm(vCol); vDeep = deep(vCol); }
  bool raised = aLamp.z > .995; float low = 1. - aLamp.z; if ((uMode > 0 && kind == 1) || (uMode > 0 && raised) || (uMode == 0 && kind == 4)) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float a = float(gl_VertexID) / uSides * 6.2831853, best = -1e9, lo = 1e9, hi = -1e9; vec2 d = vec2(cos(a), sin(a)), P = vec2(0.), e = normalize(mix(vec2(aLamp.y * 2. - 1. + .001, -.35), uRim, uDay));
  // A long shadow is drawn from directions that lie closest together across it. Were they even, a corner would slip between two of them, and be there again in the next moment.
  if (uMode == 1) { vec3 s = texelFetch(uBalls, ivec2(start & 1023, start >> 10), 0).xyz; vec2 lean = uCast > .5 ? -uSunDir.xz / max(uSunDir.y, .03) : vec2((1. - aLamp.y * 2.) * 1.1, .22); vec2 u = vec2(lean.x - (s.x - EYE.x) / max(s.z, 1.) * lean.y, -EYE.y / max(s.z, 1.) * lean.y); float l = length(u); if (l > .01) { u /= l; d = normalize(u * d.x / max(1., 1.4 * l) + vec2(-u.y, u.x) * d.y); } }
  for (int i = 0; i < count; i++) {
    vec4 s = texelFetch(uBalls, ivec2((start + i) & 1023, (start + i) >> 10), 0); vec3 p = s.xyz;
    if (uMode == 1) { float up = max(p.y, 0.) * low; if (uCast > .5) p -= uSunDir * (up / max(uSunDir.y, .03)); else p += vec3((1. - aLamp.y * 2.) * 1.1, 0., .22) * up; p.y = 0.; } else if (uMode == 2) p.y = -max(p.y, 0.) * low;
    float z = max(p.z - EYE.z, .6), k = F / z, R = s.w * k, h; vec2 q = V + vec2(p.x - EYE.x, EYE.y - p.y) * k;
    h = dot(q, d) + R; if (h > best) { best = h; P = q + d * R; at = s.xyz; }
    h = dot(q, e); lo = min(lo, h - R); hi = max(hi, h + R); }
  if (kind == 1) P += d * aMore.x; vW = hi - lo; vT = (dot(P, e) - lo) / max(vW, .001);
  if (uMode == 0) { if (uDay > 0. && kind != 1) vShine.w = sunAt(at, .12); vec4 step4 = smoothstep(vec4(19., 32., 45., 58.), vec4(22., 35., 48., 61.), vec4(far)); float j = dot(step4, vec4(1.)), k = floor(min(j, 3.)); vShine.rgb = mix(textureLod(uBeam, vec3(P / vec2(1600., 900.), k), 0.).rgb, textureLod(uBeam, vec3(P / vec2(1600., 900.), k + 1.), 0.).rgb, j - k); }  // walking from one shaft into the next takes a few steps
  vec2 c = (P - uView.xy) / uView.z; gl_Position = vec4(c.x / uPix.x * 2. - 1., 1. - c.y / uPix.y * 2., 0., 1.); }`
const bodyf = gated => HEAD + COMMON + `
in float vT; in float vW; in vec4 vShine; flat in vec3 vCol; flat in vec3 vWarm; flat in vec3 vDeep; flat in int vKind; flat in vec4 vLamp; flat in vec3 vN; flat in float vFog;
uniform int uMode; uniform float uDay; uniform vec3 uHigh, uTint; uniform vec2 uRim; uniform sampler2D uClip; uniform float uClipped; uniform vec4 uGates[9]; out vec4 o;
vec3 three(float t, float a, float b, vec3 x, vec3 y, vec3 z){ return t < a ? mix(x, y, sat(t / a)) : mix(y, z, sat((t - a) / (b - a))); }
void main(){
  if (uMode == 1) { o = vec4(1.); return; }
  float cut = 1.;` + (gated ? `
  if (uClipped > .5) { cut = texture(uClip, here() / vec2(1600., 900.)).r; if (cut < .02) discard; }
  int gate = int(vLamp.w * 255. + .5); if (gate > 0) { vec2 P = here(); vec4 g = uGates[gate]; if (gate < 6) { if (P.x < g.x || P.x > g.z || P.y < g.y || P.y > g.w) discard; } else { vec3 dir = vec3((P - V) / F * vec2(1., -1.), 1.); dir *= (18.5 - EYE.x) / dir.x; if (dir.z < g.x || dir.z > g.y || EYE.y + dir.y > g.w) discard; } }` : '') + `
  if (vKind == 1) { o = vec4(screen(mix(mix(vec3(.05, .055, .05), vec3(.13, .215, .235), uDay), vec3(.788, .769, .651) * mix(.3, 1., uDay), vFog * 1.6), vShine.rgb), 1.); return; }
  if (vKind == 3) { o = vec4(vCol, 1.) * cut; return; }  // paint that ignores the light: clock hands
  vec3 c = vCol, ink = vec3(.043, .141, .173), k = vec3(0.), day = c, sun = c; float s = vShine.w;
  if (uMode == 2) { o = vec4(mix(mix(vDeep, vWarm, vLamp.x * .8), c, uDay), 1.); return; }
  if (vKind == 2) { float l = dot(vN, vec3(uRim * vec2(.8, 0.), 0.)) + vN.y * .45; sun = l > 0. ? mix(c, vec3(1., .941, .8), l * .8) : mix(c, ink, .45); day = l > 0. ? mix(c, vec3(.435, .604, .573), l * .35) : mix(c, ink, .3);
    float w = vN.x * (vLamp.y * 2. - 1.) * .7 + vN.y * .6; k = mix(vDeep, vWarm * (.72 + .5 * max(w, -.6)), vLamp.x); o = vec4(screen(mix(k, mix(day, sun, s) * uTint, uDay), vShine.rgb), 1.) * cut; return; }
  if (uDay > 0.) {
    vec3 b = mix(c, vec3(.059, .196, .231), .24 * (1. - vFog)), hi = mix(mix(c, uHigh, .72), vec3(1.), .1), mid = mix(c, vec3(.941, .773, .51), .2), lo = mix(c, ink, .38);
    if (vW < 2.2) { sun = mix(mid, hi, .45); day = b; }
    else { sun = vT < .38 ? lo : vT < .66 ? mix(lo, mid, (vT - .38) / .28) : mix(mid, hi, sat((vT - .66) / .2)); day = three(vT, .6, 1., mix(b, vec3(.027, .086, .11), .35), b, mix(b, vec3(.616, .741, .69), .36)); } }
  // by lamplight cloth keeps its colour, and the side towards the lamps has a bright warm edge; a fainter one comes from across the hall
  if (uDay < 1.) {
    float t = vW < 2.2 ? .62 : vT, I = .3 + .7 * vLamp.x; vec3 cloth = mix(vWarm, c * vec3(1.36, 1.12, .82) + vec3(.05, .036, .022), .56);
    vec3 lamp = three(t, .5, 1., mix(cloth * .62, ink, .16), cloth * 1.06, cloth * 1.3 + vec3(.1, .07, .03)), dark = mix(vDeep, c * vec3(.4, .5, .5), .5) * mix(.95, 1.5, t); k = mix(dark, lamp, I);
    float edge = min(.34, 2.2 / max(vW, 1.)); k = screen(k, vec3(1., .74, .4) * (.62 * I * smoothstep(1. - edge, 1., t) + .2 * smoothstep(edge * .8, 0., t) * step(2.2, vW))); }
  o = vec4(screen(mix(k, mix(day * uTint, sun, s), uDay), vShine.rgb), 1.) * cut; }
`
export const BODYF = bodyf(false), GATEDF = bodyf(true)

// ---- soft round spots: the dimness under feet, the glow round lamps ----
export const SPOTV = HEAD + PLAIN + `layout(location = 0) in vec4 aBox; layout(location = 1) in vec4 aCol; uniform vec2 uPix; out vec2 vQ; out vec4 vC; void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vQ = q; vC = aCol; vec2 c = (aBox.xy + q * aBox.zw - uView.xy) / uView.z; gl_Position = vec4(c.x / uPix.x * 2. - 1., 1. - c.y / uPix.y * 2., 0., 1.); }`
export const SPOTF = HEAD + `in vec2 vQ; in vec4 vC; uniform float uHard; out vec4 o; void main(){ float r = length(vQ), a = mix(pow(max(1. - r, 0.), 1.6), smoothstep(1., .8, r), uHard); o = vec4(vC.rgb * vC.a * a, vC.a * a); }`

// ---- painted pieces that stand among the people: the kiosk in two halves, the rail ----
export const PIECEV = HEAD + PLAIN + `uniform vec4 uBox; uniform vec2 uPix; out vec2 vQ; void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vQ = q; vec2 c = (uBox.xy + q * uBox.zw - uView.xy) / uView.z; gl_Position = vec4(c.x / uPix.x * 2. - 1., 1. - c.y / uPix.y * 2., 0., 1.); }`
export const PIECEF = HEAD + COMMON + LIGHTING + `
in vec2 vQ; uniform sampler2D uTex; uniform vec3 uMix; uniform vec4 uCell; uniform vec4 uLamp; uniform float uZ, uFlip, uFade; out vec4 o;  // uCell: columns, rows, row, 1 if it has a dial; uLamp: glow at the top, middle, foot, dial
vec4 col(float i){ return texture(uTex, vec2((i + vQ.x) / uCell.x, (uCell.z + (uFlip > .5 ? 1. - vQ.y : vQ.y)) / uCell.y)); }
void main(){
  vec4 m; float dial = 0.; vec4 c = uCell.x > 1.5 ? col(2.) : col(0.); if (uCell.x > 1.5) { m = col(0.) * uMix.x + col(1.) * uMix.y + c * uMix.z; dial = uCell.w * col(3.).r; } else m = c;
  if (m.a < .004) discard; vec3 p = m.rgb / m.a, q = c.rgb / max(c.a, .01); float y = vQ.y, I = y < .5 ? mix(uLamp.x, uLamp.y, y * 2.) : mix(uLamp.y, uLamp.z, y * 2. - 1.);
  vec3 k = mix(mix(deep(q), warm(q), sat(I)), vec3(1., .93, .72), dial * uLamp.w); vec3 r = mix(k, p * uTint, uDay); if (uZ < 90.) r = beams(r, uZ); o = vec4(r, 1.) * m.a * uFade * (1. - .85 * dial * uFlip * uDay); }`

// ---- each frame, once over the whole picture: the hall, shadows and reflections on its floor, the people, the glow of the lamps,
// then the vignette, the poster's hard contrast and the grain of the airbrush ----
export const SCENE = HEAD + COMMON + SUN + LIGHTING + `
uniform sampler2D uShade, uLit, uNext, uShadow, uMirror, uPeople, uGlow, uGrain; uniform float uCast, uStep; uniform vec2 uPix; uniform vec4 uAtFloor, uAtPeople; uniform sampler2D uPanes; uniform vec4 uFall; uniform vec2 uFlash; out vec4 o;
vec2 on(vec4 at, vec2 P){ vec2 q = (P - at.xy) / at.zw; return vec2(q.x, 1. - q.y); }
// Rain and snow outside, and water running down the glass. uFall: rain, snow, how wet the glass is, seconds.
vec3 outside(vec3 c, vec2 P){
  vec4 b = texture(uPanes, P / vec2(1600., 900.)); float g = sat(b.r + b.g + b.b); if (g < .03) return c;
  vec2 dir = vec2(P.x - V.x, V.y - P.y) / F, q; float z; if (b.b > .4) { z = END; q = EYE.xy + dir * z; } else { z = ((b.r > b.g ? -HW : HW) - EYE.x) / dir.x; q = vec2(z, EYE.y + dir.y * z); }
  float light = mix(.62, 1., uDay), t = uFall.w, px = z / F; vec3 k = c;
  if (uFall.z > 0.) { // slow drops, each running down its own crooked way and leaving a trail
    vec2 w = vec2(q.x * 4.2 + .22 * sin(q.y * 2.3 + floor(q.x * 4.2) * 1.7) + .1 * sin(q.y * 6.1), q.y); float id = floor(w.x), h = hash(vec2(id, 3.)), run = fract(q.y * (.09 + .07 * h) + t * (.035 + .06 * hash(vec2(id, 9.))) * step(.3, h) + h * 7.), x = abs(fract(w.x) - .5), thin = max(.1, px * 4.2);
    float trail = smoothstep(.16 + thin, .02, x) * smoothstep(.75, .02, run) * step(.25, h); k = mix(k, k * .72 + vec3(.1, .13, .13) * light, uFall.z * .75 * trail); k += uFall.z * .3 * light * smoothstep(.2 + thin, .0, x) * smoothstep(.035 + px * .2, .0, run) * step(.25, h); k *= 1. - .1 * uFall.z * hash(floor(q * vec2(5., 7.))); }
  if (uFall.x > 0.) for (float i = 0.; i < 2.; i++) { float n = 2.6 + 2.2 * i; vec2 w = vec2(q.x * n + q.y * .16 * n, q.y * (.32 + .1 * i) + t * (3.4 + i)); float id = floor(w.x), h = hash(vec2(id, 21. + i)); w.y += h * 9.; float on = step(hash(vec2(id, floor(w.y) + i * 40.)), .2 + .65 * uFall.x), f = fract(w.y), x = abs(fract(w.x) - .5); k = mix(k, k * .8 + vec3(.24, .27, .26) * light, on * smoothstep(.28, .0, x) * smoothstep(.0, .5, f) * smoothstep(1., .8, f) * (.34 + .3 * uFall.x)); }
  if (uFall.y > 0.) for (float i = 0.; i < 3.; i++) { float n = 1.1 + .75 * i; vec2 w = vec2(q.x * n + .3 * sin(q.y * .8 + t * .5 + i * 2.), q.y * n + t * (1.5 + .5 * i)); vec2 id = floor(w); float h = hash(id + i * 31.); vec2 f = fract(w) - .5 - .28 * vec2(sin(h * 40. + t), cos(h * 90.)); k = mix(k, vec3(.97, .98, .96) * mix(.35, 1., uDay), step(h, .22 + .6 * uFall.y) * smoothstep(.15 + px * n, .05, length(f)) * .85); }
  k = mix(k, vec3(.9, .96, 1.), uFlash.x * .9); return mix(c, k, g); }
void main(){
  vec2 P = here(), at = gl_FragCoord.xy / uPix; vec4 q = P.y > uAtPeople.y && P.y < uAtPeople.y + uAtPeople.w ? texture(uPeople, on(uAtPeople, P)) : vec4(0.); vec3 c = q.rgb;
  if (q.a < 1.) { // nothing behind somebody needs painting
  vec4 a = texture(uShade, at); c = a.rgb;
  if (a.a > .004) {
    vec4 b = mix(texture(uLit, at), texture(uNext, at), uStep); vec2 f = on(uAtFloor, P); vec2 near = .55 / vec2(textureSize(uShadow, 0)); vec4 s = .25 * (texture(uShadow, f + near) + texture(uShadow, f - near) + texture(uShadow, f + near * vec2(1., -1.)) + texture(uShadow, f - near * vec2(1., -1.))); float dim = s.g * mix(.55, .3, uDay); c = mix(c, vec3(.027, .086, .11) * mix(.4, 1., uDay), dim * a.a);
    vec3 l = mix(b.rgb, vec3(.027, .086, .11), s.g * .3); vec4 w = P.y < 634. ? mix(vec4(88., 112., 100., 184.), vec4(45., 82., 84., 219.), sat((P.y - 460.) / 174.)) : mix(vec4(45., 82., 84., 219.), vec4(24., 62., 68., 235.), sat((P.y - 634.) / 266.)); w /= 255.;
    c = mix(c, mix(l, w.rgb, s.r * w.a), b.a); c *= 1. - .42 * s.r * (1. - uDay) * (1. - uCast) * a.a;
    vec2 px = 1.6 / uAtFloor.zw; vec4 m = texture(uMirror, f) * .28; m += (texture(uMirror, f + px * vec2(1., .4)) + texture(uMirror, f - px * vec2(1., .4)) + texture(uMirror, f + px * vec2(-.4, 1.4)) + texture(uMirror, f - px * vec2(-.4, 1.4))) * .18;
    float k = (.1 + .24 * (1. - b.a)) * mix(1.25, 1., uDay) * a.a; c = c * (1. - m.a * k) + m.rgb * k; c = beams(c, 99.); }
  if (uFall.x + uFall.y + uFall.z > .004) c = outside(c, P); if (uFlash.x > .01) { // lightning: the hall jumps out of the dark, and the windows lie on the floor for an instant
    c = screen(c, vec3(.17, .23, .27) * uFlash.x); if (a.a > .004) { float z = F * EYE.y / max(P.y - V.y, 1.), x = EYE.x + (P.x - V.x) * z / F, t = (HW - uFlash.y * x) / .8, w = z + .3 * t; c = mix(c, vec3(.86, .94, .98), .72 * uFlash.x * a.a * arch(vec2(w - bay(w), .46 * t), .25) * (1. - .6 * texture(uShadow, on(uAtFloor, P)).g)); } }
  c = c * (1. - q.a) + q.rgb; }
  c = screen(c, texture(uGlow, at).rgb);
  float r = length(P - vec2(760., 470.)) / 1080.; c = mix(c, vec3(5., 16., 22.) / 255., .66 * sat((r - .55) / .45));
  c = mix(c, c * c * (3. - 2. * c), mix(.62, .85, uDay)); vec2 g = texture(uGrain, P * 1.5 / 512.).rg; float l = lum(c);
  c += ((g.r - .5) * 2. * (7. + 44. * l * (1. - l)) * mix(.8, 1., uDay) + (g.g > .98 ? 15. : g.g < .02 ? -17. : 0.)) / 255.; o = vec4(c, 1.); }`
