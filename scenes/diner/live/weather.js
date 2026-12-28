// What the air is full of: leaves and scraps on the wind, breath on a cold night, exhaust and smoke. Everything here is worked out afresh from the clock, so a leaf is always where its gust has got it to.
import { head, camera, noise, tones } from './glsl.js'
import { wind, leafage, washedAt } from '../story/sky.js'
import { ground, ease } from '../story/walk.js'
import { Dw, TH } from './lamps.js'
const { sin, cos, floor, min, max, abs, PI, exp } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x))
const at = (a, b, c) => { let x = Math.imul(a + 374761393 | 0, 668265263) ^ Math.imul(b + 1274126177 | 0, 2246822519) ^ Math.imul(c * 97 + 13 | 0, 3266489917); x = Math.imul(x ^ x >>> 15, 2246822519); x = Math.imul(x ^ x >>> 13, 3266489917); return ((x ^ x >>> 16) >>> 0) / 4294967296 }
const MOST = 160, WIDE = 12
const s2l = v => ((v + .055) / 1.055) ** 2.4, tint = h => [1, 3, 5].map(i => s2l(parseInt(h.slice(i, i + 2), 16) / 255)), LEAVES = ['#a87430', '#8a4a26', '#74442a', '#b48c3c', '#866032', '#94402a', '#6a5230', '#a8844a'].map(tint), PAPER = tint('#d8d0b8')

const seat = `layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; layout(location=2) in vec4 a2; out vec2 vQ; flat out vec4 vA, vC; flat out float vDeep; uniform vec2 uSize; uniform float uFlip;
vec2 on(vec3 p) { float z = p.z - EYE.z; return vec2(800. + p.x * 1800. / z, 478. - (p.y - EYE.y) * 1800. / z); }
void lay(vec2 off) { float z = a0.z - EYE.z; vec2 p = (on(a0.xyz) + off * a0.w * 1800. / z) * uRes; gl_Position = vec4(((p - vec2(uOff)) / uSize * 2. - 1.) * vec2(1., uFlip), 0., 1.); vA = a1; vC = a2; vDeep = 1. - .5 / z; }
const vec2 Q[4] = vec2[4](vec2(-1.), vec2(1., -1.), vec2(-1., 1.), vec2(1.));`
// Leaves and paper go on after the brushwork, each a single dab: turned, foreshortened, and lit by where it is.
export const fleckV = head + camera + seat + `void main() { vQ = Q[gl_VertexID]; float c = cos(a1.x), s = sin(a1.x); vec2 q = vQ * vec2(1., a1.z > .5 ? .72 : .62) * vec2(1., a1.y); lay(vec2(c * q.x - s * q.y, s * q.x + c * q.y)); }`
export const fleckF = head + noise + tones + `uniform sampler2D uDepth; uniform vec2 uFit; in vec2 vQ; flat in vec4 vA, vC; flat in float vDeep; out vec4 o;
void main() { ivec2 f = ivec2(gl_FragCoord.xy * uFit); f.y = textureSize(uDepth, 0).y - 1 - f.y; if (texelFetch(uDepth, f, 0).r < vDeep - .0004) discard;
  vec2 q = vQ; float n = N1(q * 2.3 + vA.w * 40.), a; vec3 c = vC.rgb; if (vA.z > .5) { a = step(max(abs(q.x + .08 * n), abs(q.y - .08 * n)), .93); c *= 1. - .3 * step(.35, sin(q.y * 26.)) * step(abs(q.x), .75) - .15 * n; } else { a = step(abs(q.y) + .12 * n, (1. - q.x * q.x) * .95); c *= 1. + .35 * n - .3 * step(abs(q.y), .1); }
  if (a < .5) discard; o = vec4(srgb(fromLab(toLab(tone(c)))), vC.a); }`
// Breath and smoke are laid into the light, so the brush breaks them up with everything else.
export const puffV = head + camera + seat + `void main() { vQ = Q[gl_VertexID]; lay(vQ); }`
export const puffF = head + noise + `uniform sampler2D uDepth, uDue; in vec2 vQ; flat in vec4 vA, vC; flat in float vDeep; out vec4 o;
void main() { if (texelFetch(uDue, ivec2(gl_FragCoord.xy) / 32, 0).r < .5 || texelFetch(uDepth, ivec2(gl_FragCoord.xy), 0).r < vDeep) discard; float r = length(vQ), n = fbm(vQ * 1.6 + vA.y * 50. + vec2(0., vA.z)); float a = vC.a * smoothstep(1., .15, r + .55 * n); o = vec4(vC.rgb * a, a); }`

// The light a small thing gets, by where it is in the diner's measure.
// The window throws its light out over the sill, so close under the wall it is dark near the ground.
function lit(H, x, z, y = 1.6) { const spill = H.inside * (1 - .88 * H.day) * clamp((z - (1.55 - y) * .88) / .4 + .3) * exp(-(((z - 1.4) / 1.7) ** 2)) * clamp((x + 1.2) / 1.5) * clamp((8.8 - x) / 1.5), n = H.night; return [0, 1, 2].map(i => (H.top[i] * .8 + H.low[i] * .8 + .12) * H.day + H.sunC[i] * .28 + [.07, .1, .09][i] * n + [1.15, .82, .32][i] * spill) }

