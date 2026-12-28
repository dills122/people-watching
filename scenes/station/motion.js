// How people move. A Trip is one person's stay in the hall: walks and stops, each with exact times, from one hidden place to
// another. move() turns trips into bodies at an instant: where, which way they face, how their limbs are, and who steps round whom.
// Nothing is remembered between instants, so any moment can be asked for on its own.
import { DOORS, KIOSK, PI, TAU, clamp, lerp, rng, smooth } from './view.js'
import { PLACES, along, height, hidden, way } from './ways.js'

// a repeatable number from any mix of words and numbers
export const mixed = (...n) => { let h = 2166136261; for (const v of n) { const s = typeof v === 'string' ? v : null; if (s) for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); else h = Math.imul(h ^ (v | 0) + 0x9e3779b9, 0x45d9f3b); h ^= h >>> 15 } h = Math.imul(h ^ h >>> 16, 0x2c1b3c6d); return (h ^ h >>> 13) >>> 0 }
const RAMP = 0.7, wrap = d => Math.atan2(Math.sin(d), Math.cos(d)), turn = (a, b, k) => a + wrap(b - a) * k

export class Trip {
  constructor(id, look, o = {}) { this.id = id; this.look = look; this.v = 1.35; this.cL = this.cR = null; this.legs = []; this.legs.owner = this; this.member = 0; this.group = id; Object.assign(this, o); this.seed ??= mixed(id); this.r = rng(this.seed); this.phase = this.r(); this.per = 8 + this.r() * 7 }
  // When they come and when they are gone. `ready` keeps both, once nothing more will be added.
  get from() { return this.span ? this.span[0] : this.legs[0].t0 }
  get to() { return this.span ? this.span[1] : this.legs[this.legs.length - 1].t1 }
  ready() { this.runs = this.legs.some(l => l.walk && l.v > 2.4); this.span = [this.legs[0].t0, this.legs[this.legs.length - 1].t1]; return this }
  at(place, time = null) { this.here = place; this.t = time; return this }
  // Walk somewhere. `by`: be there at this time (the stop before is stretched or cut to fit). What they carry can change on the way.
  go(place, { by, v = this.v, via, along: line, ...more } = {}) {
    line ??= way(this.here, place, this.r, via); const last = this.legs.at(-1), soft0 = !!last || Array.isArray(this.here), soft1 = Array.isArray(place), lasts = line.length / v + (soft0 ? RAMP / 2 : 0) + (soft1 ? RAMP / 2 : 0)
    let t0 = this.t; if (by !== undefined) t0 = Math.max(last ? last.t0 + 1 : -1e9, by - lasts); if (last) last.t1 = t0
    this.legs.push({ walk: true, line, v, soft0, soft1, t0, t1: t0 + lasts, ...more }); this.t = t0 + lasts; this.here = place; return this
  }
  // Stop here. x, z: a seat or a spot a step away from where the walk ended. dir or face: which way, or at what.
  stay(act, { until, lasts = 0, x = this.here[0], z = this.here[1], dir, face, ...more } = {}) {
    const t0 = this.t, t1 = Math.max(t0 + 0.5, until ?? t0 + lasts); dir ??= face ? Math.atan2(face[0] - x, face[1] - z) : PI
    this.legs.push({ act, t0, t1, x, z, hx: this.here[0], hz: this.here[1], dir, face, ...more }); this.t = t1; return this
  }
  // Somebody who keeps this one company the whole way, `side` metres to their right and `back` metres behind.
  with(id, look, o = {}) { const q = new Trip(id, look, { v: this.v, side: 0.62, back: 0.05, group: this.group, member: 1, ...o }); q.legs = this.legs; return q }
}

// ---- where the plan puts someone, before anybody steps aside ----
function progress(l, t) { const s = t - l.t0, u = l.t1 - t; if (l.soft1 && u < RAMP) return l.line.length - l.v * u * u / (2 * RAMP); if (l.soft0) return s < RAMP ? l.v * s * s / (2 * RAMP) : l.v * (s - RAMP / 2); return l.v * s }
const pace = (l, t) => { const s = t - l.t0, u = l.t1 - t; return Math.min(1, l.soft0 ? s / RAMP : 1, l.soft1 ? u / RAMP : 1) }
const tmp = [0, 0, 0, 0], swung = [0, 0, 0, 0], PUSH = { side: 0, back: -2.08, legs: null }
function legAt(p, t) { const L = p.legs; let i = p.i ?? 0; if (!(L[i] && t >= L[i].t0 && t < L[i].t1)) { i = 0; while (i < L.length - 1 && t >= L[i].t1) i++; p.i = i } return i }
const first = l => l.line?.D[0] ?? l.dir ?? 0, final = l => l.line?.D.at(-1) ?? l.dir ?? 0
// While the one they keep company with stands still, a companion walks round to where they will be needed next, at an ordinary pace.
// out: which way the pair is turned, metres walked so far, speed, how far along (0 to 1)
const onto = (p, b) => { if (!(p.back < 0)) return first(b); if (b.onto === undefined) { along(b.line, -p.back, tmp); b.onto = Math.atan2(tmp[0] - b.line.X[0], tmp[1] - b.line.Z[0]) } return b.onto }   // a trolley is turned towards where it will be two metres on
function swing(p, i, t, out) {
  const l = p.legs[i]; let n = i - 1; while (n > 0 && !p.legs[n].walk) n--; const a = p.legs[n], b = p.legs[i + 1], d = a?.walk ? final(a) : b?.walk ? onto(p, b) : 0; out[0] = d; out[1] = out[2] = out[3] = 0
  if (b?.walk) { const arc = wrap(onto(p, b) - d), R = Math.hypot(p.side ?? 0, p.back ?? 0), T = Math.min(l.t1 - l.t0, Math.max(1.6, R * Math.abs(arc) / 0.8)), u = clamp((T - l.t1 + t) / T), k = u * u * (3 - 2 * u); out[0] = d + arc * k; out[1] = R * Math.abs(arc) * k; out[2] = R * Math.abs(arc) * 6 * u * (1 - u) / T; out[3] = u } return out }
