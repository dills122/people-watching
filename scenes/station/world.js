// What the station is doing and who is in it. No drawing here.
import { curve } from '../../jam/people.js'
import { cat } from './cat.js'
import { CLOSED, DANCING, HOURS, crowdOf, hoursOf, music, windowOpen } from './crowd.js'
import { DROP, grasp, luggage } from './figure.js'
import { Trip, bag, mixed, move, carriedAt, spotAt, still } from './motion.js'
import { REGULARS, regularsOf } from './regulars.js'
import { board, standing, trains } from './timetable.js'
import { EYE, KIOSK, PI, clamp, lerp, smooth } from './view.js'
import { SKIN, dressFor, firtree, inTheRain, lilies, balloon, bench, chair, table } from './wardrobe.js'
import { BAND, CHESSTABLE, DANCE, OPEN, TREE, height, walkRound } from './ways.js'
import { caught, feastOf, season, skyFor, weather } from './weather.js'

// ---- the days: weather, trains, and how things stand between people ----
const at = (h, m = 0) => ((h + m / 60 - 4 + 24) % 24) * 3600
const days = {
  revision: '2',
  initial: () => ({
    grey: 0, snow: 0,
    couple: { home: false, engaged: false, weeks: 6 },      // Rose and Daniel: he works away and comes back on Fridays
    friday: { weeks: 9, came: false, together: 0 },         // Abel Novak waits for the 8:35
    love: { step: 0, since: 0 },                            // Leonard Pike and Ida Lind
    chess: { feud: 0 },                                     // Mr. Osei and Mr. Blum
    sweeper: { gone: false, days: 0 },                      // Eli Grant is near his pension
    cafe: { tables: 1, trade: 0 },
    balloon: 0
  }),
  step(s, day, { random, local }) {
    // Weather comes in spells: a grey day makes the next more likely to be grey.
    const wet = random('weather') < 0.26 + s.grey * 0.22; s.grey = wet ? 1 : 0
    const wd = local.weekday, work = wd > 0 && wd < 6, cloud = wet ? 0.55 + random('cloud') * 0.45 : random('cloud') * 0.25, late = {}
    const warm = clamp(season(local.yearDay) + (random('warm') - 0.5) * 0.18 + (wet ? -0.05 : 0.02)), sky = skyFor({ random, local, wet, cloud, warm, lying: s.snow }), feast = feastOf(day, local); s.snow = clamp(s.snow * (0.72 - warm) + (sky.falls[0]?.what === 'snow' ? 0.8 : 0))
    for (const t of trains(wd)) if (random('late', t.id) < (sky.heavy ? 0.5 : wet ? 0.12 : 0.06)) late[t.id] = 3 + Math.floor(random('how late', t.id) ** 2 * 25)

    if (wd === 5 && !s.couple.home) { s.couple.weeks++; if (random('a job in town') < (s.couple.weeks - 8) * 0.03) Object.assign(s.couple, { home: true, weeks: 0 }) } else if (wd === 5) { s.couple.weeks++; if (!s.couple.engaged && random('the ring') < (s.couple.weeks - 3) * 0.05) s.couple.engaged = true }
    let comes = false; if (wd === 5) { if (!s.friday.came) { comes = random('Marta') < Math.max(0, s.friday.weeks - 14) * 0.035; s.friday.weeks++ } else s.friday.together++ }
    if (work) { s.love.since++; const missed = late['18:12'] > 14; if (s.love.step < 4 && s.love.since > 6 && !missed && random('love') < 0.045 + (wet ? 0.03 : 0)) Object.assign(s.love, { step: s.love.step + 1, since: 0 }); else if (s.love.step > 1 && s.love.step < 4 && s.love.since > 10 && random('a hard word') < 0.02) Object.assign(s.love, { step: s.love.step - 1, since: 0 }) }
    if (s.chess.feud) s.chess.feud = s.chess.feud > 3 && random('forgive') < 0.16 ? 0 : s.chess.feud + 1; else if (wd !== 0 && random('a move taken back') < 0.035) s.chess.feud = 1
    let last = false; s.sweeper.days++; if (work && !s.sweeper.gone && s.sweeper.days > 70 && random('pension') < 0.03) last = true
    s.cafe.trade += (work ? 1 : 1.4) * (wet ? 1.3 : 1) * (0.6 + random('trade') * 0.8); if (s.cafe.tables < 4 && s.cafe.trade > 24 + s.cafe.tables * 14) Object.assign(s.cafe, { tables: s.cafe.tables + 1, trade: 0 })
    if (s.balloon) s.balloon--
    const loose = !s.balloon && random('balloon') < (work ? 0.03 : 0.16) ? { at: at(work ? 16 : 11) + random('balloon when') * 7000 } : null; if (loose) s.balloon = 3 + Math.floor(random('balloon stays') * 5)

    const spot = (...k) => { const spots = feast?.name === 'christmas' || feast?.name === 'easter' ? OPEN.filter(q => q[0] !== TREE[0]) : OPEN, [x, z] = spots[Math.floor(random(...k, 'where') * spots.length)]; return { x: x + random(...k, 'x') - 0.5, z: z + random(...k, 'z') - 0.5 } }
    const spills = [[work ? 7.2 : 9.5, 2.2, 0.55], [12, 3, 0.35], [17, 2.4, 0.8], [19.6, 3, 0.5]].flatMap(([h, wide, p], i) => random('spill', i) < p ? [{ at: at(h) + random('spill', i, 'when') * wide * 3600, ...spot('spill', i), dir: random('spill', i, 'dir') * 6, long: 14 + random('spill', i, 'long') * 16, help: Math.floor(random('spill', i, 'help') * 2.7) }] : [])
    const lost = random('lost child') < 0.4 ? { at: at(work ? 16 : 11) + random('lost child', 'when') * (work ? 4 : 7) * 3600, ...spot('lost child') } : null
    const home = random('soldier home') < 0.4 ? ['17:22', '18:20', '19:00', '19:45', '20:10', '21:00', '11:50', '14:45'].filter(id => trains(wd).some(t => t.id === id))[Math.floor(random('soldier home', 'which') * 3)] ?? null : null
    const today = { cloud, sky, warm, feast, late, mix: Math.floor(random('mix') * 1e6), events: { spills, lost, home, balloon: loose },
      story: { couple: { ...s.couple }, friday: { weeks: s.friday.weeks, came: s.friday.came, comes }, love: s.love.step, feud: s.chess.feud, sweeper: { gone: s.sweeper.gone, last }, tables: s.cafe.tables, balloon: loose ? 0 : s.balloon } }
    if (comes) Object.assign(s.friday, { came: true, together: 0 }); if (s.friday.together > 26 && random('Marta goes') < 0.06) Object.assign(s.friday, { came: false, weeks: 0, together: 0 })
    if (last) s.sweeper.gone = true
    return today
  }
}

