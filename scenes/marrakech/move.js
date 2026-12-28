// Ways across the square, and how a body moves along them. Metres: x to the right, y away from the terrace.
import { HOUR, MINUTE } from '../../engine/living-timeline.js'
import { path, streets } from '../../jam/people.js'
import { proj } from './place.js'
export { HOUR, MINUTE }
export const at = (hour, minute = 0) => ((hour - 4 + 24) % 24) * HOUR + minute * MINUTE // milliseconds into a day that starts at 04:00
export const hourOf = ms => (ms / HOUR + 4) % 24
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

// Capitals with a number are where people come from and go to: out of the picture, or into a street or a doorway.
// The S gates and W0 and E0 lie below and beside the frame, so nobody starts in view.
const LINKS = 'W0-M M-O O-E0 M-S1 O-S2 O-S3 M-a O-L W1-a W1-b a-b b-c c-W2 c-d d-W2 d-e e-W3 d-f f-g e-h h-W4 h-i i-W4 i-N1 i-N2 g-j h-j j-N2 j-N3 k-N3 k-N4 k-l l-m m-n n-o o-p p-q q-L q-r r-E1 r-s s-p s-t t-u u-v v-w w-k w-N4 s-x x-y y-z z-A A-w x-B B-E2 B-C C-E3 C-D D-E4 D-E E-E5 E-A c-K K-p K-G G-o G-H H-n H-f f-G g-I I-m I-j a-L L-r'.split(' ').map(l => l.split('-'))
export const map = streets({
  W0: [-14, 21.4], W1: [-18.6, 31.5], W2: [-28, 47], W3: [-41, 70], W4: [-60, 102], N1: [-66, 184], N2: [-40, 186], N3: [-14, 186], N4: [2.6, 184], S1: [-6.6, 13.4], S2: [-.5, 13.4], S3: [3, 13.4], E0: [11.4, 21.6], E1: [13.6, 27.4], E2: [26, 46], E3: [26.9, 60], E4: [27.5, 78], E5: [28.1, 98],
  M: [-5.6, 21.3], O: [2.6, 21.2],
  a: [-11.6, 25.4], b: [-13, 34.5], c: [-14.5, 41.3], d: [-22, 50], e: [-29, 66], f: [-13, 60.5], g: [-13.4, 78], h: [-31, 92], i: [-45, 120], j: [-18, 128], k: [.9, 142], l: [.9, 112], m: [.9, 90], n: [1, 68], o: [1.1, 52], p: [1.7, 42], q: [2.4, 30.5], r: [8.2, 29], s: [8, 41], t: [8, 60], u: [8, 82], v: [8, 105], w: [8, 130], x: [14.9, 40.5], y: [15, 62], z: [15, 88], A: [15, 114], B: [22, 45], C: [22, 62], D: [22.2, 84], E: [22.3, 108], G: [-4.6, 48], H: [-1.6, 64], I: [-1.6, 88], K: [-3.6, 41.2], L: [2, 23.8]
}, LINKS)
const spots = map.places
export const LANES = LINKS.map(l => l.map(n => spots[n])) // where feet and wheels have worn the ground
const GATE = /\d/
export const GATES = Object.keys(spots).filter(n => GATE.test(n)), NODES = Object.keys(spots).filter(n => !GATE.test(n))
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const nearest = p => NODES.reduce((best, n) => far(spots[n], p) < far(spots[best], p) ? n : best)
// The same way, walked `k` metres to one side.
export function beside(points, k, keepEnd = false) {
  return points.map((p, i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], n = far(a, b) || 1; return i === points.length - 1 && keepEnd ? p : [p[0] + (b[1] - a[1]) / n * k, p[1] - (b[0] - a[0]) / n * k] })
}
// Nobody turns a corner like a soldier: each one is cut, a couple of metres before and after.
export function soft(points, r = 2.4) {
  if (points.length < 3) return points
  const out = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1], b = points[i], c = points[i + 1], m = far(a, b) || 1, n = far(b, c) || 1, k = Math.min(r, m * .45, n * .45), p = [lerp(b[0], a[0], k / m), lerp(b[1], a[1], k / m)], q = [lerp(b[0], c[0], k / n), lerp(b[1], c[1], k / n)]
    for (const u of [0, .25, .5, .75, 1]) out.push([lerp(lerp(p[0], b[0], u), lerp(b[0], q[0], u), u), lerp(lerp(p[1], b[1], u), lerp(b[1], q[1], u), u)])
  }
  out.push(points.at(-1)); return out
}
// From one place to another by the lanes, without doubling back at either end.
export function between(from, to, side = 0, via) {
  const a = typeof from === 'string' ? spots[from] : from, b = typeof to === 'string' ? spots[to] : to
  if (!via && far(a, b) < 7) return path([a, b], .5)
  const n0 = typeof from === 'string' ? from : nearest(a), n1 = typeof to === 'string' ? to : nearest(b), stops = [n0, ...(via ? [].concat(via) : []), n1], mid = []
  stops.forEach((n, i) => { if (!i) mid.push(spots[n]); else if (n !== stops[i - 1]) mid.push(...map.route(stops[i - 1], n).points.slice(1)) })
  if (typeof from !== 'string') { while (mid.length > 1 && far(a, mid[1]) < far(mid[0], mid[1]) + .8) mid.shift(); mid.unshift(a) }
  if (typeof to !== 'string') { while (mid.length > 2 && far(b, mid.at(-2)) < far(mid.at(-1), mid.at(-2)) + .8) mid.pop(); mid.push(b) }
  const clean = mid.filter((p, i) => !i || far(p, mid[i - 1]) > .3), moved = beside(clean, side, typeof to !== 'string'); if (typeof from !== 'string') moved[0] = a
  return path(soft(moved), .7)
}
export const line = (...names) => path(soft(names.flatMap((n, i) => i ? map.route(names[i - 1], n).points.slice(1) : [spots[n]])), .8)
// The way somebody takes who keeps `gap` metres behind a cart or an animal on this line, `side` metres to its flank.
export function trail(l, gap, side = 0) {
  const p = l.points, n = far(p[0], p[1]) || 1, first = [p[0][0] - (p[1][0] - p[0][0]) / n * gap, p[0][1] - (p[1][1] - p[0][1]) / n * gap], out = [first]; let left = l.length - gap
  for (let i = 1; i < p.length; i++) { const d = far(p[i - 1], p[i]); if (left <= d) { out.push([lerp(p[i - 1][0], p[i][0], left / d), lerp(p[i - 1][1], p[i][1], left / d)]); break } out.push(p[i]); left -= d }
  return path(side ? beside(out, side) : out, 1)
}
// A line begun further back, so a long thing is out of sight when it sets off, and carried further on at the other end.
export function longer(l, start = 4, end = 4) { const p = l.points.map(q => [...q]), push = (a, b, by) => { const n = far(a, b) || 1; return [a[0] + (a[0] - b[0]) / n * by, a[1] + (a[1] - b[1]) / n * by] }; if (start) p[0] = push(p[0], p[1], start); if (end) p[p.length - 1] = push(p.at(-1), p.at(-2), end); return path(p, 1.4) }
// A piece of a line, from one distance along it to another.
export function cut(l, a, b) { const p = l.points, out = [[l.at(a).x, l.at(a).y]]; let d = 0; for (let i = 1; i < p.length; i++) { d += far(p[i - 1], p[i]); if (d > a + .05 && d < b - .05) out.push(p[i]) } out.push([l.at(b).x, l.at(b).y]); return path(out, 1) }
export const reverse = l => path([...l.points].reverse(), .7)

