// The corner itself: buildings, ground, the cafe shell, the poster column, trees and lamps. Nothing here moves.
// Adapted from concept/scene.js. Railings and leaves come out as lists, because they are painted one bar and one leaf at a time.
import { W, H, SCALE, RW, RH, MESH, INFO, view, obj, mat, flat, glow, patch, box, lathe, ball, cyl, tube, ring, frame, at, tex, texMat, tp } from './studio.js'
import { rng, lerp, clamp, smooth, sin, cos, sqrt, abs, min, max, PI, floor, hypot, atan2, norm, add, mul, cross, along, col, N1, N2, fbm } from './maths.js'
export const RAILS = [], SIGNS = [], LEAVES = [], GROUNDS = new Set(), LAMPS = [], CHIMNEYS = []
const IRON = flat('#1f2a26', { gloss: .3 }), BRASS = flat('#a9833f', { gloss: .8 })
const glassAt = (x, y, z, c = '#7a1a22', h = .11) => lathe(x, y, z, [[.022, 0], [.026, h * .6], [.03, h]], flat(c, { gloss: .8 }), { seg: 8 }), bottleAt = (x, y, z, c = '#1f3d2a', h = .28, r = .037) => lathe(x, y, z, [[r, 0], [r, h * .58], [r * .4, h * .75], [r * .36, h], [1e-4, h]], flat(c, { gloss: .9 }), { seg: 10 })

export const V = view([0, 2.3, 0], [0, 2.3, 10], { f: 960 * SCALE, cx: 800 * SCALE, cy: 492 * SCALE })
export const COR = { ax: -3.6, bx: 1.0, z: 12.5 }, DL = norm([-.47, 0, .883]), DR = norm([.47, 0, .883]), NL = [-DL[2], 0, DL[0]], NR = [DR[2], 0, -DR[0]]
export const onL = fn => frame(DL, [0, 1, 0], NL, [COR.ax, 0, COR.z], fn), onR = fn => frame(DR, [0, 1, 0], NR, [COR.bx, 0, COR.z], fn), onC = fn => frame([1, 0, 0], [0, 1, 0], [0, 0, -1], [COR.ax, 0, COR.z], fn)
export const ptL = (s, o) => [COR.ax + DL[0] * s + NL[0] * o, COR.z + DL[2] * s + NL[2] * o], ptR = (s, o) => [COR.bx + DR[0] * s + NR[0] * o, COR.z + DR[2] * s + NR[2] * o]

