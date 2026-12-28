// Who is where, and why. No drawing here.
import { dice } from '../../jam/people.js'
import { plan } from './story/day.js'
import { passers } from './story/street.js'
import { along, toWorld, ground } from './story/walk.js'
import { weather, raining } from './story/sky.js'
import { days } from './story/days.js'
import { power } from './story/chance.js'
const DAY = 864e5, EPOCH = Date.parse('2026-11-01T09:00:00Z'), plans = new Map()

// A day is worked out once, from its own record and the night before's, and kept.
export function dayPlan(frame) { const { day } = frame.local; let p = plans.get(day); if (!p) { p = plan(day, frame.today, frame.yesterday || days.eve); for (const l of p.lives) l.segs.forEach((s, i) => { s.prev = l.segs[i - 1]; s.next = l.segs[i + 1]; if (s.walk) { s.in = !l.up && (!i || l.segs[i - 1].m === 'gone' || !!l.segs[i - 1].cab); s.out = i === l.segs.length - 1 || l.segs[i + 1].m === 'gone' || !!l.segs[i + 1].cab } }); const last = new Map(); for (const l of p.lives) { const was = last.get(l.id); if (was && Math.abs(was.to - l.from) < 100) { l.segs[0].prev = was.segs.at(-1); was.segs.at(-1).next = l.segs[0] } last.set(l.id, l) } plans.set(day, p); if (plans.size > 4) plans.delete(plans.keys().next().value) } return p }

