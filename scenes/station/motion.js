// How people move. A Trip is one person's stay in the hall: walks and stops, each with exact times, from one hidden place to
// another. move() turns trips into bodies at an instant: where, which way they face, how their limbs are, and who steps round whom.
// Nothing is remembered between instants, so any moment can be asked for on its own.
import { DOORS, KIOSK, PI, TAU, clamp, lerp, rng, smooth } from './view.js'
import { PLACES, along, height, hidden, loiter, narrow, way } from './ways.js'

// a repeatable number from any mix of words and numbers
export const mixed = (...n) => { let h = 2166136261; for (const v of n) { const s = typeof v === 'string' ? v : null; if (s) for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); else h = Math.imul(h ^ (v | 0) + 0x9e3779b9, 0x45d9f3b); h ^= h >>> 15 } h = Math.imul(h ^ h >>> 16, 0x2c1b3c6d); return (h ^ h >>> 13) >>> 0 }
const wrap = d => Math.atan2(Math.sin(d), Math.cos(d)), turn = (a, b, k) => a + wrap(b - a) * k

// ---- pace. Nobody keeps one speed: people set off slowly and ease down well before they stop, go a little faster and a little slower
// on the way, and now and then stand still for a moment for no great reason. A walk is a list of changes, each at so many seconds, metres
// and turns of the legs from its start, and between two of them the speed changes evenly. So any instant can still be asked for on its own.
const BASE = 0.62, MORE = 0.56, easing = v => v > 2.4 ? [0.7, 0.8] : [1.2, 1.7]   // two steps cover BASE + MORE x speed metres; seconds to set off, and to ease down
export const stride = (v, h, kid) => (BASE + MORE * Math.min(v, 5)) * h * (kid ? 1.1 : 1)
const turns = (v, a, s) => { const from = BASE + MORE * v; return Math.abs(a) < 1e-4 ? v * s / from : (s - BASE / (MORE * a) * Math.log(1 + MORE * a * s / from)) / MORE }
function rhythm(length, v, soft0, soft1, r, wanted) {
  const [on, off] = easing(v), need = ((soft0 ? on : 0) + (soft1 ? off : 0)) / 2 * 1.02; if (length < v * need) v = length / need
  const T = [0], E = [0], V = [soft0 ? 0 : v], C = [0], stops = [], up = v * on / 2, down = v * off / 2, end = length - (soft1 ? down : 0); let t = 0, e = 0, w = V[0], c = 0
  const note = () => { T.push(t); E.push(e); V.push(w); C.push(c) }, to = (d, next) => { if (d < 1e-4) return; const s = 2 * d / (w + next); c += turns(w, (next - w) / s, s); t += s; e += d; w = next; note() }, until = m => { while (r && v < 2.4 && m - e > 8) to(3 + r() * 4, v * (0.86 + r() * 0.28)); to(m - e, v) }
  if (soft0) to(up, v)
  for (const q of wanted) { if (q.e - down < e + 0.5 || q.e + up > end - 0.5) continue; until(q.e - down); to(down, 0); stops.push(Object.assign(q, { t0: t, t1: t + q.lasts, n: stops.length })); t += q.lasts; note(); to(up, v) }
  until(end); if (soft1) to(down, 0); E[E.length - 1] = length; return { T, E, V, C, v, stops, lasts: t }
}
// Why people stop halfway, and for how long. turn: how far round they look from the way they were going.
const REASON = [['look', 3, 4, 10], ['wait', 1.6, 4, 9], ['board', 3, 6, 11], ['clock', 1.6, 4, 5], ['watch', 1.4, 3.5, 2], ['hitch', 2, 3.6, 2], ['pat', 1.1, 4, 3]]
function pauses(p, line, r, pushing) {
  const out = []; for (let n = line.length > 12 ? p.idle : 0; n > 0; n--) if (r() < n) for (let k = 0; k < 9; k++) {
    const e = line.length * (0.1 + r() * 0.82); along(line, e, tmp); const [x, z, d] = tmp; if (out.some(q => Math.abs(q.e - e) < 7) || !loiter(x, z, mixed(p.group))) continue
    const rel = (a, b) => wrap(Math.atan2(a - x, b - z) - d), board = rel(0, 68), clock = rel(KIOSK[0], KIOSK[1]), can = REASON.map(([act, w]) => pushing ? (act === 'wait' ? w : 0) : act === 'board' ? (Math.abs(board) < 1.7 ? w : 0) : act === 'clock' ? (Math.abs(clock) < 1.8 ? w : 0) : act === 'hitch' ? (p.cL || p.cR ? w : 0) : w); let u = r() * can.reduce((a, b) => a + b, 0), i = 0; while (u > can[i]) u -= can[i++]
    const [act, , least, more] = REASON[i], chat = p.mate !== undefined && r() < 0.75; out.push(chat ? { e, act: 'talk', lasts: 5 + r() * 13, turn: 0, of: 2 } : { e, act, lasts: least + r() * more, turn: act === 'board' ? board * 0.8 : act === 'clock' ? clock * 0.8 : act === 'look' ? (r() < 0.5 ? -1 : 1) * (0.3 + r() * 0.7) : pushing ? 0 : (r() - 0.5) * 0.6 }); break }
  return out.sort((a, b) => a.e - b.e)
}

// Everything a leg may carry, always in the same order: hundreds of them are read for every picture, and that is quick only if they are all alike.
const none = undefined, LEGS = { walk: false, act: none, t0: 0, t1: 0, x: none, z: none, hx: none, hz: none, dir: none, face: none, line: none, how: none, v: none, soft0: none, soft1: none, gait: none, side: none, back: none, cL: none, cR: none, down: none, dance: none, under: none, low: none, rest: none, of: none, key: none, dirs: none, acts: none, toward: none, from: none, gap: none, finds: none, slip: none, onto: none, born: none, at: none, was: none, n: none, leg: none }
export class Trip {
  constructor(id, look, o = {}) { this.id = id; this.look = look
    this.span = this.i = this.side = this.back = this.gait = this.hands = this.idle = this.steady = this.wide = this.flip = this.brolly = this.mate = this.seed = this.pose = this.met = this.stands = this.moments = this.slips = this.top = this.cart = this.today = this.drying = this.dries = this.dry = this.regular = undefined; this.runs = false; this.rolls = !!look?.cart; this.pet = !!look?.dog; this.v = 0.85; this.cL = this.cR = null; this.legs = []; this.legs.owner = this; this.member = 0; this.group = id; Object.assign(this, o); this.seed ??= mixed(id); this.r = rng(this.seed); this.phase = this.r(); this.per = 12 + this.r() * 11 }
  // When they come and when they are gone. `ready` keeps both, once nothing more will be added.
  get from() { return this.span ? this.span[0] : this.legs[0].t0 }
  get to() { return this.span ? this.span[1] : this.legs[this.legs.length - 1].t1 }
  ready() { this.runs = this.legs.some(l => l.walk && l.v > 2.2); this.span = [this.legs[0].t0, this.legs[this.legs.length - 1].t1]; return this }
  at(place, time = null) { this.here = place; this.t = time; return this }
  // Walk somewhere. `by`: be there at this time (the stop before is stretched or cut to fit). What they carry can change on the way.
  // Whoever is `idle` stops on the way about that many times. Those who follow the same line keep its rhythm.
  go(place, { by, v = this.v, via, along: line, ...more } = {}) {
    line ??= way(this.here, place, this.r, via, v < 1.25 && !this.regular && more.gait !== 'push'); const last = this.legs.at(-1), soft0 = !!last || Array.isArray(this.here), soft1 = Array.isArray(place), key = v + ' ' + soft0 + soft1, r = more.dance ? null : rng(mixed(this.seed, this.legs.length, 'pace'))
    const how = (line.hows ??= {})[key] ??= rhythm(line.length, v, soft0, soft1, r, this.idle && r ? pauses(this, line, r, more.gait === 'push') : []), lasts = how.lasts
    let t0 = this.t; if (by !== undefined) t0 = Math.max(last ? last.walk ? last.t1 : last.t0 + 2 : -1e9, by - lasts); if (last) last.t1 = t0
    this.legs.push({ ...LEGS, walk: true, line, how, v: Math.max(how.v, Math.min(v, 0.2)), soft0, soft1, t0, t1: t0 + lasts, ...more }); this.t = t0 + lasts; this.here = place; return this
  }
  // Stop here. x, z: a seat or a spot a step away from where the walk ended. dir or face: which way, or at what.
  stay(act, { until, lasts = 0, x = this.here[0], z = this.here[1], dir, face, ...more } = {}) {
    const t0 = this.t, t1 = Math.max(t0 + 0.5, until ?? t0 + lasts); dir ??= face ? Math.atan2(face[0] - x, face[1] - z) : PI
    this.legs.push({ ...LEGS, act, t0, t1, x, z, hx: this.here[0], hz: this.here[1], dir, face, ...more }); this.t = t1; return this
  }
  // Somebody who keeps this one company the whole way, `side` metres to their right and `back` metres behind.
  with(id, look, o = {}) { this.mate ??= o.side ?? 0.62; const q = new Trip(id, look, { v: this.v, side: 0.62, back: 0.05, group: this.group, member: 1, ...o }); q.legs = this.legs; return q }
}