// ---- the building ----
const minuteOf = frame => Math.floor(frame.local.ms / 60000), weekend = info => info.weekday === 0 || info.weekday === 6
export const boardRows = frame => board(frame.local.weekday, minuteOf(frame), frame.today.late).map(({ clock, to, track, soon, late }) => ({ clock, to, track, soon, late: late > 2 }))
const between = (h, a, b) => a < b ? h >= a && h < b : h >= a || h < b, AWAKE = curve([[4, 0.12], [6, 0.7], [18, 0.95], [22, 0.8], [0, 0.4], [2, 0.12]])
export function station(frame) {
  const h = frame.local.hour, week = frame.local.weekday, early = week === 0
  return {
    windows: HOURS.map((_, i) => windowOpen(i, h, { weekday: week }) ? 1 : 0), kiosk: between(h, 5, 0.75) ? 1 : 0.6,
    shops: ['flowers', 'books', 'cafe'].map(q => between(h, hoursOf(q, early)[0] - 0.1, hoursOf(q, early)[1] + 0.08) ? 1 : 0),
    trains: [1, 2, 3, 4, 5].map(t => standing(week, minuteOf(frame), t, frame.today.late) ? 1 : 0), awake: AWAKE(h)
  }
}

// ---- one day's scenes, found by the minute ----
const STEP = 120, plans = new Map()
function planOf(info) {
  let p = plans.get(info.key); if (p) return p
  setDay(info, music(info)); const list = [...regularsOf(info), ...crowdOf(info)], slots = Array.from({ length: Math.ceil((86400 + 7200) / STEP) }, () => [])
  for (const s of list) for (let k = Math.max(0, Math.floor(s.from / STEP)); k <= Math.min(slots.length - 1, Math.floor(s.to / STEP)); k++) slots[k].push(s)
  if (plans.size > 2) plans.delete(plans.keys().next().value); plans.set(info.key, p = { info, slots, made: new Set() }); return p
}
// What the makers of people and of paths need to know about the day.
const PIECE = { christmas: firtree, easter: lilies }, piece = info => PIECE[info.feast?.name]   // what stands in the middle of the floor over a holiday
const setDay = (info, dancing) => { dressFor(info); walkRound([...(piece(info) ? [[...TREE, 2.5]] : []), ...(dancing ? [[...DANCE, 3.5], [...BAND, 2.2]] : [])], dancing) }
const make = (plan, s) => { if (!s.trips) { setDay(plan.info, music(plan.info) && s.from < DANCING[1] && s.to > DANCING[0]); const all = s.make(); for (const p of all) if (p.legs.length) inTheRain(p, plan.info.sky, caught); s.trips = all.filter(p => p.legs.length && p.from >= 0).map(p => p.ready()); s.spans = Float64Array.from(s.trips.flatMap(p => [p.from, p.to])); s.things = all.things ?? []; s.draws = all.draws ?? []; plan.made.add(s) } return s }
const infoOf = (frame, back) => { const r = back ? frame.yesterday : frame.today, day = frame.local.day - back; return { key: `${day} ${r.mix}`, day, weekday: (frame.local.weekday + 7 - back) % 7, late: r.late, story: r.story, events: r.events, warm: r.warm, sky: r.sky, feast: r.feast, fall: frame.local.yearDay > 243 } }

