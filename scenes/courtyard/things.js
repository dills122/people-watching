// Everything that moves or changes and is not a person: curtains, lamplight, supper, washing, birds, cats, leaves.
import { record, blobPoints, clipBox, MODE } from './pen.js'
import { INK, CREAM, BUTTER, MUST, TANG, HOT, PINK, TURQ, SEA, TEAL, DEEP, PLUM, OLIVE, WHITE, BLUE, mixc, lerp, clamp, rng } from './art.js'
import { ROOMS, ZONE, F, LAND, ROOF, FL } from './place.js'
import { canvas } from './pictures.js'
import { hex } from './art.js'
const WOOD = '#7a3f2c', OAK = '#8a4a30', IRON = '#221c28', sin = Math.sin, cos = Math.cos, kept = new Map()
// Records something once, near the origin, and stamps it wherever it is needed.
const thing = (key, draw, seed) => { let g = kept.get(key); if (!g) kept.set(key, g = record(draw, seed ?? key.length * 7 + key.charCodeAt(0))); return g }
export const put = (pen, key, x, y, draw, s = 1, turn = 0, flip = 1) => { const c = cos(turn) * s, k = sin(turn) * s; pen.stamp(thing(key, draw), c * flip, k * flip, -k, c, x, y) }

// ---------------------------------------------------------------- window dressing
const DRESS = {
  a0: [TEAL, 20], c0: [CREAM, 16], e0: ['#d9764a', 16], f0: [WHITE, 18], a1: ['#c9d3c0', 18], b1: ['#d9764a', 12], c1: [BUTTER, 13], d1: [BUTTER, 14], e1: [MUST, 14], f1: ['#c9553c', 16], c2: [TURQ, 12], d2: ['#4f8a80', 14], e2: ['#7a9a86', 14], f2: [WHITE, 13],
  a3: ['#d9764a', 14], c3: [CREAM, 12], d3: ['#c9553c', 14], e3: ['#8fb9b0', 13], a4: [CREAM, 27], e4: ['#8fb9b0', 22], g0: [CREAM, 14], h0: [TEAL, 14], g1: ['#5f8f88', 13], h1: [BUTTER, 13], h2: [HOT, 14], g3: [CREAM, 13], h4: ['#8fb9b0', 12], d0: [WHITE, 0], b2: ['#c9b48f', 0], h3: ['#6a7a80', 0]
}
const SASH = { a2: '#c9b48f', e3: '#d5c19b' }, SHADE = { b0: '#e7c98a', b3: '#f3cd77', b4: '#a98a6c', f4: '#a98a6c', g2: '#b99a72', g4: '#a98a6c' }
const cloth = (c, k = .5) => ({ mode: MODE.brush, c2: mixc(c, WHITE, .4), al2: k, uv: (x, y) => [y / 512 + .13, x / 512 + c.charCodeAt(3) / 90] })
export function dressing(pen, r, s) {
  const { inner: w, h, at, id } = r, d = DRESS[id], fc = SASH[id] || '#efe0c0', sash = pen2 => {
    if (r.wing || r.door) return
    pen2.fill([at(0, -h), at(w, -h), at(w, -h + 7), at(0, -h + 7)], fc); pen2.rule(...at(0, -h + 7), ...at(w, -h + 7), 1.2); if (w > 120) pen2.fill([at(w / 2 - 2, -h), at(w / 2 + 2, -h), at(w / 2 + 2, -h + 7), at(w / 2 - 2, -h + 7)], INK, .5)
  }
  if (s.blinds) { const n = Math.round(17 * s.blinds); pen.stamp(thing(id + 'blind' + n, q => { for (let i = 0; i < n; i++) { const v = -h + 8 + i * 6.4; q.fill([at(0, v), at(w, v), at(w, v + 4.2), at(0, v + 4.2)], '#7d8c7a'); q.rule(...at(0, v + 4.4), ...at(w, v + 4.4), .8) } for (const u of [40, 110]) q.rule(...at(u, -h), ...at(u, -h + 8 + n * 6.4), 1) })) }
  pen.stamp(thing(id + 'sash', sash))
  const shade = Math.round(s.shade)
  if (shade) pen.stamp(thing(id + 'shade' + shade, q => { const c = SHADE[id] || '#e7c98a', b = -h + shade; q.fill([at(-1, -h - 2), at(w + 1, -h - 2), at(w + 1, b), at(-1, b)], c, 1, cloth(c)); q.rule(...at(0, b), ...at(w, b), 1.5); if (shade < 100) { q.rule(...at(w / 2, b), ...at(w / 2, b + 9), 1); q.oval(...at(w / 2, b + 11), 2, 2, INK) } }))
  if (d) {
    // At rest a curtain is kept; on the move it is drawn afresh for every frame, and its folds let out as it comes across.
    const k0 = s.drawn || 0, moving = k0 > 0 && k0 < 1, wide = moving ? lerp(d[1], w * .53, k0) : Math.round(k0 ? w * .53 : d[1]), q = clamp((wide / w - .4) / .1), f = q * q * (3 - 2 * q); if (!wide) return
    const cur = q => { for (const k of [0, 1]) { const u = k ? w : 0, j = k ? -1 : 1, m = lerp(.8, .97, f), e = lerp(.45, .95, f), c = d[0]; q.blob([at(u, -h), at(u + j * wide, -h), at(u + j * wide * m, -h * .5), at(u + j * wide * e, 0), at(u, 0)], c, .5, 1, cloth(c)); q.ln([at(u + j * wide, -h), at(u + j * wide * m, -h * .5), at(u + j * wide * e, 0)], 1.3); q.ln([at(u + j * wide * .5, -h), at(u + j * wide * .5 * (m + .1), -h * .5), at(u + j * wide * .5 * e, 0)], .9); if (f) q.ln([at(u + j * wide * .76, -h), at(u + j * wide * .7, 0)], .8, INK, f) } }, seed = 49 + id.charCodeAt(0)
    pen.stamp(moving ? record(cur, seed) : thing(id + 'cur' + wide, cur, seed))
  }
}
// Cones of lamplight: [across, up, half width at the lamp, at the foot, drop, colour, strength].
const CONE = { a0: [120, -58, 6, 34, 26, WHITE, .55], e0: [75, -72, 12, 46, 42, BUTTER, .6], d1: [196, -64, 10, 60, 80, '#f59a5a', .8], c2: [44, -52, 8, 30, 26, WHITE, .5], d2: [105, -74, 14, 72, 48, WHITE, .5], d3: [186, -64, 14, 44, 80, BUTTER, .4], c0: [66, -62, 12, 32, 78, WHITE, .28], a4: [80, -44, 13, 40, 60, '#f7cf82', .5], e4: [70, -68, 13, 44, 84, '#f3b767', .5], f1: [70, -84, 14, 46, 100, WHITE, .2], d4: [105, -84, 14, 62, 100, WHITE, .3], f3: [116, -53, 6, 30, 22, WHITE, .5], h0: [33, -70, 14, 30, 84, BUTTER, .4], h1: [56, -58, 12, 26, 72, WHITE, .3], h3: [33, -84, 4, 34, 98, WHITE, .3] }
export function cone(pen, r) { const c = CONE[r.id]; if (!c) return; const [u, v, a, b, h, col, al] = c, q = r.at; pen.fill([q(u - a, v), q(u + a, v), q(u + b, v + h), q(u - b, v + h)], col, al) }
export const lampOf = r => { const c = CONE[r.id]; return c ? r.at(c[0], c[1] + 14) : r.at(r.inner * .5, -r.h * .62) }
export const curtain = id => hex((DRESS[id] || [SHADE[id] || CREAM])[0]).map(v => v / 255)
const SPILL = { d1: 1, d2: .8, d0: .6, a0: .5, e0: .5, e1: .5, c1: .8, c2: .5, f1: .5, e2: .5, d3: .6, a3: .6, d4: .7, c4: .7, f0: .4 }
// Light that gets out onto the brick: a ring of brushwork round the window, never over it.
export const spill = (pen, r, al) => {
  const { x, w, sill: s } = r, k = SPILL[r.id] ?? .4, o = r.zone * .137, look = { mode: MODE.stroke, param: 0, still: 1, uv: (X, Y) => [X / 614 + o, Y / 614 + o * 1.7] }
  if (r.wing) {
    const out = [r.at(-9, -124), r.at(r.inner + 10, -124), r.at(r.inner + 10, 18), r.at(-9, 18)], hole = [r.at(-1, -r.h - 1), r.at(r.inner + 1, -r.h - 1), r.at(r.inner + 1, 9), r.at(-1, 9)]
    for (let i = 0; i < 4; i++) pen.fill([out[i], out[(i + 1) % 4], hole[(i + 1) % 4], hole[i]], '#c9704e', al * .7, look); return
  }
  const p = blobPoints([[x - 34, s - 96], [x + w * .5, s - 134], [x + w + 34, s - 96], [x + w + 36, s + 6], [x + w * .5, s + 34], [x - 36, s + 6]], .7), l = x - 11, q = x + w + 11, t = s - r.h - 15, b = s + 11, far = 999
  for (const c of [[l - far, 0, l, 900], [q, 0, q + far, 900], [l, 0, q, t], [l, b, q, 900]]) { const g = clipBox(p, ...c); if (g.length > 2) pen.fill(g, '#d9794c', al * k * 1.25, look) }
}