// ---- where the plan puts someone, before anybody steps aside ----
// out: metres from the start, speed, turns of the legs of somebody of ordinary height
const W = [0, 0, 0]
function where(l, t) { const w = l.was ??= new Float64Array([NaN, 0, 0, 0]); if (w[0] === t) { W[0] = w[1]; W[1] = w[2]; W[2] = w[3]; return W }   // asked several times for each picture
  const { T, E, V, C } = l.how, n = T.length - 2, s = clamp(t - l.t0, 0, T[n + 1]); let i = l.at ?? 0; if (s < T[i] || s > T[i + 1]) { i = 0; while (i < n && s > T[i + 1]) i++; l.at = i } const q = s - T[i], d = T[i + 1] - T[i], a = d > 0 ? (V[i + 1] - V[i]) / d : 0; W[0] = E[i] + (V[i] + a * q / 2) * q; W[1] = V[i] + a * q; W[2] = C[i] + turns(V[i], a, q); w[0] = t; w[1] = W[0]; w[2] = W[1]; w[3] = W[2]; return W }
// When somebody on this walk has come so many metres.
export function reaches(l, e) { const { T, E, V } = l.how; let i = 0; while (i < E.length - 2 && E[i + 1] < e) i++; const d = T[i + 1] - T[i], a = d > 0 ? (V[i + 1] - V[i]) / d : 0, m = clamp(e - E[i], 0, E[i + 1] - E[i]); return l.t0 + T[i] + (Math.abs(a) < 1e-6 ? m / Math.max(V[i], 0.01) : (Math.sqrt(Math.max(0, V[i] * V[i] + 2 * a * m)) - V[i]) / a) }
// The stop somebody is making on the way, if any, and which way they turn for it. Company turns to each other.
const stopping = (l, t) => { const s = t - l.t0; for (const q of l.how.stops) if (s > q.t0 - 1.7 && s < q.t1 + 1.3) return q; return null }
const linked = p => p.gait === 'hand' || p.gait === 'handR' || p.gait === 'arm'
const round = (p, l, q) => { const side = (p.side ?? 0) + (l.side ?? 0), to = side ? -Math.sign(side) : Math.sign(p.mate ?? 0); return q.act === 'talk' ? to * (linked(p) || p.mate !== undefined && Math.abs(p.mate) < 0.6 ? 0.3 : 0.8) : q.turn * (p.back === undefined ? 1 : 0.6) }, there = (q, s) => smooth(q.t0 - 0.8, q.t0 + 0.9, s) * smooth(q.t1 + 1, q.t1 - 0.6, s)
const turned = (p, l, t) => { const q = stopping(l, t); return q ? round(p, l, q) * there(q, t - l.t0) : 0 }
// Two who only walk side by side fall behind a little, and catch up.
// At a shop door they go one behind the other: a companion behind whom they came with, and those who met in the hall by the side they walk on.
const file = (p, l, t) => { const back = p.side ? p.back > 0.3 || p.back < 0 || p.pet || p.rolls ? 0 : 0.75 : (l.side ?? 0) * 1.2; return back ? back * narrow(l.line, where(l, t)[0]) : 0 }
const drift = (p, l, t) => sway(p, l, t) - file(p, l, t), sway = (p, l, t) => p.side && !p.gait && !(p.back > 0.3) && !(p.back < 0) && !p.pet ? (0.2 * Math.sin(t * 0.23 + p.phase * 20) + 0.12 * Math.sin(t * 0.41 + p.phase * 31)) * smooth(0, 5, t - l.t0) * smooth(0, 5, l.t1 - t) : 0
const tmp = [0, 0, 0, 0], swung = [0, 0, 0, 0], PUSH = { side: 0, back: -2.08, legs: null }
function legAt(p, t) { const L = p.legs; let i = p.i ?? 0; if (!(L[i] && t >= L[i].t0 && t < L[i].t1)) { i = 0; while (i < L.length - 1 && t >= L[i].t1) i++; p.i = i } return i }
const first = l => l.line?.D[0] ?? l.dir ?? 0, final = l => l.line?.D.at(-1) ?? l.dir ?? 0
// While the one they keep company with stands still, a companion walks round to where they will be needed next, at an ordinary pace.
// out: which way the pair is turned, metres walked so far, speed, how far along (0 to 1)
const onto = (p, b) => { if (!(p.back < 0)) return first(b); if (b.onto === undefined) { along(b.line, -p.back, tmp); b.onto = Math.atan2(tmp[0] - b.line.X[0], tmp[1] - b.line.Z[0]) } return b.onto }   // a trolley is turned towards where it will be two metres on
function swing(p, i, t, out) {
  const l = p.legs[i]; let n = i - 1; while (n > 0 && !p.legs[n].walk) n--; const a = p.legs[n], b = p.legs[i + 1], d = a?.walk ? final(a) : b?.walk ? onto(p, b) : 0; out[0] = d; out[1] = out[2] = out[3] = 0
  if (b?.walk) { const arc = wrap(onto(p, b) - d), R = Math.hypot(p.side ?? 0, p.back ?? 0), T = Math.min(l.t1 - l.t0, Math.max(2, R * Math.abs(arc) / 0.6)), u = clamp((T - l.t1 + t) / T), k = u * u * (3 - 2 * u); out[0] = d + arc * k; out[1] = R * Math.abs(arc) * k; out[2] = R * Math.abs(arc) * 6 * u * (1 - u) / T; out[3] = u } return out }
