// The parts of the day that used to be thin: the hot hours, the late afternoon, and the time before sunrise.
// Each function adds its own people and things to the day's plan through the helpers day.js hands it.
import { bandAt, TUMB, SMALL, RING } from './place.js'
import { curve, path } from '../../jam/people.js'
import { at, hourOf, MINUTE, between, trail, longer, chain, outside, took } from './move.js'
const SEC = 1000, { floor, hypot } = Math
export const NOON = [-4, 28], TROUGH = [10.2, 25.4]

// ================================================================ 12:30 to 14:30. Too hot for a crowd, so what there is happens near us, in the shade and round water
export function hotHours({ day, R, add, thing, visit, stay, seat, set }) {
  // ---- a cloth goes up where the bread women sat, and under it people eat from one dish, play draughts, make tea and doze
  const [x, y] = NOON, up = at(12, 27) + R('noon') * 4 * MINUTE, down = at(14, 24) + R('noon down') * 5 * MINUTE, D = [x - 1.1, y - .05], B = [x + 1.25, y - .05]
  set({ name: 'awning', x, y, from: up, to: down + 26 * SEC, raise: 9 * SEC, tall: 1, cloth: 1 }); for (const k of [-1.05, 1.15]) thing('mat', x + k, y + .25, up + 40 * SEC, down - 20 * SEC, { grow: 2 * SEC, pack: 2 * SEC })
  for (const i of [0, 1]) { const p = [x + (i ? 2.35 : -2.35), y - .5], g = { who: 'man', side: i ? .5 : -.5, seed: R('noon rig', i) }; visit('noon rig' + i, [{ at: p, from: up - 30 * SEC, until: up + 45 * SEC, act: 'haul', face: [x, y] }], { ...g, bring: i ? 'pole' : 'rug', gate: 'W1', gate2: 'S1' }); visit('noon strike' + i, [{ at: p, from: down - 25 * SEC, until: down + 40 * SEC, act: 'haul', face: [x, y] }], { ...g, take: i ? 'pole' : 'rug', gate: 'S1', gate2: 'W1' }) }
  const meal = up + (5 + 4 * R('meal')) * MINUTE, eaten = meal + (21 + 9 * R('meal long')) * MINUTE, tea = eaten + 4 * MINUTE, serve = [D[0] + .1, D[1] - 1.0]
  thing('dish', D[0], D[1], meal, eaten + 55 * SEC, { grow: SEC, pack: SEC }); thing('teaset', D[0] + .05, D[1] - .1, tea, down - 60 * SEC, { grow: 2 * SEC, pack: 2 * SEC })
  // the boy from the cafe under our feet: sets down the dish, pours water over their hands, and does it again at the end
  const cafe = { key: 'teaboy', gate: 'S1', gate2: 'S1', pace: .95 }
  visit('noon boy', [{ at: serve, from: meal - 2 * SEC, for: 5 * SEC, act: 'lay', face: D }, { at: serve, for: 42 * SEC, act: 'pour', carry: 'kettle', face: D }], { ...cafe, bring: 'tray', take: 'kettle' })
  visit('noon boy', [{ at: serve, from: eaten + 12 * SEC, for: 38 * SEC, act: 'pour', carry: 'kettle', face: D }, { at: serve, for: 6 * SEC, act: 'lay', face: D }], { ...cafe, bring: 'kettle', take: 'tray' })
  const beds = [[x - .7, y - 1.5], null, null, [x + 1.35, y - 1.62]], places = [[-1.0, .06], [-.45, .74], [.45, .76], [1.02, .08]], first = up + 80 * SEC
  places.forEach(([dx, dy], i) => { const p = [D[0] + dx, D[1] + dy], lie = R('noon lie', i) < .8 && beds[i], stop = (until, o) => ({ at: p, until, pose: 'sit', face: D, ...o })
    visit('noon ' + i, [stop(meal + 48 * SEC, { from: first + (i * 34 + 40 * R('noon come', i)) * SEC, act: i % 2 ? 'talk' : null }), stop(eaten + (4 + 3 * i) * SEC, { act: 'eat' }), ...(lie ? [stop(tea + (2 + 3 * R('noon tired', i)) * MINUTE, { act: null }), { at: lie, until: down - (150 - 20 * i) * SEC, pose: 'sleep' }] : [stop(tea + 2 * MINUTE, { act: i === 1 ? 'pour' : null }), stop(down - (110 - 14 * i) * SEC, { act: i === 1 ? 'pour' : 'sip' })])], { who: 'man', side: (i - 1.5) * .4, seed: [.0412, .2131, .5517, .6021][i] + .3 * R('noon who', i) % .02 }) })
  thing('board', B[0], B[1], first + 26 * SEC, down - 70 * SEC, { grow: SEC, pack: SEC }); [-1, 1].forEach((k, i) => stay('noon player' + i, [B[0] + k * .74, B[1] + .1], first + i * 14 * SEC, down - (75 - 8 * i) * SEC, { who: 'man', pose: 'sit', act: 'reach', face: B, side: k * .4, bring: i ? undefined : 'sack' }))
  for (let i = 0; i < 2; i++) seat('noon looker' + i, [[B[0] + .15, B[1] + 1.0], [B[0] + 1.75, B[1] - .35]][i], i, () => 3, first + 5 * MINUTE, down - 6 * MINUTE, [9, 30], { face: B, act: i ? 'talk' : 'listen', talk: 1, who: 'man', pose: i ? 'stand' : 'sit' })

  trough({ R, add, visit, stay })

  // ---- the water cart lays the dust, and the boys of the quarter run behind it
  if (!day.wet) for (const [k, t0] of [at(9, 50), at(12, 46), at(13, 48), at(15, 22)].entries()) {
    if (day.winter && k !== 1 || R('tank', k) < .1) continue
    const way = path([[-20, 31], [-11.8, 25.7], [-5.2, 23.4], [2.6, 22.2], [13, 21.9]], 1.5), L = k % 2 ? way : path([...way.points].reverse(), .2), t = t0 + 9 * MINUTE * R('tank at', k), pace = .75
    add(chain('water cart', t, [{ line: L, pace }], { kind: 'tank', key: 'tankman', r: 1.35, team: 'tank', seed: .7 }))
    for (let i = 0; i < 4; i++) if (i < 2 || R('tank boy', k, i) < .6) { const B = trail(longer(L, 0, 6), 3.0 + i * .75 + .3 * R('tank gap', k, i), (i % 2 - .5) * 1.1); add(chain(`splasher ${k}${i}`, t, [{ line: B, pace }], { who: i === 2 ? 'girl' : 'boy', seed: R('tank who', k, i), team: 'tank', mood: 'dance' })) }
    for (let s = 1; s < L.length; s += 1.45) { const p = L.at(s); if (outside(p.x, p.y, 1.6)) continue; const from = t + ((s + 1.9) / pace + .6) * SEC, dry = (12 + 6 * R('dry', k, floor(s))) * MINUTE; set({ name: 'sprinkled', x: p.x, y: p.y, from, to: from + dry, grow: 1800, pack: dry * .8, flat: 1, k: 1.02 + .18 * R('wide', k, floor(s)) }) }
  }
}

