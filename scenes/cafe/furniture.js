// Tables, chairs and everything that stands on them. A chair is where the last person who moved it left it.
import { TABLES, SEATS, SPOTS } from './ground.js'
import { walkTime } from './legs.js'
import { smooth, lerp, sin, cos, PI, atan2, max } from './maths.js'
import { by } from './beasts.js'
export const PV = .14, TOP = PV + .752, BAR = 1.337, MOVE = 1200
// Where a chair is in each state: x, y, z, yaw, how far it leans on its front feet, how far it is turned over.
const state = (k, mode) => { const s = SEATS[k], y = s.h ?? PV, [tx, tz] = TABLES[s.table], fx = sin(s.yaw), fz = cos(s.yaw)
  if (mode === 'tip') return [s.x - fx * .2, y, s.z - fz * .2, s.yaw, .97, 0]
  if (mode === 'stack') { const d = Math.hypot(s.x - tx, s.z - tz); return [tx + (s.x - tx) / d * .21, y + .752 + .468, tz + (s.z - tz) / d * .21, s.yaw, 0, PI] }
  if (mode === 'home') { const h = SPOTS[s.home]; return [h.x, PV, h.z, h.yaw, 0, 0] }
  return [s.x, y, s.z, s.yaw, 0, 0]
}
export const matrix = ([x, y, z, yaw, p, r]) => { const c = cos(yaw), s = sin(yaw), cp = cos(p), sp = sin(p), cr = cos(r), sr = sin(r); return by(by([c, 0, s, x, 0, 1, 0, y, -s, 0, c, z], [1, 0, 0, 0, 0, cp, -sp, .19 * sp, 0, sp, cp, .19 - .19 * cp]), [cr, -sr, 0, 0, sr, cr, 0, 0, 0, 0, 1, 0]) }
export const inFront = q => [q.x + sin(q.yaw) * .42, q.h + .15, q.z + cos(q.yaw) * .42, q.yaw, 0, 0] // carried before you by its back
const plans = new WeakMap()
function plan(day) { // every chair's moves through the day: [when, state, who]
  if (plans.has(day)) return plans.get(day); const out = {}
  for (const k of Object.keys(SEATS)) out[k] = [...day.rounds.chairs[k]]
  for (const s of day.sittings) s.members.forEach((m, i) => { if (!m.late || !s.first) return; const a = s.a + m.late + (m.after || 0) + i * 1150; out[m.seat].push([a - walkTime(SEATS[m.seat].home, m.seat, .9), 'carried', m.id], [a, 'down']) })
  for (const [k, l] of Object.entries(out)) { l.sort((a, b) => a[0] - b[0]); l.unshift([-1e9, SEATS[k].home ? 'home' : k[0] === 'i' ? 'down' : 'stack']) } plans.set(day, out); return out
}
const turn = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k }
export function chairNow(day, k, ms, who) { // who(id) finds the person carrying it
  const l = plan(day)[k]; let i = l.length - 1; while (l[i][0] > ms) i--; const [at, mode, id] = l[i], get = ([, m, id]) => m === 'carried' ? who(id) : state(k, m), to = get(l[i]) || state(k, 'down'), u = smooth(0, MOVE, ms - at)
  if (u >= 1 || !i) return { q: to, mode, id, u: 1 }; const from = get(l[i - 1]) || to, q = to.map((v, j) => j === 3 ? turn(from[3], v, u) : lerp(from[j], v, u)); q[1] += .16 * sin(PI * u) * (mode === 'stack' || l[i - 1][1] === 'stack' ? 1.4 : .5); return { q, mode, id, u }
}
// What stands on a table now. A plate is emptied while its owner eats.
export const eaten = i => i.from + (11 + 5 * ((i.x * 937.1 % 1 + 1) % 1)) * 60000
export const onTables = (day, ms) => { const out = []; for (const l of Object.values(day.rounds.tables)) for (const i of l) if (i.from <= ms && i.to > ms) out.push((i.n === 'dish' || i.n === 'croissant') && ms > eaten(i) ? { ...i, n: i.n === 'dish' ? 'empty' : 'saucer' } : i); return out }
export const turnOf = i => ((i.x * 531.7 + i.z * 217.3) % 6.28)