// The furniture van, backed in from the alley. x: its tail. down: how far the ramp is let down.
const LETTERS = { M: [[0, 10, 0, 0, 3.5, 6, 7, 0, 7, 10]], O: [[1, 1, 6, 1, 7, 5, 6, 9, 1, 9, 0, 5, 1, 1]], V: [[0, 0, 3.5, 10, 7, 0]], I: [[2, 0, 2, 10]], N: [[0, 10, 0, 0, 6.5, 10, 6.5, 0]], G: [[6.5, 2, 4, 0, 1, 1, 0, 5, 1, 9, 4, 10, 6.5, 8.5, 6.5, 5.5, 4, 5.5]], S: [[6, 1.5, 3, 0, .5, 2, 1.5, 4.5, 5, 5.5, 6, 8, 3.5, 10, .5, 8.5]], T: [[0, 0, 7, 0], [3.5, 0, 3.5, 10]], R: [[0, 10, 0, 0, 5, 0, 6.5, 2.5, 5, 5, 0, 5], [3, 5, 6.5, 10]], A: [[0, 10, 3.5, 0, 7, 10], [1.4, 6.5, 5.6, 6.5]], E: [[6, 0, 0, 0, 0, 10, 6, 10], [0, 5, 4.5, 5]] }
export function sign(pen, x, y, text, s, c, w) { let u = 0; for (const l of text) { if (LETTERS[l]) for (const p of LETTERS[l]) { const q = []; for (let i = 0; i < p.length; i += 2) q.push([x + (u + p[i]) * s, y + p[i + 1] * s]); pen.ln(q, w, c) } u += l === 'I' ? 6.5 : l === ' ' ? 6 : 10.5 } }
export function van(pen, x, down, t, moving) {
  const jog = moving ? 1.2 * sin(t * 9) : 0, y = 897, top = y - 186 + jog, end = x + 330, c = '#d29a3e'
  pen.fill([[x + 4, y - 4], [end, y - 4], [end, y + 5], [x - 6, y + 5]], '#22323c', .6)
  pen.poly([[x, top], [end, top], [end, y - 24 + jog], [x, y - 24 + jog]], c, 1.8, 1, cloth(c, .5)); pen.fill([[x + 1, top + 1], [end, top + 1], [end, top + 13], [x + 1, top + 13]], '#f0dfba'); pen.rule(x, top + 13, end, top + 13, 1.4)
  pen.fill([[x + 1, y - 62 + jog], [end, y - 62 + jog], [end, y - 54 + jog], [x + 1, y - 54 + jog]], TEAL, .95); sign(pen, x + 30, top + 32, 'MOVING', 3.4, '#5a2436', 5); sign(pen, x + 32, top + 80, 'STORAGE', 1.7, '#5a2436', 2.4)
  for (const u of [62, 262]) { pen.oval(x + u, y - 16, 21, 21, '#1b1a22'); pen.oval(x + u, y - 16, 10, 10, '#c9b896'); pen.ring(x + u, y - 16, 10, 10, 1.4) }
  pen.slab(x - 3, y - 30 + jog, 10, 8, '#c0392f', 1); if (down > 0) { const a = lerp(2.2, .62, down); pen.ln([[x, y - 26], [x - cos(a) * 46, y - 26 + sin(a) * (a > 1.2 ? -34 : 40)]], 5, '#a8663c'); const w = 30 * down; pen.poly([[x, top + 8], [x - w * .55, top + 16], [x - w * .55, y - 34], [x, y - 26]], '#e0b04e', 1.5) }
}

// ---------------------------------------------------------------- in the rooms, behind the people
export function behind(pen, r, s, t, L) {
  const X = u => r.x + u, Y = v => r.sill + v
  if (s.cake) { pen.zone = 6; pen.blob([[X(16), Y(-46)], [X(44), Y(-94)], [X(100), Y(-98)], [X(134), Y(-52)], [X(118), Y(10)], [X(30), Y(10)]], '#8a3f34', .9); const g = 1.5 * sin(t * 7.1) + sin(t * 11.3); pen.blob([[X(34 - g), Y(-44)], [X(54), Y(-76 - g)], [X(92), Y(-78 - g)], [X(116 + g), Y(-46)], [X(102), Y(-4)], [X(46), Y(-4)]], '#d9703a', .9)
    pen.stamp(thing('bunting', q => { for (let i = 0; i < 9; i++) { const u = 8 + i * 17, d = sin(i / 8 * Math.PI) * 9; q.fill([[X(u), Y(-101 + d)], [X(u + 9), Y(-101 + d)], [X(u + 4), Y(-91 + d)]], [HOT, MUST, TURQ][i % 3]) } q.ln([[X(0), Y(-102)], [X(75), Y(-91)], [X(150), Y(-102)]], 1, CREAM) })); pen.zone = r.zone }
  if (r.id === 'a2' && s.tv) { const f = .5 + .5 * sin(t * 2.1) * sin(t * .73) + .3 * (sin(Math.floor(t * 1.7) * 12.9) > .4 ? 1 : 0); if (s.lamp === false && L.el < 13) pen.fill(clipBox([[X(112), Y(-50)], [X(112), Y(-14)], [X(0), Y(16)], [X(0), Y(-96)]], X(-6), Y(-112), X(156), Y(20)), '#5f9aa4', .68 + .14 * f, { mode: MODE.brush, c2: '#7fb4b8', al2: .3, uv: (x, y) => [x / 600, y / 600] })
    pen.zone = 6; pen.blob([[X(111), Y(-50)], [X(134), Y(-50)], [X(135), Y(-20)], [X(111), Y(-20)]], mixc('#c9e2dc', '#eaf6ea', f), .35); const u = 121 + 3 * sin(t * .9), k = 1 + .12 * sin(t * 3.1); pen.oval(X(u), Y(-36), 4 * k, 5, '#8fb7b8'); pen.blob([[X(u - 7), Y(-21)], [X(u - 5), Y(-30)], [X(u + 5), Y(-30)], [X(u + 7), Y(-21)]], '#7fa6aa', .6); pen.zone = r.zone }
  if (r.id === 'd0') { const n = L.now.canvas, k = Math.min(1, Math.ceil(L.now.wet * 1.3 * 12) / 12); pen.stamp(thing(`vera-${n}-${k}`, q => canvas(q, X, Y, n, k))) }
  if (s.sheets) sheets(pen, r.id, X, Y, false)
  if (r.id === 'd1' && L.now.prizes) { pen.slab(X(98), Y(-76), 40, 4, OAK, 1); for (let i = 0; i < Math.min(4, L.now.prizes); i++) { const x = X(104 + i * 9.6), y = Y(-76); pen.poly([[x - 2.6, y - 2], [x + 2.6, y - 2], [x + 2.2, y], [x - 2.2, y]], INK, .6); pen.blob([[x - 3.6, y - 13], [x + 3.6, y - 13], [x + 2, y - 6], [x + .7, y - 2], [x - .7, y - 2], [x - 2, y - 6]], MUST, .6); pen.ring(x, y - 10.5, 5.4, 2.6, .8) } }
  if (r.id === 'a0') { // the pile of pages. When it is done it comes back bound in blue, and something else is begun on top of it
    const base = L.now.finished ? -38 : -31; if (L.now.finished) { pen.slab(X(62), Y(-38), 25, 7, '#33507a', 1); pen.rule(X(64), Y(-34.5), X(85), Y(-34.5), 1.6, WHITE) }
    const n = 2 + clamp((L.now.pages - 150) / 180, 0, 1) * 21, w = i => 1.3 * sin(i * 2.3) + .8 * sin(i * 5.1), up = []; for (let i = 0; i <= n; i += 3) up.push(i); pen.fill([...up.map(i => [X(66) + w(i), Y(base) - i]), [X(66) + w(n), Y(base) - n], [X(83) + w(n), Y(base) - n], ...[...up].reverse().map(i => [X(83) + w(i + 1), Y(base) - i])], WHITE)
    for (const i of up) pen.rule(X(66) + w(i), Y(base) - i, X(83) + w(i + 1), Y(base) - i, .6, '#8a8478'); pen.ln([[X(66), Y(base)], [X(66) + w(n), Y(base) - n], [X(83) + w(n), Y(base) - n], [X(83), Y(base)]], .9) }
  { const k = r.id === 'a1' ? 1 - s.here.reduce((k, p) => p.doing === 'baby' ? Math.max(k, near(p)) : k, 0) : 0; if (k) faint(pen, k, () => { pen.oval(X(106), Y(-19), 7, 6.4, '#cf8355'); pen.ln([[X(100), Y(-22)], [X(104), Y(-26)], [X(110), Y(-25)]], 2.2, '#2a1c22'); pen.blob([[X(110), Y(-14)], [X(116), Y(-23 + .5 * sin(t * 1.9))], [X(134), Y(-22 + .5 * sin(t * 1.9))], [X(142), Y(-12)]], WHITE, .8) }) }
}
// ---------------------------------------------------------------- on the tables, in front of the people
const plate = (pen, x, y, f, w = 8) => { pen.oval(x, y - 1.4, w, 2.2, WHITE); pen.ring(x, y - 1.4, w, 2.2, .8); if (f) pen.oval(x, y - 3, w * .55, 2, f) }
const glass = (pen, x, y, c = WHITE) => { pen.rect(x - 2, y - 7, 4, 7, c); pen.frame(x - 2, y - 7, 4, 7, .7) }
// Rooms with something on the table that moves by itself: steam, a cat, a sheet.
// Drawn so far, or already half cleared away: k from 0 to 1.
export const near = p => p ? Math.round((p.hold ?? 1) * 10) / 10 : 0 // how far somebody has settled to what they came to do
const faint = (pen, k, draw) => { const n = pen.n; draw(); if (k < 1) pen.fade(n, k) }
export const STIR = { d3: () => 1, g2: () => 1, f2: h => h.here.length, d4: h => h.here.length > 1 && h.laid?.kind !== 'dominoes' }
export function before(pen, r, s, t) {
  const X = u => r.x + u, Y = v => r.sill + v, at = name => s.here.find(p => p.place === name), id = r.id
  if (id === 'd3') cat(pen.seed(6), X(32), Y(-62), 19, 1, CREAM, t, 5)
  if (id === 'g2' && !at('g2.bed') && !at('g2.stand')) cat(pen.seed(8), ...r.at(r.inner * .5, 2), 26, -1, '#e8c9a0', t, 2)
  const doing = what => s.here.some(p => what.test(p.doing || '')); if (s.sheets) sheets(pen, id, X, Y, true)
  if (id === 'd4' && s.film) { film(pen, X, Y, t); return }
  { const k = id === 'f2' ? s.here.reduce((k, p) => p.place === 'f2.tub' || p.doing === 'scrub' ? Math.max(k, near(p)) : k, 0) : 0; if (k) faint(pen, k, () => tub(pen, X, Y, t, near(at('f2.tub')))) }
  if (id === 'd2' && s.sheets) return
  const laid = s.laid?.kind, set = (name, items) => { const t = items.length * s.laid.k, n = Math.floor(t + 1e-6), last = t - n; if (n) pen.stamp(thing(name + n, q => items.slice(0, n).forEach(f => f(q)))); if (last > .01) faint(pen, last, () => pen.stamp(thing(name + ' ' + n, items[n]))) } // one thing after another
  if (id === 'd2' && laid === 'cards') faint(pen, s.laid.k * 2, () => pen.stamp(thing('stakes', q => { for (const [u, c, n] of [[70, HOT, 3], [78, TURQ, 2], [102, WHITE, 4], [111, HOT, 2], [138, TEAL, 3], [146, MUST, 2]]) for (let i = 0; i < n; i++) q.slab(X(u), Y(-34) - i * 2.4, 7, 2.4, c, .6); for (const [u, k] of [[90, 0], [96, .3], [124, .1]]) q.fill([[X(u), Y(-34)], [X(u + 7), Y(-33) - k * 4], [X(u + 7), Y(-31)], [X(u), Y(-32)]], WHITE); for (const u of [60, 130, 162]) { q.slab(X(u), Y(-46), 5, 14, '#7a4a24', .8); q.rule(X(u + 2.5), Y(-46), X(u + 2.5), Y(-50), 1.8, '#7a4a24') } })))
  else if (id === 'd2' && laid === 'quilt') faint(pen, s.laid.k * 2, () => pen.stamp(thing('quilt', q => { const p = [[X(48), Y(-35)], [X(178), Y(-35)], [X(188), Y(12)], [X(150), Y(7)], [X(112), Y(14)], [X(74), Y(7)], [X(40), Y(12)]]; q.fill(p, CREAM); const cs = [HOT, TURQ, MUST, PLUM, WHITE, TEAL, PINK, OLIVE]; for (let j = 0; j < 3; j++) for (let i = 0; i < 10; i++) { const u = 52 + i * 12.6 + j * -(4.5 - i), w = 11 + j * .8, v = -33 + j * 13; q.fill([[X(u), Y(v)], [X(u + w), Y(v)], [X(u + w), Y(v + 11)], [X(u), Y(v + 11)]], cs[(i * 3 + j * 5) % 8]) } q.ln([...p, p[0]], 1.2, INK, 1, 1) })))
  else if (id === 'd2' && laid === 'meal') set('supper', [q => q.blob([[X(98), Y(-32)], [X(100), Y(-42)], [X(112), Y(-42)], [X(114), Y(-32)]], TEAL, .5), ...[[68, HOT], [90, OLIVE], [120, HOT], [150, OLIVE]].map(([u, f]) => q => plate(q, X(u), Y(-31), f)), ...[80, 134, 164].map(u => q => glass(q, X(u), Y(-32)))])
  else if (id === 'd2') pen.stamp(thing('fruit', q => { q.blob([[X(98), Y(-32)], [X(94), Y(-40)], [X(122), Y(-40)], [X(118), Y(-32)]], TEAL, .5); for (const [u, c] of [[101, TANG], [108, HOT], [115, MUST], [107, OLIVE]]) q.oval(X(u), Y(u === 107 ? -46 : -42), 4, 4, c) }))
  if (id === 'e0' && laid === 'cards') set('cards', [...[[66, 0], [74, .2], [82, -.1]].map(([u, a]) => q => q.fill([[X(u), Y(-35) + a * 3], [X(u + 6), Y(-35) - a * 3], [X(u + 6), Y(-33)], [X(u), Y(-33)]], WHITE)), q => glass(q, X(94), Y(-33), MUST), q => glass(q, X(56), Y(-33), MUST)])
  else if (id === 'e0' && laid === 'meal') set('lunch', [q => plate(q, X(90), Y(-33), TANG), q => plate(q, X(60), Y(-33), TANG), q => glass(q, X(75), Y(-33), TURQ)])
  if (id === 'c2') { pen.stamp(thing('stuff', q => { q.blob([[X(-2), Y(-32)], [X(24), Y(-33)], [X(28), Y(-24)], [X(18), Y(16)], [X(-4), Y(16)]], '#e98a6c', .5); q.ln([[X(24), Y(-33)], [X(28), Y(-24)], [X(18), Y(14)]], 1.2); q.ln([[X(10), Y(-28)], [X(8), Y(12)]], .9) })) }
  if (id === 'e1') { const p = near(at('e1.iron')); if (p) faint(pen, p, () => pen.stamp(thing('ironing', q => { q.blob([[X(88), Y(-33)], [X(118), Y(-32)], [X(120), Y(-14)], [X(108), Y(-10)], [X(96), Y(-16)]], '#e98a6c', .6); q.ln([[X(118), Y(-32)], [X(120), Y(-14)], [X(108), Y(-10)], [X(96), Y(-16)], [X(90), Y(-28)]], 1) }))) }
  if (id === 'f2') { pen.stamp(thing('pot', q => { q.blob([[X(12), Y(-34)], [X(12), Y(-48)], [X(36), Y(-48)], [X(36), Y(-34)]], HOT, .3); q.rule(X(12), Y(-48), X(36), Y(-48), 1.4) })); const on = Math.max(near(at('f2.stove')), near(at('f2.cook'))); if (on) faint(pen, on, () => { const p = []; for (let i = 0; i < 4; i++) p.push([X(21) + sin(t * 1.4 + i * 1.7) * 3, Y(-52 - i * 9)]); pen.ln(p, 2, WHITE) }); const fed = near(at('f2.high')); if (fed) faint(pen, fed, () => pen.oval(X(108), Y(-32), 5, 2, HOT)) }
  if (s.candles && !s.cake) { const [x, y] = r.at(r.inner * .5 + (r.zone % 3 - 1) * 12, 2), z = pen.zone, f = 1.5 * sin(t * 7.3 + r.zone) + sin(t * 11.9); pen.zone = 6; pen.oval(x, y - 20, 34 + f, 30 + f, '#f0a848', 0, .16); pen.oval(x, y - 19, 17 + f, 16 + f, '#f8c868', 0, .22); pen.slab(x - 5, y - 3, 10, 3, TEAL, .8); pen.slab(x - 2, y - 14, 4, 11, WHITE, .8); pen.oval(x + .3 * f, y - 18, 1.9, 3.8 + .3 * f, BUTTER); pen.zone = z }
  if (s.cake) { pen.stamp(thing('cake', q => { q.slab(X(52), Y(-22), 48, 14, PINK, 1.2); q.ln([[X(52), Y(-18)], [X(60), Y(-14)], [X(68), Y(-18)], [X(76), Y(-14)], [X(84), Y(-18)], [X(92), Y(-14)], [X(100), Y(-18)]], 2.2, WHITE); for (let i = 0; i < 6; i++) q.rule(X(57 + i * 7.6), Y(-22), X(57 + i * 7.6), Y(-30), 1.6, WHITE) })); for (let i = 0; i < 6; i++) pen.oval(X(57 + i * 7.6) + .6 * sin(t * 9 + i), Y(-34), 2.1, 3.6 + .5 * sin(t * 13 + i * 2), BUTTER) }
  else if (id === 'e3' && laid === 'meal') set('e3table', [q => plate(q, X(50), Y(-8), OLIVE), q => q.fill([[X(92), Y(-9)], [X(112), Y(-9)], [X(110), Y(-13)], [X(94), Y(-13)]], CREAM), q => glass(q, X(74), Y(-8), TURQ)])
  if (id === 'd4' && laid === 'dominoes') pen.stamp(thing('dominoes' + s.laid.k, q => { const k = s.laid.k, up = clamp(k * 1.5), top = lerp(-6, -22, up); q.slab(X(84), Y(top), 34, 4, OAK, 1); q.rule(X(88), Y(top + 4), X(lerp(100, 86, up)), Y(F), 2, WOOD); q.rule(X(114), Y(top + 4), X(lerp(102, 116, up)), Y(F), 2, WOOD); if (k === 1) for (let i = 0; i < 5; i++) q.slab(X(87 + i * 6), Y(-26) + i % 2, 4.4, 3.4, i % 2 ? WHITE : INK, .5) }))
  else if (id === 'd4') { const a = at('d4.l'), b = at('d4.r'), w = sin(t / 3.7 * 6.2832) * 5, up = Math.min(near(a), near(b)); if (up) faint(pen, up, () => { const p = [[X(94), Y(-66) - w], [X(122), Y(-54)], [X(152), Y(-60) - w], [X(150), Y(-22) - w * .4], [X(122), Y(-14)], [X(96), Y(-24) - w * .4]]; pen.blob(p, WHITE, .6, 1, { mode: MODE.brush, c2: '#b9d0cf', al2: .6, uv: (x, y) => [y / 512, x / 512] }); pen.ln([...p, p[0]], 1.2); pen.ln([[X(112), Y(-54)], [X(110), Y(-20)]], .9) }); if (up < 1) faint(pen, 1 - up, () => pen.stamp(thing('basket', q => { q.poly([[X(118), Y(-4)], [X(152), Y(-4)], [X(148), Y(16)], [X(122), Y(16)]], '#c9934f', 1.1); q.blob([[X(120), Y(-4)], [X(124), Y(-14)], [X(140), Y(-13)], [X(150), Y(-4)]], WHITE, .8) }))) }
  if (id === 'e4' && laid === 'meal') faint(pen, s.laid.k * 2, () => plate(pen, X(38), Y(-24), HOT))
}