// A stone trough where the lane comes in from the right. Animals drink there all day, a mule stands by it through the heat, and a boy with a bucket keeps it full.
function trough({ R, add, visit, stay }) {
  const [tx, ty] = TROUGH, stand = [tx - 1.66, ty + .16]
  function drinks(id, t, long, kind, from, to, load, man) {
    const L = longer(between(from, stand, -.3), 3.4, 0), O = longer(between(stand, to, .3), 0, 3.4), pace = .66, v = add(chain(id, t, [{ line: L, pace }, { at: stand, for: long, face: [tx + 9, ty + .4], drink: 1 }, { line: O, pace }], { kind, load, r: .72, team: id, seed: R(id, 'look') })); if (!v) return
    const a = trail(L, 1.6, .55), z = trail(O, 1.6, .55), end = a.points.at(-1), back = z.points[0], t2 = v.legs[2].t0, own = [tx - .3, ty + .86]
    add(chain(id + ' man', t, [{ line: a, pace }, { at: end, for: 1200, face: stand }, { line: between(end, own, 0) }, { at: own, until: t2 - took(hypot(own[0] - back[0], own[1] - back[1]), .74) - 1500, face: [tx + 1.8, ty + .7], act: 'talk', talk: 1, ...man }, { line: between(own, back, 0) }, { at: back, until: t2, face: stand }, { line: z, pace }], { who: 'man', seed: R(id, 'man'), team: id, carry: 'stick', pace: .74 }))
  }
  const from = at(12, 4) + R('mule') * 8 * MINUTE, to = at(14, 12) + R('mule goes') * 9 * MINUTE; drinks('mule', from, to - from, 'brown', 'S3', 'E1', 'saddle')
  stay('mule friend', [tx + .72, ty + .8], from + 3 * MINUTE, to - 4 * MINUTE, { who: 'man', act: 'talk', talk: 1, face: [tx - 1.4, ty + .9], gate: 'E1', gate2: 'E1' })
  for (let t = at(7, 20) + 14 * MINUTE * R('trough'), k = 0; t < at(16, 24); k++) { const long = (2.5 + 4 * R('trough long', k)) * MINUTE; if (t + long > from - 4 * MINUTE && t < to + 2 * MINUTE) { t = to + (4 + 8 * R('after mule')) * MINUTE; continue } const side = R('trough from', k) < .5; drinks('thirsty ' + k, t, long, R('trough kind', k) < .7 ? 'donkey' : 'brown', side ? 'S3' : 'E1', side ? 'E1' : 'S2', ['pannier', 'greens', 'sacks', 'saddle'][floor(R('trough load', k) * 4)]); t += long + (7 + 17 * R('trough gap', k)) * MINUTE }
  for (let t = at(7) + 8 * MINUTE * R('bucket'), k = 0; t < at(16, 30); k++) { const hot = hourOf(t) > 12 && hourOf(t) < 14.4; visit('bucket boy', [{ at: [tx + .05, ty - .82], from: t, for: 7 * SEC, act: 'pour', carry: 'bucket', face: [tx, ty + .6] }], { key: 'bucketboy', gate: 'S3', gate2: 'S3', bring: 'bucket', take: 'bucket', pace: .82, side: k % 2 ? .5 : -.5 }); t += (hot ? 5 + 5 * R('bucket gap', k) : 10 + 14 * R('bucket gap', k)) * MINUTE }
}

