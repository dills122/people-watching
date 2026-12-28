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
// From one place to another by the lanes, without doubling back at either end.
export function between(from, to, side = 0, via) {
  const a = typeof from === 'string' ? spots[from] : from, b = typeof to === 'string' ? spots[to] : to
  if (!via && far(a, b) < 7) return path([a, b], .5)
  const n0 = typeof from === 'string' ? from : nearest(a), n1 = typeof to === 'string' ? to : nearest(b), stops = [n0, ...(via ? [].concat(via) : []), n1], mid = []
  stops.forEach((n, i) => { if (!i) mid.push(spots[n]); else if (n !== stops[i - 1]) mid.push(...map.route(stops[i - 1], n).points.slice(1)) })
  if (typeof from !== 'string') { while (mid.length > 1 && far(a, mid[1]) < far(mid[0], mid[1]) + .8) mid.shift(); mid.unshift(a) }
  if (typeof to !== 'string') { while (mid.length > 2 && far(b, mid.at(-2)) < far(mid.at(-1), mid.at(-2)) + .8) mid.pop(); mid.push(b) }
  const clean = mid.filter((p, i) => !i || far(p, mid[i - 1]) > .3), moved = beside(clean, side, typeof to !== 'string'); if (typeof from !== 'string') moved[0] = a
  return path(moved, .7)
}
export const line = (...names) => path(names.flatMap((n, i) => i ? map.route(names[i - 1], n).points.slice(1) : [spots[n]]), .8)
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
const RAMP = .7
export const took = (length, pace) => (length / pace + RAMP) * 1000
function gone(sec, total, pace) { if (sec < RAMP) return pace * sec * sec / (2 * RAMP); if (sec > total - RAMP) return pace * (total - RAMP) - pace * (total - sec) ** 2 / (2 * RAMP); return pace * (sec - RAMP / 2) }
// parts: { line, pace } to walk, { at, for | until, face, pose, act } to stop. Returns a visit that starts at `from`.
export function chain(id, from, parts, o = {}) {
  let t = from, base = 0; const legs = []
  for (const p of parts) {
    if (p.line) { const pace = p.pace ?? o.pace ?? 1.2, t1 = t + took(p.line.length, pace); legs.push({ ...p, pace, t0: t, t1, base, walk: true }); base += p.line.length; t = t1 }
    else { const t1 = p.until != null ? Math.max(t + 2500, p.until) : t + p.for; legs.push({ ...p, t0: t, t1, base }); t = t1 }
  }
  return { id, ...o, from, to: t, legs }
}
const turn = (ax, ay, bx, by, k) => { const a = Math.atan2(ay, ax), d = Math.atan2(by, bx) - a, w = a + Math.atan2(Math.sin(d), Math.cos(d)) * k; return [Math.cos(w), Math.sin(w)] }
export const DOWN = { sit: 1700, bench: 1300, sleep: 5200 } // how long it takes to get down, and nearly as long to get up
export function place(v, t) {
  if (t < v.from || t >= v.to) return null
  let i = 0; while (i < v.legs.length - 1 && t >= v.legs[i].t1) i++
  const g = v.legs[i], first = i === 0, last = i === v.legs.length - 1
  if (g.walk) {
    const w = clamp(gone((t - g.t0) / 1000, (g.t1 - g.t0) / 1000, g.pace), 0, g.line.length), p = g.line.at(w), f = g.line.facing(w), k = g.wide ?? 0, toGo = g.line.length - w
    return { x: p.x + f.dy * k, y: p.y - f.dx * k, dx: f.dx, dy: f.dy, walking: true, walked: g.base + w, soft: Math.min(first ? 1 : smooth(0, 1.6, w), last ? 1 : smooth(0, 1.6, toGo)), enter: first ? w : 99, toGo: last ? toGo : 99, leg: g }
  }
  const since = t - g.t0, left = g.t1 - t, [x, y] = g.at, before = v.legs[i - 1], after = v.legs[i + 1]
  let [fx, fy] = g.face ? [g.face[0] - x, g.face[1] - y] : before?.walk ? (q => [q.dx, q.dy])(before.line.facing(before.line.length)) : [0, -1]; const n = Math.hypot(fx, fy) || 1; fx /= n; fy /= n
  if (before?.walk && since < 900) { const q = before.line.facing(before.line.length); [fx, fy] = turn(q.dx, q.dy, fx, fy, smooth(0, 900, since)) } else if (before && !before.walk && before.face && since < 900) { const u = before.face[0] - before.at[0], w = before.face[1] - before.at[1], m = Math.hypot(u, w) || 1;[fx, fy] = turn(u / m, w / m, fx, fy, smooth(0, 900, since)) } else if (after?.walk && left < 700) { const q = after.line.facing(0); [fx, fy] = turn(q.dx, q.dy, fx, fy, smooth(700, 0, left)) }
  const d = DOWN[g.pose], stays = q => q && !q.walk && q.pose === g.pose, low = d ? Math.min(before && !stays(before) ? smooth(300, d, since) : 1, after && !stays(after) ? smooth(300, d * .85, left) : 1) : 0
  return { x, y, dx: fx, dy: fy, walking: false, walked: g.base, since, left, low, soft: 0, enter: first ? 0 : 99, toGo: last ? 0 : 99, leg: g }
}
// Out of the picture, or in a far street or doorway: the only places where anybody may come from nowhere.
export const outside = (x, y, r = .4) => { if (y > 170 || x > 26.2) return true; const [px, , s] = proj(x, Math.max(1, y)); return px < -r * s || px > 1600 + r * s || 292 + 5.1 * s > 900 }