// Friday-night things: the bath in the kitchen, dust sheets, and the film on the laundry window.
function tub(pen, X, Y, t, full) {
  pen.stamp(thing('tub', q => { q.blob([[X(30), Y(-20)], [X(96), Y(-20)], [X(90), Y(12)], [X(82), Y(F + 1)], [X(44), Y(F + 1)], [X(36), Y(12)]], '#a9b8ba', .25); q.ln([[X(30), Y(-20)], [X(36), Y(12)], [X(44), Y(F + 1)], [X(82), Y(F + 1)], [X(90), Y(12)], [X(96), Y(-20)]], 1.3, INK, 1, 2); q.tube([[X(28), Y(-20)], [X(63), Y(-18)], [X(98), Y(-20)]], [3, 3, 3], '#cfdcd8', 1); for (const v of [-8, 4]) q.rule(X(34), Y(v), X(92), Y(v), .8) }))
  for (let i = 0; i < 9; i++) { const u = 36 + i * 6.6, r = 3.2 + (i * 5 % 4) * .8; pen.oval(X(u), Y(-22) - (i % 3) * 2 + .7 * sin(t * 2.1 + i), r, r, WHITE) }
  if (full) { const n = pen.n; for (const k of [0, 1]) { const p = []; for (let i = 0; i < 4; i++) p.push([X(48 + k * 24) + sin(t * 1.1 + i * 1.5 + k * 2) * 4, Y(-52 - i * 11)]); pen.ln(p, 2.4, WHITE, .5) } if (full < 1) pen.fade(n, full) }
}
const COVER = { d2: [[52, -36, 122, 40], true], d3: [[8, -66, 72, 78], false], e3: [[4, -14, 142, 28], true], f1: [[4, -64, 42, 76], false], f3: [[78, -38, 68, 50], true] }
function sheets(pen, id, X, Y, front) { const c = COVER[id]; if (!c || c[1] !== front) return; const [u, v, w, h] = c[0]
  pen.stamp(thing('sheets' + id, q => { const p = [[X(u), Y(v + 4)], [X(u + w * .2), Y(v - 3)], [X(u + w * .55), Y(v + 1)], [X(u + w * .85), Y(v - 3)], [X(u + w), Y(v + 5)], [X(u + w + 4), Y(v + h)], [X(u + w * .7), Y(v + h - 5)], [X(u + w * .35), Y(v + h + 1)], [X(u - 4), Y(v + h - 3)]]; q.blob(p, '#e6dcc4', .5, 1, { mode: MODE.brush, c2: '#b9b4a6', al2: .6, uv: (x, y) => [y / 512, x / 512] }); q.ln([...p, p[0]], 1.2); for (const k of [.22, .5, .78]) q.ln([[X(u + w * k), Y(v)], [X(u + w * (k + .02)), Y(v + h * .5)], [X(u + w * (k - .02)), Y(v + h - 4)]], .9) })) }
