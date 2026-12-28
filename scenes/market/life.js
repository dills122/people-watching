// How one person gets about: a trip is a list of walks and stays, worked out ahead. Where they are at any instant follows
// from the clock alone. Metres: x right, y away. Angles in degrees: 0 heads to our right, 90 towards us, -90 away.
import { DOORS } from './nav.js'
import { look, roll } from './wardrobe.js'

export const H = h => Math.round((h - 4) * 3600e3), DEG = 180 / Math.PI
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) }
export const seed = text => Math.floor(roll(text) * 2147483647)
// A stable number from 0 to 1 for person k's n-th choice.
export function chip(k, n) { let h = Math.imul((k | 0) ^ Math.imul(n | 0, 0x9E3779B1), 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16; return (h >>> 0) / 4294967296 }
export const pick = (k, n, list) => list[Math.floor(chip(k, n) * list.length)]
export const toward = (x, y, X, Y) => Math.atan2(-(Y - y), X - x) * DEG
export const turn = (a, b, t) => { const d = ((b - a) % 360 + 540) % 360 - 180; return a + d * smooth(t) }
// Swings round out of an old direction while the new one is itself still changing: the difference at the start fades away.
export const swing = (old, first, now, t) => now + (((old - first) % 360 + 540) % 360 - 180) * (1 - smooth(t))
const RAMP = 0.6, STRIDE = { M: 4.6, W: 3.9, G: 4.1, H: 3.7 }, RUN = 7.2

// What each kind of figure has been painted doing. Anything else becomes the nearest thing that has.
const BOTH = 'walk arm lead stand easy folded talk point both show basket sit sip kneel'.split(' ')
const CAN = { M: new Set([...BOTH, ...'carry over yoke hold push run dance hips reach carried staff bend stoop chop sweep drink tie pipe fiddle drum brawl reel shoulder stilts frogdown frogup grope ring sneak whip'.split(' ')]), W: new Set([...BOTH, ...'carry over top yoke run dance hips reach carried topped bend stoop sweep grope ring babe'.split(' ')]), G: new Set([...BOTH, 'hold', 'staff']), H: new Set(['walk', 'hold', 'stand']) }
CAN.M.delete('basket')
const NEAREST = { basket: 'stand', carried: 'folded', topped: 'stand', staff: 'stand', drink: 'talk', hips: 'easy', reach: 'talk', run: 'walk', top: 'over', babe: 'stand', stoop: 'stand' }
const doing = (body, pose, moving) => { if (CAN[body].has(pose)) return pose; const n = NEAREST[pose]; return n && CAN[body].has(n) ? n : moving ? 'walk' : 'stand' }

export class Line { // a walked line through some points, cut round at the corners
  constructor(points) { const p = this.p = points.filter((q, i) => !i || Math.hypot(q[0] - points[i - 1][0], q[1] - points[i - 1][1]) > 1e-4); this.d = [0]; for (let i = 1; i < p.length; i++) this.d.push(this.d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.length = this.d.at(-1) }
  at(d) { const D = this.d, p = this.p; if (d <= 0 || p.length < 2) return p[0]; if (d >= this.length) return p.at(-1); let a = 0, b = D.length - 1; while (b - a > 1) { const m = (a + b) >> 1; D[m] <= d ? a = m : b = m } const u = (d - D[a]) / (D[b] - D[a]); return [p[a][0] + (p[b][0] - p[a][0]) * u, p[a][1] + (p[b][1] - p[a][1]) * u] }
  // How straight the way is just here, from 0 where it doubles back to 1.
  straight(d) { const p = Math.max(0, d - 0.8), q = Math.min(this.length, d + 0.8), a = this.at(p), b = this.at(q); return q - p < 0.05 ? 1 : smooth(Math.hypot(b[0] - a[0], b[1] - a[1]) / (q - p) * 1.5 - 0.35) }
  face(d) { const a = this.at(d - 0.45), b = this.at(d + 0.45); return this.length < 1e-3 ? 90 : toward(a[0], a[1], b[0], b[1]) }
}
export function rounded(p, times = 2) { for (let k = 0; k < times && p.length > 2; k++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = Math.min(0.25, 1.1 / (l || 1)); if (i > 0) q.push([a[0] + (b[0] - a[0]) * c, a[1] + (b[1] - a[1]) * c]); if (i < p.length - 2) q.push([b[0] - (b[0] - a[0]) * c, b[1] - (b[1] - a[1]) * c]) } q.push(p.at(-1)); p = q } return p }
// Groups who stand talking are walked round, not through.
function bend(pts, rings, t, k, room = 0) {
  const out = [pts[0]]
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, hits = []; if (l2 > 1) for (const c of rings) { if (t < c[3] || t > c[4]) continue; const u = ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / l2; if (u < 0.04 || u > 0.96) continue; const px = a[0] + dx * u, py = a[1] + dy * u, q = Math.hypot(px - c[0], py - c[1]); if (q > c[2] + 0.35 + room || Math.hypot(a[0] - c[0], a[1] - c[1]) < c[2] + 0.15 || Math.hypot(b[0] - c[0], b[1] - c[1]) < c[2] + 0.15) continue; hits.push([u, c, px, py, q]) }
    hits.sort((m, n) => m[0] - n[0]); for (const [, c, px, py, q] of hits) { const l = Math.sqrt(l2), s = q > 0.02 ? ((px - c[0]) * -dy + (py - c[1]) * dx > 0 ? 1 : -1) : chip(k, 77) < 0.5 ? 1 : -1, far = c[2] + 0.55 + room + 0.4 * chip(k, 78); let done = false; for (const r of [far, c[2] + 0.2]) for (const side of [s, -s]) { if (done) break; const X = c[0] - dy / l * side * r, Y = c[1] + dx / l * side * r, w = out.at(-1); if (!rings.ground.within(X, Y, -0.05) && rings.ground.clear(w[0], w[1], X, Y)) {
      // One corner is enough for a knot of people. Round a big ring it takes three.
      if (c[2] > 2.2) { const three = [-1, 0, 1].map(e => [c[0] + r * (-dy / l * side * (e ? 0.67 : 1) + dx / l * e * 0.74), c[1] + r * (dx / l * side * (e ? 0.67 : 1) + dy / l * e * 0.74)]), fits = p => { const v = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l; return v > 0.7 && v < l - 0.7 && !rings.ground.within(...p, -0.05) }, l3 = three.filter((p, i) => i === 1 || fits(p)); if (l3.every((p, i) => { const z = i ? l3[i - 1] : w; return rings.ground.clear(z[0], z[1], ...p) })) out.push(...l3); else out.push([X, Y]) } else out.push([X, Y])
      done = true } } } out.push(b) }
  return out
}