// Where somebody is at that moment of that part of his day.
function place(s, t) { if (s.turns) return s.turns(t); if (s.walk) { const w = along(s.walk, t); return { x: w.x, z: w.z, w } } if (s.x1 === undefined) return s; const u = Math.min(1, Math.max(0, (t - s.from) / (s.to - s.from))), e = u * u * (3 - 2 * u); return { x: s.x + (s.x1 - s.x) * e, z: s.z + (s.z1 - s.z) * e } }
// Everyone on view: where they stand, and `seg`, what they are in the middle of. The painter turns that into a body.
function everyone(frame, dt) { // everyone on his own line, dt from now
  const { day } = frame.local, ms = frame.local.ms + dt, p = dayPlan(frame), list = [], sells = p.items.filter(i => i.thing === 'papers')
  const add = (l, t) => { const seen = soft((t - l.from) / 900) * soft((l.to - t) / 900); let i = l.at ?? 0; const segs = l.segs; if (!segs[i] || t < segs[i].from) i = 0; while (i < segs.length - 1 && t >= segs[i].to) i++; l.at = i; const s = segs[i]; if (t < s.from || t >= s.to || s.m === 'gone') return
    const { x, z, w } = place(s, t)
    list.push({ id: l.id, look: l.look, x, z, w, t, seg: s, tall: l.tall || 1, seen, edge: !!(s.up || s.cab || w && (s.in && w.done < 4 || s.out && s.walk.long - w.done < 4)) }) }
  for (const l of p.lives) if (ms >= l.from && ms < l.to) add(l, ms)
  const since = frame.time + dt - EPOCH, open = t => { const at = t - day * DAY; return sells.some(s => at > s.a && at < s.b) }
  for (const l of passers(since, frame.local.weekday, t => raining(t), open)) { if (!l.linked) { l.segs.forEach((s, i) => { s.prev = l.segs[i - 1]; s.next = l.segs[i + 1] }); l.linked = true } add(l, since) }
  return list
}
// How far each is off his line, to make room for the others, is worked out every .4 s and drawn through smoothly.
const EVERY = 400, rooms = new Map(), roomAt = (frame, k) => { const key = frame.local.day + '|' + k; let m = rooms.get(key); if (!m) { if (rooms.size > 60) rooms.clear(); rooms.set(key, m = makeRoom(everyone(frame, k * EVERY - frame.time))) } return m }
export function cast(frame) {
  const k = Math.floor(frame.time / EVERY), f = frame.time / EVERY - k, by = [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6], near = by.map((_, i) => roomAt(frame, k - 1 + i))
  return everyone(frame, 0).map(q => { if (!q.w || q.seg.up) return q; let x = 0, z = 0; near.forEach((m, i) => { const o = m.get(q.id); if (o) { x += o[0] * by[i]; z += o[1] * by[i] } }); if (!x && !z) return q; const go = soft(q.w.done / .3) * soft((q.seg.walk.long - q.w.done) / .3); x *= go; z *= go; return { ...q, x: q.x + x, z: q.z + z, aside: [x, z] } }).map(q => { const [x, y] = toWorld(q.x, q.z); return { id: q.id, x, y, edge: q.edge, look: q.look, dx: q.x, dz: q.z, h: q.seg.up ? 6 - .66 : q.w ? undefined : ground(q.seg.x1 ?? q.seg.x, q.seg.z1 ?? q.seg.z), w: q.w, aside: q.aside, seg: q.seg, t: q.t, tall: q.tall } })
}
// How brightly the jukebox glows: low while it waits for a dime, and slowly rising and falling while it plays.
export function jukebox(frame) { const { ms } = frame.local, s = dayPlan(frame).songs.find(([a, b]) => ms > a - 500 && ms < b + 1500); if (!s) return .38; const k = soft((ms - s[0]) / 900) * soft((s[1] + 1500 - ms) / 1500); return .38 + k * (.62 + .16 * Math.sin(ms / 1900)) }
// Two people never share a spot: whoever is walking leans off his line, always to the same side of the same person, and back again.
const soft = u => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v) }, going = q => q.w ? soft(q.w.done / .9) * soft((q.seg.walk.long - q.w.done) / .9) : 0 // 0 at rest, 1 well under way
// On which side of p does q go by: 1 on his left, -1 on his right. Settled once for the whole of the time that they are near each other on this walk of p's, from the ways they would have gone, so that nobody dithers, and the same for whoever is with either of them. Kept only to save working it out again.
const met = new Map(), STEP = 250, then_ = (s, t) => { while (s && t >= s.to) s = s.next; while (s && t < s.from) s = s.prev; return s && s.m !== 'gone' ? place(s, t) : null }
function side(p, q, ours, theirs) {
  const key = p.id + '|' + p.seg.from + '|' + q.id, n = Math.round(p.t / STEP); let e = met.get(key)
  if (!e || n < e.from || n > e.to) { let sum = 0
    const look = k => { const t = k * STEP; if (t < p.seg.from || t > p.seg.to) return false; const a = then_(p.seg, t), b = then_(q.seg, t + q.t - p.t); if (!a || !b || Math.hypot(a.x - b.x, a.z - b.z) > 2.7) return false
      for (const f of ours) { const u = f === p ? a : then_(f.seg, t); if (u?.w) for (const g of theirs) { const v = g === q ? b : then_(g.seg, t + g.t - p.t); if (!v) continue; const x = v.x - u.x, z = v.z - u.z; let c = Math.cos(u.w.yaw), s = Math.sin(u.w.yaw); if (v.w) { const c1 = Math.cos(v.w.yaw), s1 = Math.sin(v.w.yaw), o = c * c1 + s * s1 < 0 ? -1 : 1; c += o * c1; s += o * s1 } sum += Math.exp(-8 * (x * x + z * z)) * (x * c - z * s) } }
      return true }
    let from = n, to = n; look(n); while (n - from < 2400 && look(from - 1)) from--; while (to - n < 2400 && look(to + 1)) to++
    if (met.size > 4000) met.clear(); met.set(key, e = { from, to, s: sum > 0 ? 1 : -1 }) }
  return e.s
}
function makeRoom(list) {
  const with_ = list.map(p => p.seg.party ? list.filter(q => q === p || q.seg.party === p.seg.party && !q.seg.up) : [p]) // nobody walks between two people who are together
  const near = list.map((p, i) => { // how far each would lean to his left, and how free he is to
    if (!p.w || p.seg.up) return null
    const fx = Math.sin(p.w.yaw), fz = Math.cos(p.w.yaw), lx = fz, lz = -fx, sx = Math.max(0, 6.55 - p.x, p.x - 7.9), sz = Math.max(0, -.4 - p.z, p.z - 1.25), free = going(p) * Math.max(soft(Math.hypot(sx, sz) / .45), p.seg.walk.door === undefined ? soft((p.z - .95) / .3) : 0) // nobody leaves his line on the steps or in the doorway
    const want = .4 + .12 * soft((p.z + .4) / .4 + Math.max(0, p.x - 8.4) * 3); let off = 0; if (!free) return null
    for (let j = 0; j < list.length; j++) { const q = list[j]; if (q === p || q.seg.up || q.seg.party && q.seg.party === p.seg.party) continue; const ax = q.x - p.x, az = q.z - p.z; if (ax * ax + az * az > 6.5) continue
      const a = Math.abs(ax * fx + az * fz), l = ax * lx + az * lz, gap = Math.abs(l); if (a > 2.2 || gap > 1.1) continue; const bump = soft(1 - (a - .35) / 1.85), s = side(p, q, with_[i], with_[j]) // the other goes by on my left: move right
      off -= s * Math.max(0, want - s * l) * bump * soft((1.1 - gap) / .5) * (1 - .5 * going(q)) * q.seen }
    return { off, free, lx, lz } })
  const out = new Map(); list.forEach((p, i) => { const n = near[i]; if (!n) return; let off = n.off, below = 0, above = 0
    if (p.seg.party) list.forEach((q, k) => { const m = near[k]; if (k !== i && m && q.seg.party === p.seg.party) { const by = m.free * soft(1.8 - Math.hypot(q.x - p.x, q.z - p.z)), g = (p.z - q.z) * by; below = Math.max(below, Math.min(.5, g)); above = Math.max(above, Math.min(.5, -g)); off += m.off * m.free * (m.lx * n.lx + m.lz * n.lz) * by } }) // two together make room together, and leave each other some at the wall and the kerb
    off = .45 * Math.tanh(off / .45) * n.free; if (!off) return
    // never into a wall, the counter or the road, though he may already be nearer than that by his own way
    const inside = p.z < 0 && p.x > 0 && p.x < 8.4 && p.z > -4; let x = p.x + n.lx * off, z = p.z + n.lz * off; const hold = (v, own, lo, hi) => Math.max(Math.min(lo, own), Math.min(Math.max(hi, own), v))
    if (inside) z = hold(z, p.z, -3.5, -.3); else if (p.x < 8.4 && p.x > -1.5 && p.z > 0) z = hold(z, p.z, .3 + below + .85 * soft(1 - Math.max(0, 6.62 - p.x, p.x - 7.82) / .6), 1.8 - above); else if (p.z > 0) z = hold(z, p.z, -9, 1.8 - above)
    out.set(p.id, [x - p.x, z - p.z])
  })
  return out
}