// An old comedy, all greys: a train, two faces, a man who cannot stay on his feet, a couple going round and round.
function film(pen, X, Y, t) {
  const z = pen.zone; pen.zone = 6; const k = Math.floor(t * 7), f = .5 + .5 * sin(k * 12.9), shot = Math.floor(t / 11) % 5, q = t % 11, g = v => { const c = Math.round(clamp(v + .03 * f) * 255); return `rgb(${c},${c},${Math.min(255, Math.round(c * 1.03))})` }, hx = v => { const c = Math.round(clamp(v + .025 * f) * 255), h = n => n.toString(16).padStart(2, '0'); return '#' + h(c) + h(Math.min(255, c + 1)) + h(Math.min(255, c + 5)) }; void g
  const box = (u, v, w, h, c, al = 1) => pen.fill(clipBox([[X(u), Y(v)], [X(u + w), Y(v)], [X(u + w), Y(v + h)], [X(u), Y(v + h)]], X(0), Y(-108), X(210), Y(2)), c, al), in_ = p => clipBox(p.map(([u, v]) => [X(u), Y(v)]), X(0), Y(-108), X(210), Y(2)), dark = hx(.13), mid = hx(.45)
  box(0, -108, 210, 110, hx(.88)); if (sin(k * 7.7) > .8) box(30 + (k * 37 % 150), -108, .8, 110, hx(.6), .7)
  const man = (u, v, s, lean, step) => { const p = (a, b) => [u + (a * cos(lean) - b * sin(lean)) * s, v + (a * sin(lean) + b * cos(lean)) * s]; const L = (...l) => pen.ln(l.map(([a, b]) => { const e = p(a, b); return [X(e[0]), Y(e[1])] }), s * .1, dark, 1, 1); L([0, -.52], [.13 * step, -.26], [.2 * step, 0]); L([0, -.52], [-.12 * step, -.26], [-.2 * step, 0]); L([0, -.52], [0, -.82]); L([0, -.78], [.2, -.6 - .1 * step]); L([0, -.78], [-.2, -.58 + .1 * step]); const h = p(0, -.93), b = p(0, -1.04), e = p(-.13, -1.02), e2 = p(.13, -1.02); pen.oval(X(h[0]), Y(h[1]), s * .085, s * .1, dark); pen.ln([[X(e[0]), Y(e[1])], [X(e2[0]), Y(e2[1])]], s * .05, dark, 1, 1); pen.oval(X(b[0]), Y(b[1]), s * .075, s * .07, dark) }
  if (shot === 0) { pen.fill(in_([[0, -40], [40, -62], [84, -44], [130, -70], [210, -42], [210, -20], [0, -20]]), hx(.68)); box(0, -24, 210, 26, mid); box(0, -26, 210, 2.4, dark); const u = -90 + q * 34; for (let i = 0; i < 4; i++) box(u - i * 36, -46, 32, 18, dark); box(u + 34, -42, 24, 14, dark); box(u + 48, -56, 5, 16, dark); for (let i = 0; i < 12; i++) { const w = u - 28 + i * 7.4; if (w > 2 && w < 206) pen.oval(X(w), Y(-27), 3, 3, dark) } for (let i = 0; i < 6; i++) { const w = u + 50 - i * 15; if (w > 8 && w < 200) pen.oval(X(w), Y(-64 - i * 4 + sin(t * 2 + i) * 2), 6 + i * 1.4, 5 + i, hx(.97)) } }
  else if (shot === 1) { box(0, -108, 210, 110, hx(.34)); const n = .8 * sin(t * .8); for (const s of [-1, 1]) { const c = 105 + s * (40 - Math.min(12, q * 1.4)); pen.blob([[X(c - 24), Y(0)], [X(c - 18), Y(-26)], [X(c + 18), Y(-26)], [X(c + 24), Y(0)]], s < 0 ? dark : hx(.92), .5); pen.oval(X(c), Y(-54 + n * s), 20, 26, hx(.86)); pen.oval(X(c + s * 7), Y(-70), 20, 15, s < 0 ? dark : hx(.2)); pen.oval(X(c - s * 9), Y(-56), 2.2, 2.8, dark); pen.oval(X(c - s * 11), Y(-40), 3, sin(t * 8 + s) > 0 ? 2.6 : 1, dark) } }
  else if (shot === 2) { box(0, -22, 210, 24, hx(.6)); for (let i = 0; i < 5; i++) box((i * 52 - q * 14 % 52 + 208) % 260 - 40, -92, 34, 70, hx(.74)); const fall = q > 6 && q < 8.4 ? sin((q - 6) / 2.4 * Math.PI) : 0; man(70 + q * 6, -14, 62, fall * 1.4, fall > .2 ? .3 : sin(t * 7)) }
  else if (shot === 3) { pen.oval(X(105), Y(-52), 62, 46, hx(.98)); const a = t * 1.9; man(105 + 12 * cos(a), -10, 70, .08 * sin(a), .5 * sin(a * 2)); man(105 - 12 * cos(a), -10, 64, -.08 * sin(a), -.5 * sin(a * 2)) }
  else { box(0, -30, 210, 32, hx(.5)); const u = 220 - q * 26, j = 1.5 * Math.abs(sin(t * 9)); pen.fill(in_([[u, -34 - j], [u + 10, -52 - j], [u + 40, -54 - j], [u + 46, -40 - j], [u + 70, -38 - j], [u + 72, -26 - j], [u, -26 - j]]), dark); for (const w of [u + 14, u + 56]) if (w > 8 && w < 202) { pen.oval(X(w), Y(-24), 8, 8, dark); pen.oval(X(w), Y(-24), 4, 4, hx(.8)) } }
  pen.fill([[X(0), Y(-108)], [X(210), Y(-108)], [X(210), Y(2)], [X(0), Y(2)]], hx(.5), .1 * (sin(k * 3.1) > .5 ? 1 : 0)); pen.zone = z
}
export function cardTable(pen, x, y, k = 1, cards = true) { // k: how far it has been opened, from a flat board stood on its edge
  const up = clamp(k * 1.4 - .4), h = lerp(27, 4, clamp(k * 1.6)), top = y - 34 * up - (1 - up) * h
  if (up > 0) for (const d of [-1, 1]) pen.rule(x + d * 17, top + h, x + d * lerp(6, 19, up), y, 2.2, WOOD)
  pen.slab(x - 21, top, 42, h, OAK, 1.1); if (k < 1 || !cards) return
  for (let i = 0; i < 6; i++) pen.slab(x - 14 + i * 5, y - 38 + i % 2, 4, 3.4, i % 2 ? WHITE : INK, .5); pen.slab(x + 12, y - 45, 4.6, 11, '#7a4a24', .8)
}
// The fourth of July, over the river behind the roofs: each shell goes up, opens, and hangs.
export function fireworks(pen, s, calm) {
  const cs = [HOT, MUST, TURQ, WHITE, PINK, TANG, BUTTER]
  const every = .62, life = 3.1; for (let i = Math.max(0, Math.floor(s / every) - 7); i <= Math.floor(s / every); i++) { const R = rng(i * 97 + 5), at = i * every + R() * .8, a = s - at; if (a < 0 || a > life + .8 || R() < .22 && s < 1500) continue; const x = 230 + R() * 1180, y = 18 + R() * 48, c = cs[Math.floor(R() * 7)], c2 = cs[Math.floor(R() * 7)], big = 46 + R() * 46
    if (a < .8) { const k = a / .8; pen.ln([[x + 5, 150 - (150 - y) * k + 20], [x, 150 - (150 - y) * k]], 2.4, BUTTER, .9, 2); continue }
    const k = (a - .8) / life, r = big * (1 - (1 - Math.min(1, k * 2.2)) ** 3), al = calm ? .8 * (1 - k) : 1 - k ** 3, n = 15 + Math.floor(R() * 6); if (k < .5) pen.oval(x, y, r * 1.15, r * .95, c, 0, .16 * (1 - k * 2)); if (k < .1) pen.oval(x, y, 14, 14, WHITE, 0, .9)
    for (let j = 0; j < n; j++) { const b = j / n * 6.2832 + i, d = 20 * k * k, p = q => [x + cos(b) * r * q, y + sin(b) * r * q * .85 + d * q]; pen.ln([p(.4 + .45 * k), p(1)], 3.4 - 2 * k, j % 3 ? c : c2, al, 2); pen.oval(...p(1.05), 2.9 * (1 - k * .5), 2.9 * (1 - k * .5), j % 3 ? c : WHITE, 0, al); if (j % 2) pen.oval(...p(.5), 2, 2, c2, 0, al) } }
}

