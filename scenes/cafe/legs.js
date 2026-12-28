// Getting about. A journey is a list of stays and walks, as in jam/people.js, but the walker keeps to the right-hand side,
// couples walk abreast where there is room, and long days are searched quickly.
import { path, streets, whereIs } from '../../jam/people.js'
import { NODES, LINKS } from './ground.js'
export const map = streets(NODES, LINKS)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
// How far from the middle of the way people keep: little among the tables, more on the open pavement.
const room = (x, z) => 1 - .62 * smooth(4.6, 3.6, Math.abs(x)) * smooth(9.0, 9.5, z) * smooth(13, 12.4, z)
const lanes = new Map()
export function lane(from, to, side = 0, via) { // side: metres further to the right than usual (a companion walks at the left, side < 0)
  const key = from + '>' + to + '>' + side + '>' + (via || ''); if (lanes.has(key)) return lanes.get(key)
  const l = via ? path([...map.route(from, via).points, ...map.route(via, to).points.slice(1)]) : map.route(from, to), n = l.length, o = {
    points: l.points, length: n,
    at(d) { const p = l.at(d), f = l.facing(d), k = (.24 + side * smooth(1.5, 5, d) * smooth(3, 8, n - d)) * room(p.x, p.y) * smooth(0, 1.4, d) * smooth(0, 1.2, n - d); return { x: p.x + f.dy * k, y: p.y - f.dx * k } },
    facing(d) { const a = o.at(Math.max(0, d - .3)), b = o.at(Math.min(n, d + .3)), m = Math.hypot(b.x - a.x, b.y - a.y); return m > 1e-6 ? { dx: (b.x - a.x) / m, dy: (b.y - a.y) / m } : l.facing(d) }
  }
  if (lanes.size > 4000) lanes.clear(); lanes.set(key, o); return o
}
export const RAMP = 700, walkTime = (from, to, pace) => { const n = map.route(from, to).length; return n ? Math.ceil(n / pace * 1000) + RAMP : 0 }
// stays: [{ place, until, doing, pace?, side?, ... }]; everything on a stay is handed on to whoever draws it, and `carrying` to the walk that leads there.
export function journey(stays, pace, start = 0) {
  const legs = []; let t = start
  stays.forEach((s, i) => {
    const until = Math.max(t, Math.round(s.until ?? Infinity)); legs.push({ ...s, kind: 'stay', from: t, to: until }); const next = stays[i + 1]; if (!next || until === Infinity) return
    const line = next.raw ? map.route(s.place, next.place) : lane(s.place, next.place, next.side, next.via), p = next.pace ?? pace; t = until + (line.length ? Math.ceil(line.length / p * 1000) + RAMP : 0); if (line.length) legs.push({ kind: 'walk', from: until, to: t, line, pace: p, carrying: next.carrying, toward: next.place })
  })
  return legs
}
export function where(legs, t) { let a = 0, b = legs.length - 1; if (b < 0 || t < legs[0].from || t >= legs[b].to) return null; while (a < b) { const m = (a + b) >> 1; if (t >= legs[m].to) a = m + 1; else b = m } const l = legs[a], w = t >= l.from ? whereIs([l], t, map) : null; if (w) { w.leg = l } return w }
