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
export function dayPlan(frame) { const { day } = frame.local; let p = plans.get(day); if (!p) { p = plan(day, frame.today, frame.yesterday || days.eve); for (const l of p.lives) l.segs.forEach((s, i) => { s.prev = l.segs[i - 1]; if (s.walk) { s.in = !l.up && (!i || l.segs[i - 1].m === 'gone' || !!l.segs[i - 1].cab); s.out = i === l.segs.length - 1 || l.segs[i + 1].m === 'gone' || !!l.segs[i + 1].cab } }); const last = new Map(); for (const l of p.lives) { const was = last.get(l.id); if (was && Math.abs(was.to - l.from) < 100) l.segs[0].prev = was.segs.at(-1); last.set(l.id, l) } plans.set(day, p); if (plans.size > 4) plans.delete(plans.keys().next().value) } return p }

// Everyone on view: where they stand, and `seg`, what they are in the middle of. The painter turns that into a body.
export function cast(frame) {
  const { day, ms } = frame.local, p = dayPlan(frame), list = [], sells = p.items.filter(i => i.thing === 'papers')
  const add = (l, t) => { const seen = soft((t - l.from) / 900) * soft((l.to - t) / 900); let i = l.at ?? 0; const segs = l.segs; if (!segs[i] || t < segs[i].from) i = 0; while (i < segs.length - 1 && t >= segs[i].to) i++; l.at = i; const s = segs[i]; if (t < s.from || t >= s.to || s.m === 'gone') return
    let x = s.x, z = s.z, w; if (s.turns) { const q = s.turns(t); x = q.x; z = q.z } else if (s.walk) { w = along(s.walk, t); x = w.x; z = w.z } else if (s.x1 !== undefined) { const u = Math.min(1, (t - s.from) / (s.to - s.from)), e = u * u * (3 - 2 * u); x += (s.x1 - x) * e; z += (s.z1 - z) * e }
    list.push({ id: l.id, look: l.look, x, z, w, t, seg: s, tall: l.tall || 1, seen, edge: !!(s.up || s.cab || w && (s.in && w.done < 4 || s.out && s.walk.long - w.done < 4)) }) }
  for (const l of p.lives) if (ms >= l.from && ms < l.to) add(l, ms)
  const since = frame.time - EPOCH, open = t => { const at = t - day * DAY; return sells.some(s => at > s.a && at < s.b) }
  for (const l of passers(since, frame.local.weekday, t => raining(t), open)) { if (!l.linked) { l.segs.forEach((s, i) => { s.prev = l.segs[i - 1] }); l.linked = true } add(l, since) }
  return makeRoom(list).map(q => { const [x, y] = toWorld(q.x, q.z); return { id: q.id, x, y, edge: q.edge, look: q.look, dx: q.x, dz: q.z, h: q.seg.up ? 6 - .66 : q.w ? undefined : ground(q.seg.x1 ?? q.seg.x, q.seg.z1 ?? q.seg.z), w: q.w, aside: q.aside, seg: q.seg, t: q.t, tall: q.tall } })
}
// How brightly the jukebox glows: low while it waits for a dime, and slowly rising and falling while it plays.
export function jukebox(frame) { const { ms } = frame.local, s = dayPlan(frame).songs.find(([a, b]) => ms > a - 500 && ms < b + 1500); if (!s) return .38; const k = soft((ms - s[0]) / 900) * soft((s[1] + 1500 - ms) / 1500); return .38 + k * (.62 + .16 * Math.sin(ms / 1900)) }
// Two people never share a spot: whoever is walking leans off his line, always to the same side of the same person, and back again.
const soft = u => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v) }, going = q => q.w ? soft(q.w.done / .9) * soft((q.seg.walk.long - q.w.done) / .9) : 0 // 0 at rest, 1 well under way
function makeRoom(list) {
  return list.map(p => {
    if (!p.w || p.seg.up) return p
    const fx = Math.sin(p.w.yaw), fz = Math.cos(p.w.yaw), lx = fz, lz = -fx, sx = Math.max(0, 6.55 - p.x, p.x - 7.9), sz = Math.max(0, -.4 - p.z, p.z - 1.25), free = going(p) * soft(Math.hypot(sx, sz) / .45) // nobody leaves his line on the steps or in the doorway
    if (!free) return p
    const inside = p.z < 0 && p.x > 0 && p.x < 8.4 && p.z > -4, want = .4 + .12 * soft((p.z + .4) / .4 + Math.max(0, p.x - 8.4) * 3); let off = 0
    for (const q of list) { if (q === p || q.seg.up || q.seg.party && q.seg.party === p.seg.party) continue; const ax = q.x - p.x, az = q.z - p.z; if (ax * ax + az * az > 4) continue
      const a = Math.abs(ax * fx + az * fz), l = ax * lx + az * lz; if (a > 1.5) continue; const bump = soft(1 - (a - .35) / 1.15), side = l > 0 ? 1 : -1, gap = Math.abs(l) // the other is to my left: move right
      off -= side * Math.max(0, want - gap) * bump * soft(gap / .26) * (1 - .5 * going(q)) * q.seen }
    off = .45 * Math.tanh(off / .45) * free; if (!off) return p
    // never into a wall, the counter or the road, though he may already be nearer than that by his own way
    let x = p.x + lx * off, z = p.z + lz * off; const hold = (v, own, lo, hi) => Math.max(Math.min(lo, own), Math.min(Math.max(hi, own), v))
    if (inside) z = hold(z, p.z, -3.5, -.3); else if (p.x < 8.4 && p.x > -1.5 && p.z > 0) z = hold(z, p.z, .3, 1.8); else if (p.z > 0) z = hold(z, p.z, -9, 1.8)
    return { ...p, x, z, aside: [x - p.x, z - p.z] }
  })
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
