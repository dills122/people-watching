// How one person gets about: a trip is a list of walks and stays, worked out ahead. Where they are at any instant follows
// from the clock alone. Metres: x right, y away. Angles in degrees: 0 heads to our right, 90 towards us, -90 away.
import { DOORS } from './nav.js'
import { look, roll } from './wardrobe.js'
import { calm, passing, strideOf } from './gait.js'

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

// What each kind of figure has been painted doing. Anything else becomes the nearest thing that has.
const BOTH = 'walk arm lead stand easy folded talk point both show basket sit sip kneel'.split(' ')
const CAN = { M: new Set([...BOTH, ...'slow brisk down knee carry over yoke hold push run dance hips reach carried staff bend stoop chop sweep drink pipe fiddle drum brawl reel shoulder stilts frogdown frogup grope ring sneak whip'.split(' ')]), W: new Set([...BOTH, ...'slow brisk down knee carry over top yoke run dance hips reach carried topped bend stoop sweep grope ring babe'.split(' ')]), G: new Set([...BOTH, 'slow', 'down', 'hold', 'staff']), H: new Set(['walk', 'slow', 'hold', 'stand']) }
CAN.M.delete('basket')
const NEAREST = { basket: 'stand', carried: 'folded', topped: 'stand', staff: 'stand', drink: 'talk', hips: 'easy', reach: 'talk', run: 'walk', top: 'over', babe: 'stand', stoop: 'stand' }
const doing = (body, pose, moving) => { if (CAN[body].has(pose)) return pose; const n = NEAREST[pose]; return n && CAN[body].has(n) ? n : moving ? 'walk' : 'stand' }

export class Line { // a walked line through some points, cut round at the corners
  constructor(points) { const p = this.p = points.filter((q, i) => !i || Math.hypot(q[0] - points[i - 1][0], q[1] - points[i - 1][1]) > 1e-4); this.d = [0]; for (let i = 1; i < p.length; i++) this.d.push(this.d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.length = this.d.at(-1) }
  at(d) { const D = this.d, p = this.p; if (d <= 0 || p.length < 2) return p[0]; if (d >= this.length) return p.at(-1); let a = 0, b = D.length - 1; while (b - a > 1) { const m = (a + b) >> 1; D[m] <= d ? a = m : b = m } const u = (d - D[a]) / (D[b] - D[a]); return [p[a][0] + (p[b][0] - p[a][0]) * u, p[a][1] + (p[b][1] - p[a][1]) * u] }
  // How straight the way is just here, from 0 where it doubles back to 1.
  straight(d) { const p = Math.max(0, d - 0.8), q = Math.min(this.length, d + 0.8), a = this.at(p), b = this.at(q); return q - p < 0.05 ? 1 : smooth(Math.hypot(b[0] - a[0], b[1] - a[1]) / (q - p) * 1.5 - 0.35) }
  // The same way in two parts.
  cut(d) { const { p, d: D } = this, m = this.at(d), i = D.findIndex(v => v >= d); return [new Line([...p.slice(0, i), m]), new Line([m, ...p.slice(D[i] - d < 1e-3 ? i + 1 : i)])] }
  // Which side of a walker we see, and where along the way that changes. A turn takes a third of a metre a side; somebody
  // walking just between two sides sticks to one of them.
  turns() {
    if (this.sides) return this.sides; const n = this.length, first = sector(this.face(0)), end = sector(this.face(n)), list = []; let r = first
    for (let d = 0.2; d < n - 0.3; d += 0.2) { const h = this.face(d), s = sector(h); if ((s - r) % 8 === 0) continue; const q = near8(r, s); if (Math.abs(q - r) < 2 && (sector(h - 6) !== s || sector(h + 6) !== s)) continue; list.push([d, q - r]); r = q }
    { const q = near8(r, end); if (q !== r) list.push([n - 0.25, q - r]) }
    for (let i = 0; i < list.length - 1; i++) if (list[i][1] === -list[i + 1][1] && list[i + 1][0] - list[i][0] < 1.1) { list.splice(i, 2); i = -1 }
    return this.sides = { first, list }
  }
  ring(d) { const { first, list } = this.turns(); let r = first; for (const [at, by] of list) { if (at - 1.4 > d) break; const w = Math.min(0.17 * Math.abs(by), this.length / 2), m = clamp(at, w, this.length - w); r += by * smooth((d - m) / (2 * w) + 0.5) } return r }
  // For beasts, who are painted from the side only: 1 to our right, -1 to our left, and through nought as they turn.
  side(d) {
    if (!this.flips) { const f = this.flips = { first: 0, list: [] }; let r = 0; for (let e = 0; e <= this.length; e += 0.25) { const c = Math.cos(this.face(e) / DEG); if (Math.abs(c) < 0.3 && r) continue; const s = c >= 0 ? 1 : -1; if (!r) f.first = r = s; else if (s !== r) { f.list.push([e, 2 * s]); r = s } } if (!f.first) f.first = 1 }
    let r = this.flips.first; for (const [at, by] of this.flips.list) { const w = Math.min(0.45, this.length / 2), m = clamp(at, w, this.length - w); r += by * smooth((d - m) / (2 * w) + 0.5) } return r
  }
  face(d) { const a = this.at(d - 0.45), b = this.at(d + 0.45); return this.length < 1e-3 ? 90 : toward(a[0], a[1], b[0], b[1]) }
}
export function rounded(p, times = 2) { for (let k = 0; k < times && p.length > 2; k++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = Math.min(0.25, 1.1 / (l || 1)); if (i > 0) q.push([a[0] + (b[0] - a[0]) * c, a[1] + (b[1] - a[1]) * c]); if (i < p.length - 2) q.push([b[0] - (b[0] - a[0]) * c, b[1] - (b[1] - a[1]) * c]) } q.push(p.at(-1)); p = q } return p }
// Groups who stand talking are walked round, not through.
function bend(pts, rings, t, k, room = 0) {
  const out = [pts[0]]
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, hits = []; if (l2 > 1) for (const c of rings) { if (t < c[3] || t > c[4]) continue; const u = ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / l2; if (u < 0.04 || u > 0.96) continue; const px = a[0] + dx * u, py = a[1] + dy * u, q = Math.hypot(px - c[0], py - c[1]); if (q > c[2] + 0.35 + room || Math.hypot(a[0] - c[0], a[1] - c[1]) < c[2] + 0.15 || Math.hypot(b[0] - c[0], b[1] - c[1]) < c[2] + 0.15) continue; hits.push([u, c, px, py, q]) }
    hits.sort((m, n) => m[0] - n[0]); for (const [, c, px, py, q] of hits) { const l = Math.sqrt(l2), s = q > 0.02 ? ((px - c[0]) * -dy + (py - c[1]) * dx > 0 ? 1 : -1) : chip(k, 77) < 0.5 ? 1 : -1, far = c[2] + 0.55 + room + 0.4 * chip(k, 78); let done = false; for (const r of [far, c[2] + 0.2]) for (const side of [s, -s]) { if (done) break; const X = c[0] - dy / l * side * r, Y = c[1] + dx / l * side * r, w = out.at(-1); if (!rings.ground.within(X, Y, -0.05) && rings.ground.clear(w[0], w[1], X, Y) && rings.ground.clear(X, Y, b[0], b[1])) {
      // One corner is enough for a knot of people. Round a big ring it takes three.
      if (c[2] > 2.2) { const three = [-1, 0, 1].map(e => [c[0] + r * (-dy / l * side * (e ? 0.67 : 1) + dx / l * e * 0.74), c[1] + r * (dx / l * side * (e ? 0.67 : 1) + dy / l * e * 0.74)]), fits = p => { const v = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l; return v > 0.7 && v < l - 0.7 && !rings.ground.within(...p, -0.05) }, l3 = three.filter((p, i) => i === 1 || fits(p)); if (l3.every((p, i) => { const z = i ? l3[i - 1] : w; return rings.ground.clear(z[0], z[1], ...p) })) out.push(...l3); else out.push([X, Y]) } else out.push([X, Y])
      done = true } } } out.push(b) }
  return out
}