// ---------------------------------------------------------------- out on the wall
// Somebody's boiler, a long way down: a few soft puffs out of a chimney pot. t: seconds since it began, of long.
export function chimney(pen, x, y, t, long, wind) {
  for (let i = 0; i * 1.7 < t && i < 15; i++) { const a = (t - i * 1.7) / 8.5; if (a > 1 || i * 1.7 > long - 9) continue; const r = 3 + 15 * a, u = x + (10 + 46 * wind) * a * a + 5 * sin(i * 2.4) * a, v = y - 58 * a + 10 * a * a; pen.oval(u, v, r, r * .8, '#e6e4ea', i, .75 * Math.min(1, a * 6) * (1 - a)); pen.oval(u - r * .5, v + r * .3, r * .6, r * .5, '#fbf6ee', i, .6 * Math.min(1, a * 6) * (1 - a)) }
}
export function leaves(pen, x, y, s, c = '#4f7a52') { put(pen, 'plant' + c, x, y, q => { const R = rng(31); for (let i = 0; i < 7; i++) { const a = -Math.PI * (.12 + .76 * i / 6), l = 10 + 7 * R(), e = [cos(a) * l, -7 + sin(a) * l], m = [cos(a) * l * .5, -7 + sin(a) * l * .6]; q.tube([[0, -7], m, e], [1.2, 5, .6], i % 2 ? c : mixc(c, BUTTER, .25), .1, 0); q.ln([[0, -7], m, e], .7) } pot(q) }, s) }
const pot = q => { q.fill([[-6, -9], [6, -9], [4.4, 0], [-4.4, 0]], '#b5583c'); q.ln([[-6, -9], [-4.4, 0], [4.4, 0], [6, -9], [-6, -9]], 1) }
export function blooms(pen, x, y, s, c = HOT) { put(pen, 'bloom' + c, x, y, q => { const R = rng(17 + c.charCodeAt(2)); for (let i = 0; i < 9; i++) { const u = -9 + 18 * R(), v = -22 + 12 * R(); q.ln([[0, -6], [u * .6, v * .7], [u, v]], .9, '#355a42'); q.oval(u, v, 2.8, 2.8, i % 3 ? c : PINK) } for (let i = 0; i < 6; i++) q.oval(-9 + 18 * R(), -12 + 5 * R(), 3.6, 2.2, '#4f7a52', 3 * R()); q.fill([[-7, -9], [7, -9], [5, 0], [-5, 0]], '#b5583c'); q.ln([[-7, -9], [-5, 0], [5, 0], [7, -9], [-7, -9]], 1) }, s) }
// The same cat in a hurry. x, y: its feet.
export function catRun(pen, x, y, s, d, c, t) {
  const g = t * 15, q = (u, v) => [x + d * u * s, y + v * s - Math.abs(sin(g)) * s * .1], st = .42 * sin(g)
  for (const [u, a] of [[-.52, st], [-.4, st * .6], [.42, -st], [.54, -st * .6]]) pen.ln([q(u, -.42), q(u + a * .5, -.2), q(u + a, 0)], s * .13, c)
  pen.ln([q(-.62, -.55), q(-1, -.72), q(-1.3, -.6)], s * .11, c); pen.blob([q(-.7, -.5), q(-.4, -.74), q(.2, -.66), q(.6, -.74), q(.62, -.44), q(.1, -.32), q(-.5, -.3)], c, .8)
  pen.oval(...q(.82, -.78), s * .22, s * .2, c); pen.fill([q(.68, -.9), q(.7, -1.14), q(.84, -.96)], c); pen.fill([q(.84, -.96), q(.98, -1.12), q(1, -.86)], c)
}
export function cat(pen, x, y, s, d, c, t, seed = 0) {
  const q = (u, w) => [x + d * u * s, y + w * s], g = Math.max(0, sin(t * .37 + seed)) * sin(t * 2.3 + seed) * .16, turn = .05 * sin(t * .21 + seed * 2), shut = (t + seed) % 7 < .25
  pen.blob([q(-.5, 0), q(-.52, -.45), q(-.2, -.85), q(.1, -.95), q(.24, -.6), q(.3, 0)], c, .8); pen.oval(...q(.16 + turn, -1.1), .27 * s, .24 * s, c); pen.fill([q(-.04 + turn, -1.2), q(-.04 + turn, -1.5), q(.14 + turn, -1.3)], c); pen.fill([q(.2 + turn, -1.3), q(.36 + turn, -1.5), q(.38 + turn, -1.18)], c)
  pen.ln([q(-.45, -.05), q(-.9, -.1), q(-1.1, .25 + g), q(-.9 - g, .6)], s * .13, c); if (!shut) for (const u of [.12, .27]) pen.oval(...q(u + turn * 1.4, -1.12), .035 * s, .035 * s, c === INK ? BUTTER : INK)
}
const SILL = '#cfa388'
export function sill(pen, r) { pen.stamp(thing(r.id + 'sill', q => { if (r.wing) { const p = [r.at(-8, 1), r.at(r.inner + 4, 1), r.at(r.inner + 4, 10), r.at(-8, 10)]; q.fill(p, '#b98a7c'); q.rule(...p[0], ...p[1], 1.3); q.rule(...p[3], ...p[2], 1) } else q.slab(r.x - 10, r.sill + 2, r.w + 20, 8, SILL, 1.2) })) }

// ---------------------------------------------------------------- washing
const WASH = { shirt: [[-9, 0], [9, 0], [18, 13], [12, 18], [9, 13], [10, 36], [-10, 36], [-9, 13], [-12, 18], [-18, 13]], sheet: [[-26, 0], [26, 0], [27, 44], [10, 47], [-8, 43], [-27, 46]], pants: [[-9, 0], [9, 0], [12, 42], [4, 43], [0, 14], [-4, 43], [-12, 41]], sock: [[-3, 0], [3, 0], [3, 14], [9, 18], [7, 22], [-2, 19]], dress: [[-7, 0], [7, 0], [6, 14], [17, 42], [-17, 42], [-6, 14]], towel: [[-11, 0], [11, 0], [11, 25], [-11, 26]] }
export const LINES = [
  { ends: [1004, 538, 1344, 548], sag: 7, items: [[.07, 'sheet', WHITE, .9], [.26, 'sock', HOT], [.3, 'sock', HOT], [.37, 'towel', MUST, .8], [.47, 'sock', TURQ], [.52, 'towel', PINK, .8], [.7, 'shirt', '#e8d9b4'], [.82, 'pants', BLUE], [.93, 'shirt', HOT, .9]] },
  { ends: [1216, 272, 1340, 214], sag: 6, items: [[.24, 'towel', TURQ, .9], [.5, 'shirt', WHITE, .9], [.8, 'dress', '#e98a6c', .9]] },
  { ends: [792, 406, 846, 404], sag: 3, items: [[.25, 'sock', WHITE], [.5, 'sock', MUST], [.76, 'sock', WHITE]] },
  { ends: [230, 404, 270, 402], sag: 3, items: [[.5, 'towel', CREAM, .8]] }
]
// What is on the two long lines, besides the concept's own Monday wash.
const OTHER = [[
  [[.1, 'towel', CREAM], [.19, 'towel', CREAM], [.28, 'towel', '#e98a6c'], [.42, 'pants', '#4a5a6a'], [.55, 'pants', '#8a5a34'], [.7, 'sheet', '#cfe0d2', .85], [.9, 'sock', MUST], [.95, 'sock', MUST]],
  [[.08, 'dress', TURQ], [.2, 'dress', MUST, .8], [.34, 'shirt', WHITE], [.46, 'shirt', WHITE], [.58, 'shirt', '#a9c4cf'], [.74, 'sheet', '#e8b4a4', .8], [.92, 'sock', HOT]],
  [[.12, 'sheet', '#e8d9b4', .9], [.36, 'sheet', WHITE, .9], [.62, 'sheet', '#a9c4cf', .9], [.84, 'towel', HOT, .8]],
  [[.09, 'shirt', HOT, .8], [.2, 'pants', BLUE, .7], [.31, 'sock', WHITE], [.35, 'sock', WHITE], [.43, 'shirt', MUST, .7], [.56, 'towel', TURQ], [.68, 'dress', PINK, .75], [.8, 'sock', TURQ], [.84, 'sock', TURQ], [.93, 'towel', CREAM, .8]]
], [[[.3, 'pants', BLUE, .9], [.62, 'shirt', MUST, .9]], [[.22, 'sock', HOT], [.36, 'sock', HOT], [.62, 'sheet', WHITE, .55]], [[.28, 'dress', TURQ, .85], [.6, 'towel', PINK, .9], [.82, 'towel', WHITE, .8]]]]
export const hung = (i, n) => OTHER[i] && n ? { ...LINES[i], items: OTHER[i][(n - 1) % OTHER[i].length] } : LINES[i]
// k: how much of it is out. As it comes in, everything travels toward the window it belongs to, and goes in one piece at a time.
export function washing(pen, line, k, t, wind, end = 0) {
  const full = k > 0, [x0, y0, x1, y1] = line.ends, sag = full ? line.sag : 2, at = q => [lerp(x0, x1, q), lerp(y0, y1, q) + sin(q * Math.PI) * sag]
  pen.seed(3).ln([at(0), at(.25), at(.5), at(.75), at(1)], 1.3); pen.ln([at(0), [lerp(x0, x1, .5), lerp(y0, y1, .5) - 2], at(1)], .8)
  if (!full) return
  line.items.forEach(([q0, k_, c, s = 1], i) => { const q = end ? q0 + (1 - k) * 1.02 : q0 - (1 - k) * 1.02; if (q < .02 || q > .985) return; const [x, y] = at(q); put(pen, k_ + c, x, y, g => { const p = WASH[k_]; g.fill(p, c, 1, { mode: MODE.brush, c2: mixc(c, k_ === 'sheet' ? '#8fb0b4' : WHITE, .5), al2: .5, uv: (a, b) => [b / 512 + i * .13, a / 512 + i * .31] }); g.poly(p, null, 1.1); for (const u of k_ === 'sock' ? [0] : [p[0][0] + 2, p[1][0] - 2]) g.rule(u, -4, u, 3, 1.7, '#d9a45c') }, s, (.02 + .07 * wind) * sin(t * 1.4 + i * 1.9 + x * .01) + .05 * wind * sin(t * .5)) })
}

// ---------------------------------------------------------------- rain on the ground
const PUDDLES = [[742, 872, 62, 8], [612, 893, 40, 5], [1150, 893, 74, 6], [960, 852, 34, 4], [1262, 868, 44, 6], [846, 893, 30, 4]]
const pool = (pen, x, y, a, b, c, al, seed) => { const p = []; for (let i = 0; i < 9; i++) { const q = i / 9 * 6.2832, r = 1 + .16 * sin(q * 3 + seed) + .1 * cos(q * 5 + seed * 2); p.push([x + cos(q) * a * r, y + sin(q) * b * r]) } pen.fill(blobPoints(p, .9), c, al) }
export function puddles(pen, wet, sky) { PUDDLES.forEach(([x, y, a, b], i) => { const k = clamp(wet * 1.5 - .12 * i); if (k <= 0) return; pool(pen, x, y, a * k, b * k, sky, .8, i); pool(pen, x - a * .2 * k, y - b * .25 * k, a * .5 * k, b * .3 * k, mixc(sky, WHITE, .35), .6, i + 4) }) }
export function rings(pen, t, hard) { // drops landing: a ring that opens and is gone
  const R = rng(Math.floor(t * 5) * 7 + 3); for (let i = 0; i < 10 + 46 * hard; i++) { const x = 470 + R() * 1000, y = 832 + R() ** .8 * 62, k = R(); if (x > 1290 && y < 866) continue; pen.ring(x, y, 1.5 + 5 * k, .6 + 1.6 * k, .9, '#cfdde0', .75 * (1 - k * .7)) } }
export const shine = (pen, x0, x1, al) => { const c = (x0 + x1) / 2, w = (x1 - x0) / 2; for (let j = 0; j < 8; j++) for (const k of [-1, 0, 1]) { const u = j / 8, r = sin(j * 7.3 + k * 4.1 + x0); pen.oval(c + w * (k * .55 + .16 * r) * (1 - .25 * u), 829 + j * 6.2 + 2 * sin(k * 5 + j), w * (.3 + .1 * r) * (1 - .55 * u), 1.9 - .8 * u, '#e6b46a', 0, al * (1 - .8 * u)) } } // a lit window, broken up in the wet

