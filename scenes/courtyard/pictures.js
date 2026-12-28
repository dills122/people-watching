// What Vera paints: whatever she has seen out of her window lately. Each picture is a list of layers, and she puts them on one at a
// time over the week or two that it takes her. A canvas is 72 wide and 68 high, measured from its top left corner. She works down
// this list in order, about twenty-seven a year, so it is a year and more before anything comes round again. Add to it anywhere
// after the concept's own, which has to stay where it is (CONCEPT): that is the one on the easel in the picture's week.
import { blobPoints, clipBox } from './pen.js'
import { INK, CREAM, BUTTER, MUST, TANG, HOT, PINK, TURQ, TEAL, DEEP, PLUM, OLIVE, WHITE, BLUE, rng } from './art.js'
import { flying } from './things.js'

// The brushes: each takes the pen last, so that a picture reads as a list of what is on it.
const X0 = 73, Y0 = -91, all = [[0, 0], [72, 0], [72, 68], [0, 68]]
const within = ([a, b], [c, d]) => { let s = 0, e = 1; for (const [p, v, lo, hi] of [[a, c - a, 0, 72], [b, d - b, 0, 68]]) { if (!v) { if (p < lo || p > hi) return null; continue } const x = (lo - p) / v, y = (hi - p) / v; s = Math.max(s, Math.min(x, y)); e = Math.min(e, Math.max(x, y)) } return s < e ? [[a + (c - a) * s, b + (d - b) * s], [a + (c - a) * e, b + (d - b) * e], e < 1] : null }
const paint = (points, c, round) => q => q.fill(q.cut(round ? blobPoints(points.map(q.at), round) : points.map(q.at)), c)
const ground = c => paint(all, c), band = (v0, v1, c, tilt = 0) => paint([[0, v0], [72, v0 - tilt], [72, v1 - tilt], [0, v1]], c), slab = (u, v, w, h, c, k = 1) => paint([[u, v + k], [u + w, v], [u + w - k, v + h], [u + k, v + h - k]], c), shape = (points, c, round = .7) => paint(points, c, round)
const disc = (u, v, a, c, b = a) => q => q.oval(...q.at([u, v]), a, b, c), ring = (u, v, a, w, c, b = a) => q => q.ring(...q.at([u, v]), a, b, w, c), line = (points, w, c = INK) => q => { // cut off at the edge of the canvas, like everything else
  for (let i = 1, run = []; i < points.length; i++) { const cut = within(points[i - 1], points[i]); if (cut) { if (!run.length) run.push(cut[0]); run.push(cut[1]) } if (run.length && (!cut || cut[2] || i === points.length - 1)) { q.ln(run.map(q.at), w, c); run = [] } }
}
const many = (...list) => q => list.forEach(f => f(q)), dabs = (seed, n, box, size, colours) => q => { const R = rng(seed); for (let i = 0; i < n; i++) { const u = box[0] + R() * box[2], v = box[1] + R() * box[3], s = size * (.7 + .6 * R()); q.oval(...q.at([u, v]), s, s * .8, colours[i % colours.length]) } }
const rough = (c, al, lean = 0) => q => q.strokes(all.map(q.at), 0, c, al, lean)
const figure = (u, v, h, top, foot, skin = '#c98a68') => q => { disc(u, v - h * .87, h * .12, skin)(q); shape([[u - h * .13, v - h * .74], [u + h * .13, v - h * .74], [u + h * .12, v - h * .4], [u - h * .12, v - h * .4]], top, .3)(q); shape([[u - h * .11, v - h * .42], [u + h * .11, v - h * .42], [u + h * .16, v], [u - h * .16, v]], foot, .2)(q) }