// Whoever sets off from a spot of their own walks along with the others from where they stood, and closes up on the way: the further off, the longer it takes.
function settling(l) { if (l.finds) return l.finds; const b = l.line.B[0], q = l.side ?? 0; l.gap = [l.from[0] - l.line.X[0] - Math.cos(b) * q, l.from[1] - l.line.Z[0] + Math.sin(b) * q]; return l.finds = clamp(Math.hypot(...l.gap) * 4.2, 1.9, Math.max(1.9, (l.t1 - l.t0) * 0.7)) }
// out: x, z, heading, speed over the floor, calm heading
function plan(p, t, out) {
  const i = legAt(p, t), l = p.legs[i]
  if (l.walk) {
    const e = progress(l, t) - (p.back ?? 0), was = i > 0 && p.legs[i - 1].walk ? p.legs[i - 1].line : null, late = was && e < 0; along(late ? was : l.line, late ? was.length + e : e, tmp); let d = tmp[2]; const b = tmp[3]; let x = tmp[0], z = tmp[1]; const past = late ? 0 : e < 0 ? e : Math.max(0, e - l.line.length); if (past) { x += Math.sin(d) * past; z += Math.cos(d) * past }
    const side = (p.side ?? 0) + (l.side ?? 0); if (side) { const o = was ? turn(final(p.legs[i - 1]), b, smooth(0, 1.2, t - l.t0)) : b; x += Math.cos(o) * side; z -= Math.sin(o) * side }
    if (l.from) { const k = 1 - smooth(0, settling(l), t - l.t0); if (k > 0) { x += l.gap[0] * k; z += l.gap[1] * k } }
    if (p.back < 0 && t - l.t0 < 1.6 && i > 0 && !p.legs[i - 1].walk) { const a = onto(p, l), k = 1 - smooth(0, 1.6, t - l.t0); if (!l.slip) { along(l.line, -p.back, tmp); l.slip = [l.line.X[0] - Math.sin(a) * p.back - tmp[0], l.line.Z[0] - Math.cos(a) * p.back - tmp[1], a] } x += l.slip[0] * k; z += l.slip[1] * k; d = d + wrap(a - d) * k }
    out[0] = x; out[1] = z; out[2] = d; out[3] = l.v * pace(l, t) / (Math.abs(x) < 9.7 && z > 60 && z < 68.5 ? 1.5 : 1); out[4] = b; return i
  }
  let x = l.x, z = l.z; if (l.hx !== l.x || l.hz !== l.z) { const k = smooth(0.2, 1.9, t - l.t0) * smooth(0.1, 1.7, l.t1 - t); x = lerp(l.hx, x, k); z = lerp(l.hz, z, k) }
  let dir = l.dir; if (p.side || p.back) { const d = swing(p, i, t, swung)[0], s = p.side ?? 0, k = p.back ?? 0; x += Math.cos(d) * s - Math.sin(d) * k; z -= Math.sin(d) * s + Math.cos(d) * k; if (k < 0) dir = d
    if (k > 0.5 && i > 0 && p.legs[i - 1].walk && t - l.t0 < 1.7) { // the path may have ended in a curve: whoever came along behind makes up the difference in their last steps
      const w = (p.slips ??= [])[i] ??= (() => { const a = p.legs[i - 1], g = final(a); along(a.line, a.line.length - k, tmp); const b = tmp[3], o = s + (a.side ?? 0); return [tmp[0] + Math.cos(b) * o - l.hx - Math.cos(g) * s + Math.sin(g) * k, tmp[1] - Math.sin(b) * o - l.hz + Math.sin(g) * s + Math.cos(g) * k] })(), u = 1 - smooth(0, 1.7, t - l.t0); x += w[0] * u; z += w[1] * u } }
  out[0] = x; out[1] = z; out[2] = out[4] = dir; out[3] = 0; return i
}

// ---- limbs ----
const blank = () => ({ L: [0, 0], R: [0, 0], AL: [0, 0, 0, 0], AR: [0, 0, 0, 0], lean: 0, nod: 0, look: 0, sway: 0, twist: 0, shift: 0, spread: 0, seat: undefined, turn: 0 })
const set = (a, b) => { a[0] = b[0]; a[1] = b[1]; a[2] = b[2] ?? 0; a[3] = b[3] ?? 0 }
// thigh and knee for a foot `f` ahead of the hip and `v` below it
function limb(o, f, v) { const D = clamp(Math.sqrt(f * f + v * v), 0.12, 0.8595); o[0] = Math.atan2(f, v) + Math.acos(clamp((0.0172 + D * D) / (0.88 * D), -1, 1)); o[1] = PI - Math.acos(clamp((0.37 - D * D) / 0.3696, -1, 1)) }
const frac = x => x - Math.floor(x)
export const stride = (v, h, kid) => (0.56 + 0.56 * Math.min(v, 5)) * h * (kid ? 1.1 : 1)
// One step cycle. While a foot carries weight it moves back under the body exactly as fast as the body moves on, so it stays put on the floor.
function stepping(P, e, v, rate, h, kid, phase) {
  const running = v > 2.5, len = stride(v, h, kid) / h, duty = running ? 0.38 : 0.57, A = Math.min(duty * len / 2, 0.5) * lerp(0.25, 1, rate), H = Math.min(0.852, Math.sqrt(0.7396 - (A * 0.94) ** 2) + 0.012) - (running ? 0.05 : 0), c = e / (len * h) + phase
  const foot = (o, u) => { u = frac(u); if (u < duty) { limb(o, A - 2 * A * u / duty, H); return A - 2 * A * u / duty } const q = (u - duty) / (1 - duty), f = -A + 2 * A * smooth(0, 1, q); limb(o, f, H - (running ? 0.3 : 0.11) * rate * Math.sin(PI * Math.min(1, q * 1.08))); return f }
  const f = foot(P.L, c) / Math.max(A, 0.05), s = (running ? 0.8 : 0.24 + 0.16 * Math.min(v, 1.6)) * rate; foot(P.R, c + 0.5)
  if (running) { set(P.AL, [-s * f, 0.2, 1.25]); set(P.AR, [s * f, 0.2, 1.25]) } else { set(P.AL, [-s * f, 0.07, 0.28 + 0.3 * Math.max(0, -f) * rate, -0.06]); set(P.AR, [s * f, 0.07, 0.28 + 0.3 * Math.max(0, f) * rate, -0.06]) }
  P.lean = (running ? 0.28 : 0.03 + v * 0.03) * rate; P.twist = 0.12 * f * rate; P.sway = 0; P.nod = 0; P.look = 0; P.shift = 0; P.spread = 0; P.seat = undefined; P.turn = 0; return f * rate }
// how an arm goes when the hand is full; f swings with the step
const FULL = { case: f => [0.1 * f, 0.09, 0.1], brief: f => [0.2 * f, 0.07, 0.12], big: f => [0.06 * f, 0.12, 0.08], rolled: f => [0.25 * f, 0.09, 0.15], cane: f => [0.18 + 0.32 * f, 0.12, 0.35], handbag: () => [0.5, 0.1, 1.45, -0.5], hatbox: f => [0.1 * f, 0.13, 0.2], roll: f => [0.35 * f, 0.08, 0.4], news: () => [0.7, 0.06, 1.35, -0.35], book: () => [0.6, 0.06, 1.45, -0.45], flowers: () => [0.62, 0.08, 1.45, -0.4], parcel: () => [0.35, 0.06, 1.35, -0.4], kit: () => [1.2, 0.3, 1.9], cup: () => [0.5, 0.08, 1.5, -0.45], lantern: f => [0.25 + 0.05 * f, 0.18, 0.5], flag: f => [0.2 * f, 0.07, 0.2] }
const HANDS = [
  [[-0.08, 0.3, 0.55, -0.55], [-0.1, 0.28, 0.5, -0.5]], [[0.5, 0.06, 1.35, -0.8], [0.62, 0.05, 1.3, -0.8]], [[-0.3, 0.62, 1.05, -1.35], [0.05, 0.12, 0.35]], [[-0.45, 0.12, 0.45, -0.5], [-0.48, 0.12, 0.5, -0.5], -0.03],
  [[0.35, 0.05, 1.45, -0.6], [0.75, 0.12, 2.0, -0.35], 0, 0.1], [[0.1, 0.14, 0.4], [0.95, 0.35, 1.2, -0.1], 0, -0.06], [[0.75, 0.38, 0.9, 0.1], [0.8, 0.4, 0.8, 0.1], 0.06], [[0.55, 0.1, 1.55, -0.6], [0, 0.2, 0.5, -0.4], 0, 0.42],
  [[0.05, 0.14, 0.3], [2.0, 0.25, 0.25], 0, -0.2], [[-0.05, 0.28, 0.5, -0.45], [2.1, 0.45, 1.35, -0.5]], [[0.02, 0.1, 0.2], [0.05, 0.1, 0.25]]]