const eased = (s, T, n) => { const v = n / Math.max(0.05, T - RAMP); return T < RAMP * 2 ? n * smooth(s / T) : s < RAMP ? v * s * s / (2 * RAMP) : s > T - RAMP ? n - v * (T - s) ** 2 / (2 * RAMP) : v * (s - RAMP / 2) }

// Someone's clothes and build. `as` fixes the look; the id only has to be different from everybody else's.
export const person = (kind, as, wear) => look(kind, as, wear)

export class Trip {
  // world: { ground(t), rings(t) } so that they can find their way. `base` is roughly when this happens.
  constructor(id, who, { world, base = 0, pace = 1.25, beast } = {}) { this.id = id; this.k = seed(id); this.who = who; this.beast = beast; this.world = world; this.base = base; this.pace = pace; this.legs = []; this.t = 0; this.pos = null; this.lead = null; this.far = 0 }
  now() { return this.base + this.t }
  enter(door) { const p = DOORS[door]; if (!p) throw new Error('No door ' + door); this.pos = p[0]; this.lead = p; this.fresh = true; this.came = 0; return this }
  // Walks to a place. o: { pace, pose, props, ms (exactly this long), via (points to come past) }
  go(to, o = {}) {
    o = this.hurry(o); const lead = this.lead ?? [this.pos], a = lead.at(-1), g = this.world.ground(this.now()), rings = this.world.rings(this.now()); rings.ground = g
    const wide = 0.2 + 0.8 * chip(this.k, 70), through = [a, ...(o.via ?? []), to]; let pts = [a]; for (let i = 1; i < through.length; i++) pts.push(...(o.straight ? [] : g.route(through[i - 1], through[i], wide)), through[i]); if (!o.straight) pts = bend(pts, rings, this.now(), this.k, this.room)
    // A long straight walk is never quite straight.
    if (!o.straight) for (let i = pts.length - 1; i > 0; i--) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay); if (l > 7) { const s = (chip(this.k, 71 + this.legs.length * 3 + i) - 0.5) * Math.min(1.5, l * 0.09), m = [(ax + bx) / 2 - (by - ay) / l * s, (ay + by) / 2 + (bx - ax) / l * s]; if (g.clear(ax, ay, ...m) && g.clear(...m, bx, by) && !g.within(...m)) pts.splice(i, 0, m) } }
    return this.along(new Line(rounded([...lead.slice(0, -1), ...pts])), o)
  }
  along(line, o = {}) { const pace = o.pace ?? this.pace; this.top = Math.max(this.top ?? 0, pace, o.ms ? line.length / o.ms * 1000 : 0); const ms = o.ms ?? Math.round((line.length / pace + RAMP) * 1000); this.legs.push({ line, a: this.t, z: this.t + ms, pose: o.pose ?? 'walk', props: o.props, walked: this.far, first: this.fresh, last: false, up: o.up, lamp: o.lamp, gaze: o.gaze, load: o.load, came: this.came }); this.came += line.length; this.t += ms; this.far += line.length; this.pos = line.at(line.length); this.lead = null; this.fresh = false; return this }
  // Stays: { pose, act, face, rate, hz, props, up, talk, move, dry }
  // Rain: those who are shy of it run for cover, wait till it is over, and come back if there is still time.
  stay(ms, o = {}) {
    ms = Math.max(0, Math.round(ms)); const a = this.now(), end = a + ms, here = this.pos, c = o.dry || o.move ? null : this.duck !== undefined ? this.duck : this.shy && ms > 8000 ? this.world.cover(this.id, here, a, end) : null; if (!c || c.go >= end || c.till <= a) return this.keep(ms, o)
    this.duck = this.shy ? undefined : null; if (c.go > a) this.keep(c.go - a, o); const slow = this.who?.body === 'H' || this.who?.body === 'G', run = { pose: slow ? 'walk' : 'run', pace: slow ? 1.55 : 2.1 + 0.8 * chip(this.k, 3320) }
    if (c.at) { this.go([c.at.x, c.at.y], run); if (c.at.deep) this.go(c.at.deep, { straight: 1, pace: 1.2 }); this.keep(Math.max(1500, Math.min(c.till, end) - this.now()), { dry: 1, act: 'say', rate: 0.45, pose: pick(this.k, 3321, ['stand', 'folded', 'talk', 'stand', 'easy']), face: c.at.face + 50 * (chip(this.k, 3322) - 0.5) }); if (c.at.deep) this.go([c.at.x, c.at.y], { straight: 1 }) }
    else { this.leave(c.door, run); this.inside(Math.max(1500, Math.min(c.till, end) - this.now()), c.door) }
    if (end - this.now() > 45e3) { this.go(here); if (end > this.now()) return this.stay(end - this.now(), o) } return this
  }
  keep(ms, o = {}) { ms = Math.max(0, Math.round(ms)); this.legs.push({ ...o, came: this.came, stay: 1, x: this.pos[0], y: this.pos[1], a: this.t, z: this.t + ms, pose: o.pose ?? 'stand' }); this.t += ms; if (o.move) { const p = o.move(this.base + this.t); this.pos = [p.x, p.y] } return this }
  until(t, o) { return this.stay(t - this.now(), o) }
  hurry(o) { if (this.beast || o.straight || o.wet || !this.world.pour?.(this.now())) return o; return { ...o, wet: 1, pace: (o.pace ?? this.pace) * 1.24 } }
  leave(door, o = {}) { o = this.hurry(o); const p = DOORS[door]; if (!p) throw new Error('No door ' + door); this.go(p.at(-1), o); const g = this.legs.at(-1), tail = [...p].reverse(); const line = new Line(rounded([...g.line.p.slice(0, -1), ...tail])), pace = o.pace ?? this.pace, ms = o.ms ?? Math.round((line.length / pace + RAMP) * 1000); this.far += line.length - g.line.length; this.t = g.a + ms; Object.assign(g, { line, z: this.t, last: true }); this.pos = p[0]; return this }
  inside(ms, door) { ms = Math.max(0, Math.round(ms)); this.legs.push({ gone: 1, a: this.t, z: this.t + ms }); this.t += ms; return this.enter(door) } // out of sight, then out again by some door
  // Sets out so as to be just here at that moment.
  pass(spot, t) { let best = 1e9, at = 0; for (let s = 0; s < this.t; s += 200) { const p = this.at(this.base + s), d = p ? Math.hypot(p.x - spot[0], p.y - spot[1]) : 1e9; if (d < best) { best = d; at = s } } this.base = t - at; return this }
  // Makes the trip so far end at this moment, then goes on from there.
  arrive(t) { this.base = t - this.t; return this }
  get from() { return this.base } get to() { return this.base + this.t }
  leg(t) { const L = this.legs; let a = 0, b = L.length - 1; while (a < b) { const m = (a + b + 1) >> 1; L[m].a <= t ? a = m : b = m - 1 } return a }
  // The direction they last walked in, for whatever follows them.
  heading(i) { for (; i >= 0; i--) if (this.legs[i].line) return this.legs[i].line.face(this.legs[i].line.length); return 90 }
  faceEnd(i, t) { const g = this.legs[i]; return g.gone ? 90 : g.line ? g.line.face(g.line.length) : g.move ? g.move(t).face : g.face ?? this.heading(i) }
  at(time) {
    const t = time - this.base; if (t < 0 || t >= this.t) return null
    const i = this.leg(t), g = this.legs[i]; if (g.gone) return null
    const s = (t - g.a) / 1000, L = this.who, b = L?.body, o = { id: this.id, x: 0, y: 0, edge: false, face: 0, track: 0, walking: false, phase: 0, up: g.up ?? 0, props: g.props, lamp: g.lamp }
    if (g.line) {
      const T = (g.z - g.a) / 1000, n = g.line.length, d = eased(s, T, n)
      const p = g.line.at(d), h = g.line.face(d), prev = i > 0 && !g.first ? this.legs[i - 1] : null, next = this.legs[i + 1]
      o.x = p[0]; o.y = p[1]; o.face = o.track = h; o.walking = true; { const last = this.legs[i + 1], joined = i > 0 && (this.legs[i - 1].line || this.legs[i - 1].gone); o.ease = g.line.straight(d) * smooth((joined ? 9 : s) / 0.9) * smooth(last && (last.line || last.gone) ? 1 : (T - s) / 0.9); o.open = smooth((Math.min(g.came + d, g.last ? n - d : last?.last ? n - d + last.line.length : 99) - 1) / 3.5) } const near = Math.max(4, 2.15 * n / Math.max(0.3, T - RAMP)); o.edge = g.came + d < near || (g.last ? n - d < near : next?.last && n - d + next.line.length < near) // a runner is two seconds from the door for longer
      if (prev) { if (s < 0.7) o.face = swing(this.faceEnd(i - 1, this.base + g.a), g.line.face(0), h, s / 0.7); if (s < 1.4) o.track = swing(this.heading(i - 1), g.line.face(0), h, s / 1.4); if (prev.up) o.up = prev.up * (1 - smooth(s / 0.5)) }
      if (next?.up) o.up = Math.max(o.up, next.up * smooth(1 - (T - s) / 0.5))
      const pose = b ? doing(b, g.pose, true) : g.pose, stride = (pose === 'run' ? RUN : STRIDE[b] ?? 4) * 0.25 * (L?.size ?? 1); o.pose = pose; o.walked = g.walked + d; o.phase = o.walked / stride % 1; if (g.gaze !== undefined) o.look = g.gaze
      else if (chip(this.k, 40 + Math.floor(time / 3700)) < 0.22) o.look = h + (chip(this.k, 41 + Math.floor(time / 3700)) < 0.5 ? -50 : 50)
    } else {
      const prev = i > 0 ? this.legs[i - 1] : null, k = this.k; o.x = g.x; o.y = g.y; o.track = this.heading(i); let face = g.face ?? o.track; o.pose = b ? doing(b, g.pose, false) : g.pose
      if (g.move) { const m = g.move(time); const u = smooth(s / 0.9); o.x = lerp(g.x, m.x, u); o.y = lerp(g.y, m.y, u); face = m.face; if (m.phase !== undefined) o.phase = m.phase; if (m.pose) o.pose = doing(b, m.pose, false); if (m.up !== undefined) o.up = m.up; if (m.trot !== undefined) { o.trot = m.trot; o.walked = m.walked } if (m.props) o.props = m.props }
      if (g.talk) { const { n, me, to, key, beat = 4600 } = g.talk, u = Math.floor(time / beat + chip(key, 3)), who = Math.floor(chip(key, u) * (n + 0.6)); if (who === me) { if (o.pose === 'stand') o.pose = b ? doing(b, g.act ?? 'talk', false) : o.pose; o.phase = this.raise(time, 0.85) } else if (who < n) o.look = to[who]; else o.look = to[(me + 1) % n] + (chip(k, u) - 0.5) * 120 }
      else if (g.act === 'say') o.phase = this.raise(time, g.rate ?? 0.5)
      else if (g.act === 'work') o.phase = 0.5 - 0.5 * Math.cos(time / 1000 * (g.hz ?? 0.6) * 6.2832 * (0.9 + 0.2 * chip(k, 5)) + k % 7)
      else if (g.act === 'sip') { const P = 9000 + 14000 * chip(k, 6), f = (time / P + chip(k, 7)) % 1 * P / 1000; o.phase = f < 2.6 ? smooth(Math.min(f / 0.6, (2.6 - f) / 0.6)) : 0 }
      else if (g.act === 'cycle') o.phase = (time / 1000 * (g.hz ?? 0.8) + chip(k, 8)) % 1
      if (!g.talk && !g.still) { const P = 3600 + 5200 * chip(k, 9), u = Math.floor(time / P + chip(k, 10)), r = chip(k, 100 + u); if (g.watch !== undefined && r < 0.8) o.look = g.watch; else if (r > 0.52) o.look = face + (chip(k, 200 + u) - 0.5) * 130 } else if (g.watch !== undefined) o.look = g.watch
      o.face = prev && !prev.gone && s < 0.7 ? swing(prev.line ? prev.line.face(prev.line.length) : this.faceEnd(i - 1, this.base + g.a), g.move ? g.move(this.base + g.a).face : face, face, s / 0.7) : face
      if (prev && prev.stay && (prev.up ?? 0) !== o.up && s < 0.5) o.up = lerp(prev.up ?? 0, o.up, smooth(s / 0.5))
      o.nod = g.nod; o.fore = g.fore; { const next = this.legs[i + 1]; o.open = smooth((Math.min(g.came, next?.last ? next.line.length : 99) - 1) / 3.5); o.edge = (g.came < 7 && s < 2.1) || !!(next?.last && next.line.length < 7 && g.z - t < 2100) } o.still = true
    }
    if (this.beast) { o.beast = this.beast; o.size = this.size; o.pose = undefined; o.what = g.pose; o.load = this.load; o.walked ??= this.gone(time); return o }
    if (o.look !== undefined) { const d = ((o.look - o.face) % 360 + 540) % 360 - 180; o.look = o.face + clamp(d, -75, 75) } // nobody's head turns further than a head does
    if (!g.dry && !o.up) cloak(this.world, o, L, this.k, time)
    o.pose = b + '.' + o.pose; o.cols = L.cols; o.hat = L.hat; o.hcols = L.hcols; o.wide = L.wide; o.size = L.size; o.head = L.head; return o
  }
  // How far along the whole way they are, also a little before the start and after the end; and what lies at such a point.
  gone(time) { const t = time - this.base; if (t < 0) return t / 1000 * this.pace; if (t >= this.t) return this.far + (t - this.t) / 1000 * this.pace; const g = this.legs[this.leg(t)]; if (!g.line) { let i = this.leg(t); while (i >= 0 && !this.legs[i].line) i--; return i < 0 ? 0 : this.legs[i].walked + this.legs[i].line.length } return g.walked + eased((t - g.a) / 1000, (g.z - g.a) / 1000, g.line.length) }
  moving(time) { const t = time - this.base; if (t < 0 || t >= this.t) return true; const g = this.legs[this.leg(t)]; return !!g.line }
  point(w) { let g; for (const l of this.legs) if (l.line) { g = l; if (w <= l.walked + l.line.length) break } return [g, g.line.at(w - g.walked)] }
  spot(w) { // the way ahead is taken from a little before to a little after, so that whoever walks beside it swings round corners
    if (w < 0 || w > this.far) return null; const [g, [x, y]] = this.point(w), [, a] = this.point(Math.max(0, w - 0.7)), [, b] = this.point(Math.min(this.far, w + 0.7)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), whole = Math.min(this.far, w + 0.7) - Math.max(0, w - 0.7), out = Math.min(w, this.far - w); return { x, y, wide: l > whole + 0.2 ? 1 : smooth(l / whole * 1.6), face: l > 0.02 && l <= whole + 0.2 ? toward(a[0], a[1], b[0], b[1]) : g.line.face(w - g.walked), edge: out < Math.max(4, 2.3 * this.top), open: smooth((out - 2) / 3) } }
  // A gesture now and then: up, held while it lasts, and down again.
  raise(time, rate) { const k = this.k, P = 1900 + 2100 * chip(k, 11), u = time / P + chip(k, 12), n = Math.floor(u), f = (u - n) * P; return chip(k, 300 + n) > rate ? 0 : smooth(Math.min(f / 420, (P - f) / 460)) * (0.74 + 0.26 * Math.sin(time * 0.0052 + k)) }
}
// Whoever or whatever goes along with somebody else on the same way: geese, a dog, a horse in front of its cart, a guild.
// gap: metres behind (or ahead, if negative). side: metres to the right of the way.
export class Tail {
  constructor(id, who, lead, { gap = 1, side = 0, late = 250, beast, size, pose, props, wander = 0, still, hz, gaze, lamp, fore, up, abreast } = {}) { Object.assign(this, { id, who, lead, gap, side, late, abreast, beast, size, pose, props, wander, still, hz, gaze, lamp, fore, up, k: seed(id) }) }
  get from() { return this.lead.from + Math.min(0, this.gap / this.lead.pace * 1000 - 3000) } get to() { return this.lead.to + Math.max(0, this.gap / this.lead.pace * 1000 + 3000) }
  at(time) {
    const D = this.lead, k = this.k, w = this.wander, W = D.gone(time - this.late) - this.gap - w * 0.6 * Math.sin(time * 0.00031 + k * 1.7), q = D.spot(W); if (!q) return null
    const a = q.face / DEG, sx = (this.side + w * Math.sin(time * 0.00045 + k)) * (this.abreast ? 0.7 + 0.3 * q.open : q.open) * q.wide, moving = D.moving(time - this.late), b = this.who?.body, o = { id: this.id, x: q.x + Math.sin(a) * sx, y: q.y + Math.cos(a) * sx, edge: q.edge, face: q.face, track: q.face, walking: moving, walked: W, up: this.up ?? 0, props: this.props, phase: 0, still: !moving, train: true, fore: this.fore, lamp: this.lamp }
    if (!moving) { const u = Math.floor(time / (3000 + 4000 * chip(k, 1)) + chip(k, 2)); if (w) o.face = q.face + (chip(k, u) - 0.5) * 200; o.peck = chip(k, u + 50) < 0.55 }
    if (this.beast) { o.beast = this.beast; o.size = this.size; return o }
    const pose = doing(b, moving ? this.pose ?? 'walk' : this.still ?? 'stand', moving); if (moving) o.phase = ((W / ((pose === 'run' ? RUN : STRIDE[b]) * 0.25 * this.who.size) + chip(k, 3)) % 1 + 1) % 1; else if (this.hz) o.phase = 0.5 - 0.5 * Math.cos(time / 1000 * this.hz * 6.2832 + k % 7)
    { const u = Math.floor(time / 4100 + chip(k, 4)), r = chip(k, u + 90); if (this.gaze !== undefined ? r < 0.7 : r < 0.3) o.look = o.face + clamp(this.gaze ?? (r < 0.15 ? -60 : 60), -75, 75) }
    cloak(D.world ?? D.lead?.world, o, this.who, k, time); o.pose = b + '.' + pose; o.cols = this.who.cols; o.hat = this.who.hat; o.hcols = this.who.hcols; o.wide = this.who.wide; o.size = this.who.size; o.head = this.who.head; return o
  }
}
// A sack or an old cloak pulled over the head as soon as it rains or snows, by whoever has one and a hand free for it.
const CLOAKS = ['#b0905a', '#75614a', '#5d6470', '#7a4a34', '#8c7450', '#4f5a44', '#62505a', '#a08c6a'], worn = new Map()
export function cloak(W, o, who, k, time) {
  if (!who || who.body === 'H' || who.hat.startsWith('kettle') || chip(k, 3330) > 0.72 || o.props?.some(p => p.at === 'crown' || p.at === 'neck')) return; const u = W?.hooded?.(k, time) ?? 0; if (u <= 0) return
  const c = Math.floor(chip(k, 3331) * CLOAKS.length), key = c + '/' + Math.round(u * 6), kid = who.size < 0.8 ? 1.12 : 1; let p = worn.get(key + kid); if (!p) worn.set(key + kid, p = { n: 'cape', at: 'neck', side: 'mid', k: (0.62 + 0.38 * Math.round(u * 6) / 6) * kid, dy: 1.1 * (1 - Math.round(u * 6) / 6), c: Array(6).fill(CLOAKS[c]) }); o.props = o.props ? [...o.props, p] : [p]
}
// Everything one day holds, found by the minute so that only those who are about have to be worked out.
export class Book {
  constructor() { this.pages = new Map() }
  // from, to: the widest span in which this can matter. make() is only called when somebody looks.
  add(id, from, to, make) { const v = { id, from, to, make, trip: null }; for (let m = Math.floor(from / 60000); m <= Math.floor(to / 60000); m++) { let p = this.pages.get(m); if (!p) this.pages.set(m, p = []); p.push(v) } return v }
  put(trip) { this.add(trip.id, trip.from - 1000, trip.to + 1000, null).trip = trip; return trip }
  at(t, out) { for (const v of this.pages.get(Math.floor(t / 60000)) ?? []) { if (t < v.from || t > v.to) continue; const trip = v.trip ??= v.make(); const p = trip?.at(t); if (p) out.push(p) } return out }
}
// Walkers give way to each other and to whoever stands in the road, sideways, as people do. It depends only on where
// everyone is now, so it is smooth and the same for every visitor.
export function giveWay(list) {
  const cell = 1.6, grid = new Map(), key = (x, y) => Math.floor(x / cell) * 1000 + Math.floor(y / cell)
  for (const p of list) { if (p.beast === 'goose') continue; const k = key(p.x, p.y), c = grid.get(k); c ? c.push(p) : grid.set(k, [p]) }
  const moves = []
  for (const p of list) {
    if (!p.walking || p.train) continue; const a = p.track / DEG, dx = Math.cos(a), dy = -Math.sin(a); let push = 0
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of grid.get(key(p.x + i * cell, p.y + j * cell)) ?? []) { if (q === p || q.id === p.mate || q.mate === p.id) continue; const rx = q.x - p.x, ry = q.y - p.y, al = rx * dx + ry * dy, la = -rx * dy + ry * dx; if (Math.abs(al) > 1.5) continue; const off = Math.abs(la); if (off >= 0.86) continue; const meet = q.walking && !q.beast ? Math.max(0, -Math.cos((q.track - p.track) / DEG)) : 0, need = 0.62 + 0.24 * meet - off; if (need <= 0) continue; const w = (1 - (al / 1.5) ** 2) ** 2, l = la + 0.05; push -= l / Math.sqrt(l * l + 0.045 - 0.02 * meet) * need * w * (q.walking ? 1 - (0.45 - 0.35 * meet) * (q.ease ?? 1) : 1) }
    push = 0.6 * Math.tanh(push / 0.6) * (p.ease ?? 1) * (0.35 + 0.65 * (p.open ?? 1)); if (push) moves.push([p, -dy * push, dx * push])
  }
  for (const [p, x, y] of moves) { p.x += x; p.y += y }
  return list
}
