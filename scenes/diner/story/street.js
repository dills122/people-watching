// People going by and the traffic. Nobody here is stored: each minute of the clock sends its own people out, and they follow from the seed.
import { dice } from '../../../jam/people.js'
import { walk, fromWorld, toWorld } from './walk.js'
import { PAST, AFAR } from './places.js'
import { BUSY } from './people.js'
import { snowing, lying, shopping } from './sky.js'
import { busAt } from './traffic.js'
const DAY = 864e5, HOUR = 36e5, MIN = 6e4, luck = dice('passers-by'), slots = new Map(), { floor, PI, min, max, abs, hypot, atan2, sin, cos } = Math
const near = Object.keys(PAST), far = Object.keys(AFAR)
const KINDS = h => h < 2.5 ? ['worker', 'worker', 'worker', 'clerk'] : h < 5 ? ['clerk', 'clerk', 'typist', 'typist', 'worker', 'worker', 'shopper'] : h < 11 ? ['shopper', 'shopper', 'elder', 'mother', 'worker', 'clerk', 'typist'] : h < 12.4 ? ['youth', 'youth', 'child', 'mother', 'shopper', 'elder'] : h < 15 ? ['clerk', 'clerk', 'typist', 'typist', 'worker', 'shopper'] : h < 16.5 ? ['evening-man', 'evening-woman', 'theatre-man', 'theatre-woman', 'clerk'] : h < 18.4 ? ['evening-man', 'evening-woman', 'worker'] : h < 20 ? ['theatre-man', 'theatre-woman', 'evening-man', 'evening-woman'] : ['evening-man', 'evening-woman', 'worker', 'worker']

// ---- Stopping on the way. Most people have nowhere much to be. They look in at the window, up at a train, feel in their pockets, finish a sentence.
// Where along his way somebody may come to a stand: never in front of the steps, on the paper seller's toes or in the middle of the avenue.
const across = ([x, z]) => { const [X, Z] = toWorld(x, z); return (X + 9) * .9824 + (Z - 11.4) * .1867 } // how far across the avenue: the pavements are more than 5.6 from the middle
const roomy = (x, z) => x > -.6 && x < .9 || x > 3.1 && x < 6 || x > 8.7 && x < 10.3 && z > .6
const lengths = way => { const at = [0]; for (let i = 1; i < way.length; i++) at.push(at[i - 1] + hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1])); return at }
const spotAt = (way, at, d) => { let i = 1; while (i < at.length - 1 && at[i] < d) i++; const u = (d - at[i - 1]) / (at[i] - at[i - 1] || 1), a = way[i - 1], b = way[i]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, atan2(b[0] - a[0], b[1] - a[1])] }
// Picks a place for each stop, in the order he comes to them: { d: how far along, at: [x, z], yaw: the way he was going, window: whether he can see in }
function places(id, way, far, many) {
  const at = lengths(way), long = at.at(-1), can = [], out = []; for (let d = far ? 3 : 1; d < long - (far ? 3 : 1); d += .25) { const p = spotAt(way, at, d); if (far ? abs(across(p)) > 5.6 : roomy(p[0], p[1])) can.push([d, p]) }
  if (can.length) for (let k = 0; k < many; k++) { const [d, [x, z, yaw]] = can[floor((k + luck(id, 'where', k)) / many * can.length)]; if (out.length && d - out.at(-1).d < 2.6) continue; out.push({ k, d, at: far ? [x, z] : [x, x < 1 ? z + (z > .6 ? .06 : -.05) : x > 8 ? z > 1.45 ? 1.72 : z - .3 : z > 1.1 ? 1.66 : .56], yaw, window: !far && x > 3 && x < 6.1 }) }
  return out
}
// The way in pieces, from one stop to the next
const pieces = (way, ds, spots) => { const at = lengths(way); return [...ds, 1e9].map((d, i) => [...(i ? [spots[i - 1]] : []), ...way.filter((_, j) => at[j] < d - .45 && (!i || at[j] > ds[i - 1] + .45)), ...(i < ds.length ? [spots[i]] : [])]) }
// Back the way he came, on the side of the pavement where people go that way.
const homeward = ([x], left) => left ? x > 3 ? [[3.6, .84], [2.8, .44], [-1.3, .42]] : [[-1.3, .42]] : x < 3 ? [[2.9, .87], [3.6, 1.2], [5.8, 1.24], [6.5, 1.62], [10.9, 1.62]] : x < 7 ? [[6.3, 1.56], [10.9, 1.62]] : [[10.9, 1.62]]
const partly = (yaw, k) => yaw + atan2(sin(k - yaw), cos(k - yaw)) * .4 // turned a little towards k
function halting(id, way, kind, { far, wet, carry, pair, young }) {
  const keen = (kind === 'elder' ? 1.2 : pair ? .75 : 1) * (wet ? .4 : 1), many = [far ? .8 : .85, far ? .55 : .5, far ? .3 : 0].filter((odds, k) => luck(id, 'stops', k) < odds * keen).length
  return places(id, way, far, many).map((p, i, all) => {
    const r = luck(id, 'what', p.k), s = luck(id, 'how long', p.k), kerb = p.at[1] > 1.5, free = !carry && !young && kind !== 'mother' && !i
    const [m, long, yaw] = p.window && r < .62 ? ['peer', 7 + 15 * s, PI + .7 * (luck(id, 'turned') - .5)] : pair ? ['chat', 7 + 14 * s, 0] : kind === 'elder' ? ['rest', 9 + 14 * s, partly(p.yaw, 0)] : free && !wet && r < .8 && luck(id, 'smokes') < .5 ? ['match', 9 + 6 * s, partly(p.yaw, 0)] : r < .72 ? [['sky', 'look', 'waitfor'][floor(luck(id, 'at what', p.k) * 3)], 5 + 8 * s, kerb ? .5 * (s - .5) : partly(p.yaw, 0)] : r < .86 ? ['pat', 6 + 5 * s, partly(p.yaw, 0)] : ['hitch', 4.5 + 3 * s, partly(p.yaw, 0)]
    if (p.window && m === 'peer') p.at = [p.at[0], .56]
    return { ...p, m, long: long * 1000, yaw, back: i === all.length - 1 && m === 'pat' && !far && !pair && r > .81 && abs(way[0][0]) + abs(way.at(-1)[0]) > 12 && way.every(q => q[1] > -1) }
  })
}
const between = (a, b) => a.a < b.b && b.a < a.b && hypot(a.x - b.x, a.z - b.z) < .66 // are two people standing on one spot?

