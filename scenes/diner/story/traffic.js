// Buses under the railway, and vans at the kerb. Each is worked out for the whole day; who gets off, gets on or carries what follows from that.
import { dice } from '../../../jam/people.js'
import { walk, avenue } from './walk.js'
import { OUT, PAST } from './places.js'
import { snowing } from './sky.js'
const luck = dice('buses and vans'), HOUR = 36e5, MIN = 6e4, SEC = 1000, DAY = 864e5, { floor, PI, round, min, max } = Math

// ---- the crosstown bus: every quarter of an hour by day, seldom at night. It draws up beyond the cab rank, on the avenue's near side.
export const STOP = 14.5, LANE = 1.05, COMES = 8.4 // seconds from entering the picture to standing still
export function buses(day, clear) { // clear(a, b): is the avenue free of our own cab then?
  const out = []; for (let n = 0; n < 96; n++) { const h = n / 4, night = h < 1.6 || h > 20.4; if (night && n % 4 !== 2 || h > 23.4) continue
    const at = round((h + .03 + .13 * luck(day, n, 'late') + (snowing(day * DAY + h * HOUR) ? .06 : 0)) * HOUR), stays = round((13 + 13 * luck(day, n, 'stays')) * SEC); if (clear(at - 3 * SEC, at + COMES * SEC + stays + 14 * SEC)) out.push({ n, at, stop: at + COMES * SEC, go: at + COMES * SEC + stays }) }
  return out
}
// Where the bus is along the avenue at ms: in at the left of the picture, slowing to the stop, and away into the distance.
export function busAt(b, ms) { const s = (ms - b.at) / 1000, g = (ms - b.go) / 1000; if (s < 0 || g > 30) return null; if (g > 0) return STOP + (g < 9 ? .5 * g * g : 40.5 + 9 * (g - 9)); const V = 6.8, B = COMES - 2.6; return s < 2.6 ? STOP - V * B / 2 - V * (2.6 - s) : STOP - V / B / 2 * max(0, COMES - s) ** 2 }