const CLERKS = Array.from({ length: 9 }, (_, i) => { const p = new Trip('ticket clerk ' + (i + 1), { hat: null, wear: 'suit', c: { coat: ['#143f48', '#33211a', '#2b5257'][i % 3], hair: ['#33211a', '#c9bba0', '#5c3a20', '#141414'][i % 4], skin: SKIN[(i * 5 + 2) % 8] } }); p.at([-18.95, 0], 0).stay('serve', { lasts: 90000, z: 22.4 + (i + 0.5) * 36.6 / 9 + [0.2, -0.3, 0.1, 0, 0.35, -0.2, 0.15, -0.1, 0.2][i], dir: PI / 2 + [0, 0.5, -0.3, 0.2, 0, -0.5, 0.3, 0, -0.2][i] }); return p })
const INSIDE = [['desk clerk one', 0.6, -1.2, 0.96, { h: 1, wear: 'suit', hat: 'peak', c: { coat: '#143f48', hat: '#143f48', band: '#c9934f' } }], ['desk clerk two', -1.0, -0.9, 1.25, { h: 1, wear: 'suit', hat: null, c: { coat: '#2b5257', hair: '#b9ad96' } }]].map(([id, x, z, d, look]) => new Trip(id, look).at([KIOSK[0] + x, KIOSK[1] + z], 0).stay('desk', { lasts: 90000, dir: PI * d }))
const fixture = (p, t, within, edge) => { const pose = still(p, t), l = p.legs[0]; return { id: p.id, within, x: l.x, y: l.z, up: within === 'clerk' ? 0.1 : 0, dir: l.dir + pose.turn, look: p.look, pose, cL: null, cR: null, edge } }

