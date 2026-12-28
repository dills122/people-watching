// People going by and the traffic. Nobody here is stored: each minute of the clock sends its own people out, and they follow from the seed.
import { dice } from '../../../jam/people.js'
import { walk, fromWorld } from './walk.js'
import { PAST, AFAR } from './places.js'
import { BUSY } from './people.js'
import { snowing, lying, shopping } from './sky.js'
import { busAt } from './traffic.js'
const DAY = 864e5, HOUR = 36e5, MIN = 6e4, luck = dice('passers-by'), slots = new Map(), { floor, PI } = Math
const near = Object.keys(PAST), far = Object.keys(AFAR)
const KINDS = h => h < 2.5 ? ['worker', 'worker', 'worker', 'clerk'] : h < 5 ? ['clerk', 'clerk', 'typist', 'typist', 'worker', 'worker', 'shopper'] : h < 11 ? ['shopper', 'shopper', 'elder', 'mother', 'worker', 'clerk', 'typist'] : h < 12.4 ? ['youth', 'youth', 'child', 'mother', 'shopper', 'elder'] : h < 15 ? ['clerk', 'clerk', 'typist', 'typist', 'worker', 'shopper'] : h < 16.5 ? ['evening-man', 'evening-woman', 'theatre-man', 'theatre-woman', 'clerk'] : h < 18.4 ? ['evening-man', 'evening-woman', 'worker'] : h < 20 ? ['theatre-man', 'theatre-woman', 'evening-man', 'evening-woman'] : ['evening-man', 'evening-woman', 'worker', 'worker']