// ---- which way somebody is turned
// Everybody is painted from eight sides, numbered round: 0 to our right, 2 towards us, 4 to our left, 6 away. A turn runs
// through all the sides between, so `ring` may stand anywhere between two of them for a moment. It never stays there.
const EDGES = [35, 71, 109, 145, 190, 244, 296, 350]
const round360 = face => ((face + 10) % 360 + 360) % 360 - 10
export const sector = face => { const a = round360(face), r = EDGES.findIndex(e => a < e); return r < 0 ? 0 : r }
export const near8 = (a, b) => a + (((b - a) % 8 + 12) % 8) - 4
// For whoever goes round and round, as dancers do: just at the edge between two sides it is a little of both.
export const turning = (face, w = 8) => { const a = round360(face), r = sector(face), lo = r ? EDGES[r - 1] : -10, hi = EDGES[r]; return a - lo < w ? r - 0.5 + (a - lo) / (2 * w) : hi - a < w ? r + 0.5 - (hi - a) / (2 * w) : r }
const step8 = d => { d = ((d % 360) + 540) % 360 - 180; return Math.abs(d) < 24 ? 0 : d > 0 ? 1 : -1 } // how far a head turns: one side this way or that
const TURN = n => { n = Math.abs(n); return n < 0.05 ? 0 : 0.2 + 0.17 * n } // seconds

// ---- from one pose to another
const LOW = { sit: 'down', sip: 'down', kneel: 'knee' }, lowOf = (b, p) => LOW[p] && CAN[b].has(LOW[p]) ? LOW[p] : null, FADE = 0.32
const shiftTime = (b, X, Y) => { if (X === Y || !b) return 0; const x = lowOf(b, X), y = lowOf(b, Y); return x === y ? FADE : (x ? 1.05 : 0) + (y ? 1.1 : 0) }
// s seconds after they began to change from X to Y. Getting up and sitting down have pictures of their own in between.
function shift(b, X, px, Y, py, s) {
  const x = lowOf(b, X), y = lowOf(b, Y), mix = (pose, phase, old, op, u) => u >= 1 ? { pose, phase } : { pose, phase, was: { pose: old, phase: op, k: 1 - smooth(u) } }
  if (x === y) return mix(Y, py, X, px, s / FADE)
  if (x) { if (s < 0.2) return mix(x, 1, X, px, s / 0.2); if (s < 0.8) return { pose: x, phase: 1 - smooth((s - 0.2) / 0.6) }; if (s < 1.05 || !y) return mix(y ? 'stand' : Y, y ? 0 : py, x, 0, (s - 0.8) / 0.25); s -= 1.05; X = 'stand'; px = 0 }
  if (s < 0.2) return mix(y, 0, X, px, s / 0.2); if (s < 0.85) return { pose: y, phase: smooth((s - 0.2) / 0.65) }; return mix(Y, py, y, 1, (s - 0.85) / 0.25)
}
// How one stands with what one was carrying.
const REST = { arm: 'basket', carry: 'carried', lead: 'staff', top: 'topped' }, rests = (b, pose, lamp) => { const r = REST[pose]; return r && !(lamp && pose === 'lead') && CAN[b].has(r) ? r : pose === 'walk' || pose === 'slow' || pose === 'brisk' ? 'stand' : pose }
const LEGS = new Set('walk slow brisk arm carry over yoke top lead hold push run stilts ring'.split(' ')), still0 = pose => LEGS.has(pose) ? passing(pose) : 0
const IDLE = ['stand', 'easy', 'folded', 'hips'], HANDS = new Set([...IDLE, 'talk', 'point', 'both']), WORK = new Set(['reach', 'stoop', 'bend', 'sweep', 'chop'])
// ---- things that change hands: they come up from whatever is in front, or go down to it; a basket fills or empties where it hangs
const BASKETS = new Set(['basket', 'loaves', 'eggs', 'apples', 'greens'])
// Down and up are what they have set down beside them, before and after.
const same = (l, p) => l?.some(q => q.n === p.n)
function inHand(was, now, u, down, up) {
  if (down || up) { u = clamp(u); const out = (now ?? []).filter(p => same(down, p) || same(was, p) || !up).map(p => same(down, p) ? { ...p, lift: u } : same(was, p) ? p : { ...p, go: u }), rest = (now ?? []).filter(p => !out.some(q => q.n === p.n)).map(p => ({ ...p, go: u })); return [...out, ...rest, ...(up ?? []).map(p => ({ ...p, lift: same(was, p) ? 1 - u : 0 })), ...(was ?? []).filter(p => !same(now, p) && !same(up, p) && u < 1).map(p => ({ ...p, go: 1 - u }))] }
  if (was === now || u >= 1) return now; if (u <= 0) return was; const A = was ?? [], B = now ?? [], out = []
  for (const p of B) { if (A.includes(p)) out.push(p); else if (BASKETS.has(p.n) && A.some(q => q.at === p.at && BASKETS.has(q.n))) out.push({ ...p, fade: u }); else out.push({ ...p, go: u }) }
  for (const p of A) if (!B.includes(p)) out.push(BASKETS.has(p.n) && B.some(q => q.at === p.at && BASKETS.has(q.n)) ? { ...p, fade: 1 - u } : { ...p, go: 1 - u })
  return out
}
// One walk or one stay of somebody's day. All of them hold the same things in the same order, which is far quicker to read.
class Leg {
  a = 0; z = 0; line; gone; stay; x; y; pose; now; props; lamp; face; act; move; talk; watch; still; rate; hz; up; dry; fore; gaze; nod; put; v; pace; walked; came; first; last; straight; ms; load
  pre = 0; t1 = 0; t2 = 0; tt = 0; sh = 0; lead = 0; quick = 1; swap; slots; strokes; p0; p1; r0; r1; h0; side; turn; turns; R; waves; join0; join1; keeps; clear
  constructor(o) { for (const k in o) this[k] = o[k] }
}