// ---- stone, glass, iron ----
const stone = (c, course = .42) => { const [r, g, b] = col(c); return mat((q, x, y, z, wx, wy, wz) => { let k = 1 + .16 * fbm((wx + wz) * .7, wy * .8) + .06 * N1(floor(wy / course) * 7.3, floor((wx + wz * .7) / .9 + floor(wy / course) * .5) * 3.1); if (((wy / course) % 1 + 1) % 1 < .06) k *= .78; q.r = r * k; q.g = g * k; q.b = b * k }) }
const STONE = stone('#dccba4'), STONE2 = stone('#d3bd97'), STONE3 = stone('#cdb894'), TRIM = flat('#e6d7b3', { vary: .12 }), SLATE = flat('#59667f', { vary: .25, gloss: .15 })
// Glow is painted as if every lamp were lit; `id` says whose lamp it is, and the live light decides. Windows 64-255: the higher, the sooner lit.
const PANE = mat((q, u, v, s, x, y) => { // French window: white glazing bars, curtain, sky in the glass
  const a = abs(u - .5), bar = a < .035 || a > .44 || v < .03 || v > .97 || abs(v - .74) < .014 || abs(v - .36) < .012, k = N1(s * 17.3, s * 5.1) * .5 + .5
  if (bar) { q.r = .72; q.g = .68; q.b = .56; return }
  const cur = a > .2 + .1 * sin(v * 5 + s) && N1(s * 3.7, 2) > -.4; q.id = 64 + floor(clamp(k) * 191)
  if (cur) { q.r = q.g = q.b = .5 } else { q.r = .05; q.g = .08; q.b = .12; q.glass = .5 + .5 * v }
  q.er = cur ? 1.0 : 1.2; q.eg = cur ? .57 : .61; q.eb = cur ? .22 : .18
})
const shutter = c => { const [r, g, b] = col(c); return mat((q, u, v) => { const k = u < .1 || u > .9 || v < .04 || v > .96 || abs(v - .5) < .025 ? 1.05 : .62 + .5 * ((v * 26) % 1); q.r = r * k; q.g = g * k; q.b = b * k }) }
const SHUT = [shutter('#7f9a8e'), shutter('#a7b0a0'), shutter('#6d8794')]
// A balcony front as drawn lines: rails, bars and rings.
function railing(x0, y0, z0, L, H1, near) {
  const P = (x, y) => tp(x0 + x, y0 + y * H1, z0), line = (pts, w) => RAILS.push({ pts, w, near }), run = (y, w) => { const n = max(2, floor(L / 1.1)); for (let i = 0; i < n; i++) line([P(L * i / n, y), P(L * (i + .5) / n, y), P(L * (i + 1) / n, y)], w) }
  run(.97, .055); run(.8, .02); run(.04, .045); if (near === 0) return
  for (let x = .065; x < L; x += .13) { line([P(x, .06), P(x, .2), P(x, .31)], .017); line([P(x, .57), P(x, .68), P(x, .8)], .017) }
  for (let x = .195; x < L; x += .39) for (let i = 0; i < 4; i++) { const a = k => { const t = (i + k) * PI / 2; return P(x + cos(t) * .125, .44 + sin(t) * .155) }; line([a(0), a(.5), a(1)], .017) }
}
// One street front: X along it, Y up, Z out over the pavement.
function front(L, o) {
  const { bays, floors = 5, st = STONE, sh = 0, seed = 1, y0 = 4.35, near = false } = o, hF = [3.35, 3.15, 3.05, 2.95, 2.8], bw = L / bays, R = rng(seed)
  obj(o.size ?? 1.1, near ? .3 : 0, near ? .4 : .15)
  if (o.shop) { patch([0, 0, 0], [L, 0, 0], [0, y0, 0], o.shop, { w: seed }) }
  let y = y0; box(L / 2, y0 - .02, .13, L, .24, .34, TRIM)
  for (let f = 0; f < floors; f++) {
    const h = hF[f], ww = 1.12, wh = f === floors - 1 ? 1.8 : 2.35, long = f === 1 || f === floors - 1
    patch([0, y, 0], [L, 0, 0], [0, h, 0], st, { nu: 2 })
    for (let b = 0; b < bays; b++) {
      const cx = (b + .5) * bw, s = seed * 3.7 + f * 1.31 + b * 2.17
      patch([cx - ww / 2, y + .16, .012], [ww, 0, 0], [0, wh, 0], PANE, { w: s })
      box(cx, y + .16 + wh + .1, .09, ww + .42, .2, .2, TRIM); for (const k of [-1, 1]) box(cx + k * (ww / 2 + .07), y + .16 + wh / 2, .05, .13, wh, .12, TRIM)
      if (f && f < 2 || f === 0) box(cx, y + .16 + wh + .27, .13, ww + .62, .1, .3, TRIM)
      if (f > 0 && f < floors - 1 && bw > 2) for (const k of [-1, 1]) if (R() < .85) patch([cx + k * (ww / 2 + .14) + (k < 0 ? -.52 : 0), y + .2, .06], [.52, 0, 0], [0, wh - .08, 0], SHUT[sh])
      if (!long && !(near && f === 0)) { box(cx, y + .08, .2, ww + .5, .12, .4, TRIM); railing(cx - ww / 2 - .2, y + .14, .38, ww + .4, .85, near ? 1 : o.far ? 0 : 1) }
    }
    if (long || near && f === 0) { box(L / 2, y + .06, .36, L, .16, .72, TRIM); railing(0, y + .14, .7, L, .95, near ? 2 : o.far ? 0 : 1); for (let b = 0; b <= bays * 2; b++) box(b * bw / 2, y - .1, .28, .14, .3, .5, TRIM) } else box(L / 2, y + .02, .07, L, .12, .16, TRIM)
    y += h
  }
  box(L / 2, y, .3, L, .3, .7, TRIM); box(L / 2, y - .2, .15, L, .2, .35, TRIM); patch([0, y + .15, .1], [L, 0, 0], [0, 3.1, -1.3], SLATE); patch([0, y + 3.25, -1.2], [L, 0, 0], [0, .8, -3], SLATE)
  for (let b = 0; b < bays; b++) { const cx = (b + .5) * bw; box(cx, y + 1.35, -.2, 1.15, 2, 1.1, TRIM); patch([cx - .4, y + .55, .36], [.8, 0, 0], [0, 1.55, 0], PANE, { w: seed + b * 1.9 + 40 }) }
  for (let i = 0; i < bays / 2; i++) { const x = R() * L; box(x, y + 4.4, -2, .9, 2.4, .5, flat('#b0785a')); for (let k = 0; k < 3; k++) cyl(x - .3 + k * .3, y + 5.6, -2, .09, y + 6.1, flat('#b5623f'), { seg: 8 }); CHIMNEYS.push(tp(x, y + 6.1, -2)) }
}
const shopfront = (c1, c2, L) => mat((q, u, v, s, x, y, z) => { // a row of painted shopfronts further down the street
  const m = u * L, n = floor(m / 4.4), k = (m / 4.4) % 1, c = N1(n * 5.3 + s, 3) > .1 ? c1 : c2, w = v * 4.35; let r = c[0], g = c[1], b = c[2]
  if (w > .6 && w < 2.75 && k > .06 && k < .94 && abs(k - .5) > .02) { const lamp = .55 + .4 * N1(m * 2.2, w * 2.5); r = .1; g = .08; b = .06; q.er = .62 * lamp; q.eg = .34 * lamp; q.eb = .12 * lamp; q.id = 32 + (abs(n * 7 + floor(s * 3)) & 31) } else if (w > 3 && w < 3.7 && k > .1 && k < .9) { r *= 1.5; g *= 1.5; b *= 1.5; if (abs(w - 3.35) < .13 && sin(m * 19) + N1(m * 6, 1) > -.2 && k > .22 && k < .78) { r = .7; g = .55; b = .22 } }
  q.r = r; q.g = g; q.b = b
})