// Whoever sets off from a spot of their own walks along with the others from where they stood, and closes up on the way: the further off, the longer it takes.
function settling(l) { if (l.finds) return l.finds; const b = l.line.B[0], q = l.side ?? 0; l.gap = [l.from[0] - l.line.X[0] - Math.cos(b) * q, l.from[1] - l.line.Z[0] + Math.sin(b) * q]; return l.finds = clamp(Math.hypot(...l.gap) * 4.2, 1.9, Math.max(1.9, (l.t1 - l.t0) * 0.7)) }
// out: x, z, heading, speed over the floor, calm heading
function plan(p, t, out) {
  const i = legAt(p, t), l = p.legs[i]
  if (l.walk) {
    const w = where(l, t), v = w[1], e = w[0] - (p.back ?? 0) + drift(p, l, t), was = i > 0 && p.legs[i - 1].walk ? p.legs[i - 1].line : null, late = was && e < 0; along(late ? was : l.line, late ? was.length + e : e, tmp); let d = tmp[2]; const b = tmp[3]; let x = tmp[0], z = tmp[1]; const past = late ? 0 : e < 0 ? e : Math.max(0, e - l.line.length); if (past) { x += Math.sin(d) * past; z += Math.cos(d) * past }
    let side = (p.side ?? 0) + (l.side ?? 0); if (side) { side *= 1 - 0.85 * narrow(l.line, e); const o = was ? turn(final(p.legs[i - 1]), b, smooth(0, 1.2, t - l.t0)) : b; x += Math.cos(o) * side; z -= Math.sin(o) * side }
    if (l.from) { const k = 1 - smooth(0, settling(l), t - l.t0); if (k > 0) { x += l.gap[0] * k; z += l.gap[1] * k } }
    if (p.back < 0 && t - l.t0 < 1.6 && i > 0 && !p.legs[i - 1].walk) { const a = onto(p, l), k = 1 - smooth(0, 1.6, t - l.t0); if (!l.slip) { along(l.line, -p.back, tmp); l.slip = [l.line.X[0] - Math.sin(a) * p.back - tmp[0], l.line.Z[0] - Math.cos(a) * p.back - tmp[1], a] } x += l.slip[0] * k; z += l.slip[1] * k; d = d + wrap(a - d) * k }
    out[0] = x; out[1] = z; out[2] = d; out[3] = v / (Math.abs(x) < 9.7 && z > 59.4 ? 1 + 0.5 * smooth(59.4, 60.6, z) * smooth(69.1, 67.9, z) : 1); out[4] = b; return i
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
// One step cycle. While a foot carries weight it moves back under the body exactly as fast as the body moves on, so it stays put on the floor.
// A stroll is not a slow march: short steps, feet that hardly leave the floor, the knee nearly straight over the foot that carries, the
// weight going from side to side, arms that hang and swing a little. own: 0 to 1, how much of that somebody has.
function stepping(P, c, v, rate, h, kid, own = 0.5, running = v > 2.5) {
  const len = stride(v, h, kid) / h, duty = running ? 0.38 : 0.6, A = Math.min(duty * len / 2, 0.5) * lerp(0.3, 1, rate), near = u => { u = frac(u); return u < duty ? Math.abs(A - 2 * A * u / duty) : 9 }, low = Math.sqrt(0.7276 - A * A)
  const H = running ? Math.min(0.852, Math.sqrt(0.7396 - (A * 0.94) ** 2) + 0.012) - 0.05 : lerp(low, Math.sqrt(0.7276 - Math.min(near(c), near(c + 0.5), A) ** 2), 0.6), lift = running ? 0.3 : 0.022 + 0.045 * v
  const foot = (o, u) => { u = frac(u); if (u < duty) { limb(o, A - 2 * A * u / duty, H); return A - 2 * A * u / duty } const q = (u - duty) / (1 - duty), f = -A + 2 * A * smooth(0, 1, q); limb(o, f, H - lift * rate * Math.sin(PI * Math.min(1, q * 1.08))); return f }
  const f = foot(P.L, c) / Math.max(A, 0.05), s = (running ? 0.8 : (0.09 + 0.15 * Math.min(v, 1.6)) * (0.6 + 0.8 * own)) * rate; foot(P.R, c + 0.5)
  if (running) { set(P.AL, [-s * f, 0.2, 1.25]); set(P.AR, [s * f, 0.2, 1.25]) } else { set(P.AL, [-s * f, 0.07, 0.2 + 0.2 * Math.max(0, -f) * rate, -0.06]); set(P.AR, [s * f, 0.07, 0.2 + 0.2 * Math.max(0, f) * rate, -0.06]) }
  const roll = running ? 0 : Math.cos(TAU * (c - duty / 2)) * rate * (0.6 + 0.8 * own); P.lean = (running ? 0.28 : 0.01 + v * 0.022) * rate; P.twist = (running ? 0.12 : 0.05) * f * rate; P.sway = -0.034 * roll; P.shift = -0.014 * roll; P.nod = running ? 0 : 0.04; P.look = 0; P.spread = 0; P.seat = undefined; P.turn = 0; return f * rate }
const shuffle = (p, e, v, rate) => stepping(PACES, e / stride(v, p.look.h ?? 1, p.look.kid) + p.phase, v, rate, p.look.h ?? 1, p.look.kid)
// Looking about: a while one way, a while another, and mostly ahead. Eyes rest on things.
function glance(p, t, per, wide, ahead) { const q = t / per + p.phase * 50, k = Math.floor(q), to = k => { const m = mixed(p.seed, k, 'glance') % 1000 / 1000; return m < ahead ? 0 : wide * (0.45 + 0.55 * frac(m * 37)) * (frac(m * 91) < 0.5 ? -1 : 1) }; return lerp(to(k - 1), to(k), smooth(0, 1.3 / per, q - k)) }
// how an arm goes when the hand is full; f swings with the step
const FULL = { case: f => [0.1 * f, 0.16, 0.1], brief: f => [0.2 * f, 0.14, 0.12], big: f => [0.06 * f, 0.18, 0.08], rolled: f => [0.25 * f, 0.09, 0.15], brolly: f => [0.25 * f, 0.09, 0.15], cane: f => [0.18 + 0.32 * f, 0.12, 0.35], handbag: () => [0.5, 0.1, 1.45, -0.5], hatbox: f => [0.1 * f, 0.13, 0.2], roll: f => [0.35 * f, 0.08, 0.4], news: () => [0.7, 0.06, 1.35, -0.35], book: () => [0.6, 0.06, 1.45, -0.45], flowers: () => [0.62, 0.08, 1.45, -0.4], parcel: () => [0.35, 0.06, 1.35, -0.4], kit: () => [1.2, 0.3, 1.9], cup: () => [0.5, 0.08, 1.5, -0.45], lantern: f => [0.25 + 0.05 * f, 0.18, 0.5], flag: f => [0.2 * f, 0.07, 0.2] }
const HANDS = [
  [[-0.08, 0.3, 0.55, -0.55], [-0.1, 0.28, 0.5, -0.5]], [[0.5, 0.06, 1.35, -0.8], [0.62, 0.05, 1.3, -0.8]], [[-0.3, 0.62, 1.05, -1.35], [0.05, 0.12, 0.35]], [[-0.45, 0.12, 0.45, -0.5], [-0.48, 0.12, 0.5, -0.5], -0.03],
  [[0.35, 0.05, 1.45, -0.6], [0.75, 0.12, 2.0, -0.35], 0, 0.1], [[0.1, 0.14, 0.4], [0.95, 0.35, 1.2, -0.1], 0, -0.06], [[0.75, 0.38, 0.9, 0.1], [0.8, 0.4, 0.8, 0.1], 0.06], [[0.55, 0.1, 1.55, -0.6], [0, 0.2, 0.5, -0.4], 0, 0.42],
  [[0.05, 0.14, 0.3], [2.0, 0.25, 0.25], 0, -0.2], [[-0.05, 0.28, 0.5, -0.45], [2.1, 0.45, 1.35, -0.5]], [[0.02, 0.1, 0.2], [0.05, 0.1, 0.25]]]
const MOODS = { wait: [0, 1, 2, 3, 4, 7, 7, 9, 10, 10], board: [0, 1, 2, 3, 4, 8, 10], queue: [0, 1, 3, 7, 9, 10, 10], listen: [0, 1, 2, 3, 4, 10] }
// People who stand never stand quite still: every quarter of a minute or so the weight goes to the other leg and the hands find something else to do,
// and in between somebody scratches, yawns or puts a hat straight. arms: right arm, nod
const FIDGET = [[[1.85, 0.32, 2.0, -0.5], 0.12], [[1.3, 0.16, 2.1, -0.62], -0.12], [[1.2, 0.1, 2.0, -0.62], 0.1], [[0.5, 0.05, 1.5, -0.7], 0.22]]
function moment(p, l, k, mood) {
  const key = k * 8192 + (l.n === undefined ? legIndex(p, l) : 1024 * (l.n + 1) + legIndex(p, l.leg)), was = p.moments ??= new Map(); let m = was.get(key); if (m) return m
  const r = rng(mixed(p.seed, k, l.born ?? l.t0)), side = (k & 1) ^ (p.seed & 1) ? 1 : -1, bend = 0.12 + r() * 0.24, h = HANDS[MOODS[mood][Math.floor(r() * MOODS[mood].length)]], away = mood === 'wait' ? 1 : mood === 'board' ? 0.5 : 0.35
  m = { L: side < 0 ? [0, 0.01] : [0.06 + bend * 0.5, bend], R: side < 0 ? [0.06 + bend * 0.5, bend] : [0, 0.01], AL: h[0], AR: h[1], lean: h[2] ?? 0, nod: (h[3] ?? 0) + (mood === 'board' ? -0.26 : 0) + (r() - 0.4) * 0.14, look: (r() - 0.5) * 1.2 * (mood === 'board' ? 0.3 : away), twist: (r() - 0.5) * 0.4, shift: side * -(0.02 + r() * 0.03), spread: 0.015 + r() * 0.045, sway: side * (0.03 + r() * 0.05), turn: (r() - 0.5) * 1.1 * away }
  m.fidget = r() < 0.3 ? FIDGET[Math.floor(r() * 4)] : null; m.when = 3 + r() * 4
  if (was.size > 6) was.delete(was.keys().next().value); was.set(key, m); return m
}
const legIndex = (p, l) => p.legs.indexOf(l)
for (const h of [...HANDS, ...FIDGET]) for (const a of h) if (Array.isArray(a)) while (a.length < 4) a.push(0)
const mix4 = (o, a, b, k) => { o[0] = a[0] + (b[0] - a[0]) * k; o[1] = a[1] + (b[1] - a[1]) * k; o[2] = a[2] + (b[2] - a[2]) * k; o[3] = a[3] + (b[3] - a[3]) * k }
function blend(P, a, b, k) {
  P.L[0] = lerp(a.L[0], b.L[0], k); P.L[1] = lerp(a.L[1], b.L[1], k); P.R[0] = lerp(a.R[0], b.R[0], k); P.R[1] = lerp(a.R[1], b.R[1], k); mix4(P.AL, a.AL, b.AL, k); mix4(P.AR, a.AR, b.AR, k)
  P.lean = lerp(a.lean, b.lean, k); P.nod = lerp(a.nod, b.nod, k); P.look = lerp(a.look, b.look, k); P.twist = lerp(a.twist, b.twist, k); P.shift = lerp(a.shift, b.shift, k); P.spread = lerp(a.spread, b.spread, k); P.sway = lerp(a.sway, b.sway, k); P.turn = lerp(a.turn, b.turn, k)
}
// The way somebody stands holds for a quarter of a minute: which, since when and until when is kept until then.
function standing(P, p, l, s, mood) {
  let q = p.stands; if (!q || q.l !== l || q.mood !== mood || s < q.from || s >= q.to) {
    const per = p.per * (mood === 'talk' ? 0.7 : 1), edge = k => k <= 0 ? -9 : (k + (frac(Math.sin(k * 12.9 + p.phase * 78) * 437.5) - 0.5) * 0.6) * per; let k = Math.floor(s / per + 0.5); if (s < edge(k)) k--; else if (s >= edge(k + 1)) k++
    q = p.stands = { l, mood, k, from: edge(k), to: edge(k + 1), a: k > 0 ? moment(p, l, k - 1, mood) : null, b: moment(p, l, k, mood) } }
  const { a, b, k } = q, since = s - q.from; if (since < 1.8 && k > 0) blend(P, a, b, smooth(0, 1.8, since)); else blend(P, b, b, 0); P.seat = undefined
  if (b.fidget && k >= 0) { const x = Math.min(since, k ? since : s) - b.when, g = smooth(0, 1, x) * smooth(3, 2, x) * smooth(0, 1, q.to - s); if (g > 0) { mix4(P.AR, P.AR, b.fidget[0], g); P.nod = lerp(P.nod, b.fidget[1], g) } }
  return P }
const wave = (t, a, b = 0) => Math.sin(t * a + b)
// left arm, right arm, how busy the hands are, nod, look
const DESK = [[[0.9, 0.15, 0.7, 0], [0.82, 0.12, 0.9, 0], 0.1, 0.1, 0], [[0.9, 0.15, 0.7, 0], [1.55, 0.42, 0.1, 0], 0.2, -0.04, 0.55], [[0.72, 0.06, 1.15, -0.4], [0.78, 0.1, 1.05, -0.3], 1, 0.3, 0], [[0.6, 0.3, 1.5, 0.1], [0.62, 0.32, 1.45, 0.1], 0.9, 0, -0.12], [[1.5, 0.45, 0.15, 0], [0.85, 0.12, 0.75, 0], 0.2, -0.04, -0.55], [[0.95, 0.2, 0.6, 0], [0.7, 0.1, 1.7, -0.5], 0.2, 0.16, 0.15]]

// ---- what people do when they stop. s: seconds since they began, u: seconds left, t: the clock ----
const lean = (P, k) => { P.lean = lerp(P.lean, 0.14, k); P.look *= 0.4; P.turn *= 0.15 }
function seated(P, p, l, s, u) { // down onto the seat, and up again
  const k = smooth(1.3, 2.7, s) * smooth(1.3, 2.7, u), hip = lerp(0.87, l.low ?? 0.5, k), kick = p.seed % 3 === 0 ? 0.12 : 0; P.seat = k > 0.001 ? hip : undefined; const drop = hip - 0.065 - (l.rest ?? 0) * k; limb(P.L, lerp(0.02, 0.44, k), drop); limb(P.R, lerp(-0.02, 0.44 + kick, k), drop - kick * 0.3 * k); P.lean = lerp(0, l.back ?? 0.03, k) + 0.42 * Math.sin(PI * clamp(k)); P.shift = P.sway = P.twist = P.spread = P.turn = 0; return k }
const ACTS = {
  wait: (P, p, l, s, u, t) => { standing(P, p, l, s, 'wait') },
  board: (P, p, l, s, u, t) => { standing(P, p, l, s, 'board') },
  queue: (P, p, l, s) => { standing(P, p, l, s, 'queue') },
  serve: (P, p, l, s, u, t) => { standing(P, p, l, s, 'queue'); lean(P, 1); const g = wave(t, 1.3, p.phase * 9); set(P.AL, [0.85, 0.12, 0.75]); const pay = smooth(3.5, 2.8, u); set(P.AR, [lerp(0.85 + 0.15 * g, 1.15, pay), lerp(0.1, 0.05, pay), lerp(0.75 - 0.25 * g, 0.3, pay)]); P.nod = 0.1 + 0.05 * g },
  // Across the information desk both sides are always at it: listening, leafing, explaining, pointing the way.
  desk: (P, p, l, s, u, t) => { standing(P, p, l, s, 'queue'); lean(P, 1); const q = t / (6 + p.phase * 4) + p.phase * 9, k = Math.floor(q), a = DESK[mixed(p.seed, k - 1) % DESK.length], b = DESK[mixed(p.seed, k) % DESK.length], m = smooth(0, 0.18, q - k), g = wave(t, 1.6, p.phase * 9)
    for (let i = 0; i < 4; i++) { P.AL[i] = lerp(a[0][i], b[0][i], m); P.AR[i] = lerp(a[1][i], b[1][i], m) } const busy = lerp(a[2], b[2], m); P.AL[2] += busy * 0.16 * g; P.AR[2] -= busy * 0.2 * wave(t, 1.9, p.phase * 5); P.nod += lerp(a[3], b[3], m); P.look += lerp(a[4], b[4], m); P.twist += lerp(a[4], b[4], m) * 0.35 },
  talk: (P, p, l, s, u, t) => { standing(P, p, l, s, 'listen'); P.turn *= 0.3; P.look *= 0.5
    const n = l.of ?? 2, slot = 7, k = Math.floor(t / slot), who = q => mixed((l.born ?? l.t0) | 0, l.key ?? p.group, q) % n, on = q => who(q) === p.member % n ? 1 : 0, w = lerp(on(k - 1), on(k), smooth(0, 1.2, t - k * slot))
    const g = wave(t, 2.7, p.phase * 7) * 0.5 + wave(t, 1.6, p.phase * 3) * 0.5, both = q => mixed(p.seed, q) % 3 === 0 ? 1 : 0, big = w * lerp(both(k - 1), both(k), smooth(0, 1.2, t - k * slot)); P.nod += lerp(0.05 * Math.max(0, wave(t, 2.6, p.phase * 5)) * Math.max(0, wave(t, 0.5, p.phase * 11)), 0.02 * g, w)
    if (w > 0.01) { const R = [lerp(0.85, 1.05, g), 0.3 + 0.1 * g, 1.05 - 0.35 * g, -0.05]; for (let i = 0; i < 4; i++) P.AR[i] = lerp(P.AR[i], R[i], w); if (big > 0) for (let i = 0; i < 4; i++) P.AL[i] = lerp(P.AL[i], [0.8 - 0.15 * g, 0.34, 0.95 + 0.25 * g, 0][i], big); P.lean = lerp(P.lean, 0.06, w) } },
  hug: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'listen'); const k = smooth(0, 1, s) * smooth(0, 0.7, u), fem = p.look.fem, A = fem ? [[1.9, 0.1, 0.35, -0.3], [1.8, 0.1, 0.5, -0.4]] : [[1.1, -0.1, 0.55, -0.4], [1, 0, 0.7, -0.5]]; for (let i = 0; i < 4; i++) { P.AL[i] = lerp(P.AL[i], A[0][i] ?? 0, k); P.AR[i] = lerp(P.AR[i], A[1][i] ?? 0, k) } P.lean = 0.11 * k; P.nod = (fem ? -0.2 : 0.28) * k; P.look = P.turn = P.twist = 0; P.sway = 0.03 * wave(t, 1.3) },
  shake: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'listen'); const k = smooth(0.1, 0.7, s) * smooth(0, 0.6, u); for (let i = 0; i < 4; i++) P.AR[i] = lerp(P.AR[i], [0.75 + 0.07 * wave(t, 8.5) * smooth(2.4, 1.2, s), 0.05, 0.35, -0.1][i], k); P.lean = 0.07 * k; P.look = P.turn = 0 },
  wave: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'listen'); set(P.AR, [2.75, 0.28 + 0.2 * wave(t, 5.6), 0.25]); P.look = P.turn = 0; P.nod = -0.1 },
  watch: (P, p, l, s) => { standing(P, p, l, s, 'queue'); set(P.AL, HANDS[7][0]); P.nod = 0.42; P.look = 0.1 },
  clock: (P, p, l, s) => { standing(P, p, l, s, 'queue'); P.nod = -0.16; P.look = 0; P.turn = 0 },
  look: (P, p, l, s, u, t) => { standing(P, p, l, s, 'wait'); P.look = glance(p, t, 5.5, 0.85, 0.3); P.turn = 0.35 * glance(p, t - 0.5, 11, 1, 0.3); P.nod = -0.08 },
  tiptoe: (P, p, l, s, u, t) => { standing(P, p, l, s, 'listen'); P.look = glance(p, t, 3.2, 0.5, 0.35); P.nod = -0.2; P.lean = 0.05 },
  sit: (P, p, l, s, u, t) => { const k = seated(P, p, l, s, u), q = l.how ?? p.seed % 5; set(P.AL, [0.45, 0.12, 0.8, -0.3]); set(P.AR, [0.4, 0.12, 0.9, -0.35]); P.nod = 0.05; P.look = 0.5 * wave(t, 0.11, p.phase * 9) * wave(t, 0.23, p.phase * 5)
    if (q === 0) { set(P.AL, [0.7, 0.1, 1.2 + 0.05 * wave(t, 0.7), -0.3]); set(P.AR, [0.65, 0.1, 1.25, -0.35]); P.nod = 0.25; P.look = -0.1 } else if (q === 1) { P.nod = lerp(0.05, 0.5, k) + 0.04 * wave(t, 1.2); P.look = 0.1; P.lean += 0.1 * k } else if (q === 2) { P.lean += 0.22 * k; set(P.AL, [0.75, 0.08, 0.9, -0.4]); set(P.AR, [0.75, 0.08, 0.9, -0.4]) } },
  perch: (P, p, l, s, u, t) => { seated(P, p, l, s, u); set(P.AL, [0.6, 0.1, 1.1, -0.4]); const g = wave(t, 0.5, p.phase * 9); const sip = smooth(0.4, 0.75, g); set(P.AR, [lerp(0.75, 1.15, sip), 0.1, lerp(1.0, 1.9, sip), lerp(-0.35, -0.4, sip)]); P.nod = 0.05; P.look = 0.3 * wave(t, 0.31, p.phase * 5); P.turn = 0 },
  chess: (P, p, l, s, u, t) => { seated(P, p, l, s, u); const n = Math.floor(t / 14 + p.member * 0.5), q = frac(t / 14 + p.member * 0.5), m = q < 0.16 ? Math.sin(q / 0.16 * PI) : 0; set(P.AL, [0.55, 0.1, 1.5, -0.5]); set(P.AR, [lerp(0.6, 1.1, m), 0.1, lerp(1.5, 0.5, m), -0.4]); P.nod = 0.3 - 0.1 * m * (n % 3 === 0); P.look = 0; P.twist = l.toward ? l.toward * (p.member ? -1 : 1) * 0.5 : 0; P.lean += 0.12 },
  read: (P, p, l, s, u, t) => { standing(P, p, l, s, 'queue'); set(P.AL, [0.75, 0.08, 1.25, -0.35]); set(P.AR, [0.72, 0.08, 1.2, -0.35]); P.nod = 0.32; P.look = 0.08 * wave(t, 0.8); P.turn *= 0.3 },
  sell: (P, p, l, s, u, t) => { standing(P, p, l, s, 'queue'); const c = smooth(-0.2, 0.3, wave(t, 0.45, p.phase * 9)); set(P.AR, [lerp(0.9, 2.75, c), 0.18 + 0.1 * wave(t, 5) * c, lerp(1.0, 0.25, c)]); set(P.AL, [0.5, 0.25, 1.5]); P.turn = 0.8 * wave(t, 0.21, 2); P.look = glance(p, t, 4, 0.6, 0.3); P.nod = -0.08 },
  sweep: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'queue'); broom(P, t); P.turn = 0.3 * wave(t, 1.6) },
  flag: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'queue'); const k = smooth(0, 0.6, s) * smooth(0, 0.6, u); for (let i = 0; i < 4; i++) P.AR[i] = lerp(P.AR[i], [2.7, 0.2 + 0.15 * wave(t, 6), 0.1, 0][i], k); P.nod = -0.1; P.look = P.turn = 0 },
  pick: (P, p, l, s, u, t) => { const k = smooth(0, 1.1, s) * smooth(0, 1.1, u), g = wave(t, 1.6, p.phase * 5), hip = lerp(0.88, 0.42, k); limb(P.L, 0.22 * k, hip - 0.065); limb(P.R, -0.12 * k, hip - 0.065); P.seat = k > 0.001 ? hip : undefined; P.lean = 0.75 * k; P.nod = -0.1; P.look = 0.3 * g; P.turn = 0.4 * g * k; P.shift = P.sway = P.twist = P.spread = 0; set(P.AL, [lerp(0.1, 0.75 + 0.2 * g, k), 0.12, 0.25]); set(P.AR, [lerp(0.1, 0.75 - 0.25 * g, k), 0.12, 0.25]) },
  lift: (P, p, l, s, u, t) => { const k = smooth(0, 0.6, s) * smooth(0, 0.75, u), hip = lerp(0.88, 0.58, k); limb(P.L, 0.16 * k, hip - 0.065); limb(P.R, -0.1 * k, hip - 0.065); P.seat = k > 0.001 ? hip : undefined; P.lean = 0.5 * k; P.nod = 0; P.look = P.turn = 0; P.shift = P.sway = P.twist = P.spread = 0; set(P.AL, [lerp(0.35, 1.0, k), 0.1, lerp(0.5, 0.3, k), -0.1]); set(P.AR, [lerp(0.35, 1.0, k), 0.1, lerp(0.5, 0.3, k), -0.1]) },
  shine: (P, p, l, s, u, t) => { const k = smooth(0, 0.9, s) * smooth(0, 0.9, u), g = wave(t, 9), hip = lerp(0.88, 0.4, k); limb(P.L, 0.3 * k, hip - 0.065); limb(P.R, -0.2 * k, hip - 0.065); P.seat = k > 0.001 ? hip : undefined; P.lean = 0.45 * k; P.nod = 0.2; P.look = 0; P.turn = 0; P.shift = P.sway = P.twist = P.spread = 0; set(P.AL, [0.75 + 0.14 * g * k, 0.1, 0.4]); set(P.AR, [0.75 - 0.14 * g * k, 0.1, 0.4]) },
  // brass, a drum, and the one who beats time
  blow: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'listen'); const what = l.cL ?? l.cR, b = wave(t, 4.6), k = smooth(0, 0.8, s) * smooth(0, 0.8, u), A = { cornet: [[1.32, 0.12, 1.15, -0.75], [1.36, 0.1, 1.05, -0.7]], bone: [[1.3, 0.12, 1.2, -0.7], [1.15 + 0.28 * wave(t, 2.3, p.phase * 5), 0.08, 0.45, -0.35]], tuba: [[0.75, 0.3, 1.2, -0.7], [0.7, 0.35, 1.35, -0.7]], drum: [[0.55, 0.5, 1.25 + 0.25 * b, -0.35], [0.55, 0.55, 1.2 - 0.4 * b, -0.35]], baton: [[1.0 + 0.3 * wave(t, 2.3), 0.4, 0.8 + 0.3 * b, -0.2], [1.25 + 0.35 * wave(t, 2.3, 1), 0.35 + 0.2 * b, 0.9, -0.2]] }[what]
    for (let i = 0; i < 4; i++) { P.AL[i] = lerp(P.AL[i], A[0][i], k); P.AR[i] = lerp(P.AR[i], A[1][i], k) } P.lean = 0.03 * wave(t, 2.3, p.phase * 2) - 0.02 * k; P.nod = what === 'cornet' || what === 'bone' ? -0.08 : 0.06 * b; P.look = P.turn = 0; P.sway = 0.02 * wave(t, 2.3) },
  play: (P, p, l, s, u, t) => { seated(P, p, l, s, u); const g = wave(t, 2.3); set(P.AL, [0.95, 0.2, 1.5 + 0.12 * wave(t, 0.9), -0.4]); set(P.AR, [0.7, 0.35 + 0.22 * g, 0.75, -0.25]); P.lean += 0.05 * wave(t, 1.15); P.nod = 0.15 + 0.05 * wave(t, 2.3); P.look = 0.2 * wave(t, 0.4); P.L[0] += 0.08; P.spread = 0.12 },
  // the bag goes up a little and the shoulder settles under it; or a hand goes over the pockets: ticket, purse, keys
  hitch: (P, p, l, s, u, t) => { standing(P, p, l, s, 'queue'); const k = smooth(0.4, 1.3, s) * smooth(0.3, 1.2, u); P.lean += 0.12 * k; P.nod += 0.22 * k; for (let i = 0; i < 4; i++) { P.AL[i] = lerp(P.AL[i], [0.55, 0.05, 1.1, -0.5][i], k); P.AR[i] = lerp(P.AR[i], [0.6, 0.12, 1.0 + 0.12 * wave(t, 2.2), -0.4][i], k) } },
  pat: (P, p, l, s, u, t) => { standing(P, p, l, s, 'queue'); const k = smooth(0.3, 1.1, s) * smooth(0.2, 1, u), g = smooth(-0.3, 0.3, wave(t, 1.7, p.phase * 5)); P.nod += 0.3 * k; for (let i = 0; i < 4; i++) { P.AR[i] = lerp(P.AR[i], [lerp(0.35, 0.8, g), 0.16, lerp(0.8, 1.75, g), -0.6][i], k); P.AL[i] = lerp(P.AL[i], [lerp(0.5, 0.2, g), 0.2, lerp(1.4, 0.7, g), -0.5][i], k) } },
  puff: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'listen'); const k = smooth(0, 0.5, s) * smooth(0, 1.4, u), b = 0.03 * wave(t, 6.5); P.lean = 0.55 * k + b; set(P.AL, [0.5 * k, 0.15, 0.25]); set(P.AR, [0.5 * k, 0.15, 0.25]); P.nod = -0.2 * k; P.look = P.turn = 0 },
  cry: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'listen'); set(P.AL, [1.2, 0.1, 2.0, -0.5]); set(P.AR, [1.2, 0.1, 2.0 + 0.1 * wave(t, 5), -0.5]); P.nod = 0.3; P.look = P.turn = 0; P.sway = 0.03 * wave(t, 6) },
  serveOut: (P, p, l, s, u, t) => { standing(P, p, l, 0, 'listen'); set(P.AL, [0.95, 0.15, 0.9, -0.1]); set(P.AR, [1.0, 0.1, 0.6]); P.lean = 0.16; P.look = P.turn = 0 }
}
const broom = (P, t) => { const g = wave(t, 1.6); set(P.AL, [0.7 + 0.1 * g, 0.1, 0.5, -0.2]); set(P.AR, [0.4 - 0.1 * g, 0.1, 1.0, -0.4]); P.lean = 0.2; P.nod = 0.15 }
const GAIT = { hold: P => { P.lean = -0.06; set(P.AL, [0.75, 0.08, 0.85, -0.25]); set(P.AR, [0.75, 0.08, 0.85, -0.25]) }, push: P => { P.lean = 0.24; set(P.AL, [0.95, 0.05, 0.25]); set(P.AR, [0.95, 0.05, 0.25]) }, broom: (P, t) => broom(P, t), hand: P => set(P.AL, [0.12, 0.42, 0.12]), handR: P => set(P.AR, [0.12, 0.42, 0.12]), up: P => { set(P.AR, [2.5, 0.35, 1.1, -0.3]); P.look = 0; P.nod = -0.12 }, old: P => { P.lean += 0.14 }, arm: P => set(P.AR, [0.35, 0.05, 1.5, -0.4]) }
const HELD = new Set(['hitch', 'pat', 'wait', 'board', 'queue', 'talk', 'watch', 'clock', 'look', 'tiptoe', 'desk', 'serve', 'hug', 'shake', 'wave', 'puff', 'flag'])