export function airs(gl, made, program) {
  const P = { fleck: program(fleckV, fleckF), puff: program(puffV, puffF) }, data = new Float32Array(MOST * WIDE), b = gl.createBuffer(), v = gl.createVertexArray(); made.buf.push(b); made.vao.push(v)
  gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, WIDE * 4, i * 16); gl.vertexAttribDivisor(i, 1) } gl.bindVertexArray(null)
  let n = 0; const put = (p, size, a, c, alpha) => { if (n < MOST) data.set([...p, size, ...a, ...c, alpha], n++ * WIDE) }
  const go = (prog, u) => { if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * WIDE); prog.set(u); gl.bindVertexArray(v); gl.enable(gl.BLEND); gl.blendFuncSeparate(prog === P.puff ? gl.ONE : gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); gl.bindVertexArray(null) }

  // ---- leaves. sec: seconds since the story began. FROM and TO are well past the edges of the picture.
  const FROM = 12.2, TO = -2.6, edge = (way, u) => way > 0 ? FROM + (TO - FROM) * u : TO + (FROM - TO) * u
  function leaves(sec, H, sky, still) {
    n = 0; const amount = sky.leaves, wetness = clamp((sky.wet ?? 0) * 1.2), snow = clamp((sky.lies ?? 0) * 3), leaf = (x, y, z, size, turn, squash, k, alpha = 1, paper = 0) => { const l = lit(H, x, z, y), c = paper ? PAPER : LEAVES[k % 8]; put(Dw(x, y, z), size, [turn, squash, paper, (k % 97) / 97], c.map((v, i) => v * l[i] * (.75 + .5 * ((k * 7) % 10) / 10)), alpha) }
    // on the wind
    if (!still) for (let i = 0; i < 46; i++) { const P = 9 + 10 * at(i, 0, 1), c = floor(sec / P + at(i, 1, 1) * 9), s = sec - (c - at(i, 1, 1) * 9) * P, w = wind(sec - s), paper = i === 0 ? 1 : 0; if (at(i, c, 2) > (paper ? .12 : amount) * (w.base * .7 + w.gust * 1.5) * (1 - .6 * wetness) * (1 - .8 * snow)) continue
      const long = min(P * .98, 9 / (.55 + 1.6 * w.now)), u = s / long; if (u >= 1) continue; const e = u + .035 * sin(u * 11 + i) * sin(PI * u), x = edge(w.way, e), z = .4 + 3.9 * at(i, c, 3) + .5 * sin(u * 5 + i), high = at(i, c, 4), hop = 5 + 9 * at(i, c, 5)
      const y = max(ground(x, z), z < 1.9 ? .16 : 0) + .04 + (high < .22 ? .7 + 1.7 * at(i, c, 6) + .5 * sin(u * 7 + i) : (.08 + .5 * at(i, c, 6)) * abs(sin(u * hop + i))); leaf(x, y, z, paper ? .17 : .05 + .032 * at(i, c, 7), s * (2 + 5 * at(i, c, 8)) * -w.way, .25 + .75 * abs(cos(s * (2 + 4 * at(i, c, 9)))), i * 5 + c, 1, paper) }
    // come to rest in the gutter, along the wall and against the steps, until another gust wants them
    if (snow < 1) for (let i = 0; i < 74; i++) { const P = 1300 + 2900 * at(i, 0, 11), o = at(i, 1, 11) * 7, c = floor(sec / P + o), s = sec - (c - o) * P, born = sec - s, day = floor(born / 86400); if (at(i, c, 12) > leafage(day) * .92) continue
      const where = at(i, c, 13), r = at(i, c, 14), q = at(i, c, 15), [rx, rz] = where < .5 ? [-1.2 + 11.6 * r, 1.99 + .16 * q * q] : where < .78 ? [r * 8.3, .05 + .2 * q * q] : where < .88 ? [6.4 - .25 * q, .05 + .9 * r] : [-1.2 + 11.6 * r, .35 + 1.5 * q]; if (where >= .5 && rx > 6.55 && rx < 7.9 && rz < 1.1) continue
      let gone = 0; if (rz > 1.9) for (const d of [day, day + 1]) { const w = washedAt(d, rx); if (w > born && sec > w) gone = 1 } if (gone) continue
      const w = wind(born), w2 = wind(born + P - 5), a = clamp(s / 4.2), b2 = still ? 0 : clamp((s - (P - 5)) / 4), y0 = ground(rx, rz) + .012, turn = at(i, c, 16) * 6.3, size = .046 + .03 * at(i, c, 17); if (still && s < 5) continue
      let x = rx, y = y0, t = turn, sq = .3 + .3 * at(i, c, 18), z = rz; if (a < 1) { const e = 1 - (1 - a) ** 2.2, x0 = edge(w.way, 0); x = x0 + (rx - x0) * e; y += .3 * (1 - a) * abs(sin(a * 13 + i)); t += (1 - a) * 9; sq = .3 + .6 * abs(cos(a * 9)) * (1 - a) + .2 * a; z = rz + .8 * (1 - e) * (at(i, c, 19) - .3) } else if (b2 > 0) { const e = b2 ** 1.9, x1 = edge(w2.way, 1); x = rx + (x1 - rx) * e; y += .35 * e * abs(sin(b2 * 15 + i)) + .1 * b2; t += b2 * 12; sq = .3 + .5 * abs(sin(b2 * 8)) } else if (!still) t += .16 * sky.wind.gust * sin(sec * 9 + i)
      leaf(x, y, z, size, t, sq, i * 3 + c, 1 - snow) }
  }

  // ---- breath, tobacco smoke, a cab's exhaust. people: as painted, with their joints
  function puffs(sec, H, sky, people, cab) {
    n = 0; const cold = clamp((8.5 - sky.warmth) / 9), blow = -(sky.wind.way * sky.wind.now), push = (p, d, x) => [p[0] - blow * d, p[1], p[2] + x]
    for (const q of people) { if (!q.joints || q.z > 15) continue; const j = q.joints, m = [0, 1, 2].map(i => j.H[i] - .07 * j.FH[1][i] + .13 * j.FH[2][i]), f = j.FH[2], s = q.frame.s, a = cos(q.yaw) * s, b = sin(q.yaw) * s, world = v => [q.x + a * v[0] + b * v[2], q.y + v[1] * s, q.z - b * v[0] + a * v[2]], id = q.salt ??= [...q.id].reduce((h, c) => h * 31 + c.charCodeAt(0) | 0, 7), pace = q.pace || 0, smokes = q.puff
      const blowOut = (age, long, big, alpha, c, k) => { const u = age / long; if (u <= 0 || u >= 1) return; const d = .05 + .3 * ease(u) * big, p = world([m[0] + f[0] * d - 0, m[1] + f[1] * d + .1 * u * u, m[2] + f[2] * d - pace * age * .8]); put(push(p, u * .5, 0), (.035 + .14 * u) * big, [0, k, sec * .25, 0], c, alpha * min(1, u * 9) * (1 - u) ** 1.4) }
      if (!q.indoors && cold > .02 && !smokes) { const P = pace > .3 ? 2.3 + at(id, 1, 1) * .6 : 3.4 + at(id, 1, 1), t = sec / P + at(id, 2, 1), c = floor(t), s = (t - c) * P, l = lit(H, q.dx ?? 4, q.dz ?? 1); for (let k = 0; k < 3; k++) blowOut(s - k * .17, 1.25, 1 - .12 * k, cold * .66, l.map((v, i) => v * .8 + [.06, .08, .085][i]), at(id, c, k)) }
      if (smokes) { const l = q.indoors ? [.62 * H.inside, .5 * H.inside, .3 * H.inside].map((v, i) => v + .1 * H.low[i] * H.day) : lit(H, q.dx ?? 4, q.dz ?? 1); for (let k = 0; k < 4; k++) blowOut(smokes.age - k * .2, 2.6, 1.5 - .1 * k, .5, l.map(v => v * .6 + .03), at(id, smokes.n, k)) } }
    if (cab && cab.idles) for (let k = 0; k < 7; k++) { const t = sec / 2.4 + k / 7, c = floor(t), u = t - c, l = [.09, .1, .09].map((v, i) => v * H.night + (H.top[i] + H.low[i]) * .3 * H.day + .08 * cab.idles), a = sin(cab.yaw), b = cos(cab.yaw), x = .55 + .2 * at(k, c, 1), p = [cab.x + b * x - a * (2.6 + u * .5), .35 + .75 * u, cab.z - a * x - b * (2.6 + u * .5)]; put(push(p, u * 2.5, 0), .14 + .5 * u, [0, at(k, c, 2), sec * .2, 0], l, cab.idles * (.12 + .4 * cold) * min(1, u * 6) * (1 - u) ** 1.3) }
    if (cab && cab.sick > .01) for (let k = 0; k < 9; k++) { const t = sec / 1.7 + k / 9, c = floor(t), u = t - c, a = sin(cab.yaw), b = cos(cab.yaw), x = .7 * (at(k, c, 1) - .5), p = [cab.x + b * x + a * 1.6, 1.05 + 1.3 * u, cab.z - a * x + b * 1.6]; put(push(p, u * 1.6, 0), .12 + .42 * u, [0, at(k, c, 2), sec * .3, 0], [.2, .22, .2].map((v, i) => v + H.low[i] * .4 * H.day), cab.sick * .6 * min(1, u * 6) * (1 - u) ** 1.2) }
  }
  return { leaves, puffs, drawLeaves: u => go(P.fleck, u), drawPuffs: u => go(P.puff, u), P,
    // where the smoke is, for whoever keeps count of what must be painted again: f(x, y, z, size)
    each: f => { for (let i = 0; i < n; i++) f(data[i * WIDE], data[i * WIDE + 1], data[i * WIDE + 2], data[i * WIDE + 3]) } }
}