// ---------------------------------------------------------------- birds
const GREYS = ['#d9d3cf', '#8d9aa6', '#6c7a88', WHITE]
export function pigeon(pen, x, y, s, d, c, peck = 0) {
  const q = (u, w) => [x + d * u * s, y + w * s], a = .5 * peck, h = (u, w) => q(u + a * .35, w + a)
  pen.blob([q(-.9, -.1), q(-.3, -.55), h(.25, -.62), h(.35, -.95), h(.62, -.9), h(.6, -.45), q(.3, -.1), q(-.3, -.02)], c, .85); pen.ln([q(-.9, -.1), q(-.3, -.55), h(.25, -.62), h(.35, -.95), h(.62, -.9), h(.6, -.45), q(.3, -.1)], .9); pen.ln([q(-.6, -.2), q(.1, -.4)], .9); pen.oval(...h(.48, -.8), .7, .7, INK); pen.rule(...q(0, -.05), ...q(0, .12), .9, HOT)
}
export function flying(pen, x, y, s, d, c, beat) { // beat: -1 wings down, 1 wings up
  const q = (u, w) => [x + d * u * s, y + w * s], v = w => w < 0 ? w * (.15 + .85 * beat) : w
  const w1 = [q(-.1, 0), q(-.55, v(-.75)), q(-1.15, v(-1)), q(-.75, v(-.45)), q(.2, .05)], body = [q(-1, .22), q(-.4, -.02), q(.4, -.08), q(.72, -.2), q(.86, -.1), q(.6, .14), q(.1, .28), q(-.5, .2)], w2 = [q(0, 0), q(.05, v(-.8)), q(.5, v(-1.25)), q(.5, v(-.55)), q(.35, .05)]
  pen.blob(w1, mixc(c, INK, .3), .7); pen.ln([...w1.slice(0, 4), q(-.2, .05)], .9); pen.blob(body, c, .8); pen.ln([...body.slice(0, 7), body[0]], .9); pen.blob(w2, c, .7); pen.ln(w2, .9)
}
// Abe's flock: out when he is up there, round and round the water tower and home again; in the loft by dark.
export const BIRDS = 6
export function bird(pen, t, i, c = GREYS[(i * 3 + 1) % 4]) { // each keeps its own slack on a shared ring
  const a = t * .42 + i * 1.05 + .16 * sin(t * .17 + i), x = 1046 + cos(a) * (134 + 14 * sin(i * 2.1)), y = 60 + sin(a) * (34 + 6 * sin(i)) + 6 * sin(t * .9 + i), glide = clamp((sin(t * .8 + i * 1.7) - .45) / .2), way = clamp(-sin(a) * 3.4, -1, 1)
  pen.seed(i + 2); flying(pen, x, y, 12.6 + i % 4 + 1.5 * sin(a), Math.abs(way) < .2 ? way < 0 ? -.2 : .2 : way, c, lerp(sin(t * 12 + i * 2), .55, glide))
}
export function perched(pen, t, L, feeding, white) {
  const hop = (t, every, long, f) => { const n = Math.floor(t / every), a = f(n - 1), k = clamp((t - n * every) / long); return a + (f(n) - a) * k * k * (3 - 2 * k) }
  if (white) pigeon(pen.seed(41), hop(t, 40, 3.4, n => 1196 + 14 * sin(n * 2.4)), 77, 14.5, hop(t, 23, .5, n => n % 2 ? 1 : -1) || .05, '#fbf6ea', Math.max(0, sin(t * .6) - .8) * 4) // Abe's favourite, on the loft whenever she is home
  const perch = [[1066, -3, 13, -1], [1090, -3, 12, -1], [1116, -4, 13, -1], [982, -4, 12, 1], [1050, -1, 11, 1]]
  perch.forEach(([x, y, s, d], i) => { const p = feeding ? Math.max(0, sin(t * 3.1 + i * 2)) : Math.max(0, sin(t * .7 + i * 2.4) - .85) * 4; if (L.el > -5) pigeon(pen.seed(i + 9), x + (feeding ? 3 * sin(t * .31 + i) : 0), ROOF + y, s, d, GREYS[(i * 5 + 2) % 4], p) })
  for (let i = 0; i < 6; i++) if ((i * 7 % 6 < 4) || L.el < -5) pigeon(pen.seed(i + 20), 1161 + i % 3 * 23, 108 + (i / 3 | 0) * 24, 9, i % 2 ? 1 : -1, GREYS[i % 4], 0)
}

// ---------------------------------------------------------------- the yard
export const trunk = pen => { const p = [[1026, 886], [1022, 820], [1034, 760], [1024, 706], [1032, 660]], w = [19, 14, 12, 9, 5]; pen.stamp(thing('trunk', q => { q.tube(p, w, '#3c2a33', 1.4, 3, 6); q.fill([[1017, 886], [1015, 820], [1028, 760], [1020, 706], [1036, 706], [1040, 760], [1029, 820], [1035, 886]], '#3c2a33', 0, { mode: MODE.brush, c2: '#6f4a48', al2: 0, uv: (x, y) => [y / 512, x / 512] }); q.strokes([[1017, 886], [1016, 820], [1029, 760], [1021, 706], [1030, 662], [1034, 662], [1028, 706], [1039, 760], [1028, 820], [1035, 886]], 0, '#6f4a48', .7, 88); for (const b of [[[1028, 756], [1004, 736], [980, 728]], [[1030, 730], [1062, 700], [1098, 696]], [[1026, 704], [1006, 672], [994, 648]], [[1030, 690], [1056, 664], [1072, 640]]]) q.ln(b, 5, '#3c2a33') })) }
// The tree of heaven: long feathered leaves, each swinging a little by itself. `full` is how much of it is out.
export const BOUGHS = [[984, 728, 13, 26], [1108, 712, 14, 34], [1010, 694, 13, 26], [1092, 672, 14, 34], [1048, 650, 15, 34], [1052, 706, 12, 40]]
const foliage = [] // where every leaf hangs, settled once
{ const R = rng(404), rr = (a, b) => a + (b - a) * R(); for (const [cx, cy, n, sp] of BOUGHS) { const list = []; for (let i = 0; i < n; i++) { const q = [cx + rr(-sp, sp) * .6, cy + rr(-sp, sp) * .42, rr(0, 6.28), rr(26, 42)], c = ['#3f6a4c', '#5a8450', '#2f5548', '#86a050', '#4b7a4c'][Math.floor(R() * 5)]; list.push([q, c, R()]) } foliage.push(list) } }
const AUTUMN = ['#d9a03a', '#c9762e', '#e0b85a', '#b0562c', '#a8893a']
export function bough(pen, i, full = 1, turned = 0) {
  pen.zone = 2; pen.seed(8 + i * 5)
  const leaf = (x, y, a, l, c) => { const from = pen.n, e = [x + cos(a) * l, y + sin(a) * l + l * .22], m = [x + cos(a) * l * .5, y + sin(a) * l * .5]; pen.ln([[x, y], m, e], 1.1, '#2a3f3a', 1, 3); for (let i = 1; i < 7; i++) { const t = i / 6.4, p = [lerp(x, e[0], t), lerp(lerp(y, m[1], t), e[1], t)]; for (const s of [-1, 1]) { const b = a + s * 1.05, k = l * .26 * (1.1 - t * .6); pen.fill(blobPoints([p, [p[0] + cos(b - .35) * k * .6, p[1] + sin(b - .35) * k * .6], [p[0] + cos(b) * k, p[1] + sin(b) * k], [p[0] + cos(b + .35) * k * .6, p[1] + sin(b + .35) * k * .6]], .8, 2), c) } } for (let i = from; i < pen.n; i++) { const o = i * 7, dx = pen.f[o] - x, dy = pen.f[o + 1] - y; pen.f[o + 4] = (x * .7 + y) % 6.28; pen.f[o + 5] = .25 + Math.hypot(dx, dy) / 40; pen.u[o + 6] |= 4 << 24 } }
  for (const [q, c, out] of foliage[i]) if (out < full) leaf(...q, turned ? mixc(c, AUTUMN[Math.floor(out * 97) % 5], clamp(turned * 1.7 - (out * 13 % 1) * .7)) : c)
}
// One leaf coming down, and all the ones that have.
const leaflet = (pen, x, y, a, l, c) => { const q = (u, v) => [x + cos(a) * u - sin(a) * v, y + sin(a) * u + cos(a) * v]; pen.fill(blobPoints([q(-l, 0), q(-l * .2, -l * .4), q(l, 0), q(-l * .2, l * .4)], .8, 2), c); pen.rule(...q(-l, 0), ...q(l * 1.3, 0), .7, '#5a3a2a') }
export function falling(pen, n, k, wind) { const R = rng(n * 77 + 5), b = BOUGHS[Math.floor(R() * BOUGHS.length)], x0 = b[0] + (R() - .5) * 50, y0 = b[1] + 6, y1 = 838 + R() * 50, drift = (R() - .72) * 260 * (.4 + wind), s = sin(k * 11 + R() * 6); leaflet(pen, x0 + drift * k + 16 * s * (1 - k * .5), lerp(y0, y1, k * k * .3 + k * .7), s * .9 + R() * 3, 6 + 2 * R(), AUTUMN[Math.floor(R() * 5)]) }
export function litter(pen, n) { const R = rng(808); for (let i = 0; i < n; i++) { const far = R() < .62, x = far ? 1030 + (R() + R() - 1) * 240 : 440 + R() * 1010, y = 829 + R() ** .9 * 62, a = R() * 6.28, l = 4 + 3 * R(), c = AUTUMN[Math.floor(R() * 5)]; if (x < 1330 || y > 872) leaflet(pen, x, y, a * .25, l, c) } }

// Water from a hose: over in an arc, in pieces.
export function jet(pen, [x, y], t) { const sway = 26 * sin(t * 1.1), R = rng(Math.floor(t * 20)); for (let i = 0; i < 26; i++) { const q = (i / 26 + t * 2.3) % 1, at = k => [x + 14 + k * (150 + sway), y - 6 - 58 * k + 118 * k * k + 6 * (R() - .5) * k], a = at(q), b = at(Math.min(1, q + .05)); pen.ln([a, b], 2.4 - 1.1 * q, i % 3 ? '#dcecef' : '#a9d0d8', .9) } for (let i = 0; i < 9; i++) pen.ring(x + 160 + sway + (R() - .5) * 70, y + 56 + R() * 12, 3 + 4 * R(), 1.4, .9, '#dcecef', .8) }