function minute(n, weekday, wet, sellerAt) {
  if (slots.has(n)) return slots.get(n)
  const out = [], t0 = n * MIN, dressed = n * 7, h = (t0 % DAY) / HOUR, here = BUSY[floor(h)], next = BUSY[min(23, floor(h) + 1)], u = h % 1, rate = k => (k === 2 ? 1.3 : 1) * (here[k] + (next[k] - here[k]) * u) * (weekday === 0 ? .55 : weekday === 6 ? .85 : 1) * (wet ? .75 : 1) * (snowing(t0) ? .6 : 1), many = (k, key) => floor(rate(k)) + (luck(n, key) < rate(k) % 1 ? 1 : 0), kinds = KINDS(h)
  // There are lights at both corners, so people come by in bunches, and in between the pavement is clear and the window can be seen.
  const green = .16 * luck(n, 'light')
  const send = (id, way, kind, start, o = {}) => {
    const tall = kind === 'child' ? .7 : kind === 'youth' ? .95 : 1, pace = (kind === 'elder' ? .92 : kind === 'mother' || kind === 'child' ? 1.1 : o.pace), carry = luck(id, 'umbrella') < (wet ? .7 : snowing(t0) ? .2 : 0) ? 'umbrella' : shopping(floor(t0 / DAY)) && kind !== 'child' && kind !== 'youth' && luck(id, 'gift') < .28 ? (kind === 'worker' || kind === 'clerk') && luck(id, 'gift') < .009 ? 'tree' : 'parcels' : kind === 'clerk' && luck(id, 'case') < .5 ? 'brief' : kind === 'worker' && luck(id, 'pail') < .45 ? 'pail' : (kind === 'shopper' || kind === 'mother') && luck(id, 'bag') < .6 ? 'bag' : kind === 'youth' ? 'satchel' : undefined
    const segs = [], sold = sellerAt?.(start + 9000), wants = sold && !o.pair && start - t0 > 9e3 && start - t0 < 47e3 && !out.some(p => p.segs[1]?.m === 'buy') && way[0][0] < 0 && way[1][1] > .8 && luck(id, 'paper') < .3
    if (wants) { const w = walk([way[0], [1.9, .88], [2.42, .74]], start, { pace, tall }), long = 4300 + 2500 * luck(id, 'change'), w2 = walk([[2.42, .74], [3.1, .95], ...way.slice(2)], w.to + long, { pace, tall }); segs.push({ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', carry }, { from: w.to, to: w2.from, m: 'buy', x: 2.42, z: .74, yaw: -.2, dress: 'out' }, { from: w2.from, to: w2.to, m: 'walk', walk: w2, dress: 'out', carry: carry === 'umbrella' ? carry : 'paper' }) }
    else { const w = walk(way, start, { pace, tall }); segs.push({ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', carry, party: o.pair }) }
    segs[0].in = true; segs.at(-1).out = true; out.push({ id, look: `${kind}:${id}#${dressed + out.length}`, segs, from: segs[0].from, to: segs.at(-1).to, tall })
  }
  for (let i = 0; i < many(2, 'near'); i++) {
    const id = `w${n}.${i}`, way = PAST[near[floor(luck(id, 'way') ** 1.25 * near.length)]], start = t0 + floor((green + .5 * luck(id, 'start')) * MIN), kind = kinds[floor(luck(id, 'kind') * kinds.length)], pace = 1.18 + .32 * luck(id, 'pace'), two = luck(id, 'pair'), straight = !way.some(p => p[1] < -1)
    if (straight && (kind === 'mother' || two < .3)) { const d = way[0][0] < 0 ? -.41 : .42, other = way.map(([x, z]) => [x, z + d]), mate = kind === 'mother' ? 'child' : { clerk: 'typist', typist: 'typist', 'evening-man': 'evening-woman', 'evening-woman': 'evening-man', 'theatre-man': 'theatre-woman', 'theatre-woman': 'theatre-man', worker: 'worker', youth: 'youth', child: 'youth', elder: 'elder', shopper: 'shopper' }[kind], p = kind === 'elder' ? .92 : 1.1; send(id, way, kind, start, { pace: p, pair: id }); send(id + 'b', other, mate, start + 130, { pace: p, pair: id }); const a = out.at(-2), b = out.at(-1); if (mate === 'child') { const w = walk(other, start + 130, { pace: 1.1, tall: .7 }); b.segs = [{ ...b.segs[0], in: true, out: true, walk: w, from: w.from, to: w.to }]; b.to = w.to } }
    else send(id, way, kind === 'mother' ? 'shopper' : kind, start, { pace })
  }
  for (let i = 0; i < many(3, 'far'); i++) { const id = `f${n}.${i}`; send(id, AFAR[far[floor(luck(id, 'way') * far.length)]], kinds[floor(luck(id, 'kind') * kinds.length)], t0 + floor(luck(id, 'start') * MIN), { pace: 1.1 + .4 * luck(id, 'pace') }) }
  slots.set(n, out); if (slots.size > 400) slots.delete(slots.keys().next().value)
  return out
}
const { min } = Math
// People who stop a while outside: a smoke against the wall, the paper, somebody late, two friends at the kerb. Each spot takes one party at a time.
// Under the window there is room for one lot at a time (`turn`: which of every so many turns); the talkers keep to the corner by the steps, out of everybody's light.
const SPOTS = [{ at: [5.35, .28], yaw: -.2, does: ['smoking', 'readup', 'waitfor', 'meet'], turn: [0, 3] }, { at: [3.6, .28], yaw: .15, does: ['readup', 'waitfor', 'smoking'], turn: [1, 3] }, { at: [8.3, .5], yaw: .25, does: ['waitfor', 'meet', 'smoking'] }, { at: [9.02, -.3], yaw: -.75, does: ['chat'] }], TURNS = 4.6 * MIN, stops = new Map()
const EDGES = { east: [[[-1.3, .88], [2.9, .87]], [[2.8, .44], [-1.3, .42]]], west: [[[10.9, 1.24], [8.9, 1.24]], [[8.6, 1.6], [10.9, 1.62]]] }
function stop(n, k, weekday, wet) {
  const key = k + '.' + n; if (stops.has(key)) return stops.get(key); const out = [], spot = SPOTS[k], id = `l${key}`, t0 = n * TURNS, h = (t0 % DAY) / HOUR, busy = BUSY[floor(h)][2]
  const dayOff = weekday === 0 || weekday === 6, odds = Math.min(.8, .12 + busy * .115) * (dayOff ? .8 : 1) * (wet ? .35 : 1) * (snowing(t0) ? .35 : 1) * (h < .7 || h > 22.6 ? 0 : 1)
  if (luck(key, 'come') < odds && (!spot.turn || n % spot.turn[1] === spot.turn[0])) {
    if (wet && spot.does[0] === 'chat') { stops.set(key, out); return out }
    const does = spot.does[floor(luck(key, 'does') * spot.does.length)], kinds = KINDS(h).filter(q => q !== 'mother' && q !== 'child'), kind = kinds[floor(luck(key, 'kind') * kinds.length)], mate = kinds[floor(luck(key, 'mate') * kinds.length)], [x, z] = [spot.at[0] + (luck(key, 'stands') - .5) * (does === 'chat' ? .34 : spot.at[0] > 7 ? .16 : .55), spot.at[1]], side = luck(key, 'side') < .5 ? 'east' : 'west', away = luck(key, 'away') < .5 ? 'east' : 'west'
    const tall = q => q === 'youth' ? .95 : 1, pace = 1.15 + .2 * luck(key, 'pace'), leave = t0 + TURNS - 32e3 - 45e3 * luck(key, 'leave')
    const life = (who, look, spotAt, from, start, m, yaw, to, off, more = {}) => { const w = walk([...EDGES[from][0], ...(x > 7 && from === 'east' ? [[8.2, 1.45]] : []), spotAt], start, { pace, tall: tall(look) }), v = walk([spotAt, ...(x > 7 && to === 'east' ? [[8.1, 1.35]] : []), ...EDGES[to][1].map(([a, b]) => [a, b + off])], leave + (more.lag || 0), { pace, tall: tall(look) }), stand = (a, b, act, party) => ({ from: a, to: b, m: act, x: spotAt[0], z: spotAt[1], yaw, dress: 'out', party })
      const middle = more.met ? [stand(w.to, more.met, m), stand(more.met, v.from, 'chat', id)] : [stand(w.to, v.from, m, m === 'chat' ? id : undefined)]
      const segs = [{ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', carry: m === 'readup' ? 'paper' : undefined, party: more.pair, in: true }, ...middle, { from: v.from, to: v.to, m: 'walk', walk: v, dress: 'out', carry: m === 'readup' ? 'paper' : undefined, party: more.together, out: true }]; if (v.from > w.to + 4000) out.push({ id: who, look: `${look}:${who}#${n * 3 + k * 2 + out.length}`, segs, from: w.from, to: v.to, tall: tall(look) }) }
    const start = t0 + 25e3 * luck(key, 'start')
    if (does === 'chat') { const same = luck(key, 'together') < .6, w0 = [x, z], w1 = spot.at[0] > 8.6 ? [x - .3, z - .66] : [x - .72, z - .06]; life(id, kind, w0, side, start, 'chat', spot.yaw, away, 0, { pair: same ? id : undefined }); life(id + 'b', mate, w1, same ? side : side === 'east' ? 'west' : 'east', start + (same ? 700 : 9000), 'chat', spot.at[0] > 8.6 ? .5 : -spot.yaw, away === 'east' ? 'west' : 'east', 0, { lag: 900 }) }
    else if (does === 'meet') { const other = side === 'east' ? 'west' : 'east', w1 = x > 7 ? [x + .55, z + .5] : [x - .62, z + .42], probe = walk([...EDGES[other][0], ...(x > 7 && other === 'east' ? [[8.2, 1.45]] : []), w1], 0, { pace, tall: tall(mate) }), met = leave - 9e3 - 9e3 * luck(key, 'hello'); life(id, kind, [x, z], side, start, 'waitfor', spot.yaw, away, 0, { met, together: id }); life(id + 'b', mate, w1, other, met - probe.to, 'chat', Math.atan2(x - w1[0], z - w1[1]) * .7, away, away === 'east' ? .42 : -.42, { together: id, lag: 250 }) }
    else life(id, kind, [x, z], side, start, does, spot.yaw, away, 0)
  }
  stops.set(key, out); if (stops.size > 400) stops.delete(stops.keys().next().value); return out
}
// t: ms since the story began. Everyone out walking at that instant.
export function passers(t, weekday, wetAt, sellerAt) { const out = [], n = floor(t / MIN); { const m = floor(t / TURNS); for (const q of m ? [m - 1, m] : [m]) for (let k = 0; k < SPOTS.length; k++) for (const p of stop(q, k, (weekday + (floor(q * TURNS / DAY) - floor(t / DAY)) + 7) % 7, wetAt(q * TURNS))) if (t >= p.from && t < p.to) out.push(p) } for (let k = Math.max(0, n - 2); k <= n; k++) { const day = floor(k / 1440); for (const p of minute(k, (weekday + (day - floor(t / DAY)) + 7) % 7, wetAt(k * MIN), at => sellerAt(at))) if (t >= p.from && t < p.to) out.push(p) } return out }

// The cab at the rank: where it is once it has rolled d metres from its place, out towards us and round to the left; and a spot beside it, so far along and so far out from its middle, in the diner's measure.
export const cabRoll = d => ({ x: -6.86 - .45 * d * min(1, d / 9), y: 0, z: 17.4 - d, yaw: PI - .25 + .35 * smooth(d / 9) })
const smooth = u => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u) }
export const beside = (d, on, out) => { const c = cabRoll(d), s = Math.sin(c.yaw), k = Math.cos(c.yaw); return fromWorld(c.x + s * on - k * out, c.z + k * on + s * out) }
export const shoved = ms => { const a = Math.max(0, ms / 1000); return .85 * (a - 1 + Math.exp(-a)) } // pushed by hand: slow to get going

// ---- cars on the avenue, by the minute: a few at night, a stream at the rush. Each keeps to its side and its speed.
const PAINT = [['#1d5a4c', '#d8cba0'], ['#7a2a20', '#7a2a20'], ['#24364e', '#24364e'], ['#3a3a34', '#3a3a34'], ['#8a7a5a', '#d8cba0'], ['#5a6a5c', '#2a332c'], ['#b0a888', '#b0a888'], ['#15181a', '#15181a']], CABS = ['#eab21e', '#eab21e'], traffic = dice('traffic')
export function cars(t, buses = []) { const t0 = floor(t / DAY) * DAY, blocked = (at, v) => buses.some(b => { if (b.at > at - t0 + 2e4 || b.go < at - t0 - 3e4) return false; for (let s = 0; s < 20; s += .5) { const z = busAt(b, at - t0 + s * 1000); if (z !== null && Math.abs(-14 + s * v - z) < 8.5) return true } return false }) // nobody drives through a bus
  const out = [], n = floor(t / MIN)
  for (let k = Math.max(0, n - 1); k <= n; k++) { const h = (k * MIN % DAY) / HOUR, rate = (.4 + BUSY[floor(h)][3] * .55) * (snowing(k * MIN) ? .55 : 1) * (lying(floor(k / 1440), h) > .6 ? .55 : 1), many = floor(rate) + (traffic(k, 'n') < rate % 1 ? 1 : 0)
    for (let i = 0; i < many; i++) { const s = (t - k * MIN) / 1000 - (i + traffic(k, i, 'at') * .8) * 60 / many, v = 7.5 + 1.5 * traffic(k, 'pace'), away = traffic(k, i, 'way') < .5, d = s * v; if (s < 0 || d > 150) continue
      if (away && blocked(t - s * 1000, v)) continue
      const cab = traffic(k, i, 'cab') < .28; out.push({ x: away ? 1.15 : -1.15, z: away ? -14 + d : 112 - d, away, cab, paint: cab ? CABS : PAINT[floor(traffic(k, i, 'paint') * PAINT.length)] }) } }
  return out
}