// Everyone and everything in the hall at this instant.
const KEEPOUT = [-10, 10].map(x => ({ x, z: 59.7, wide: 0.4, from: -1e9, to: 1e9 }))
export function hall(frame) {
  const t = frame.local.ms / 1000, now = station(frame), trips = [], things = [], fixed = [...KEEPOUT], draws = []
  for (const back of frame.yesterday && t < 7200 ? [1, 0] : [0]) {
    const plan = planOf(infoOf(frame, back)), s = t + back * 86400, slot = plan.slots[Math.floor(s / STEP)] ?? []
    for (const scene of slot) if (s >= scene.from && s < scene.to) {
      make(plan, scene); const all = scene.trips, spans = scene.spans; for (let i = 0; i < all.length; i++) if (s >= spans[2 * i] && s < spans[2 * i + 1]) trips.push(back ? late(all[i]) : all[i])
      for (const q of scene.things) if (s >= q.from && s < q.to) { const o = thingAt(q, s); things.push(o); if (q.wide) fixed.push(q.solid ??= { x: q.x + (q.across ?? 0), z: q.y, wide: q.wide, from: q.from, to: q.to }) }
    }
    for (const scene of slot) if (scene.draws && s >= scene.from && s < scene.to) for (const q of scene.draws) if (t >= q.from - 1 && s < q.to + 6) { if (q.trip) { spotAt(q.trip, s, S); draws.push({ ...q, x: S[0], z: S[1] }) } else draws.push(q) }
    // Get one scene ready before it is needed, so a whole train never has to be thought up in one frame.
    const next = plan.slots[Math.floor((s + 60) / STEP)] ?? []; for (const q of next) if (!q.trips && q.from < s + 60 && q.from > s) { make(plan, q); break }
    if (plan.made.size > 700) for (const q of plan.made) if (q.to < s - 60 || q.from > s + 1200) { q.trips = q.things = q.draws = null; plan.made.delete(q) }
  }
  const people = move(trips, t, fixed, draws), done = new Set(), out = [], cases = []
  for (const p of people) { if (done.has(p.id)) continue; done.add(p.id); if (p.trip.rolls) { things.push({ id: p.id, model: p.look.cart, x: p.x, y: p.y, up: p.gate ? p.up : 0, dir: p.dir, gate: p.gate, cart: true }); continue }
    if (p.down) { // a case put down stays where it was put, however its owner turns
      const { k, hand, was, leg, what } = bag(p.trip, t), side = was ? 0.36 : -0.36, h = p.look.h ?? 1, d = leg.dir + (leg.under ? PI / 2 : 0.2) * (was ? 1 : -1), bx = leg.under ? leg.x : leg.x + Math.cos(leg.dir) * side + Math.sin(leg.dir) * 0.1, bz = leg.under ? leg.z : leg.z - Math.sin(leg.dir) * side + Math.cos(leg.dir) * 0.1; grasp(p.look, p.x, p.up, p.y, p.dir, p.pose, hand, S)
      const put = { id: p.id + '’s case', model: luggage(what, p.look.c.bag, h), deep: leg.under ? leg.z + 0.12 * k : undefined, x: lerp(S[0], bx, k), y: lerp(S[2], bz, k), dir: p.dir + Math.atan2(Math.sin(d - p.dir), Math.cos(d - p.dir)) * k, up: p.up + Math.max(0, S[1] - p.up - DROP(what) * h) * (1 - k) }; things.push(put); cases.push(put) }
    if (p.still !== undefined) p.deep ??= p.still   // whoever stands close to somebody else stays in front of them, or behind, however they shift their weight
    out.push(p) }
  // Long things are no point on the floor. Whoever stands on a side of a trolley or a bench that we can see is in front of it, all the way along; whoever stands on another side is behind.
  // The thing takes its turn accordingly. Only those who cover it or are covered by it count, so that it is never seen to change.
  const seats = SEATS.map(q => ({ ...q }))
  for (const q of [...things, ...seats]) { const box = q.model === bench ? [-0.3, 0.42, -2.6, 2.6] : q.cart ? [-0.52, 0.52, -1.3, 1.06] : null; if (!box || q.up > 0.1) continue
    const [u0, u1, w0, w1] = box, c = Math.cos(q.dir), s = Math.sin(q.dir), local = (dx, dz) => [dx * c - dz * s, dx * s + dz * c], [eu, ew] = local(EYE[0] - q.x, -q.y), across = [[u0, w0], [u0, w1], [u1, w0], [u1, w1]].map(([u, w]) => (q.x + u * c + w * s - EYE[0]) / Math.max(1, q.y - u * s + w * c)), left = Math.min(...across), right = Math.max(...across)
    let front = -1e9, back = 1e9; const behind = []
    for (const p of [...out, ...cases]) { const dx = p.x - q.x, dz = p.y - q.y; if (dx * dx + dz * dz > 18 || p.up > 0.1 || p.gate) continue; const at = (p.x - EYE[0]) / p.y, wide = 0.42 / p.y; if (at + wide < left || at - wide > right) continue
      const [u, w] = local(dx, dz), y = p.deep ?? p.y, gaps = [u - u1, u0 - u, w - w1, w0 - w], most = Math.max(...gaps), seen = [eu > u1, eu < u0, ew > w1, ew < w0]
      // On a side we see and on one we don't means past the end of it: neither covers the other, and they keep the turn they have.
      const before = gaps.some((g, i) => seen[i] && (g >= 0 || g === most)), beyond = gaps.some((g, i) => !seen[i] && (g >= 0 || most < 0 && g === most))
      if (before && !beyond) front = Math.max(front, y); else if (beyond && !before) { back = Math.min(back, y); behind.push(p) } }
    let o = q.deep ?? q.y; if (back <= o) o = back - 0.005; if (front >= o) o = front + 0.005; q.deep = o; for (const p of behind) { const y = p.deep ?? p.y; if (y <= o) p.deep = o + 0.01 + (y - o) * 0.001 } }
  CLERKS.forEach((p, i) => { if (now.windows[i]) out.push(fixture(p, t, 'clerk', true)) })   // they come and go through the office behind the glass
  INSIDE.forEach((p, i) => { if (now.kiosk > 0.9 && (i === 0 || between(frame.local.hour, 6.5, 22))) out.push(fixture(p, t, 'desk', true)) })   // and these by the little door at the back of the desk
  return { people: out, things: [...seats, ...things, ...extras(frame, out)], cat: cat(frame) }
}
// Yesterday's people who are still about after 04:00: the same trips, on today's clock.
function late(p) { if (p.today) return p.today; const q = Object.assign(Object.create(Trip.prototype), p, { shifted: true, legs: p.legs.map(l => ({ ...l, born: l.t0, t0: l.t0 - 86400, t1: l.t1 - 86400 })), dries: p.dries - 86400, brolly: p.brolly && { ...p.brolly, shut: p.brolly.shut - 86400, open: p.brolly.open - 86400 }, moments: undefined }); q.legs.owner = p.legs.owner === p ? q : null; q.i = 0; return p.today = q.ready() }
export const cast = frame => { const { people, cat } = hall(frame); return cat ? [...people, cat] : people }