const MOODS = { wait: [0, 1, 2, 3, 4, 7, 7, 9, 10, 10], board: [0, 1, 2, 3, 4, 8, 10], queue: [0, 1, 3, 7, 9, 10, 10], listen: [0, 1, 2, 3, 4, 10] }
// People who stand never stand still: every ten seconds or so the weight goes to the other leg and the hands find something else to do.
function moment(p, l, k, mood) {
  const key = k * 64 + legIndex(p, l), was = p.moments ??= new Map(); let m = was.get(key); if (m) return m
  const r = rng(mixed(p.seed, k, l.born ?? l.t0)), side = (k & 1) ^ (p.seed & 1) ? 1 : -1, bend = 0.12 + r() * 0.24, h = HANDS[MOODS[mood][Math.floor(r() * MOODS[mood].length)]], away = mood === 'wait' ? 1 : mood === 'board' ? 0.5 : 0.35
  m = { L: side < 0 ? [0, 0.01] : [0.06 + bend * 0.5, bend], R: side < 0 ? [0.06 + bend * 0.5, bend] : [0, 0.01], AL: h[0], AR: h[1], lean: h[2] ?? 0, nod: (h[3] ?? 0) + (mood === 'board' ? -0.26 : 0) + (r() - 0.4) * 0.14, look: (r() - 0.5) * 1.2 * (mood === 'board' ? 0.3 : away), twist: (r() - 0.5) * 0.4, shift: side * -(0.02 + r() * 0.03), spread: 0.015 + r() * 0.045, sway: side * (0.03 + r() * 0.05), turn: (r() - 0.5) * 1.1 * away }
  if (was.size > 6) was.delete(was.keys().next().value); was.set(key, m); return m
}
const legIndex = (p, l) => p.legs.indexOf(l)
const KEYS = ['lean', 'nod', 'look', 'twist', 'shift', 'spread', 'sway', 'turn']
function blend(P, a, b, k) { for (const q of ['L', 'R']) for (let i = 0; i < 2; i++) P[q][i] = lerp(a[q][i], b[q][i], k); for (const q of ['AL', 'AR']) for (let i = 0; i < 4; i++) P[q][i] = lerp(a[q][i] ?? 0, b[q][i] ?? 0, k); for (const q of KEYS) P[q] = lerp(a[q], b[q], k) }
function standing(P, p, l, s, mood) {
  const per = p.per * (mood === 'talk' ? 0.7 : 1), edge = k => k <= 0 ? -9 : (k + (frac(Math.sin(k * 12.9 + p.phase * 78) * 437.5) - 0.5) * 0.6) * per; let k = Math.floor(s / per + 0.5); if (s < edge(k)) k--; else if (s >= edge(k + 1)) k++
  const b = moment(p, l, k, mood), since = s - edge(k); if (since < 1.1 && k > 0) blend(P, moment(p, l, k - 1, mood), b, smooth(0, 1.1, since)); else blend(P, b, b, 0); P.seat = undefined; return P }
const wave = (t, a, b = 0) => Math.sin(t * a + b)
// left arm, right arm, how busy the hands are, nod, look
const DESK = [[[0.9, 0.15, 0.7, 0], [0.82, 0.12, 0.9, 0], 0.1, 0.1, 0], [[0.9, 0.15, 0.7, 0], [1.55, 0.42, 0.1, 0], 0.2, -0.04, 0.55], [[0.72, 0.06, 1.15, -0.4], [0.78, 0.1, 1.05, -0.3], 1, 0.3, 0], [[0.6, 0.3, 1.5, 0.1], [0.62, 0.32, 1.45, 0.1], 0.9, 0, -0.12], [[1.5, 0.45, 0.15, 0], [0.85, 0.12, 0.75, 0], 0.2, -0.04, -0.55], [[0.95, 0.2, 0.6, 0], [0.7, 0.1, 1.7, -0.5], 0.2, 0.16, 0.15]]

// ---- what people do when they stop. s: seconds since they began, u: seconds left, t: the clock ----
const lean = (P, k) => { P.lean = lerp(P.lean, 0.14, k); P.look *= 0.4; P.turn *= 0.15 }
function seated(P, p, l, s, u) { // down onto the seat, and up again
  const k = smooth(0.9, 1.9, s) * smooth(0.2, 1.2, u), hip = lerp(0.87, l.low ?? 0.5, k), kick = p.seed % 3 === 0 ? 0.12 : 0; P.seat = k > 0.02 ? hip : undefined; const drop = hip - 0.065 - (l.rest ?? 0) * k; limb(P.L, lerp(0.02, 0.44, k), drop); limb(P.R, lerp(-0.02, 0.44 + kick, k), drop - kick * 0.3 * k); P.lean = lerp(0, l.back ?? 0.03, k) + 0.35 * Math.sin(PI * clamp(k)); P.shift = P.sway = P.twist = P.spread = P.turn = 0; return k }