// A kite made of brown paper and somebody's old tie. [x, y]: the hand.
export function kite(pen, [x, y], t) { const X = x + 168 + 46 * sin(t * .31) + 15 * sin(t * 1.27), Y = 47 + 13 * sin(t * .47) + 5 * sin(t * 1.83), a = .5 + .22 * sin(t * 1.27 + 1), q = (u, v) => [X + cos(a) * u - sin(a) * v, Y + sin(a) * u + cos(a) * v]
  const m = [lerp(x, X, .55), lerp(y, Y, .45) + 15], s = []; for (let i = 0; i <= 12; i++) { const k = i / 12; s.push([(1 - k) ** 2 * x + 2 * k * (1 - k) * m[0] + k * k * X, (1 - k) ** 2 * y + 2 * k * (1 - k) * m[1] + k * k * Y]) } pen.ln(s, .8)
  pen.fill([q(0, -17), q(11, -3), q(0, 0)], HOT); pen.fill([q(0, -17), q(0, 0), q(-11, -3)], MUST); pen.fill([q(-11, -3), q(0, 0), q(0, 17)], HOT); pen.fill([q(11, -3), q(0, 0), q(0, 17)], MUST); pen.ln([q(0, -17), q(11, -3), q(0, 17), q(-11, -3), q(0, -17)], 1.1)
  const tail = []; for (let i = 0; i <= 10; i++) { const e = q(0, 17); tail.push([e[0] - i * 4.4 + 3 * sin(t * 4 - i * .8) * i / 6, e[1] + i * 2.2 + 4 * sin(t * 3.4 - i * .7) * i / 8]) } pen.ln(tail, 1); for (const i of [3, 6, 9]) { const p = tail[i]; pen.fill([[p[0] - 4, p[1] - 3], [p[0], p[1]], [p[0] - 4, p[1] + 3]], TURQ); pen.fill([[p[0] + 4, p[1] - 3], [p[0], p[1]], [p[0] + 4, p[1] + 3]], TURQ) } }