// A thing stands where it was put. Before that it comes in with somebody, and later it goes out with somebody.
const S = [0, 0, 0, 0]
const held = ({ trip, ahead = 0.5, side = 0, up = 0.8 }, t) => { carriedAt(trip, t, S); const [x, z, d] = S; return [x + Math.sin(d) * ahead + Math.cos(d) * side, z + Math.cos(d) * ahead - Math.sin(d) * side, height(x, z) + up, d] }
// How far round it turns on its way from one hold to the next. Which way is settled once, halfway.
const round = (how, turned, t0, t1, t) => { const w = d => Math.atan2(Math.sin(d), Math.cos(d)); how.sure ??= w(turned((t0 + t1) / 2)); return how.sure + w(turned(t) - how.sure) }
function thingAt(q, t) {
  const o = { id: q.id, model: q.model, x: q.x, y: q.y, up: q.up, dir: q.dir, deep: q.deep, over: q.over }, move = (how, k) => { const a = held(how, t), turned = t => held(how, t)[3] + (q.in?.dir ?? 0) - q.dir; o.x = lerp(a[0], q.x, k); o.y = lerp(a[1], q.y, k); o.up = lerp(a[2], q.up, k); o.dir = q.dir + round(how, turned, how.t0, how.t1, t) * (1 - k); if (k < 0.6) o.deep = undefined }
  if (q.steps) { let i = q.steps.length - 1; while (i > 0 && t < q.steps[i][0]) i--; const at = (how, s = t) => how.trip ? held(how, s) : [how.x, how.y, how.up, how.dir], [t0, t1, how] = q.steps[i], b = at(how), k = smooth(t0, t1, t), a = k < 1 ? at(q.steps[i - 1][2]) : b; o.x = lerp(a[0], b[0], k); o.y = lerp(a[1], b[1], k); o.up = lerp(a[2], b[2], k); o.dir = k < 1 ? a[3] + round(q.steps[i], t => at(how, t)[3] - at(q.steps[i - 1][2], t)[3], t0, t1, t) * k : b[3]; return o }
  if (q.sway) { o.x += swing(t, 0); o.up += swing(t, 1) }
  if (q.in && t < q.in.t1) move(q.in, smooth(q.in.t0, q.in.t1, t)); else if (q.out && t > q.out.t0) move(q.out, 1 - smooth(q.out.t0, q.out.t1, t)); return o
}
const BENCHES = [31.5, 44.5, 57], SEATS = BENCHES.map((z, i) => ({ id: 'bench ' + i, model: bench, x: 15.2, y: z, deep: z + 2.6, dir: 0, up: 0 })), swing = (t, k) => k ? Math.sin(t / 2.3 + 1) * 0.04 : Math.sin(t / 1.7) * 0.05
const CENTRE = Object.fromEntries(Object.entries(PIECE).map(([name, model]) => [name, { id: name, model, x: TREE[0], y: TREE[1], dir: 0, up: 0 }]))
const CHESS = [{ id: 'chess table', model: table, x: CHESSTABLE[0], y: CHESSTABLE[1], dir: 0, up: 0 }, ...[-1, 1].map(k => ({ id: 'chess chair ' + k, model: chair, x: CHESSTABLE[0] + k * 0.78, y: CHESSTABLE[1], dir: k * -PI / 2, up: 0, deep: CHESSTABLE[1] + 0.2 }))]
function extras(frame, people) {
  const out = [...CHESS], t = frame.local.ms / 1000, { story, events } = frame.today, loose = events.balloon && t > events.balloon.at + 190   // until then it is on its way up (see regulars.js)
  const middle = CENTRE[frame.today.feast?.name]; if (middle) out.push(middle)
  if (loose || story.balloon) out.push({ id: 'balloon', model: balloon, x: KIOSK[0] + 0.1 + swing(t, 0), y: KIOSK[1], up: 9.5 - (loose ? 0 : 0.25 * (1 - story.balloon / 7)) + swing(t, 1), dir: 0, deep: 27 })
  return out
}

