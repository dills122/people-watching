// Who is where, and why. No drawing in here.
import { HOUR, MINUTE } from '../../engine/living-timeline.js'
import { sun } from '../../jam/sun.js'
import { PEOPLE } from './people.js'
import { SPOTS, tag, places, hidden, yardScale } from './spots.js'
import { ROOMS, M, F } from './place.js'
import { planDay, whereNow, openness, lately, lineAt, tableAt, kitAt, SMALL, STIR } from './rounds.js'
import { initial, step } from './story.js'
import { summerTime } from './light.js'
import { cloudAt, wetAt, brollies, path } from './weather.js'

const days = { revision: '8', initial, step }
// A day is worked out in full the first time somebody looks at it.
const plans = new WeakMap()
export const planOf = record => { if (!plans.has(record)) plans.set(record, planDay(record)); return plans.get(record) }

const ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v) }
const NEAR = 4.6 // metres from a door, a window or the end of the wall
// How far off the nearest place to vanish is, at each stretch of a walk.
const runs = new WeakMap()
function open(way) {
  if (runs.has(way)) return runs.get(way)
  const s = way.parts, out = s.map(q => ({ from: q.start, to: q.end })), first = tag.get(places[way.names[0]]).layer, last = tag.get(places[way.names.at(-1)]).layer
  s.forEach((q, i) => { if (i && q.layer && s[i - 1].layer) out[i].from = out[i - 1].from; else if (!i && first) out[i].from = -99 })
  for (let i = s.length - 1; i >= 0; i--) if (i < s.length - 1 && s[i].layer && s[i + 1].layer) out[i].to = out[i + 1].to; else if (i === s.length - 1 && last) out[i].to = 1e6
  runs.set(way, out); return out
}
const sizeAt = name => { const p = places[name], t = tag.get(p); return t.layer === 'land' ? 1.1 : t.layer === 'yard' ? yardScale(p[1] * M) : t.layer === 'roof' ? name === 'hut' || name === 'hatch' ? .38 : 1 : t.layer !== 'room' ? 1 : t.room[0] === 's' ? /[mnw]$|win$/.test(name) ? 1 : .8 : t.room === 'c4' ? 1.12 : ROOMS[t.room].wing ? ROOMS[t.room].k : t.doorway ? .88 : 1 }
const spotSize = s => s.room ? s.room === 'c4' ? 1.15 : s.layer === 'over' ? 1.1 : ROOMS[s.room].wing ? ROOMS[s.room].k : 1 : s.layer === 'land' ? 1.1 : s.layer === 'yard' ? yardScale(s.y) : 1