const DOOR = avenue(2.0, STOP + 3.9), KERB = avenue(3.35, STOP + 4.1), CORNER = [avenue(5.0, 12.4), [12.1, -2.6], [11.4, -1.2], [10.1, 1.35], [8.3, 1.6]]
const HOME = [...CORNER, [3.8, 1.6], [2.9, .87], [-1.3, .88]], NORTH = [avenue(5.2, 23), avenue(6.3, 31), avenue(6.1, 58), avenue(8.1, 59)]
const WHO = h => h < 2.5 || h > 20 ? ['worker', 'worker', 'evening-woman'] : h < 5 || h > 12.5 && h < 15 ? ['clerk', 'typist', 'worker', 'typist', 'clerk'] : h < 11 ? ['shopper', 'elder', 'shopper', 'worker', 'typist'] : h < 12.5 ? ['youth', 'shopper', 'youth', 'elder'] : ['evening-man', 'evening-woman', 'theatre-woman', 'worker', 'clerk']
export function riders(day, bus) {
  const out = [], h = bus.at / HOUR, kinds = WHO(h), rush = h > 2.6 && h < 5 || h > 12.6 && h < 15.2, off = floor(luck(day, bus.n, 'off') * (rush ? 4 : 2.6)), on = floor(luck(day, bus.n, 'on') * (rush ? 3.2 : 2.3)), look = (id, k) => `${kinds[floor(luck(id, 'kind') * kinds.length)]}:${id}#${bus.n * 3 + k}`
  for (let k = 0; k < min(off, 3); k++) { const id = `bus${day}.${bus.n}.${k}`, t = bus.stop + 1600 + k * 2300, w = walk([KERB, ...(luck(id, 'way') < .55 ? HOME : NORTH)], t + 1900, { pace: 1.2 + .25 * luck(id, 'pace') }); out.push({ id, look: look(id, k), segs: [{ from: t, to: w.from, m: 'alight', x: DOOR[0], z: DOOR[1], x1: KERB[0], z1: KERB[1], yaw: -.7, dress: 'out', cab: 1 }, { from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', out: true }] }) }
  for (let k = 0; k < on; k++) { const id = `stop${day}.${bus.n}.${k}`, spot = avenue(3.7 + .5 * k, STOP + 5 + .75 * k), way = luck(id, 'way') < .5 ? [[-1.3, .42], [2.8, .44], [3.6, .84], [6.2, 1.34], ...CORNER.slice(1, 4).reverse(), CORNER[0], spot] : [...NORTH].reverse().concat([spot]), probe = walk(way, 0, { pace: 1.25 }), here = bus.at - (.4 + 2.6 * luck(id, 'early')) * MIN, w = walk(way, round(here - probe.to), { pace: 1.25 }), up = bus.stop + 1600 + off * 2300 + k * 2200, w2 = walk([spot, KERB], min(up, bus.go - 3600 - (on - k) * 900), { pace: 1 }); if (w2.from < w.to + 3000 || w.from < 0) continue
    out.push({ id, look: look(id, k + 3), segs: [{ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', in: true }, { from: w.to, to: w2.from, m: 'waitfor', x: spot[0], z: spot[1], yaw: -2.6 + .8 * luck(id, 'turned'), dress: 'out' }, { from: w2.from, to: w2.to, m: 'walk', walk: w2, dress: 'out' }, { from: w2.to, to: w2.to + 1800, m: 'board', x: KERB[0], z: KERB[1], x1: DOOR[0], z1: DOOR[1], yaw: 2.4, dress: 'out', cab: 1 }] }) }
  return out
}

// ---- vans. Bread every morning but Sunday, greens three or four times a week. The man brings it in himself, and has a word at the counter.
export function vans(day, wd) {
  const out = [], add = (kind, h) => out.push({ kind, from: round(h * HOUR) })
  if (wd !== 0) add('bread', 4.72 + .4 * luck(day, 'bread')); if (wd === 1 || wd === 3 || wd === 5 || wd === 6 && luck(day, 'saturday') < .6) add('greens', 6.7 + .9 * luck(day, 'greens'))
  return out
}
const BACK = [5.86, 3.95]
export function delivery(v, day, door) { // his whole errand; sets when the van's doors stand open and when it goes
  const bread = v.kind === 'bread', segs = [], end = () => segs.at(-1).to, L = k => luck(day, v.kind, k), full = bread ? 'loaves' : 'veg', add = (m, long, more) => segs.push({ from: end(), to: end() + round(long), m, dress: 'out', ...more }), foot = (way, more, o) => { const w = walk(way, end(), { pace: 1.15, ...o }); segs.push({ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', ...more }) }
  const through = (way, which, more) => { const w = walk(way, end(), { pace: 1.1 }), d = door(w.door, which), by = max(0, d - w.door); segs.at(-1).to += by; foot(way, more, { pace: 1.1 }) }
  const t0 = v.from + 7600; segs.push({ from: t0, to: t0 + 1700, m: 'alight', x: 9.6, z: 5.6, x1: 8.8, z1: 6.0, yaw: -PI / 2, dress: 'out', cab: 1, in: true }); foot([[8.8, 6.0], [6.4, 6.0], [5.75, 5.1], BACK]); const at = { x: BACK[0], z: BACK[1], yaw: PI / 2 }; v.open = end() + 500; v.gone = []; add('doors', 1900, at)
  const loads = bread ? 2 : 1 + (L('two') < .6 ? 1 : 0); for (let k = 0; k < loads; k++) { const last = k === loads - 1; v.gone[4 - k] = end() + 1500; add('load', 3000, { ...at, take: full }); through([BACK, [5.5, 3.3], [5.75, 2.2], [6.6, 1.55], 'up', [6.75, -.94], [4.4, -1.1], [2.75, -1.75]], 'in', { carry: full }); add('hand', 2600, { x: 2.75, z: -1.75, yaw: 1.2, carry: full, until: 1500 }); if (last) { add('word', (9 + 22 * L('word')) * SEC, { x: 2.75, z: -1.75, yaw: 1.5 }); add('load', 2400, { x: 2.75, z: -1.75, yaw: 1.2, take: 'crate-empty' }) }
    through([[2.75, -1.75], [4.4, -1.0], [6.75, -.75], 'down', [6.5, 1.6], [5.75, 2.2], [5.5, 3.3], BACK], 'out', { carry: last ? 'crate-empty' : undefined }) }
  v.props = [segs.find(s => s.walk?.door).from, segs.findLast(s => s.walk?.door).to]; v.back = end() + 1200; add('load', 2400, { ...at, put: 'crate-empty' }); v.shut = end() + 300; add('doors', 1900, { ...at, shut: 1 }); foot([BACK, [5.75, 5.1], [6.4, 6.0], [8.8, 6.0]]); add('board', 1800, { x: 8.8, z: 6.0, x1: 9.6, z1: 5.6, yaw: PI / 2, cab: 1, out: true }); v.to = end() + 2600
  return { id: bread ? 'baker' : 'greengrocer', segs }
}