// Someone's clothes and build. `as` fixes the look; the id only has to be different from everybody else's.
export const person = (kind, as, wear) => look(kind, as, wear)

export class Trip {
  // world: { ground(t), rings(t) } so that they can find their way. `base` is roughly when this happens.
  constructor(id, who, { world, base = 0, pace = 1.25, beast } = {}) { this.id = id; this.k = seed(id); this.who = who; this.beast = beast; this.world = world; this.base = base; this.pace = pace; this.legs = []; this.t = 0; this.pos = null; this.lead = null; this.far = 0; this.half = 0 }
  now() { return this.base + this.t }
  enter(door) { const p = DOORS[door]; if (!p) throw new Error('No door ' + door); this.pos = p[0]; this.lead = p; this.fresh = true; this.came = 0; return this }
  // Walks to a place. o: { pace, pose, props, ms (exactly this long), via (points to come past), straight }
  go(to, o = {}) {
    o = this.hurry(o); const lead = this.lead ?? [this.pos], a = lead.at(-1), g = this.world.ground(this.now()), rings = this.world.rings(this.now()); rings.ground = g
    const wide = 0.2 + 0.8 * chip(this.k, 70), through = [a, ...(o.via ?? []), to]; let pts = [a]; for (let i = 1; i < through.length; i++) pts.push(...(o.straight ? [] : g.route(through[i - 1], through[i], wide)), through[i]); if (!o.straight) pts = bend(pts, rings, this.now(), this.k, this.room)
    // Nobody walks a long straight line. They drift to one side, and back again.
    if (!o.straight) for (let i = pts.length - 1; i > 0; i--) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay); if (l < 5) continue; const n = l > 15 ? 2 : 1, c = chip(this.k, 71 + this.legs.length * 3 + i) - 0.5, add = []; for (let j = 1; j <= n; j++) { const u = j / (n + 1), s = (n > 1 ? (j % 2 ? 1 : -1) * Math.sign(c) * (0.25 + Math.abs(c)) : c * 1.4) * Math.min(1.7, l * 0.12), m = [ax + (bx - ax) * u - (by - ay) / l * s, ay + (by - ay) * u + (bx - ax) / l * s], w = add.at(-1) ?? [ax, ay]; if (g.clear(...w, ...m) && g.clear(...m, bx, by) && !g.within(...m)) add.push(m) } pts.splice(i, 0, ...add) }
    return this.amble(new Line(rounded([...lead.slice(0, -1), ...pts])), o)
  }
  // On a longer way people stop for no great reason: to look at something, to get a better hold of the basket, to finish a sentence.
  amble(line, o) {
    const n = line.length, c = j => chip(this.k, 7000 + this.legs.length * 17 + j), pose = o.pose ?? 'walk'; if (!this.who || this.beast || this.busy || o.straight || o.ms || o.on || !['walk', 'arm', 'carry', 'over', 'top', 'lead', 'hold'].includes(pose) || calm(o.pace ?? this.pace) > 0.97 || n < 9 || (this.world.pour?.(this.now()) && !this.world.pour(this.now() - 75e3))) return this.along(line, o)
    let from = 0; for (let d = 4.5 + 11 * c(0), j = 1; d < n - 4; d += 15 + 17 * c(j), j += 7) {
      if (c(j + 1) > 0.68) continue; const [l, rest] = line.cut(d - from); this.along(l, o); line = rest; from = d; const h = l.face(l.length), r = c(j + 2), long = c(j + 3) > 0.78, free = pose === 'walk', side = c(j + 4) < 0.5 ? 1 : -1, ms = long ? 8000 + 13e3 * c(j + 5) : 2600 + 4600 * c(j + 5), up = r > 0.8 && !this.company
      this.keep(ms, { ...(this.company ? { pose: free ? 'talk' : undefined, act: 'say', rate: 0.75, face: h - 55 * this.company, watch: h - 80 * this.company } : { pose: free ? pick(this.k, 7008 + j + this.legs.length, ['easy', 'hips', 'folded', 'stand', 'easy', 'stand']) : undefined, face: r < 0.5 ? h + side * (r < 0.12 ? 150 : 40 + 60 * c(j + 6)) : h, nod: up ? -0.2 : undefined }), props: o.props, lamp: o.lamp, pause: 1 })
    }
    return this.along(line, o)
  }
  // How the last leg leaves them standing: what pose, at which point of the step, turned which way.
  ended(i) { const g = this.legs[i]; if (!g || g.gone) return null; if (g.move) { const m = g.move(this.base + g.z), pose = m.pose && this.who ? doing(this.who.body, m.pose, false) : g.now; return { pose, phase: m.phase ?? 0, ring: sector(m.face) } } return { pose: g.now, phase: g.p1, ring: g.r1 } }
  along(line, o = {}) {
    const b = this.who?.body, last = this.legs.at(-1), v = calm(o.pace ?? this.pace), g = new Leg({ line, a: this.t, v, pose: o.pose ?? 'walk', props: o.props, walked: this.far, first: this.fresh, last: false, up: o.up, lamp: o.lamp, gaze: o.gaze, load: o.load, came: this.came, straight: o.straight, ms: o.ms })
    this.legs.push(g); this.fit(g, last); this.takes(g); this.came += line.length; this.t = g.z; this.far += line.length; this.pos = line.at(line.length); this.lead = null; this.fresh = false; return this
  }
  // Works out how long a walk takes: first they get up or straighten up, then they turn round, then they set off.
  fit(g, last) {
    const b = this.who?.body, n = g.line.length, E = g.first ? null : this.ended(this.legs.indexOf(g) - 1); if (g.ms) g.v = n / g.ms * 1000; const v = g.v; this.top = Math.max(this.top ?? 0, v)
    g.now = !b ? g.pose : g.pose === 'walk' ? (v < 0.6 && CAN[b].has('slow') ? 'slow' : v > 1.1 && CAN[b].has('brisk') ? 'brisk' : 'walk') : doing(b, g.pose, true)
    g.side = E && n < 1.05 && g.straight && g.pose !== 'run' ? E.ring : undefined; g.r0 = E ? E.ring : sector(g.line.face(0)); g.r1 = g.side ?? sector(g.line.face(n))
    g.t1 = E && b ? shiftTime(b, E.pose, g.now) : 0; if (E && last?.line && E.pose === g.now) g.t1 = 0; const to = g.side ?? sector(g.line.face(0)), diff = E ? near8(g.r0, to) - g.r0 : 0; g.tt = this.beast ? 0 : last?.line && Math.abs(diff) < 2 ? 0 : TURN(diff); g.pre = (g.t1 + g.tt) * (v > 1.2 ? 0.5 : 1); if (g.ms) g.pre = Math.min(g.pre, g.ms / 1000 * 0.25)
    if (last?.line) g.join0 = last.join1 = !g.pre && Math.min(v, last.v) > 0.6 * Math.max(v, last.v)
    g.quick = g.pre ? (g.t1 + g.tt) / g.pre : 1; g.R = v > 1.3 || this.beast ? 0.6 : 1; g.z = g.a + (g.ms ?? Math.round((g.pre + n / v + g.R) * 1000)); const M = (g.z - g.a) / 1000 - g.pre - 2 * g.R; g.waves = Math.max(1, Math.round(M / (7 + 5 * chip(this.k, 7600 + this.legs.length))))
    const s = strideOf(g.now, b) * 0.25 * (this.who?.size ?? 1), h = Math.max(1, Math.round(n / s * 2)), h0 = g.h0 ??= E && (last?.line || last?.keeps) ? this.half % 2 : 0; g.p0 = passing(g.now) + h0 / 2; g.p1 = g.p0 + h / 2; g.turns = h / 2; this.half = h0 + h
  }
  // Whoever goes off with what they came with has had it standing beside them for as long as they needed their hands.
  takes(g) { if (!this.who) return; for (const p of g.props ?? []) { let j = this.legs.length - 2; while (j >= 0 && this.legs[j].stay && !this.legs[j].move && !same(this.legs[j].props, p)) j--; const from = this.legs[j]; if (j < 0 || j === this.legs.length - 2 || from.gone || !same(from.props, p)) continue; for (let i = j + 1; i < this.legs.length - 1; i++) (this.legs[i].put ??= []).push(p) } }
  // Metres covered s seconds into a walk. The pace comes and goes a little, and dies away before the end, unless they walk straight on.
  run(g, s) {
    const n = g.line.length, a = g.join0 ? 0 : g.R, b = g.join1 ? 0 : g.R, T = (g.z - g.a) / 1000 - g.pre; s -= g.pre; if (s <= 0) return 0; if (s >= T) return n; if (T < a + b) return n * smooth(s / T); const v = n / (T - (a + b) / 2); if (s < a) return v * s * s / (2 * a); if (s > T - b) return n - v * (T - s) ** 2 / (2 * b)
    const M = T - a - b; let u = s - a; if (M > 5 && !this.beast) { const w = 6.28318 * g.waves / M; u += 0.17 / w * (Math.cos(w * u) - 1) + 0.09 / w * (Math.cos(2 * w * u) - 1) / 2 } return v * (a / 2 + u)
  }
  // Stays: { pose, act, face, rate, hz, props, up, talk, move, dry }
  // Rain: those who are shy of it run for cover, wait till it is over, and come back if there is still time.
  stay(ms, o = {}) {
    ms = Math.max(0, Math.round(ms)); const a = this.now(), end = a + ms, here = this.pos, c = o.dry || o.move ? null : this.duck !== undefined ? this.duck : this.shy && ms > 8000 ? this.world.cover(this.id, here, a, end) : null; if (!c || c.go >= end || c.till <= a) return this.keep(ms, o)
    this.duck = this.shy ? undefined : null; if (c.go > a) this.keep(c.go - a, o); const slow = this.who?.body === 'H' || this.who?.body === 'G', run = { pose: slow ? 'walk' : 'run', pace: slow ? 1.75 : 2.1 + 0.8 * chip(this.k, 3320), on: 1 }
    if (c.at) { this.go([c.at.x, c.at.y], run); if (c.at.deep) this.go(c.at.deep, { straight: 1, pace: 1.2 }); this.keep(Math.max(1500, Math.min(c.till, end) - this.now()), { dry: 1, act: 'say', rate: 0.45, pose: pick(this.k, 3321, ['stand', 'folded', 'talk', 'stand', 'easy']), face: c.at.face + 50 * (chip(this.k, 3322) - 0.5) }); if (c.at.deep) this.go([c.at.x, c.at.y], { straight: 1 }) }
    else { this.leave(c.door, run); this.inside(Math.max(1500, Math.min(c.till, end) - this.now()), c.door) }
    if (end - this.now() > 45e3) { this.go(here); if (end > this.now()) return this.stay(end - this.now(), o) } return this
  }
  keep(ms, o = {}) {
    ms = Math.max(0, Math.round(ms)); const b = this.who?.body, last = this.legs.at(-1), E = this.ended(this.legs.length - 1), g = new Leg({ ...o, came: this.came, stay: 1, x: this.pos[0], y: this.pos[1], a: this.t, z: this.t + ms, pose: o.pose ?? 'stand' })
    // Whoever comes with something on their arm and only means to stand about does not put it down.
    if (last?.props && !g.props && o.props !== null && !o.move && HANDS.has(g.pose) && b) { g.props = last.props; if (last.line) { const r = rests(b, last.pose, g.lamp ?? last.lamp); if (r !== 'stand') g.pose = r; g.lamp ??= last.lamp } else if (!HANDS.has(last.pose) && (LEGS.has(last.pose) || Object.values(REST).includes(last.pose))) g.pose = last.pose }
    else if (g.props && b && last?.line && last.props === g.props && HANDS.has(g.pose)) { const r = rests(b, last.pose, g.lamp ?? last.lamp); if (r !== 'stand') g.pose = r }
    g.now = b ? doing(b, g.pose, false) : g.pose; if (E && E.pose === g.now && LEGS.has(g.now)) { g.p1 = E.phase; g.keeps = true } else g.p1 = still0(g.now); const face = g.face ?? this.heading(this.legs.length - 1), m = o.move?.(this.base + this.t); g.r1 = sector(m ? m.face : face); g.r0 = E ? E.ring : g.r1; g.turn = near8(g.r0, g.r1) - g.r0
    // Down on a bench or on their knees: turn round first, then down. Otherwise straighten up and then turn.
    const sh = E && b && !m ? shiftTime(b, E.pose, g.now) : 0, tt = this.beast || m ? 0 : TURN(g.turn), first = b && lowOf(b, g.now) && !lowOf(b, E?.pose); g.t1 = first ? tt : 0; g.t2 = first ? 0 : sh; g.sh = sh; g.tt = tt; g.lead = sh + tt; const T = ms / 1000; g.quick = g.lead && T < g.lead + 0.25 ? (g.lead + 0.25) / Math.max(0.1, T) : 1; g.lead /= g.quick
    // Work goes by whole strokes, from rest to rest.
    const W = T - g.lead; if (g.act === 'work') g.strokes = Math.max(1, Math.round((g.hz ?? 0.6) * (WORK.has(g.now) ? 0.85 : 1) * W)); if (g.act === 'cycle') g.strokes = Math.max(1, Math.round((g.hz ?? 0.8) * W)); g.swap = WORK.has(g.now) && T < 7 && g.strokes ? g.lead + W / g.strokes * 0.5 - 0.25 : 0
    if (!g.act || g.act === 'say') if (IDLE.includes(g.now) && !g.props && !g.still && !m) { const N = Math.floor(W / (11 + 15 * chip(this.k, 13))); if (N > 2) g.slots = N }
    this.legs.push(g); this.t += ms; if (o.move) { const p = o.move(this.base + this.t); this.pos = [p.x, p.y] } return this
  }
  until(t, o) { return this.stay(t - this.now(), o) }
  // It has just begun to pour. A minute later everybody who is going to get wet is wet.
  hurry(o) { if (this.beast || o.straight || o.wet || !this.world.pour?.(this.now())) return o; return { ...o, wet: 1, pace: (o.pace ?? this.pace) * (this.world.pour(this.now() - 75e3) ? 1.08 : 1.42) } }
  leave(door, o = {}) { o = this.hurry(o); const p = DOORS[door]; if (!p) throw new Error('No door ' + door); this.go(p.at(-1), o); const g = this.legs.at(-1), was = g.line.length; g.line = new Line(rounded([...g.line.p.slice(0, -1), ...[...p].reverse()])); g.last = true; this.fit(g, this.legs.at(-2)); this.far += g.line.length - was; this.t = g.z; this.pos = p[0]; return this }
  inside(ms, door) { ms = Math.max(0, Math.round(ms)); this.legs.push(new Leg({ gone: 1, a: this.t, z: this.t + ms })); this.t += ms; return this.enter(door) } // out of sight, then out again by some door
  // Sets out so as to be just here at that moment.
  pass(spot, t) { let best = 1e9, at = 0; for (let s = 0; s < this.t; s += 200) { const g = this.legs[this.leg(s)]; if (g.gone) continue; const p = g.line ? g.line.at(this.run(g, (s - g.a) / 1000)) : [g.x, g.y], d = Math.hypot(p[0] - spot[0], p[1] - spot[1]); if (d < best) { best = d; at = s } } this.base = t - at; return this }
  // Makes the trip so far end at this moment, then goes on from there.
  arrive(t) { this.base = t - this.t; return this }
  get from() { return this.base } get to() { return this.base + this.t }
  leg(t) { const L = this.legs; let a = 0, b = L.length - 1; while (a < b) { const m = (a + b + 1) >> 1; L[m].a <= t ? a = m : b = m - 1 } return a }
  // The direction they last walked in, for whatever follows them.
  heading(i) { for (; i >= 0; i--) { const l = this.legs[i].line; if (l) return l.lasts ??= l.face(l.length) } return 90 }
  // Is somebody walking just now, and for how many seconds has that been so?
  tempo(time) { const t = time - this.base; if (t < 0 || t >= this.t) return [true, Infinity]; const i = this.leg(t), g = this.legs[i], w = (t - g.a) / 1000, last = this.legs[i - 1]; if (g.gone) return [true, Infinity]; if (!g.line) return [false, last?.line ? w : Infinity]; if (w < g.pre) return [false, last?.line ? w : Infinity]; return [true, !g.pre && !last?.stay ? Infinity : w - g.pre] }
  at(time) {
    const t = time - this.base; if (t < 0 || t >= this.t) return null
    const i = this.leg(t), g = this.legs[i]; if (g.gone) return null
    const s = (t - g.a) / 1000, T = (g.z - g.a) / 1000, L = this.who, b = L?.body, k = this.k, prev = i > 0 && !g.first && !this.legs[i - 1].gone ? this.legs[i - 1] : null, next = this.legs[i + 1], o = { id: this.id, x: 0, y: 0, edge: false, face: 0, track: 0, walking: false, phase: 0, up: g.up ?? 0, props: g.props, lamp: g.lamp, pose: undefined, still: false, ease: undefined, open: undefined, v: undefined, walked: undefined, fore: undefined, was: undefined, nod: undefined, ring: undefined, head8: undefined, cols: undefined, hat: undefined, hcols: undefined, wide: undefined, size: undefined, head: undefined }; let q = s * g.quick, head = 0, ring
    if (g.line) {
      const n = g.line.length, d = this.run(g, s), p = g.line.at(d), h = g.line.face(d), w = s - g.pre
      o.x = p[0]; o.y = p[1]; o.face = o.track = h; o.walking = w > 0; o.v = g.v; { const out = i > 0 && this.legs[i - 1].gone; o.ease = g.line.straight(d) * smooth((out || g.join0 ? 9 : w) / 0.9) * smooth(next?.gone || g.join1 ? 1 : (T - s) / 0.9); o.open = smooth((Math.min(g.came + d, g.last ? n - d : next?.last ? n - d + next.line.length : 99) - 1) / 3.5) } const near = Math.max(4, 2.7 * n / Math.max(0.3, T - g.pre - g.R)); o.edge = g.came + d < near || (g.last ? n - d < near : next?.last && n - d + next.line.length < near) // a runner is two seconds from the door for longer
      if (prev) { const W = Math.min(2, 0.9 * (T - g.pre)); if (w < W) o.track = swing(this.heading(i - 1), g.line.face(0), h, w / W); if (prev.up) o.up = prev.up * (1 - smooth(s / 0.8)) }
      if (next?.up) o.up = Math.max(o.up, next.up * smooth(1 - (T - s) / 0.8))
      o.walked = g.walked + d; o.pose = g.now; o.phase = g.p0 + (n > 0 ? d / n : 0) * g.turns
      if (this.beast) { o.aside = g.line.side(d); if (prev) { const was = prev.line ? prev.line.side(prev.line.length) : this.lastSide(i - 1); if (s < 0.9) o.aside += (was - g.line.side(0)) * (1 - smooth(s / 0.9)) } }
      else {
        const E = prev && q < g.t1 + 1.1 ? this.ended(i - 1) : null; ring = g.side ?? g.line.ring(d); if (E) { const r0 = near8(g.side ?? g.line.ring(0), E.ring) - (g.side ?? g.line.ring(0)); if (r0) { ring += r0 * (1 - smooth((q - g.t1) / TURN(r0))); head = r0 * (smooth((q - g.t1) / TURN(r0)) - smooth((q - g.t1) / (0.62 * TURN(r0)))) } if (q < g.t1) Object.assign(o, shift(b, E.pose, E.phase, g.now, g.p0, q)) }
        const free = smooth(w / 0.6) * smooth((T - s) / 0.5); if (free > 0) head += free * (g.gaze !== undefined ? step8(g.gaze - h) : this.glimpse(time, 5600, u => { const r = chip(k, 40 + u); return r < 0.13 ? 1 : r < 0.26 ? -1 : 0 }))
      }
    } else {
      o.x = g.x; o.y = g.y; o.track = this.heading(i); o.pose = g.now; o.phase = g.p1; const lead = g.lead, w = s - lead, W = T - lead; let face = g.face ?? o.track
      if (g.move) {
        const m = g.move(time), u = smooth(s / 0.9); o.x = lerp(g.x, m.x, u); o.y = lerp(g.y, m.y, u); face = m.face; if (m.phase !== undefined) o.phase = m.phase; if (m.up !== undefined) o.up = m.up; if (m.trot !== undefined) { o.trot = m.trot; o.walked = m.walked } if (m.props) o.props = m.props; if (m.aside !== undefined) o.aside = m.aside
        if (b) { if (m.pose) o.pose = doing(b, m.pose, false); ring = turning(face); const E = prev && s < 0.8 ? this.ended(i - 1) : null; if (E) { const r = turning(g.move(this.base + g.a).face); ring += (near8(r, E.ring) - r) * (1 - smooth(s / 0.7)); if (s < FADE && E.pose !== o.pose) o.was = { pose: E.pose, phase: E.phase, k: 1 - smooth(s / FADE) } }
          if (!o.was && m.pose) { const old = g.move(time - 150), X = doing(b, old.pose ?? g.pose, false); if (X !== o.pose && s > 0.15) { let j = 0; while (j < 4 && doing(b, g.move(time - 37 * (j + 1)).pose ?? g.pose, false) === o.pose) j++; o.was = { pose: X, phase: old.phase ?? 0, k: 1 - smooth((j + 0.5) / 4.5) } } } }
      } else if (b) {
        const gate = smooth(w / 0.5) * smooth((T - s) / 0.5); ring = g.r0 + g.turn * smooth((q - g.t2) / (g.tt || 1)); if (g.turn && q < g.t2 + g.tt) head = g.turn * (smooth((q - g.t2) / (0.62 * g.tt)) - smooth((q - g.t2) / g.tt))
        if (g.talk) { // Turn about: one has the floor, the others listen, look at whoever is speaking, or at something else altogether.
          const { n, me, to, key, beat = 4600 } = g.talk, B = beat * 1.6, x = time / B + chip(key, 3), u = Math.floor(x), f = (x - u) * B, who = v => Math.floor(chip(key, v) * (n + 0.6)), eye = v => { const j = who(v); return j === me ? 0 : step8((j < n ? to[j] : to[(me + 1) % n] + (chip(k, v) - 0.5) * 120) - face) }, mine = who(u) === me, had = who(u - 1) === me
          head += gate * lerp(eye(u - 1), eye(u), smooth((f - 700 * chip(k, u)) / 600)); this.idle(o, g, w, W, b); if (IDLE.includes(g.now) && !g.props && w > 0) { const A = doing(b, g.act ?? 'talk', false), idle = o.pose; if (mine) { o.pose = A; o.phase = this.raise(time, 0.85) * gate * smooth((f - 350) / 500) * smooth((B - f) / 500); if (!had && f < 350) o.was = { pose: idle, phase: 0, k: 1 - smooth(f / 350) }; else o.was = undefined } else if (had && f < 350) o.was = { pose: A, phase: 0, k: 1 - smooth(f / 350) }
            if (s > T - FADE && o.pose !== g.now) o.was = { pose: o.pose, phase: 0, k: 1 - smooth((s - T + FADE) / FADE) }, o.pose = g.now, o.phase = g.p1; else if (w < FADE && o.pose !== g.now) o.was = { pose: g.now, phase: g.p1, k: 1 - smooth(w / FADE) } }
        } else {
          if (!g.act || g.act === 'say') this.idle(o, g, w, W, b); if (g.act === 'say' && !LEGS.has(g.now)) o.phase = this.raise(time, g.rate ?? 0.5) * gate
          else if (g.act === 'work' && w > 0 && !LEGS.has(g.now)) { const c = w / W * g.strokes, n = Math.floor(c); o.phase = WORK.has(g.now) && g.strokes > 7 && n && n < g.strokes - 1 && chip(k, 900 + n + i * 31) < 0.3 ? 0 : 0.5 - 0.5 * Math.cos(6.28318 * c) }
          else if (g.act === 'sip') { const P = 15000 + 22000 * chip(k, 6), f = (time / P + chip(k, 7)) % 1 * P / 1000; o.phase = f < 4.2 ? smooth(Math.min(f / 1.0, (4.2 - f) / 1.1)) * gate : 0 }
          else if (g.act === 'cycle' && w > 0) o.phase = g.p1 + w / W * g.strokes
          if (!g.still && gate > 0) head += gate * this.glimpse(time, 5600 + 8000 * chip(k, 9), u => { const r = chip(k, 100 + u); return g.watch !== undefined && r < 0.75 ? step8(g.watch - face) : r > 0.6 ? step8((chip(k, 200 + u) - 0.5) * 170) : 0 }); else if (g.watch !== undefined) head += gate * step8(g.watch - face)
        }
        if (q < g.t1) { const E = this.ended(i - 1); o.pose = E.pose; o.phase = E.phase; o.was = undefined } else if (q < g.t1 + g.sh) { const E = this.ended(i - 1); o.was = undefined; Object.assign(o, shift(b, E.pose, E.phase, g.now, g.p1, q - g.t1)) }
        o.nod = g.nod ? g.nod * smooth(w / 0.8) * smooth((T - s) / 0.8) : undefined
      }
      if (this.beast && o.aside === undefined) { o.aside = this.lastSide(i); if (prev) { const was = this.lastSide(i - 1); o.aside = was + (o.aside - was) * smooth(s / 0.7) } }
      o.face = face; if (prev && prev.stay && (prev.up ?? 0) !== (g.up ?? 0) && s < 0.8 && !g.move) o.up = lerp(prev.up ?? 0, g.up ?? 0, smooth(s / 0.8))
      o.fore = g.fore; o.open = smooth((Math.min(g.came, next?.last ? next.line.length : 99) - 1) / 3.5); o.edge = (g.came < 7 && s < 2.1) || !!(next?.last && next.line.length < 7 && g.z - t < 2100); o.still = true
    }
    if (this.beast) { o.beast = this.beast; o.size = this.size; o.pose = undefined; o.what = g.pose; o.load = this.load; o.walked ??= this.gone(time); o.since = this.tempo(time)[1]; return o }
    if ((prev?.put || g.put) && !g.move) o.props = inHand(prev ? prev.props : g.props, o.props, prev ? (s - (g.swap ?? 0)) / 0.7 : 1, prev?.put, g.put)
    else if (prev && prev.props !== o.props && !g.move) o.props = inHand(prev.props, o.props, (s - (g.swap ?? 0)) / 0.5)
    o.ring = ring; o.head8 = ring + head; o.still = !o.walking
    const wet = g.dry ? prev && !prev.dry ? 1 - smooth(s / 0.9) : 0 : prev?.dry ? smooth(s / 0.9) : 1; if (wet > 0 && !o.up) cloak(this.world, o, L, k, time, wet); return dressed(o, L)
  }
  // Whoever stands for long shifts from one foot to the other, folds their arms, lets them hang again.
  idle(o, g, w, W, b) { if (!g.slots || w < 0) return; const P = W / g.slots, j = Math.min(g.slots - 1, Math.floor(w / P)), f = w - j * P, what = n => n <= 0 || n >= g.slots - 1 || chip(this.k, 740 + n) < 0.35 ? g.now : doing(b, IDLE[Math.floor(chip(this.k, 760 + n) * 4)], false), now = what(j), was = what(j - 1); o.pose = now; o.phase = 0; if (f < 0.45 && now !== was) o.was = { pose: was, phase: 0, k: 1 - smooth(f / 0.45) } }
  // A look this way or that: which way is settled for a while at a time, and the head takes half a second to get there.
  glimpse(time, P, eye) { const x = time / P + chip(this.k, 10), u = Math.floor(x), f = (x - u) * P, now = eye(u); if (f > 600) return now; return lerp(eye(u - 1), now, smooth(f / 600)) }
  lastSide(i) { for (; i >= 0; i--) { const g = this.legs[i]; if (g.line) return g.line.side(g.line.length); if (g.face !== undefined) return Math.cos(g.face / DEG) >= 0 ? 1 : -1 } return 1 }
  // How far along the whole way they are, also a little before the start and after the end; and what lies at such a point.
  gone(time) { const t = time - this.base; if (t < 0) return t / 1000 * calm(this.pace); if (t >= this.t) return this.far + (t - this.t) / 1000 * calm(this.pace); const g = this.legs[this.leg(t)]; if (!g.line) { let i = this.leg(t); while (i >= 0 && !this.legs[i].line) i--; return i < 0 ? 0 : this.legs[i].walked + this.legs[i].line.length } return g.walked + this.run(g, (t - g.a) / 1000) }
  point(w) { let g; for (const l of this.legs) if (l.line) { g = l; if (w <= l.walked + l.line.length) break } return [g, g.line.at(w - g.walked)] }
  spot(w) { // the way ahead is taken from a little before to a little after, so that whoever walks beside it swings round corners
    if (w < 0 || w > this.far) return null; const [g, [x, y]] = this.point(w), [, a] = this.point(Math.max(0, w - 0.7)), [, b] = this.point(Math.min(this.far, w + 0.7)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), whole = Math.min(this.far, w + 0.7) - Math.max(0, w - 0.7), out = Math.min(w, this.far - w); return { x, y, wide: l > whole + 0.2 ? 1 : smooth(l / whole * 1.6), face: l > 0.02 && l <= whole + 0.2 ? toward(a[0], a[1], b[0], b[1]) : g.line.face(w - g.walked), edge: out < Math.max(4, 2.6 * this.top), open: smooth((out - 2) / 3) } }
  // Which way somebody is turned who has come this far along the same way. Where two walks meet they turn over half a metre.
  way(w, what = 'ring') {
    const L = this.legs; let i = 0, j = -1; for (; i < L.length; i++) if (L[i].line) { j = i; if (w <= L[i].walked + L[i].line.length) break } const g = L[j], d = clamp(w - g.walked, 0, g.line.length), r = g.line[what](d), R = 0.3, to = q => what === 'ring' ? near8(r, q) : q
    if (d < R) { let p = j - 1; while (p >= 0 && !L[p].line) p--; if (p >= 0) { const q = to(L[p].line[what](L[p].line.length)); return r + (q - r) * (0.5 - 0.5 * smooth(d / R)) } } else if (g.line.length - d < R) { let p = j + 1; while (p < L.length && !L[p].line) p++; if (p < L.length) { const q = to(L[p].line[what](0)); return r + (q - r) * (0.5 - 0.5 * smooth((g.line.length - d) / R)) } } return r
  }
  // A gesture now and then: up, held while it lasts, and down again.
  raise(time, rate) { const k = this.k, P = 3400 + 3600 * chip(k, 11), u = time / P + chip(k, 12), n = Math.floor(u), f = (u - n) * P; return chip(k, 300 + n) > rate ? 0 : smooth(Math.min(f / 750, (P - f) / 850)) * (0.8 + 0.2 * Math.sin(time * 0.0024 + k)) }
}
const FULL = { M: {}, W: {}, G: {}, H: {} }, full = (b, pose) => FULL[b][pose] ??= b + '.' + pose // the painted name of a pose, put together once
const dressed = (o, who) => { const b = who.body; o.pose = full(b, o.pose); if (o.was) o.was = { pose: full(b, o.was.pose), phase: o.was.phase, k: o.was.k }; o.cols = who.cols; o.hat = who.hat; o.hcols = who.hcols; o.wide = who.wide; o.size = who.size; o.head = who.head; return o }
// Whoever or whatever goes along with somebody else on the same way: geese, a dog, a horse in front of its cart, a guild.
// gap: metres behind (or ahead, if negative). side: metres to the right of the way.
export class Tail {
  constructor(id, who, lead, { gap = 1, side = 0, late = 250, beast, size, pose, props, wander = 0, still, hz, gaze, lamp, fore, up, abreast } = {}) { Object.assign(this, { id, who, lead, gap, side, late, abreast, beast, size, pose, props, wander, still, hz, gaze, lamp, fore, up, k: seed(id) }) }
  get from() { return this.lead.from + Math.min(0, this.gap / calm(this.lead.pace) * 1000 - 4000) } get to() { return this.lead.to + Math.max(0, this.gap / calm(this.lead.pace) * 1000 + 4000) }
  at(time) {
    const D = this.lead, k = this.k, w = this.wander, W = D.gone(time - this.late) - this.gap - w * 0.6 * Math.sin(time * 0.00031 + k * 1.7), q = D.spot(W); if (!q) return null
    const a = q.face / DEG, sx = (this.side + w * Math.sin(time * 0.00045 + k)) * (this.abreast ? 0.7 + 0.3 * q.open : q.open) * q.wide, [moving, since] = D.tempo(time - this.late), b = this.who?.body, o = { id: this.id, x: q.x + Math.sin(a) * sx, y: q.y + Math.cos(a) * sx, edge: q.edge, face: q.face, track: q.face, walking: moving, walked: W, up: this.up ?? 0, props: this.props, phase: 0, still: !moving, since, train: true, fore: this.fore, lamp: this.lamp }
    if (this.beast) { if (!moving && w) { const P = 3400 + 4600 * chip(k, 1), x = time / P + chip(k, 2), n = Math.floor(x), f = (x - n) * P, down = v => chip(k, v + 50) < 0.55 ? 1 : 0; o.peck = lerp(down(n - 1), down(n), smooth(f / 420)) } o.beast = this.beast; o.size = this.size; o.aside = D.way(W, 'side'); return o }
    const go = doing(b, this.pose ?? 'walk', true), walk = go === 'walk' && calm(D.pace) < 0.6 ? 'slow' : go, rest = doing(b, this.still ?? (this.pose ? rests(b, this.pose, this.lamp) : 'stand'), false), foot = ((W / (strideOf(walk, b) * 0.25 * this.who.size) + chip(k, 3)) % 1 + 1) % 1, stands = this.hz ? 0.5 - 0.5 * Math.cos((since < 1e9 ? Math.max(0, since - 0.4) : time / 1000) * this.hz * 6.28318) : still0(rest)
    o.pose = moving ? walk : rest; o.phase = moving ? foot : stands; if (since < FADE) o.was = { pose: moving ? rest : walk, phase: moving ? 0 : foot, k: 1 - smooth(since / FADE) }
    // Standing, two who belong together half turn to each other.
    const r = D.way(W), to = this.abreast && this.side ? Math.sign(this.side) * (moving ? 1 - smooth(since / 0.5) : smooth((since - FADE) / 0.6)) : 0; o.ring = r + to
    { const P = 6400, x = time / P + chip(k, 4), u = Math.floor(x), f = (x - u) * P, eye = v => { const c = chip(k, v + 90); return this.gaze !== undefined ? (c < 0.7 ? step8(this.gaze) : 0) : c < 0.15 ? -1 : c < 0.3 ? 1 : 0 }; o.head8 = o.ring + lerp(eye(u - 1), eye(u), smooth(f / 600)) * (1 - Math.abs(to)) }
    cloak(D.world ?? D.lead?.world, o, this.who, k, time); return dressed(o, this.who)
  }
}
// Someone keeping step beside somebody else, stopping when they stop. They drop back a little, and catch up again.
export class Beside {
  constructor(id, who, lead, side, kid) { Object.assign(this, { id, who, lead, side, kid, k: seed(id) }) }
  at(t) {
    const L = this.lead.at(t); if (!L) return null; const k = this.k, w = this.who, b = w.body, a = L.track / DEG, s = this.side * (0.74 + 0.26 * (L.open ?? 1)), [moving, since] = this.lead.tempo(t), lag = 0.2 * (L.open ?? 1) * Math.sin(L.walked !== undefined ? L.walked / 2.9 + k : this.lead.gone(t) / 2.9 + k), walk = calm(this.lead.pace) < 0.6 && CAN[b].has('slow') ? 'slow' : 'walk', W = L.walked ?? this.lead.gone(t), foot = (W / (strideOf(walk, b) * 0.25 * w.size) + chip(k, 2)) % 1, rest = doing(b, ['stand', 'easy', 'stand', 'folded'][k % 4], false)
    const turned = Math.sign(this.side) * (moving ? 1 - smooth(since / 0.5) : smooth((since - FADE) / 0.6)), home = near8(L.ring, sector(L.track)), to = moving && since > 0.6 ? L.ring : lerp(L.ring, home, moving ? 1 - smooth(since / 0.5) : 1), eye = v => chip(k, v) < 0.42 ? Math.sign(this.side) : 0, x = t / 6100 + chip(k, 5), u = Math.floor(x), f = (x - u) * 6100
    const o = { id: this.id, mate: this.lead.id, x: L.x + Math.sin(a) * s + Math.cos(a) * lag, y: L.y + Math.cos(a) * s - Math.sin(a) * lag, edge: L.edge, face: L.track, track: L.track, ring: to + turned, walking: moving, ease: L.ease, open: L.open, walked: W, up: 0, phase: moving ? foot : 0, still: !moving, pose: moving ? walk : rest }
    if (since < FADE) o.was = { pose: moving ? rest : walk, phase: moving ? 0 : foot, k: 1 - smooth(since / FADE) }; o.head8 = o.ring + (1 - Math.abs(turned)) * lerp(eye(u - 1), eye(u), smooth(f / 600)); cloak(this.lead.world, o, w, k, t); return dressed(o, w)
  }
}
// A sack or an old cloak pulled over the head as soon as it rains or snows, by whoever has one and a hand free for it.
const CLOAKS = ['#b0905a', '#75614a', '#5d6470', '#7a4a34', '#8c7450', '#4f5a44', '#62505a', '#a08c6a'], worn = new Map()
export function cloak(W, o, who, k, time, part = 1) {
  if (!who || who.body === 'H' || who.hat.startsWith('kettle') || chip(k, 3330) > 0.72 || o.props?.some(p => p.at === 'crown' || p.at === 'neck')) return; const u = part * (W?.hooded?.(k, time) ?? 0); if (u <= 0) return
  const c = Math.floor(chip(k, 3331) * CLOAKS.length), kid = who.size < 0.8 ? 1.12 : 1, key = c + '/' + kid; let p = worn.get(key); if (!p) worn.set(key, p = { n: 'cape', at: 'neck', side: 'mid', k: kid, dy: 0, c: Array(6).fill(CLOAKS[c]) }); if (u < 1) p = { ...p, k: (0.7 + 0.3 * u) * kid, dy: 1.1 * (1 - u), fade: Math.min(1, u * 2.2) }; o.props = o.props ? [...o.props, p] : [p]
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
const NOBODY_THERE = []
export function giveWay(list) {
  const cell = 1.6, grid = new Map(), key = (x, y) => Math.floor(x / cell) * 1000 + Math.floor(y / cell)
  for (const p of list) { if (p.beast === 'goose') continue; const k = key(p.x, p.y), c = grid.get(k); c ? c.push(p) : grid.set(k, [p]) }
  const moves = []
  for (const p of list) {
    if (!p.walking || p.train) continue; const a = p.track / DEG, dx = Math.cos(a), dy = -Math.sin(a); let push = 0
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of grid.get(key(p.x + i * cell, p.y + j * cell)) ?? NOBODY_THERE) { if (q === p || q.id === p.mate || q.mate === p.id) continue; const rx = q.x - p.x, ry = q.y - p.y, al = rx * dx + ry * dy, la = -rx * dy + ry * dx; if (Math.abs(al) > 1.5) continue; const off = Math.abs(la); if (off >= 0.86) continue; const meet = q.walking && !q.beast ? Math.max(0, -Math.cos((q.track - p.track) / DEG)) * (q.ease ?? 1) : 0, need = 0.62 + 0.24 * meet - off; if (need <= 0) continue; const w = (1 - (al / 1.5) ** 2) ** 2, l = la + 0.05; push -= l / Math.sqrt(l * l + 0.026 - 0.01 * meet) * need * w * (q.walking ? 1 - (0.45 - 0.35 * meet) * (q.ease ?? 1) : 1) }
    push = 0.6 * Math.tanh(push / 0.6) * (p.ease ?? 1) * (0.35 + 0.65 * (p.open ?? 1)); if (push) moves.push([p, -dy * push, dx * push])
  }
  for (const [p, x, y] of moves) { p.x += x; p.y += y }
  return list
}