// ---------------------------------------------------------------- one body's visit: a chain of walks and stops
export const STROLL = .74 // metres a second, for whoever has no pace of his own
const RAMP = 1.2 // seconds it takes to get going, and to come to rest
const { sin, cos, PI, min, round } = Math
export const took = (length, pace) => (length / pace + RAMP) * 1000
// How far somebody has come, `sec` seconds into a walk of `len` metres. Left to themselves people never go at quite one pace: `breath` is how much it swells and sinks.
function gone(sec, len, pace, breath) {
  const total = len / pace + RAMP; sec = clamp(sec, 0, total)
  if (len < pace * RAMP) return len * smooth(0, total, sec)
  if (breath && total > 9) { const n = Math.max(1, round(total / 13)), u = 2 * PI * sec / total; sec -= breath * total / (2 * PI) * (sin(n * u) / n + .45 * sin((2 * n + 1) * u) / (2 * n + 1)) }
  if (sec < RAMP) return pace * sec * sec / (2 * RAMP); if (sec > total - RAMP) return pace * (total - RAMP) - pace * (total - sec) ** 2 / (2 * RAMP); return pace * (sec - RAMP / 2)
}
// One picture gives way to another over MELT ms. at(ago) names the picture shown so long ago; the answer is how far the change has got (1: long done) and what was there before.
export const MELT = 240
export function melting(now, at) {
  for (let i = 1, near = 0; i < 5; i++) { let far = MELT * i / 4, was = at(far); if (was === undefined || was === now) { near = far; continue }
    for (let n = 0; n < 4; n++) { const mid = (near + far) / 2, q = at(mid); if (q === undefined || q === now) near = mid; else { far = mid; was = q } } return [(near + far) / 2 / MELT, was] }
  return null
}
// Where a walk has got to after `w` metres of its line, and which way it heads there: some way to one side of the line, and wandering a little from side to side of that.
export function spot(g, w, more = 0) {
  const p = g.line.at(w), f = g.line.facing(w), c = g.curve; let k = (g.wide ?? 0) + more, q = 0
  if (c) { const L = g.line.length, room = 1 - .65 * smooth(32, 42, p.y) * smooth(-2, 3, p.x), a = c[0] * room * smooth(0, 5, w) * smooth(0, 5, L - w); k += a * sin(w * c[1] + c[2]); q = a * c[1] * cos(w * c[1] + c[2]) }
  const dx = f.dx + f.dy * q, dy = f.dy - f.dx * q, n = Math.hypot(dx, dy); return { x: p.x + f.dy * k, y: p.y - f.dx * k, dx: dx / n, dy: dy / n, nx: f.dy, ny: -f.dx }
}
// parts: { line, pace } to walk (from a to b metres along it, or the whole of it), { at, for | until, face, pose, act } to stop,
// { idle, for, face } to stop for a moment on the way. Returns a visit that starts at `from`.
export function chain(id, from, parts, o = {}) {
  let t = from, base = 0; const legs = [], easy = !(o.kind || o.run || o.team && o.twist === undefined), r = (o.twist ?? o.seed ?? .37) * 911 % 1
  for (let i = 0; i < parts.length; i++) {
    let p = parts[i]
    if (p.line) {
      // a corner is not a stop: two ways that meet there are walked as one
      while (parts[i + 1]?.for <= 1 && !parts[i + 1].line && parts[i + 2]?.line) { p = { ...p, line: path(soft([...p.line.points, ...parts[i + 2].line.points.slice(1)], 1.4), .8) }; i += 2 }
      const pace = p.pace ?? o.pace ?? STROLL, a = p.a ?? 0, b = p.b ?? p.line.length, L = p.line.length, still = !easy || p.run || pace > 1.7
      const g = { breath: still ? 0 : .15, curve: still || L < 7 ? 0 : [min(.5, (L - 5) * .03) * (.45 + .55 * r), 2 * PI / (15 + 12 * (r * 7 % 1)), r * 40], ...p, pace, a, b, t0: t, base, walk: true }
      g.t1 = p.upto ?? t + took(b - a, pace); g.d = p.upto ? gone((g.t1 - t) / 1000, b - a, pace, g.breath) : b - a; legs.push(g); base += g.d; t = g.t1
    } else {
      const q = legs.at(-1), t1 = p.until != null ? Math.max(t + 2500, p.until) : t + p.for, g = { ...p, t0: t, t1, base }
      if (p.idle && q?.walk) { const e = spot(q, q.a + q.d); g.at = [e.x, e.y] } legs.push(g); t = t1
    }
  }
  return { id, ...o, from, to: t, legs }
}
// A long way taken at leisure: here and there they stop for a moment, look at something, and go on. r gives the same numbers every time; sight(place, r) says what there is to look at.
export function amble(line, { r, pace = STROLL, every = 30, sight, ...o }) {
  const parts = [], L = line.length; let from = 0, d = 4 + every * r('stop', 0), k = 0
  const end = L - 4.5; if (sight) while (d < end) { const s = sight(line.at(d), line.facing(d), (...q) => r('sight', k, ...q)); if (s) { parts.push({ line, a: from, b: d, pace, ...o }, { idle: 1, ...s, carry: o.carry }); from = d } d += every * (.55 + .9 * r('stop', ++k)) }
  parts.push({ line, a: from, b: L, pace, ...o }); return parts
}
export const lasts = parts => parts.reduce((t, p) => t + (p.line ? took((p.b ?? p.line.length) - (p.a ?? 0), p.pace ?? STROLL) : p.for), 0)
export const swing = (ax, ay, bx, by, k) => { const a = Math.atan2(ay, ax), d = Math.atan2(by, bx) - a, w = a + Math.atan2(sin(d), cos(d)) * k; return [cos(w), sin(w)] }
export const DOWN = { sit: 2100, bench: 1700, sleep: 5600 } // how long it takes to get down, and nearly as long to get up
const TURN = 1300, AWAY = 1100 // to turn to what they came for, and to turn away from it again
const unit = (x, y) => { const n = Math.hypot(x, y) || 1; return [x / n, y / n] }
const way = (g, w) => { const s = spot(g, w); return [s.dx, s.dy] }
function rests(v, i) { // which way somebody faces while he stands at this stop
  const g = v.legs[i]; if (g.face) return unit(g.face[0] - g.at[0], g.face[1] - g.at[1])
  const p = v.legs[i - 1], n = v.legs[i + 1]; return p ? p.walk ? way(p, p.a + p.d) : rests(v, i - 1) : n?.walk ? way(n, n.a) : [0, -1]
}
export function place(v, t) {
  if (t < v.from || t >= v.to) return null
  let i = 0; while (i < v.legs.length - 1 && t >= v.legs[i].t1) i++
  const g = v.legs[i], first = i === 0, last = i === v.legs.length - 1, before = v.legs[i - 1], after = v.legs[i + 1]
  if (g.walk) {
    const w = gone((t - g.t0) / 1000, g.b - g.a, g.pace, g.breath), s = spot(g, g.a + w), toGo = g.d - w, a = first ? 1 : smooth(0, .5, w), z = last ? 1 : smooth(0, .5, toGo)
    return { x: s.x, y: s.y, dx: s.dx, dy: s.dy, walking: true, walked: g.base + w, along: g.a + w, stride: min(a, z), soft: min(!before || before.idle ? 1 : smooth(0, 1.6, w), !after || after.idle ? 1 : smooth(0, 1.6, toGo)), enter: first ? w : 99, toGo: last ? toGo : 99, leg: g }
  }
  const since = t - g.t0, left = g.t1 - t, long = g.t1 - g.t0, [x, y] = g.at; let [fx, fy] = rests(v, i); const own = [fx, fy]
  if (before) { const k = min(TURN, long * .5), q = before.walk ? way(before, before.a + before.d) : rests(v, i - 1); if (since < k) [fx, fy] = swing(q[0], q[1], fx, fy, smooth(0, k, since)) }
  if (after?.walk) { const k = min(AWAY, long * .5); if (left < k) { const q = way(after, after.a); [fx, fy] = swing(fx, fy, q[0], q[1], smooth(k, 0, left)) } }
  const d = DOWN[g.pose], stays = q => q && !q.walk && q.pose === g.pose, low = d ? min(before && !stays(before) ? smooth(300, d, since) : 1, after && !stays(after) ? smooth(300, d * .85, left) : 1) : 0, h = g.idle && before?.walk ? way(before, before.a + before.d) : own
  return { x, y, dx: fx, dy: fy, hx: h[0], hy: h[1], walking: false, idle: g.idle, walked: g.base, along: before?.walk ? before.a + before.d : 0, since, left, low, stride: 0, soft: g.idle ? 1 : 0, enter: first ? 0 : 99, toGo: last ? 0 : 99, leg: g }
}
// Out of the picture, or in a far street or doorway: the only places where anybody may come from nowhere.
export const outside = (x, y, r = .4) => { if (y > 170 || x > 26.2) return true; const [px, , s] = proj(x, Math.max(1, y)); return px < -r * s || px > 1600 + r * s || 292 + 5.1 * s > 900 }

