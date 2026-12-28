// From one thing to the next: sitting down, getting up, turning, reaching for a cup and putting it back.
// world.js says how far along each of these someone is (0 to 1); this turns that into a body. No clocks in here.
import { ACTS } from './acts.js'
import { ROOMS, F, LAND, FL } from './place.js'
import { SPOTS } from './spots.js'
const D = Math.PI / 180, clamp = v => Math.min(1, Math.max(0, v)), lerp = (a, b, t) => a + (b - a) * t
export const ease = v => { v = clamp(v); return v * v * (3 - 2 * v) }
const hump = k => Math.sin(Math.PI * clamp(k))

// Nothing in particular, seen from the side, the front and the back; and the same, sitting.
const REST = { s: { lean: 1, tilt: 0, legN: [-3, -3], legF: [4, 2], armN: [6, 16], armF: [-3, 12] }, f: { lean: 0, tilt: 0, legN: [-5, -4], legF: [6, 2], armN: [-10, -16], armF: [10, 16] } }
const SEAT = { s: { lean: -2, tilt: 0, legN: [84, 6], legF: [78, 14], armN: [26, 72], armF: [32, 78] }, f: { lean: 0, tilt: 0, legN: [-14, -4], legF: [14, 4], armN: [-18, 22], armF: [18, -22] } }
const OUT = { lean: 22, tilt: -8, armN: [44, 84], armF: [56, 96] } // leaning on a sill
const ANGLES = ['lean', 'tilt', 'swing', 'dx', 'dy', 'drop'], LIMBS = ['armN', 'armF', 'legN', 'legF']
function blend(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b
  const o = k < .5 ? { ...b, ...a } : { ...a, ...b }; if (k < .5) for (const n in b) if (!(n in a)) delete o[n]
  for (const n of ANGLES) if (n in a || n in b) o[n] = lerp(a[n] || 0, b[n] || 0, k)
  for (const n of LIMBS) if (a[n] && b[n]) o[n] = [0, 1, 2].slice(0, Math.max(a[n].length, b[n].length)).map(i => lerp(a[n][i] ?? a[n][1], b[n][i] ?? b[n][1], k)); else o[n] = a[n] || b[n]
  return o
}
// Two bones from a to b. bend: 1 for a knee, -1 for an elbow. Angles as figure.js wants them.
function bones(ax, ay, bx, by, l1, l2, d, bend) {
  const x = (bx - ax) * d, y = by - ay, n = Math.min(l1 + l2 - .01, Math.max(Math.abs(l1 - l2) + .5, Math.hypot(x, y))), base = Math.atan2(x, y), p = Math.acos(clamp1((l1 * l1 + n * n - l2 * l2) / (2 * l1 * n))), q = Math.acos(clamp1((l2 * l2 + n * n - l1 * l1) / (2 * l2 * n)))
  return [(base + bend * p) / D, (base - bend * q) / D]
}
const clamp1 = v => Math.min(1, Math.max(-1, v)), foot = (x, y, a, S, d) => [x + d * (Math.sin(a[0] * D) * .25 + Math.sin(a[1] * D) * .24) * S, y + (Math.cos(a[0] * D) * .25 + Math.cos(a[1] * D) * .24) * S]

// Where a hand goes for what it needs: a table top if there is one in reach, else a bag or basket on the floor by the chair.
export const LAY = {
  'e0.w': [64, -36], 'e0.e': [88, -36], 'd2.father': [72, -34], 'd2.nonna': [160, -34], 'd2.sit': [126, -34], 'd2.kid1': [92, -33], 'd2.kid2': [116, -33], 'a3.dry': [116, -32], 'a3.stand': [116, -32], 'c2.stand': [44, -34], 'h2.table': [18, -21], 'h2.stand': [22, -21], 'h3.table': [16, -24], 'h3.stand': [20, -23], 'h4.table': [24, -24], 'h4.stand': [22, -24],
  'e4.table': [42, -27], 'e4.table2': [50, -27], 'e4.stand': [58, -27], 'e3.eatL': [54, -12], 'e3.eatR': [94, -12], 'g0.eat': [42, -27], 'f3.desk': [98, -37], 'f3.stand': [84, -36], 'f2.eat': [106, -33], 'e2.read': [106, -28], 'd0.brew': [56, -36], 'b3.stand': [76, -35], 'c3.stand': [66, -33], 'c1.stand': [68, -37], 'b1.stand': [60, -40], 'b2.stand': [66, -30], 'a4.stand': [106, -26], 'c2.sew': [44, -34], 'f1.eat': [104, -78], 'd3.stand': [146, -52]
}
// What can be picked up, and what it looks like lying there. Everything else someone does needs only their hands.
export const PORTABLE = { drink: 'mug', coffee: 'mug', read: 'book', read2: 'book', eatUp: 'bowl', paper: 'paper', knit: 'wool', dust: 'cloth', serve: 'bowl', comics: 'comic', popcorn: 'bowl', water: 'can', write: 'pen', proof: 'pen', homeworkT: 'pen', cards: 'deck', cardsE: 'deck', eat: 'fork', supper: 'fork', tins: 'tin', mend: 'hammer', fold1: 'cloth', pack: 'cloth', dry: 'plate', radio: 'radio', offer: 'flowers' }