// ---- the cafe block and its neighbours ----
const LS = 13.5, G1 = col('#23463f'), G2 = col('#6e2a25'), G3 = col('#2b3d5c')
onL(() => at(0, 0, 0, 0, () => { front(LS, { bays: 6, near: true, seed: 3, sh: 0 }); at(LS, 0, 0, 0, () => front(16, { bays: 7, seed: 8, st: STONE2, sh: 1, shop: shopfront(G3, G2, 16) })); at(LS + 16, 0, 0, 0, () => front(22, { bays: 9, seed: 21, st: STONE3, sh: 2, shop: shopfront(G2, G1, 22) })); at(LS + 38, 0, 0, 0, () => front(40, { bays: 15, seed: 25, st: STONE, sh: 1, shop: shopfront(G1, G3, 40) })) }))
onR(() => { front(LS, { bays: 6, near: true, seed: 5, sh: 0 }); at(LS, 0, 0, 0, () => front(17, { bays: 7, seed: 12, st: STONE3, sh: 2, shop: shopfront(G2, G3, 17) })); at(LS + 17, 0, 0, 0, () => front(20, { bays: 8, seed: 31, st: STONE2, sh: 1, shop: shopfront(G1, G2, 20) })); at(LS + 37, 0, 0, 0, () => front(40, { bays: 15, seed: 35, st: STONE, sh: 0, shop: shopfront(G3, G1, 40) })) })
onC(() => front(COR.bx - COR.ax, { bays: 2, near: true, seed: 7, sh: 0 }))
// opposite sides of both streets
const WID = 11
onL(() => frame([1, 0, 0], [0, 1, 0], [0, 0, -1], [6, 0, WID], () => { front(24, { bays: 10, seed: 41, st: STONE3, sh: 1, shop: shopfront(G1, G2, 24) }); at(24, 0, 0, 0, () => front(26, { bays: 10, seed: 44, st: STONE, sh: 2, shop: shopfront(G3, G2, 26) })); at(50, 0, 0, 0, () => front(40, { bays: 15, seed: 47, st: STONE2, sh: 0, shop: shopfront(G2, G1, 40) })) }))
onR(() => frame([1, 0, 0], [0, 1, 0], [0, 0, -1], [8, 0, WID], () => { front(22, { bays: 9, seed: 51, st: STONE2, sh: 0, shop: shopfront(G2, G1, 22) }); at(22, 0, 0, 0, () => front(26, { bays: 10, seed: 54, st: STONE3, sh: 1, shop: shopfront(G1, G3, 26) })); at(48, 0, 0, 0, () => front(40, { bays: 15, seed: 57, st: STONE, sh: 2, shop: shopfront(G2, G3, 40) })) }))
obj(1.4, 0, 0); onL(() => patch([92, 0, 14], [0, 0, -30], [0, 17, 0], STONE3)); onR(() => patch([92, 0, 14], [0, 0, -30], [0, 16, 0], STONE3))