const PACES = blank()
const holds = (p, l, hand) => { const q = p.legs.owner === p && l[hand] !== undefined ? l[hand] : p[hand]; return p.legs.owner === p && l.down && q === l.down ? null : q }
// What is in each hand, and how much of it: a paper unfolds, a purchase goes into a pocket. Nothing is simply there, or gone. What is put down
// on the floor, or taken up from it, goes straight from hand to floor (see world.js).
function gear(p, i, t, out) {
  const l = p.legs[i], a = p.legs[i - 1], s = t - l.t0
  for (const k of [0, 1]) { const hand = k ? 'cR' : 'cL'; let now = holds(p, l, hand), g = 1; if (a && s < 1.1) { const was = holds(p, a, hand); if (was !== now && !(l.down && was === l.down) && !(a.down && now === a.down)) { if (was && s < 0.5) { now = was; g = smooth(0.5, 0, s) } else g = smooth(was ? 0.5 : 0, was ? 1.1 : 0.8, s) } } out[k] = now; out[k + 2] = g }
  return out }
const GEAR = [null, null, 1, 1], STICKY = new Set(['hand', 'handR', 'arm', 'push', 'hold', 'broom']), REST = blank()
const laden = (P, act, cL, cR) => { if (cL && FULL[cL] && act !== 'hug') set(P.AL, FULL[cL](0)); if (cR && FULL[cR] && !['hug', 'shake', 'wave', 'flag', 'serve', 'desk'].includes(act)) set(P.AR, FULL[cR](0)); if (cL === 'case' && act !== 'hug') P.lean *= 0.7 }
function limbs(P, p, i, t) {
  const l = p.legs[i], [cL, cR] = gear(p, i, t, GEAR)
  if (l.walk) {
    const w = where(l, t), v = w[1], rate = clamp(v / (0.55 * l.v)), h = p.look.h ?? 1, c = (w[2] + drift(p, l, t) / stride(v, 1)) / (h * (p.look.kid ? 1.1 : 1)), own = frac(p.phase * 13.7), f = stepping(P, (p.flip && l.dance ? -c : c) + p.phase, v, rate, h, p.look.kid, own, l.v > 2.5)
    P.look = glance(p, t, 5 + p.phase * 4, 0.6, 0.5) * rate; if (p.hands === 'behind' && !cL && !cR) { set(P.AL, [-0.45 - 0.03 * f, 0.12, 0.45, -0.5]); set(P.AR, [-0.48 + 0.03 * f, 0.12, 0.5, -0.5]) } else if (p.hands === 'pocket' && !cL) set(P.AL, [0.03 - 0.06 * f, 0.17, 0.42, -0.3])
    if (cL && FULL[cL]) set(P.AL, FULL[cL](-f)); if (cR && FULL[cR]) set(P.AR, FULL[cR](f)); const g = l.gait ?? p.gait; if (g) for (const q of g.split(' ')) GAIT[q]?.(P, t)
    const q = l.how.stops.length ? stopping(l, t) : null, k = q ? smooth(0.7, 0.12, v / l.v) : 0
    if (k > 0) { q.leg = l; const act = q.act !== 'talk' && p.back !== undefined ? 'wait' : q.act, s = t - l.t0; ACTS[act](REST, p, q, Math.max(0, s - q.t0), Math.max(0, q.t1 - s), t); laden(REST, act, cL, cR); const A = Math.abs(round(p, l, q)), z = there(q, s), m = 2.4 * z * (1 - z) * smooth(0.35, 0.9, A); if (m > 0) { shuffle(p, A * z * 0.3, 0.5, 0.7); for (const q of ['L', 'R']) for (const j of [0, 1]) REST[q][j] = lerp(REST[q][j], PACES[q][j], m) } blend(P, P, REST, k); if (g) for (const q of g.split(' ')) if (STICKY.has(q)) GAIT[q](P, t) }
  }
  else { const act = (l.acts?.[p.member] ?? l.act), s = t - l.t0, u = l.t1 - t; ACTS[act](P, p, l, s, u, t); P.lean += 0.006 * wave(t, 1.5, p.phase * 9); P.look += 0.05 * wave(t, 0.41, p.phase * 11)
    if (HELD.has(act)) laden(P, act, cL, cR)
    if (l.down && P.seat === undefined) stoop(P, p, i, t)
    if ((p.side || p.back) && P.seat === undefined && !p.rolls) { const [, e, v] = swing(p, i, t, swung), rate = smooth(0.05, 0.35, v); if (rate > 0) { const f = shuffle(p, e, Math.max(0.4, v), rate); if (cL && FULL[cL]) set(PACES.AL, FULL[cL](-f)); if (cR && FULL[cR]) set(PACES.AR, FULL[cR](f)); blend(P, P, PACES, rate) } } }
  // Two small steps to the seat, and two away from it.
  if (!l.walk && (l.hx !== l.x || l.hz !== l.z)) { const s = t - l.t0, u = l.t1 - t; if (s < 1.9 || u < 1.7) { const D = Math.hypot(l.hx - l.x, l.hz - l.z), on = s < 1.9, q = on ? (s - 0.2) / 1.7 : (u - 0.1) / 1.6, w = clamp(6 * q * (1 - q)) * smooth(0.5, 0.2, P.seat === undefined ? 0 : (0.87 - P.seat) / 0.37); if (q > 0 && q < 1 && w > 0) { shuffle(p, D * smooth(0, 1, q) * (on ? 1 : -1), 0.6, 0.8); for (const k of ['L', 'R']) for (const m of [0, 1]) P[k][m] = lerp(P[k][m], PACES[k][m], w) } } }
  if (l.dance) { const near = [0.95, 0.25, 0.75, -0.55], out = [1.25, 1.15, 0.35, -0.1]; set(P.AL, p.flip ? [1.15, 0.2, 0.5, -0.4] : out); set(P.AR, p.flip ? out : near); P.AL[1] = p.flip ? 0.2 : 1.05; P.nod = 0; P.look = p.flip ? 0.25 : -0.25; P.sway = 0.03 * wave(t, 2.3) }
  if (p.brolly) umbrella(P, p, t)
}
// Something is put down on the floor beside them, and taken up again: down with it, and up. bag(): how far it has got, 0 in the hand, 1 on the floor.
const LOW = new Set(['sit', 'perch', 'stool', 'chess', 'play', 'pick']), span = (p, i) => { const L = p.legs; let a = i, b = i; while (L[a - 1]?.down) a--; while (L[b + 1]?.down) b++; return [a, b] }
export function bag(p, t) { const i = legAt(p, t), [a, b] = span(p, i), L = p.legs, was = L[a - 1] ?? L[b + 1], q = L[i].down, hand = j => L[j] && ((L[j].cL !== undefined ? L[j].cL : p.cL) === q ? 0 : 1); return { k: smooth(0.1, 0.8, t - L[a].t0) * smooth(0.1, 0.8, L[b].t1 - t), hand: t - L[a].t0 < 1.5 || !L[b + 1] ? hand(a - 1) : hand(b + 1), was: hand(a - 1) ?? hand(b + 1), leg: L[a], what: q } }
function stoop(P, p, i, t) {
  const [a, b] = span(p, i), L = p.legs, on = t - L[a].t0, off = L[b].t1 - t, bend = (x, l) => { const w = LOW.has(l.act) ? 1.25 : 1.9; return smooth(0, 0.65, x) * smooth(w, w - 0.6, x) }, k = Math.max(bend(on, L[a]), bend(off, L[b])); if (k <= 0) return
  const { hand } = bag(p, t), A = hand ? P.AR : P.AL, hip = 0.805 - 0.17 * k; limb(PACES.L, 0.14, hip); limb(PACES.R, -0.12, hip); for (const q of ['L', 'R']) for (const j of [0, 1]) P[q][j] = lerp(P[q][j], PACES[q][j], k); P.lean = lerp(P.lean, 0.5, k); P.nod = lerp(P.nod, 0.1, k); P.look *= 1 - k; const down = [0.42, 0.12, 0.05, 0]; for (let j = 0; j < 4; j++) A[j] = lerp(A[j], down[j], k) }
