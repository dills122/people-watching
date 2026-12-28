// Walking. Where each foot comes down is decided before the first step, so a planted foot never slides, on the level or on the diner's steps.
// Everything here is in the diner's own measure, in metres: x along the car from its near end towards the door (left in the picture), z out towards us.
import { dice } from '../../../jam/people.js'
const TH = .262, DO = [4.73, 8.15], DX = [-Math.cos(TH), Math.sin(TH)], DZ = [-Math.sin(TH), -Math.cos(TH)]
export const FLR = .92, PV = .16
export const toWorld = (x, z) => [DO[0] + DX[0] * x + DZ[0] * z, DO[1] + DX[1] * x + DZ[1] * z]
export const fromWorld = (X, Z) => { const a = X - DO[0], b = Z - DO[1]; return [a * DX[0] + b * DX[1], a * DZ[0] + b * DZ[1]] }
export const avenue = (x, z) => fromWorld(-9 + .9824 * x - .1867 * z, 11.4 + .1867 * x + .9824 * z) // the elevated railway's measure: x across the avenue, z away along it
export const ground = (x, z) => z < 0 && z > -4.02 && x > 0 && x < 8.4 ? FLR : x > 6.62 && x < 7.82 && z >= 0 && z < 1.02 ? z < .52 ? .9 : z < .755 ? .65 : .405 : z > -5.53 && z < 1.95 && x > -9 && x < 9.68 ? PV : 0

export const ease = u => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u) }
export const turnTo = (a, b, u) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * u }
export const heading = (dx, dz) => Math.atan2(dx, dz)

// A flat stretch with its corners taken in a curve, as people take them.
function round(points) {
  const out = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(.75, la * .48, lc * .48)
    if (r < .02) { out.push(b); continue }
    const p = [b[0] + (a[0] - b[0]) * r / la, b[1] + (a[1] - b[1]) * r / la], q = [b[0] + (c[0] - b[0]) * r / lc, b[1] + (c[1] - b[1]) * r / lc]
    for (let k = 0; k <= 4; k++) { const u = k / 4, v = 1 - u; out.push([p[0] * v * v + 2 * b[0] * u * v + q[0] * u * u, p[1] * v * v + 2 * b[1] * u * v + q[1] * u * u]) }
  }
  out.push(points.at(-1)); return out
}
// Nobody walks along a ruler. The line bends a little to one side and the other, never by much, and comes back to where it was going at every corner, step and stop.
const strolling = dice('strolling'), inRoom = (x, z) => z < 0 && z > -4.02 && x > -.2 && x < 8.4
function drifting(line, broad, key) {
  const out = [line[0]], at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const long = at.at(-1); if (long < 2.4) return line
  const a = strolling(key, 'bends') * 6.28, b = strolling(key, 'bends again') * 6.28, side = d => { const [x, z] = spotOn(line, at, d), room = inRoom(x, z) ? .035 : z > 1.95 || x > 9.7 || z < -6 ? .3 : .11; return broad * room * (.65 * Math.sin(d / 1.45 + a) + .35 * Math.sin(d / .83 + b)) * ease(d / 1.6) * ease((long - d) / 1.6) }
  for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]], l = at[i] - at[i - 1], n = Math.max(1, Math.ceil(l / .4)); if (l < 1e-6) continue; const ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; for (let k = 1; k <= n; k++) { const s = side(at[i - 1] + l * k / n); out.push([p[0] + ux * l * k / n - uz * s, p[1] + uz * l * k / n + ux * s]) } }
  return out
}
const spotOn = (pts, at, d) => { let i = 1; while (i < at.length - 1 && at[i] < d) i++; const u = Math.min(1, Math.max(0, (d - at[i - 1]) / (at[i] - at[i - 1] || 1))), a = pts[i - 1], b = pts[i] ?? a; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u] }
// The steps: where feet land going up, measured from the foot, and how long each takes.
const TREADS = [.42, .68, 1.0, 1.28, 1.65], CLIMB = [.62, .66, .66, .6, .52], DESCEND = [.55, .58, .62, .6, .56], FOOT = [7.2, 1.3]