const ACTS = {
  wait: (P, p, l, s, u, t) => { standing(P, p, l, s, 'wait') },
  board: (P, p, l, s, u, t) => { standing(P, p, l, s, 'board') },
  queue: (P, p, l, s) => { standing(P, p, l, s, 'queue') },
  serve: (P, p, l, s, u, t) => { standing(P, p, l, s, 'queue'); lean(P, 1); const g = wave(t, 2.1, p.phase * 9); set(P.AL, [0.85, 0.12, 0.75]); const pay = smooth(3.5, 2.8, u); set(P.AR, [lerp(0.85 + 0.15 * g, 1.15, pay), lerp(0.1, 0.05, pay), lerp(0.75 - 0.25 * g, 0.3, pay)]); P.nod = 0.1 + 0.05 * g },
  // Across the information desk both sides are always at it: listening, leafing, explaining, pointing the way.
  desk: (P, p, l, s, u, t) => { standing(P, p, l, s, 'queue'); lean(P, 1); const q = t / (2.7 + p.phase * 1.5) + p.phase * 9, k = Math.floor(q), a = DESK[mixed(p.seed, k - 1) % DESK.length], b = DESK[mixed(p.seed, k) % DESK.length], m = smooth(0, 0.22, q - k), g = wave(t, 2.6, p.phase * 9)
    for (let i = 0; i < 4; i++) { P.AL[i] = lerp(a[0][i], b[0][i], m); P.AR[i] = lerp(a[1][i], b[1][i], m) } const busy = lerp(a[2], b[2], m); P.AL[2] += busy * 0.16 * g; P.AR[2] -= busy * 0.2 * wave(t, 3.1, p.phase * 5); P.nod += lerp(a[3], b[3], m); P.look += lerp(a[4], b[4], m); P.twist += lerp(a[4], b[4], m) * 0.35 },
  talk: (P, p, l, s, u, t) => { standing(P, p, l, s, 'listen'); P.turn *= 0.3; P.look *= 0.5
    const n = l.of ?? 2, slot = 4.6, k = Math.floor(t / slot), who = q => mixed((l.born ?? l.t0) | 0, l.key ?? p.group, q) % n, on = q => who(q) === p.member % n ? 1 : 0, w = lerp(on(k - 1), on(k), smooth(0, 0.7, t - k * slot))
    const g = wave(t, 5.2, p.phase * 7) * 0.5 + wave(t, 3.1, p.phase * 3) * 0.5, both = q => mixed(p.seed, q) % 3 === 0 ? 1 : 0, big = w * lerp(both(k - 1), both(k), smooth(0, 0.7, t - k * slot)); P.nod += lerp(0.05 * Math.max(0, wave(t, 4.4, p.phase * 5)), 0.02 * g, w)
    if (w > 0.01) { const R = [lerp(0.85, 1.05, g), 0.3 + 0.1 * g, 1.05 - 0.35 * g, -0.05]; for (let i = 0; i < 4; i++) P.AR[i] = lerp(P.AR[i], R[i], w); if (big > 0) for (let i = 0; i < 4; i++) P.AL[i] = lerp(P.AL[i], [0.8 - 0.15 * g, 0.34, 0.95 + 0.25 * g, 0][i], big); P.lean = lerp(P.lean, 0.06, w) } },
  hug: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'listen'); const k = smooth(0, 1, s) * smooth(0, 0.7, u), fem = p.look.fem, A = fem ? [[1.9, 0.1, 0.35, -0.3], [1.8, 0.1, 0.5, -0.4]] : [[1.1, -0.1, 0.55, -0.4], [1, 0, 0.7, -0.5]]; for (let i = 0; i < 4; i++) { P.AL[i] = lerp(P.AL[i], A[0][i] ?? 0, k); P.AR[i] = lerp(P.AR[i], A[1][i] ?? 0, k) } P.lean = 0.11 * k; P.nod = (fem ? -0.2 : 0.28) * k; P.look = P.turn = P.twist = 0; P.sway = 0.03 * wave(t, 1.3) },
  shake: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'listen'); const k = smooth(0.1, 0.7, s) * smooth(0, 0.6, u); for (let i = 0; i < 4; i++) P.AR[i] = lerp(P.AR[i], [0.75 + 0.07 * wave(t, 11), 0.05, 0.35, -0.1][i], k); P.lean = 0.07 * k; P.look = P.turn = 0 },
  wave: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'listen'); set(P.AR, [2.75, 0.28 + 0.24 * wave(t, 8.5), 0.25]); P.look = P.turn = 0; P.nod = -0.1 },
  watch: (P, p, l, s) => { standing(P, p, l, s, 'queue'); set(P.AL, HANDS[7][0]); P.nod = 0.42; P.look = 0.1 },
  clock: (P, p, l, s) => { standing(P, p, l, s, 'queue'); P.nod = -0.16; P.look = 0; P.turn = 0 },
  look: (P, p, l, s, u, t) => { standing(P, p, l, s, 'wait'); P.look = 0.75 * wave(t, 0.9, p.phase * 6); P.turn = 0.3 * wave(t, 0.43, p.phase * 5); P.nod = -0.08 },
  tiptoe: (P, p, l, s, u, t) => { standing(P, p, l, s, 'listen'); P.look = 0.45 * wave(t, 1.1, p.phase * 6); P.nod = -0.2; P.lean = 0.05 },
  sit: (P, p, l, s, u, t) => { const k = seated(P, p, l, s, u), q = l.how ?? p.seed % 5; set(P.AL, [0.45, 0.12, 0.8, -0.3]); set(P.AR, [0.4, 0.12, 0.9, -0.35]); P.nod = 0.05; P.look = 0.5 * wave(t, 0.11, p.phase * 9) * wave(t, 0.23, p.phase * 5)
    if (q === 0) { set(P.AL, [0.7, 0.1, 1.2 + 0.05 * wave(t, 0.7), -0.3]); set(P.AR, [0.65, 0.1, 1.25, -0.35]); P.nod = 0.25; P.look = -0.1 } else if (q === 1) { P.nod = lerp(0.05, 0.5, k) + 0.04 * wave(t, 1.2); P.look = 0.1; P.lean += 0.1 * k } else if (q === 2) { P.lean += 0.22 * k; set(P.AL, [0.75, 0.08, 0.9, -0.4]); set(P.AR, [0.75, 0.08, 0.9, -0.4]) } },
  perch: (P, p, l, s, u, t) => { seated(P, p, l, s, u); set(P.AL, [0.6, 0.1, 1.1, -0.4]); const g = wave(t, 0.5, p.phase * 9); const sip = smooth(0.4, 0.75, g); set(P.AR, [lerp(0.75, 1.15, sip), 0.1, lerp(1.0, 1.9, sip), lerp(-0.35, -0.4, sip)]); P.nod = 0.05; P.look = 0.3 * wave(t, 0.31, p.phase * 5); P.turn = 0 },
  chess: (P, p, l, s, u, t) => { seated(P, p, l, s, u); const n = Math.floor(t / 14 + p.member * 0.5), q = frac(t / 14 + p.member * 0.5), m = q < 0.16 ? Math.sin(q / 0.16 * PI) : 0; set(P.AL, [0.55, 0.1, 1.5, -0.5]); set(P.AR, [lerp(0.6, 1.1, m), 0.1, lerp(1.5, 0.5, m), -0.4]); P.nod = 0.3 - 0.1 * m * (n % 3 === 0); P.look = 0; P.twist = l.toward ? l.toward * (p.member ? -1 : 1) * 0.5 : 0; P.lean += 0.12 },
  read: (P, p, l, s, u, t) => { standing(P, p, l, s, 'queue'); set(P.AL, [0.75, 0.08, 1.25, -0.35]); set(P.AR, [0.72, 0.08, 1.2, -0.35]); P.nod = 0.32; P.look = 0.08 * wave(t, 0.8); P.turn *= 0.3 },
  sell: (P, p, l, s, u, t) => { standing(P, p, l, s, 'queue'); const c = smooth(-0.2, 0.3, wave(t, 0.45, p.phase * 9)); set(P.AR, [lerp(0.9, 2.75, c), 0.18 + 0.1 * wave(t, 5) * c, lerp(1.0, 0.25, c)]); set(P.AL, [0.5, 0.25, 1.5]); P.turn = 0.8 * wave(t, 0.21, 2); P.look = 0.5 * wave(t, 0.7); P.nod = -0.08 },
  sweep: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'queue'); broom(P, t); P.turn = 0.3 * wave(t, 2.1) },
  flag: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'queue'); const k = smooth(0, 0.6, s) * smooth(0, 0.6, u); for (let i = 0; i < 4; i++) P.AR[i] = lerp(P.AR[i], [2.7, 0.2 + 0.15 * wave(t, 6), 0.1, 0][i], k); P.nod = -0.1; P.look = P.turn = 0 },
  pick: (P, p, l, s, u, t) => { const k = smooth(0, 0.8, s) * smooth(0, 0.8, u), g = wave(t, 2.6, p.phase * 5), hip = lerp(0.88, 0.42, k); limb(P.L, 0.22 * k, hip - 0.065); limb(P.R, -0.12 * k, hip - 0.065); P.seat = k > 0.02 ? hip : undefined; P.lean = 0.75 * k; P.nod = -0.1; P.look = 0.3 * g; P.turn = 0.4 * g * k; P.shift = P.sway = P.twist = P.spread = 0; set(P.AL, [lerp(0.1, 0.75 + 0.2 * g, k), 0.12, 0.25]); set(P.AR, [lerp(0.1, 0.75 - 0.25 * g, k), 0.12, 0.25]) },
  lift: (P, p, l, s, u, t) => { const k = smooth(0, 0.6, s) * smooth(0, 0.75, u), hip = lerp(0.88, 0.58, k); limb(P.L, 0.16 * k, hip - 0.065); limb(P.R, -0.1 * k, hip - 0.065); P.seat = k > 0.02 ? hip : undefined; P.lean = 0.5 * k; P.nod = 0; P.look = P.turn = 0; P.shift = P.sway = P.twist = P.spread = 0; set(P.AL, [lerp(0.35, 1.0, k), 0.1, lerp(0.5, 0.3, k), -0.1]); set(P.AR, [lerp(0.35, 1.0, k), 0.1, lerp(0.5, 0.3, k), -0.1]) },
  shine: (P, p, l, s, u, t) => { const k = smooth(0, 0.9, s) * smooth(0, 0.9, u), g = wave(t, 9), hip = lerp(0.88, 0.4, k); limb(P.L, 0.3 * k, hip - 0.065); limb(P.R, -0.2 * k, hip - 0.065); P.seat = k > 0.02 ? hip : undefined; P.lean = 0.45 * k; P.nod = 0.2; P.look = 0; P.turn = 0; P.shift = P.sway = P.twist = P.spread = 0; set(P.AL, [0.75 + 0.14 * g * k, 0.1, 0.4]); set(P.AR, [0.75 - 0.14 * g * k, 0.1, 0.4]) },
  // brass, a drum, and the one who beats time
  blow: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'listen'); const what = l.cL ?? l.cR, b = wave(t, 4.6), k = smooth(0, 0.8, s) * smooth(0, 0.8, u), A = { cornet: [[1.32, 0.12, 1.15, -0.75], [1.36, 0.1, 1.05, -0.7]], bone: [[1.3, 0.12, 1.2, -0.7], [1.15 + 0.28 * wave(t, 2.3, p.phase * 5), 0.08, 0.45, -0.35]], tuba: [[0.75, 0.3, 1.2, -0.7], [0.7, 0.35, 1.35, -0.7]], drum: [[0.55, 0.5, 1.25 + 0.25 * b, -0.35], [0.55, 0.55, 1.2 - 0.4 * b, -0.35]], baton: [[1.0 + 0.3 * wave(t, 2.3), 0.4, 0.8 + 0.3 * b, -0.2], [1.25 + 0.35 * wave(t, 2.3, 1), 0.35 + 0.2 * b, 0.9, -0.2]] }[what]
    for (let i = 0; i < 4; i++) { P.AL[i] = lerp(P.AL[i], A[0][i], k); P.AR[i] = lerp(P.AR[i], A[1][i], k) } P.lean = 0.03 * wave(t, 2.3, p.phase * 2) - 0.02 * k; P.nod = what === 'cornet' || what === 'bone' ? -0.08 : 0.06 * b; P.look = P.turn = 0; P.sway = 0.02 * wave(t, 2.3) },
  play: (P, p, l, s, u, t) => { seated(P, p, l, s, u); const g = wave(t, 2.3); set(P.AL, [0.95, 0.2, 1.5 + 0.12 * wave(t, 0.9), -0.4]); set(P.AR, [0.7, 0.35 + 0.22 * g, 0.75, -0.25]); P.lean += 0.05 * wave(t, 1.15); P.nod = 0.15 + 0.05 * wave(t, 2.3); P.look = 0.2 * wave(t, 0.4); P.L[0] += 0.08; P.spread = 0.12 },
  puff: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'listen'); const k = smooth(0, 0.5, s) * smooth(0, 1.4, u), b = 0.03 * wave(t, 6.5); P.lean = 0.55 * k + b; set(P.AL, [0.5 * k, 0.15, 0.25]); set(P.AR, [0.5 * k, 0.15, 0.25]); P.nod = -0.2 * k; P.look = P.turn = 0 },
  cry: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'listen'); set(P.AL, [1.2, 0.1, 2.0, -0.5]); set(P.AR, [1.2, 0.1, 2.0 + 0.1 * wave(t, 5), -0.5]); P.nod = 0.3; P.look = P.turn = 0; P.sway = 0.03 * wave(t, 6) },
  serveOut: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'listen'); set(P.AL, [0.95, 0.15, 0.9, -0.1]); set(P.AR, [1.0, 0.1, 0.6]); P.lean = 0.16; P.look = P.turn = 0 }
}
const broom = (P, t) => { const g = wave(t, 2.1); set(P.AL, [0.7 + 0.1 * g, 0.1, 0.5, -0.2]); set(P.AR, [0.4 - 0.1 * g, 0.1, 1.0, -0.4]); P.lean = 0.2; P.nod = 0.15 }
const GAIT = { hold: P => { P.lean = -0.06; set(P.AL, [0.75, 0.08, 0.85, -0.25]); set(P.AR, [0.75, 0.08, 0.85, -0.25]) }, push: P => { P.lean = 0.24; set(P.AL, [0.95, 0.05, 0.25]); set(P.AR, [0.95, 0.05, 0.25]) }, broom: (P, t) => broom(P, t), hand: P => set(P.AL, [0.12, 0.42, 0.12]), handR: P => set(P.AR, [0.12, 0.42, 0.12]), up: P => { set(P.AR, [2.5, 0.35, 1.1, -0.3]); P.look = 0; P.nod = -0.12 }, old: P => { P.lean += 0.14 }, arm: P => set(P.AR, [0.35, 0.05, 1.5, -0.4]) }
const HELD = new Set(['wait', 'board', 'queue', 'talk', 'watch', 'clock', 'look', 'tiptoe', 'desk', 'serve', 'hug', 'shake', 'wave', 'puff', 'flag'])

