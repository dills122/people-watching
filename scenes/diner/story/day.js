// One day at Dot's, worked out in full from that day's record: who comes, where they sit, what they order, who serves them and when they go.
// Times are milliseconds from four in the morning. Whoever is there across four o'clock belongs to the night before, so both days agree about them.
import { dice } from '../../../jam/people.js'
import { walk, shifted, along, avenue, fromWorld, ease, FLR, SIT, RISE } from './walk.js'
import { SEATS, STOOLS, TABLE, TILL, BEHIND, KEPT, WAIT, RAIL, POST, CORNER, HATCH, IN, OUT, PAST, inside, toRail, railTo, aisle, toTill, fromTill, JUKE, FLOOR, COUNTER_Y, TABLE_Y } from './places.js'
import { cut, tray, stall, dance, hat, row, SONG } from './chance.js'
import { wind, warmth, raining, snowing, snowbound } from './sky.js'
import { beside, shoved } from './street.js'
import { buses, riders, vans, delivery } from './traffic.js'
import { REGULARS, CREW, BUSY, STOOL_FOLK, BOOTH_FOLK } from './people.js'
export const DAY = 864e5, HOUR = 36e5, MIN = 6e4, SEC = 1e3
// Everyone is slower late at night. t: ms since four in the morning.
const tired = t => { const h = t / 36e5; return h < 1.5 || h > 18.5 ? .88 : 1 }
const { PI, max, min, floor, round, hypot, atan2 } = Math, clock = h => round(((h - 4 + 48) % 24) * HOUR), span = (r, a, b) => a + (b - a) * r
const STALL = 42e3, HEAD = Math.atan2(...(([a, b], [c, d]) => [c - a, d - b])(beside(0, 0, 0), beside(0, 1, 0))) // how long the cab holds everyone up; which way it faces
const COOKED = { plate: 1, eggs: 1, bowl: 1 }