// ---- ground: wet setts, granite kerbs, pavement ----
const SETTS = mat((q, x, y, z, wx, wy, wz) => {
  const row = floor(wz / .2), cx = floor(wx / .16 + (row & 1) * .5), t = N1(cx * 7.7 + row * 1.3, row * 5.9), fz = (wz / .2) % 1, fx = ((wx / .16 + (row & 1) * .5) % 1 + 1) % 1, gap = fz < .13 || fx < .13 ? .55 : 1, p = fbm(wx * .42 + 3, wz * .75), wet = smooth(-.02, .3, p)
  const k = gap * (1 + .35 * t) * lerp(1, .55, wet); q.r = .235 * k * (1 + .2 * t); q.g = .215 * k; q.b = .25 * k * (1 - .15 * t); q.wet = lerp(.16, .74, wet) * (gap < 1 ? .8 : 1)
})
const FLAG = mat((q, x, y, z, wx, wy, wz) => { const p = fbm(wx * .5 + 20, wz * .8), wet = smooth(.0, .35, p), g = ((wx * .9 + wz * .2) % 1 + 1) % 1 < .025 || ((wz * .9) % 1 + 1) % 1 < .03 ? .7 : 1, k = g * (1 + .12 * N1(wx * 3, wz * 3)) * lerp(1, .66, wet); q.r = .42 * k; q.g = .37 * k; q.b = .34 * k; q.wet = lerp(.1, .5, wet) * (q.ny > .5 ? 1 : 0) })
export const GROUND = obj(1.15, 0, .15); GROUNDS.add(GROUND); patch([-60, 0, 4], [130, 0, 0], [0, 0, 120], SETTS, { nu: 90, nv: 90 })
GROUNDS.add(obj(1, .25, .15)); const PW = 3.9
onC(() => box((COR.bx - COR.ax) / 2, .07, PW / 2, COR.bx - COR.ax, .14, PW, FLAG)); onL(() => box(45, .07, PW / 2 - .6, 90, .14, PW + 1.2, FLAG)); onR(() => box(45, .07, PW / 2 - .6, 90, .14, PW + 1.2, FLAG)); for (const x of [COR.ax, COR.bx]) cyl(x, 0, COR.z, PW, .14, FLAG, { seg: 60 })
onL(() => box(48, .07, WID - 1.2, 84, .14, 2.4, FLAG)); onR(() => box(50, .07, WID - 1.2, 84, .14, 2.4, FLAG))
cyl(-9.6, 0, 9.6, 4.9, .14, FLAG, { seg: 60 }); cyl(9.4, 0, 8.2, 4.7, .14, FLAG, { seg: 60 })