const PACES = blank()
const gear = (p, l, t) => { const own = p.legs.owner === p; let a = own && l.cL !== undefined ? l.cL : p.cL, b = own && l.cR !== undefined ? l.cR : p.cR; if (l.down && own) { if (a === l.down) a = null; else if (b === l.down) b = null } if (t !== undefined && p.brolly) { const { hand, shut, open } = p.brolly, k = t < shut || t > open + 0.5 ? 'brolly' : t < shut + 0.3 || t > open ? 'brolly half' : t < shut + SHAKE ? PUMP[Math.floor((t - shut) * 13) % 4] : null; if (k) { if (hand === 'cR') b = k; else a = k } } return [a, b] }
function limbs(P, p, i, t) {
  const l = p.legs[i], [cL, cR] = gear(p, l)
  if (l.walk) { const e = progress(l, t), rate = clamp(pace(l, t)), f = stepping(P, p.flip && l.dance ? -e : e, l.v, rate, p.look.h ?? 1, p.look.kid, p.phase); P.look = 0.28 * wave(t, 0.37, p.phase * 40) * rate; if (cL && FULL[cL]) set(P.AL, FULL[cL](-f)); if (cR && FULL[cR]) set(P.AR, FULL[cR](f)); const g = l.gait ?? p.gait; if (g) for (const q of g.split(' ')) GAIT[q]?.(P, t) }
  else { const act = (l.acts?.[p.member] ?? l.act), s = t - l.t0, u = l.t1 - t; ACTS[act](P, p, l, s, u, t); P.lean += 0.006 * wave(t, 1.5, p.phase * 9); P.look += 0.05 * wave(t, 0.41, p.phase * 11)
    if (HELD.has(act)) { if (cL && FULL[cL] && !(act === 'hug')) set(P.AL, FULL[cL](0)); if (cR && FULL[cR] && !['hug', 'shake', 'wave', 'flag', 'serve', 'desk'].includes(act)) set(P.AR, FULL[cR](0)); if (cL === 'case' && act !== 'hug') P.lean *= 0.7 }
    if ((p.side || p.back) && P.seat === undefined && !p.look.cart) { const [, e, v] = swing(p, i, t, swung), rate = smooth(0.08, 0.45, v); if (rate > 0) { const f = stepping(PACES, e, Math.max(0.5, v), rate, p.look.h ?? 1, p.look.kid, p.phase); if (cL && FULL[cL]) set(PACES.AL, FULL[cL](-f)); if (cR && FULL[cR]) set(PACES.AR, FULL[cR](f)); blend(P, P, PACES, rate) } } }
  // Two small steps to the seat, and two away from it.
  if (!l.walk && (l.hx !== l.x || l.hz !== l.z)) { const s = t - l.t0, u = l.t1 - t; if (s < 1.9 || u < 1.7) { const D = Math.hypot(l.hx - l.x, l.hz - l.z), on = s < 1.9, q = on ? (s - 0.2) / 1.7 : (u - 0.1) / 1.6, w = clamp(6 * q * (1 - q)) * smooth(0.6, 0.3, P.seat === undefined ? 0 : (0.87 - P.seat) / 0.37); if (q > 0 && q < 1 && w > 0) { stepping(PACES, D * smooth(0, 1, q) * (on ? 1 : -1), 0.6, 0.8, p.look.h ?? 1, p.look.kid, p.phase); for (const k of ['L', 'R']) for (const m of [0, 1]) P[k][m] = lerp(P[k][m], PACES[k][m], w) } } }
  if (l.dance) { const near = [0.95, 0.25, 0.75, -0.55], out = [1.25, 1.15, 0.35, -0.1]; set(P.AL, p.flip ? [1.15, 0.2, 0.5, -0.4] : out); set(P.AR, p.flip ? out : near); P.AL[1] = p.flip ? 0.2 : 1.05; P.nod = 0; P.look = p.flip ? 0.25 : -0.25; P.sway = 0.03 * wave(t, 2.3) }
  if (p.brolly) { const { hand, shut, open } = p.brolly, k = Math.max(smooth(shut + 0.4, shut - 0.2, t), smooth(open - 0.7, open + 0.3, t)), out = smooth(shut, shut + 0.4, t) * smooth(shut + SHAKE + 0.5, shut + SHAKE, t); if (out > 0) { const A = hand === 'cR' ? P.AR : P.AL, g = wave(t, 20) * 0.09; for (let i = 0; i < 4; i++) A[i] = lerp(A[i], [0.95 + g, 0.12, 0.35 - g, 0][i], out); P.nod = lerp(P.nod, 0.22, out) } if (k > 0) { const A = hand === 'cR' ? P.AR : P.AL; for (let i = 0; i < 4; i++) A[i] = lerp(A[i], ALOFT[i], k) } }
}
const ALOFT = [0.72, 0.04, 1.75, -0.3], SHAKE = 1.5, PUMP = ['brolly shut', 'brolly slack', 'brolly wide', 'brolly slack']   // an umbrella over the head, and shaken out