// ================================================================ about 16:00. While the stalls go up on the right, the left half is claimed by whoever means to draw a crowd there tonight
export const KITE = { X: -24, Z: 63 }
export function gathering({ R, T, thing, visit, stay, set, props }) {
  // the dust is laid and swept where each ring will stand: a man goes from one to the next with a bucket, another with a broom
  const BAND = bandAt(T.troupe), spots = [[BAND.X + .3, BAND.Z - 1.2], [SMALL.X, SMALL.Z - .6], [TUMB.X + .4, TUMB.Z - 1.4]], t0 = at(15, 38) + 5 * MINUTE * R('claim')
  spots.forEach(([x, y], i) => { const t = t0 + (3.2 + i * 3.4) * MINUTE; set({ name: 'sprinkled', x, y, from: t, to: t + 40 * MINUTE, grow: 25 * SEC, pack: 25 * MINUTE, flat: 1, k: 1.5 }) })
  visit('claim', spots.map((p, i) => ({ at: [p[0] - 1.3, p[1] - .4], ...(i ? {} : { from: t0 + 3 * MINUTE }), for: 50 * SEC, act: 'sweep', carry: 'bucket', face: p })), { who: 'man', seed: .372, bring: 'bucket', take: 'bucket', gate: 'W2', gate2: 'N2', pace: .7 })
  visit('claim2', spots.map((p, i) => ({ at: [p[0] + 1.2, p[1] + .3], ...(i ? {} : { from: t0 + 2.6 * MINUTE }), for: 62 * SEC, act: 'sweep', carry: 'broom', face: p })), { who: 'boy', seed: .81, carry: 'broom', gate: 'W2', gate2: 'N2', pace: .7 })
  thing('mat', BAND.X - .1, BAND.Z + 1.15, at(15, 55), at(23, 7), { grow: 3 * SEC, pack: 3 * SEC })
  // two boys with a paper kite, when there is any wind for it
  if (R('kite') < .7 && !T.troupe) { const { X, Z } = KITE, a = at(15, 36) + 14 * MINUTE * R('kite up'), b = at(17, 10) + 20 * MINUTE * R('kite down'); stay('kite boy', [X, Z], a, b, { who: 'boy', seed: .447, act: 'pull', face: [X - 5, Z + 3], gate: 'W3', gate2: 'W3', via: 'e', bring: 'paper' }); stay('kite friend', [X + 1.1, Z + .5], a + 2000, b + 1000, { who: 'boy', seed: .163, act: 'point', face: [X - 5, Z + 3], gate: 'W3', gate2: 'W3', via: 'e' }); props.kite = [a + 20 * SEC, b - 25 * SEC] }
}