export const CONCEPT = 8
export const PICTURES = [
  [ground(PLUM), q => { for (let i = 0; i < 6; i++) slab(5 + i % 3 * 23, 7 + (i / 3 | 0) * 30, 16, 20, [MUST, INK, HOT, TURQ, BUTTER, MUST][i], 0)(q) }, line([[2, 64], [70, 60]], 3)], // our windows
  [band(28, 68, TEAL, 4), disc(51, 19, 13, TANG), q => { for (let i = 0; i < 4; i++) line([[5 + i * 5, 39 + i * 7], [27, 36 + i * 7], [65 - i * 4, 41 + i * 7]], 2.4, i % 2 ? CREAM : DEEP)(q) }], // the river
  [shape([[1, 51], [23, 31], [71, 41], [71, 71], [1, 71]], OLIVE, .6), q => q.tube([[7, 45], [31, 37], [51, 25], [65, 11]].map(q.at), [2, 3, 5, 15], MUST, 1.2), many(disc(19, 13, 3.4, HOT), disc(33, 7, 3.4, HOT), disc(11, 25, 3.4, HOT))], // the horn next door
  [ground('#d8925a'), many(slab(30, 26, 26, 21, INK), slab(33, 47, 3, 21, INK), slab(50, 47, 3, 21, INK)), paint([[26, 27], [43, 8], [60, 26]], INK), band(60, 68, DEEP), disc(12, 14, 6, BUTTER)], // the water tower, late
  [ground('#a9cdd0'), q => flying(q, ...q.at([39, 37]), 27, 1, WHITE, .9), band(59, 68, '#a8563c', 4)], // the white hen
  [ground(INK), slab(42, 14, 17, 23, BUTTER), slab(47, 20, 5, 17, INK), many(slab(10, 40, 9, 12, '#4a3a5a'), slab(24, 14, 9, 12, '#3a3448'), slab(12, 12, 6, 10, '#3a3448')), line([[0, 58], [72, 55]], 1.6, '#6a5a7a')], // one light on
  [ground('#cfe2dc'), line([[0, 14], [36, 20], [72, 10]], 1.6), many(slab(5, 16, 18, 27, WHITE), slab(27, 20, 9, 15, PINK), slab(40, 18, 14, 32, MUST), slab(58, 13, 10, 20, TEAL)), line([[7, 43], [21, 42]], 1.2, '#8aa8a8')], // washing
  [ground(MUST), shape([[16, 66], [14, 40], [28, 26], [44, 28], [54, 44], [56, 66]], INK, .8), many(disc(44, 23, 9.5, INK), paint([[36, 18], [37, 6], [44, 14]], INK), paint([[45, 14], [52, 6], [53, 19]], INK)), many(disc(41, 22, 1.5, BUTTER), disc(48, 22, 1.5, BUTTER)), line([[16, 62], [4, 56], [6, 40]], 3.6)], // the landing cat
  [shape([[3, 21], [27, 1], [45, 25], [25, 45]], HOT), rough(MUST, .6, -30), many(paint([[31, 67], [47, 17], [69, 31], [59, 67]], DEEP), disc(19, 55, 9, MUST)), line([[5, 61], [27, 33], [65, 7]], 4)], // the concept's
  [ground(OLIVE), many(paint([[8, 44], [28, 44], [25, 66], [11, 66]], '#b5583c'), paint([[36, 48], [54, 48], [51, 66], [39, 66]], '#c9683f')), dabs(5, 22, [4, 16, 28, 26], 4.4, [PINK, '#3f6a4c', HOT]), dabs(9, 16, [34, 26, 24, 20], 4, [BUTTER, '#3f6a4c', WHITE])], // Odessa's garden
  [ground('#8fa0a8'), q => { for (let i = 0; i < 12; i++) line([[i * 8 - 12, 0], [i * 8 - 26, 68]], 1.6, i % 3 ? '#c9d6d8' : '#5c6e7a')(q) }, shape([[18, 40], [22, 22], [38, 14], [54, 24], [57, 41], [46, 37], [38, 41], [28, 37]], INK, .5), line([[38, 38], [38, 60], [43, 62]], 2)], // rain, and somebody under it
  [ground(PINK), q => { for (let i = 0; i < 4; i++) line(i % 2 ? [[58, 14 + i * 14], [14, 27 + i * 14]] : [[14, 13 + i * 14], [58, 28 + i * 14]], 4.4, INK)(q) }, many(slab(2, 25, 68, 3, INK), slab(2, 53, 68, 3, INK)), slab(52, 38, 8, 14, TURQ)], // the iron stairs
  [ground(TURQ), many(disc(20, 22, 13, WHITE), disc(51, 27, 13, WHITE), disc(31, 53, 13, WHITE)), many(disc(20, 22, 7, HOT), disc(51, 27, 7, OLIVE), disc(31, 53, 7, MUST)), many(slab(56, 48, 4, 16, DEEP), slab(63, 48, 4, 16, DEEP))], // supper, from above
  [ground('#6a3a3a'), q => { for (let j = 0; j < 7; j++) for (let i = -1; i < 5; i++) slab(i * 17 + (j % 2) * 8, j * 10 + 1, 15, 8, ['#a8483a', '#8f3b34', '#b9583f'][(i * 2 + j + 9) % 3])(q) }, slab(26, 21, 20, 30, '#8fd0cc')], // brick
  [ground('#e9d9ee'), band(44, 68, '#8a6aa0'), shape([[6, 52], [20, 34], [44, 32], [64, 40], [70, 56], [40, 60]], BLUE, .8), many(shape([[4, 36], [20, 30], [24, 42], [8, 46]], WHITE, .7), disc(17, 34, 6, '#c98a68'))], // asleep in the afternoon
  [ground('#3f6a5a'), line([[8, 60], [12, 28], [36, 8], [60, 28], [64, 60]], 2.6, CREAM), figure(36, 60, 34, HOT, HOT), many(slab(4, 40, 6, 24, MUST), slab(62, 40, 6, 24, PINK))], // the rope
  [ground(WHITE), q => { for (let i = 0; i < 9; i++) line([[i * 8 + 4, 0], [i * 8 + 4, 68]], .9)(q) }, q => { for (const i of [0, 1, 3, 4, 5, 7]) slab(i * 8 + 9, 0, 5, 40, INK)(q) }, band(60, 68, HOT)], // Miss Finch
  [ground(BLUE), many(shape([[10, 42], [62, 42], [52, 62], [20, 62]], CREAM, .5), line([[20, 50], [52, 50]], 1.6, BLUE)), many(disc(24, 36, 9, TANG), disc(40, 33, 10, '#e98a3a'), disc(53, 38, 7, TANG)), line([[40, 24], [44, 18]], 1.6, '#3f5a3c')], // oranges
  [ground('#22304e'), disc(48, 20, 11, '#f4efdc'), many(slab(6, 40, 12, 28, INK), slab(24, 48, 9, 20, INK), slab(50, 44, 16, 24, INK)), many(slab(8, 34, 3, 6, '#7a4a3a'), slab(13, 34, 3, 6, '#7a4a3a'), slab(55, 37, 4, 7, '#7a4a3a')), line([[0, 66], [72, 64]], 3)], // the moon and the chimneys
  [ground('#f3f0ea'), many(line([[14, 0], [12, 44]], 3.4), line([[13, 22], [28, 8]], 2), line([[12, 32], [2, 18]], 1.8)), band(50, 68, '#cfdbe4', 3), many(figure(48, 56, 18, HOT, INK), line([[30, 62], [42, 57]], 1.4, '#9fb0c0'))], // snow
  [ground('#b79ab4'), q => { [[14, 14], [40, 10], [60, 22], [24, 32], [48, 38], [12, 52], [36, 56], [62, 54]].forEach(([u, v], i) => line([[u - 8, v - 4], [u, v + 1], [u + 8, v - 5]], 3, [WHITE, '#6c7a88', '#d9d3cf', WHITE][i % 4])(q)) }, slab(0, 62, 72, 6, PLUM)], // pigeons
  [ground('#5a4034'), shape([[8, 26], [64, 26], [58, 56], [14, 56]], TURQ, .7), shape([[10, 24], [36, 18], [62, 24], [36, 32]], '#dcefee', .8), many(disc(30, 16, 7, '#7a4a34'), disc(44, 21, 4, WHITE), disc(20, 22, 4, WHITE), disc(52, 23, 3, WHITE))], // bath night
  [ground(CREAM), ring(36, 36, 27, 6, PINK), ring(36, 36, 18, 5, HOT), many(ring(36, 36, 9, 4, MUST), disc(36, 36, 3, INK))], // the hoop
  [ground('#7fb8d0'), many(paint([[40, 6], [56, 22], [42, 40], [27, 22]], HOT), paint([[40, 6], [42, 40], [27, 22]], BUTTER)), line([[42, 40], [36, 50], [44, 58], [34, 66]], 1.6), many(disc(38, 48, 2.6, WHITE), disc(41, 57, 2.6, WHITE))], // a kite
  [ground('#c9b48a'), many(slab(24, 44, 26, 24, '#4a6a5a'), shape([[22, 14], [36, 6], [50, 14], [54, 40], [44, 36], [28, 36], [18, 40]], INK, .7)), disc(36, 25, 12, '#a9b88a', 15), many(line([[29, 22], [33, 22]], 1.8), line([[39, 22], [43, 22]], 1.8), line([[36, 24], [34, 31], [37, 32]], 1.4, '#5a6a4a'), line([[31, 36], [41, 36]], 2, HOT))], // the sitter, green
  [ground('#7a3430'), many(slab(8, 22, 44, 28, '#e8b63a'), slab(50, 30, 16, 20, '#e8b63a')), many(slab(54, 33, 9, 8, '#cfe2dc'), slab(12, 28, 34, 3, INK)), many(disc(20, 52, 6, INK), disc(56, 52, 6, INK))], // the van
  [ground('#1e1a24'), dabs(21, 26, [12, 24, 48, 38], 6, [HOT, TANG, '#8a2f2a', MUST]), dabs(4, 12, [18, 4, 36, 26], 2, [BUTTER, TANG])], // the boiler, with the door open
  [ground('#e6dcc8'), q => [HOT, TEAL, MUST, PLUM, OLIVE, PINK, BLUE].forEach((c, i) => many(slab(4 + i * 9.6, 14 + i * 7 % 13, 7, 40 - i * 5 % 11, c), slab(3 + i * 9.6, 12 + i * 7 % 13, 9, 3, '#8a5a34'))(q))], // Rosa's threads
  [ground('#d99a2e'), many(line([[24, 8], [24, 64]], 4, BLUE), line([[24, 38], [52, 38]], 6, BLUE), line([[52, 38], [52, 64]], 4, BLUE), line([[24, 12], [27, 36]], 7, BLUE)), band(60, 68, '#8a4a30')], // a chair with nobody in it
  [ground('#d9e4d0'), line([[34, 68], [32, 44], [36, 20]], 5, '#5a4034'), many(line([[34, 44], [14, 26]], 3, '#5a4034'), line([[34, 36], [56, 18]], 3, '#5a4034')), dabs(14, 34, [4, 4, 62, 32], 5, ['#4f8a56', '#7fae5a', '#2f6a5a'])], // the tree
  [ground('#e58b6a'), band(30, 68, '#7a4a6a', 6), many(figure(24, 56, 34, INK, INK, INK), figure(46, 54, 32, WHITE, HOT)), disc(58, 14, 7, BUTTER)], // dancing on the roof
  [ground(HOT), slab(8, 8, 56, 5, '#8f2a26'), many(figure(27, 60, 40, WHITE, DEEP), figure(47, 60, 38, BUTTER, BUTTER)), line([[32, 34], [43, 34]], 2.4, '#c98a68')], // the red room
  [ground('#46606a'), disc(36, 39, 22, '#e7b083', 27), shape([[11, 51], [9, 15], [36, 1], [63, 17], [61, 51], [53, 25], [19, 25]], HOT, .8), many(line([[25, 36], [31, 37]], 2.4), line([[41, 37], [47, 36]], 2.4), line([[29, 53], [36, 55], [44, 52]], 2.6, '#a8322a'))], // herself
  [ground(TEAL), many(slab(8, 10, 24, 50, DEEP), slab(12, 14, 16, 42, '#f0d28a')), figure(20, 56, 30, PLUM, PLUM), paint([[32, 60], [66, 68], [40, 68], [12, 66]], '#d9b86a')] // the front door, open
]
export function canvas(pen, X, Y, n, k) { // k: 0 a bare canvas, 1 done
  const list = PICTURES[n % PICTURES.length]; pen.cut = p => clipBox(p, X(X0), Y(Y0), X(X0 + 72), Y(Y0 + 68)); pen.at = ([u, v]) => [X(X0 + u), Y(Y0 + v)]
  for (const layer of list.slice(0, Math.ceil(list.length * k))) layer(pen)
}
