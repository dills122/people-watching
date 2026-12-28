// Getting about. A journey is a list of stays and walks, as in jam/people.js, but the walker keeps to the right-hand side, rounds his
// corners, drifts a little, goes now slower and now faster, and eases into every stop. Couples walk abreast where there is room.
import { path, streets } from '../../jam/people.js'
import { NODES, LINKS } from './ground.js'
export const map = streets(NODES, LINKS)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const turnTo = (a, b, k) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * k }
const text = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h ^ h >>> 15) >>> 0) / 4294967296 }
// How far from the middle of the way people keep: little among the tables, more on the open pavement.
const room = (x, z) => 1 - .62 * smooth(4.6, 3.6, Math.abs(x)) * smooth(9.0, 9.5, z) * smooth(13, 12.4, z)
// A corner is walked as a curve.
export function rounded(l, d) { const w = Math.min(.8, d, l.length - d); if (w < .05) return l.at(d); let x = 0, y = 0; for (const [k, m] of [[-1, 1], [-.5, 2], [0, 2], [.5, 2], [1, 1]]) { const p = l.at(d + k * w); x += p.x * m; y += p.y * m } return { x: x / 8, y: y / 8 } }
// Which way a line goes, taken over a metre or so, so that nobody is thrown sideways at a corner.
export const bearing = (l, d) => { let x = 0, y = 0; for (let j = -4; j <= 4; j++) { const f = l.facing(clamp(d + j * .3, 0, l.length)), k = 5 - Math.abs(j); x += f.dx * k; y += f.dy * k } const m = Math.hypot(x, y) || 1; return { dx: x / m, dy: y / m } }
const lanes = new Map()
export function lane(from, to, side = 0, via, way = 0) { // side: metres further to the right than usual (a companion walks at the left, side < 0); way: which of a few wanderings
  const key = from + '>' + to + '>' + side + '>' + (via || '') + '>' + way; if (lanes.has(key)) return lanes.get(key)
  const l = via ? path([...map.route(from, via).points, ...map.route(via, to).points.slice(1)]) : map.route(from, to), n = l.length, drift = d => .15 * Math.sin(d / 2.2 + way * 2.4) + .08 * Math.sin(d / 1.15 + way * 4.1), o = {
    points: l.points, length: n,
    at(d) { const p = rounded(l, clamp(d, 0, n)), f = bearing(l, clamp(d, 0, n)), k = (.24 + drift(d) * smooth(1, 4, d) * smooth(1, 4, n - d) + side * smooth(1.5, 5, d) * smooth(3, 8, n - d)) * room(p.x, p.y) * smooth(0, 1.4, d) * smooth(0, 1.2, n - d); return { x: p.x + f.dy * k, y: p.y - f.dx * k } },
    facing(d) { const a = o.at(Math.max(0, d - .3)), b = o.at(Math.min(n, d + .3)), m = Math.hypot(b.x - a.x, b.y - a.y); return m > 1e-6 ? { dx: (b.x - a.x) / m, dy: (b.y - a.y) / m } : l.facing(d) }
  }
  if (lanes.size > 4000) lanes.clear(); lanes.set(key, o); return o
}
// Setting off and stopping each take this long. Somebody who passes through without stopping has no such ramp at that end.
export const RAMP = 1200, walkTime = (from, to, pace) => { const n = map.route(from, to).length; return n ? Math.ceil(n / pace * 1000) + RAMP : 0 }
// How far one has come after `ms` of a walk of n metres that lasts T, easing off over r0 and easing down over r1.
export function covered(ms, T, n, r0 = RAMP, r1 = RAMP) { const k = Math.min(1, T / (r0 + r1 || 1)); r0 *= k; r1 *= k; const v = n / (T - (r0 + r1) / 2); return ms < r0 ? v * ms * ms / (2 * r0) : ms > T - r1 ? n - v * Math.max(0, T - ms) ** 2 / (2 * r1) : v * (ms - r0 / 2) }
// Nobody walks like a clock: a little quicker here, a little slower there, and still there on time.
export function breathe(d, n, seed = 0) { if (n < 3) return d; const a = Math.max(1, Math.round(n / (4.6 + 2 * seed))), b = Math.max(2, Math.round(n / (2.1 + seed))), s = seed < .5 ? -1 : 1; return d + n / Math.PI * (s * .11 / a * Math.sin(Math.PI * a * d / n) + .05 / b * Math.sin(Math.PI * b * d / n)) }
// stays: [{ place, until, doing, pace?, side?, ... }]; everything on a stay is handed on to whoever draws it, and `carrying` to the walk that leads there.
export function journey(stays, pace, start = 0) {
  const legs = []; let t = start
  stays.forEach((s, i) => {
    const until = Math.max(t, Math.round(s.until ?? Infinity)); legs.push({ ...s, kind: 'stay', from: t, to: until }); const next = stays[i + 1]; if (!next || until === Infinity) return
    const seed = text(s.place + next.place + (next.sit ?? s.sit ?? i)), line = next.raw ? map.route(s.place, next.place) : lane(s.place, next.place, next.side, next.via, Math.floor(seed * 6)), p = next.pace ?? pace; t = until + (line.length ? Math.ceil(line.length / p * 1000) + RAMP : 0); if (line.length) legs.push({ kind: 'walk', from: until, to: t, line, pace: p, carrying: next.carrying, toward: next.place, seed })
  })
  return legs
}
// Where somebody is on such a journey. `walked` is the ground covered: the legs are driven from it, so feet never slide.
export function where(legs, t) {
  let a = 0, b = legs.length - 1; if (b < 0 || t < legs[0].from || t >= legs[b].to) return null; while (a < b) { const m = (a + b) >> 1; if (t >= legs[m].to) a = m + 1; else b = m } const l = legs[a]; if (t < l.from) return null
  if (l.kind === 'stay') { const [x, y] = map.places[l.place]; return { x, y, dx: 0, dy: 0, walking: false, walked: 0, doing: l.doing, place: l.place, since: t - l.from, left: l.to - t, leg: l } }
  const n = l.line.length, walked = clamp(breathe(covered(t - l.from, l.to - l.from, n), n, l.seed), 0, n); return { ...l.line.at(walked), ...l.line.facing(walked), walking: true, walked, carrying: l.carrying, toward: l.toward, toGo: n - walked, since: t - l.from, left: l.to - t, leg: l }
}
// People who only go past: a line, the moment they set out, and the places where they stop on the way, [how far along, for how long, doing what, which way they look].
export function passage(line, from, pace, stops = [], seed = 0) {
  const legs = []; let t = from, d = 0, r0 = 0; const walk = (to, r1) => { const T = (to - d) / pace * 1000 + (r0 + r1) / 2; legs.push({ from: t, to: t + T, d0: d, d1: to, r0, r1, seed: (seed + legs.length * .37) % 1 }); t += T; d = to }
  for (const [at, dur, doing, yaw] of stops) { if (at < d + 1.5 || at > line.length - 1.5) continue; walk(at, RAMP); legs.push({ stay: 1, from: t, to: t + dur, d0: at, d1: at, doing, yaw }); t += dur; r0 = RAMP } walk(line.length, 0); return legs
}
export function along(legs, t) { let i = 0; while (i < legs.length - 1 && t >= legs[i].to) i++; const l = legs[i], since = t - l.from, left = l.to - t; if (l.stay) return { d: l.d0, walking: false, walked: 0, toGo: 0, since, left, leg: l }; const n = l.d1 - l.d0, u = clamp(breathe(covered(since, l.to - l.from, n, l.r0, l.r1), n, l.seed), 0, n); return { d: l.d0 + u, walking: true, walked: l.r0 ? u : l.d0 + u, toGo: l.r1 ? n - u : 9, since, left, leg: l } }