// People ease round each other and round carts and animals. Only walkers give way, and it depends on nothing but where everyone is now.
// A walker steps to the side of his own path on which there is more room; if the other is dead ahead, to his right. Going the same way, one takes the left and the other the right.
// The choice changes over gradually as the other crosses in front, so nobody ever hops from one side to the other.
const GAP = .78, { tanh, hypot, max } = Math
// A tent in the way: whoever is walking, leading or pushing swings out to the nearer side, early enough to pass the canvas.
function round_(p, [X, Z, R]) { const ex = p.x - X, ey = p.y - Z, along = Math.abs(ex * p.dx + ey * p.dy), off = ex * p.dy - ey * p.dx, r = R + (p.kind || p.team ? .75 : 0); return along < r * 2.6 && off < r && off > -r ? (r * tanh((off + .12) / .4) - off) * smooth(r * 2.6, r * .7, along) * (p.soft ?? 0) : 0 }
export function apart(people, solid) {
  const cells = new Map(), key = (i, j) => (i + 200) * 1000 + j, wide = []
  for (const p of people) { if (p.kind) { if (p.r) wide.push(p); if (p.kind !== 'dog') continue } const k = key(Math.floor(p.x / GAP), Math.floor(p.y / GAP)), c = cells.get(k); if (c) c.push(p); else cells.set(k, [p]) }
  const moved = []
  for (const p of people) {
    if (solid && p.kind && p.kind !== 'bird' && p.walking) { const by = round_(p, solid); if (by) moved.push(p, p.dy * by, -p.dx * by) }
    if (p.fixed || p.kind || !p.soft) continue
    // close to us two people half a step apart in depth look like one, so there they keep wider of each other from side to side
    let x = 0, y = 0; const i = Math.floor(p.x / GAP), j = Math.floor(p.y / GAP), close = smooth(37, 29, p.y), gap = GAP + .3 * close, flat = 1 - .5 * close, ra = close ? 2 : 1, rb = close ? 3 : 1
    const step = (q, ex, ey, u, reach, ease, strength) => {
      const near = (1 - u) ** ease * strength * (q.here ?? 1), moving = q.walking ? q.soft ?? 1 : 0, same = max(0, p.dx * q.dx + p.dy * q.dy) * moving, first = p.seed < q.seed || p.seed === q.seed && p.id < q.id ? 1 : -1
      const lean = 1 - same + same * first, aside = tanh((ex * p.dy - ey * p.dx + .22 * reach * lean) / (.45 * reach)) * near * reach * .62 // how far to his right
      x += p.dy * aside + ex * near * .7; y += -p.dx * aside + ey * near * .7
    }
    for (let a = -ra; a <= ra; a++) for (let b = -rb; b <= rb; b++) { const c = cells.get(key(i + a, j + b)); if (c) for (const q of c) { if (q === p || q.with === p.id || p.with === q.id) continue; const ex = p.x - q.x, ey = p.y - q.y, u = hypot(ex, ey * flat) / gap; if (u < 1) step(q, ex, ey, u, gap, 2, 1.7 - .7 * (q.walking ? q.soft ?? 1 : 0)) } }
    let n = hypot(x, y); if (n) { const k = GAP * .8 * tanh(n / (GAP * .8)) / n; x *= k; y *= k }
    for (const q of wide) { if (q.team === p.team && p.team) continue; const ex = p.x - q.x, ey = p.y - q.y, R = q.r + .5; if (ex > R || ex < -R || ey > R || ey < -R) continue; const u = hypot(ex, ey) / R; if (u < 1) step(q, ex, ey, u, R, 1, 1.25) }
    n = hypot(x, y); if (n) { const k = 1.15 * tanh(n / 1.15) / n * p.soft; x *= k; y *= k }
    if (solid && !p.home) { const by = round_(p, solid); if (by) { x += p.dy * by; y -= p.dx * by; n = 1 } }
    if (n) moved.push(p, x, y)
  }
  for (let i = 0; i < moved.length; i += 3) { moved[i].x += moved[i + 1]; moved[i].y += moved[i + 2] } // walkers' records are made afresh each time
  return people
}