// Everyone on view. x and y are metres on the picture plane; px and py are the same spot in picture units.
export function cast(frame) {
  const list = [], ms = frame.local.ms
  for (const [id, legs] of planOf(frame.today).legs) {
    const q = whereNow(legs, ms); if (!q) continue
    if (!q.walking) {
      if (hidden(q.place)) continue
      const s = SPOTS[q.place], u = s.seat == null ? s.stand : s.stand + ((s.room ? s.u : s.x) - s.stand) * q.sit, [px, py] = s.room ? ROOMS[s.room].at(u, F) : [u, s.y]
      const out = s.layer === 'over' && s.room ? ease(s.seat != null ? q.sit * 2 - 1 : q.come * 2.5 - 1.5) : 1
      list.push({ id, x: px / M, y: py / M, px, py, edge: (!!s.room || s.layer === 'land') && (q.since < 4000 || q.left < 4000), fixed: true, place: q.place, doing: q.doing, d: s.d, k: sizeAt(q.place) + (spotSize(s) - sizeAt(q.place)) * (s.seat == null ? 0 : q.sit * q.sit * (3 - 2 * q.sit)), layer: out < 1 ? 'room' : s.layer, ...(out > 0 && out < 1 && { out }), come: q.come, room: s.room, z: s.z, since: q.since, left: q.left, turn: q.turn, sit: q.sit, hold: q.hold, act: q.act, reach: q.reach, from: q.view0, still: q.still, carried: q.carried, ...(q.load && { load: q.load, keep: q.keep }) })
      continue
    }
    const s = q.part.layer ? q.part : q.part.d < .1 && /^[bc]\d\.[LR]$/.test(q.part.a) && /^[bc]\d\.[LR]$/.test(q.part.b) ? { ...q.part, layer: 'room', room: q.part.a.slice(0, 2) } : q.part, f = q.f; if (!s.layer) continue
    const { x, y } = q, run = open(q.leg.way)[q.leg.way.parts.indexOf(q.part)], sill = s.kind === 'window' || s.kind === 'steps', g = sill && tag.get(places[s.a]).layer === 'room' ? f : 1 - f, out = sill ? ease(s.kind === 'steps' ? g / .3 : (g - .35) / .35) : 1, inner = out < 1 && tag.get(places[g === f ? s.a : s.b]).room, room = inner || s.room, layer = inner ? 'room' : s.layer
    list.push({ id, x, y, px: x * M, py: y * M, walking: true, walked: q.walked, kind: s.kind, part: f, view: q.view, psi: q.psi, pace: q.pace, ...(q.stop && { stop: q.stop }), slope: s.kind === 'ladder' ? (s.q[0] - s.p[0]) / (s.p[1] - s.q[1]) : 0, load: q.leg.load, carrying: q.carrying, ...(q.leg.dash && s.layer !== 'room' && { dash: 1 }), ...(s.layer === 'yard' && !q.leg.dash && PEOPLE[id].S > 90 && wetAt(frame.today, ms, 0, 20e3) && { brolly: Math.min(brollies(frame.today, ms), Math.max(.12, Math.min(q.walked - run.from, run.to - q.walked) / 1.1)) }), edge: layer === 'room' || q.walked - run.from < NEAR || run.to - q.walked < NEAR, doing: s.kind === 'ladder' ? 'climb' : 'walk', d: typeof q.view === 'number' ? q.view : 1, k: sizeAt(s.a) + (sizeAt(s.b) - sizeAt(s.a)) * f, layer, room, ...(out > 0 && out < 1 && { out }), z: s.room?.[0] === 's' && !/^floor|[ab]$/.test(f < .02 ? s.a : /[mn]$/.test(s.a) ? s.a : s.b) ? 25 : s.kind === 'door' || s.kind === 'stairs' ? -4 : q.deep ?? 1.5, since: q.since, left: q.left })
  }
  return list
}