// ================================================================ from about 04:50 until sunrise. The gardens send in their greens by lantern light, bread comes, and the first tea is poured
export const GREENS = [[-11.7, 35.4], [-8.4, 36.8], [-5.0, 35.6]], FIRST_TEA = [9.1, 24.3]
export function firstLight({ R, add, thing, visit, stay, seat, late }) {
  const sold = curve([[4.9, 0], [5.3, 3], [5.8, 4.6], [6.3, 3.4], [6.7, .6], [7, 0], [4, 0]])
  GREENS.forEach(([x, y], i) => {
    const t = at(4, 46) + (i * 7 + 5 * R('greens at', i)) * MINUTE, away = at(6, 42) + (i * 5 + 6 * R('greens away', i)) * MINUTE, id = 'garden ' + i, donkey = i === 1, gate = ['W2', 'W1', 'E1'][i], side = [x + (i === 2 ? 2.1 : -2.1), y - .7], L = longer(between(gate, side), 3.4, 0), O = longer(between(side, ['W3', 'W2', 'N3'][i]), 0, 3.4), pace = .66, gap = 1.6, me = [x + .1, y + .95]
    const v = add(chain(id, t, [{ line: L, pace }, { at: side, for: (4 + 2 * R('unload', i)) * MINUTE, face: [side[0] + (i === 2 ? -9 : 9), side[1]] }, { line: O, pace }], { kind: donkey ? 'brown' : 'handcart', load: donkey ? 'greens' : 'crateload', lamp: 1, r: donkey ? .72 : 1.05, team: id, seed: R(id, 'look') })); if (!v) return; const down = v.legs[1].t0, gone = v.legs[2].t0; if (!donkey) { v.emptied = [down + 20 * SEC, gone - 20 * SEC]; v.filled = [1e12, 2e12] } else v.dropped = down + 45 * SEC
    // two of them bring it: one unloads and stays to sell, the other takes the cart back
    const A = trail(L, gap, donkey ? .55 : 0), Z = trail(O, gap, donkey ? .55 : 0), e = A.points.at(-1), b = Z.points[0], work = [x - .9, y - .9]
    add(chain(id + ' man', t, [{ line: A, pace, act: donkey ? null : 'push' }, { at: e, for: 9 * SEC, act: 'lay', face: side }, { line: between(e, work, 0), carry: 'sack' }, { at: work, until: gone - took(hypot(work[0] - b[0], work[1] - b[1]), .7) - 1200, act: 'lay', face: [x, y] }, { line: between(work, b, 0) }, { at: b, until: gone, face: side }, { line: Z, pace, act: donkey ? null : 'push' }], { who: 'man', seed: R(id, 'man'), team: id, pace: .7 }))
    visit(id + ' seller', [{ at: me, from: down + 12 * SEC, until: away - 10 * SEC, act: i === 1 ? 'tell' : 'offer', face: [x, y - 6] }, { at: me, for: 40 * SEC, act: 'lay', face: [x, y] }], { who: i === 2 ? 'woman' : 'man', seed: R(id, 'seller'), gate, gate2: 'W1', bring: 'lantern', take: 'sack' })
    thing('garden', x, y, down + 25 * SEC, away + 25 * SEC, { grow: (gone - down) * .7, pack: 40 * SEC }); thing('hurricane', x + 1.45, y - .25, down + 16 * SEC, away + 20 * SEC, { glow: [down + 18 * SEC, at(6, 22) + late] })
    for (let k = 0; k < 4; k++) seat(`greens ${i}-${k}`, [x - 1.05 + k * .7, y - 1.15 - .28 * R('greens stand', i, k)], k, sold, down + 3 * MINUTE, away - 3 * MINUTE, [2, 8], (r, q) => ({ face: [x, y], act: r(q, 'm') < .45 ? 'reach' : r(q, 'm') < .75 ? 'talk' : null, who: r(q, 'w') < .25 ? 'woman' : 'man', take: ['headbasket', 'sack', 'baskets', 'headbasket', 'mint'][floor(r(q, 't') * 5)] }))
  })
  // the first tea of the day, on a brazier, for the men who push the barrows
  const [x, y] = FIRST_TEA, t0 = at(4, 50) + 6 * MINUTE * R('first tea'), t1 = at(7, 8) + 6 * MINUTE * R('first tea over'), me = [x + .15, y + .8]
  visit('teaman', [{ at: me, from: t0, for: 45 * SEC, act: 'lay', face: [x, y] }, { at: me, until: t1, pose: 'sit', act: 'pour', face: [x - .4, y - 5] }, { at: me, for: 40 * SEC, act: 'lay', face: [x, y] }], { key: 'teaman', gate: 'E1', gate2: 'E1', bring: 'sack', take: 'sack' })
  thing('brazier', x + .85, y + .1, t0 + 10 * SEC, t1 + 34 * SEC, { grow: 3 * SEC, pack: 3 * SEC, glow: [t0 + 40 * SEC, t1], steam: 1 }); thing('teaset', x - .1, y - .1, t0 + 20 * SEC, t1 + 30 * SEC, { grow: 4 * SEC, pack: 4 * SEC }); thing('hurricane', x - .9, y + .05, t0 + 30 * SEC, t1 + 20 * SEC, { glow: [t0 + 32 * SEC, at(6, 24) + late] })
  const wanted = curve([[4.8, 0], [5, 3], [5.6, 6], [6.3, 7], [6.9, 5], [7.2, 1], [8, 0], [4, 0]]); for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 + i / 6 * .86), r = i % 2 ? 1.6 : 1.4; seat('tea' + i, [x + Math.cos(a) * r * 1.1, y + .15 + Math.sin(a) * r * .85], i, wanted, t0 + 3 * MINUTE, t1 - 2 * MINUTE, [6, 20], (g, q) => ({ who: 'man', act: g(q, 'm') < .6 ? 'sip' : 'talk', carry: g(q, 'm') < .6 ? 'cup' : undefined, pose: i % 3 === 1 ? 'stand' : 'sit', face: [x, y] })) }
}