// ---- the whole hall at one instant ----
const N = 900, X = new Float64Array(N), Z = new Float64Array(N), D = new Float64Array(N), V = new Float64Array(N), VX = new Float64Array(N), VZ = new Float64Array(N), LEG = new Int16Array(N),  CELL = new Int32Array(17 * 25), NEXT = new Int32Array(N), P1 = [0, 0, 0, 0, 0], P2 = [0, 0, 0, 0, 0], CALM = new Float64Array(N), ENDS = new Float64Array(N), Q = blank()
const cell = (x, z) => clamp(Math.floor((x + 25) / 3), 0, 16) + 17 * clamp(Math.floor((z - 8) / 3), 0, 24), REACH = 3.1
// How two people pass. Both plans are known in full, so the moment they would be closest, and on which side, is worked out once for
// the whole time they are near each other. It is the same whichever instant asks, so nobody changes their mind halfway.
// Each entry: from, to, closest, and the way to give, as [to their right, forward] for the walker.
const NONE = [], fastest = j => j.top ??= j.legs ? Math.max(0, ...j.legs.map(l => l.walk ? l.v : 0)) + 0.4 : 0
const spot = (j, t, out) => { if (j.legs) return plan(j, t, out); out[0] = j.x; out[1] = j.z; out[2] = out[3] = out[4] = 0 }
const reach = (p, j) => p.runs || j.runs ? 5.6 : REACH   // whoever runs is seen coming from further off
function passing(p, l, j) {
  const REACH = reach(p, j), from = Math.max(l.t0, j.from), to = Math.min(l.t1, j.to) - 0.001, top = l.v + 0.4 + fastest(j), C = (p.wide ?? 0.33) + (j.wide ?? 0.33) + 0.05, gap = t => { plan(p, t, P1); spot(j, t, P2); return Math.hypot(P1[0] - P2[0], P1[1] - P2[1]) }; let list = NONE, t = from
  while (t < to) {
    let d = gap(t); if (d >= REACH) { t += Math.max(0.1, (d - REACH) / top); continue }
    const a = t; let least = d, when = t; while (d < REACH && t < to) { t += 0.2; if (t > to) t = to; d = gap(t); if (d < least) { least = d; when = t } }
    if (least > C + 0.35) continue
    let u = Math.max(a, when - 0.2), v = Math.min(t, when + 0.2); for (let i = 0; i < 9; i++) { const m = u + (v - u) / 3, n = v - (v - u) / 3; if (gap(m) < gap(n)) v = n; else u = m }
    const m = gap(when = (u + v) / 2); if (m >= C) continue
    let mx = P1[0] - P2[0], mz = P1[1] - P2[1]; const s = Math.sin(P1[4]), c = Math.cos(P1[4]), wx = Math.sin(P1[2]) * P1[3] - Math.sin(P2[2]) * P2[3], wz = Math.cos(P1[2]) * P1[3] - Math.cos(P2[2]) * P2[3], w = Math.hypot(wx, wz)
    if (m < 0.05) { if (w > 0.05) { mx = wz / w; mz = -wx / w } else { mx = c; mz = -s } } else { mx /= m; mz /= m }
    const give = (C - m) * (p.steady ? 0 : j.steady ? 1 : lerp(1, 0.5, smooth(0.05, 0.5, P2[3])))
    if (list === NONE) list = []; list.push([a, t, m, (mx * c - mz * s) * give, (mx * s + mz * c) * give])
  }
  return list
}
// trips: everyone present. fixed: things to walk round, { x, z, wide, from, to }.
// draws: what makes people look up, { x, z or trip, from, to, far, up }.
const DOWN = new Set(['sit', 'perch', 'stool', 'pick', 'lift', 'shine', 'chess'])
const EYES = new Set(['wait', 'board', 'queue', 'look', 'clock', 'talk', 'sit', 'perch', 'watch', 'walk', 'tiptoe', 'stool'])
const sees = l => EYES.has(l.walk ? 'walk' : l.act) ? 1 : 0, stands = l => !l.walk && sees(l) && !DOWN.has(l.act) && l.act !== 'stool' ? 1 : 0
export function move(trips, t, fixed = [], draws = []) {
  const n = Math.min(trips.length, N - fixed.length), all = n + fixed.length; CELL.fill(-1)
  for (let i = 0; i < all; i++) {
    if (i < n) { const p = trips[i]; LEG[i] = plan(p, t, P1); X[i] = P1[0]; Z[i] = P1[1]; D[i] = P1[2]; V[i] = P1[3]; CALM[i] = P1[4]; VX[i] = Math.sin(P1[2]) * P1[3]; VZ[i] = Math.cos(P1[2]) * P1[3] }
    else { const o = fixed[i - n]; X[i] = o.x; Z[i] = o.z; V[i] = VX[i] = VZ[i] = 0 }
    const c = cell(X[i], Z[i]); NEXT[i] = CELL[c]; CELL[c] = i
  }
  const out = [], sharing = new Map(), runners = []; for (let i = 0; i < n; i++) if (trips[i].runs) runners.push(i)
  for (let i = 0; i < n; i++) {
    const p = trips[i], l = p.legs[LEG[i]]; let dx = 0, dz = 0, vx = 0, vz = 0
    if (V[i] > 0.01 && !p.steady && !l.dance) {
      const cx = Math.floor((X[i] + 25) / 3), cz = Math.floor((Z[i] - 8) / 3), met = (p.met ??= [])[LEG[i]] ??= new Map()
      for (let a = Math.max(0, cx - 1); a <= Math.min(16, cx + 1); a++) for (let b = Math.max(0, cz - 1); b <= Math.min(24, cz + 1); b++) for (let j = CELL[a + 17 * b]; j >= 0; j = NEXT[j]) if (!(j < n && (p.runs || trips[j].runs))) meet(j)
      if (p.runs) for (let j = 0; j < n; j++) meet(j); else for (const j of runners) meet(j)
      function meet(j) {
        const ex = X[i] - X[j], ez = Z[i] - Z[j], d2 = ex * ex + ez * ez; if (d2 >= 31.36 || d2 >= 9.61 && !p.runs && (j >= n || !trips[j].runs)) return
        const o = j < n ? trips[j] : fixed[j - n]; if (j === i || j < n && o.group === p.group) return
        const REACH = j < n ? reach(p, o) : 3.1; if (d2 >= REACH * REACH) return
        let list = met.get(o); if (!list) met.set(o, list = passing(p, l, o)); if (list === NONE) return
        for (const [a, b, m, side, on] of list) if (t >= a && t <= b) {
          const room = REACH * REACH - m * m, q = Math.max(0, 1 - (d2 - m * m) / room), here = smooth(o.from, o.from + 1.5, t) * smooth(o.to, o.to - 1.5, t), B = Math.min(1, q * q) * here, dB = q >= 1 ? 0 : -4 * q * (ex * (VX[i] - VX[j]) + ez * (VZ[i] - VZ[j])) / room * here
          const c = Math.cos(CALM[i]), s = Math.sin(CALM[i]), gx = side * c + on * s, gz = on * c - side * s; dx += gx * B; dz += gz * B; vx += gx * dB; vz += gz * dB }
      }
      const e = progress(l, t), ends = (l.soft1 ? smooth(0, 1.5, l.line.length - e) : 1) * (l.soft0 ? smooth(0, 1.2, e) : 1) * smooth(0, 1.5, t - p.from) * smooth(0, 1.5, p.to - t), d = Math.sqrt(dx * dx + dz * dz), soft = Math.tanh(d / 0.95), f = d > 0.01 ? 0.95 * soft / d : 1, g = 1 - soft * soft; ENDS[i] = ends; dx *= f; dz *= f; vx *= g; vz *= g   // never more than a good step aside, and no sudden stop at it
      if (l.line && p.legs.length) { let q = sharing.get(l.line); if (!q) sharing.set(l.line, q = [1e-9, 0, 0, 0, 0, 1e-9]); const w = Math.sqrt(dx * dx + dz * dz) * ends, k = w * ends; q[0] += w; q[1] += dx * k; q[2] += dz * k; q[3] += vx * k; q[4] += vz * k; if (ends > q[5]) q[5] = ends }
    }
  }
  for (let i = 0; i < n; i++) {
    // Those who walk together step aside together: whoever has to give way most leads.
    const p = trips[i], l = p.legs[LEG[i]], q = l.walk && V[i] > 0.01 && !p.steady ? sharing.get(l.line) : null, g = q ? ENDS[i] / q[5] / q[0] : 0, dx = q ? q[1] * g : 0, dz = q ? q[2] * g : 0, vx = q ? q[3] * g : 0, vz = q ? q[4] * g : 0
    let x = X[i] + dx, z = Z[i] + dz; { const kx = x - KIOSK[0], kz = z - KIOSK[1], d = Math.sqrt(kx * kx + kz * kz); if (d < 3 && V[i] > 0.01) { x = KIOSK[0] + kx / d * 3; z = KIOSK[1] + kz / d * 3 } }
    // limbs, easing out of whatever came before
    const P = p.pose ??= blank(), s = t - l.t0; P.seat = undefined; P.turn = 0; limbs(P, p, LEG[i], t); const before = LEG[i] > 0 && s < 0.7 ? p.legs[LEG[i] - 1] : null
    const about = q => p.flip && q.dance ? PI : 0; let dir = l.walk ? D[i] + about(l) : facing(p, l, x, z) + P.turn; if (l.walk && V[i] > 0.05) { const c = Math.cos(D[i]), n = Math.sin(D[i]); dir += 0.6 * smooth(0.05, 0.4, V[i]) * Math.atan2(vx * c - vz * n, Math.max(0.35, V[i] + vx * n + vz * c)) }
    const next = p.legs[LEG[i] + 1], porter = p.back > 1 && !p.look.cart
    if (!l.walk && (porter || p.look.cart)) { const [d, , , u] = swing(p, LEG[i], t, swung), from = final(p.legs[LEG[i] - 1] ?? l), arc = wrap(first(next ?? l) - from), way = Math.sign(arc); if (p.look.cart) dir = d; else {
        // A porter walks round his load the way he will leave. Which way round he turns is settled by where he is halfway.
        const base = facing(p, l, x, z), goes = Math.abs(arc) > 0.25 && !!next?.walk, by = goes ? wrap(Math.atan2((-Math.sin(from + arc / 2) * (p.side ?? 0) - Math.cos(from + arc / 2) * p.back) * way, (-Math.cos(from + arc / 2) * (p.side ?? 0) + Math.sin(from + arc / 2) * p.back) * way) - base) : 0, A = next?.walk ? by + wrap(first(next) - base - by) : 0
        dir = goes ? base + P.turn * (1 - smooth(0, 0.3, u)) + by * smooth(0, 0.45, u) + (A - by) * smooth(0.5, 1, u) : base + (next?.walk ? (k => P.turn * (1 - k) + A * k)(smooth(-Math.min(1.8, l.t1 - l.t0), 0, t - l.t1)) : P.turn) } }
    // Whoever pushes a trolley turns with it.
    const pushes = !p.look.cart && (l.walk ? s < 1.2 && l.gait === 'push' && LEG[i] > 0 && !p.legs[LEG[i] - 1].walk : next?.gait === 'push'); if (pushes) { PUSH.legs = p.legs; const C = p.cart ?? PUSH; if (l.walk) dir += wrap(onto(C, l) - first(l)) * (1 - smooth(0, 1.2, s)); else { const [d, e, v, u] = swing(C, legAt(C, t), t, swung), base = dir; if (u > 0) { dir = base + wrap(d - base) * smooth(0, 0.3, u); if (P.seat === undefined && v > 0.1) { stepping(PACES, e * 0.25, 0.5, 0.8, p.look.h ?? 1, p.look.kid, p.phase); const k = smooth(0.1, 0.4, v); for (const q of ['L', 'R']) for (const m of [0, 1]) P[q][m] = lerp(P[q][m], PACES[q][m], k) } } } }
    // Turning round takes as long as it is far. Whoever is on their feet starts before they set off, with small steps.
    if (!p.look.cart) for (const late of [0, 1]) {
      const n = LEG[i] + late, a = p.legs[n - 1], b = p.legs[n]; if (!a || !b || late && (l.walk || !b.walk || porter || b.gait === 'push') || (porter || b.gait === 'push') && b.walk && !a.walk) continue
      const at = t - b.t0; if (at > 2.4 || at < -1.5) continue
      const old = a.walk ? final(a) + about(a) : facing(p, a, x, z) + settle(p, n - 1), base = b.walk ? first(b) + about(b) : facing(p, b, x, z), sure = wrap((b.walk ? base : facing(p, b, b.x, b.z)) - (a.walk ? old : facing(p, a, a.x, a.z))), A = sure + wrap(base - old - sure), T = clamp(0.45 + Math.abs(A) * 0.6, 0.7, 2.3), pre = b.walk && !a.walk && !DOWN.has(a.act) ? Math.min(0.6 * T, (a.t1 - a.t0) * 0.45) : 0, post = Math.min(T - pre, (b.t1 - b.t0) * 0.6); if (at < -pre || at > post) continue
      const k = smooth(-pre, post, at); dir = late ? dir + A * k : old + A * k + wrap(dir - base) * smooth(0, post, at)   // which way round is settled once
      if (!l.walk && P.seat === undefined && Math.abs(A) > 0.5) { const rate = 2.8 * k * (1 - k) * smooth(0.5, 1.3, Math.abs(A)); stepping(PACES, Math.abs(A) * k * 0.32, 0.5, 0.8, p.look.h ?? 1, p.look.kid, p.phase); for (const q of ['L', 'R']) for (const m of [0, 1]) P[q][m] = lerp(P[q][m], PACES[q][m], rate) }
    }
    if (before) { Q.seat = undefined; limbs(Q, p, LEG[i] - 1, before.t1 - 0.001); const k = smooth(0, 0.7, s); const seat = P.seat; blend(P, Q, P, k); P.seat = seat }
    if (draws.length) { const old = p.legs[LEG[i] - 1] ?? l, ease = smooth(0, 0.9, s), eyes = lerp(sees(old), sees(l), ease), feet = p.back ? 0 : lerp(stands(old), stands(l), ease); if (eyes > 0) for (const q of draws) {
      if (q.trip?.group === p.group || q.group === p.group) continue; const gx = q.x - x, gz = q.z - z, far = Math.hypot(gx, gz); if (far > q.far || far < 0.4 || frac(p.phase * 7.31 + q.from * 0.137) > 0.6) continue
      const wait = p.phase * 1.3 + far * 0.06, rel = wrap(Math.atan2(gx, gz) - dir), k = eyes * smooth(q.from + wait, q.from + wait + 0.6, t) * smooth(q.to + wait * 1.5, q.to + wait * 1.5 - 0.9, t) * smooth(q.far, q.far * 0.7, far) * smooth(2.7, 2.2, Math.abs(rel)); if (k <= 0) continue
      dir += clamp(rel, -1.5, 1.5) * 0.42 * k * feet; P.look = lerp(P.look, clamp(rel * lerp(0.8, 0.6, feet), -1.1, 1.1), k); P.nod = lerp(P.nod, q.up ? -0.34 : 0.14, k)
    } }
    if (l.dance) dir += 0.3 * wave(t, 1.15) * smooth(0, 1.5, s) * smooth(0, 1.5, l.t1 - t)
    const y = height(x, z), end = t - p.legs[0].t0 < 2.4 || p.legs.at(-1).t1 - t < 2.4, [cL, cR] = gear(p, l, t)
    out.push({ id: p.id, x, y: z, up: y, dir, look: p.dry && t > p.dries ? p.dry : p.look, pose: P, cL, cR, edge: end || hidden(x, z), gate: beyond(x, z), act: l.walk ? 'walk' : l.act, down: p.legs.owner === p ? l.down : undefined, since: s, left: l.t1 - t, trip: p, e: l.walk ? progress(l, t) : 0 })
  }
  return out
}
// People who leave together keep the side they are standing on: how far to the right of the line each of these spots should walk.
export function abreast(line, spots, gap = 0.68) { const b = line.B[0], c = Math.cos(b), s = Math.sin(b), order = spots.map((q, i) => [q[0] * c - q[1] * s, i]).sort((a, b) => a[0] - b[0]), out = []; order.forEach(([, i], k) => { out[i] = (k - (spots.length - 1) / 2) * gap }); return out }
// For people who never leave their place, like the clerks behind the glass.
export const still = (p, t) => { const P = p.pose ??= blank(); P.seat = undefined; P.turn = 0; limbs(P, p, 0, t); return P }
// Where a trip has someone, with their speed: out = [x, z, heading, speed]
export const spotAt = (p, t, out = [0, 0, 0, 0]) => { plan(p, clamp(t, p.from, p.to - 0.001), out); return out }
// The same for something they hold, which comes round with them when they stop or set off.
export function carriedAt(p, t, out) { t = clamp(t, p.from, p.to - 0.001); const i = plan(p, t, out), l = p.legs[i], a = p.legs[i - 1]; if (a && !(p.back < 0) && !(l.walk && a.walk)) { const g = l.walk ? first(l) : out[2]; out[2] = final(a) + (wrap(g - final(a)) + out[2] - g) * smooth(0, Math.min(1.8, l.t1 - l.t0), t - l.t0) } return out }
const facing = (p, l, x, z) => l.dirs?.[p.member] ?? (l.face && (p.side || p.back) && Math.hypot(l.face[0] - l.x, l.face[1] - l.z) > 2.2 ? Math.atan2(l.face[0] - x, l.face[1] - z) : l.dir)
const settle = (p, i) => { const l = p.legs[i]; Q.turn = 0; limbs(Q, p, i, l.t1 - 0.001); return Q.turn }
// Which opening someone has gone through, 0 when they are in the hall.
const TRACKS = [1, 2, 3, 4, 5].map(n => PLACES[n]), SHOPS = [PLACES.flowers, PLACES.books, PLACES.cafe]
function beyond(x, z) { if (z > 69.75) { let best = TRACKS[0]; for (const d of TRACKS) if (Math.abs(d.x - x) < Math.abs(best.x - x)) best = d; return best.gate } if (x > 18.4 && z > 17) { let best = SHOPS[0]; for (const d of SHOPS) if (Math.abs(d.z - z) < Math.abs(best.z - z)) best = d; return best.gate } return 0 }