export function plan(day, today, before) {
  const luck = dice('dot/' + day), lives = [], visits = [], items = [], propped = [], noises = [], songs = [], turns = [], hats = [], dark = cut(day), bound = snowbound(day) // bound: snowed in tonight
  // ---- things only one person can use at a time
  const crossings = [], tills = []
  const door = (t, way) => { for (let i = 0; i < 60; i++) { const c = crossings.find(c => Math.abs(c.t - t) < (c.way === way ? 1800 : 5800)); if (!c) break; t = c.t + (c.way === way ? 1800 : 5800) + 1 } crossings.push({ t, way }); return t }
  const till = (t, long) => { for (let i = 0; i < 60; i++) { const c = tills.find(c => t < c.to + 2500 && t + long > c.from - 2500); if (!c) break; t = c.to + 2501 } return t }
  const taken = new Map(Object.keys(SEATS).map(k => [k, []])), hooks = RAIL.map(() => [])
  const free = (seat, a, b) => taken.get(seat).every(([c, d]) => b < c || a > d), hold = (seats, a, b) => { for (const s of seats) taken.get(s).push([a, b]) }
  const dotIn = t => (t < 90 * MIN ? before : today).dot.some(([a, b]) => { const s = t < 90 * MIN ? a - 24 : a, e = t < 90 * MIN ? b - 24 : b; return t > s * HOUR + 4 * MIN && t < e * HOUR - 3 * MIN })

  // ---- a visit: in at the door, a seat, an order, the till, and out
  function visit({ guests, sit, stay, doze, table, seats, drink = 'cup', food, from, to, coat, fixed, hush, act = {}, party, o = 0, own = luck }) {
    const r = (...k) => own(guests[0].id, round((sit - o) / MIN), ...k), v = { r, guests, food, drink, hush, doze, party: party || guests[0].id, fixed, booth: !!table, seats, table }
    const line = seats.map((s, i) => i).sort((a, b) => (SEATS[seats[a]].z < -.6) - (SEATS[seats[b]].z < -.6) || a - b), hook = coat === 'rail' ? hooks.findIndex(h => h.every(([a, b]) => sit + stay + 5 * MIN < a || sit - 5 * MIN > b)) : -1
    if (hook >= 0) hooks[hook].push([sit - MIN, sit + stay + 3 * MIN])
    let lag = 0
    line.forEach((i, n) => {
      const g = guests[i], seat = SEATS[seats[i]], pace = ((g.pace || .76) + .14 * r(i, 'pace')) * tired(sit), segs = [], rail = hook >= 0 && n === 0, w = walk([...IN[from], ...(rail ? toRail(RAIL[hook]) : inside(seat))], 0, { pace, tall: g.tall || 1 })
      let start = sit - w.to + n * 1900 + lag; const d = w.door + start, d2 = door(d, 'in'); lag += d2 - d; start += d2 - d
      const w1 = shifted(w, start); segs.push({ from: w1.from, to: w1.to, m: 'walk', walk: w1, dress: 'out', carry: g.carry }); let t = w1.to
      if (rail) { segs.push({ from: t, to: t += 4600, m: 'hang', x: RAIL[hook][0], z: RAIL[hook][1], yaw: PI, dress: 'swap', hook }); const w2 = walk(railTo(RAIL[hook], seat), t, { pace: .72, tall: g.tall || 1 }); segs.push({ from: t, to: w2.to, m: 'walk', walk: w2, dress: 'in' }); t = w2.to; items.push({ thing: 'coat', hook, look: g.look || g.id, from: segs[1].from + 2100, to: 1e12, who: g.id }) }
      const wrap = !rail && !!table && !g.keep; if (wrap) segs.push({ from: t, to: t += 2300 + 500 * r(i, 'off'), m: 'coat', off: 1, x: seat.stand[0], z: seat.stand[1], yaw: seat.dir > 0 ? .5 : -.5, dress: 'swap' })
      const dress = rail || wrap ? 'in' : 'out'; segs.push({ from: t, to: t += SIT, m: 'sit', seat, x: seat.stand[0], z: seat.stand[1], x1: seat.x, z1: seat.z, dress })
      g.t = { segs, sat: t, dress, rail, wrap, pace, i, n }
    })
    v.sat = max(...guests.map(g => g.t.sat))
    // leaving: whoever pays goes to the till, the others wait by the door
    let leave = sit + stay; const out = [...line].reverse(), payer = guests[out[0]], paid = dotIn(leave) && !act.quick, long = 7900 + 2300 * r('pay'), own_ = seats.includes(KEPT); let spot_ = TILL
    const route = (g, at) => { const seat = SEATS[seats[g.t.i]]; return walk(toTill(g.t.rail ? RAIL[hook] : seat.stand, spot_), at, { pace: .74, tall: g.tall || 1 }) }
    const before_ = g => RISE + (g.t.wrap ? 2700 : 0) + (g.t.rail ? walk([...railTo(RAIL[hook], SEATS[seats[g.t.i]])].reverse(), 0, { pace: .72, tall: g.tall || 1 }).to + 4600 : 0)
    if (paid) { let lead = before_(payer) + route(payer, 0).to, t = till(leave + lead, long); if (!own_ && !free(KEPT, t - 9000, t + long + 4000)) { spot_ = BEHIND; lead = before_(payer) + route(payer, 0).to; t = till(leave + lead, long) } leave = t - lead }
    v.leave = leave; v.paid = paid
    out.forEach((i, n) => {
      const g = guests[i], seat = SEATS[seats[i]], segs = g.t.segs; let t = leave + n * 2200; g.t.rise = t; g.t.up = segs.length
      segs.push({ from: t, to: t += RISE, m: 'rise', seat, x: seat.x, z: seat.z, x1: seat.stand[0], z1: seat.stand[1], dress: g.t.dress })
      if (g.t.wrap) segs.push({ from: t, to: t += 2700, m: 'coat', x: seat.stand[0], z: seat.stand[1], yaw: seat.dir > 0 ? .5 : -.5, dress: 'swap' })
      if (g.t.rail) { const w = walk([...railTo(RAIL[hook], seat)].reverse(), t, { pace: .72, tall: g.tall || 1 }); segs.push({ from: t, to: w.to, m: 'walk', walk: w, dress: 'in' }); t = w.to; items.find(q => q.who === g.id && q.to === 1e12).to = t + 1500; segs.push({ from: t, to: t += 4600, m: 'coat', hook, x: RAIL[hook][0], z: RAIL[hook][1], yaw: PI - .9, dress: 'swap' }) }
      const leg = (way, pace = .74) => { const w = walk(way, t, { pace, tall: g.tall || 1 }); return w }
      const here = g.t.rail ? RAIL[hook] : seat.stand; let w
      if (paid && n === 0) { w = route(g, t); segs.push({ from: t, to: w.to, m: 'walk', walk: w, dress: 'out' }); t = w.to; const end = t + long; const how = { spot: spot_, how: today.treat && payer.id === today.treat ? 'treat' : r('how') < .3 ? 'coins' : 'bill' }; v.till = { from: t, to: end, ...how }; tills.push(v.till); w = walk(fromTill(spot_, OUT[to]), end, { pace: g.t.pace, tall: g.tall || 1 }); const d = door(w.door, 'out'); segs.push({ from: t, to: d - w.door + end, m: 'pay', x: spot_[0], z: spot_[1], yaw: spot_ === TILL ? 1.85 : PI + .12, dress: 'out', ...how }); w = shifted(w, d - w.door) }
      else {
        const spot = WAIT[(n - 1 + 3) % 3], after = paid && n > 0
        if (after) { w = leg([...aisle(here), [7.05, -.82], spot]); segs.push({ from: t, to: w.to, m: 'walk', walk: w, dress: 'out' }); t = w.to; const go = max(t + 400, guests[out[n - 1]].t.out + 900); w = walk([spot, [7.3, -.62], ...OUT[to]], go, { pace: g.t.pace, tall: g.tall || 1 }); const d = door(w.door, 'out'); segs.push({ from: t, to: go + d - w.door, m: 'wait', x: spot[0], z: spot[1], yaw: -1.25 + n * .3, dress: 'out' }); w = shifted(w, d - w.door) }
        else { w = walk([...aisle(here), ...OUT[to]], t, { pace: g.t.pace, tall: g.tall || 1 }); const d = door(w.door, 'out'); if (d > w.door) { segs.push({ from: t, to: t + d - w.door, m: 'wait', x: here[0], z: here[1], yaw: PI / 2, dress: 'out' }); w = shifted(w, d - w.door) } }
      }
      segs.push({ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', carry: g.carry }); g.t.out = w.from
    })
    if (table) hold(['0', '1', '2', '3'].map(k => table + k), sit - 40 * SEC, leave + 100 * SEC); else hold(seats, sit - 20 * SEC, leave + 45 * SEC)
    v.act = act; visits.push(v); return v
  }
  // Fills the time in the seat, once it is known when things were served.
  function sitting(v) {
    for (const g of v.guests) {
      const T = g.t, seat = SEATS[v.seats[T.i]], r = (...k) => v.r(g.id, 'seat', ...k), S = v.serve, beats = [], at = { seat, x: seat.x, z: seat.z, dress: T.dress, party: v.guests.length > 1 || v.party !== v.guests[0].id ? v.party : undefined, hush: v.hush }
      let t = T.sat; const until = (to, m, more) => { to = min(to, T.rise); if (to > t + 250) { beats.push({ from: t, to, m, ...at, ...more }); t = to } }
      const drink = S.drink[T.i] ?? 1e12, food = S.food[T.i] ?? 1e12, ate = min(food + span(r('ate'), 7, 13) * MIN, food + (T.rise - food) * .62), own = g.regular
      until(min(S.order, T.rise), own ? 'wait' : 'menu'); until(S.order + S.orderLong, 'order')
      let n = 0; const spare = (to, kinds) => { while (t < min(to, T.rise) - 250 && n < 90) { const k = floor(r('kind', n) * kinds.length), long = span(r('long', n), 14, 46) * SEC, end = min(to, T.rise); n++; until(end - t < long + 9 * SEC ? end : t + long, kinds[k], { n }) } }
      spare(drink, ['wait', 'wait', 'watch']); const cup = v.drink === 'glass' ? 'sup' : 'cup'
      spare(food, [cup, cup, 'wait', g.paper || g.book ? 'read' : 'watch']); if (food < T.rise) { while (t < ate - 9 * SEC && n < 90) { n++; until(min(ate, t + span(r('bites', n), 45, 110) * SEC), 'eat', { n }); until(min(ate, t + span(r('sip', n), 9, 20) * SEC), cup, { n }) } }
      while (v.doze && t < T.rise - 4 * MIN && n < 400) { n++; const sleepy = t > T.sat + 35 * MIN && r('sleepy', n) < .62; until(min(T.rise - 3 * MIN, t + (sleepy ? span(r('nap', n), 5, 17) * MIN : span(r('long', n), 20, 60) * SEC)), sleepy ? 'doze' : [cup, 'watch', 'wait', cup][n % 4], { n }) }
      spare(T.rise - 5200, g.paper || g.book ? ['read', 'read', cup] : [cup, cup, 'watch', 'wait', v.guests.length > 1 ? cup : 'smoke']); until(T.rise, v.paid || T.n < v.guests.length - 1 ? 'wait' : 'tip')
      if (v.act.painted) { const a = v.act.painted[0], b = v.act.painted[1], keep = []; for (const q of beats) { if (q.to <= a || q.from >= b) keep.push(q); else { if (q.from < a) keep.push({ ...q, to: a }); if (q.to > b) keep.push({ ...q, from: b }) } } keep.push({ from: a, to: b, m: 'painted', ...at }); keep.sort((p, q) => p.from - q.from); beats.length = 0; beats.push(...keep) }
      if (T.out_) { const a = T.out_[0].from, b = T.out_.at(-1).to, keep = beats.flatMap(q => [...(q.from < a - 300 ? [{ ...q, to: min(q.to, a) }] : []), ...(q.to > b + 300 ? [{ ...q, from: max(q.from, b) }] : [])]); const i = keep.findIndex(q => q.from >= b), last = keep[i - 1]; if (last) last.to = a; if (i >= 0) keep[i].from = b; keep.splice(i < 0 ? keep.length : i, 0, ...T.out_); beats.length = 0; beats.push(...keep) }
      T.segs.splice(T.up, 0, ...beats); lives.push({ id: g.id, look: g.look, segs: T.segs, tall: g.tall })
      const clear = S.clear[T.i] ?? T.rise + 60 * SEC; if (drink < 1e12) items.push({ thing: v.drink, seat, from: drink, to: clear, who: g.id, cup: 1 }); if (food < 1e12) items.push({ thing: v.food, seat, from: food, ate, to: clear, who: g.id })
    }
  }

  // ---- the people of the small hours: the night just gone, and the night to come
  small(before, day - 1, 0); small(today, day, DAY)
  function small(rec, d, o) {
    const L = dice('late/' + d), who = new Set(rec.late), m = x => o + round(x * MIN), painted = rec.good ? [m(-1.6), m(1.4)] : undefined, wob = (k, a) => (rec.good ? 0 : (L(k) - .5) * 2 * a)
    const seatFor = { oldman: 's5', nightman: 's3', nightman2: 's4', conductor: 's2', sailor: 's0', smoker: 's1', musician: 's1' }
    const sit = (ids, a, b, more) => { const here = ids.filter(id => who.has(id)); if (!here.length) return; visit({ guests: here.map(id => ({ id, regular: 1, tall: 1 })), sit: m(a), stay: (b - a) * MIN, act: { painted, quick: 1 }, fixed: 1, party: 'late' + d, own: L, o, ...more }) }
    const table = (ids, a, b, t, more) => sit(ids, a, b, { table: t, seats: ids.map((x, i) => t + i), party: ids[0], ...more })
    sit(['oldman'], -42 + wob('old', 12), 26 + wob('old2', 8), { seats: ['s5'], food: 'bowl', from: 'back', to: 'back' })
    sit(['conductor'], -36 + wob('con', 12), 31 + wob('con2', 9), { seats: ['s2'], food: 'plate', from: 'west', to: 'east' })
    sit(['nightman', 'nightman2'], -31 + wob('yard', 12), 14 + wob('yard2', 6), { seats: ['s3', 's4'], food: 'eggs', from: 'west', to: 'west' })
    sit(['sailor'], -50, 40, { seats: ['s0'], food: 'pie', from: 'west', to: 'west' })
    table(['boothwoman', 'boothman'], -48, 34, 'a', { food: 'plate', from: 'east', to: 'east' })
    table(['nurse', 'telephone'], -21 + wob('break', 6), 19 + wob('break2', 5), 'b', { food: 'bun', from: 'back', to: 'back' })
    const mus = who.has('musician'), leaves = rec.good ? -.02 : wob('horn', 25) - 8
    if (mus) { // the horn player goes home; on a good night he is at the foot of the steps as the clock strikes
      visit({ guests: [{ id: 'musician', regular: 1, carry: 'case' }], sit: m(leaves - 52), stay: 51.4 * MIN, seats: ['s1'], food: 'eggs', from: 'west', to: 'east', act: { quick: 1 }, fixed: 1, party: 'late' + d, own: L, o })
      if (rec.good) { const v = visits.at(-1), segs = v.guests[0].t.segs, w = segs.at(-1).walk, foot = w.falls.findIndex((f, i) => w.ground[i] < .2) , by = m(0) - (w.from + 380 + round((w.times[foot] + .1) * 1000)); segs.at(-1).walk = shifted(w, by); segs.at(-1).from += by; segs.at(-1).to += by; const q = segs.at(-2); if (q.m === 'wait') q.to += by; else segs.splice(-1, 0, { from: q.to, to: q.to + by, m: 'wait', x: SEATS.s1.stand[0], z: SEATS.s1.stand[1], yaw: PI / 2, dress: 'out' }) }
    }
    const stay = (from, to, x, z, yaw, mode, more) => ({ from: m(from), to: m(to), m: mode, x, z, yaw, dress: 'out', ...more })
    const trip = (way, at, more = {}, o2 = {}) => { const w = walk(way, m(at), { pace: .74, ...o2 }); return { from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', ...more } }
    const arrive = (way, at, more, o2) => { const w = walk(way, 0, { pace: .74, ...o2 }), q = shifted(w, m(at) - w.to); return { from: q.from, to: q.to, m: 'walk', walk: q, dress: 'out', ...more } }
    // set a walk so that the walker is at x as the clock strikes
    const pass = (way, x, at, more, o2) => { const w = walk(way, 0, { pace: .7, ...o2 }), dir = Math.sign(way.at(-1)[0] - way[0][0]) || 1; let t = 0; while (t < w.to && (along(w, t).x - x) * dir < 0) t += 20; const q = shifted(w, m(at) - t); return { from: q.from, to: q.to, m: 'walk', walk: q, dress: 'out', ...more } }
    if (who.has('policeman')) lives.push({ id: 'policeman', segs: [pass(PAST['west-east'], 4.12, rec.good ? 0 : wob('beat', 6), { carry: 'stick', salute: m(0) })] })
    if (who.has('lunchpail')) lives.push({ id: 'lunchpail', segs: [pass(PAST['east-back'], 3.14, rec.good ? 0 : wob('ida', 5), { carry: 'pail' }, { pace: .76 })] })
    if (who.has('smoker')) { const a = arrive([[-1.3, .88], [2.9, .86], [3.9, 1.2], [5.0, .62], [5.2, .27]], rec.good ? -7 : -4 + wob('ray', 6)), b = a.to + 13 * MIN, w = walk([[5.2, .27], [5.7, 1.2], [6.5, 1.35], ...OUT.west.slice(1)], b, { pace: .72 }); lives.push({ id: 'smoker', segs: [a, { from: a.to, to: b, m: 'smoking', x: 5.2, z: .27, yaw: -.25, dress: 'out' }, { from: b, to: w.to, m: 'walk', walk: w, dress: 'out' }] }) }
    if (who.has('coupleman')) for (const [id, k] of [['coupleman', 0], ['couplewoman', 1]]) { const way = [avenue(4.4, 30), avenue(5.0 + k * .5, 12), [12.1 - k * .6, -2.6], [11.4 - k * .64, -1.2], [10.1 - k * .3, 1.35 - k * .1], [8.3, 1.6 - k * .42], [3.8, 1.6 - k * .42], [2.9, .87 - k * .43], [-1.3, .88 - k * .44]]; const w = walk(way, 0, { pace: .66, key: 'arm in arm' }); let t = 0; while (t < w.to && along(w, t).z < -1.35) t += 20; const q = shifted(w, m(0) - t); lives.push({ id, segs: [{ from: q.from, to: q.to, m: 'walk', walk: q, dress: 'out', party: 'dance', carry: k ? 'arm' : 'elbow' }] }) }
    { // the milk, just before four and just after. Two crates up the steps, the empties away
      const e = rec.good ? 0 : wob('milk', 5), S = [6.04, 1.0], a = arrive([[10.9, 1.25], [7.4, 1.35], S], -3.2 + e, { carry: 'crate' }, { pace: .84 }), segs = [a], go = (q, more) => segs.push({ from: segs.at(-1).to, dress: 'out', ...more, ...q, to: segs.at(-1).to + (q.long || 0) }), legs = (way, more, o2) => { const w = walk(way, segs.at(-1).to, { pace: .86, ...o2 }); segs.push({ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', ...more }); return w }
      const down = { x: S[0], z: S[1], yaw: -1.1 }; go({ m: 'stoop', long: 2400, ...down, put: 1 }); const set = segs.at(-1).from + 1300; const back = walk([S, [7.4, 1.5], [10.9, 1.6]], segs.at(-1).to, { pace: .88 }), w2 = walk([[10.9, 1.25], [7.4, 1.35], S], 0, { pace: .84 }), t2 = max(back.to + 3000, m(-.5 + e) - w2.to), w3 = shifted(w2, t2)
      segs.push({ from: back.from, to: back.to, m: 'walk', walk: back, dress: 'out' }, { from: back.to, to: w3.from, m: 'gone' }, { from: w3.from, to: w3.to, m: 'walk', walk: w3, dress: 'out', carry: 'crate' }); go({ m: 'painted', long: 62 * SEC, x: 6.02, z: .98, yaw: .55, carry: 'crate' })
      const enter = [S, [6.5, 1.35], 'up', [6.75, -.94], [4.4, -1.1], [2.75, -1.75]], away = [[2.75, -1.75], [4.4, -1.0], [6.75, -.75], 'down', [6.4, 1.3], S]
      const step = (way, more) => { const w = walk(way, segs.at(-1).to, { pace: .84 }), d = door(w.door, way[2] === 'up' ? 'in' : 'out'); if (d > w.door) segs.at(-1).to += d - w.door; const q = shifted(w, d - w.door); segs.push({ from: q.from, to: q.to, m: 'walk', walk: q, dress: 'out', ...more }) }
      step(enter, { carry: 'crate' }); go({ m: 'hand', long: 2600, x: 2.75, z: -1.75, yaw: 1.2, carry: 'crate', until: 1500 }); step(away); go({ m: 'stoop', long: 2200, ...down, lift: 'crate' }); const up1 = segs.at(-1).from + 1100
      step(enter, { carry: 'crate' }); go({ m: 'hand', long: 2600, x: 2.75, z: -1.75, yaw: 1.2, carry: 'crate', until: 1500 }); step(away); go({ m: 'stoop', long: 2200, ...down, lift: 'crate-empty' }); const up2 = segs.at(-1).from + 1100; legs([S, [7.4, 1.5], [10.9, 1.6]], { carry: 'crate-empty' })
      lives.push({ id: 'milkman', segs }); items.push({ thing: 'crate-empty', at: 'kerb', from: o - 4.8 * HOUR, to: up2 }, { thing: 'crate', at: 'kerb', high: 1, from: set, to: up1 }); propped.push([m(-1.5), segs.at(-1).from])
    }
    { // the papers, from half past three until the last commuter has gone
      const a = arrive([[-1.3, .88], [1.4, .86], [2.3, 1.05], [2.3, 1.3]], -25 + wob('sol', 6), {}, { pace: .62 }), b = m(335 + 20 * L('sold')), w = walk([[2.3, 1.3], [2.2, .9], [1.2, .5], [-1.3, .42]], b, { pace: .62 })
      lives.push({ id: 'seller', segs: [a, { from: a.to, to: b, m: 'selling', x: 2.3, z: 1.3, yaw: .1, dress: 'out' }, { from: b, to: w.to, m: 'walk', walk: w, dress: 'out' }] }); items.push({ thing: 'papers', from: a.to - 6000, to: b, a: a.to, b }) }
    { // the sweeper works his way along the avenue, then along the front
      const segs = [], spots = []; for (let i = 0; i < 26; i++) spots.push(avenue(4.9 - (i % 3) * .35, 21 - i * .75)); let t = m(-16); segs.push(arrive([avenue(4.6, 32), avenue(4.8, 27), spots[0]], -16, { carry: 'broom' }, { pace: .64 }))
      spots.forEach((s, i) => { const long = span(L('sweep', i), 30, 62) * SEC; t = segs.at(-1).to; segs.push({ from: t, to: t + long, m: 'sweeping', x: s[0], z: s[1], yaw: i % 2 ? -.5 : -1.5, dress: 'out' }); if (spots[i + 1]) { const w = walk([s, spots[i + 1]], t + long, { pace: .56 }); segs.push({ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', carry: 'broom' }) } })
      const front = [8.9, 7.95, 6.5, 5.0, 3.6].map(x => [x, 1.5]); let w = walk([spots.at(-1), [9.9, -1.5], front[0]], segs.at(-1).to, { pace: .64 }); segs.push({ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', carry: 'broom' })
      front.forEach((s, i) => { const long = span(L('front', i), 45, 95) * SEC; t = segs.at(-1).to; segs.push({ from: t, to: t + long, m: 'sweeping', x: s[0], z: s[1], yaw: -1.2 + .5 * (i % 2), dress: 'out' }); w = walk(front[i + 1] ? [s, front[i + 1]] : [s, [6.3, 1.6], [10.9, 1.62]], t + long, { pace: front[i + 1] ? .56 : .7 }); segs.push({ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', carry: 'broom' }) }); lives.push({ id: 'sweeper', segs }) }
  }

  // ---- the cab at the rank: on from half past five in the evening until five in the morning. Whoever leaves by cab takes it away for a while
  const rank = [[-HOUR, 1.1 * HOUR + luck('garage') * 6 * MIN], [13.45 * HOUR + luck('rank') * 9 * MIN, DAY + HOUR]], trips = [], RANK = fromWorld(-5.27, 16)
  const cabFree = (a, b) => !(bound && a > 16.6 * HOUR) && rank.some(([c, d]) => a > c + 5 * MIN && b < d - 4 * MIN && (d < 12 * HOUR || b < DAY - 60 * MIN)) && trips.every(q => b + 6 * MIN < q.from || a > q.to + 6 * MIN)
  const coffee = [[16.6 + luck('cab', 1) * .5, 22, 'plate'], [21.1 + luck('cab', 2) * .4, 15, 'pie']]; for (const [h, long] of coffee) trips.push({ from: h * HOUR - 4 * MIN, to: h * HOUR + (long + 6) * MIN, tea: 1 })
  // ---- the regulars, then whoever comes in off the street
  const story = today.story, wd = today.wd, busy = (id, a, b) => visits.some(v => v.guests.some(g => g.id === id) && v.sat < b && v.leave + 5 * MIN > a) || lives.some(l => l.id === id && l.segs[0].from < b && l.segs.at(-1).to > a - 3 * MIN)
  const SLOWLY = { oldman: .5, mrkim: .6, mrskim: .6, mrsbloom: .58, mrsdacosta: .6, pell: .66, boothwoman: .66, boothman: .66, louise: .64, arthur: .64, musician: .68 } // and everyone else as people do
  const KIDS = { nina: .78, beto: .68, rosie: .86, moe: .87, dilip: .84 }, SHORT = { child: .7, youth: .95 }
  const carried = q => q.case ? 'case' : q.pail ? 'pail' : q.bag ? 'satchel' : undefined
  const asked = []; for (const [key, p] of Object.entries(REGULARS)) for (const [n, q] of p.visits({ wd, story, r: k => luck(key, k) }).entries()) if (!today.away.includes(key)) asked.push({ key, n, who: p.who || [key], ...q })
  for (const [h, stay, food] of coffee) asked.push({ key: 'cabbie', who: ['cabbie'], at: h + 4, stay, seat: ['s4', 's3', 's2'], drink: 'cup', food, from: 'rank', to: 'rank', coat: 'on' })
  asked.sort((a, b) => (b.key === 'oldman') - (a.key === 'oldman') || a.at - b.at)
  for (const q of asked) {
    const sit = round((q.at - 4) * HOUR), stay = q.stay * MIN; if (sit < 12 * MIN || sit + stay > DAY - 62 * MIN || q.who.some(id => busy(id, sit - 4 * MIN, sit + stay + 6 * MIN))) continue
    const a = sit - 50 * SEC, b = sit + stay + 2.4 * MIN, big = q.seat.find(s => s.length === 1 && ['0', '1', '2', '3'].every(k => free(s + k, a, b))), one = q.seat.find(s => s.length === 2 && free(s, a, b)) || (q.seat[0].length === 2 && STOOLS.map(s => s.id).find(s => s !== KEPT && free(s, a, b)))
    const seats = q.who.length > 1 && q.seat[0].length === 1 ? big && (q.who.length === 4 ? [big + 2, big + 3, big + 0, big + 1] : [big + 0, big + 1, big + 2]).slice(0, q.who.length) : q.who.length > 1 ? (() => { const i = [3, 2, 1, 0].find(i => free('s' + i, a, b) && free('s' + (i + 1), a, b)); return i !== undefined && ['s' + i, 's' + (i + 1)] })() : big ? [big + 0] : one && [one]
    if (!seats) continue
    visit({ guests: q.who.map(id => ({ id, regular: 1, carry: carried(q), paper: q.paper, book: q.book, tall: KIDS[id], pace: KIDS[id] ? .72 : SLOWLY[id] })), sit, stay, seats, table: q.seat[0].length === 1 && big, drink: q.drink, food: q.food, from: q.from, to: q.to, hush: q.hush, coat: q.coat ?? (luck(q.key, 'rail') < .4 && today.cold ? 'rail' : undefined) })
  }
  let count = 0, dud = stall(day, today.cold); const gray = today.rain
  // When the cab will not start, its fares have to climb out again and push.
  function pushers(v, from) {
    v.guests.slice(0, 2).forEach((g, i) => { const segs = g.t.segs, end = segs.at(-1).walk.pts.at(-1), back = [beside(0, -3.4, .9 - i * .35), beside(0, -2.72, i ? -.42 : .42)], w = walk([beside(0, -1.1, 1.35 + i * .3), back[0], back[1]], from + 31000 + i * 2600, { pace: .95 }), go = from + STALL
      segs.push({ from: segs.at(-1).to, to: w.from - 2200, m: 'gone' }, { from: w.from - 2200, to: w.from, m: 'alight', x: end[0], z: end[1], x1: w.pts[0][0], z1: w.pts[0][1], yaw: -.6, dress: 'out', cab: 1 }, { from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out' }, { from: w.to, to: go, m: 'attend', x: back[1][0], z: back[1][1], yaw: HEAD, dress: 'out' }, { from: go, to: go + 13000, m: 'push', x: back[1][0], z: back[1][1], turns: t => { const [x, z] = beside(shoved(t - go), -2.72, i ? -.42 : .42); return { x, z, yaw: HEAD } }, yaw: HEAD, dress: 'out', cab: 1 }) }) }
  const crowd = (list, h, k) => { const w = list.map(p => p.when(h)), all = w.reduce((a, b) => a + b, 0); let x = luck('who', k) * all; const i = w.findIndex(v => (x -= v) < 0); return all > 0 ? list[max(0, i)] : null }
  const fill = (names, col, folk, table) => { let t = 6 * MIN * luck(names[0], 'first') + 10 * MIN; for (let k = 0; t < DAY - 75 * MIN && k < 90; k++) {
    const h = t / HOUR, want = BUSY[floor(h)][col] * (wd === 0 ? .8 : wd === 6 ? 1.05 : 1) * (gray ? 1.06 : 1), p = crowd(folk, h, names[0] + k); if (!p || want < .02) { t += 14 * MIN; continue }
    let stay = span(luck(names[0], k, 'stay'), ...p.stay) * MIN; const gap = min(80 * MIN, stay * (1 - min(.97, want)) / min(.97, want)) * (-Math.log(1 - .95 * luck(names[0], k, 'gap'))); const sit = round(t + gap + 70 * SEC), stuck = bound && sit > 16.8 * HOUR && sit < 21.4 * HOUR; if (stuck) stay = max(stay, (21.7 + 1.1 * luck(names[0], k, 'plough')) * HOUR - sit) // they stay till the plough has been
    const a = sit - 60 * SEC, b = sit + stay + 2.6 * MIN
    if (sit + stay > DAY - 62 * MIN) break; if (floor(sit / HOUR) !== floor(h) && BUSY[min(23, floor(sit / HOUR))][col] < want * .5) { t = sit; continue }
    if (!names.every(s => free(s, a, b))) { t = max(...names.flatMap(s => taken.get(s).filter(([c, d]) => b >= c && a <= d).map(q => q[1]))) + 30 * SEC; continue }
    const n = p.who.length, seats = !table ? names : n === 4 ? [names[2], names[3], names[0], names[1]] : n === 3 && p.who[2] === 'child' ? [names[2], names[1], names[0]] : names.slice(0, n), ends = ['east', 'west', 'back'], end = key => ends[floor(luck(names[0], k, key) * 3)], cab = h > 14 && luck(names[0], k, 'cab') < (p.who[0].startsWith('theatre') ? .8 : .25) && cabFree(b - 3 * MIN, b + 16 * MIN)
    const v = visit({ guests: p.who.map((kind, i) => { const id = `v${day}.${count++}`; return { id, look: `${kind}:${id}#${count}`, tall: SHORT[kind], pace: kind === 'elder' ? .5 + .1 * luck(id, 'age') : kind === 'child' ? .7 : p.who.includes('child') ? .66 : p.who.length > 1 ? .7 : undefined, paper: !table && luck(id, 'paper') < .22 } }), sit, stay, doze: stuck, seats, table: table && names[0][0], drink: p.who.includes('youth') || p.who.includes('child') && luck(k, 'milk') < .5 ? 'glass' : 'cup', food: p.food, from: end('from'), to: cab ? 'cab' : end('to'), coat: today.cold && luck(names[0], k, 'rail') < .3 ? 'rail' : undefined, party: undefined })
    if (cab) { const on = max(...v.guests.map(g => g.t.segs.at(-1).to)), fails = dud !== null && on > dud && on < dud + 3 * HOUR; if (fails) dud = null; const late = fails ? STALL : 0; if (fails) pushers(v, on + 5000); trips.push({ stall: late, from: on + 5000 + late, to: on + late + span(luck(names[0], k, 'fare'), 9, 21) * MIN }) } t = v.leave + 60 * SEC } }
  for (const c of ['a', 'b']) fill([0, 1, 2, 3].map(k => c + k), 1, BOOTH_FOLK, 1); for (const s of STOOLS) if (s.id !== KEPT) fill([s.id], 0, STOOL_FOLK) // the last stool is Mr. Abel's, whether he is in or not

  music(); crew(); fallOut(); visits.forEach(sitting); street(); chase() // the dance is settled first, so that the waitress can keep clear of it
  if (warmth(day, 11) > 26.5) propped.push([5.4 * HOUR + luck('prop') * HOUR, 18.6 * HOUR + luck('unprop') * HOUR]) // too hot to shut it
  // ---- buses, which keep clear of our own cab, and the vans at the kerb
  const moves = [...rank.flatMap(([a, b]) => [[a - 9 * SEC, a], [b, b + 7 * SEC]]), ...trips.filter(q => !q.tea).flatMap(q => [[q.from - (q.stall || 0), q.from + 14 * SEC], [q.to - 10 * SEC, q.to]])]
  const lines = buses(day, (a, b) => !(bound && a > 16.7 * HOUR) && moves.every(([c, d]) => b < c || a > d)), carts = vans(day, today.wd); for (const b of lines) lives.push(...riders(day, b)); for (const v of carts) { lives.push(delivery(v, day, door)); propped.push(v.props) }
  for (const l of lives) { l.from = l.segs[0].from; l.to = l.segs.at(-1).to }
  lives.sort((a, b) => a.from - b.from)
  return { lives, items, crossings: crossings.map(c => c.t).sort((a, b) => a - b), propped, noises, songs, dark, hats, buses: lines, vans: carts, cab: { rank, drives: trips.filter(q => !q.tea) } }

  // ---- a gust takes a man's hat, and he goes after it. The first time he stoops for it, it is off again
  function chase() {
    const g = hat(day, wind, t => raining(t) || snowing(t)); if (!g) return
    const d = -g.way, z = 1.42, x0 = d < 0 ? 6.1 : 2.9, x1 = x0 + d * 2.7, x2 = x1 + d * 1.15, edge = d < 0 ? 10.9 : -1.3, off = d < 0 ? -1.3 : 10.9, yaw = d * PI / 2, id = `hat.${day}`, out = { dress: 'out' }
    const probe = walk([[edge, z - .2], [x0, z]], 0, { pace: .84 }), w1 = shifted(probe, round(g.t) - probe.to), t0 = w1.to + 260, w2 = walk([[x0, z], [x1 - d * .42, z]], w1.to + 1000, { pace: 2.2, broad: 0 }), w3 = walk([[x1 - d * .42, z], [x2 - d * .4, z]], w2.to + 1150, { pace: 1.9, broad: 0 }), got = w3.to + 1250, on = w3.to + 3700, w4 = walk([[x2 - d * .4, z], [off, z - .2]], w3.to + 4700, { pace: .86 }), stay = (from, to, m, x) => ({ from, to, m, x, z, yaw, bare: [t0, on], ...out }), foot = w => ({ from: w.from, to: w.to, m: 'walk', walk: w, bare: [t0, on], ...out })
    lives.push({ id, look: `${luck('hat', 'who') < .5 ? 'clerk' : 'evening-man'}:${id}#${day % 10}`, segs: [foot(w1), stay(w1.to, w2.from, 'lost', x0), foot(w2), stay(w2.to, w3.from, 'miss', x1 - d * .42), foot(w3), stay(w3.to, w4.from, 'fetch', x2 - d * .4), foot(w4)] })
    hats.push({ who: id, t0, x0, x1, x2, z, d, rest: w2.to - 250, slip: w2.to + 520, got, on }); noises.push({ t: t0 + 500, at: [x1, z, .5], share: .4, long: 5, smile: 1 })
  }

  // ---- the jukebox: a dime now and then from noon on, and once in a while somebody dances
  // Words between two strangers on neighbouring stools. One is up, then the other, nose to nose; the whole place looks round; and it goes off the boil.
  function fallOut() {
    const want = row(day); if (want === null) return
    const RUDE = ['worker', 'clerk', 'evening-man', 'theatre-man'], alone = visits.filter(v => !v.booth && v.guests.length === 1 && !v.fixed && !v.doze && v.guests[0].look && RUDE.includes(v.guests[0].look.split(':')[0])).sort((a, b) => a.sat - b.sat)
    for (const v of alone) for (const q of alone) { const a = v.guests[0].t, b = q.guests[0].t, i = +v.seats[0][1]; if (q === v || Math.abs(+q.seats[0][1] - i) !== 1 || a.out_ || b.out_) continue
      const at = max(want, a.sat + 5 * MIN, b.sat + 4 * MIN); if (at > want + 2 * HOUR || at + 2 * MIN > min(a.rise, b.rise)) continue
      const A = SEATS[v.seats[0]], B = SEATS[q.seats[0]], way = Math.sign(B.x - A.x) * PI / 2
      const part = (t, seat, yaw, up, down, lead, z) => { const in_ = { dress: t.dress }, spot = [seat.x - Math.sign(yaw) * .05, z]; return [{ from: at, to: up, m: 'words', seat, x: seat.x, z: seat.z, toward: yaw, lead, ...in_ }, { from: up, to: up + RISE, m: 'rise', seat, x: seat.x, z: seat.z, x1: spot[0], z1: spot[1], toward: yaw, ...in_ }, { from: up + RISE, to: down, m: 'square', x: spot[0], z: spot[1], yaw, lead, ...in_ }, { from: down, to: down + SIT, m: 'sit', seat, x: spot[0], z: spot[1], x1: seat.x, z1: seat.z, toward: yaw, ...in_ }, { from: down + SIT, to: down + 12e3, m: 'words', seat, x: seat.x, z: seat.z, toward: yaw, lead, over: 1, ...in_ }] }
      const long = span(luck('row', 'long'), 8, 13) * SEC; a.out_ = part(a, A, way, at + 7000, at + 9500 + long, 1, -1.08); b.out_ = part(b, B, -way, at + 8600, at + 11300 + long, 0, -1.12)
      turns.push([at - 8 * SEC, at + 16 * SEC + long]); noises.push({ t: at + 6200, at: [(A.x + B.x) / 2, -1.1, FLR + 1.5], share: .96, long: 3.5 + long / 1000 }, { t: at + 12e3 + long, at: [(A.x + B.x) / 2, -1.5, FLR + 1.3], share: .5, long: 3, smile: 1 }); return }
  }
  // Is anybody but these guests on their feet in the corner by the coats, or on the way there, between a and b?
  function inTheWay(v, a, b) {
    if (dark && a < dark.to + 90 * SEC && b > dark.from - 10 * SEC || a < 19 * HOUR + 5 * MIN && b > 19 * HOUR - 3 * MIN) return true
    const there = (x, z) => x < 2.85 && z < -1 && z > -4
    return visits.some(o => o !== v && o.guests.some(g => g.t.segs.some(s => { if (s.to < a || s.from > b) return false; if (s.walk) { for (let t = max(a, s.from); t < min(b, s.to); t += 300) { const q = along(s.walk, t); if (there(q.x, q.z)) return true } return false } return (!s.seat || s.m === 'sit' || s.m === 'rise') && there(s.x, s.z) })))
  }
  function music() {
    for (let t = 7.5 * HOUR + luck('tune') * HOUR, k = 0; t < 21.6 * HOUR; k++) { songs.push([round(t), round(t + SONG)]); t += SONG + span(luck('tune', k), 12, 46) * MIN }
    const want = dance(day); if (want === null) return
    const MEN = ['arthur', 'boothman', 'mrkim', 'clerk', 'evening-man', 'theatre-man'], WOMEN = ['louise', 'boothwoman', 'mrskim', 'typist', 'evening-woman', 'theatre-woman'], kind = g => g.look ? g.look.slice(0, g.look.indexOf(':')) : g.id
    for (const v of [...visits].sort((a, b) => a.sat - b.sat)) { if (!v.booth || v.guests.length !== 2 || v.hush || v.fixed) continue; const him = v.guests.findIndex(g => MEN.includes(kind(g))), her = v.guests.findIndex(g => WOMEN.includes(kind(g))); if (him < 0 || her < 0) continue
      // not before they have eaten, and only while nobody else is getting up, hanging a coat or changing shift between them and the window
      const last = min(want + 1.2 * HOUR, min(...v.guests.map(g => g.t.rise)) - SONG - 130 * SEC); let at = max(want, v.sat + 20 * MIN); while (at <= last && inTheWay(v, at - 6 * SEC, at + SONG + 45 * SEC)) at += 15 * SEC; if (at > last) continue
      const [cx, cz] = FLOOR, seatOf = i => SEATS[v.seats[i]], floorway = i => [seatOf(i).stand, [min(2.5, max(1.9, seatOf(i).stand[0])), -1.75]], legs = (way, t) => walk(way, t, { pace: .7 })
      const w1 = legs([...floorway(him), [2.2, -2.5], JUKE], at + RISE), coin = w1.to + 5200, w2 = legs([JUKE, [cx, cz - .2]], coin, .6), w3 = legs([...floorway(her), [cx, cz + .2]], coin + 1500), start = max(w2.to, w3.to) + 900, end = start + SONG - 9000, L = (end - start) / 1000
      // round and round, slowly, with a drift to it; twice she goes under his arm
      const place = side => t => { const s = min(L, max(0, (t - start) / 1000)), u = s / L, calm = min(1, s / 5, (L - s) / 5), a = -PI / 2 + 12 * PI * (u - Math.sin(2 * PI * u) / (2 * PI)) + (side ? PI : 0), x = cx + .1 * calm * Math.sin(s * .23) + .2 * Math.cos(a), z = cz + .07 * calm * Math.sin(s * .19 + 1) - .07 * calm * Math.sin(1) + .2 * Math.sin(a); return { x, z, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) + (side ? 2 * PI * [.34, .71].reduce((n, k) => n + ease((s - L * k) / 2.8), 0) : 0) } }
      const back = (i, lag) => { const p = i === her ? [cx, cz + .2] : [cx, cz - .2]; return legs([p, ...(i === him ? [[cx + .3, cz + .1]] : []), ...floorway(i).reverse()], end + 1400 + lag) }, b0 = back(her, 0), b1 = back(him, 1300), in_ = i => ({ dress: v.guests[i].t.dress }), sit = (i, t) => ({ from: t, to: t + SIT, m: 'sit', seat: seatOf(i), x: seatOf(i).stand[0], z: seatOf(i).stand[1], x1: seatOf(i).x, z1: seatOf(i).z, ...in_(i) }), up = (i, t) => ({ from: t, to: t + RISE, m: 'rise', seat: seatOf(i), x: seatOf(i).x, z: seatOf(i).z, x1: seatOf(i).stand[0], z1: seatOf(i).stand[1], ...in_(i) }), foot = (w, i) => ({ from: w.from, to: w.to, m: 'walk', walk: w, ...in_(i) }), dancing = side => ({ from: start, to: end, m: 'dance', lead: side ? 0 : 1, long: L, x: cx, z: cz, yaw: 0, turns: place(side), ...in_(side ? her : him) }), rest = (from, to, side) => ({ from, to, m: 'attend', x: cx, z: cz + (side ? .2 : -.2), yaw: side ? PI : 0, ...in_(side ? her : him) })
      v.guests[him].t.out_ = [up(him, at), foot(w1, him), { from: w1.to, to: coin, m: 'coin', x: JUKE[0], z: JUKE[1], yaw: PI, ...in_(him) }, foot(w2, him), rest(w2.to, start, 0), dancing(0), rest(end, b1.from, 0), foot(b1, him), sit(him, b1.to)]
      v.guests[her].t.out_ = [up(her, w3.from - RISE), foot(w3, her), rest(w3.to, start, 1), dancing(1), rest(end, b0.from, 1), foot(b0, her), sit(her, b0.to)]
      for (let i = songs.length - 1; i >= 0; i--) if (songs[i][1] > coin - 4 * MIN && songs[i][0] < end + 3 * MIN) songs.splice(i, 1); songs.push([coin - 1200, end + 2500]); turns.push([at - 8 * SEC, max(b0.to, b1.to), 'dance']); noises.push({ t: start + 1500, at: [cx, cz, FLR + 1.4], share: .7, long: 5, smile: 1 }); for (let t = start + 12e3, k = 0; t < end - 8e3; t += span(luck('eyes', k++), 9, 17) * SEC) noises.push({ t, at: [cx, cz, FLR + 1.4], share: .3, long: 3 + 3 * luck('eyes', k), smile: 1 })
      return }
  }

  // ---- behind the counter
  function crew() {
    let spilt = tray(day)
    const jobs = [], put = j => { let a = 0, b = jobs.length; while (a < b) { const c = (a + b) >> 1; if (jobs[c].at <= j.at) a = c + 1; else b = c } jobs.splice(a, 0, j) }
    const HOURS = [0, 3 * HOUR, 11 * HOUR, 19 * HOUR, DAY], home = { counter: [6.07, POST.counter, .34], cook: [4.3, -2.92, -.6], waitress: [1.43, -1.3, .12] }
    const hands = {}; for (const role of ['counter', 'cook', 'waitress']) hands[role] = ['night', 'day', 'evening', 'night'].map((shift, i) => ({ id: CREW[shift][role], role, i, segs: [], from: HOURS[i], to: HOURS[i + 1] }))
    const all = Object.values(hands).flat(), gapTime = { counter: 0, cook: 26 * SEC, waitress: 52 * SEC }
    for (const p of all) {
      const [x, z, yaw] = home[p.role]
      if (p.i === 0) { p.segs.push({ from: -120 * SEC, to: 100 * SEC, m: 'painted', x, z, yaw, dress: 'in' }); p.now = { x, z, t: 100 * SEC } }
      else { // in through the door, coat on the rail, and take over
        const by = p.from + gapTime[p.role], w = walk([...IN[['back', 'west', 'east'][(p.i + p.role.length) % 3]], ...toRail(RAIL[{ counter: 0, cook: 1, waitress: 3 }[p.role]])], 0, { pace: .88 }); let q = shifted(w, by - 100 * SEC - w.to); q = shifted(q, door(q.door, 'in') - q.door); const k = { counter: 0, cook: 1, waitress: 3 }[p.role]
        p.segs.push({ from: q.from, to: q.to, m: 'walk', walk: q, dress: 'out' }, { from: q.to, to: q.to + 4600, m: 'hang', x: RAIL[k][0], z: RAIL[k][1], yaw: PI, dress: 'swap' }); p.now = { x: RAIL[k][0], z: RAIL[k][1], t: q.to + 4600 }
        go(p, POST.apron[0] - k * .28, POST.apron[1] + k * .1, p.now.t, { pace: .8 }); rest(p, max(p.now.t + 5000, by), 'apron', .3) }
    }
    function go(p, x, z, at, o = {}) { // walk there, starting no earlier than `at`; behind the counter there is only one way round
      const n = p.now, d = hypot(x - n.x, z - n.z); if (d < .12) return
      const way = [[n.x, n.z], ...between(n, { x, z }), [x, z]]
      const w = walk(way, at, { pace: o.pace || (d < 1 ? .68 : .9), broad: .6 }); if (at > n.t) rest(p, at, o.idle || 'attend'); p.segs.push({ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'in', carry: o.carry }); p.now = { x, z, t: w.to } }
    // three parts to the floor: behind the counter, the open end by the coat rail, and the aisle
    function between(a, b) {
      const part = q => q.z < -2.2 && q.x > 2.75 ? 2 : q.z < -1.6 ? 1 : 0, A = part(a), B = part(b); if (A > B) return between(b, a).reverse(); if (A === B) return A === 0 && a.x > 4.6 !== b.x > 4.6 && Math.abs(a.x - b.x) > 1.5 ? [[4.4, -1.02]] : []
      return [...(A === 0 && a.x > 4.8 ? [[4.4, -1.02]] : []), ...(A === 0 && a.x > 3 ? [[2.8, -1.32]] : []), ...(B === 2 ? [POST.gap, [2.95, -2.8]] : [])]
    }
    function rest(p, to, m, yaw, more) { if (to <= p.now.t) return; const last = p.segs.at(-1); p.segs.push({ from: p.now.t, to, m, x: p.now.x, z: p.now.z, yaw: yaw ?? (last.yaw ?? (p.now.z < -3 ? PI : 0)), dress: 'in', ...more }); p.now.t = to }
    const dist = (p, x, z) => { const n = p.now, d = hypot(x - n.x, z - n.z); return d < .12 ? 0 : ((d + ((n.z < -2.2 && n.x > 2.75) !== (z < -2.2 && x > 2.75) ? 1.6 : 0)) / .64 + 1.2) * 1000 }
    // While nothing is wanted there is always something to be getting on with.
    const guestNear = (t, booth) => { const at = visits.filter(v => v.sat + MIN < t && v.leave - 40 * SEC > t && v.booth === booth); return at.length ? at[floor(luck('pal', floor(t / 9000)) * at.length)] : null }
    function idle(p, to, next) {
      for (let k = 0; k < 2500; k++) {
        const t = p.now.t, left = to - t; if (left < 6.5 * SEC) return
        const r = (...q) => luck(p.id, p.i, floor(t / 1000), ...q), u = r('what'), long = span(r('long'), 18, 64) * SEC; let x, z, yaw, m, more
        if (p.role === 'counter') { const v = guestNear(t, false); if (u < .3 && v) { x = min(6.85, max(4.64, SEATS[v.seats[0]].x + (r('side') < .5 ? -.32 : .32))); z = POST.counter + .02; yaw = 0; m = 'lean'; more = { with: v.guests[0].id } } else if (u < .48) { x = span(r('x'), 4.6, 6.9); z = POST.counter + .03; yaw = 0; m = 'wipe' } else if (u < .6) { x = span(r('x'), 4.7, 6.6); z = POST.counter; yaw = .2 * (r('y') - .5); m = 'gaze' } else if (u < .75) { x = 6.07; z = POST.counter; yaw = .34; m = 'polish' } else if (u < .88) { [x, z] = POST.urn; yaw = PI - .3; m = 'urn' } else { [x, z] = r('end') < .5 ? POST.shelf : [6.95, -3.12]; yaw = PI - .25; m = 'shelf' } }
        else if (p.role === 'cook') { if (u < .42) { [x, z] = POST.grill; yaw = PI - .7; m = 'grill' } else if (u < .72) { [x, z] = POST.chop; yaw = -.25; m = 'chop' } else if (u < .79) { [x, z] = POST.plate; yaw = -.5; m = 'hands' } else if (u < .9) { [x, z] = POST.plate; yaw = -.4; m = 'attend' } else { x = 3.3; z = -3.14; yaw = PI + .5; m = 'shelf' } }
        else { const v = guestNear(t, true), empty = ['a', 'b'].filter(c => free(c + 0, t - 5 * SEC, t + long + 25 * SEC)); if (turns.some(([a, b]) => t + long > a && t < b)) { [x, z] = POST.watch; yaw = Math.atan2(FLOOR[0] - x, FLOOR[1] - z); m = u < .8 ? 'gaze' : 'pad' } else if (u < .24 && v) { x = TABLE[v.table]; z = -1.3; yaw = 0; m = 'chat'; more = { with: v.guests[0].id } } else if (u < .5 && empty.length) { x = TABLE[empty[floor(r('e') * empty.length)]]; z = -1.24; yaw = 0; m = 'wipe-table' } else if (u < .7) { [x, z] = POST.end; yaw = .55; m = 'pad' } else if (u < .85) { [x, z] = POST.door; yaw = .15; m = 'gaze' } else if (tills.some(c => c.to > t - 4000 && c.from < t + dist(p, 6.46, -1.34) + long + 4000)) { [x, z] = POST.door; yaw = .15; m = 'gaze' } else { x = 6.46; z = -1.34; yaw = PI - .78; m = 'chat'; more = { with: 'dot' } } }
        const walkTime = dist(p, x, z), home2 = next ? hypot(x - next[0], z - next[1]) / .64 * 1000 + 1800 : 0; if (left < walkTime + home2 + 5 * SEC) { rest(p, to, 'attend', p.role === 'cook' ? -.4 : .1); return }
        go(p, x, z, t); rest(p, min(to - home2, p.now.t + long), m, yaw, more)
      }
    }
    // A job is a string of places and acts. mark(t) is told when an act begins.
    function work(p, at, steps) {
      const first = steps[0], due = max(p.now.t, at - dist(p, ...first.at)); idle(p, due, first.at)
      for (const s of steps) {
        if (s.carry === 'tray' && spilt !== null && p.now.t > spilt) { // over it goes; everyone looks round; she picks up what is left and starts again
          spilt = null; go(p, 2.34, -1.62, p.now.t, { carry: 'tray' }); noises.push({ t: p.now.t + 850, at: [2.34, -1.5, FLR + .5], share: .92, long: 3.4, smile: .6 }); rest(p, p.now.t + 12200, 'spill', .35); go(p, ...POST.pick, p.now.t, { carry: 'dishes' }); rest(p, p.now.t + 4600, 'reach', 1.5) }
        go(p, s.at[0], s.at[1], max(p.now.t, s === first ? due : 0), { carry: s.carry, food: s.more?.food }); if (s.not_before && s.not_before() > p.now.t) rest(p, s.not_before(), 'attend', s.yaw); const t = p.now.t; s.mark?.(t); rest(p, t + s.long, s.m, s.yaw, s.more) }
    }
    const on = (role, t) => hands[role].findLast(p => t >= p.from + gapTime[role] + (p.i ? 25 * SEC : 0)) || hands[role][0]
    for (const v of visits) {
      const who = v.booth ? 'waitress' : 'counter', S = v.serve = { order: v.sat + round(span(v.r('order'), 35, 80)) * SEC, orderLong: 4200 + 2300 * v.guests.length, drink: [], food: [], clear: [], on: v }, place = i => v.booth ? [TABLE[v.table] + (v.guests.length > 1 ? (SEATS[v.seats[i]].dir > 0 ? -.12 : .12) : -.08), -1.31] : [SEATS[v.seats[i]].x + .02, POST.counter + .04], seatOf = i => SEATS[v.seats[i]]
      if (v.fixed) { S.drink = v.guests.map((g, i) => S.order + (50 + i * 4) * SEC); S.food = v.guests.map((g, i) => S.order + (270 + i * 7) * SEC); S.clear = v.guests.map((g, i) => v.leave + (75 + 3 * i) * SEC) }
      const target = i => ({ seat: v.seats[i], with: v.guests[i].id })
      const drinks = at => ({ at, role: who, steps: v.guests.flatMap((g, i) => [...(i % 2 ? [] : [{ at: v.booth ? POST.pick : POST.urn, yaw: v.booth ? 1.5 : PI - .3, m: v.booth ? 'reach' : 'urn', long: 3200, carry: undefined, more: { got: v.booth ? 'tray' : undefined } }]), { at: place(i), yaw: 0, m: 'serve', long: 3000, carry: v.booth ? 'tray' : 'cups', more: { ...target(i), hold: v.drink === 'glass' ? 'glass' : 'cup' }, mark: t => { if (!v.fixed || Math.abs(t + 1700 - S.drink[i]) < 120 * SEC) S.drink[i] = t + 1700 } }]) })
      const meals = at => { const cooked = COOKED[v.food], passed = []; if (cooked) for (let i = 0; i < v.guests.length; i++) put({ at: at - 34 * SEC + i * 5000, role: 'cook', steps: [{ at: POST.grill, yaw: PI - .7, m: 'grill', long: 17 * SEC }, { at: v.booth ? POST.hand : POST.plate, yaw: v.booth ? -.9 : -.5, m: 'plate', long: 5200, more: { food: v.food, n: i % 2 }, mark: t => { passed[i] = t + 4300 } }] })
        put({ at: at + (cooked ? 1500 : 0), role: who, steps: v.guests.flatMap((g, i) => [...(i % 2 ? [] : [{ at: v.booth ? POST.pick : cooked ? POST.pass : [4.55, POST.counter], yaw: v.booth ? 1.5 : -.3, m: 'reach', long: 2700, more: { got: v.guests[i + 1] ? 'plates' : 'plate', food: v.food, pass: cooked && (v.booth ? 'hatch' : 'pass') }, not_before: () => max(passed[i] || 0, passed[i + 1] || 0), mark: t => { for (const k of [i, i + 1]) if (cooked && passed[k] && k < v.guests.length) items.push({ thing: v.food, at: v.booth ? 'hatch' : 'pass', n: k % 2, from: passed[k], to: max(passed[k], t + 1200) }) } }]), { at: place(i), yaw: 0, m: 'serve', long: 3100, carry: v.guests[i + 1] && !(i % 2) ? 'plates' : 'plate', more: { ...target(i), hold: v.food, food: v.food }, mark: t => { if (!v.fixed || Math.abs(t + 1700 - S.food[i]) < 120 * SEC) S.food[i] = t + 1700 } }]) }) }
      put({ at: S.order, role: who, steps: [{ at: place(0), yaw: 0, m: 'take', long: S.orderLong, more: { with: v.guests[0].id }, mark: t => {
        if (!v.fixed) S.order = t; put(drinks(v.fixed ? S.drink[0] - 9 * SEC : t + S.orderLong + 22 * SEC)); const cook = COOKED[v.food] ? span(v.r('cook'), 130, 250) : 75; meals(v.fixed ? S.food[0] - 7 * SEC : t + S.orderLong + cook * SEC)
        for (let k = 0, a = t + (cook + 240) * SEC; a < v.leave - 3 * MIN && k < 4; k++, a += span(v.r('more', k), 8, 15) * MIN) if (v.drink === 'cup') put({ at: a, role: who, soft: 1, steps: [{ at: place(0), yaw: .1, m: 'pour', long: 4600, more: target(0) }] }) } }] })
      put({ at: v.leave + 40 * SEC, role: who, steps: [...v.guests.map((g, i) => ({ at: place(i), yaw: 0, m: 'clear', long: 2500, more: { ...target(i), food: v.food }, mark: t => { if (!v.fixed || Math.abs(t + 1250 - S.clear[i]) < 120 * SEC) S.clear[i] = t + 1250 } })), { at: v.booth ? POST.pick : POST.wash, yaw: v.booth ? 1.4 : PI, m: v.booth ? 'reach' : 'wash', long: 5200, carry: 'dishes' }] })
    }
    // when the current fails: candles for the counter and the tables, and out with them once the lamps have been back a while
    if (dark) { const spots = { counter: [[4.5, POST.counter + .02, 4.5, COUNTER_Y, -2.16], [6.42, POST.counter + .02, 6.42, COUNTER_Y, -2.2]], waitress: [[TABLE.b, -1.31, TABLE.b, TABLE_Y, -.36], [TABLE.a, -1.31, TABLE.a, TABLE_Y, -.36]] }
      for (const [role, list] of Object.entries(spots)) { const lit = list.map(() => null); put({ at: dark.from + (role === 'counter' ? 8 : 15) * SEC, role, unless: t => t > dark.to - 8 * SEC, steps: list.map(([x, z, ...spot], i) => ({ at: [x, z], yaw: 0, m: 'light', long: 5200, more: { spot }, mark: t => { items.push(lit[i] = { thing: 'candle', x: spot[0], y: spot[1], z: spot[2], from: t + 3200, to: 1e12 }) } })) })
        put({ at: dark.to + (role === 'counter' ? 40 : 55) * SEC, role, unless: () => !lit.some(Boolean), steps: list.map(([x, z, ...spot], i) => ({ at: [x, z], yaw: 0, m: 'snuff', long: 2200, more: { spot }, mark: t => { if (lit[i]) lit[i].to = t + 1100 } })) }) }
      noises.push({ t: dark.from + 100, up: 1, share: 1, long: 3.6, smile: 0 }, { t: dark.to + 1200, up: 1, share: 1, long: 3, smile: 1 }) }
    // work through the day in order of the clock
    const close = p => { const [x, z, yaw] = home[p.role]; if (p.i === 3) { const t = DAY - 100 * SEC; idle(p, t - 9 * SEC, [x, z]); go(p, x, z, max(p.now.t, t - 8 * SEC)); rest(p, DAY + 120 * SEC, 'painted', yaw); return }
      const t = max(p.now.t, p.to + gapTime[p.role] + 9 * SEC); idle(p, t); const k = { counter: 0, cook: 1, waitress: 3 }[p.role], hook = RAIL[(k + 2) % 4]; go(p, hook[0], hook[1], p.now.t, { pace: .8 }); p.segs.push({ from: p.now.t, to: p.now.t += 4600, m: 'coat', x: hook[0], z: hook[1], yaw: PI - .9, dress: 'swap' })
      const w = walk([...aisle(hook), ...OUT[['west', 'east', 'back'][(p.i + p.role.length) % 3]]], p.now.t, { pace: .82 }), d = door(w.door, 'out'), q = shifted(w, d - w.door); if (d > w.door) rest(p, q.from, 'apron', PI / 2, { dress: 'out' }); p.segs.push({ from: q.from, to: q.to, m: 'walk', walk: q, dress: 'out' }); p.done = 1 }
    for (let guard = 0; jobs.length && guard < 9000; guard++) {
      const j = jobs.shift(), p = on(j.role, max(j.at, 0)); if (j.at < 105 * SEC || j.at > DAY - 125 * SEC) { if (j.at < 105 * SEC) for (const s of j.steps) s.mark?.(j.at); continue }
      if (j.role === 'waitress' && j.steps.some(s => s.at[0] < 2.3)) { const t = max(p.now.t, j.at), held = turns.find(([a, b]) => t > a - 40 * SEC && t < b); if (held) { j.at = held[1] + 2 * SEC; put(j); continue } } // nobody is served at the end table while two are dancing behind it
      const was = hands[j.role][p.i - 1]; if (was && !was.done) close(was)
      if (j.soft && p.now.t > j.at + 90 * SEC || j.unless?.(max(p.now.t, j.at))) continue
      if (p.i === 3 && max(p.now.t, j.at) > DAY - 145 * SEC) { for (const s of j.steps) s.mark?.(max(p.now.t, j.at)); continue }
      work(p, j.at, j.steps)
    }
    for (const p of all) { if (!p.done && p.i < 3) close(p); else if (p.i === 3) close(p) }
    for (const p of all) lives.push({ id: p.id, segs: p.segs, crew: p.role })
    till_()
    // Dot keeps her own hours. She takes the money, does the books, and goes round to see who is in.
    function till_() {
      const X = POST.till[0], Z = POST.till[1]
      const stints = [...before.dot.map(([a, b]) => [a - 24, b - 24, before]), ...today.dot.map(([a, b]) => [a, b, today])].filter(([a, b]) => b > -.02 && a < 24.02)
      for (const [a, b] of stints) {
        const p = { id: 'dot', role: 'dot', segs: [], i: 9 }, round_ = [[X, Z], [8.12, -2.3], [8.1, -1.35]], w = walk([...IN.back, [7.25, -.8], [8.05, -1.3], [8.12, -2.3], [X, Z]], 0, { pace: .7 }); let q = shifted(w, a * HOUR - w.to); const seed = dice('dot at the till/' + round(((a + 48) % 24) * 1000) + '/' + (a < 0 ? day - 1 : day))
        if (a * HOUR > 0) q = shifted(q, door(q.door, 'in') - q.door)
        p.segs.push({ from: q.from, to: q.to, m: 'walk', walk: q, dress: 'out' }); let t = q.to; const end = b * HOUR, mine = tills.filter(c => c.from > t - 3000 && c.to < end + 60 * SEC).sort((x, y) => x.from - y.from)
        const hold_ = (to, m, yaw, more) => { if (to > t + 100) { p.segs.push({ from: t, to, m, x: X, z: Z, yaw, dress: 'in', ...more }); t = to } }
        for (let k = 0, n = 0; n < 9000 && t < end; n++) {
          while (mine[k] && mine[k].from < t - 1500) k++
          const next = mine[k] && mine[k].from < end ? mine[k].from - 900 : end; if (next - t < 1200) { if (next === end) break; const c = mine[k]; hold_(c.to + 1500, 'change', c.spot === TILL ? -.42 : .05, { spot: c.spot, how: c.how }); k++; continue }
          const slot = floor((t + 150) / (27 * SEC)), u = floor(seed('d', ((slot + (a < 0 ? DAY / 27e3 : 0)) | 0)) * 6), stop = min(next, (slot + 1) * 27 * SEC); hold_(next - stop < 4000 ? next : stop, ['count', 'books', 'attend', 'polish', 'books', 'lean'][u], [.35, .1, .5, .3, -.1, .2][u])
        }
        const o2 = walk([[X, Z], [8.12, -2.3], [8.05, -1.3], [7.25, -.8], ...OUT.back], t, { pace: .7 }); const dd = b * HOUR < DAY ? door(o2.door, 'out') : o2.door; const o3 = shifted(o2, dd - o2.door); if (dd > o2.door) hold_(t + dd - o2.door, 'attend', .5); p.segs.push({ from: o3.from, to: o3.to, m: 'walk', walk: o3, dress: 'out' }); lives.push({ id: 'dot', segs: p.segs })
      }
    }
  }

  // ---- the street's own regulars by day and evening
  function street() {
    // the cabbie waits by his cab, and gets in when there is a fare
    const drives = trips.filter(q => !q.tea).sort((a, b) => a.from - b.from), mine = visits.filter(v => v.guests[0].id === 'cabbie').map(v => [v.guests[0].t.segs[0].from, v.guests[0].t.segs.at(-1).to]), DOOR = avenue(4.25, 4.2)
    for (const [a, b] of rank) { let t = max(a, -MIN), from = a > 0 ? DOOR : null; const stops = [...mine.map(([c, d]) => [c, d, 0]), ...drives.map(q => [q.from - (q.stall || 0), q.to, 1, q.stall]), [b, b, 1]].filter(q => q[0] >= a && q[0] <= b).sort((p, q) => p[0] - q[0])
      for (const [c, d, drive, dud] of stops) { const segs = [], step = (m, long) => { segs.push({ from: t, to: t + long, m, x: from[0], z: from[1], x1: RANK[0], z1: RANK[1], yaw: -.76, dress: 'out', cab: 1 }); t += long }; if (from) step('alight', 2600); const end = drive ? c - 4200 : c; if (end > t) { segs.push({ from: t, to: end, m: 'leaning', x: RANK[0], z: RANK[1], yaw: -.76, dress: 'out' }); t = end; if (drive && c < DAY) segs.push({ from: t, to: t + 2600, m: 'board', x: RANK[0], z: RANK[1], x1: DOOR[0], z1: DOOR[1], yaw: 1.9, dress: 'out', cab: 1 }) } if (dud) { // out again, up with the bonnet, and then put his shoulder to it
        const F = beside(0, 2.95, .1), P = beside(0, .75, 1.22), w1 = walk([RANK, beside(0, 2.9, 1.3), F], c + 11800, { pace: .9 }), w2 = walk([F, beside(0, 2.9, 1.35), P], c + 31500, { pace: .9 }), go = c + dud, look = HEAD + PI
        segs.push({ from: t, to: c + 9200, m: 'gone' }, { from: c + 9200, to: c + 11800, m: 'alight', x: DOOR[0], z: DOOR[1], x1: RANK[0], z1: RANK[1], yaw: -.76, dress: 'out', cab: 1 }, { from: w1.from, to: w1.to, m: 'walk', walk: w1, dress: 'out' }, { from: w1.to, to: w2.from, m: 'bonnet', x: F[0], z: F[1], yaw: look, dress: 'out' }, { from: w2.from, to: w2.to, m: 'walk', walk: w2, dress: 'out' }, { from: w2.to, to: go, m: 'attend', x: P[0], z: P[1], yaw: HEAD, dress: 'out' }, { from: go, to: go + 13000, m: 'push', side: 1, x: P[0], z: P[1], yaw: HEAD, dress: 'out', cab: 1, turns: t => { const [x, z] = beside(shoved(t - go), .75, 1.22); return { x, z, yaw: HEAD } } }) }
        if (segs.length) lives.push({ id: 'cabbie', segs, by: 'cab' }); from = drive ? DOOR : null; t = drive ? d + 5000 : d } }
    const seg = (w, more) => ({ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', ...more })
    // the evening edition
    if (wd !== 0) { const a = 12.1 * HOUR + luck('evening', 'a') * 8 * MIN, b = 14.9 * HOUR + luck('evening', 'b') * 14 * MIN, w = walk([[-1.3, .88], [1.4, .86], [2.3, 1.05], [2.3, 1.3]], a, { pace: .62 }), w2 = walk([[2.3, 1.3], [2.2, .9], [1.2, .5], [-1.3, .42]], b, { pace: .62 }); if (!busy('seller', a - MIN, w2.to)) { lives.push({ id: 'seller', segs: [seg(w), { from: w.to, to: b, m: 'selling', x: 2.3, z: 1.3, yaw: .1, dress: 'out' }, seg(w2)] }); items.push({ thing: 'papers', from: w.to - 6000, to: b, a: w.to, b }) } }
    // the officer on the beat, once an hour, one way and then the other
    for (let h = 1; h < 23.4; h++) { const id = h > 2 && h < 15 ? 'pagan' : 'policeman', t = (h + .08 + .42 * luck('beat', h)) * HOUR, dir = (h + day) % 2 ? 'west-east' : 'east-west', way = PAST[dir], stop = luck('beat', h, 'stop') < .7; if (busy(id, t - 2 * MIN, t + 3 * MIN)) continue
      if (!stop) { lives.push({ id, segs: [seg(walk(way, t, { pace: .64 }), { carry: 'stick' })] }); continue }
      const x = 3.6 + 1.7 * luck('beat', h, 'x'), mid = [x, .82], i = way.findIndex((q, k) => k && (way[k - 1][0] - x) * (q[0] - x) <= 0), w = walk([...way.slice(0, i), mid], t, { pace: .64 }), b = w.to + span(luck('beat', h, 'long'), 14, 48) * SEC; lives.push({ id, segs: [seg(w, { carry: 'stick' }), { from: w.to, to: b, m: 'look-in', x, z: .82, yaw: PI + .35, dress: 'out' }, seg(walk([mid, ...way.slice(i)], b, { pace: .64 }), { carry: 'stick' })] }) }
    // the neighbours upstairs
    const window = (id, x, spans) => { for (const [a, b] of spans) if (b > a) lives.push({ id, segs: [{ from: a, to: b, m: 'window', x, z: -12.2, yaw: 0, dress: 'in', up: 1 }], indoors: 1 }) }
    const w = (k, h, long) => { const a = h * HOUR + (luck('sill', k) - .5) * 36 * MIN; return luck('sill', k, 'c') < .8 ? [a, a + long * (.6 + .8 * luck('sill', k, 'l')) * MIN] : [0, 0] }
    const small_ = (rec, o, id) => rec.sill.includes(id) ? [o - 19 * MIN, o + 14 * MIN] : [0, 0]
    window('upstairswoman', .32, [small_(before, 0, 'upstairswoman'), w('w1', 3.2, 16), w('w2', 8.3, 14), w('w3', 14.4, 24), w('w4', 18.7, 30), small_(today, DAY, 'upstairswoman')]); window('upstairsman', 12.21, [small_(before, 0, 'upstairsman'), w('m1', 2.4, 12), w('m2', 13.6, 26), w('m3', 16.9, 34), w('m4', 20.6, 25), small_(today, DAY, 'upstairsman')])
  }
}