// People ease round each other and round carts and animals. Only walkers give way, and it depends on nothing but where everyone is now.
// A walker steps to the side of his own path on which there is more room; if the other is dead ahead, to his right. Going the same way, one takes the left and the other the right.
// The choice changes over gradually as the other crosses in front, so nobody ever hops from one side to the other.
const GAP = .78, { tanh, hypot, max } = Math
// how much somebody is on the move: it falls away as he slows down for a stop
export const going = q => q.walking ? min(q.soft ?? 1, q.stride ?? 1) : 0
// the way he is going, even while he stands still for a moment and looks at something else
const way_ = p => p.idle ? [p.hx, p.hy] : [p.dx, p.dy]
// A tent in the way: whoever is walking, leading or pushing swings out to the nearer side, early enough to pass the canvas.
// A solid is [x, y, how far it reaches in depth, and across, whose it is, how much it counts].
function round_(p, [X, Z, R0, R1 = R0, whose, much = 1, soft_ = .4]) { if (whose && (p.kind || p.team === whose)) return 0; const [px, py] = way_(p), ex = p.x - X, ey = p.y - Z, along = Math.abs(ex * px + ey * py), off = ex * py - ey * px, R = lerp(R0, R1, Math.abs(py)), r = R + (!whose && (p.kind || p.team) ? .75 : 0); return along < r * 2.6 && off < r && off > -r ? (r * tanh((off + .12) / soft_) - off) * smooth(r * 2.6, r * .7, along) * (p.soft ?? 0) * much : 0 }
// Barrows, donkeys and bicycles swing round anybody who stands in their way, and whoever pushes or leads them goes along.
const ROLLS = p => p.walking && p.kind && p.kind !== 'bird' && p.kind !== 'dog' && p.kind !== 'cab' && p.kind !== 'tank'
export function apart(people, solids) {
  const cells = new Map(), key = (i, j) => (i + 200) * 1000 + j, wide = []
  for (const p of people) { if (p.kind) { if (p.r) wide.push(p); if (p.kind === 'cab' || p.kind === 'tank') { const d = p.dx < 0 ? -1 : 1; wide.push({ ...p, x: p.x + 1.5 * d, r: 1 }, { ...p, x: p.x + 2.6 * d, r: 1 }) } if (p.kind !== 'dog') continue } const k = key(Math.floor(p.x / GAP), Math.floor(p.y / GAP)), c = cells.get(k); if (c) c.push(p); else cells.set(k, [p]) }
  const moved = [], pairs = new Map(), swings = new Map()
  for (const p of people) {
    if (!ROLLS(p) || p.y > 90) continue; let by = 0; const i = Math.floor(p.x / GAP), j = Math.floor(p.y / GAP)
    for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const c = cells.get(key(i + a, j + b)); if (c) for (const q of c) if (!q.walking && !q.riding && !(q.team && q.team === p.team) && !q.id.startsWith(p.id) && !(q.up > .3)) by += round_({ ...p, soft: 1, team: undefined, kind: undefined }, [q.x, q.y, p.r + .3, p.r + .3, null, smooth(0, 1700, q.since ?? 1e4) * smooth(0, 1700, q.left ?? 1e4) * (q.here ?? 1), .16]) }
    if (by) { by = 1.3 * tanh(by / 1.3) * (p.stride ?? 1); const s = [p.dy * by, -p.dx * by, smooth(0, .4, Math.abs(by))]; moved.push(p, s[0], s[1]); swings.set(p.team ?? p.id + ' man', s) }
  }
  for (const p of people) {
    if (p.kind && p.kind !== 'bird' && p.walking) for (const s of solids) { const by = round_(p, s); if (by) moved.push(p, p.dy * by, -p.dx * by) }
    if (p.fixed || p.kind || !p.soft) continue
    const [hx, hy] = way_(p)
    // close to us two people half a step apart in depth look like one, so there they keep wider of each other from side to side
    let x = 0, y = 0; const i = Math.floor(p.x / GAP), j = Math.floor(p.y / GAP), close = smooth(37, 29, p.y), gap = GAP + .3 * close, flat = 1 - .5 * close, ra = close ? 2 : 1, rb = close ? 3 : 1
    const step = (q, ex, ey, u, reach, ease, strength) => {
      const near = (1 - u) ** ease * strength * (q.here ?? 1), moving = going(q), same = max(0, hx * q.dx + hy * q.dy) * moving, first = p.seed < q.seed || p.seed === q.seed && p.id < q.id ? 1 : -1
      const lean = 1 - same + same * first, aside = tanh((ex * hy - ey * hx + .22 * reach * lean) / (.45 * reach)) * near * reach * .62 // how far to his right
      x += hy * aside + ex * near * .7; y += -hx * aside + ey * near * .7
    }
    for (let a = -ra; a <= ra; a++) for (let b = -rb; b <= rb; b++) { const c = cells.get(key(i + a, j + b)); if (c) for (const q of c) { if (q === p || q.with === p.id || p.with === q.id) continue; const ex = p.x - q.x, ey = p.y - q.y, u = hypot(ex, ey * flat) / gap; if (u < 1) step(q, ex, ey, u, gap, 2, 1.7 - .7 * going(q)) } }
    let n = hypot(x, y); if (n) { const k = GAP * .8 * tanh(n / (GAP * .8)) / n; x *= k; y *= k }
    for (const q of wide) { if (q.team === p.team && p.team) continue; const ex = p.x - q.x, ey = p.y - q.y, R = q.r + .5; if (ex > R || ex < -R || ey > R || ey < -R) { if (!(Math.abs(ex) < 2.6 * R && Math.abs(ey) < 2.6 * R)) continue } const u = hypot(ex, ey) / R; const par = ROLLS(q) ? smooth(.5, .9, Math.abs(hx * q.dx + hy * q.dy)) * (q.stride ?? 1) : 0; if (u < 1) step(q, ex, ey, u, R, 1, 1.25 * (1 - .7 * par)); if (par) { const by = round_(p, [q.x, q.y, q.r + .3, q.r + .3, 'a barrow', par * (q.here ?? 1), .16]); x += hy * by; y -= hx * by } }
    n = hypot(x, y); if (n) { const k = 1.15 * tanh(n / 1.15) / n * p.soft; x *= k; y *= k }
    const s = swings.size && swings.get(p.team ?? p.id); if (s) { x = x * (1 - .6 * s[2]) + s[0]; y = y * (1 - .6 * s[2]) + s[1]; n = 1 }
    if (!p.home) for (const s of solids) { const by = round_(p, s); if (by) { x += hy * by; y -= hx * by; n = 1 } }
    if (n || p.stroll != null) { if (p.stroll != null) pairs.set(p.id, moved.length); moved.push(p, x, y) }
  }
  // two who walk together give way together, or the crowd would press them into one
  for (const [id, i] of pairs) { const p = moved[i], j = p.with && pairs.get(p.with); if (j === undefined) continue; for (const k of [1, 2]) { const a = moved[i + k], b = moved[j + k], both = (a + b) / 2; moved[i + k] = lerp(a, both, .75); moved[j + k] = lerp(b, both, .75) } }
  for (let i = 0; i < moved.length; i += 3) { moved[i].x += moved[i + 1]; moved[i].y += moved[i + 2] } // walkers' records are made afresh each time
  return people
}
