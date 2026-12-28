// Who is where, and why. No drawing in here.
import { HOUR } from '../../engine/living-timeline.js'
import { sun } from '../../jam/sun.js'
import { PEOPLE } from './people.js'
import { SPOTS, tag, places, hidden, yardScale } from './spots.js'
import { ROOMS, M, F } from './place.js'
import { planDay, whereNow, openness, lately, lineAt, tableAt, kitAt, SMALL, STIR } from './rounds.js'
import { initial, step } from './story.js'
import { summerTime } from './light.js'
import { cloudAt, wetAt, brollies, path } from './weather.js'

const days = { revision: '7', initial, step }
// A day is worked out in full the first time somebody looks at it.
const plans = new WeakMap()
export const planOf = record => { if (!plans.has(record)) plans.set(record, planDay(record)); return plans.get(record) }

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
const sizeAt = name => { const p = places[name], t = tag.get(p); return t.layer === 'land' ? 1.1 : t.layer === 'yard' ? yardScale(p[1] * M) : t.layer !== 'room' ? 1 : t.room[0] === 's' ? /[mnw]$|win$/.test(name) ? 1 : .8 : t.room === 'c4' ? 1.12 : ROOMS[t.room].wing ? ROOMS[t.room].k : t.doorway ? .88 : 1 }
const spotSize = s => s.room ? s.room === 'c4' ? 1.15 : s.layer === 'over' ? 1.1 : ROOMS[s.room].wing ? ROOMS[s.room].k : 1 : s.layer === 'land' ? 1.1 : s.layer === 'yard' ? yardScale(s.y) : 1

// Everyone on view. x and y are metres on the picture plane; px and py are the same spot in picture units.
export function cast(frame) {
  const list = [], ms = frame.local.ms
  for (const [id, legs] of planOf(frame.today).legs) {
    const q = whereNow(legs, ms); if (!q) continue
    if (!q.walking) {
      if (hidden(q.place)) continue
      const s = SPOTS[q.place], u = s.seat == null ? s.stand : s.stand + ((s.room ? s.u : s.x) - s.stand) * q.sit, [px, py] = s.room ? ROOMS[s.room].at(u, F) : [u, s.y]
      list.push({ id, x: px / M, y: py / M, px, py, edge: (!!s.room || s.layer === 'land') && (q.since < 4000 || q.left < 4000), fixed: true, place: q.place, doing: q.doing, d: s.d, k: spotSize(s), layer: s.layer, room: s.room, z: s.z, since: q.since, left: q.left, turn: q.turn, sit: q.sit, hold: q.hold, act: q.act, reach: q.reach, from: q.view0, still: q.still })
      continue
    }
    const s = q.part, f = q.f; if (!s.layer) continue
    const x = s.p[0] + (s.q[0] - s.p[0]) * f, y = s.p[1] + (s.q[1] - s.p[1]) * f, run = open(q.leg.way)[q.leg.way.parts.indexOf(s)], end = tag.get(places[f < .5 ? s.a : s.b]), inside = s.kind === 'window' && end.layer === 'room', room = inside ? end.room : s.room, layer = inside ? 'room' : s.layer
    list.push({ id, x, y, px: x * M, py: y * M, walking: true, walked: q.walked, kind: s.kind, part: f, view: q.view, was: q.was, turn: q.turn, pace: q.pace, slope: s.kind === 'ladder' ? (s.q[0] - s.p[0]) / (s.p[1] - s.q[1]) : 0, load: q.leg.load, carrying: q.leg.carrying, ...(q.leg.dash && s.layer !== 'room' && { dash: 1 }), ...(s.layer === 'yard' && !q.leg.dash && PEOPLE[id].S > 90 && wetAt(frame.today, ms, 0, 20e3) && { brolly: Math.min(brollies(frame.today, ms), Math.max(.12, Math.min(q.walked - run.from, run.to - q.walked) / 1.1)) }), edge: layer === 'room' || q.walked - run.from < NEAR || run.to - q.walked < NEAR, doing: s.kind === 'ladder' ? 'climb' : 'walk', d: typeof q.view === 'number' ? q.view : 1, k: sizeAt(s.a) + (sizeAt(s.b) - sizeAt(s.a)) * f, layer, room, z: s.room?.[0] === 's' && !/^floor|[ab]$/.test(f < .02 ? s.a : /[mn]$/.test(s.a) ? s.a : s.b) ? 25 : s.kind === 'door' || s.kind === 'stairs' ? -4 : 1.5, since: q.since, left: q.left })
  }
  return list
}