// Pigeons under the roof by day: slow loops, each at its own pace, beating their wings in bursts.
export function birds(frame) {
  const h = frame.local.hour, t = frame.time / 1000, out = []; if (h < 6.3 || h > 18.6) return out
  for (const [i, x, y, z, a, b, v] of [[0, 4, 19.4, 40, 5, 6, 0.21], [1, 5.6, 20.4, 43, 6, 5, 0.23], [2, 2.4, 21.4, 45, 7, 6, 0.19], [3, -6, 23, 47, 5, 7, 0.17]]) {
    const q = t * v + i * 1.7, spot = q => [x + Math.sin(q) * a, y + Math.sin(q * 1.7 + i) * 1.1, z + Math.cos(q) * b], p = spot(q), n = spot(q + 0.05), beat = Math.max(0, Math.sin(q * 2.3 + i * 2)) ** 0.5
    out.push({ at: p, dir: Math.atan2(n[0] - p[0], n[2] - p[2]), wing: 0.25 + beat * 0.75 * Math.sin(t * 17 + i * 2) })
  }
  return out
}
// where the stone is wet: the mops at night, and what everybody brings in from the street
export const wet = frame => { const h = frame.local.hour, { damp } = weather(frame); return damp > 0.02 && !(h >= 1 && h < 5) ? [1, 13.5, 15, 9.5, damp * 0.9] : h >= 1 && h < 5 ? h < 2.2 ? [0.6, 39, 8.5, 5.6, smooth(1, 1.4, h) * smooth(2.2, 1.9, h)] : [4.5, 21.5, 7.5, 5, smooth(2.2, 2.7, h) * smooth(5, 4, h)] : [0, 0, 1, 1, 0] }
export { REGULARS }
export default { days, initial: {}, rules: {} }