// Someone at rest, on their way into it or out of it. s: stance from world.js { turn, sit, hold, act, v, d, lay }.
function settled(p, who, t, x, y, spot) {
  const S = who.S * p.k, d = p.d < 0 ? -1 : 1, r = p.room && ROOMS[p.room], act = (ACTS[p.doing] || ACTS.stand)(t, { ...who, dir: d }, p), view = act.v || 's', seat = spot.seat != null, over = spot.layer === 'over' && spot.room !== 'c1' && spot.room !== 'c4'
  const floor = r ? r.at(spot.stand, F) : [spot.stand, spot.y], from = [floor[0], floor[1] - .515 * S], to = seat ? r ? r.at(spot.u, spot.seat) : [spot.x, y - spot.seat] : from, k = seat ? ease(p.sit) : 0
  const hip = [lerp(from[0], to[0], k), lerp(from[1], to[1], k * k * (1.6 - .6 * k))], sat = over ? { ...SEAT[view === 's' ? 's' : 'f'], ...OUT } : SEAT[view === 's' ? 's' : 'f'], rest = seat ? blend(REST[view === 's' ? 's' : 'f'], sat, k) : REST[view === 's' ? 's' : 'f']
  // the hands: to the thing, then up with it into whatever they are doing
  let pose, own = p.act, has = true
  const flip = act.farOver === undefined ? {} : { farOver: act.farOver }
  if (p.reach && PORTABLE[p.doing]) {
    has = p.hold > .5; const lay = LAY[p.place], g = lay && r ? r.at(...lay) : seat ? [hip[0] + d * 26, (r ? r.sill : y) + 6] : [hip[0] + d * 24, hip[1] - 2], far = Math.abs(g[0] - hip[0]) / S, ln = Math.min(46, 6 + far * 34 + Math.max(0, g[1] - hip[1]) / S * 60), a = ln * D, sh = [hip[0] + d * .262 * Math.sin(a) * S, hip[1] - .262 * Math.cos(a) * S]
    const away = (g[0] - hip[0]) * d < -4, arm = away ? [30, 40] : bones(sh[0], sh[1], g[0], g[1], .165 * S, .179 * S, d, -1), grab = { ...rest, lean: ln, tilt: 10, armN: arm }
    pose = p.hold < .5 ? blend(rest, grab, ease(p.hold * 2)) : blend(grab, { ...rest, ...act }, ease(p.hold * 2 - 1)); own = p.hold < .5 ? 0 : ease(p.hold * 2 - 1)
  } else { pose = blend(rest, { ...rest, ...act }, ease(p.act)); own = ease(p.act) }
  const o = { ...pose, ...flip, hip: [hip[0] + (pose.dx || 0), hip[1] + (pose.dy || 0) * p.k], sitK: k }
  if (!has) { delete o.prop; delete o.over0; delete o.mid }
  else if (act.prop && PORTABLE[p.doing]) { o.prop = act.prop; if (act.mid) o.mid = act.mid; if (act.over0) o.over0 = act.over0 }
  // the feet stay where they were put while the body goes down
  if (seat && !over && view === 's') {
    if (p.sit < 1) { o.lean = (o.lean || 0) + 30 * hump(p.sit); o.tilt = (o.tilt || 0) - 10 * hump(p.sit); delete o.noLegs
      const place = (own, dx) => { const e = foot(...to, own, S, d); return bones(hip[0], hip[1], lerp(from[0] + d * dx, e[0], k), lerp(floor[1], e[1], k), .25 * S, .24 * S, d, 1) }
      o.legN = [...place(act.legN || SEAT.s.legN, -3), 84]; o.legF = [...place(act.legF || SEAT.s.legF, 4), 84]
    } else if (own < 1 && !act.noLegs) { o.legN = blend({ legN: SEAT.s.legN }, { legN: act.legN || SEAT.s.legN }, own).legN; o.legF = act.legF === null ? (own > .5 ? null : SEAT.s.legF) : blend({ legF: SEAT.s.legF }, { legF: act.legF || SEAT.s.legF }, own).legF }
  } else if (over && p.sit > .5) { o.skirt = undefined; o.noLegs = 1; o.legN = o.legF = null; o.sitK = 0 }
  else if (over) { delete o.noLegs; o.sitK = 0; o.lean = (o.lean || 0) + 6 * k; const pl = dx => bones(hip[0], hip[1], from[0] + d * dx, floor[1], .25 * S, .24 * S, d, 1); o.legN = pl(-6); o.legF = pl(6) }
  if (act.noLegs && own >= 1) { o.noLegs = 1; o.legN = act.legN || null; o.legF = act.legF || null }
  if (!seat && act.noLegs && own < 1) { delete o.noLegs; o.legN ||= REST.f.legN; o.legF ||= REST.f.legF }
  if (p.sit > .55 && seat) o.sit = 1
  if (p.turn < 1) Object.assign(o, turning(p.from, view === 's' ? d : view, p.turn, d)); else o.d = d
  return o
}
// Coming round to face another way. The head goes first, the body passes through a front view (or a side view, between front and
// back), and nobody is ever much narrower than they are. s: which way a front view leans.
function turning(a, b, k, s = 1) {
  const side = v => typeof v === 'number', w = q => 1 - .22 * hump(q)
  if (a === b || a === undefined) return side(b) ? { d: b, v: 's' } : { v: b, d: s }
  if (side(a) && side(b)) return k < .2 ? { v: 's', d: a * w(k * 1.4), f: k > .08 ? 'f' : undefined } : k < .46 ? { v: 'f', d: .92 * a, f: undefined } : k < .8 ? { v: 'f', d: .92 * b, f: 's' } : { v: 's', d: b * w((1 - k) * 1.4), f: undefined }
  if (side(a)) return k < .42 ? { v: 's', d: a * w(k), f: k > .16 ? b : undefined } : { v: b, d: a * w(1 - k), f: undefined }
  if (side(b)) return k < .58 ? { v: a, d: b * w(k), f: k > .22 ? 's' : undefined } : { v: 's', d: b * w(1 - k), f: undefined }
  return k < .28 ? { v: a, d: s * w(k), f: k > .12 ? 's' : undefined } : k < .72 ? { v: 's', d: s * .9, f: k > .5 ? b : undefined } : { v: b, d: s * w(1 - k), f: undefined }
}
// On the move. p.pace runs 0 to 1 as they set off and stop, so nobody marches on the spot.
function moving(p, who, t) {
  const carried = p.carrying && (ACTS[p.carrying] || ACTS.stand)(t, { ...who, dir: p.d }, p)
  if (p.kind === 'ladder') return climbing(p, who, t)
  if (p.kind === 'window') { const k = hump(p.part), out = (p.turn < .5 ? p.was : p.view) === 'f'; return { v: out ? 'f' : 'b', lean: 0, tilt: 8 * k, drop: .17 * k, d: 1, legN: [-8 - 46 * hump(p.part * 1.6), 30 * hump(p.part * 1.6)], legF: [8 + 46 * hump(p.part * 1.6 - .6), -30 * hump(p.part * 1.6 - .6)], armN: [-30 - 60 * k, -20 - 110 * k], armF: [30 + 60 * k, 20 + 110 * k] } }
  const seen = p.turn < .5 ? p.was : p.view, side = typeof seen === 'number', rest = REST[side ? 's' : 'f'], w = ACTS[side ? p.dash ? 'run' : 'walk' : 'walkF'](t, { ...who }, p), o = blend(rest, w, p.pace), FRONT = { armN: [-14, 62], armF: [14, -62] }
  if (p.kind === 'door' && !side) { o.armN = [-5, 10]; o.armF = [5, -10] } // elbows in, through a doorway
  if (p.carrying) { const c = HELD[PORTABLE[p.carrying]] || HELD.any; if (side) { o.armN = c.armN; if (c.armF) o.armF = c.armF } else if (seen === 'f') Object.assign(o, FRONT); if (seen !== 'b') { if (carried.prop && p.carrying !== 'dry') o.prop = carried.prop; if (carried.over0) o.over0 = carried.over0 } if (carried.over0 && side) { o.armN = carried.armN; o.armF = carried.armF; o.lean = carried.lean } }
  else if (p.load && LOADS[p.load]) { const c = LOADS[p.load]; if (side) { if (c.armN) o.armN = c.armN; if (c.armF) o.armF = c.armF } else if (c.armN) Object.assign(o, FRONT); if (seen !== 'b' || !c.armN) o.prop = c.draw }
  if (p.brolly) { const under = o.prop, c = BROLLIES[who.seed % BROLLIES.length]; if (side) o.armF = [38, 146]; else o.armF = [24, 150]; o.under = (pen, tq, h) => umbrella(pen, tq(side ? .15 : .1, -.66), tq(side ? .2 : .17, -.29), c, p.brolly, p.k); if (under) o.prop = under }
  return { ...o, ...turning(p.was, p.view, p.turn) }
}
const BROLLIES = ['#22323f', '#8f2f38', '#2f5a5c', '#22323f', '#c9822e', '#4a3a5a']
function umbrella(pen, [x, y], hand, c, open, k) {
  const w = lerp(6, 41, open) * k, h = lerp(40, 20, open) * k, p = [[x - w, y + h * .55], [x - w * .8, y - h * .1], [x - w * .42, y - h * .62], [x, y - h * .8], [x + w * .42, y - h * .62], [x + w * .8, y - h * .1], [x + w, y + h * .55], [x + w * .66, y + h * .3], [x + w * .33, y + h * .5], [x, y + h * .3], [x - w * .33, y + h * .5], [x - w * .66, y + h * .3]]
  pen.rule(hand[0], hand[1], x, y - h * .9, 1.8, '#3a2a24'); pen.poly(p, c, 1.3); for (const u of [-.33, .33]) pen.ln([[x, y - h * .8], [x + u * w * .8, y - h * .3], [x + u * w, y + h * .5]], .9)
}
// Up or down the iron with every hand and foot on a rung. One hand and the other foot hold while the other two move up two rungs.
function climbing(p, who, t) {
  const S = who.S * p.k, l = ladder(p.py), v = (p.py - l.top) / l.gap, high = Math.round(.99 * S / l.gap), k = Math.min(ease((p.py - l.top) / 30), ease((l.top + l.long - p.py) / 12)), hipY = p.py - (.515 - .045 * k) * S, slant = l.slant, lean = -Math.atan(slant) * k, c = Math.cos(lean), s = Math.sin(lean), hipX = lerp(p.px, l.x(hipY), k)
  const rung = c => { const n = Math.floor(c), q = c - n; return 2 * n + 2 * ease((q - .5) * 2) }, A = rung(v / 2), B = rung(v / 2 + .5) - 1, at = (u, w) => [hipX + (u * c - w * s) * S, hipY + (u * s + w * c) * S]
  const limb = (from, to, l1, l2, side) => { const two = [1, -1].map(q => bones(...from, ...to, l1 * S, l2 * S, 1, q)); return Math.sin(two[0][0] * D) * side > Math.sin(two[1][0] * D) * side ? two[0] : two[1] } // elbows and knees go outward
  const hand = (side, i) => { const n = Math.max(-3, i - high); return limb(at(side * .092, -.262), [l.x(l.top + n * l.gap) + side * 6.5, l.top + n * l.gap], .165, .179, side).map(q => ((side * q % 360) + 360) % 360 * side) }
  const foot = (side, i) => { const n = Math.min(l.n, Math.max(0, i)); return [...limb(at(side * .036, .005), [l.x(l.top + n * l.gap) + side * 5, l.top + n * l.gap - 2], .25, .24, side), side * 24] }
  const o = blend({ ...REST.f }, { ...REST.f, armN: hand(-1, B), armF: hand(1, A), legN: foot(-1, A), legF: foot(1, B) }, k)
  return { ...o, v: 'b', lean: lean / D, tilt: -8 * k, farOver: 1, hip: [hipX, hipY], d: 1, ...(p.turn < 1 && k < .3 ? turning(p.was, p.view, p.turn) : {}) }
}
// Where the rungs are: the three slanting flights between landings, and the straight one down to the yard (see bake.js).
function ladder(y) {
  const y0 = LAND.y(0); if (y > LAND.y(3) + 1) return { top: LAND.y(3) + 4, gap: 10.5, n: 15, long: 159, slant: 0, x: () => 297 }
  const r = Math.min(2, Math.max(0, Math.floor((y - y0 - .01) / FL))), a = r % 2 ? 386 : 416, b = r % 2 ? 418 : 384, top = LAND.y(r); return { top, gap: FL / 11, n: 11, long: FL, slant: (b - a) / FL, x: q => a + (b - a) * (q - top) / FL }
}
const HELD = { any: { armN: [22, 84], armF: null }, mug: { armN: [20, 92] }, bowl: { armN: [30, 88], armF: [38, 92] }, book: { armN: [8, 30] }, can: { armN: [10, 20] }, paper: { armN: [14, 60] }, wool: { armN: [22, 84] }, radio: { armN: [16, 40] }, flowers: { armN: [30, 110] }, comic: { armN: [10, 40] } }
// What people take out of the door with them.
import { INK, HOT, MUST, TEAL, DEEP, PLUM, OLIVE, CREAM, WHITE, BLUE } from './art.js'
const bag = (c, w = 15, h = 11, drop = 3) => (pen, q) => { const [x, y] = q.n; pen.ln([[x - 4, y + drop + 1], [x, y - 1], [x + 4, y + drop + 1]], 1.5); pen.slab(x - w / 2, y + drop, w, h, c, 1.1) }
export const LOADS = {
  satchel: { draw: (pen, q, tq) => { const a = tq(-.05, -.2), b = tq(-.1, -.02); pen.ln([tq(.03, -.29), tq(-.05, -.15), b], 1.8, '#5a3428'); pen.slab(b[0] - 7, b[1] - 5, 14, 11, '#a8663c', 1.1); pen.rule(b[0] - 7, b[1], b[0] + 7, b[1], .8) } },
  pail: { draw: bag('#7d8c8f', 13, 9) }, brief: { draw: bag('#6d3a2c', 19, 12) }, purse: { draw: bag(PLUM, 11, 9) }, case: { draw: bag('#8a5a34', 24, 16, 4) }, tools: { draw: bag('#4d6674', 20, 9) },
  horn: { draw: (pen, q) => { const [x, y] = q.n; pen.blob([[x - 19, y + 3], [x + 10, y + 3], [x + 20, y + 8], [x + 10, y + 13], [x - 19, y + 11]], INK, .4); pen.rule(x - 3, y + 3, x + 3, y + 3, 2) } },
  groceries: { armN: [36, 98], armF: [44, 104], draw: (pen, q, tq, hq) => { const [x, y] = q.n; pen.ln([[x - 2, y - 14], [x - 4, y - 25]], 2.6, '#5a8450'); pen.ln([[x + 3, y - 14], [x + 6, y - 24]], 3, '#e3c88a'); pen.poly([[x - 9, y - 16], [x + 9, y - 16], [x + 8, y + 7], [x - 8, y + 7]], '#c99a5e', 1.1) } },
  crate: { armN: [40, 92], armF: [48, 96], draw: (pen, q) => { const [x, y] = q.n; pen.slab(x - 12, y - 9, 24, 14, '#c98a4a', 1.1); for (let i = 0; i < 4; i++) pen.slab(x - 10 + i * 5.4, y - 16, 4, 8, WHITE, .7) } },
  box: { armN: [40, 92], armF: [48, 96], draw: (pen, q) => box(pen, q.n[0], q.n[1] + 6) },
  boxes: { armN: [40, 92], armF: [48, 96], draw: (pen, q) => { box(pen, q.n[0], q.n[1] + 10); box(pen, q.n[0] + 1, q.n[1] - 12) } },
  folded: { draw: (pen, q) => { const [x, y] = q.n; pen.slab(x - 20, y - 16, 40, 27, '#8a4a30', 1.2); pen.rule(x - 17, y - 9, x + 17, y - 9, 1, '#7a3f2c'); pen.rule(x - 17, y + 5, x + 17, y + 5, 1, '#7a3f2c') } }, // a card table under one arm
  wash: { armN: [40, 92], armF: [48, 96], draw: (pen, q) => { const [x, y] = q.n; pen.blob([[x - 12, y - 6], [x - 6, y - 16], [x + 7, y - 14], [x + 12, y - 6]], WHITE, .8); pen.poly([[x - 13, y - 7], [x + 13, y - 7], [x + 10, y + 7], [x - 10, y + 7]], '#c9934f', 1.1) } },
  mail: { draw: (pen, q, tq) => { const b = tq(-.09, .02); pen.ln([tq(.04, -.29), tq(-.04, -.15), b], 2.2, '#4a3428'); pen.slab(b[0] - 11, b[1] - 8, 21, 17, '#8a5a34', 1.2); for (let i = 0; i < 3; i++) pen.rect(b[0] - 7 + i * 5, b[1] - 12, 4, 6, WHITE) } },
  bucket: { draw: (pen, q) => { const [x, y] = q.n; pen.ln([[x - 6, y + 6], [x, y - 1], [x + 6, y + 6]], 1.2); pen.poly([[x - 7, y + 6], [x + 7, y + 6], [x + 5, y + 18], [x - 5, y + 18]], '#8d9a9c', 1.1) } },
  carton: { armN: [40, 92], armF: [48, 96], draw: (pen, q) => { const [x, y] = q.n; pen.slab(x - 15, y - 20, 30, 25, '#c99a5e', 1.2); pen.rule(x - 15, y - 13, x + 15, y - 13, 1, '#8a5a34'); pen.rule(x, y - 20, x, y - 13, 1, '#8a5a34') } },
  seat: { armN: [40, 92], armF: [48, 96], draw: (pen, q) => { const [x, y] = q.n, c = '#7a3f2c'; pen.slab(x - 14, y - 4, 28, 5, '#b5713f', 1.1); for (const u of [-12, 12]) pen.rule(x + u, y - 4, x + u * 1.15, y - 30, 2.4, c); pen.rule(x + 12, y + 1, x + 13, y + 24, 2.4, c); pen.rule(x - 12, y + 1, x - 13, y + 24, 2.4, c); for (const v of [8, 16]) pen.rule(x - 12.5, y + v, x + 12.5, y + v, 1.6, c) } },
  rug: { armN: [60, 128], draw: (pen, q, tq) => { const a = tq(-.02, -.31), c = '#a8443a'; pen.poly([[a[0] - 44, a[1] - 9], [a[0] + 46, a[1] - 17], [a[0] + 47, a[1] - 3], [a[0] - 43, a[1] + 5]], c, 1.3); for (const u of [-28, -12, 14, 30]) pen.rule(a[0] + u, a[1] - 11 - u * .09, a[0] + u + 1, a[1] + 2 - u * .09, 1.6, '#e0b04e'); pen.oval(a[0] + 46.5, a[1] - 10, 3.4, 7, '#d98f7c'); pen.ring(a[0] + 46.5, a[1] - 10, 3.4, 7, 1) } },
  lampstand: { draw: (pen, q) => { const [x, y] = q.n; pen.rule(x, y + 26, x, y - 42, 2.2, '#8a5a34'); pen.slab(x - 8, y + 25, 16, 4, '#8a5a34', 1); pen.poly([[x - 7, y - 58], [x + 7, y - 58], [x + 14, y - 38], [x - 14, y - 38]], '#e0b04e', 1.2) } },
  drawers: { armN: [40, 92], armF: [48, 96], draw: (pen, q) => { const [x, y] = q.n; pen.slab(x - 17, y - 30, 34, 36, '#8a4a30', 1.3); for (const v of [-19, -7]) { pen.rule(x - 17, y + v, x + 17, y + v, 1) } for (const v of [-25, -13, -1]) pen.oval(x, y + v, 1.6, 1.6, '#e0b04e') } },
  shovel: { draw: (pen, q) => { const [x, y] = q.n; pen.rule(x + 7, y - 34, x - 4, y + 22, 2.4, '#c98a4a'); pen.poly([[x - 11, y + 19], [x + 3, y + 22], [x + 1, y + 37], [x - 14, y + 34]], '#7d8c98', 1.1) } },
  broom: { draw: (pen, q) => { const [x, y] = q.n; pen.rule(x + 6, y - 40, x - 4, y + 24, 2, '#c98a4a'); pen.poly([[x - 9, y + 22], [x + 1, y + 24], [x + 1, y + 38], [x - 14, y + 36]], '#e0b04e', 1) } },
  squeeze: { armN: [40, 84], armF: [30, 80], draw: (pen, q) => bellows(pen, q.n[0], q.n[1], 14) },
  ball: { draw: (pen, q) => { pen.oval(q.n[0], q.n[1] + 4, 5, 5, HOT); pen.ring(q.n[0], q.n[1] + 4, 5, 5, 1) } },
  rope: { draw: (pen, q) => { for (let i = 0; i < 3; i++) pen.ring(q.n[0], q.n[1] + 8, 5 + i, 8 + i, 1.4, CREAM) } }
}
export const box = (pen, x, y) => { pen.slab(x - 12, y - 22, 24, 22, '#b9803f', 1.1); for (const v of [-15, -8]) pen.rule(x - 11, y + v, x + 11, y + v, .8) } // a crate to sit on, standing at y
export const bellows = (pen, x, y, w) => { pen.poly([[x - w, y - 12], [x + w * .3, y - 14], [x + w * .3, y + 9], [x - w, y + 9]], HOT, 1.2); for (let i = 1; i < 5; i++) pen.rule(x - w + i * w * .26, y - 13, x - w + i * w * .26, y + 9, .9); pen.slab(x + w * .3, y - 14, 8, 23, CREAM, 1.1); pen.slab(x - w - 6, y - 12, 7, 21, DEEP, 1.1) }