// An umbrella comes down as they come in: folded, held out and shaken, then carried. It goes up again just before the door.
// open: 0 furled to 1 full. tilt: 0 over the head, half a turn when it hangs from the hand.
const ALOFT = [0.72, 0.04, 1.75, -0.3], OUT = [0.95, 0.12, 0.35, 0]
function umbrella(P, p, t) {
  const { hand, shut, open } = p.brolly, A = hand === 'cR' ? P.AR : P.AL, s = t - shut, u = open - t, up = Math.max(smooth(1.3, 0.3, s), smooth(1.7, 0.5, u)), out = smooth(0.4, 1.5, s) * smooth(4.4, 3.3, s), x = clamp((s - 1.6) / 1.7), pump = 0.5 - 0.5 * Math.cos(TAU * 3 * x)
  P.open = Math.max(smooth(1.1, 0, s), smooth(0.8, -0.4, u), 0.06 + 0.4 * pump * smooth(0, 0.2, x) * smooth(1, 0.7, x)); P.tilt = lerp(lerp(2.1 * smooth(0.4, 1.6, s), 3.08, smooth(3.3, 4.5, s)), 0, smooth(2, 0.6, u))
  if (up > 0) for (let i = 0; i < 4; i++) A[i] = lerp(A[i], ALOFT[i], up); if (out > 0) { const g = 0.07 * (pump - 0.5) * smooth(0, 0.2, x) * smooth(1, 0.7, x); for (let i = 0; i < 4; i++) A[i] = lerp(A[i], OUT[i] + (i === 0 ? g : i === 2 ? -g : 0), out); P.nod = lerp(P.nod, 0.2, out) }
}