function people(n, env) { // everyone who sets out in this minute, and what each would like to stop for
  if (slots.has(n)) return slots.get(n)
  const { weekday, wet, sellerAt } = env(n), out = [], t0 = n * MIN, dressed = n * 7, h = (t0 % DAY) / HOUR, here = BUSY[floor(h)], next = BUSY[min(23, floor(h) + 1)], u = h % 1, rate = k => (k === 2 ? .72 : .54) * (here[k] + (next[k] - here[k]) * u) * (weekday === 0 ? .55 : weekday === 6 ? .85 : 1) * (wet ? .75 : 1) * (snowing(t0) ? .6 : 1), many = (k, key) => floor(rate(k)) + (luck(n, key) < rate(k) % 1 ? 1 : 0), kinds = KINDS(h), late = h < 1.5 || h > 18.5 ? .88 : 1
  // There are lights at both corners, so people come by in bunches, and in between the pavement is clear and the window can be seen.
  const green = .16 * luck(n, 'light')
  // one party: [{ id, way, kind, lag }], going at one pace
  const send = (party, start, pace0, far) => {
    const id = party[0].id, pair = party.length > 1 ? id : undefined, hurried = !pair && !far && party[0].kind !== 'elder' && party[0].kind !== 'child' && luck(id, 'late') < .035, folk = party.map(({ id, way, kind, lag = 0 }) => {
      const umbrella = luck(id, 'umbrella') < (wet ? .7 : snowing(t0) ? .2 : 0), carry = umbrella ? 'umbrella' : wet && luck(id, 'soaked') < .5 && kind !== 'child' && kind !== 'elder' ? 'over' : shopping(floor(t0 / DAY)) && kind !== 'child' && kind !== 'youth' && luck(id, 'gift') < .28 ? (kind === 'worker' || kind === 'clerk') && luck(id, 'gift') < .009 ? 'tree' : 'parcels' : kind === 'clerk' && luck(id, 'case') < .5 ? 'brief' : kind === 'worker' && luck(id, 'pail') < .45 ? 'pail' : (kind === 'shopper' || kind === 'mother') && luck(id, 'bag') < .6 ? 'bag' : kind === 'youth' ? 'satchel' : undefined
      return { id, way, kind, carry, start: start + lag, tall: kind === 'child' ? .7 : kind === 'youth' ? .95 : 1, stride: (kind === 'child' ? .7 : kind === 'youth' ? .95 : 1) * (.95 + .09 * luck(id, 'stride')) } })
    const soaked = wet && folk.every(p => p.carry !== 'umbrella') ? 1.3 : 1, pace = hurried ? 1.3 + .16 * luck(id, 'pace') : pace0 * late * soaked, going = p => ({ pace, tall: p.stride, key: id, mood: p.id })
    const sold = sellerAt(start + 13000), way = party[0].way, wants = sold && !folk[0].carry && !pair && !far && start - t0 > 9e3 && start - t0 < 40e3 && !out.some(p => p.segs[1]?.m === 'buy') && way[0][0] < 0 && way[1][1] > .8 && luck(id, 'paper') < .5
    let segs, halt = null; const plain = folk.map(p => { const w = walk(p.way, p.start, going(p)); return [{ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', carry: p.carry, party: pair, late: hurried ? w.from + (w.to - w.from) * (.3 + .3 * luck(id, 'watch')) : undefined }] })
    if (wants) { const p = folk[0], w = walk([way[0], [1.9, .88], [2.42, .74]], start, going(p)), long = 5200 + 4500 * luck(id, 'change'), w2 = walk([[2.42, .74], [3.1, .95], ...way.slice(2)], w.to + long, going(p)); segs = [[{ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', carry: p.carry }, { from: w.to, to: w2.from, m: 'buy', x: 2.42, z: .74, yaw: -.2, dress: 'out', carry: p.carry }, { from: w2.from, to: w2.to, m: 'walk', walk: w2, dress: 'out', carry: p.carry || 'paper' }]] }
    else if (!hurried && soaked === 1) { const hs = halting(id, way, folk[0].kind, { far, wet, pair, carry: folk[0].carry, young: folk[0].kind === 'youth' || folk[0].kind === 'child' })
      if (hs.length) { // side by side at the window, or face to face for as long as it takes to finish the sentence
        const east = way.at(-1)[0] > way[0][0], outer = east ? 0 : 1 // of two, the one on the kerb side walks on past and turns in, so that nobody has to walk through anybody
        const spots = folk.map((p, i) => hs.map(h => pair ? h.m === 'peer' ? [h.at[0] + (.5 - i) * .62, h.at[1] + .04 * i] : far ? [h.at[0] + (i - .5) * .5, h.at[1] + i * .3] : [h.at[0] + (.5 - i) * .66, min(h.at[1], 1.6) + (i === outer ? .1 : -.1)] : h.at)), ways = folk.map((p, i) => pieces(p.way, hs.map(h => h.d), spots[i])), last = hs.at(-1); if (pair && !far) hs.forEach((h, k) => { const [x, z] = spots[outer][k]; ways[outer][k].splice(-1, 0, [x + (east ? -.62 : .62), min(1.8, z + .4)]) }); if (last.back) ways[0][hs.length] = [last.at, ...homeward(last.at, way[0][0] < 0)]
        segs = folk.map(() => []); halt = []; let from = folk.map(p => p.start), carry = folk.map(p => p.carry)
        for (let k = 0; k <= hs.length; k++) { const h = hs[k], legs = folk.map((p, i) => walk(ways[i][k], from[i], { ...going(p), key: id + k })), until = max(...legs.map(w => w.to)) + (h?.long || 0)
          folk.forEach((p, i) => { const w = legs[i]; segs[i].push({ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', carry: carry[i], party: pair }); if (!h) return
            const [x, z] = spots[i][k], m = p.kind === 'mother' && h.m === 'peer' ? 'waitfor' : h.m, yaw = pair && m === 'chat' ? (i === (far ? 1 : 0) ? -1 : 1) * (.95 + .25 * luck(id, 'square', k)) : m === 'waitfor' ? .4 : h.yaw + (i === (far ? 1 : 0) && pair ? .3 : 0), to = until + (pair && i === (far ? 1 : 1 - outer) ? 250 + 500 * luck(id, 'after you', k) : 0) // whoever is behind lets the other go first
            segs[i].push({ from: w.to, to, m, x, z, yaw, dress: 'out', carry: carry[i], party: pair }); halt.push({ a: w.to - 1500, b: to + 1500, x, z }); from[i] = to; if (m === 'match') carry[i] = 'cigarette' }) } } }
    folk.forEach((p, i) => { const of = v => { const q = v[i]; q[0].in = true; q.at(-1).out = true; return { id: p.id, look: `${p.kind}:${p.id}#${dressed + out.length}`, segs: q, from: q[0].from, to: q.at(-1).to, tall: p.tall } }, q = of(segs || plain); out.push(q); if (halt) { q.halt = halt; q.plain = of(plain); q.plain.look = q.look } })
  }
  for (let i = 0; i < many(2, 'near'); i++) {
    const id = `w${n}.${i}`, way = PAST[near[floor(luck(id, 'way') ** 1.25 * near.length)]], start = t0 + floor((green + .5 * luck(id, 'start')) * MIN), kind = kinds[floor(luck(id, 'kind') * kinds.length)], r = luck(id, 'pace'), two = luck(id, 'pair'), straight = !way.some(p => p[1] < -1)
    if (straight && (kind === 'mother' || two < .3)) { const d = way[0][0] < 0 ? -.41 : .42, other = way.map(([x, z]) => [x, z + d]), mate = kind === 'mother' ? 'child' : { clerk: 'typist', typist: 'typist', 'evening-man': 'evening-woman', 'evening-woman': 'evening-man', 'theatre-man': 'theatre-woman', 'theatre-woman': 'theatre-man', worker: 'worker', youth: 'youth', child: 'youth', elder: 'elder', shopper: 'shopper' }[kind]; send([{ id, way, kind }, { id: id + 'b', way: other, kind: mate, lag: 180 }], start, kind === 'elder' ? .5 + .08 * r : kind === 'mother' ? .6 + .06 * r : .66 + .1 * r) }
    else send([{ id, way, kind: kind === 'mother' ? 'shopper' : kind }], start, kind === 'elder' ? .5 + .12 * r : kind === 'child' ? .78 : .7 + .28 * r)
  }
  for (let i = 0; i < many(3, 'far'); i++) { const id = `f${n}.${i}`, kind = kinds[floor(luck(id, 'kind') * kinds.length)]; send([{ id, way: AFAR[far[floor(luck(id, 'way') * far.length)]], kind }], t0 + floor(luck(id, 'start') * MIN), kind === 'elder' ? .5 + .12 * luck(id, 'pace') : .7 + .3 * luck(id, 'pace'), true) }
  slots.set(n, out); if (slots.size > 600) slots.delete(slots.keys().next().value)
  return out
}
// The same people once they have settled who stands where. Whoever finds somebody in his place (from this minute or the few before it, or waiting at the wall) goes by without stopping.
const settled = new Map()
function minute(n, env) {
  if (settled.has(n)) return settled.get(n); const taken = []
  for (let k = max(0, n - 4); k < n; k++) for (const p of people(k, env)) if (p.halt) taken.push(...p.halt)
  for (let q = max(0, floor((n - 1) * MIN / TURNS) - 1); q <= floor((n + 3) * MIN / TURNS); q++) for (let k = 0; k < SPOTS.length; k++) { const e = env(floor(q * TURNS / MIN)); for (const p of stop(q, k, e.weekday, e.wet)) for (const s of p.segs) if (!s.walk) taken.push({ a: s.from - 1500, b: s.to + 1500, x: s.x, z: s.z }) }
  const kept = new Map(), out = people(n, env).map(p => { if (!p.halt) return p; let ok = kept.get(p.halt); if (ok === undefined) { ok = !p.halt.some(a => taken.some(b => between(a, b))); kept.set(p.halt, ok); if (ok) taken.push(...p.halt) } return ok ? p : p.plain })
  settled.set(n, out); if (settled.size > 400) settled.delete(settled.keys().next().value); return out
}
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
    const tall = q => q === 'youth' ? .95 : 1, pace = .7 + .18 * luck(key, 'pace'), leave = t0 + TURNS - 32e3 - 45e3 * luck(key, 'leave')
    const life = (who, look, spotAt, from, start, m, yaw, to, off, more = {}) => { const w = walk([...EDGES[from][0], ...(x > 7 && from === 'east' ? [[8.2, 1.45]] : []), spotAt], start, { pace, tall: tall(look) * (.95 + .09 * luck(who, 'stride')), key: more.met || m === 'chat' ? id : who, mood: who }), v = walk([spotAt, ...(x > 7 && to === 'east' ? [[8.1, 1.35]] : []), ...EDGES[to][1].map(([a, b]) => [a, b + off])], leave + (more.lag || 0), { pace, tall: tall(look) * (.95 + .09 * luck(who, 'stride')), key: more.met || m === 'chat' ? id : who, mood: who }), stand = (a, b, act, party) => ({ from: a, to: b, m: act, x: spotAt[0], z: spotAt[1], yaw, dress: 'out', party })
      const middle = more.met ? [stand(w.to, more.met, m), stand(more.met, v.from, 'chat', id)] : [stand(w.to, v.from, m, m === 'chat' ? id : undefined)]
      const segs = [{ from: w.from, to: w.to, m: 'walk', walk: w, dress: 'out', carry: m === 'readup' ? 'paper' : undefined, party: more.pair, in: true }, ...middle, { from: v.from, to: v.to, m: 'walk', walk: v, dress: 'out', carry: m === 'readup' ? 'paper' : undefined, party: more.together, out: true }]; if (v.from > w.to + 4000) out.push({ id: who, look: `${look}:${who}#${n * 3 + k * 2 + out.length}`, segs, from: w.from, to: v.to, tall: tall(look) }) }
    const start = t0 + 25e3 * luck(key, 'start')
    if (does === 'chat') { const same = luck(key, 'together') < .6, w0 = [x, z], w1 = spot.at[0] > 8.6 ? [x - .3, z - .66] : [x - .72, z - .06]; life(id, kind, w0, side, start, 'chat', spot.yaw, away, 0, { pair: same ? id : undefined }); life(id + 'b', mate, w1, same ? side : side === 'east' ? 'west' : 'east', start + (same ? 900 : 12000), 'chat', spot.at[0] > 8.6 ? .5 : -spot.yaw, away === 'east' ? 'west' : 'east', 0, { lag: 900 }) }
    else if (does === 'meet') { const other = side === 'east' ? 'west' : 'east', w1 = x > 7 ? [x + .55, z + .5] : [x - .62, z + .42], probe = walk([...EDGES[other][0], ...(x > 7 && other === 'east' ? [[8.2, 1.45]] : []), w1], 0, { pace, tall: tall(mate) * (.95 + .09 * luck(id + 'b', 'stride')), key: id, mood: id + 'b' }), met = leave - 9e3 - 9e3 * luck(key, 'hello'); life(id, kind, [x, z], side, start, 'waitfor', spot.yaw, away, 0, { met, together: id }); life(id + 'b', mate, w1, other, met - probe.to, 'chat', Math.atan2(x - w1[0], z - w1[1]) * .7, away, away === 'east' ? .42 : -.42, { together: id, lag: 250 }) }
    else life(id, kind, [x, z], side, start, does, spot.yaw, away, 0)
  }
  stops.set(key, out); if (stops.size > 400) stops.delete(stops.keys().next().value); return out
}
// t: ms since the story began. Everyone out walking at that instant.
export function passers(t, weekday, wetAt, sellerAt) {
  // The opening frame interpolates from a sample 400 ms before the story starts.
  if (t < 0) return []
  const out = [], n = floor(t / MIN), today = floor(t / DAY), env = k => { const day = floor(k / 1440); return { weekday: (weekday + (day - today) % 7 + 7) % 7, wet: wetAt(k * MIN), sellerAt } }, m = floor(t / TURNS)
  for (const q of m ? [m - 1, m] : [m]) for (let k = 0; k < SPOTS.length; k++) { const e = env(floor(q * TURNS / MIN)); for (const p of stop(q, k, e.weekday, e.wet)) if (t >= p.from && t < p.to) out.push(p) }
  for (let k = max(0, n - 4); k <= n; k++) for (const p of minute(k, env)) if (t >= p.from && t < p.to) out.push(p) // the slowest of them, far off, is on view for some four minutes
  return out
}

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