// The rooms themselves: lamps, curtains, shades, the television. They follow from who is up and about.
const COMPANY = new Set(['a0', 'c0', 'a4', 'e4', 'g0', 'h0', 'h1', 'g1', 'g3', 'a3', 'h4', 'd1', 'd2', 'd3', 'f1', 'f2', 'b1', 'b3', 'e2', 'e3', 'e0', 'c3', 'c2']) // left lit while someone is still up
// Late and early, a lamp is left on, and the curtains as they are, by somebody who has only gone to the back for a minute or two.
const POP = 150e3, NOBODY = new Set(), popped = new Map()
function steppedOut(plan, ms) {
  const n = Math.floor(ms / 2000); let c = popped.get(plan); if (!c) { if (popped.size > 2) popped.clear(); popped.set(plan, c = new Map()) }
  if (c.has(n)) return c.get(n); if (c.size > 6) c.clear()
  const out = new Set(), t = n * 2000
  for (const legs of plan.legs.values()) { let was = null; for (const q of legs) { if (q.from > t + POP) break; if (q.kind !== 'stay' || q.to < t - POP || q.doing === 'sleep') continue; const room = SPOTS[q.place]?.room; if (!room) continue; if (q.to <= t) was = room; else if (q.from > t && room === was) out.add(room) } }
  c.set(n, out); return out
}
const OUTWARD = new Set(['trumpet', 'listen', 'chat', 'chatback', 'plane', 'coffee'])
function household(frame, list = cast(frame)) {
  const l = frame.local, now = frame.today, solar = l.hour - (summerTime(l) ? 1 : 0) + .07, el = sun(l.yearDay, solar, 40.7).elevation, sky = cloudAt(frame), by = {}, up = {}, plan = planOf(now), cut = !!now.dark && l.ms >= now.dark[0] && l.ms < now.dark[1]
  for (const p of list) if (p.room) (by[p.room] ||= []).push(p)
  const rises = f => 5.5 + (parseInt(f) * .618 + f.charCodeAt(1) * .271 + l.weekday * .447) % 1 * 1.5 // each flat has its own hour for getting up
  for (const [id, legs] of plan.legs) { const w = whereNow(legs, l.ms); if (!w) continue; const f = PEOPLE[id].flat; if (!f) continue; const bed = now.bed[f] ?? 23, late = l.ms / HOUR + 4 >= bed || l.hour < rises(f); if (!w.walking && (w.doing === 'sleep' || late && hidden(w.place) || w.place === 'street' || w.place === 'away')) continue; up[f] = (up[f] || 0) + 1 }
  // In the small hours only the rooms with somebody in them are lit, and those they have just stepped out of and are coming back to.
  const small = l.hour > .8 && l.hour < 5.2, back = l.hour > 21.5 || l.hour < 6.8 ? steppedOut(plan, l.ms) : NOBODY
  const out = {}
  for (const r of Object.values(ROOMS)) {
    const sooner = (r.zone * .618) % 1 * 5, dim = el < 13 + sooner || el < 13 + sooner + 30 * sky.storm || el < 20 + sooner && cloudAt(frame, Math.max(0, l.ms - (r.zone * .414) % 1 * 50 * MINUTE)).cloud > .9 // some reach for the switch sooner than others, and nobody all at once
    const here = by[r.id] || [], asleep = here.some(p => p.doing === 'sleep'), awake = here.filter(p => p.doing !== 'sleep' && p.layer !== 'over' || OUTWARD.has(p.doing))
    const s = { lamp: dim && !asleep && (awake.length > 0 || back.has(r.id) || COMPANY.has(r.id) && (small ? here.length > 0 : !!up[r.flat])), here, cur: 1, shade: 0, door: Math.round(openness(plan.doors[r.id], l.ms) * 50) / 50 }
    if (r.id === 'a2' && here.some(p => ['watch', 'popcorn'].includes(p.doing))) { s.tv = true; if (dim) s.lamp = false }
    if (r.id === 'e3' && here.some(p => p.doing === 'blow')) { s.candles = s.cake = true; s.lamp = false }
    if (r.id === 'h3' && here.some(p => p.doing === 'smoke')) s.lamp = false
    s.laid = tableAt(plan.tables[r.id], l.ms)
    if (r.id === 'a1' && here.length && dim) { s.lamp = true; s.soft = el < 4 }
    { const film = r.id === 'd4' && now.marks.find(m => m.name === 'film' && l.ms >= m.from && l.ms < m.to); if (film) { s.film = true; s.dark = true } }
    { const p = now.marks.find(m => m.name === 'painting' && m.room === r.id), n = now.paint[r.id] || 0; s.coat = p ? Math.min(1, Math.max(0, (l.ms - p.from - 6e5) / (p.to - p.from - 15e5))) : 1; s.paint = n; s.sheets = !!p && l.ms > p.from - 6e4 && l.ms < p.to + 18e5 }
    if (r.id === 'c4') { s.door = Math.max(Math.round(openness(plan.doors.back, l.ms, 'back') * 50) / 50, ...here.map(p => p.place === 'c4.door' ? Math.round(ease(p.come * 1.6) * 50) / 50 : 0)); s.open = s.door > 0; s.lamp = dim && (l.hour > 17 || l.hour < 1 || l.hour > 5.4 && l.hour < 7 || s.open || here.length > 0) }
    if (r.id === 'd4') s.lamp = dim && (awake.length > 0 || l.hour > 18 && l.hour < 22 && !now.closed.some(c => c.room === 'd4' && l.ms >= c.from && l.ms < c.to))
    if (r.id === 'b3') s.shade = dim && l.hour > 17 ? 104 : 22, s.lamp ||= dim && l.hour > 18.5 && l.hour < 22.5
    if (r.id === 'b0') s.shade = here.some(p => p.doing === 'sleep') && l.hour > 7 && l.hour < 17 ? 96 : 52
    if (r.id === 'f3') s.blinds = now.let === 2 ? .2 : here.some(p => p.doing === 'drink') ? .35 : 1, s.lamp = dim && !!here.length
    if (r.id === 'b4') s.shade = 70; if (r.id === 'f4') s.shade = here.length ? 34 : 40; if (r.id === 'g2') s.shade = asleep ? 66 : 48
    if (cut) { if ((s.lamp || s.tv) && r.id !== 'c4' && r.id !== 'd4') s.candles = true; s.lamp = s.tv = s.soft = false }
    if (r.stairs) s.lamp = dim && (l.hour > 12 && l.hour < 23.2 || lately(plan.doors.stairs, l.ms, 1500, 35e3)) && !cut // a bulb all evening, and one on a timer after that
    if (s.film) s.lamp = false
    if (l.month === 12 && l.date === 24 && dim && !asleep && !s.tv && l.hour > 15 && l.hour < 23 && r.id !== 'e3') s.lamp = true // Christmas Eve: a light in every window
    s.shut = !!(now.drawn[r.id] && l.ms > now.drawn[r.id] && s.lamp) && !here.some(p => SPOTS[p.place]?.layer === 'over') // the curtains drawn and the lamp on behind them
    s.drawn = r.stairs ? 0 : s.shut || asleep || (l.ms / HOUR + 4 >= (now.bed[r.flat] ?? 23) - .1 || l.hour < 5.7 + (r.zone * .618 + l.weekday * .447) % 1 * .9) && !s.lamp && !s.candles ? 1 : 0
    out[r.id] = s
  }
  { let k = 0; for (const s of plan.legs.get('stan') || []) if (s.kind === 'stay' && /^yard\.(sweep|leaves)/.test(s.place) && l.ms > s.from) k = Math.max(k, Math.min(1, (l.ms - s.from) / 9e5)); out.swept = Math.round(k * 20) / 20 } // Stan, and the leaves
  { const p = path(now.path || 0, now.spells, now.digs || [], l.ms); out.dug = { clean: Math.round(p.clean * 20) / 20, front: Math.round(p.front * 160) / 160 } } out.kit = { table: kitAt(plan.kit.table, l.ms, 4200), left: kitAt(plan.kit.left, l.ms, 700), right: kitAt(plan.kit.right, l.ms, 700) }
  out.lines = plan.lines.map(list => lineAt(list, l.ms)); out.cut = cut; out.drop = Math.round(openness(plan.doors.drop, l.ms, 'back') * 50) / 50; out.hut = Math.round(openness(plan.doors.hut, l.ms) * 50) / 50
  return out
}
// Curtains and shades take a second or two to pull. Which way they are going is settled every second and a half, and read back the same
// way whether or not anybody was watching.
const PULL = 2400, pulled = new Map()
function cloths(frame, n) {
  const key = frame.today; let c = pulled.get(key); if (!c) { if (pulled.size > 2) pulled.clear(); pulled.set(key, c = new Map()) } if (c.has(n)) return c.get(n); if (c.size > 8) c.delete(c.keys().next().value)
  const ms = Math.max(0, n * PULL), h = household({ ...frame, local: { ...frame.local, ms, hour: (ms / HOUR + 4) % 24 } }), v = {}; for (const id in ROOMS) v[id] = [h[id].drawn, h[id].shade, h[id].blinds, h[id].lamp ? 1 : 0]; c.set(n, v); return v
}
export function house(frame, list = cast(frame)) {
  const out = household(frame, list), l = frame.local, plan = planOf(frame.today), n = Math.floor(l.ms / PULL), f = l.ms / PULL - n, k = ease(f), swell = ease((f - .8) / .2), was = cloths(frame, n), now = cloths(frame, n + 1) // a hand is on the cord a moment before, not after
  for (const id in ROOMS) { const a = was[id], b = now[id], o = out[id], at = i => a[i] === b[i] ? b[i] : Math.round((a[i] + (b[i] - a[i]) * k) * 400) / 400; o.drawn = at(0); o.shade = at(1); if (b[2] !== undefined) o.blinds = at(2); o.warm = Math.round((a[3] + (b[3] - a[3]) * swell) * 24) / 24; o.lamp = o.warm > 0; if (o.drawn < .84) o.shut = false } // a bulb takes half a second to come up and to die away
  out.small = plan.small.filter(s => l.ms >= s.at && l.ms < s.at + SMALL[s.kind]).map(s => ({ ...s, t: (l.ms - s.at) / 1000 })) // see fillGaps in rounds.js
  for (const s of out.small) if (s.kind === 'curtain') { const h = out[STIR[s.k % STIR.length]], q = s.t / 17; if (h.drawn === 1 && !h.lamp && !h.here.length) h.drawn = Math.round((1 - .08 * Math.sin(Math.PI * q) * (1 - Math.cos(q * 6.2832 * 3))) * 400) / 400 }
  return out
}
export default { days, initial: {}, rules: {} }
