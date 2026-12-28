// What each room looks like with its light on, painted once by bake.js. `back` is behind the people, `front` is
// between them and us. u runs right from the window's left edge, v up (negative) from the sill, floor at F.
import { F } from './place.js'
import { INK, CREAM, BUTTER, MUST, TANG, HOT, PINK, TURQ, SEA, TEAL, DEEP, PLUM, OLIVE, WHITE, BLUE, mixc } from './art.js'

export function rooms(A) {
  const { flat, blob, oval, box, sides, col, tex, ln, rule, frame, slab, check, pendant, floorLamp, picture, plant, chair, glass, plate, wallStripe, wallDots, rr, pick, chance } = A
  const WOOD = '#7a3f2c', OAK = '#8a4a30', TAN = '#a8663c'
  const outline = (p, w = 1.1) => ln([...p, p[0]], w)
  const shape = (p, c, w = 1.1) => { col(flat(p), c); outline(p, w) }
  const sharp = (p, c, w = 1.1, open) => { if (c) col(flat(p), c); p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (!open || i < p.length - 1) rule(...a, ...b, w) }) }
  const soft = (p, c, k = .6, w = 1.1) => { col(blob(p, k), c); outline(p, w) }
  const ring = (x, y, a, b = a, w = 1) => { const g = A.g; g.save(); g.lineWidth = w; g.strokeStyle = INK; g.stroke(oval(x, y, a, b)); g.restore() }
  const books = (x, y, w, cs = [HOT, TEAL, CREAM, OLIVE, PLUM, TURQ]) => { let u = 0; while (u < w - 4) { const bw = rr(4, 7), h = rr(12, 18); slab(x + u, y - h, bw, h, pick(cs), .8); u += bw + .6 } }
  const legs = (x0, x1, y, y1, c = WOOD, t = 2) => { rule(x0, y, x0 - 2, y1, t, c); rule(x1, y, x1 + 2, y1, t, c) }
  const stove = (X, Y, u, c = WHITE) => { slab(X(u), Y(-34), 44, 50, c); rule(X(u), Y(-26), X(u + 44), Y(-26), 1); col(box(X(u + 6), Y(-20), 32, 22), DEEP); for (let i = 0; i < 4; i++) col(oval(X(u + 7 + i * 10), Y(-30), 2), HOT) }
  const kettle = (x, y, c = BLUE) => { soft([[x - 8, y], [x - 9, y - 7], [x - 4, y - 12], [x + 4, y - 12], [x + 9, y - 7], [x + 8, y]], c, .6); ln([[x + 8, y - 5], [x + 14, y - 11]], 2.4, c); ln([[x - 6, y - 11], [x, y - 18], [x + 6, y - 11]], 1.4) }
  const cupboard = (x, y, w, h, c, doors = 2) => { slab(x, y, w, h, c, 1.2); for (let i = 1; i < doors; i++) rule(x + w * i / doors, y, x + w * i / doors, y + h, 1); for (let i = 0; i < doors; i++) col(oval(x + w * (i + .5 + (i % 2 ? -.34 : .34)) / doors, y + h * .5, 1.3), INK) }
  const bed = (x, y, w, h, quilt, head = CREAM, d = 1) => { const hx = d > 0 ? x : x + w; slab(hx - 2, y - h - 16, 5, h + 16, head, 1.1); slab(x, y - h, w, h, quilt, 1.1); soft([[hx + d * 6, y - h], [hx + d * 7, y - h - 8], [hx + d * 25, y - h - 8], [hx + d * 27, y - h]], WHITE, .8, 1) }
  const armchair = (X, Y, u, c, d = 1, w = 56) => { const x = v => X(d > 0 ? u + v : u + w - v), p = [[x(4), Y(F + 4)], [x(0), Y(-40)], [x(12), Y(-48)], [x(20), Y(-18)], [x(w - 14), Y(-18)], [x(w - 12), Y(-28)], [x(w - 2), Y(-28)], [x(w), Y(F + 4)]], q = blob(p, .4); col(q, c); tex(q, 'streak', mixc(c, WHITE, .35), .5, 90); ln(p, 1.4) }
  const calendar = (x, y, c = HOT) => { slab(x, y, 15, 19, WHITE, 1); col(box(x + 1, y + 1, 13, 5, 0), c); for (let i = 0; i < 3; i++) rule(x + 3, y + 9 + i * 3, x + 12, y + 9 + i * 3, .6) }
  const radio = (x, y, c = OAK) => { slab(x, y - 15, 24, 15, c, 1.1); col(box(x + 3, y - 12, 10, 9, .2), MUST); for (let i = 0; i < 3; i++) rule(x + 4, y - 10 + i * 2.6, x + 12, y - 10 + i * 2.6, .6); col(oval(x + 18.5, y - 7.5, 3), CREAM) }
  const clock = (x, y, r = 7, c = WHITE) => { col(oval(x, y, r), c); ring(x, y, r); rule(x, y, x, y - r * .7, 1); rule(x, y, x + r * .55, y + 1.4, 1) }
  const jars = (x, y, w, cs = [HOT, TEAL, MUST, HOT, CREAM]) => { let i = 0; for (let u = 0; u < w - 6; u += 11, i++) slab(x + u, y - 10, 8, 10, cs[i % cs.length], .8) }
  const mug = (x, y, c) => { slab(x - 3, y - 6, 6, 6, c, .8); ln([[x + 3, y - 5], [x + 6, y - 3.5], [x + 3, y - 1.5]], 1) }
  const photo = (x, y, w, h, c = TURQ) => { slab(x, y, w, h, OAK, 1); col(box(x + 2, y + 2, w - 4, h - 4, .2), CREAM); col(oval(x + w / 2, y + h * .42, w * .15), c); col(flat([[x + w * .25, y + h - 2], [x + w * .5, y + h * .55], [x + w * .75, y + h - 2]]), c) }
  const tiles = (c1, c2, v0 = -60, v1 = -16) => (X, Y, w) => { for (let v = v1 - 10; v > v0; v -= 11) for (let u = 0; u < w; u += 11) col(box(X(u), Y(v), 10, 10, .2), ((u + v) / 11 | 0) & 1 ? c1 : c2) }
  const dado = (c, v = -30) => (X, Y, w) => { col(box(X(-6), Y(v), w + 12, F - v + 6, .3), c); rule(X(-6), Y(v), X(w + 6), Y(v), 1, mixc(c, INK, .5)) }
  const both = (...f) => (...a) => f.forEach(q => q(...a))
  const sink = (X, Y, u, w, c = WHITE) => { slab(X(u), Y(-26), w, 44, c); rule(X(u + w / 2), Y(-14), X(u + w / 2), Y(F), 1) }

  // A landing window on the stairs. On the left the steps come down toward us from the floor above; on the right they go on
  // down, away from us, and the flight above makes a sloping ceiling.
  const stairs = r => ({ wall: ['#e3b566', '#dcae64', '#d4a55e', '#cb9a56'][r], back(X, Y, w) {
    col(box(X(-4), Y(-26), w + 8, 44, .2), '#7d8f7c'); rule(X(-4), Y(-26), X(w + 4), Y(-26), 1)
    col(flat([[X(18), Y(-20)], [X(w + 5), Y(-20)], [X(w + 5), Y(F + 4)], [X(18), Y(F + 4)]]), '#4a3438')
    const n = 7; for (let i = 0; i < n; i++) { const v = -53 + i * (F + 53) / n, k = 4 - i * .5; slab(X(k), Y(v), 17 - k, (F + 53) / n + .5, i % 2 ? '#a8663c' : '#b5713f', .8); rule(X(k - .5), Y(v), X(17.5), Y(v), 1.3, '#e0a862') }
    rule(X(18), Y(-84), X(18), Y(F + 4), 2.4, WOOD); ln([[X(18), Y(-26)], [X(w + 4), Y(-8)]], 2.4, WOOD); for (const u of [24, 30]) rule(X(u), Y(-24 + (u - 18) * .8), X(u), Y(F), 1, WOOD)
  }, front(X, Y, w) { col(flat([[X(19), Y(-53)], [X(w + 5), Y(-53)], [X(w + 5), Y(-100)], [X(19), Y(-100)]]), '#a98257'); for (const v of [-62, -73, -84]) rule(X(19), Y(v), X(w + 5), Y(v), .8, '#7e5c40'); rule(X(18.5), Y(-53), X(w + 5), Y(-53), 1.6); rule(X(18.5), Y(-53), X(18.5), Y(-100), 1.4) } })
  return {
    s0: stairs(0), s1: stairs(1), s2: stairs(2), s3: stairs(3),
    // ------------------------------------------------------------ top floor
    a0: { wall: '#e8b551', back(X, Y) { // the student: books, a pennant, a bed that is mostly a shelf
      picture(X(20), Y(-90), 30, 20, (x, y, w, h) => col(flat([[x, y + 4], [x + w, y + h / 2], [x, y + h - 4]]), HOT)); slab(X(78), Y(-84), 60, 4, PLUM); books(X(80), Y(-84), 56)
      chair(X(46), Y(F), 1, WOOD) },
      front(X, Y) { slab(X(66), Y(-34), 82, 5, OAK); slab(X(132), Y(-29), 12, 45, WOOD)
        shape([[X(80), Y(-34)], [X(83), Y(-46)], [X(106), Y(-48)], [X(109), Y(-34)]], DEEP, 1.2)
        ln([[X(134), Y(-34)], [X(138), Y(-52)], [X(124), Y(-62)]], 1.8); shape([[X(112), Y(-58)], [X(118), Y(-67)], [X(127), Y(-64)], [X(128), Y(-57)]], HOT)
        slab(X(116), Y(-38), 18, 4, OLIVE, .9); slab(X(118), Y(-42), 16, 4, HOT, .9) } },
    b0: { wall: '#8ba0b0', back(X, Y) { // Odessa sleeps by day
      col(oval(X(70), Y(-70), 12, 15), '#c9d8d6'); ring(X(70), Y(-70), 12, 15, 1.4); slab(X(6), Y(-92), 20, 16, CREAM, 1); col(blob([[X(10), Y(-80)], [X(12), Y(-88)], [X(20), Y(-88)], [X(22), Y(-80)]], .6), HOT)
      slab(X(64), Y(-30), 24, 46, OAK); rule(X(64), Y(-14), X(88), Y(-14), .9); col(oval(X(76), Y(-22), 1.3), INK); slab(X(70), Y(-40), 6, 10, TURQ, .8) },
      front(X, Y) { bed(X(4), Y(F + 4), 62, 26, '#c96a52', OAK); for (let i = 0; i < 5; i++) col(box(X(32 + (i % 3) * 11), Y(-6 + (i > 2) * 10), 8, 7, .4), pick([MUST, CREAM, TEAL])) } },
    c0: { wall: BUTTER, paper: wallDots('#e59a4c'), back(X, Y) { floorLamp(X(66), Y(F), 78, HOT); picture(X(24), Y(-84), 26, 22)
      soft([[X(8), Y(F + 4)], [X(5), Y(-36)], [X(16), Y(-44)], [X(24), Y(-16)], [X(48), Y(-16)], [X(52), Y(-26)], [X(58), Y(-24)], [X(58), Y(F + 4)]], '#c9763f', .4, 1.3) } },
    d0: { wall: '#c9dccb', tx: 'streak', back(X, Y) { // the studio
      col(flat([[X(0), Y(-108)], [X(90), Y(-108)], [X(40), Y(14)], [X(0), Y(14)]]), WHITE, .45)
      for (const [u, w, h, c] of [[4, 30, 58, TANG], [12, 34, 44, DEEP], [22, 30, 34, PINK]]) { slab(X(u), Y(F - h), w, h, CREAM, 1.1); col(blob([[X(u + 5), Y(F - h + 8)], [X(u + w - 4), Y(F - h + 12)], [X(u + w - 8), Y(F - 8)], [X(u + 6), Y(F - 12)]], .6), c) }
      rule(X(78), Y(F), X(96), Y(-102), 3, WOOD); rule(X(136), Y(F), X(122), Y(-102), 3, WOOD); slab(X(68), Y(-22), 82, 5, WOOD)
      slab(X(72), Y(-92), 74, 70, WHITE, 1.6)
      slab(X(44), Y(-24), 24, 4, PLUM); rule(X(48), Y(-20), X(46), Y(F), 1.8, PLUM); rule(X(64), Y(-20), X(66), Y(F), 1.8, PLUM); slab(X(50), Y(-36), 9, 12, TURQ, 1); for (const k of [-3, 0, 4]) rule(X(54 + k * .5), Y(-36), X(54 + k), Y(-50), 1.3, WOOD) } },
    e0: { wall: SEA, paper: wallStripe('#b9d0a6'), back(X, Y) { // the card table
      pendant(X(75), Y(-108), Y(-86), MUST); photo(X(20), Y(-100), 17, 20, PLUM); clock(X(122), Y(-90), 8, CREAM)
      chair(X(26), Y(F), 1, '#6d3a2c'); chair(X(124), Y(F), -1, '#6d3a2c') },
      front(X, Y) { slab(X(48), Y(-33), 54, 5, OAK); rule(X(75), Y(-28), X(75), Y(F), 4, '#6d3a2c') } },
    f0: { wall: PINK, paper: wallDots('#f6c3ac', 16), back(X, Y) { // Peggy's
      slab(X(2), Y(-18), 56, 32, TURQ); slab(X(0), Y(-42), 5, 56, CREAM); col(blob([[X(6), Y(-18)], [X(8), Y(-27)], [X(24), Y(-27)], [X(26), Y(-18)]], .8), WHITE); col(oval(X(36), Y(-26), 6), TAN); col(oval(X(36), Y(-35), 4.6), TAN); col(oval(X(33), Y(-39), 1.8), TAN); col(oval(X(39), Y(-39), 1.8), TAN)
      picture(X(24), Y(-88), 24, 28) } },
    g0: { wall: '#efc058', paper: tiles('#f6d489', '#eab84a', -54), back(X, Y) { // the Beckers eat in here
      cupboard(X(2), Y(-104), 34, 26, '#dfe6d2'); calendar(X(42), Y(-92)); sink(X, Y, -4, 34, WHITE); ln([[X(20), Y(-26)], [X(20), Y(-36)], [X(12), Y(-36)], [X(12), Y(-31)]], 2, BLUE); kettle(X(2), Y(-27), HOT) },
      front(X, Y) { slab(X(34), Y(-24), 32, 4, HOT); legs(X(38), X(62), Y(-20), Y(F), '#6a7a80', 1.8); mug(X(44), Y(-24), TURQ) } },
    h0: { wall: '#e0a040', back(X, Y) { // and sit in here
      pendant(X(33), Y(-108), Y(-82), HOT, 1.1); picture(X(4), Y(-78), 18, 22); slab(X(48), Y(-60), 16, 24, CREAM, 1); clock(X(56), Y(-50), 5) },
      front(X, Y) { const p = [[X(2), Y(F + 4)], [X(0), Y(-22)], [X(8), Y(-28)], [X(14), Y(-10)], [X(54), Y(-10)], [X(58), Y(-26)], [X(66), Y(-22)], [X(66), Y(F + 4)]]; const q = blob(p, .4); col(q, '#5f8f88'); tex(q, 'streak', '#8fb9b0', .5, 90); ln(p, 1.3) } },
    // ------------------------------------------------------------ fourth floor
    a1: { wall: '#47798a', back(X, Y) { // the nursery
      col(oval(X(126), Y(-20), 34, 40), '#6fa0a4', .7); rule(X(114), Y(-108), X(114), Y(-82), .9); rule(X(98), Y(-80), X(130), Y(-84), 1.2); for (const [u, l, c, k] of [[98, 14, MUST, 0], [114, 18, HOT, 1], [130, 12, CREAM, 0]]) { rule(X(u), Y(-81), X(u), Y(-81 + l), .7); k ? col(oval(X(u), Y(-78 + l), 4), c) : col(flat([[X(u), Y(-84 + l)], [X(u + 4), Y(-77 + l)], [X(u - 4), Y(-77 + l)]]), c) }
      slab(X(86), Y(-14), 60, 30, '#c9dccb', .8) },
      front(X, Y) { slab(X(84), Y(-30), 62, 4, WHITE); for (let i = 0; i < 9; i++) rule(X(86 + i * 7.2), Y(-28), X(86 + i * 7.2), Y(F), 2, WHITE); rule(X(84), Y(-30), X(84), Y(F), 1.2) } },
    b1: { wall: OLIVE, back(X, Y) { slab(X(56), Y(-60), 26, 74, WOOD); rule(X(69), Y(-58), X(69), Y(F), 1); picture(X(18), Y(-88), 24, 20); slab(X(58), Y(-70), 20, 10, CREAM, .9)
      slab(X(-2), Y(-22), 40, 4, OAK); slab(X(2), Y(-38), 14, 16, HOT, .9); rule(X(2), Y(-33), X(16), Y(-33), .8, CREAM); col(oval(X(27), Y(-29), 7), TURQ); ring(X(27), Y(-29), 7, 7, .9) } },
    c1: { wall: TANG, back(X, Y) { slab(X(66), Y(-34), 22, 50, WOOD); rule(X(66), Y(-18), X(88), Y(-18), .8); slab(X(70), Y(-46), 14, 12, CREAM, 1); col(oval(X(77), Y(-40), 4), INK); slab(X(16), Y(-96), 24, 32, '#f3c878', 1.1); col(oval(X(28), Y(-84), 6), HOT); for (let i = 0; i < 3; i++) rule(X(20), Y(-74 + i * 3.4), X(36), Y(-74 + i * 3.4), 1, PLUM)
      soft([[X(4), Y(F + 4)], [X(2), Y(-14)], [X(10), Y(-18)], [X(44), Y(-16)], [X(48), Y(F + 4)]], PLUM, .4) } },
    d1: { wall: '#dd4a33', tx: 'streak', back(X, Y) { // the dance floor
      col(flat([[X(0), Y(0)], [X(210), Y(0)], [X(210), Y(20)], [X(0), Y(20)]]), '#a5342a')
      slab(X(14), Y(-22), 48, 30, WOOD); slab(X(14), Y(-26), 48, 5, TAN); rule(X(18), Y(8), X(16), Y(F + 2), 1.8); rule(X(58), Y(8), X(60), Y(F + 2), 1.8); const g = A.g; g.fillStyle = CREAM; for (let i = 0; i < 7; i++) g.fillRect(X(19 + i * 5.6), Y(-17), 3.2, 20); col(flat([[X(14), Y(-26)], [X(10), Y(-54)], [X(48), Y(-58)], [X(58), Y(-26)]]), WOOD, .55); col(oval(X(35), Y(-28), 15, 3.4), INK); col(oval(X(35), Y(-28.4), 4.5, 1.2), MUST); ln([[X(56), Y(-28)], [X(56), Y(-36)], [X(42), Y(-31)]], 1.6, CREAM)
      slab(X(6), Y(-86), 15, 15, TURQ, 1); slab(X(24), Y(-90), 15, 15, CREAM, 1); col(oval(X(31), Y(-82), 4), INK); floorLamp(X(196), Y(F), 72, BUTTER) } },
    e1: { wall: '#93c0b0', back(X, Y) { // Sal's shirts
      rule(X(84), Y(-98), X(148), Y(-98), 2); for (const [u, c] of [[100, CREAM], [122, '#e98a6c'], [141, '#a9c9cf']]) { ln([[X(u), Y(-98)], [X(u), Y(-93)]], 1); shape([[X(u - 13), Y(-84)], [X(u - 4), Y(-93)], [X(u + 4), Y(-93)], [X(u + 13), Y(-84)], [X(u + 9), Y(-78)], [X(u + 7), Y(-81)], [X(u + 8), Y(-54)], [X(u - 8), Y(-54)], [X(u - 7), Y(-81)], [X(u - 10), Y(-78)]], c, 1); rule(X(u), Y(-92), X(u), Y(-55), .7) }
      photo(X(24), Y(-88), 16, 20, '#c98a6c') },
      front(X, Y) { const b = [[X(34), Y(-25)], [X(34), Y(-31)], [X(122), Y(-31)], [X(134), Y(-28)], [X(122), Y(-25)]]; shape(b, CREAM, 1.2); rule(X(50), Y(-25), X(96), Y(F), 1.8); rule(X(104), Y(-25), X(58), Y(F), 1.8) } },
    f1: { wall: BUTTER, paper: wallStripe('#f3bf5c'), back(X, Y) { slab(X(8), Y(-60), 34, 74, '#d9e0cf'); rule(X(8), Y(-34), X(42), Y(-34), 1.2); rule(X(37), Y(-54), X(37), Y(-42), 2); pendant(X(70), Y(-108), Y(-96), TEAL); slab(X(98), Y(-76), 36, 3, OAK); jars(X(101), Y(-76), 34, [TEAL, CREAM, HOT]) } },
    g1: { wall: '#f3b65a', back(X, Y) { slab(X(12), Y(-74), 40, 3, OAK); jars(X(14), Y(-74), 38, [WHITE, HOT, TURQ]); for (const u of [18, 30, 42]) { rule(X(u), Y(-71), X(u), Y(-67), .8); mug(X(u), Y(-60), pick([HOT, WHITE, TURQ])) } sink(X, Y, 8, 54, '#cfe0d2'); kettle(X(50), Y(-27), TEAL) } },
    h1: { wall: '#e98a5a', back(X, Y) { floorLamp(X(56), Y(F), 74, BUTTER); photo(X(8), Y(-92), 20, 24, TEAL); armchair(X, Y, 2, '#4f7f88', 1, 44) } },
    // ------------------------------------------------------------ third floor
    a2: { wall: '#4d8493', tx: 'streak', back(X, Y) { // the television
      picture(X(20), Y(-98), 28, 18); slab(X(88), Y(-96), 22, 26, CREAM, 1); col(oval(X(99), Y(-84), 6), OLIVE)
      slab(X(108), Y(-54), 38, 40, WOOD); rule(X(112), Y(-14), X(110), Y(F), 2); rule(X(142), Y(-14), X(144), Y(F), 2); col(blob([[X(111), Y(-50)], [X(134), Y(-50)], [X(135), Y(-20)], [X(111), Y(-20)]], .35), '#6f8a88'); col(oval(X(140), Y(-44), 2), MUST); col(oval(X(140), Y(-36), 2), MUST); rule(X(126), Y(-54), X(112), Y(-84), 1.2); rule(X(128), Y(-54), X(142), Y(-82), 1.2) },
      front(X, Y) { const p = [[X(8), Y(F + 4)], [X(4), Y(-34)], [X(16), Y(-40)], [X(22), Y(-8)], [X(78), Y(-8)], [X(84), Y(F + 4)]]; col(blob(p, .5), '#7f8f3f'); ln([[X(4), Y(F)], [X(4), Y(-34)], [X(16), Y(-40)], [X(22), Y(-8)], [X(78), Y(-8)], [X(84), Y(F)]], 1.4) } },
    b2: { wall: '#f1dcae', back(X, Y) { slab(X(64), Y(-92), 26, 48, '#b9d3cd', 1.4); slab(X(60), Y(-26), 32, 40, OAK); rule(X(60), Y(-10), X(92), Y(-10), .9); slab(X(68), Y(-34), 5, 8, HOT, .9); slab(X(78), Y(-32), 8, 6, TURQ, .9)
      rule(X(4), Y(-88), X(22), Y(-88), 2, OAK); shape([[X(6), Y(-87)], [X(18), Y(-87)], [X(22), Y(-50)], [X(3), Y(-50)]], '#8f3c38', 1); for (let i = 0; i < 3; i++) col(oval(X(12), Y(-78 + i * 9), 1.2), MUST) } },
    c2: { wall: MUST, back(X, Y) { // Rosa's trade
      slab(X(20), Y(-90), 44, 3, WOOD); for (const [u, c] of [[22, HOT], [30, TURQ], [38, CREAM], [46, PLUM], [54, OLIVE]]) slab(X(u), Y(-98), 7, 8, c, .8); chair(X(74), Y(F), -1, WOOD) },
      front(X, Y) { slab(X(4), Y(-30), 54, 5, WOOD); rule(X(52), Y(-25), X(55), Y(F), 2, WOOD); col(blob([[X(8), Y(-31)], [X(8), Y(-48)], [X(14), Y(-52)], [X(34), Y(-50)], [X(38), Y(-31)], [X(31), Y(-31)], [X(29), Y(-43)], [X(17), Y(-43)], [X(15), Y(-31)]], .4), INK); col(oval(X(37), Y(-43), 3.6), CREAM); rule(X(20), Y(-52), X(20), Y(-58), 1.2); slab(X(17.5), Y(-61), 5, 7, HOT, .8) } },
    d2: { wall: '#f5cd6c', back(X, Y) { // the big table
      picture(X(26), Y(-90), 26, 24); slab(X(164), Y(-88), 24, 28, WOOD); clock(X(176), Y(-76), 7); pendant(X(105), Y(-108), Y(-88), HOT, 1.2); chair(X(38), Y(F), 1, WOOD); chair(X(194), Y(F), -1, WOOD); photo(X(132), Y(-92), 15, 18, HOT) },
      front(X, Y) { const tc = flat([[X(56), Y(-31)], [X(170), Y(-31)], [X(174), Y(4)], [X(158), Y(-2)], [X(140), Y(6)], [X(118), Y(-1)], [X(96), Y(6)], [X(74), Y(-1)], [X(52), Y(5)]]); col(tc, WHITE); tex(tc, 'streak', '#e8c9a0', .5, 90); check('#e8a08c')(tc); sharp([[X(52), Y(5)], [X(56), Y(-31)], [X(170), Y(-31)], [X(174), Y(4)]], null, 1.3, 1); rule(X(66), Y(2), X(64), Y(F), 2, WOOD); rule(X(160), Y(2), X(162), Y(F), 2, WOOD) } },
    e2: { wall: '#efab95', back(X, Y) { slab(X(111), Y(-74), 16, 24, CREAM, 1.2); col(oval(X(119), Y(-60), 5.4), INK); col(oval(X(119), Y(-60), 2), CREAM); picture(X(22), Y(-94), 34, 24)
      armchair(X, Y, 32, TEAL, 1, 72); slab(X(114), Y(-20), 26, 4, OAK); legs(X(118), X(136), Y(-16), Y(F), OAK); slab(X(118), Y(-24), 16, 4, PINK, .8); slab(X(119), Y(-28), 13, 4, MUST, .8) } },
    f2: { wall: '#a9cbb4', paper: tiles('#c9e0cc', '#bcd6c0'), back(X, Y) { stove(X, Y, 6); slab(X(104), Y(-94), 34, 22, '#d9e6d2'); rule(X(121), Y(-94), X(121), Y(-72), 1); calendar(X(78), Y(-98), TEAL) },
      front(X, Y) { rule(X(100), Y(-28), X(94), Y(F), 2, OAK); rule(X(128), Y(-28), X(134), Y(F), 2, OAK); slab(X(98), Y(-30), 36, 5, CREAM) } },
    g2: { wall: '#7f93a0', back(X, Y) { photo(X(8), Y(-92), 18, 22, HOT); slab(X(38), Y(-70), 20, 86, WOOD); rule(X(48), Y(-68), X(48), Y(F), 1) },
      front(X, Y) { bed(X(0), Y(F + 4), 44, 22, '#6f8a5a', '#a9b4b2') } },
    h2: { wall: BUTTER, paper: dado('#d8b060', -34), back(X, Y) { slab(X(46), Y(-50), 20, 66, '#e6e6d6'); rule(X(46), Y(-28), X(66), Y(-28), 1); rule(X(50), Y(-46), X(50), Y(-36), 1.6); slab(X(6), Y(-86), 26, 3, OAK); jars(X(8), Y(-86), 24, [OLIVE, WHITE]) },
      front(X, Y) { slab(X(-4), Y(-18), 34, 4, '#8fb9b0'); rule(X(24), Y(-14), X(26), Y(F), 1.8); mug(X(20), Y(-18), WHITE) } },
    // ------------------------------------------------------------ second floor
    a3: { wall: '#f3dfb4', back(X, Y) { slab(X(8), Y(-104), 60, 28, '#8fb9b0'); rule(X(38), Y(-104), X(38), Y(-76), 1.2); slab(X(96), Y(-84), 46, 3, PLUM); jars(X(100), Y(-84), 44, [HOT, TEAL, MUST, HOT]); clock(X(82), Y(-94), 7) },
      front(X, Y) { slab(X(8), Y(-26), 134, 44, WHITE); rule(X(96), Y(-22), X(96), Y(F), .9); col(box(X(30), Y(-24), 44, 5), '#b9d3cd'); ln([[X(66), Y(-26)], [X(66), Y(-38)], [X(56), Y(-38)], [X(56), Y(-33)]], 2.2, BLUE); for (let i = 0; i < 4; i++) { col(oval(X(118 + i * 5), Y(-32), 2.4, 7), i % 2 ? TURQ : CREAM); ring(X(118 + i * 5), Y(-32), 2.4, 7, .8) } } },
    b3: { wall: '#f0b860', paper: wallDots('#e29a4a', 15), back(X, Y) { slab(X(52), Y(-32), 38, 48, WOOD); rule(X(71), Y(-28), X(71), Y(F), 1); radio(X(58), Y(-33)); photo(X(16), Y(-90), 16, 20, PLUM); photo(X(36), Y(-84), 13, 16, TEAL)
      soft([[X(2), Y(F + 4)], [X(0), Y(-24)], [X(8), Y(-30)], [X(14), Y(-8)], [X(46), Y(-8)], [X(48), Y(F + 4)]], '#b5584a', .4, 1.3) } },
    c3: { wall: TURQ, back(X, Y) { for (const [u, v, a] of [[24, -84, -.2], [64, -74, .3]]) { const g = A.g; rule(X(u), Y(-108), X(u), Y(v), .8); g.save(); g.translate(X(u), Y(v)); g.rotate(a); col(oval(0, 0, 12, 2.4), HOT); col(flat([[-4, -9], [1, -9], [4, 9], [-1, 9]]), MUST); g.restore() }
      slab(X(56), Y(-30), 32, 46, CREAM); rule(X(56), Y(-14), X(88), Y(-14), .9); books(X(60), Y(-30), 24); slab(X(4), Y(-10), 40, 26, MUST) } },
    d3: { wall: '#b7ab52', tx: 'streak', back(X, Y) { // the lesson
      floorLamp(X(186), Y(F), 80, BUTTER); picture(X(122), Y(-92), 34, 26); slab(X(70), Y(-94), 18, 22, CREAM, 1); col(oval(X(79), Y(-83), 5), PLUM)
      slab(X(14), Y(-58), 44, 74, '#6d3a2c', 1.5); slab(X(12), Y(-62), 48, 5, OAK); slab(X(54), Y(-30), 22, 6, OAK); col(box(X(56), Y(-33), 19, 3, .2), WHITE); for (let i = 0; i < 5; i++) rule(X(58 + i * 3.8), Y(-33), X(58 + i * 3.8), Y(-31), 1.2); slab(X(52), Y(-54), 16, 18, WHITE, 1); for (let i = 0; i < 3; i++) rule(X(54), Y(-50 + i * 4), X(65), Y(-50 + i * 4), .7); col(flat([[X(48), Y(-62)], [X(51), Y(-76)], [X(55), Y(-76)], [X(58), Y(-62)]]), MUST); rule(X(53), Y(-64), X(58), Y(-80), 1.2)
      slab(X(86), Y(-14), 28, 4, '#6d3a2c'); rule(X(90), Y(-10), X(88), Y(F), 2); rule(X(110), Y(-10), X(112), Y(F), 2) } },
    e3: { wall: '#c08a9c', paper: wallStripe('#cf9fac', 15, 4), back(X, Y) { slab(X(10), Y(-30), 40, 46, WOOD); rule(X(30), Y(-26), X(30), Y(F), 1); plant(X(20), Y(-31), .9); slab(X(34), Y(-44), 10, 13, TURQ, .9); photo(X(100), Y(-94), 20, 24, TEAL); picture(X(22), Y(-92), 26, 20) },
      front(X, Y) { slab(X(8), Y(-8), 134, 6, WHITE); col(box(X(8), Y(-2), 134, 22), '#c9d3c0'); for (let i = 0; i < 6; i++) ln([[X(20 + i * 22), Y(-1)], [X(18 + i * 22), Y(F)]], .8, '#8f9a8c') } },
    f3: { wall: '#e8b45c', back(X, Y) { slab(X(92), Y(-88), 44, 3, WOOD); books(X(94), Y(-88), 40, [PLUM, OLIVE, INK, '#8a5a44']); for (const [u, n] of [[12, 7], [26, 5]]) for (let i = 0; i < n; i++) slab(X(u + rr(-1, 1)), Y(F - 5 - i * 4), 14, 4, i % 2 ? CREAM : '#e3d3b0', .7); chair(X(66), Y(F), 1, WOOD) },
      front(X, Y) { slab(X(82), Y(-32), 60, 5, WOOD); slab(X(126), Y(-27), 12, 43, WOOD); slab(X(92), Y(-35), 22, 3, WHITE, .8); ln([[X(130), Y(-32)], [X(132), Y(-50)], [X(120), Y(-58)]], 1.8); shape([[X(108), Y(-54)], [X(114), Y(-63)], [X(124), Y(-60)], [X(125), Y(-53)]], OLIVE) } },
    g3: { wall: '#dd9450', back(X, Y) { slab(X(6), Y(-94), 34, 26, '#cfe0d2', 1); col(blob([[X(10), Y(-86)], [X(20), Y(-90)], [X(22), Y(-78)], [X(12), Y(-76)]], .8), OLIVE); col(blob([[X(26), Y(-84)], [X(36), Y(-88)], [X(36), Y(-74)], [X(28), Y(-74)]], .8), '#c98a52'); slab(X(44), Y(-14), 18, 14, '#a8663c', 1.1); rule(X(48), Y(-14), X(48), Y(0), .8); ln([[X(50), Y(-14)], [X(53), Y(-18)], [X(56), Y(-14)]], 1.2) },
      front(X, Y) { bed(X(0), Y(F + 2), 42, 14, '#5d6f80', '#6a7a80') } },
    h3: { wall: '#9fb0a8', back(X, Y) { rule(X(33), Y(-108), X(33), Y(-90), 1); col(oval(X(33), Y(-87), 3.4), WHITE); ring(X(33), Y(-87), 3.4, 3.4, .8); for (const [u, v, c] of [[8, -78, CREAM], [17, -73, WHITE], [9, -64, '#f0d9b0']]) slab(X(u), Y(v), 9, 7, c, .7) },
      front(X, Y) { slab(X(-2), Y(-20), 36, 4, OAK); rule(X(28), Y(-16), X(30), Y(F), 1.8, OAK); slab(X(8), Y(-23), 11, 3, WHITE, .7) } },
    // ------------------------------------------------------------ ground floor
    a4: { wall: '#e2a04a', back(X, Y) { floorLamp(X(80), Y(F), 60, HOT); slab(X(100), Y(-22), 34, 38, WOOD); radio(X(104), Y(-23), TEAL); photo(X(102), Y(-84), 18, 22, OLIVE); armchair(X, Y, 18, '#8f4a40', 1, 54) } },
    b4: { wall: '#b9a08c', back(X, Y) { slab(X(10), Y(-86), 50, 34, '#c9a878', 1); for (const [u, l, c] of [[16, 18, HOT], [24, 22, TEAL], [32, 16, MUST], [40, 20, INK], [50, 14, HOT]]) { rule(X(u), Y(-82), X(u), Y(-82 + l), 1.6, WOOD); slab(X(u - 3), Y(-82 + l), 6, 5, c, .8) } slab(X(68), Y(-70), 20, 86, '#8f7a68'); rule(X(68), Y(-40), X(88), Y(-40), 1) },
      front(X, Y) { slab(X(4), Y(-24), 58, 6, OAK); legs(X(10), X(56), Y(-18), Y(F), OAK, 3); slab(X(8), Y(-33), 12, 9, HOT, 1) } },
    c4: { wall: '#f6cf74', tx: 0, back(X, Y) { const p = [[X(30), Y(18)], [X(30), Y(4)], [X(42), Y(4)], [X(42), Y(-8)], [X(54), Y(-8)], [X(54), Y(-20)], [X(66), Y(-20)], [X(66), Y(-32)], [X(84), Y(-32)], [X(84), Y(18)]]; col(flat(p), '#d99a4e'); sharp(p.slice(0, 9), 0, 1, 1); ln([[X(32), Y(-26)], [X(84), Y(-76)]], 2.2, WOOD); slab(X(34), Y(-96), 18, 14, CREAM, .9) } },
    d4: { wall: '#e9cf95', tx: 'streak', back(X, Y) { pendant(X(105), Y(-108), Y(-96), TEAL); slab(X(8), Y(-46), 30, 62, WHITE); col(oval(X(23), Y(-22), 9), DEEP); col(oval(X(23), Y(-22), 6), TURQ); rule(X(8), Y(-37), X(38), Y(-37), .8); col(oval(X(31), Y(-41.5), 1.6), HOT); slab(X(174), Y(-40), 32, 56, WHITE); col(oval(X(190), Y(-18), 9), DEEP); ring(X(190), Y(-18), 9); slab(X(52), Y(-88), 40, 3, OAK); jars(X(55), Y(-88), 36, [HOT, TURQ, WHITE]); slab(X(130), Y(-96), 26, 18, WHITE, .9); for (let i = 0; i < 3; i++) rule(X(134), Y(-91 + i * 4), X(152), Y(-91 + i * 4), .8) } },
    e4: { wall: '#d98a3f', back(X, Y) { pendant(X(70), Y(-108), Y(-80), HOT); stove(X, Y, 98, '#cfe0d2'); kettle(X(118), Y(-34), TEAL); photo(X(30), Y(-92), 18, 24, BLUE); slab(X(26), Y(-64), 26, 3, WOOD); slab(X(36), Y(-72), 5, 8, HOT, .7) },
      front(X, Y) { slab(X(20), Y(-24), 56, 4, WHITE); col(box(X(20), Y(-20), 56, 12), '#8fb9b0'); legs(X(26), X(70), Y(-8), Y(F), WOOD) } },
    f4: { wall: '#cf98a0', back(X, Y) { col(oval(X(108), Y(-66), 17, 22), '#d9e6dc'); ring(X(108), Y(-66), 17, 22, 2.4); for (let i = 0; i < 7; i++) { const a = -2.6 + i * .35; col(oval(X(108) + Math.cos(a) * 21, Y(-66) + Math.sin(a) * 26, 2.4), BUTTER) } rule(X(16), Y(-96), X(56), Y(-96), 2, WOOD); sharp([[X(26), Y(-94)], [X(36), Y(-94)], [X(37), Y(-74)], [X(50), Y(-36)], [X(13), Y(-36)], [X(25), Y(-74)]], BUTTER); for (let i = 0; i < 12; i++) col(oval(X(rr(20, 44)), Y(rr(-62, -40)), 1.5), HOT) },
      front(X, Y) { slab(X(82), Y(-30), 54, 5, CREAM); slab(X(84), Y(-25), 14, 40, CREAM); slab(X(120), Y(-25), 14, 40, CREAM); slab(X(90), Y(-39), 5, 9, TURQ, .8); slab(X(126), Y(-37), 6, 7, HOT, .8) } },
    g4: { wall: '#7f988f', back(X, Y) { photo(X(12), Y(-86), 26, 20, TEAL); slab(X(42), Y(-34), 18, 50, WOOD); slab(X(46), Y(-44), 8, 10, MUST, .8) },
      front(X, Y) { bed(X(-2), Y(F + 4), 44, 20, '#8a6a8a', '#8d9a9c') } },
    h4: { wall: '#cf9a50', back(X, Y) { slab(X(4), Y(-80), 42, 3, WOOD); jars(X(6), Y(-80), 40, [OLIVE, TEAL, OLIVE]); slab(X(4), Y(-56), 42, 3, WOOD); jars(X(8), Y(-56), 30, [HOT, OLIVE]) },
      front(X, Y) { slab(X(0), Y(-22), 40, 4, WOOD); rule(X(34), Y(-18), X(36), Y(F), 2, WOOD) } }
  }
}