// ---- cafe ground floor ----
const WOOD = flat('#1f4a42', { gloss: .25, vary: .12 }), WOODL = flat('#35685a', { gloss: .25 }), GOLD = flat('#c79a3f', { gloss: .7 })
// Sign lettering, as a sign painter would do it: each letter is a few strokes, thick (1) or thin (0), three points to a stroke.
const stem = x => [1, x, 0, x, .5, x, 1], foot = [0, .1, .02, .36, .02, .62, .04], roof = [0, .1, .98, .36, .98, .62, .96], arm = [0, .1, .53, .3, .53, .5, .53], cap = [1, .12, .98, .6, .77, .12, .53]
const ABC = { C: [.68, [0, .62, .78, .4, 1, .14, .8], [1, .14, .8, .03, .5, .14, .2], [0, .14, .2, .4, 0, .62, .22]], A: [.7, [0, 0, 0, .17, .5, .34, 1], [1, .34, 1, .51, .5, .68, 0], [0, .13, .33, .34, .33, .55, .33]], F: [.6, stem(.1), roof, arm], E: [.66, stem(.1), roof, arm, foot], É: [.66, stem(.1), roof, arm, foot, [1, .28, 1.1, .37, 1.18, .47, 1.27]], B: [.68, stem(.1), cap, [1, .12, .53, .68, .28, .12, .02]], L: [.62, stem(.1), foot], R: [.7, stem(.1), cap, [1, .26, .52, .45, .26, .68, 0]],
  O: [.74, [0, .37, 1, .12, .87, .04, .5], [1, .04, .5, .12, .13, .37, 0], [0, .37, 0, .62, .13, .7, .5], [1, .7, .5, .62, .87, .37, 1]], S: [.62, [0, .55, .8, .34, 1, .13, .78], [1, .13, .76, .32, .52, .52, .26], [0, .53, .24, .32, 0, .08, .2]], V: [.68, [1, 0, 1, .17, .5, .34, 0], [0, .34, 0, .5, .5, .66, 1]], I: [.24, stem(.12)], N: [.72, [0, .1, 0, .1, .5, .1, 1], [1, .1, 1, .35, .5, .6, 0], [0, .6, 0, .6, .5, .6, 1]], T: [.66, [0, 0, .96, .33, .98, .66, .96], stem(.33)], ' ': [.36] }
function lettering(t, w) { // -> strokes across a board w wide, in metres from its lower left corner
  const gap = .2, L = [...t].reduce((a, c) => a + ABC[c][0] + gap, -gap), k = w * .86 / L, H1 = .37, out = []; let x = w * .07; for (const c of t) { for (const [th, ...q] of ABC[c].slice(1)) out.push({ th, pts: [0, 1, 2].map(i => [x + q[i * 2] * k, .1 + q[i * 2 + 1] * H1]) }); x += (ABC[c][0] + gap) * k } return out }