// ---------------------------------------------------------------- winter
const SNOW = '#eef2f4', SNOWS = '#b9c8d6'
const drift = (pen, x0, x1, y, h, seed = 1) => { if (h < .4) return; const n = Math.max(3, Math.round((x1 - x0) / 16)), up = [], R = rng(seed * 13 + Math.round(x0)); for (let i = 0; i <= n; i++) { const u = i / n; up.push([lerp(x0, x1, u), y - h * (i === 0 || i === n ? .25 : .75 + .5 * R())]) } pen.fill(blobPoints([...up, [x1, y + 1], [x0, y + 1]], .5, 3), SNOW); pen.ln(up, 1, '#6a7888', .8); pen.rule(x0 + 2, y + .4, x1 - 2, y + .4, 1.1, SNOWS) }
export function snowRoof(pen, k) {
  drift(pen, 80, 184, 66, 9 * k); for (const x of [211, 1237]) drift(pen, x, x + 36, ROOF - (x < 300 ? 49 : 53), 5 * k); drift(pen, 1140, 1230, 78, 8 * k)
  const a = [434, 42], b = [476, 10], c = [518, 42], h = 9 * k; pen.fill(blobPoints([a, [455, 26 - h * .6], [476, 10 - h], [497, 26 - h * .6], c, [500, 34], [476, 22], [452, 34]], .5, 3), SNOW); pen.ln([a, [455, 26 - h * .6], [476, 10 - h], [497, 26 - h * .6], c], 1, '#6a7888', .8)
}
export function snowTop(pen, k) { drift(pen, 0, 1290, ROOF - 7, 6 * k, 3) }
export function snowShed(pen, k) { pen.fill([[0, 812], [180, 823], [392, 836], [436, 878], [456, 908], [0, 908]], SNOW, .93 * clamp(k * 3), { mode: MODE.brush, c2: SNOWS, al2: .7, uv: (x, y) => [x / 420, y / 260] }); pen.ln([[0, 811], [180, 822], [392, 835], [462, 900]], 1.6, '#6a7888') }
export function snowSill(pen, r, k) { if (r.door) return; if (r.wing) { const h = 5 * k, a = r.at(-8, 1), b = r.at(r.inner + 4, 1), m = r.at(r.inner * .5, 1 - h * 1.4); pen.fill(blobPoints([a, r.at(r.inner * .2, 1 - h), m, r.at(r.inner * .8, 1 - h), b], .5, 3), SNOW) } else { drift(pen, r.x - 9, r.x + r.w + 9, r.sill + 2.5, 5.5 * k, r.zone); drift(pen, r.x - 8, r.x + r.w + 8, r.sill - r.h - 13, 3 * k, r.zone + 7) } }
export function snowIron(pen, k) { for (let r = 0; r < 4; r++) { const y = LAND.y(r); drift(pen, LAND.x0, LAND.x1, y + .5, 7 * k, r + 2); drift(pen, LAND.x0 - 2, LAND.x1 + 2, y - 37.5, 2.8 * k, r + 9); if (r < 3) for (let i = 2; i < 11; i += 1) { const t = i / 11, x0 = r % 2 ? 386 : 416, x1 = r % 2 ? 418 : 384, x = lerp(x0, x1, t); pen.rule(x - 6, y + FL * t - 1.2, x + 6, y + FL * t - 1.2, 1.8 * k, SNOW) } } }
export function snowYard(pen, k, open) { // trodden along the wall and out to the alley, whole everywhere else
  const al = clamp(k * 3), p = [[0, 824], [420, 824], [1292, 824], [1420, 864], [1600, 906], [1600, 908], [0, 908]]; pen.fill(p, SNOW, .93 * al, { mode: MODE.brush, c2: SNOWS, al2: .7, uv: (x, y) => [x / 420, y / 260] })
  const R = rng(12); for (let i = 0; i < 46; i++) { const u = i / 46, x = 470 + u * 1010, y = 851 + 40 * clamp((u - .02) * 6) + (i % 2 ? 3.4 : -3.4) + R() * 2; pen.oval(x, y, 5, 1.9, '#8fa3b5', .06, .75 * al) } drift(pen, 581, 611, 822, 7 * k); drift(pen, 615, 645, 828, 7 * k); if (!open) drift(pen, 402, 528, 824, 6 * k)
}
// Our own pot: which of the five paintings of it (bake.js) goes with the day of the year.
export const OUR_POT = yearDay => yearDay < 78 || yearDay > 304 ? 3 : yearDay < 118 ? 4 : yearDay < 152 ? 1 : yearDay < 263 ? 0 : 2
export function snowOurs(pen, k) { drift(pen, 1484, 1558, 842, 9 * k, 5); drift(pen, 40, 1476, 890, 5 * k, 6); drift(pen, 1562, 1604, 890, 5 * k, 7) }
// Where Stan has dug, from the door to the alley: bare stone, and what he threw up along the wall side. Our own sill hides the near edge.
const PATH = [[464, 877], [900, 877], [1300, 878], [1420, 881], [1500, 896], [1660, 930]], pathY = x => { for (let i = 1; i < PATH.length; i++) if (x <= PATH[i][0]) { const [a, b] = PATH[i - 1], [c, d] = PATH[i]; return lerp(b, d, clamp((x - a) / (c - a))) } return 930 }
export function dug(pen, { clean, front }, deep) {
  const piece = (x0, x1, al) => {
    if (al <= 0 || x1 - x0 < 6) return; const R = rng(31), up = [], down = [], all = []; for (let i = 0; i < 90; i++) all.push([R(), R(), R()])
    const xs = [x0]; for (let x = Math.ceil((x0 + 1) / 22) * 22; x < x1 - 4; x += 22) xs.push(x); xs.push(x1); for (const x of xs) { const q = all[Math.round(x / 22) % 90], y = pathY(x); up.push([x, y - 10 + q[0] * 2.4]); down.push([x, y + 10 + q[1] * 2]) }
    if (x0 < 470) { // off the doorstep and round the corner, the width of the door
      const low = 836 + 52 * clamp((x1 - 464) / 80), cut = list => list.map(([x, y]) => [Math.min(x, x1), Math.min(y, low)]); while (up.length > 1 && up[0][0] < 560) up.shift(); while (down.length > 1 && down[0][0] < 540) down.shift()
      up.unshift(...cut([[500, 832], [503, 846], [514, 858], [536, 865]])); down.unshift(...cut([[430, 834], [436, 856], [458, 875], [500, 886]]))
    } else up[0] = [x0 + 5, up[0][1]]; if (x1 < 1600) { const e = up.length - 1; up[e] = [x1 - 5, up[e][1] + 3]; down[e] = [x1 + 4, down[e][1]] }
    pen.zone = ZONE.yard; pen.fill([...up, ...down.reverse()], '#4c6a68', al, { mode: MODE.brush, c2: '#6f8c80', al2: .6, uv: (x, y) => [x / 300, y / 200] }); pen.zone = ZONE.snowYard
    pen.fill([...up, ...up.map(([x, y]) => [x, y + 3.6 * deep + .8]).reverse()], '#8fa3b5', al) // the cut edge, in shadow
    for (let i = 1; i < up.length; i++) { const [a, b] = up[i - 1], [c, d] = up[i], q = all[Math.round(c / 22 + 40) % 90], h = (3 + 6 * q[2]) * deep; if (c < 560) continue; pen.oval((a + c) / 2 + q[0] * 6, (b + d) / 2 - h * .15, 14 + q[1] * 4, h, SNOW, .04, al); if (q[1] > .5) pen.ln([[a + 4, b - h * .5], [(a + c) / 2 + 4, b - h * 1.05], [c + 2, d - h * .6]], 1, '#9fb0c0') }
  }
  const mid = 464 + 1040 * front; if (front) piece(464, mid, 1); piece(front ? mid : 464, 1654, clean)
}
export function snowTree(pen, k) { for (const b of [[[1028, 753], [1004, 733], [980, 725]], [[1030, 727], [1062, 697], [1098, 693]], [[1026, 701], [1006, 669], [994, 645]], [[1030, 687], [1056, 661], [1072, 637]]]) pen.ln(b, 3.4 * k, SNOW) }
export function snowman(pen, k, melt) { // k: how far they have got
  const x = 874, y = 861, a = 1 - .3 * melt, ball = (cy, r, q) => { if (q <= 0) return; const s = r * (.35 + .65 * q); pen.oval(x, cy + (r - s), s, s * .94, SNOW); pen.ring(x, cy + (r - s), s, s * .94, 1.1, '#6a7888'); pen.ln([[x + s * .5, cy + (r - s) + s * .55], [x + s * .78, cy + (r - s) + s * .1], [x + s * .7, cy + (r - s) - s * .35]], s * .16, SNOWS) }
  const r1 = 17 * a, r2 = 12.5 * a, r3 = 9 * a, y1 = y - r1 * .9, y2 = y1 - r1 * .8 - r2 * .7, y3 = y2 - r2 * .8 - r3 * .7; ball(y1, r1, clamp(k * 3)); ball(y2, r2, clamp(k * 3 - 1)); ball(y3, r3, clamp(k * 3 - 2))
  if (k > .9) { pen.zone = 7; for (const [u, v] of [[-3, -2], [2.6, -2.4]]) pen.oval(x + u, y3 + v, 1.3, 1.5, INK); pen.fill([[x - .5, y3 - .4], [x - .5, y3 + 2], [x - 9, y3 + 1.8]], '#e0752a'); for (const v of [-4, 1, 6]) pen.oval(x - 1, y2 + v, 1.2, 1.2, INK); pen.ln([[x - 11 * a, y2 - 3], [x - 22, y2 - 12]], 1.8, WOOD); pen.ln([[x + 11 * a, y2 - 3], [x + 23, y2 - 9]], 1.8, WOOD); pen.ln([[x - r3, y3 + r3 * .8], [x, y3 + r3 * 1.05], [x + r3, y3 + r3 * .7]], 4, HOT); pen.ln([[x + r3 * .6, y3 + r3], [x + r3 * .7, y3 + r3 + 10]], 3.4, HOT); pen.poly([[x - 9, y3 - r3 * .75], [x + 9, y3 - r3 * .75], [x + 7.4, y3 - r3 * .75 - 10], [x - 7.4, y3 - r3 * .75 - 10]], '#8d9aa6', 1) } // a pail for a hat
}
// What people put out for the time of year: [order, key, stamp, paint].
const PUMPKIN = [['f1', 128, 11], ['e2', 24, 10], ['b1', 74, 9], ['h1', 58, 9], ['a4', 30, 12]], BULBS = [HOT, MUST, '#6fae7a', '#6fa8c4', '#e98ab0']
export function festive(l, L) {
  const out = [], m = l.month, d = l.date, lit = L.el < 10
  if (m === 10 && d > 21 || m === 11 && d < 4) out.push([3205, 'pumpkins', 'dusk', pen => { for (const [id, u, s] of PUMPKIN) { const [x, y] = ROOMS[id].at(u, 1), face = lit && m === 10 && d > 28; for (const [k, w] of [[-.5, .62], [.5, .62], [0, .7]]) pen.oval(x + k * s, y - s * .62, s * w, s * .66, k ? '#d9772a' : '#e88a34'); pen.ring(x, y - s * .62, s * 1.06, s * .66, 1); pen.rule(x, y - s * 1.25, x + 2, y - s * 1.6, 2, '#5a7a44'); pen.zone = face ? 6 : 7; const c = face ? '#ffe08a' : '#6a3420'; for (const e of [-.4, .4]) pen.fill([[x + (e - .18) * s, y - s * .62], [x + (e + .18) * s, y - s * .62], [x + e * s, y - s * .95]], c); pen.fill([[x - .5 * s, y - s * .42], [x + .5 * s, y - s * .42], [x, y - s * .16]], c); pen.zone = 7 } }])
  if (m === 12 && d > 7 || m === 1 && d < 7) {
    out.push([3401, 'bulbs', 'dusk', pen => { for (const r of [0, 1]) { const y = LAND.y(r) - 36, n = 21; let was; for (let i = 0; i <= n; i++) { const x = lerp(LAND.x0, LAND.x1, i / n), v = y + 5 + 5 * Math.abs(sin(i / n * Math.PI * 4)); if (was) pen.rule(...was, x, v, .9, '#2c4a3e'); was = [x, v]; pen.zone = lit ? 6 : 7; if (lit) pen.oval(x, v + 3, 5.4, 5.4, BULBS[i % 5], .1, .28); pen.oval(x, v + 3, 2.3, 2.8, BULBS[i % 5]); pen.zone = 7 } } }])
    for (const [id, u, h] of [['d2', 22, 88], ['e3', 128, 76], ['h0', 66, 70], ['a2', 128, 74]]) { if (m === 1 && id === 'e3') continue; const r = ROOMS[id]; out.push([2000 + r.r * 100 + 42, 'tree ' + id, 'dusk', pen => { pen.zone = r.zone; const q = (a, b) => r.at(u + a, F + b); for (let i = 0; i < 4; i++) { const v = -h * (.12 + i * .2), w = h * (.3 - i * .06); pen.poly([q(-w, v), q(w, v), q(0, v - h * .32)], i % 2 ? '#3f6a4c' : '#2f5548', 1) } pen.rule(...q(0, 0), ...q(0, -h * .12), 4, WOOD); const R = rng(r.zone); for (let i = 0; i < 14; i++) { const a = R(), v = -h * (.15 + .72 * a), w = h * .24 * (1 - a); pen.zone = lit ? 6 : r.zone; pen.oval(...q((R() * 2 - 1) * w, v), 2, 2, BULBS[i % 5]) } pen.zone = lit ? 6 : r.zone; pen.oval(...q(0, -h * 1.05), 3.4, 3.4, MUST) }]) }
  }
  // The Lindauers' window: one more light each evening for eight evenings (10 to 17 December, that year).
  if (m === 12 && d >= 10 && d <= 17) out.push([2048, 'candles', `${lit && l.hour < 22.5}`, pen => { const r = ROOMS.e0, q = (a, b) => r.at(30 + a, b), n = d - 9; pen.zone = r.zone; pen.rule(...q(-16, -8), ...q(16, -8), 1.8, MUST); pen.rule(...q(0, 0), ...q(0, -14), 2.2, MUST); pen.rule(...q(-6, 0), ...q(6, 0), 2.4, MUST); for (let i = 0; i < 9; i++) { const a = -16 + i * 4, top = i === 4 ? -18 : -13; if (i !== 4 && (i < 4 ? 8 - i : 8 - i + 1) > n) continue; pen.rule(...q(a, -8), ...q(a, top), 1.8, CREAM); if (lit && l.hour < 22.5) { pen.zone = 6; pen.oval(...q(a, top - 3), 1.4, 2.6, '#ffe08a'); pen.zone = r.zone } } }])
  return out
}
export const ashcan = (pen, x, y, tilt) => put(pen, 'can' + tilt, x, y, q => { q.slab(-14, -34, 28, 34, '#8d9a9c', 1.4); for (const k of [-8, -2, 4, 9]) q.rule(k, -32, k, -2, .8); const c = cos(tilt), s = sin(tilt), r = (u, v) => [u * c - v * s, -36 + u * s + v * c]; q.poly([r(-16, -4), r(16, -4), r(16, 1), r(-16, 1)], '#a9b4b2', 1.2); q.poly([r(-4, -8), r(4, -8), r(4, -4), r(-4, -4)], '#a9b4b2', 1) })
export function rope(pen, a, b, t, out = 1, turning = 1) { // paid out from one to the other, and then turned by the two of them
  b = [lerp(a[0], b[0], out), lerp(a[1] + 12, b[1], out)]; const f = cos(t * 5.6 - 2.67), h = lerp(lerp(24, 60, out), f > 0 ? 62 * f : 78 * f, turning), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h], p = [a, [lerp(a[0], m[0], .26), lerp(a[1], m[1], .69)], m, [lerp(b[0], m[0], .26), lerp(b[1], m[1], .69)], b]; pen.ln(p, 2.2, CREAM, 1, 6); pen.ln(p, .8, INK, 1, 6)
}
export function door(pen, r, open) { const { x, w, sill } = r, y0 = sill - 104, k = lerp(w, 20, open); pen.fill([[x, y0], [x + k, y0], [x + k, y0 + 119], [x, y0 + 119]], '#2f5a5c'); pen.rule(x + k, y0, x + k, y0 + 118, 1.4); if (open < .97) faint(pen, (1 - open) * 3, () => { const q = u => x + u * k / w; pen.frame(q(14), y0 + 14, (w - 28) * k / w, 34, 1.1); pen.rect(q(14) + 1, y0 + 15, (w - 28) * k / w - 2, 32, '#c9b06a', .55); pen.frame(q(14), y0 + 60, (w - 28) * k / w, 42, 1); pen.oval(q(w - 9), y0 + 62, 2.2 * k / w, 2.2, MUST) }) }
// A door in the back wall of a room. First what is through it, then the leaf, which swings out over whoever is coming.
export const DOOR_H = 101
export function doorway(pen, r, [u, w], open) { const x = u - w / 2, q = (a, b) => r.at(a, b), y = F - 6; pen.poly([q(x - 3, y), q(x - 3, y - DOOR_H - 3), q(x + w + 3, y - DOOR_H - 3), q(x + w + 3, y)], '#e9d6b0', 1); if (open > 0) { pen.fill([q(x, y), q(x, y - DOOR_H), q(x + w, y - DOOR_H), q(x + w, y)], '#54404e'); pen.fill([q(x, y), q(x + w * .3, y - 8), q(x + w, y - 8), q(x + w, y)], '#7a5a54') } }
export function leaf(pen, r, [u, w, hinge, c], open) { const a = u - hinge * w / 2, k = lerp(w, w * .2, open * open * (3 - 2 * open)), b = a + hinge * k, dip = 5 * open, q = (p, v) => r.at(p, v), y = F - 6, top = y - DOOR_H, in_ = f => a + hinge * k * f, h = f => dip * f; pen.poly([q(a, y), q(a, top), q(b, top - dip * .6), q(b, y + dip)], mixc(c, INK, .16 * open), 1.1)
  for (const [f0, f1] of [[.1, .48], [.92, .48]]) { const p = f0 < f1 ? [[.18, top + 9], [.82, top + 9], [.82, top + 42], [.18, top + 42]] : [[.18, top + 50], [.82, top + 50], [.82, y - 8], [.18, y - 8]]; const v = p.map(([f, g]) => q(in_(f), g + (g > top + 45 ? h(f) * .5 : -h(f) * .3))); pen.ln([...v, v[0]], .8) }
  pen.oval(...q(in_(.9), y - 42), 1.8, 1.8, MUST) }
export function ball(pen, a, b, t) { // from one pair of hands to the other, on the count the two of them share (see toss in acts.js)
  const q = (t / 3.2 % .5) / .5, first = (t / 3.2 % 1) < .5, k = clamp((q - .24) / .7), [p, r] = first ? [a, b] : [b, a]; pen.oval(lerp(p[0], r[0], k), lerp(p[1], r[1], k) - sin(k * Math.PI) * 46, 5, 5, HOT); pen.ring(lerp(p[0], r[0], k), lerp(p[1], r[1], k) - sin(k * Math.PI) * 46, 5, 5, 1)
}

export const lie = (pen, kind, r, [u, v], draw) => { const [x, y] = r.at(u, v); draw(pen, kind, x, y) }
