// The lie of the land, shared by the story and the painting: the corner of the building, the pavements and the named spots.
// x goes right and z goes away from us, in metres; we stand at 0, 0.
const norm = v => { const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l] }
export const A = [-3.6, 12.5], C = [1.0, 12.5], dL = norm([-.47, .883]), dR = norm([.47, .883]), nL = [-dL[1], dL[0]], nR = [dR[1], -dR[0]], KERB = .14
export const left = (s, o) => [A[0] + dL[0] * s + nL[0] * o, A[1] + dL[1] * s + nL[1] * o], right = (s, o) => [C[0] + dR[0] * s + nR[0] * o, C[1] + dR[1] * s + nR[1] * o]
// How high the ground is here, with a soft step at the kerb so that nobody pops up it.
export function level(x, z) {
  const sl = (x - A[0]) * dL[0] + (z - A[1]) * dL[1], ol = (x - A[0]) * nL[0] + (z - A[1]) * nL[1], sr = (x - C[0]) * dR[0] + (z - C[1]) * dR[1], or = (x - C[0]) * nR[0] + (z - C[1]) * nR[1]
  let d = Math.min(x < A[0] ? (sl > 0 ? ol : Math.hypot(x - A[0], z - A[1])) : 99, x > C[0] ? (sr > 0 ? or : Math.hypot(x - C[0], z - C[1])) : 99, x >= A[0] && x <= C[0] ? A[1] - z : 99) - 3.9
  if (sl > 6) d = Math.min(d, Math.abs(ol - 9.8) - 1.2); if (sr > 8) d = Math.min(d, Math.abs(or - 9.8) - 1.2)
  d = Math.min(d, Math.hypot(x + 9.6, z - 9.6) - 4.9, Math.hypot(x - 9.4, z - 8.2) - 4.7)
  return KERB * Math.min(1, Math.max(0, .5 - d / .24))
}
const F = Math.PI, HALF = F / 2, t3 = right(2.4, 2.7), t6 = right(4.6, 1.75), to = (x, z, a, b) => Math.atan2(a - x, b - z)
// The marble tables: t1 to t6 are the picture's, t7 and t8 stand down the left street, t9 down the right, i1 and i2 inside the window.
export const TABLES = { t1: [-2.15, 9.7], t2: [.98, 9.75], t3: [t3[0] + .42, t3[1]], t4: [2.46, 9.95], t5: [.62, 11.55], t6, t7: [-6.15, 14.43], t8: [-7.55, 16.5], t9: right(7.6, 1.7), i1: [-2.92, 13.5], i2: [.36, 13.5] }
const T = TABLES
// A seat knows its table, its chair, and the node people come to it from.
const seat = (t, x, z, yaw, k, near) => ({ x, z, yaw: yaw ?? to(x, z, ...T[t]), table: t, chair: k, near })
export const SEATS = {
  t1a: seat('t1', -2.82, 9.6, undefined, 0, 'gapL'), t1b: seat('t1', -1.49, 9.85, undefined, 1, 'floor'), t1c: seat('t1', -2.12, 10.42, F, 0, 'B1'),
  t2a: seat('t2', 1.54, 9.95, F + .55, 0, 'Sc'), t2b: seat('t2', .36, 10.0, undefined, 1, 'floor2'), t2c: seat('t2', 1.02, 10.5, F, 0, 'floor2'),
  t3a: seat('t3', T.t3[0] - .52, T.t3[1] + .42, to(-.52, .42, .1, -.25), 0, 'aisle3'), t3b: seat('t3', T.t3[0] + .62, T.t3[1] + .1, undefined, 1, 'R1'),
  t4a: seat('t4', 1.95, 10.42, F - .8, 0, 'aisle2'), t4b: seat('t4', 3.05, 10.15, F + .85, 1, 'Sd'), t4c: seat('t4', 2.8, 10.74, undefined, 1, 'aisle2'),
  t5a: seat('t5', 1.0, 11.85, F + .5, 0, 'aisle2'),
  t6a: seat('t6', t6[0] - .5, t6[1] + .45, undefined, 0, 'W6'), t6b: seat('t6', t6[0] + .6, t6[1] + .2, undefined, 1, 'R2'),
  t7a: seat('t7', T.t7[0] - .12, T.t7[1] + .66, F + .1, 0, 'L3'), t7b: seat('t7', T.t7[0] + .64, T.t7[1] - .1, undefined, 1, 'L00'),
  t8a: seat('t8', T.t8[0] - .1, T.t8[1] + .66, F + .1, 1, 'L4'), t8b: seat('t8', T.t8[0] + .64, T.t8[1] - .12, undefined, 0, 'L3'),
  t9a: seat('t9', T.t9[0] - .5, T.t9[1] + .45, undefined, 1, 'W9'), t9b: seat('t9', T.t9[0] + .6, T.t9[1] + .2, undefined, 0, 'R3'),
  i1a: seat('i1', -3.52, 13.5, HALF - .2, 0, 'in1'), i1b: seat('i1', -2.34, 13.5, -HALF - .2, 1, 'inn'), i2a: seat('i2', -.2, 13.5, HALF + .2, 1, 'inn'), i2b: seat('i2', .94, 13.5, -HALF + .2, 0, 'in2')
}
for (const [k, s] of Object.entries(SEATS)) s.h = k[0] === 'i' ? .16 : undefined
SEATS.t1c.home = 'spareB'; SEATS.t2c.home = 'spareA'; SEATS.t4c.home = 'spareC' // spare chairs wait at the wall
const spot = (x, z, yaw, y) => ({ x, z, yaw, y })
// The flower cart, and where its owner stands to set her pails out along the front of it: flA and flB for the near row, flC for the far one, flP by the parasol.
export const CART = [-6.1, 9.45, .25], cartAt = (x, z) => [CART[0] + Math.cos(CART[2]) * x + Math.sin(CART[2]) * z, CART[1] - Math.sin(CART[2]) * x + Math.cos(CART[2]) * z]
// Each pail: where it stands on the ground beside the cart, where it rides on it, which flowers, from what size of stall, and where she stands to lift it.
export const PAILS = [[-.35, -.55, -.405, 1, 1, 'flB'], [.2, -.6, .135, 4, 1, 'flA'], [.72, -.5, .675, 2, 2, 'flA'], [-.86, -.45, -.675, 0, 2, 'flB'], [0, -1.0, -.135, 3, 3, 'flC'], [.55, -.97, .405, 5, 3, 'flC']]
const by = (x, z, yaw) => { const [a, b] = cartAt(x, z); return spot(a, b, CART[2] + yaw) }, stallSpots = { flR: by(1.3, -.4, F), flA: by(.46, -1.12, 0), flB: by(-.6, -1.06, 0), flC: by(.28, -1.55, 0), flP: by(.82, .82, -F / 2 - .7) }
export const SPOTS = {
  floor: spot(-.81, 9.2, F + .28), floor2: spot(.2, 10.7, F - .3), door: spot(-.55, 11.9, F - .55), step: spot(-1.3, 12.3, F), jamb: spot(-2.0, 11.98, F + .3), post2: spot(...left(1.6, .45), F + .55), bar: spot(-1.4, 13.9, 0, .16), zinc: spot(1.1, 15.75, F - .1, .16), serve1: spot(-1.5, 15.6, F, .16), serve2: spot(-.55, 15.6, F, .16), zA: spot(-2.85, 15.62, F, .16), zB: spot(.35, 15.62, F, .16), zC: spot(-.35, 15.62, F, .16), zD: spot(.95, 15.62, F, .16), zE: spot(-3.52, 15.62, F, .16),
  barA: spot(-2.95, 14.66, .2, .16), barB: spot(.35, 14.6, -.4, .16), barC: spot(-.35, 14.64, .1, .16), barD: spot(1.0, 14.62, -.2, .16), barE: spot(-3.62, 14.66, .1, .16), hatch1: spot(-1.98, 14.62, .08, .16), hatch2: spot(-1.03, 14.62, -.02, .16),
  stall: spot(-5.08, 9.75, F - .7), buyer: spot(-4.26, 9.35, -F / 2 - .5), ...stallSpots, tree1: spot(6.1, 10.5, F - .75), tree2: spot(6.75, 10.4, F + .75), cry: spot(6.2, 8.0, F + .7), beat: spot(-5.95, 10.75, F - .25), pramstop: spot(-4.55, 10.82, -HALF),
  // the trader's place and its customers, the heap of leaves (or the snowman), and the people about them
  lampN: spot(2.35, 5.7, F - .06), roast: spot(5.62, 9.85, F + .45), roastbuy: spot(4.7, 8.98, 1.11), roastkid: spot(4.86, 8.84, .8), heap: spot(4.62, 8.28, 1.6), heapside: spot(3.9, 8.15, 1.5), leap: spot(5.32, 8.2, F - .4), sn0: spot(4.72, 8.0, 1.3), sn1: spot(5.95, 8.0, -1.3), sn2: spot(5.0, 7.62, .55), oops: spot(-.2, 7.5, .1), caught: spot(1.2, 7.35, -HALF),
  win0: spot(-3.05, 12.0, 0), win1: spot(-2.45, 12.0, 0), win2: spot(...right(1.7, .55), -1.08), post: spot(...right(.9, .66), -1.08), mugA: spot(-4.2, 8.45, F - .3), mugB: spot(3.6, 8.55, F + .2),
  carol0: spot(-5.75, 9.1, F - .6), carol1: spot(-5.3, 9.6, F - .35), carol2: spot(-4.75, 9.85, F - .2), carol3: spot(-4.2, 9.95, F), carol4: spot(-4.55, 9.25, F - .15), front0: spot(-3.15, 8.8, to(-3.15, 8.8, -4.9, 9.6)), front1: spot(-2.75, 8.2, to(-2.75, 8.2, -4.9, 9.6)), front2: spot(-6.7, 8.3, to(-6.7, 8.3, -4.9, 9.6)),
  xm: spot(.15, 8.45, F), ...Object.fromEntries([[-.8, 8.3], [-.5, 7.7], [.75, 7.68], [1.12, 8.25], [-1.35, 7.85]].map(([x, z], i) => ['xk' + i, spot(x, z, to(x, z, .15, 8.45))])),
  ...Object.fromEntries([[-2.75, 8.0, -2.35, 8.4], [-1.85, 8.15, -2.35, 8.4], [-2.4, 8.85, -2.35, 8.3], [-.35, 8.3, .1, 8.1], [.62, 8.25, .1, 8.1], [.1, 7.6, .12, 8.2], [2.2, 8.2, 2.7, 8.35], [3.15, 8.4, 2.7, 8.3]].map(([x, z, X, Z], i) => ['ny' + i, spot(x, z, to(x, z, X, Z))])),
  ...Object.fromEntries([[-2.05, 6.7], [.4, 6.5], [2.6, 7.0], [-2.9, 7.95], [-.45, 7.85]].flatMap(([x, z], i) => [['dn' + i + 'a', spot(x - .21, z, HALF)], ['dn' + i + 'b', spot(x + .21, z, -HALF)]])), beat2: spot(4.35, 11.35, F + .5),
  balcony: spot(-1.62, 12.0, F + .3, 4.5), rail: spot(.22, 12.02, F - .3, 4.5),
  // where the waiter stands to serve each table, behind it if he can and in front if a friend has pulled up a chair there
  s1: spot(-2.1, 10.3, F), s1f: spot(-2.2, 9.1, 0), s2: spot(.94, 10.35, F), s2f: spot(.95, 9.14, 0), s3: spot(4.67, 12.8, .45), s4: spot(2.56, 10.55, F + .15), s4f: spot(2.45, 9.34, 0), s5: spot(.42, 10.95, .3), s6: spot(4.64, 15.14, .1), s7: spot(-6.04, 13.83, -.15), s8: spot(-7.36, 15.92, -.3), s9: spot(6.0, 17.8, .1), si1: spot(-2.92, 14.1, F, .16), si2: spot(.36, 14.08, F, .16),
  // out of the rain, along the front and just inside
  sh1: spot(-2.5, 12.05, F), sh2: spot(-3.05, 12.0, F + .2), sh3: spot(-3.97, 12.3, F + .45), sh4: spot(1.72, 12.1, F - .2), sh5: spot(2.3, 12.35, F - .3), sh6: spot(2.9, 12.75, F - .4), sh7: spot(...left(.75, .42), F + .5),
  // odds and ends of the street
  spareA: spot(.18, 12.16, F), spareB: spot(...left(1.0, .42), F + .5), spareC: spot(...right(2.0, .45), F - .5), music: spot(-5.0, 9.35, F * .7), hat: spot(-2.6, 8.4, 0), easel: spot(3.55, 7.9, -.55), ear1: spot(-3.98, 9.85, to(-3.98, 9.85, -5.0, 9.35)), ear2: spot(-4.75, 10.75, to(-4.75, 10.75, -5.0, 9.35)), ear3: spot(-5.95, 10.2, to(-5.95, 10.2, -5.0, 9.35)), ear4: spot(-5.6, 8.55, to(-5.6, 8.55, -5.0, 9.35)), taxi: spot(7.0, 14.5, F - .3), taxi2: spot(...right(4.55, 5.35), F + .1), lampR: spot(6.05, 14.45, .45), lampL: spot(...left(8.55, 3.1), -1.2), cat1: spot(-.1, 12.25, F - .4), kiosk: spot(-4.75, 8.95, -F / 2 - .3), sw1: spot(3.1, 8.9, -F / 2 - .5), sw2: spot(.7, 8.82, -F / 2 - .4), sw3: spot(-1.7, 8.82, -F / 2 - .5), sw4: spot(-2.7, 7.55, -F / 2 - .4), tail: spot(4.55, 6.75, -F / 2), farewell: spot(-1.95, 9.05, .7), lampwait: spot(-3.1, 7.9, .5)
}
{ const up = (name, side, s, o, y, turn) => { const [x, z] = side(s, o), n = side === left ? nL : nR; SPOTS[name] = spot(x, z, Math.atan2(n[0], n[1]) + turn, y) }; up('upL1', left, 3.4, .46, 4.5, .2); up('upR1', right, 3.6, .46, 4.5, -.3); up('upL2', left, 7.8, .42, 7.84, 0); up('upR2', right, 7.4, .42, 7.84, 0) }
// Which spot serves which table.
export const SERVE = { t1: ['s1', 's1f'], t2: ['s2', 's2f'], t3: ['s3'], t4: ['s4', 's4f'], t5: ['s5'], t6: ['s6'], t7: ['s7'], t8: ['s8'], t9: ['s9'], i1: ['si1'], i2: ['si2'] }
// Where people can walk.
export const NODES = {
  farL: left(62, 2.6), midL: left(20, 2.5), L4: left(7.4, 2.9), L2: left(8.6, 2.6), L3: left(4.2, 3.3), L1: left(3.0, 3.4), gapL: [-3.62, 10.5], K1: [-3.5, 8.65], K2: [-1.2, 8.05], K3: [1.9, 8.05], K4: [4.15, 9.1], R0: [5.0, 11.4], R1: right(3.0, 4.35), RL: [5.5, 14.8], R2: right(6, 2.92), R3: right(8.4, 2.92), midR: right(14, 2.5), farR: right(62, 2.5),
  west: [-8.6, 7.7], M1: [-3.2, 7.7], M2: [1.6, 7.55], M3: [5.0, 7.2], east: [8.4, 7.2], oppR: right(62, 9.7), O1: right(12, 9.5), O2: [9.2, 11.9], E2: [9.6, 9.3], oppL: left(62, 9.7), oppL2: left(17, 9.6), oppL3: left(13, 9.6),
  aisle: [-.35, 10.6], aisle2: [1.85, 11.3], aisle3: [3.6, 11.7], aisle4: [3.85, 13.0], aisle5: [3.95, 14.4], B1: [-1.2, 10.8], B2: [-2.4, 11.3], B3: [-3.55, 11.3], L0: [-4.7, 12.25], L00: [-5.4, 13.3], W6: right(5.9, 1.3), W9: right(8.9, 1.3), Sa: [-2.2, 8.95], Sb: [.35, 9.0], Sc: [1.75, 9.02], Sd: [3.1, 9.2],
  inn: [-1.3, 13.35], sill: [-1.12, 11.55], in1: [-2.2, 14.1], in2: [-.3, 14.08], behind: [1.9, 15.8], yard: [2.6, 16.6], X1: right(11, 6.3), X2: right(5, 6.8), X3: right(2.4, 6.0), roadW: [-14, 6.2], roadE: [14, 6.2], road1: [6.5, 6.4], dray: [2.7, 6.75], road2: [-6, 6.3]
}
for (const [k, s] of Object.entries(SPOTS)) NODES[k] = [s.x, s.z]
// Beside every chair is the place where its sitter arrives, on the side they come from.
for (const [k, s] of Object.entries(SEATS)) { const [nx, nz] = NODES[s.near], px = Math.cos(s.yaw), pz = -Math.sin(s.yaw), d = Math.sign((nx - s.x) * px + (nz - s.z) * pz) || 1; s.by = [s.x + px * d * .46, s.z + pz * d * .46]; s.hand = d; NODES[k] = s.by }
export const LINKS = [['farL', 'midL'], ['midL', 'L2'], ['L2', 'L4'], ['L4', 'L3'], ['L3', 'L1'], ['L1', 'gapL'], ['gapL', 'K1'], ['K1', 'K2'], ['K2', 'K3'], ['K3', 'K4'], ['K4', 'R0'], ['R0', 'R1'], ['R1', 'RL'], ['RL', 'R2'], ['R2', 'R3'], ['R3', 'midR'], ['midR', 'farR'], ['west', 'M1'], ['M1', 'M2'], ['M2', 'M3'], ['M3', 'east'], ['M1', 'K1'], ['M2', 'K3'], ['M3', 'K4'], ['oppR', 'O1'], ['O1', 'O2'], ['O2', 'E2'], ['oppL', 'oppL2'], ['oppL2', 'oppL3'],
  ['K2', 'floor'], ['floor', 'aisle'], ['aisle', 'sill'], ['sill', 'door'], ['sill', 'step'], ['step', 'inn'], ['inn', 'bar'], ['aisle', 'floor2'], ['floor2', 'aisle2'], ['aisle2', 'aisle3'], ['aisle3', 'R0'], ['aisle3', 'aisle4'], ['aisle4', 'aisle5'], ['aisle', 'B1'], ['B1', 'B2'], ['B2', 'B3'], ['B3', 'gapL'], ['B3', 'L0'], ['L0', 'L00'], ['L00', 'L1'], ['K1', 'Sa'], ['Sa', 'floor'], ['floor', 'Sb'], ['Sb', 'Sc'], ['Sc', 'Sd'], ['Sd', 'K4'], ['R2', 'W6'], ['R3', 'W9'], 
  ...Object.entries(SEATS).map(([k, s]) => [k, s.near]),
  ['bar', 'in1'], ['bar', 'in2'], ['bar', 'hatch1'], ['bar', 'hatch2'], ['in1', 'barA'], ['in1', 'barE'], ['in1', 'si1'], ['in2', 'si2'], ['in2', 'barC'], ['in2', 'barB'], ['si2', 'barD'], ['zE', 'zA'], ['zA', 'serve1'], ['serve1', 'serve2'], ['serve2', 'zC'], ['zC', 'zB'], ['zB', 'zD'], ['zD', 'zinc'], ['zinc', 'behind'], ['behind', 'yard'],
  ['B1', 's1'], ['B2', 's1'], ['Sa', 's1f'], ['floor2', 's2'], ['Sb', 's2f'], ['aisle3', 's3'], ['aisle4', 's3'], ['aisle2', 's4'], ['Sc', 's4f'], ['Sd', 's4f'], ['floor2', 's5'], ['aisle5', 's6'], ['s6', 'RL'], ['L00', 's7'], ['s7', 'L1'], ['L3', 's8'], ['R2', 's9'],
  ['gapL', 'stall'], ['stall', 'flR'], ['stall', 'flP'], ['flR', 'flA'], ['flA', 'flB'], ['flA', 'flC'], ['flB', 'flC'], ['K1', 'buyer'], ['R0', 'tree1'], ['tree1', 'tree2'], ['O2', 'tree2'], ['M3', 'cry'], ['L1', 'beat'], ['R0', 'beat2'], ['jamb', 'B2'], ['post2', 'L0'], ['jamb', 'step'], ['jamb', 'sill'], ['B2', 'sh1'], ['B3', 'sh2'], ['B3', 'sh3'], ['L0', 'sh7'], ['aisle2', 'sh4'], ['aisle2', 'sh5'], ['aisle3', 'sh6'], ['aisle', 'spareA'], ['door', 'spareA'], ['L0', 'spareB'], ['aisle4', 'spareC'], ['K1', 'music'], ['gapL', 'ear2'], ['gapL', 'pramstop'], ['M3', 'lampN'], ['M2', 'lampN'], ['M1', 'lampN'], ['M3', 'roast'], ['K4', 'roastbuy'], ['M3', 'roastkid'], ['M3', 'heap'], ['sw1', 'heap'], ['M3', 'heapside'], ['heapside', 'leap'], ['M3', 'sn0'], ['M3', 'sn2'], ['M3', 'sn1'], ['east', 'sn1'], ['M2', 'oops'], ['K2', 'oops'], ['M2', 'caught'], ['B3', 'win0'], ['B2', 'win1'], ['aisle3', 'win2'], ['aisle3', 'post'], ['aisle2', 'post'], ['K1', 'mugA'], ['K4', 'mugB'], ['K1', 'carol4'], ['K1', 'carol0'], ['gapL', 'carol3'], ['gapL', 'carol2'], ['gapL', 'carol1'], ['K1', 'front0'], ['K1', 'front1'], ['M1', 'front2'],
  ['K2', 'xm'], ['K3', 'xm'], ...[0, 1, 2, 3, 4].map(i => [i === 2 || i === 3 ? 'K3' : 'K2', 'xk' + i]), ...[0, 1, 2, 3].map(i => ['K2', 'ny' + i]), ...[4, 5, 6, 7].map(i => ['K3', 'ny' + i]), ...['a', 'b'].flatMap(s => [['M1', 'dn0' + s], ['M2', 'dn1' + s], ['M2', 'dn2' + s], ['K1', 'dn3' + s], ['K2', 'dn4' + s]]), ['gapL', 'ear1'], ['ear2', 'ear3'], ['K1', 'ear4'], ['M3', 'easel'], ['K3', 'easel'], ['R1', 'taxi'], ['RL', 'lampR'], ['taxi', 'taxi2'], ['L2', 'lampL'], ['L4', 'lampL'], ['step', 'cat1'], ['K1', 'kiosk'], ['K2', 'hat'], ['K4', 'sw1'], ['sw1', 'sw2'], ['sw2', 'sw3'], ['sw3', 'sw4'], ['sw4', 'M1'], ['M3', 'tail'], ['K4', 'tail'], ['K2', 'farewell'], ['K1', 'farewell'], ['M1', 'lampwait'], ['roadE', 'road1'], ['road1', 'dray'], ['dray', 'road2'], ['road2', 'roadW']]
// Things that stand still and take up room: [x, z, radius]. People step round them.
export const BLOCKS = [...Object.values(TABLES).map(([x, z]) => [x, z, .33]), [6.42, 9.25, .32], [5.35, 9.29, .26], [-7.3, 9.75, .78], [...right(4.6, 3.55), .16], [...left(9, 3.55), .16], [...right(15, 3.4), .25], [...right(25, 3.4), .25], [...left(19, 3.4), .25], ...[5.75, 7.3, 8.85].map(s => [...right(s, 4.25), .74])]
// For somebody walking: up or down a kerb is a step taken over half a metre of the way, not a jump.
export function tread(x, z, yaw) { const dx = Math.sin(yaw), dz = Math.cos(yaw), here = level(x, z); if (level(x - dx * .3, z - dz * .3) === here && level(x + dx * .3, z + dz * .3) === here) return here; let h = 0; for (let i = -4; i <= 4; i++) h += level(x + dx * i * .075, z + dz * i * .075); return h / 9 }