const fasciaTex = (t, w, side) => tex(floor(w * 160), 109, (g, W1, H1) => { g.fillStyle = '#173a35'; g.fillRect(0, 0, W1, H1); g.strokeStyle = '#c79a3f'; g.lineWidth = 3; g.strokeRect(8, 6, W1 - 16, H1 - 12); g.strokeStyle = '#f4cc62'; g.lineCap = 'round'; for (const { th, pts: [a, b, c] } of lettering(t, w)) { g.lineWidth = side ? 18 : th ? 15 : 10; g.beginPath(); g.moveTo(a[0] * 160, H1 - a[1] * 160); g.quadraticCurveTo((2 * b[0] - .5 * (a[0] + c[0])) * 160, H1 - (2 * b[1] - .5 * (a[1] + c[1])) * 160, c[0] * 160, H1 - c[1] * 160); g.stroke() } })
function cafeWall(L, bays, text, door) {
  obj(.8, .4, .7); const bw = L / bays
  box(L / 2, 3.95, -.05, L, .82, .3, WOOD); box(L / 2, 4.36, .02, L, .08, .5, WOODL); box(L / 2, 3.52, .02, L, .07, .36, WOODL)
  if (text) { obj(.45, .1, 1); patch([text[2] ?? L / 2 - text[1] / 2, 3.6, .12], [text[1], 0, 0], [0, .68, 0], texMat(fasciaTex(text[0], text[1], text[4]), 1.1, .12), { nu: 4 }); for (const { th, pts } of lettering(text[0], text[1])) SIGNS.push({ pts: pts.map(([x, y]) => tp((text[2] ?? L / 2 - text[1] / 2) + x, 3.6 + y, .13)), w: th ? .085 : .05 }); obj(.8, .4, .7) }
  for (let b = 0; b <= bays; b++) box(clamp(b * bw, .12, L - .12), 1.8, 0, .24, 3.5, .26, WOOD)
  for (let b = 0; b < bays; b++) { const x = b * bw; if (b === door) { box(x + bw / 2, 2.62, 0, bw, .07, .1, WOODL); continue } box(x + bw / 2, .36, 0, bw, .72, .16, WOOD); box(x + bw / 2, .36, .09, bw * .7, .46, .02, WOODL); box(x + bw / 2, .74, .02, bw, .06, .22, WOODL); box(x + bw / 2, 2.62, 0, bw, .07, .1, WOODL); box(x + bw / 2, 1.7, 0, .05, 1.9, .06, WOODL) }
}
onC(() => cafeWall(4.6, 3, ['CAFÉ BELLEROSE', 4.2], 1)); onL(() => frame([-1, 0, 0], [0, 1, 0], [0, 0, 1], [LS, 0, 0], () => cafeWall(LS, 5, ['VINS', 6.2, LS - 6.7, 2.1, 1]))); onR(() => cafeWall(LS, 5, ['TABAC', 5.4, .7, 1.75, 1]))
// inside: floor, mirrored back wall, zinc bar, lamps
obj(1, .2, .5)
const IFLOOR = flat('#7c4a2c'), ICEIL = flat('#b98f56'); for (const [y, m] of [[.16, IFLOOR], [3.45, ICEIL]]) { patch([COR.ax + .1, y, COR.z + .1], mul(DL, 13), [4.4, 0, 0], m); patch([COR.bx - .1, y, COR.z + .1], mul(DR, 13), [-4.4, 0, 0], m) }
const BACK = mat((q, u, v) => { // mirrored shelves of bottles behind the zinc
  const x = u * 10, y = v * 3.3; let r = .16, g = .07, b = .035, e = .35
  if (y > 1.15 && y < 2.75) { const s = floor((y - 1.15) / .54), h = (y - 1.15) % .54, i = floor(x * 6.4), t = (x * 6.4) % 1, n = N1(i * 3.1, s * 7.3), w = h > .3 ? .13 : .3; if (h < .045) { r = .3; g = .16; b = .07 } else if (n > -.35 && abs(t - .5) < w && h < .42 + n * .08) { const c = n > .3 ? [.42, .22, .05] : n > .05 ? [.07, .16, .08] : n > -.12 ? [.22, .05, .04] : [.5, .4, .2], l = t < .42 ? 1.7 : 1; r = c[0] * l; g = c[1] * l; b = c[2] * l } else { const m = .7 + .3 * N1(x * .9, y * 2); r = .62 * m; g = .37 * m; b = .13 * m; e = .6 } } else if (y >= 2.75) { r = .4; g = .24; b = .1 }
  q.r = r; q.g = g; q.b = b; q.er = r * e; q.eg = g * e; q.eb = b * e; q.id = 1
})
patch([-5.75, .16, 16.6], [8.9, 0, 0], [0, 3.3, 0], BACK)
// the long rooms down both side streets: panelling, a bench and mirrors in the lamplight
const ROOM = mat((q, u, v, s) => { const m = u * 9, k = (m / 1.5) % 1, y = v * 3.3; let r = .3, g = .16, b = .07, e = .3; if (y < 1.05) { r = .22; g = .06; b = .045 } else if (y > 1.2 && y < 2.6 && k > .1 && k < .9) { const n = .7 + .3 * N1(m * 1.3 + s, y * 2); r = .55 * n; g = .36 * n; b = .15 * n; e = .55 } else if (y > 2.7) { r = .45; g = .3; b = .14; e = .4 } q.r = r; q.g = g; q.b = b; q.er = r * e; q.eg = g * e; q.eb = b * e; q.id = 1 })
onL(() => patch([4.2, .16, -2.4], [9.2, 0, 0], [0, 3.3, 0], ROOM)); onR(() => patch([4.2, .16, -2.4], [9.2, 0, 0], [0, 3.3, 0], ROOM, { w: 5 }))
box(-1.3, .72, 15.2, 5.2, 1.1, .55, flat('#5a2f1c')); box(-1.3, 1.3, 15.2, 5.4, .07, .72, flat('#c3c9c6', { gloss: .9, metal: .25 }))
const [gr, gg, gb] = col('#ffd88a'), GLOBE = mat(q => { q.r = .7; q.g = .66; q.b = .55; q.er = gr * 2.4; q.eg = gg * 2.4; q.eb = gb * 2.4; q.id = 2 }); for (const [x, z] of [[-3, 14.1], [.4, 14.1], [-1.3, 14.9]]) { ball(x, 2.75, z, .17, GLOBE); tube([[x, 2.9, z], [x, 3.4, z]], .015, BRASS) }
for (let i = 0; i < 7; i++) (i % 3 ? glassAt : bottleAt)(-3.3 + i * .62, 1.335, 15.15 + (i % 2) * .1)
// ---- Morris column, trees, lamp ----
function morris(x, z) { at(x, .14, z, 0, () => {
  obj(.7, .8, .8); const GR = flat('#1f4d3d', { gloss: .3 }), post = (c1, c2, t1, t2, art) => tex(256, 360, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); art(g, w, h); g.fillStyle = c2; g.textAlign = 'center'; g.font = '700 58px Bodoni 72, Didot'; g.fillText(t1, w / 2, 62); g.font = 'italic 34px Bodoni 72, Didot'; g.fillText(t2, w / 2, h - 24) })
  lathe(0, 0, 0, [[.72, 0], [.72, .3], [.62, .42], [.6, .5]], GR, { seg: 28 }); lathe(0, 0, 0, [[.6, .5], [.6, 2.75]], flat('#c9b98f'), { seg: 28 }); lathe(0, 0, 0, [[.6, 2.72], [.68, 2.82], [.92, 2.92], [.94, 3.02], [.7, 3.1], [.66, 3.25], [.6, 3.55], [.4, 3.85], [.14, 4.05], [.08, 4.2], [.1, 4.3], [.02, 4.55]], GR, { seg: 28 }); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; ball(cos(a) * .92, 2.88, sin(a) * .92, .06, GR) }
  const P1 = [post('#d8a63a', '#7a1f18', 'CONCERT', 'ce soir', (g, w, h) => { g.fillStyle = '#7a1f18'; g.beginPath(); g.ellipse(w / 2, 200, 40, 62, .4, 0, 7); g.fill(); g.fillRect(w / 2 + 14, 90, 12, 110) }), post('#efe3c4', '#1f3f6a', 'THÉÂTRE', 'matinée', (g, w) => { g.fillStyle = '#c8452f'; g.beginPath(); g.moveTo(w / 2, 100); g.lineTo(w / 2 + 70, 300); g.lineTo(w / 2 - 70, 300); g.fill(); g.fillStyle = '#1f3f6a'; g.beginPath(); g.arc(w / 2, 120, 26, 0, 7); g.fill() }), post('#3f7f86', '#f2e3bd', 'BAL', 'samedi', (g, w) => { g.fillStyle = '#e8b04a'; g.beginPath(); g.arc(w / 2, 190, 70, 0, 7); g.fill() }), post('#b5452f', '#f2e3bd', 'CIRQUE', 'd’hiver', (g, w) => { g.fillStyle = '#f2e3bd'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(60 + i * 34, 200 - (i % 2) * 40, 18, 0, 7); g.fill() } })]
  obj(.45, .3, 1); for (let i = 0; i < 7; i++) { const a0 = -PI * .98 + i * .86, h0 = i % 2 ? .62 : .75; const T1 = P1[i % 4]; lathe(0, h0, 0, [[.612, 0], [.612, 1.1], [.612, 1.8]], mat((q, a, y) => { const c = T1((a - a0) / .78, 1 - y / 1.8); q.r = c[0]; q.g = c[1]; q.b = c[2] }), { a0, a1: a0 + .78, seg: 8 }) }
}) }
morris(-7.3, 9.75)
function tree(x, z, h, seed, spread = 3.4, leaves = 2600) {
  const R = rng(seed); obj(1, leaves > 3000 ? .7 : .25, .3); const BARK = mat((q, a, t, w, wx, wy, wz) => { const n = N1(wx * 6 + wz * 5, wy * 3.2) + .5 * N2(wx * 15, wy * 7), c = n > .25 ? [.5, .46, .3] : n > -.15 ? [.27, .25, .19] : [.16, .14, .13]; q.r = c[0]; q.g = c[1]; q.b = c[2] })
  const tips = [], grow = (p, d, L, r, n) => { const pts = [p]; let q = p, dd = d; for (let i = 0; i < 4; i++) { dd = norm(add(dd, [(R() - .5) * .35, R() * .12, (R() - .5) * .35])); q = along(q, dd, L / 4); pts.push(q) } tube(pts, t => r * (1 - .4 * t), BARK, { seg: 9 }); if (n > 0) for (let i = 0; i < (n > 2 ? 4 : 3); i++) { const a = R() * 6.28; grow(q, norm(add(mul(dd, .75), [cos(a) * .85, .1 + R() * .3, sin(a) * .85])), L * .72, r * .52, n - 1) } else tips.push(q) }
  tube([[x, 0, z], [x + .03, .25, z], [x + .02, 1, z]], t => .3 - .08 * t, BARK, { seg: 12 }); grow([x + .02, .9, z], [-.02, 1, .02], h, .22, 3)
  // leaves: place, facing, size, a number that decides colour and when it falls
  const per = floor(leaves / tips.length); for (const t of tips) for (let i = 0; i < per; i++) { const a = R() * 6.28, e = (R() - .5) * 2, k = .85 * Math.cbrt(R()), p = [t[0] + cos(a) * k * sqrt(1 - e * e) * 1.2, t[1] + e * k * .8, t[2] + sin(a) * k * sqrt(1 - e * e) * 1.2], u = norm([R() - .5, R() - .5, R() - .5]), v = norm(cross(u, [R() - .5, 1, R() - .5])), s = .13 + R() * .1; LEAVES.push({ p, u, v, s, hue: floor(R() ** 1.4 * 5), r: R(), tree: seed }) }
}
tree(6.42, 9.25, 2.9, 5, 3.4, 5200)
{ const [x, z] = ptR(15, 3.4); tree(x, z, 3.2, 8, 3, 1900); const [x2, z2] = ptR(25, 3.4); tree(x2, z2, 3.4, 9, 3, 1300) } { const [x, z] = ptL(19, 3.4); tree(x, z, 3.2, 12, 3, 1700) }
function lamp(x, z) { LAMPS.push([x, .14 + 3.3, z]); at(x, .14, z, 0, () => { obj(.7, .8, .5); lathe(0, 0, 0, [[.17, 0], [.17, .3], [.1, .42], [.08, .9], [.055, 1], [.045, 3]], IRON, { seg: 10 }); lathe(0, 0, 0, [[.09, 3.0], [.17, 3.45], [.2, 3.47], [.1, 3.65], [.02, 3.8]], mat((q, a, y) => { if (y < 3.45) { q.r = .5; q.g = .45; q.b = .3; q.er = 1.3; q.eg = .85; q.eb = .35; q.id = 3 } else { q.r = .03; q.g = .05; q.b = .05 } }), { seg: 6 }) }) }
{ const [x, z] = ptR(4.6, 3.55); lamp(x, z) } { const [x, z] = ptL(9, 3.55); lamp(x, z) }
// roofs behind us that throw the foreground into shade, morning and evening
export const HIDDEN = obj(); { const hid = flat('#000000'); box(-17.4, 3.5, -9, 16, 7, 6, hid); box(-5, 4, -13, 6, 8.6, 6, hid); box(8, 5, -9, 14, 11.6, 6, hid); box(-15.5, 7.6, -6.6, 1.5, 1.7, 1, hid); box(-11.4, 7.4, -6.6, 1.1, 1.3, 1, hid) }