// ---- trains overhead: every few minutes by day, seldom at night, each way in turn
const random = dice('the elevated'), MINUTE = 60_000
const gap = h => h < 1 || h >= 20 ? 20 : h < 3 ? 10 : h < 6 ? 4 : h < 12 ? 7 : h < 15.5 ? 4 : 10 // hours since 04:00
function trains(day, ms) {
  const out = []
  for (let hour = Math.max(0, Math.floor((ms - 60000) / 3600000)); hour <= Math.floor(ms / 3600000); hour++) { const g = gap(hour)
    for (let m = 0; m < 60; m += g) { const n = hour * 60 + m, first = n === 0, at = (n + (first ? 0 : (random(day, n) - .5) * 1.2)) * MINUTE, s = (ms - at) / 1000, down = first || random(day, n, 'way') < .5, v = 8.5
      if (first) { if (s < 13) out.push({ x: 1.5, z: 14 + s * v }) } else if (s > 0 && s < 27) out.push(down ? { x: 1.5, z: -125 + s * v } : { x: -1.5, z: 100 - s * v }) } }
  return out
}
export default { days, signals: ({ day, dayProgress }) => ({ ...weather(day, dayProgress * 24), power: power(day, dayProgress * 86400000), trains: trains(day, dayProgress * 86400000) }) }