// How long it takes to sit down and to get up again, ms.
export const SIT = 2300, RISE = 2000
// way: points on the ground, with 'up' or 'down' where the steps come. start: ms. Returns a walk to hand to `along`.
// pace: metres a second; an ordinary evening's stroll is .8. slow: longer over each step of the stairs. broad: how much the line may bend. key: whoever shares one bends together. mood: whose own unevenness it is, so that two friends drift apart and close up again.
// Nothing here depends on the start, so that a walk can be tried out first and moved to its time afterwards.
export function walk(way, start, { pace = .82, tall = 1, slow = 1.25, broad = 1, key, mood: own } = {}) {
  key ??= Math.round(pace * 1e4) * 31 + way.length * 7 + Math.round(((way[0][0] ?? 0) * 13 + (way.at(-1)[0] ?? 0) * 17 + (way.at(-1)[1] ?? 0) * 5) * 100); const stairs = way.includes('up') || way.includes('down')
  const mood = strolling(own ?? key, 'mood') * 6.28, breath = i => 1 + (pace < 1.15 ? .09 * Math.sin(i / 2.3 + mood) + .06 * Math.sin(i / 5.1 + 2 * mood) : 0)
  const runs = []; let flat = []
  for (const p of way) {
    if (p === 'up') { flat.push(FOOT); runs.push({ flat }, { up: 1 }); flat = [[FOOT[0], FOOT[1] - TREADS[4]]] }
    else if (p === 'down') { flat.push([FOOT[0], FOOT[1] - TREADS[4]]); runs.push({ flat }, { down: 1 }); flat = [FOOT] }
    else flat.push(p)
  }
  runs.push({ flat })
  const pts = [], at = [], falls = [0], times = [0]; let door
  const line = p => { const q = pts.at(-1); if (q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6) return; at.push(q ? at.at(-1) + Math.hypot(p[0] - q[0], p[1] - q[1]) : 0); pts.push(p) }
  const last = runs.filter(r => r.up || r.down || r.flat.length > 1).at(-1)
  for (const r of runs) {
    if (r.flat) {
      if (r.flat.length < 2) { line(r.flat[0]); continue }
      const w0 = at.length ? at.at(-1) : 0; for (const p of broad ? drifting(round(r.flat), broad, key) : round(r.flat)) line(p)
      const go = stairs && inRoom(...r.flat[r.flat.length >> 1]) ? pace * .88 : pace, long = at.at(-1) - w0, n = Math.max(1, Math.round(long / (tall * (.31 + .26 * go / tall)))), step = long / n, dt = Math.max(.42, step / go), easy = go < 1.15 && n > 3
      // slower off the mark, and slowing down over the last few steps before a stop
      for (let i = 1; i <= n; i++) { const first = falls.length, left = r === last ? n - i : 9; falls.push(w0 + step * i); times.push(times.at(-1) + dt * breath(first) * (first === 1 ? 1.3 : easy && first === 2 ? 1.1 : left === 0 ? easy ? 1.45 : 1.25 : easy && left === 1 ? 1.22 : easy && left === 2 ? 1.08 : 1)) }
    } else {
      const w0 = at.at(-1), up = r.up; line(up ? [FOOT[0], FOOT[1] - TREADS[4]] : FOOT)
      for (let i = 0; i < 5; i++) { const d = up ? TREADS[i] : TREADS[4] - (TREADS[3 - i] ?? 0); falls.push(w0 + d); times.push(times.at(-1) + (up ? CLIMB[i] : DESCEND[i]) * slow); if (up ? i === 3 : i === 0) door = times.at(-1) } // over the sill
    }
  }
  const K = falls.length - 1, long = falls[K], w = { from: start, pts, at, falls, times, long, tall }
  const spot = d => { let i = 1; while (i < at.length - 1 && at[i] < d) i++; const u = Math.min(1, Math.max(0, (d - at[i - 1]) / (at[i] - at[i - 1] || 1))), a = pts[i - 1], b = pts[i] ?? a; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u] }
  w.spot = spot; w.ground = falls.map(d => ground(...spot(d))); w.to = start + Math.round((times[K] + LEAD + TAIL) * 1000); if (door !== undefined) w.door = start + Math.round((door + LEAD) * 1000)
  w.head = falls.map(d => { const a = spot(Math.max(0, d - .32)), b = spot(Math.min(long, d + .32)); return heading(b[0] - a[0], b[1] - a[1]) })
  return w
}
export const LEAD = .38, TAIL = .34
export const shifted = (w, by) => ({ ...w, from: w.from + by, to: w.to + by, ...(w.door !== undefined && { door: w.door + by }) })

// Where a walker is at t: { x, z, yaw, done (metres walked), phase (footfalls passed), pace }
export function along(w, t) {
  const { falls, times } = w, K = falls.length - 1, s = (t - w.from) / 1000 - LEAD
  if (s <= 0) { const [x, z] = w.spot(0); return { x, z, yaw: w.head[0], done: 0, phase: .95 * s / LEAD, pace: 0 } }
  if (s >= times[K]) { const [x, z] = w.spot(w.long); return { x, z, yaw: w.head[K], done: w.long, phase: K + .4 * Math.min(1, (s - times[K]) / TAIL), pace: 0 } }
  let a = 0, b = K; while (b - a > 1) { const m = (a + b) >> 1; if (times[m] <= s) a = m; else b = m }
  const h = times[b] - times[a], u = (s - times[a]) / h, m0 = a ? (falls[b] - falls[a - 1]) / (times[b] - times[a - 1]) * h : 0, m1 = b < K ? (falls[b + 1] - falls[a]) / (times[b + 1] - times[a]) * h : 0, u2 = u * u, u3 = u2 * u
  const done = falls[a] * (2 * u3 - 3 * u2 + 1) + m0 * (u3 - 2 * u2 + u) + falls[b] * (3 * u2 - 2 * u3) + m1 * (u3 - u2), pace = (falls[a] * (6 * u2 - 6 * u) + m0 * (3 * u2 - 4 * u + 1) + falls[b] * (6 * u - 6 * u2) + m1 * (3 * u2 - 2 * u)) / h, [x, z] = w.spot(done)
  return { x, z, yaw: turnTo(w.head[a], w.head[b], ease(u)), done, phase: a + u, pace }
}
// Where each foot is planted, coming from and going to, for the footfall phase: [left, right] as { from, to, f, x0, z0, x1, z1, y0, y1, yaw0, yaw1 }
export function feet(w, phase) {
  const K = w.falls.length - 1, fall = k => { const i = Math.min(K, Math.max(0, k)), d = w.falls[i], [x, z] = w.spot(d); return { x, z, d, y: w.ground[i], yaw: w.head[i] } }
  return [0, 1].map(p => { const k = p + 2 * Math.floor((phase + .62 - p) / 2), a = fall(k), b = fall(k + 2); return { f: (phase + .62 - k) / 2, a, b, was: fall(k - 2), last: k >= K, first: k <= 0 } })
}
// The height underfoot as the body feels it, rising with each step up.
export const level = (w, phase) => { const K = w.falls.length - 1, i = Math.min(K, Math.max(0, Math.floor(phase))), a = w.ground[i], b = w.ground[Math.min(K, i + 1)]; return a + (b - a) * ease(phase - i) }