export const poseOf = (p, who, t, x, y) => p.walking ? moving(p, who, t) : settled(p, who, t, x, y, SPOTS[p.place])
// Things lying about, waiting for a hand: in the rooms where someone's cup, book or bowl has a place of its own.
export const LYING = [['e0', 'deck', 'e0.w', 'cards'], ['e4', 'bowl', 'e4.table', 'supper'], ['h2', 'paper', 'h2.table', 'paper'], ['h4', 'bowl', 'h4.table', 'eat'], ['c2', 'mug', 'c2.stand', 'drink'], ['d0', 'mug', 'd0.brew', 'drink'], ['e3', 'book', 'e3.eatL', 'read'], ['f3', 'mug', 'f3.stand', 'drink'], ['b2', 'book', 'b2.stand', 'read2'], ['b3', 'mug', 'b3.stand', 'drink'], ['e2', 'book', 'e2.read', 'read'], ['h3', 'pen', 'h3.table', 'write'], ['a4', 'cloth', 'a4.stand', 'dust'], ['c3', 'mug', 'c3.stand', 'drink'], ['c1', 'mug', 'c1.stand', 'drink'], ['g0', 'bowl', 'g0.eat', 'eat']]
export function lying(pen, kind, x, y) {
  if (kind === 'mug') pen.slab(x - 4, y - 5, 8, 8, TEAL, 1)
  else if (kind === 'book') { pen.slab(x - 9, y - 1, 18, 4, HOT, 1); pen.rule(x - 8, y + 1.4, x + 8, y + 1.4, .6, WHITE) }
  else if (kind === 'bowl') { pen.blob([[x - 8, y - 4], [x + 8, y - 4], [x + 5, y + 3], [x - 5, y + 3]], CREAM, .5); pen.ln([[x - 8, y - 4], [x - 5, y + 3], [x + 5, y + 3], [x + 8, y - 4], [x - 8, y - 4]], 1) }
  else if (kind === 'paper') pen.slab(x - 10, y - .5, 20, 3.4, WHITE, .9)
  else if (kind === 'deck') pen.slab(x - 4, y - 1, 8, 4, WHITE, .9)
  else if (kind === 'cloth') { const q = [[x - 8, y + 3], [x - 5, y - 3], [x + 5, y - 2], [x + 9, y + 3]]; pen.blob(q, MUST, .8); pen.ln(q, .9) }
  else if (kind === 'pen') pen.rule(x - 6, y + 2, x + 6, y + .5, 1.6, HOT)
}