// The rooms themselves: lamps, curtains, shades, the television. They follow from who is up and about.
const COMPANY = new Set(['a0', 'c0', 'a4', 'e4', 'g0', 'h0', 'h1', 'g1', 'g3', 'a3', 'h4', 'd1', 'd2', 'd3', 'f1', 'f2', 'b1', 'b3', 'e2', 'e3', 'e0', 'c3', 'c2']) // left lit while someone is still up
const OUTWARD = new Set(['trumpet', 'listen', 'chat', 'chatback', 'plane', 'coffee'])
export function house(frame, list = cast(frame)) {
  const l = frame.local, now = frame.today, solar = l.hour - (summerTime(l) ? 1 : 0) + .07, el = sun(l.yearDay, solar, 40.7).elevation, sky = cloudAt(frame), dim = el < 13 || el < 13 + 30 * sky.storm || sky.cloud > .9 && el < 22, by = {}, up = {}, plan = planOf(now), cut = !!now.dark && l.ms >= now.dark[0] && l.ms < now.dark[1]
  for (const p of list) if (p.room) (by[p.room] ||= []).push(p)
  for (const [id, legs] of plan.legs) { const w = whereNow(legs, l.ms); if (!w) continue; const f = PEOPLE[id].flat, bed = now.bed[f] ?? 23, late = l.ms / HOUR + 4 >= bed || l.hour < 6.2; if (!w.walking && (w.doing === 'sleep' || late && hidden(w.place) || w.place === 'street' || w.place === 'away')) continue; up[f] = (up[f] || 0) + 1 }
  const out = {}
  for (const r of Object.values(ROOMS)) {
    const here = by[r.id] || [], asleep = here.some(p => p.doing === 'sleep'), awake = here.filter(p => p.doing !== 'sleep' && p.layer !== 'over' || OUTWARD.has(p.doing))
    const s = { lamp: dim && !asleep && (awake.length > 0 || COMPANY.has(r.id) && !!up[r.flat]), here, cur: 1, shade: 0, door: Math.round(openness(plan.doors[r.id], l.ms) * 50) / 50 }
    if (r.id === 'a2' && here.some(p => ['watch', 'popcorn'].includes(p.doing))) { s.tv = true; if (dim) s.lamp = false }
    if (r.id === 'e3' && here.some(p => p.doing === 'blow')) { s.candles = s.cake = true; s.lamp = false }
    if (r.id === 'h3' && here.some(p => p.doing === 'smoke')) s.lamp = false
    s.laid = tableAt(plan.tables[r.id], l.ms)
    if (r.id === 'a1' && here.length && dim) { s.lamp = true; s.soft = el < 4 }
    { const film = r.id === 'd4' && now.marks.find(m => m.name === 'film' && l.ms >= m.from && l.ms < m.to); if (film) { s.film = true; s.dark = true } }
    { const p = now.marks.find(m => m.name === 'painting' && m.room === r.id), n = now.paint[r.id] || 0; s.coat = p ? Math.min(1, Math.max(0, (l.ms - p.from - 6e5) / (p.to - p.from - 15e5))) : 1; s.paint = n; s.sheets = !!p && l.ms > p.from - 6e4 && l.ms < p.to + 18e5 }
    if (r.id === 'c4') { s.door = Math.max(Math.round(openness(plan.doors.back, l.ms, 'back') * 50) / 50, here.some(p => p.place === 'c4.door') ? 1 : 0); s.open = s.door > 0; s.lamp = dim && (l.hour > 17 || l.hour < 7 || s.open || here.length > 0) }
    if (r.id === 'd4') s.lamp = dim && (awake.length > 0 || l.hour > 18 && l.hour < 22 && !now.closed.some(c => c.room === 'd4' && l.ms >= c.from && l.ms < c.to))
    if (r.id === 'b3') s.shade = dim && l.hour > 17 ? 104 : 22, s.lamp ||= dim && l.hour > 18.5 && l.hour < 22.5
    if (r.id === 'b0') s.shade = here.some(p => p.doing === 'sleep') && l.hour > 7 && l.hour < 17 ? 96 : 52
    if (r.id === 'f3') s.blinds = now.let === 2 ? .2 : here.some(p => p.doing === 'drink') ? .35 : 1, s.lamp = dim && !!here.length
    if (r.id === 'b4') s.shade = 70; if (r.id === 'f4') s.shade = here.length ? 34 : 40; if (r.id === 'g2') s.shade = asleep ? 66 : 48
    if (cut) { if ((s.lamp || s.tv) && r.id !== 'c4' && r.id !== 'd4') s.candles = true; s.lamp = s.tv = s.soft = false }
    if (r.stairs) s.lamp = dim && (l.hour > 12 && l.hour < 23.2 || lately(plan.doors.stairs, l.ms, 1500, 35e3)) && !cut // a bulb all evening, and one on a timer after that
    if (s.film) s.lamp = false
    s.shut = !!(now.drawn[r.id] && l.ms > now.drawn[r.id] && s.lamp) // the curtains drawn and the lamp on behind them
    s.drawn = r.stairs ? 0 : s.shut || asleep || (l.ms / HOUR + 4 >= (now.bed[r.flat] ?? 23) - .1 || l.hour < 6.3) && !s.lamp && !s.candles ? 1 : 0
    out[r.id] = s
  }
  { let k = 0; for (const s of plan.legs.get('stan') || []) if (s.kind === 'stay' && /^yard\.sweep/.test(s.place) && l.ms > s.from) k = Math.max(k, Math.min(1, (l.ms - s.from) / 9e5)); out.swept = Math.round(k * 20) / 20 } // Stan, and the leaves
  { const p = path(now.path || 0, now.spells, now.digs || [], l.ms); out.dug = { clean: Math.round(p.clean * 20) / 20, front: Math.round(p.front * 160) / 160 } } out.kit = { table: kitAt(plan.kit.table, l.ms, 4200), left: kitAt(plan.kit.left, l.ms, 700), right: kitAt(plan.kit.right, l.ms, 700) }
  out.small = plan.small.filter(s => l.ms >= s.at && l.ms < s.at + SMALL[s.kind]).map(s => ({ ...s, t: (l.ms - s.at) / 1000 })) // see fillGaps in rounds.js
  for (const s of out.small) if (s.kind === 'curtain') { const h = out[STIR[s.k % STIR.length]], q = s.t / 17; if (h.drawn === 1 && !h.lamp && !h.here.length) h.drawn = Math.round((1 - .08 * Math.sin(Math.PI * q) * (1 - Math.cos(q * 6.2832 * 3))) * 40) / 40 }
  out.lines = plan.lines.map(list => lineAt(list, l.ms)); out.cut = cut; out.drop = Math.round(openness(plan.doors.drop, l.ms, 'back') * 50) / 50; out.hut = Math.round(openness(plan.doors.hut, l.ms) * 50) / 50
  return out
}
export default { days, initial: {}, rules: {} }