// ---- the whole hall at one instant ----
const N = 900, X = new Float64Array(N), Z = new Float64Array(N), D = new Float64Array(N), V = new Float64Array(N), VX = new Float64Array(N), VZ = new Float64Array(N), LEG = new Int16Array(N),  CELL = new Int32Array(17 * 25), NEXT = new Int32Array(N), P1 = [0, 0, 0, 0, 0], P2 = [0, 0, 0, 0, 0], CALM = new Float64Array(N), ENDS = new Float64Array(N), Q = blank()
const cell = (x, z) => clamp(Math.floor((x + 25) / 3), 0, 16) + 17 * clamp(Math.floor((z - 8) / 3), 0, 24), REACH = 3.1
// How two people pass. Both plans are known in full, so the moment they would be closest, and on which side, is worked out once for
// the whole time they are near each other. It is the same whichever instant asks, so nobody changes their mind halfway.
// Each entry: from, to, closest, the way to give, as [to their right, forward] for the walker, and on which side of the other they will be then.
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
    const give = (C - m) * (p.steady ? 0 : j.steady ? 1 : P1[3] < 0.05 && P2[3] >= 0.05 ? 0 : P1[3] < 0.05 && j.legs?.[j.i]?.walk ? 0.5 : lerp(1, 0.5, smooth(0.05, 0.4, P2[3])))   // whoever stands still is walked round; two who stop in the same spot both make room
    if (list === NONE) list = []; list.push([a, t, m, (mx * c - mz * s) * give, (mx * s + mz * c) * give, mx, mz])
  }
  return list
}
// Where several people meet at once, stepping out of one's way can lead into another's. So last of all, whoever would still stand in the same half yard as a
// stranger is eased out of it: walkers round those who stand, and two who walk each by half.
const AX = new Float64Array(N), AZ = new Float64Array(N), UX = new Float64Array(N), UZ = new Float64Array(N), ROOM = new Float64Array(N), GIVES = new Float64Array(N), BX = new Float64Array(N), BZ = new Float64Array(N), WIDTH = new Float64Array(N), bulk = q => q === 'big' ? 0.12 : q === 'case' ? 0.09 : 0
// Two who were going to pass know on which side; they keep to it. Anybody else is eased straight away from the other.
const SIDE = [0, 0], sideways = (i, j, trips, t) => { const p = trips[i], l = p.legs[LEG[i]], e = l.walk ? p.met?.[LEG[i]]?.get(trips[j]) : null; let sure = 0, sx = 0, sz = 0; if (e) for (const q of e) if (t > q[0] && t < q[1]) { const k = smooth(0, 0.7, t - q[0]) * smooth(0, 0.7, q[1] - t); sx += q[5] * k; sz += q[6] * k; sure = Math.max(sure, k) } if (!sure) return 0; const m = Math.sqrt(sx * sx + sz * sz) || 1; SIDE[0] = sx / m; SIDE[1] = sz / m; return Math.min(sure, m) * smooth(0, 0.8, t - l.t0) * smooth(0, 0.8, l.t1 - t) }
const PAIRS = [], CX = new Float64Array(N), CZ = new Float64Array(N)
function apart(n, trips, fixed, t) {
  BX.fill(0, 0, n); BZ.fill(0, 0, n); let m = 0
  for (let i = 0; i < n; i++) if (ROOM[i] > 0) { const cx = Math.floor((X[i] + 25) / 3), cz = Math.floor((Z[i] - 8) / 3)
    for (let a = Math.max(0, cx - 1); a <= Math.min(16, cx + 1); a++) for (let b = Math.max(0, cz - 1); b <= Math.min(24, cz + 1); b++) for (let j = CELL[a + 17 * b]; j >= 0; j = NEXT[j]) { if (j >= i || !(ROOM[j] > 0)) continue
      const ex = AX[i] - AX[j], ez = AZ[i] - AZ[j], d2 = ex * ex + ez * ez, wide = WIDTH[i] + WIDTH[j], reach = Math.min(2.7 * wide, 2.4), far2 = 1.5 * wide * wide + reach * reach; if (d2 >= far2 || d2 < 1e-8 || trips[i].group === trips[j].group) continue
      const both = GIVES[i] + GIVES[j]; if (!both) continue; const d = Math.sqrt(d2), room = ROOM[i] * ROOM[j]; let mx = 0, mz = 0, k = sideways(i, j, trips, t); if (k > 0) { mx = SIDE[0] * k; mz = SIDE[1] * k } { const o = sideways(j, i, trips, t); if (o > 0) { mx -= SIDE[0] * o; mz -= SIDE[1] * o; k = Math.max(k, o) } } if (k > 0) { const l = Math.sqrt(mx * mx + mz * mz); k = Math.min(k, l); if (l > 0) { mx /= l; mz /= l } }   // should the two not agree on the side, neither counts
      // nobody agreed anything (one of them came round the other's friend, or goes along with somebody): each keeps to the side they are on already, to the right if there is none
      const rx = VX[i] - VX[j], rz = VZ[i] - VZ[j], rate = Math.sqrt(rx * rx + rz * rz), q = (1 - k) * smooth(0.15, 0.45, rate); let vx = mx * k, vz = mz * k
      if (q > 0) { const ox = rz / rate, oz = -rx / rate, to = Math.tanh((ex * ox + ez * oz - 0.1) / (0.08 + 0.25 * Math.abs(ex * rx + ez * rz) / rate)) * q; vx += ox * to; vz += oz * to }
      const v = Math.sqrt(vx * vx + vz * vz), rest = 1 - Math.min(1, k + q)
      if (d < wide && rest > 0) { const g = (wide - d) * 0.95 * smooth(0, 0.65 * wide, d) / d * rest * room / both; BX[i] += ex * g * GIVES[i]; BZ[i] += ez * g * GIVES[i]; BX[j] -= ex * g * GIVES[j]; BZ[j] -= ez * g * GIVES[j] }
      if (v > 0.001) { const ux = vx / v, uz = vz / v, w = v * room * smooth(far2, 0.75 * far2, d2) * smooth(reach, 0.4 * wide, Math.abs(ez * ux - ex * uz)) * smooth(-wide, -0.3 * wide, ex * ux + ez * uz); if (w > 0) { const p = PAIRS[m] ??= new Float64Array(8); m++; p[0] = i; p[1] = j; p[2] = ux; p[3] = uz; p[4] = wide; p[5] = w; p[6] = GIVES[i] / both; p[7] = GIVES[j] / both } } } }
  // Everybody who passes somebody shifts over at the same time, a few times round, until there is room for all of them, or as much as there is.
  for (let round = 0; round < 5 && m; round++) { CX.set(BX); CZ.set(BZ); for (let q = 0; q < m; q++) { const p = PAIRS[q], i = p[0], j = p[1], lack = p[4] - (AX[i] + CX[i] - AX[j] - CX[j]) * p[2] - (AZ[i] + CZ[i] - AZ[j] - CZ[j]) * p[3]; if (lack <= 0) continue; const g = Math.min(lack, p[4] + 0.2) * p[5] * 0.6; BX[i] += p[2] * g * p[6]; BZ[i] += p[3] * g * p[6]; BX[j] -= p[2] * g * p[7]; BZ[j] -= p[3] * g * p[7] } }
  for (let i = 0; i < n; i++) if (BX[i] || BZ[i]) { const d = Math.sqrt(BX[i] * BX[i] + BZ[i] * BZ[i]), f = 0.6 * Math.tanh(d / 0.6) / d; AX[i] += BX[i] * f; AZ[i] += BZ[i] * f }
    for (const o of fixed) for (let i = 0; i < n; i++) if (GIVES[i] > 0) { const ex = AX[i] - o.x, ez = AZ[i] - o.z, wide = (o.wide ?? 0.33) + 0.22, d2 = ex * ex + ez * ez; if (d2 >= wide * wide || d2 < 1e-8 || o.from > t || o.to < t) continue; const d = Math.sqrt(d2), g = (wide - d) * smooth(0, 0.5 * wide, d) * GIVES[i] * smooth(o.from, o.from + 2, t) * smooth(o.to, o.to - 2, t) / 1.03 / d; AX[i] += ex * g; AZ[i] += ez * g }
}
// trips: everyone present. fixed: things to walk round, { x, z, wide, from, to }.
// draws: what makes people look up, { x, z or trip, from, to, far, up }.
const STILL = new Set(['hug', 'talk', 'wait', 'board', 'queue', 'look', 'clock', 'read', 'tiptoe'])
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
    if (l.walk && !p.steady && !l.dance) {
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
      const e = where(l, t)[0], ends = (l.soft1 ? smooth(0, 1.5, l.line.length - e) : 1) * (l.soft0 ? smooth(0, 1.2, e) : 1) * smooth(0, 1.5, t - p.from) * smooth(0, 1.5, p.to - t), d = Math.sqrt(dx * dx + dz * dz), soft = Math.tanh(d / 0.95), f = d > 0.01 ? 0.95 * soft / d : 1, g = 1 - soft * soft; ENDS[i] = ends; dx *= f; dz *= f; vx *= g; vz *= g   // never more than a good step aside, and no sudden stop at it
      if (l.line && p.legs.length) { let q = sharing.get(l.line); if (!q) sharing.set(l.line, q = [1e-9, 0, 0, 0, 0, 1e-9]); const w = Math.sqrt(dx * dx + dz * dz) * ends, k = w * ends; q[0] += w; q[1] += dx * k; q[2] += dz * k; q[3] += vx * k; q[4] += vz * k; if (ends > q[5]) q[5] = ends }
    }
  }
  for (let i = 0; i < n; i++) {
    // Those who walk together step aside together: whoever has to give way most leads.
    const p = trips[i], l = p.legs[LEG[i]], q = l.walk && !p.steady ? sharing.get(l.line) : null, g = q ? ENDS[i] / q[5] / q[0] : 0
    AX[i] = X[i] + (q ? q[1] * g : 0); AZ[i] = Z[i] + (q ? q[2] * g : 0); UX[i] = q ? q[3] * g : 0; UZ[i] = q ? q[4] * g : 0
    ROOM[i] = p.steady || l.dance || p.pet || p.rolls ? 0 : smooth(0, 1.5, t - p.from) * smooth(0, 1.5, p.to - t) * smooth(69, 67.5, AZ[i]) * smooth(17, 16, AX[i]); WIDTH[i] = 0.31 + (p.brolly ? 0.42 * Math.max(smooth(1.3, 0, t - p.brolly.shut), smooth(1, -0.4, p.brolly.open - t)) : 0) + bulk(p.cL) + bulk(p.cR); GIVES[i] = !ROOM[i] || DOWN.has(l.act) || l.act === 'desk' || l.act === 'serve' ? 0 : 0.03 + smooth(0, 0.4, V[i])
  }
  apart(n, trips, fixed, t); for (let i = 0; i < n; i++) if (V[i] > 0.01 && AX[i] > 14.7 && AX[i] < 16 && Math.abs(AX[i] - X[i]) > 0.001 && [31.5, 44.5, 57].some(z => Math.abs(AZ[i] - z) < 2.7)) AX[i] = X[i] > 15.3 ? Math.max(AX[i], Math.min(X[i], 16)) : Math.min(AX[i], Math.max(X[i], 14.7))   // and nobody is pushed into a bench
  for (let i = 0; i < n; i++) {
    const p = trips[i], l = p.legs[LEG[i]], vx = UX[i], vz = UZ[i]
    let x = AX[i], z = AZ[i]; { const kx = x - KIOSK[0], kz = z - KIOSK[1], d = Math.sqrt(kx * kx + kz * kz); if (d < 3 && V[i] > 0.01) { x = KIOSK[0] + kx / d * 3; z = KIOSK[1] + kz / d * 3 } }
    // limbs, easing out of whatever came before
    const P = p.pose ??= blank(), s = t - l.t0; P.seat = undefined; P.turn = 0; limbs(P, p, LEG[i], t); let round = 0, steps = 0; const before = LEG[i] > 0 && s < 0.9 ? p.legs[LEG[i] - 1] : null
    const about = q => p.flip && q.dance ? PI : 0; let dir = l.walk ? D[i] + about(l) + turned(p, l, t) : facing(p, l, x, z) + P.turn; if (l.walk && V[i] > 0.05) { const c = Math.cos(D[i]), n = Math.sin(D[i]); dir += 0.6 * smooth(0.05, 0.4, V[i]) * Math.atan2(vx * c - vz * n, Math.max(0.35, V[i] + vx * n + vz * c)) }
    const next = p.legs[LEG[i] + 1], porter = p.back > 1 && !p.rolls
    if (!l.walk && (porter || p.rolls)) { const [d, , , u] = swing(p, LEG[i], t, swung), from = final(p.legs[LEG[i] - 1] ?? l), arc = wrap(first(next ?? l) - from), way = Math.sign(arc); if (p.rolls) dir = d; else {
        // A porter walks round his load the way he will leave. Which way round he turns is settled by where he is halfway.
        const base = facing(p, l, x, z), goes = Math.abs(arc) > 0.25 && !!next?.walk, by = goes ? wrap(Math.atan2((-Math.sin(from + arc / 2) * (p.side ?? 0) - Math.cos(from + arc / 2) * p.back) * way, (-Math.cos(from + arc / 2) * (p.side ?? 0) + Math.sin(from + arc / 2) * p.back) * way) - base) : 0, A = next?.walk ? by + wrap(first(next) - base - by) : 0
        dir = goes ? base + P.turn * (1 - smooth(0, 0.3, u)) + by * smooth(0, 0.45, u) + (A - by) * smooth(0.5, 1, u) : base + (next?.walk ? (k => P.turn * (1 - k) + A * k)(smooth(-Math.min(1.8, l.t1 - l.t0), 0, t - l.t1)) : P.turn) } }
    // Whoever pushes a trolley turns with it.
    const pushes = !p.rolls && (l.walk ? s < 1.2 && l.gait === 'push' && LEG[i] > 0 && !p.legs[LEG[i] - 1].walk : next?.gait === 'push'); if (pushes) { PUSH.legs = p.legs; const C = p.cart ?? PUSH; if (l.walk) dir += wrap(onto(C, l) - first(l)) * (1 - smooth(0, 1.2, s)); else { const [d, e, v, u] = swing(C, legAt(C, t), t, swung), base = dir; if (u > 0) { dir = base + wrap(d - base) * smooth(0, 0.3, u); if (P.seat === undefined && v > 0.1) { shuffle(p, e * 0.25, 0.5, 0.8); const k = smooth(0.1, 0.4, v); for (const q of ['L', 'R']) for (const m of [0, 1]) P[q][m] = lerp(P[q][m], PACES[q][m], k) } } } }
    // Turning round takes as long as it is far. Whoever is on their feet starts before they set off, with small steps.
    if (!p.rolls) for (const late of [0, 1]) {
      const n = LEG[i] + late, a = p.legs[n - 1], b = p.legs[n]; if (!a || !b || late && (l.walk || !b.walk || porter || b.gait === 'push') || (porter || b.gait === 'push') && b.walk && !a.walk) continue
      const at = t - b.t0; if (at > 2.4 || at < -1.5) continue
      const old = a.walk ? final(a) + about(a) : facing(p, a, x, z) + settle(p, n - 1), base = b.walk ? first(b) + about(b) : facing(p, b, x, z), sure = wrap((b.walk ? base : facing(p, b, b.x, b.z)) - (a.walk ? old : facing(p, a, a.x, a.z))), A = sure + wrap(base - old - sure), T = clamp(0.45 + Math.abs(A) * 0.6, 0.7, 2.3), pre = b.walk && !a.walk && !DOWN.has(a.act) ? Math.min(0.6 * T, (a.t1 - a.t0) * 0.45) : 0, post = Math.min(T - pre, (b.t1 - b.t0) * 0.6); if (at < -pre || at > post) continue
      const k = smooth(-pre, post, at); dir = late ? dir + A * k : old + A * k + wrap(dir - base) * smooth(0, post, at)   // which way round is settled once
      if (Math.abs(A) > 0.5) { const rate = 2.8 * k * (1 - k) * smooth(0.5, 1.3, Math.abs(A)) * (l.walk ? smooth(0.7, 0, s) : 1); if (rate > round) { round = rate; steps = Math.abs(A) * k * 0.32 } }
    }
    if (before) { Q.seat = undefined; limbs(Q, p, LEG[i] - 1, before.t1 - 0.001); const k = smooth(0, 0.9, s); const seat = P.seat; blend(P, Q, P, k); P.seat = seat }
    if (round > 0 && P.seat === undefined) { shuffle(p, steps, 0.5, 0.8); for (const q of ['L', 'R']) for (const m of [0, 1]) P[q][m] = lerp(P[q][m], PACES[q][m], round) }
    if (draws.length) { const old = p.legs[LEG[i] - 1] ?? l, ease = smooth(0, 0.9, s), eyes = lerp(sees(old), sees(l), ease), feet = p.back ? 0 : lerp(stands(old), stands(l), ease); if (eyes > 0) for (const q of draws) {
      if (q.trip?.group === p.group || q.group === p.group) continue; const gx = q.x - x, gz = q.z - z, far = Math.hypot(gx, gz); if (far > q.far || far < 0.4 || frac(p.phase * 7.31 + q.from * 0.137) > 0.6) continue
      const wait = p.phase * 1.3 + far * 0.06, rel = wrap(Math.atan2(gx, gz) - dir), k = eyes * smooth(q.from + wait, q.from + wait + 0.6, t) * smooth(q.to + wait * 1.5, q.to + wait * 1.5 - 0.9, t) * smooth(q.far, q.far * 0.7, far) * smooth(2.7, 2.2, Math.abs(rel)); if (k <= 0) continue
      dir += clamp(rel, -1.5, 1.5) * 0.42 * k * feet; P.look = lerp(P.look, clamp(rel * lerp(0.8, 0.6, feet), -1.1, 1.1), k); P.nod = lerp(P.nod, q.up ? -0.34 : 0.14, k)
    } }
    if (l.dance) dir += 0.3 * wave(t, 1.15) * smooth(0, 1.5, s) * smooth(0, 1.5, l.t1 - t)
    gear(p, LEG[i], t, GEAR); const cL = GEAR[0], cR = GEAR[1]; P.gL = GEAR[2]; P.gR = GEAR[3]
    const out0 = Math.min(t - p.legs[0].t0, p.legs.at(-1).t1 - t), end = out0 < 2.4, y = height(x, z) - (z < 20 && out0 < 1.8 ? 2.4 * smooth(1.8, 0, out0) : 0)   // out of the picture, where everybody comes from, they rise through the floor, so that their long shadows grow into it
    out.push({ id: p.id, x, y: z, up: y, dir, look: p.drying ? p.drying(t) : p.look, pose: P, cL, cR, edge: end || hidden(x, z), gate: beyond(x, z), act: l.walk ? 'walk' : l.act, still: !l.walk && STILL.has(l.act) ? l.z + (p.member ? 0.05 : 0) : undefined, down: p.legs.owner === p ? l.down : undefined, since: s, left: l.t1 - t, trip: p, e: l.walk ? where(l, t)[0] : 0, gait: l.walk ? smooth(0, 0.4, V[i]) : 0 })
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
