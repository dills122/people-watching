// Seats, spots and the ways between them. Diner's own measure, in metres.
import { avenue, fromWorld } from './walk.js'
const { PI } = Math
export const STOOLS = [3.47, 4.1, 4.75, 5.46, 6.12, 6.8].map((x, i) => ({ id: 's' + i, kind: 'stool', x, z: -1.6, stand: [x, -1.13], side: [1, 1, -1, 1, -1, 1][i], plate: [x - .02, -2.13], cup: [x + .15, -2.12], glass: [x - .16, -2.2] }))
const bench = (id, x, z, dir, table) => ({ id, kind: 'booth', table, x, z, dir, stand: [x + dir * .16, -1.3], plate: [x + dir * .43, z], cup: [x + dir * .4, z + dir * .17], glass: [x + dir * .5, z - dir * .15] })
export const BENCHES = [bench('a0', .82, -.42, 1, 'a'), bench('a1', 1.94, -.46, -1, 'a'), bench('a2', .84, -.86, 1, 'a'), bench('a3', 2.0, -.86, -1, 'a'), bench('b0', 2.82, -.45, 1, 'b'), bench('b1', 4.1, -.48, -1, 'b'), bench('b2', 2.84, -.88, 1, 'b'), bench('b3', 4.14, -.88, -1, 'b')]
export const SEATS = Object.fromEntries([...STOOLS, ...BENCHES].map(s => [s.id, s]))
export const TABLE = { a: 1.45, b: 3.45 }, COUNTER_Y = 1.985, TABLE_Y = 1.685
// Paying: the customer stands at the counter between the last two stools with Dot across the corner from him, and the money passes at PASSED, in plain view.
// That only works because the last stool is kept for Mr. Abel. While he is on it people pay from behind, at BEHIND. The rest of a party waits inside the door.
export const TILL = [6.5, -1.57], BEHIND = [7.2, -1.2], PASSED = [7.02, -1.92], KEPT = 's5', WAIT = [[7.8, -.95], [7.98, -1.5], [7.5, -1.55]], RAIL = [.72, .98, 1.24, 1.42].map(x => [x, -3.42])
export const POST = { counter: -2.86, urn: [6.02, -3.12], shelf: [5.0, -3.12], wash: [5.35, -3.1], pass: [4.86, -2.84], grill: [3.72, -3.16], chop: [3.86, -2.93], plate: [4.24, -2.93], hand: [3.2, -2.93], pick: [2.56, -2.06], end: [2.5, -1.72], watch: [3.46, -1.12], gap: [2.5, -2.5], till: [7.4, -2.46], apron: [1.9, -2.5], door: [5.25, -.6] }
export const CORNER = [4.5, -2.4], HATCH = [3.02, -2.38] // where plates wait for the counterman, and for the waitress

// Outside. Those heading left keep to the kerb, those heading right keep to the wall, and everyone goes behind the paper seller.
const doorstep = avenue(4.3, 5.1), RANK = fromWorld(-5.27, 16)
export const IN = { east: [[-1.3, .88], [2.9, .86], [3.9, 1.52], [6.3, 1.5], 'up'], west: [[10.9, 1.25], [8.4, 1.25], 'up'], back: [[8.7, -6.6], [9.28, -2.8], [8.9, .3], [8.1, 1.25], 'up'], cab: [doorstep, [9.75, -.7], [8.9, 1.1], 'up'], rank: [RANK, [9.75, -.7], [8.9, 1.1], 'up'] }
export const OUT = { east: ['down', [6.3, 1.2], [3.7, 1.2], [2.8, .44], [-1.3, .42]], west: ['down', [8.2, 1.58], [10.9, 1.62]], back: ['down', [8.75, .8], [9.45, -2.4], [8.8, -6.6]], cab: ['down', [8.9, 1.2], [9.75, -.6], doorstep], rank: ['down', [8.9, 1.2], [9.75, -.6], RANK] }
export const PAST = {
  'east-west': [[-1.3, .88], [2.9, .87], [3.6, 1.2], [5.8, 1.24], [6.5, 1.62], [10.9, 1.62]], 'west-east': [[10.9, 1.26], [8.3, 1.36], [6.2, 1.34], [5.4, .9], [3.6, .84], [2.8, .44], [-1.3, .42]],
  'east-back': [[-1.3, .88], [2.9, .87], [3.6, 1.2], [5.8, 1.24], [6.5, 1.6], [8.6, 1.55], [9.45, .2], [9.45, -2.6], [8.8, -6.6]], 'back-east': [[8.8, -6.6], [9.2, -2.6], [9, .5], [8.2, 1.34], [6.2, 1.34], [5.4, .9], [3.6, .84], [2.8, .44], [-1.3, .42]],
  'back-west': [[8.8, -6.6], [9.2, -2.6], [9.2, .6], [10.9, 1.5]], 'west-back': [[10.9, 1.6], [9.6, .9], [9.45, -2.6], [8.8, -6.6]]
}
// Under the railway and beyond: small figures a long way off. They come out of one doorway or side street and go into another.
export const AFAR = { 'far-1': [avenue(-8.4, 24), avenue(-6.6, 26), avenue(-6.4, 60), avenue(-8.4, 62)], 'far-2': [avenue(-8.4, 66), avenue(-6.9, 63), avenue(-6.9, 30), avenue(-8.4, 28)], 'far-3': [avenue(-8.4, 34), avenue(-6, 34.5), avenue(0, 35), avenue(6.6, 36), avenue(8.1, 36)], 'far-4': [avenue(8.1, 48), avenue(6.4, 47.5), avenue(-6, 46), avenue(-8.4, 46)], 'far-5': [avenue(-8.4, 18), avenue(-6.7, 18.5), avenue(-6.3, 44), avenue(-8.4, 45)], 'far-6': [avenue(8.1, 30), avenue(6.3, 31), avenue(6.1, 58), avenue(8.1, 59)] }
export const inside = seat => seat.kind === 'stool' ? [[seat.x < 6.5 ? 6.75 : 7, -.92], [seat.x + .4, -1.02], seat.stand] : [[6.5, -.94], [4.4, -1.1], [seat.stand[0] + .35, -1.29], seat.stand]
export const toRail = hook => [[6.5, -.94], [4.4, -1.1], [2.6, -1.35], [1.75, -2.3], hook]
export const railTo = (hook, seat) => seat.kind === 'stool' ? [hook, [1.75, -2.2], [2.5, -1.32], [seat.x - .4, -1.05], seat.stand] : [hook, [1.6, -2.2], [seat.stand[0], -1.6], seat.stand]
// along the aisle to the door end, then up to the till or on to the door
export const aisle = at => at[1] < -2.6 ? [at, [1.75, -2.2], [2.6, -1.35], [4.4, -1.05], [6.4, -.84]] : at[0] > 6 ? [at, [at[0] + .1, -.95]] : [at, [Math.max(at[0] + .3, 4.4), at[1] > -1.2 ? -.95 : -1.08], [6.4, -.84]]
export const toTill = (at, till) => till === BEHIND ? [...aisle(at), till] : [...aisle(at).slice(0, at[0] > 6 && at[1] > -2.6 ? 1 : -1), [6.42, -1.02], till]
export const fromTill = (till, out) => till === BEHIND ? [till, ...out] : [till, [6.72, -1.02], ...out]
export const PI2 = PI / 2
export const JUKE = [2.12, -2.98], FLOOR = [1.2, -2.4] // in front of the jukebox, and the bit of floor where there is room to dance: in the middle of the last window but one, seen from the street
