// What never moves: the mountains, the town, the great minaret, the souk wall, the marks on the ground, and our own terrace.
import { blob, flat, ribbon, oval, lerp, mixc, smooth, n1, n2, n3, ONE, TWO, THREE } from './paint.js'
import { LANES } from './move.js'
import { proj, CAM, HY } from './place.js'
import { ATLAS, TOWN, GROUND } from './areas.js'
const P = (X, Z, h = 0) => proj(X, Z, h).slice(0, 2)
const EARTH = ['#c0674a', '#b9593f', '#c97c55', '#a95643', '#c98a63']
const both = (s, p, a, clip) => { s.map(p, ONE, a, clip); s.map(p, TWO, a, clip) }
// Lamplit openings carry an amount from 0.3 to 1: the higher, the earlier in the evening it is lit and the later it goes out.
const lit = (s, p, v) => { s.on(s.B.b, p, '#ffffff'); const c = Math.round(255 * Math.exp(-1.45 * v)).toString(16).padStart(2, '0'); s.map(p, '#ffff' + c, 1) }

export function atlas(s) {
  const { rr } = s, X = x => x - ATLAS.x, Y = y => y - ATLAS.y, at = p => p.map(([a, b]) => [X(a), Y(b)])
  const ridge = (x, k) => 246 - k * (34 * Math.exp(-(((x - 330) / 95) ** 2)) + 26 * Math.exp(-(((x - 190) / 60) ** 2)) + 22 * Math.exp(-(((x - 470) / 80) ** 2)) + 15 * Math.exp(-(((x - 620) / 90) ** 2)) + 18 * Math.exp(-(((x - 60) / 70) ** 2))) + 9 * n1(x / 24, 3 + k) + 5 * n2(x / 9, k) + smooth(620, 840, x) * 40
  s.stage(() => {
    const pts = []; for (let x = -10; x <= 860; x += 5) pts.push([x, ridge(x, 1)]); const m = flat(at([...pts, [860, 320], [-10, 320]])); s.piece(m, '#9fb0d4', .42, 0)
    // shaded flanks, then the snow line: the third map says how high up the snow lies
    for (let i = 0; i < 60; i++) { const x = rr(10, 760), y = ridge(x, 1) + rr(1, 9), l = rr(14, 40), k = i % 2 ? 1 : -1; s.map(ribbon(at([[x, y], [x + k * l * .35, y + l * .3], [x + k * l * .8, y + l * .62]]), [1, rr(4, 9), 1]), k > 0 ? TWO : ONE, rr(.5, .95), m); if (k > 0) s.on(s.B.a, ribbon(at([[x, y], [x + l * .35, y + l * .3], [x + l * .8, y + l * .62]]), [1, rr(3, 7), 1]), '#7d86bd', .4, m) }
    for (let i = 0; i < 46; i++) { const x = rr(20, 700), y = ridge(x, 1) + rr(0, 3), l = rr(12, 34); s.map(ribbon(at([[x, y], [x - l * .5, y + l * .5], [x - l * .7, y + l * .9]]), [2, rr(5, 9), 1]), THREE, .8, m) }
    const lo = []; for (let x = -10; x <= 860; x += 8) lo.push([x, 268 + 6 * n3(x / 50, 1) + smooth(500, 860, x) * 18]); s.on(s.B.c, flat(at([...lo, [860, 330], [-10, 330]])), '#8f88b8', .5)
  }, { lift: 1, a: { edge: .8, wob: 1.6 } })
}

export function town(s) {
  const { rr, pick, chance } = s, off = q => q.map(([a, b]) => [a - TOWN.x, b - TOWN.y]), F = p => flat(off(p)), L = (p, w) => ribbon(off(p), w), O = (x, y, a, b) => oval(x - TOWN.x, y - TOWN.y, a, b), Bl = (p, k) => blob(off(p), k)
  const inked = (p, col, al) => { s.on(s.B.m, p, '#000', 1); s.dark(p, col, al) }
  const house = (x0, x1, yb, h, col, o = {}) => {
    const y0 = yb - h, j = () => rr(-1, 1), p = F([[x0 + j(), yb + 2], [x0 + j(), y0 + j()], [x1 + j(), y0 + (o.tilt || 0) + j()], [x1 + j(), yb + 2]])
    const g = s.B.a.createLinearGradient(0, y0 - TOWN.y, 0, yb - TOWN.y); g.addColorStop(0, col); g.addColorStop(.6, mixc(col, '#8a5a5a', .25)); g.addColorStop(1, mixc(col, '#d9a06a', .35)); s.piece(p, g, .82, 1)
    if (o.merlon) for (let x = x0 + 2; x < x1 - 4; x += 7) s.piece(F([[x, y0 + 1], [x, y0 - 4], [x + 2, y0 - 6], [x + 4, y0 - 4], [x + 4, y0 + 1]]), mixc(col, '#6a4a5a', .2), .8, 0)
    const a = rr(.2, .5), b = rr(.1, .35), w = x1 - x0; s.map(F([[x0, y0 - 6], [x0 + w * a, y0 - 6], [x0 + w * b, yb], [x0, yb]]), ONE, rr(.7, .95), p); s.map(F([[x1, y0 - 6], [x1 - w * b, y0 - 6], [x1 - w * a, yb], [x1, yb]]), TWO, rr(.7, .95), p)
    for (let i = 0; i < 3; i++) s.on(s.B.c, L([[x0 + rr(2, w), y0 + rr(4, h - 6)], [x0 + rr(2, w), y0 + rr(4, h - 6)]], [1, rr(2, 7)]), pick(['#8a4a44', '#d8a07a', '#7a4a5a']), rr(.08, .2), p)
    const n = Math.max(1, Math.floor(w / rr(13, 20)))
    for (let r = 0; r < (h > 34 ? 2 : 1); r++) for (let i = 0; i < n; i++) if (chance(.75)) { const wx = x0 + (i + .5) * w / n - 1.6, wy = y0 + 8 + r * 17, on = chance(.5), q = F([[wx, wy + 6], [wx, wy + 1], [wx + 1.6, wy - .6], [wx + 3.4, wy + 1], [wx + 3.4, wy + 6]]); s.dark(q, '#3b2c4d', .72); if (on) lit(s, q, rr(.3, 1)) }
  }
  const palm = (x, y, h, lean = 0, al = .9) => { inked(L([[x, y], [x + lean * .4, y - h * .5], [x + lean, y - h]], [2.6, 1.9, 1.7]), '#4a3a48', al)
    for (let i = 0; i < 15; i++) { const a = -Math.PI * (i / 14) * 1.16 + .25 + rr(-.1, .1), l = h * rr(.3, .42), ex = x + lean + Math.cos(a) * l, ey = y - h + Math.sin(a) * l * .62 + l * .3, mx = x + lean + Math.cos(a) * l * .55, my = y - h + Math.sin(a) * l * .7; inked(L([[x + lean, y - h], [mx, my], [ex, ey]], [1.1, 2.9, .5]), pick(['#3f5a50', '#35523f', '#4a5a44', '#34495a']), 1) } }
  s.stage(() => {
    for (const [x, h, l] of [[70, 74, 5], [98, 60, -4], [590, 58, 5], [612, 80, -6], [641, 62, 7], [842, 56, -4], [1180, 70, 5], [1206, 88, -5], [1232, 64, 8], [1476, 80, -5], [1512, 66, 6], [1330, 60, 4]]) palm(x, 316, h, l)
    // the great minaret: square shaft, blind arches, tile band, merlons, lantern and dome
    const mx = 985, w = 23, t = 96, bs = 330, col = '#b57058', half = (p, a, x0, x1, y0, y1) => { s.map(F([[x0 - 4, y0 - 4], [mx - 5, y0 - 4], [mx - 4, y1], [x0 - 4, y1]]), ONE, a, p); s.map(F([[x1 + 4, y0 - 4], [mx + 5, y0 - 4], [mx + 4, y1], [x1 + 4, y1]]), TWO, a, p) }
    const shaft = F([[mx - w - 1.4, bs], [mx - w, t], [mx + w, t], [mx + w + 1.4, bs]]); s.piece(shaft, col, .95, 1); half(shaft, .95, mx - w, mx + w, t, bs)
    for (let y = t + 20; y < bs; y += 5.5) for (let x = mx - w + 2; x < mx + w - 4; x += 7) if (chance(.4)) s.on(s.B.c, F([[x, y], [x + 5.5, y], [x + 5.5, y + 3.6], [x, y + 3.6]]), pick(['#8a4a44', '#c98a63', '#7a4a5a']), rr(.08, .22), shaft)
    s.dark(F([[mx - w + 1, t + 6], [mx + w - 1, t + 6], [mx + w - 1, t + 13], [mx - w + 1, t + 13]]), '#2f6f78', .6, shaft)
    for (let r = 0; r < 4; r++) for (const k of r === 0 ? [-1, 0, 1] : [-.55, .55]) { const ax = mx + k * 12.5, ay = t + 24 + r * 33, aw = r === 0 ? 3.6 : 5.2, ah = r === 0 ? 11 : 16; s.dark(Bl([[ax - aw, ay + ah], [ax - aw, ay + 3], [ax, ay - 3.5], [ax + aw, ay + 3], [ax + aw, ay + ah]], .7), '#4a3448', .6); s.on(s.B.g, L([[ax - aw - 1.6, ay + ah * .7], [ax - aw, ay], [ax, ay - 6], [ax + aw, ay], [ax + aw + 1.6, ay + ah * .7]], [.6, .8, .8, .8, .6]), '#eec09a', .5) }
    for (let i = 0; i < 7; i++) { const x = mx - w + 1 + i * 6.6, p = F([[x, t + 1], [x, t - 4], [x + 2.2, t - 8], [x + 4.4, t - 4], [x + 4.4, t + 1]]); s.piece(p, col, .95, 0); s.map(p, i < 3 ? ONE : TWO, .8) }
    const lan = F([[mx - 9.5, t - 2], [mx - 9, t - 31], [mx + 9, t - 31], [mx + 9.5, t - 2]]); s.piece(lan, col, .95, .8); half(lan, .9, mx - 9, mx + 9, t - 32, t); s.dark(Bl([[mx - 3, t - 6], [mx - 3, t - 18], [mx, t - 23], [mx + 3, t - 18], [mx + 3, t - 6]], .7), '#33284a', .7)
    const dome = Bl([[mx - 7.6, t - 31], [mx - 8, t - 39], [mx, t - 46], [mx + 8, t - 39], [mx + 7.6, t - 31]], .9); s.piece(dome, col, .95, .6); half(dome, .9, mx - 8, mx + 8, t - 47, t - 30)
    inked(L([[mx, t - 45], [mx, t - 66]], [1, .8]), '#4a3350', .9); for (const [y, r] of [[50, 2.7], [55.6, 2.1], [60, 1.5]]) { s.piece(O(mx, t - y, r, r), '#e0a040', .95, 0); s.dark(O(mx - r * .3, t - y + r * .2, r * .6, r * .6), '#6b4030', .5) }
    // the far side of the square
    let x = -12; while (x < 1330) { const w = rr(34, 92), near = Math.abs(x + w / 2 - mx) < 60; house(x, x + w + 1.5, 356 + rr(-3, 2), near ? rr(40, 54) : rr(44, 86), pick(EARTH), { merlon: chance(.2), tilt: rr(-1, 1) }); x += w }
    // a small quarter mosque to the left
    const q = F([[452, 350], [453, 236], [474, 236], [475, 350]]); s.piece(q, '#c98a63', .85, .9); s.map(F([[450, 350], [450, 230], [461, 230], [461, 350]]), ONE, .9, q); s.map(F([[477, 350], [477, 230], [466, 230], [466, 350]]), TWO, .9, q); for (let i = 0; i < 4; i++) s.piece(F([[453 + i * 5.6, 237], [453 + i * 5.6, 232], [455 + i * 5.6, 229], [457 + i * 5.6, 232], [457 + i * 5.6, 237]]), '#a8674f', .85, 0); s.piece(F([[459, 230], [459, 218], [468, 218], [468, 230]]), '#a8674f', .85, 0); s.dark(F([[461, 256], [461, 249], [463.5, 246], [466, 249], [466, 256]]), '#3b2c4d', .6)
    // shops along the foot of the far wall
    for (let i = 0; i < 36; i++) { const x = rr(0, 1290), w = rr(9, 22), d = F([[x, 354], [x + 1, 341], [x + w * .6, 341], [x + w * .6, 354]]); s.piece(d, '#7a4a44', .8, .5); lit(s, d, rr(.45, 1)); if (chance(.75)) { const a = F([[x - 3, 342], [x, 336], [x + w, 336], [x + w + 2, 342]]); s.piece(a, pick(['#b5483a', '#d9b27a', '#6f7f9a', '#c98a45']), .85, .5); both(s, a, .2, a) } }
  }, { lift: 1, a: { pools: .4 }, b: { edge: .8 } })
  // the souk wall at the right, running back into the square
  s.stage(() => {
    const wall = (Xa, Za, Xb, Zb, h, col) => {
      const a = P(Xa, Za), b = P(Xb, Zb), c = P(Xb, Zb, h), d = P(Xa, Za, h), p = F([a, b, c, d]), g = s.B.a.createLinearGradient(0, d[1] - TOWN.y, 0, a[1] - TOWN.y); g.addColorStop(0, col); g.addColorStop(1, mixc(col, '#dca06a', .35)); s.piece(p, g, .86, 1.2)
      s.map(p, ONE, .85, p); s.map(p, TWO, .25, p); both(s, F([d, c, P(Xb, Zb, h * .55), P(Xa, Za, h * .42)]), .35, p)
      for (let i = 0; i < 9; i++) { const t = rr(0, 1), y = rr(.3, h - .4); s.on(s.B.c, L([P(lerp(Xa, Xb, t), lerp(Za, Zb, t), y), P(lerp(Xa, Xb, t + .12), lerp(Za, Zb, t + .12), y + rr(-.4, .4))], [2, rr(6, 20)]), pick(['#8a4a44', '#e0b08a', '#7a4a5a']), rr(.08, .2), p) }
      const n = 3; for (let i = 0; i < n; i++) { const t0 = (i + .2) / n, t1 = (i + .8) / n, X0 = lerp(Xa, Xb, t0), Z0 = lerp(Za, Zb, t0), X1 = lerp(Xa, Xb, t1), Z1 = lerp(Za, Zb, t1), Xm = (X0 + X1) / 2, Zm = (Z0 + Z1) / 2, v = rr(.5, 1)
        const door = Bl([P(X0, Z0), P(X0, Z0, 1.9), P(Xm, Zm, 2.7), P(X1, Z1, 1.9), P(X1, Z1)], .5); s.piece(door, '#6a4048', .85, 1); lit(s, door, v); s.dark(F([P(X0, Z0, .02), P(X0, Z0, .8), P(X1, Z1, .7), P(X1, Z1, .02)]), '#8a4a30', .6)
        for (let k = 0; k < 5; k++) { const c = P(lerp(X0, X1, .15 + k * .17), lerp(Z0, Z1, .15 + k * .17), rr(1, 1.9)); s.dark(O(c[0], c[1], rr(1.5, 3.5), rr(2, 5)), pick(['#a0402f', '#5b3a55', '#2f6470', '#8a5a2a']), .8) }
        const aw = F([P(X0, Z0, 3), P(X1, Z1, 3), P(X1 - 1.6, Z1, 2.4), P(X0 - 1.6, Z0, 2.4)]); s.piece(aw, pick(['#c9543e', '#d8b98a', '#7f8fae']), .85, .8); both(s, aw, .35, aw)
        const u = lerp(Xa, Xb, (i + .5) / n), z = lerp(Za, Zb, (i + .5) / n); if (h > 6) { const m = h < 7 ? .95 : 0, q = Bl([P(u, z - .5, 5 - m), P(u, z - .5, 6 - m), P(u, z, 6.4 - m), P(u, z + .5, 6 - m), P(u, z + .5, 5 - m)], .5), on = chance(.6), v = rr(.2, .45); s.dark(q, '#33284a', .75); if (on && h > 7) lit(s, q, v) } }
    }
    wall(28, 108, 28, 86, 8, '#c0674a'); wall(27.4, 86, 27.4, 68, 6.4, '#cd8058'); wall(26.6, 68, 26.6, 52, 8.8, '#b9593f'); wall(25.6, 52, 25.6, 40, 6.6, '#c97c55')
  }, { lift: 1, a: { pools: .45 } })
}

// Brush marks on the sand. Three amounts: broad washes that dried at the edge, drier strokes, and cart ruts and trodden spots.
export function ground(s) {
  const { rr, pick } = s, R = s.R, B = s.B
  // the lanes people really take, trodden paler than the ground beside them
  const worn = ([a, b], off, w, col, al) => { const p = [], ws = [], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (let i = 0; i <= 8; i++) { const t = i / 8, k = off + .7 * n1(t * 2.4, a[0] + b[1]), X = lerp(a[0], b[0], t) + (b[1] - a[1]) / n * k, Z = lerp(a[1], b[1], t) - (b[0] - a[0]) / n * k; if (Z < 17.5) continue; const q = P(X, Z), sc = proj(0, Z)[2], flat = Math.abs(b[0] - a[0]) / n; p.push([q[0], q[1] - GROUND.y]); ws.push(sc * w * lerp(1, 7 / Z, flat)) } if (p.length < 3) return; if (!col) B.a.globalCompositeOperation = 'destination-out'; s.on(B.a, ribbon(p, ws), col ?? '#fff', al); B.a.globalCompositeOperation = 'source-over' }
  for (let k = 0; k < 3; k++) { s.wipe(B.a); for (let i = 0; i < 20; i++) { const y = 380 + Math.pow(R(), .7) * 450, sc = (y - HY) / CAM, x = rr(-60, 1650), w = sc * rr(3, 8), h = sc * rr(.35, 1), p = []; for (let a = 0; a < 14; a++) { const t = a / 14 * Math.PI * 2, q = rr(.72, 1.15); p.push([x + Math.cos(t) * w * q, y - GROUND.y + Math.sin(t) * h * q]) } s.on(B.a, blob(p), ONE, rr(.3, .6)) } for (const l of LANES) worn(l, k * .5 - .5, 1.1 + k * .5, null, .5); s.wash(B.a, { edge: 1.5, wob: 5, pools: .6, r: 3 }) }
  s.wipe(B.a); for (let i = 0; i < 300; i++) { const y = 366 + Math.pow(R(), .8) * 510, x = rr(-40, 1600), sc = (y - HY) / CAM, l = sc * rr(1.4, 5); s.on(B.a, ribbon([[x, y - GROUND.y], [x + l * .5, y - GROUND.y + rr(-.05, .05) * sc], [x + l, y - GROUND.y + rr(-.08, .08) * sc]], [sc * .04, sc * rr(.06, .22), sc * .03]), TWO, rr(.4, .9)) } s.wash(B.a, { dry: .9, edge: .6, wob: 2.4 })
  s.wipe(B.a)
  for (const [Xa, Za, Xb, Zb, g] of [[-30, 60, 2, 34, .7], [2, 34, 9, 20, .7], [-40, 44, -8, 25, 1.2], [1.4, 130, .4, 36, .8], [8.8, 120, 8.4, 26, .7], [-50, 100, -4, 58, 1.1]]) for (const k of [-g / 2, g / 2]) { const p = [], w = []; for (let i = 0; i <= 10; i++) { const t = i / 10, X = lerp(Xa, Xb, t) + .8 * n1(t * 3, Xa) + k, q = P(X, lerp(Za, Zb, t)); p.push([q[0], q[1] - GROUND.y]); w.push(proj(0, lerp(Za, Zb, t))[2] * .05) } s.on(B.a, ribbon(p, w), THREE, .3) }
  for (const l of LANES) { for (const k of [-.55, .5]) worn(l, k, .055, THREE, .34); const [a, b] = l, n = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let i = 0; i < n * 9; i++) { const t = R(), X = lerp(a[0], b[0], t) + rr(-1.5, 1.5), Z = lerp(a[1], b[1], t) + rr(-1.4, 1.4); if (Z < 18 || Z > 75) continue; const q = P(X, Z), sc = proj(0, Z)[2]; s.on(B.a, oval(q[0], q[1] - GROUND.y, sc * rr(.05, .1), sc * rr(.05, .1) * 7 / Z * 1.4), THREE, rr(.25, .75)) } }
  for (let i = 0; i < 420; i++) { const y = 366 + Math.pow(R(), .8) * 510, sc = (y - HY) / CAM; s.on(B.a, oval(rr(0, 1600), y - GROUND.y, sc * rr(.02, .07), sc * rr(.008, .022)), THREE, rr(.3, .8)) } s.wash(B.a, { edge: .5, wob: 2, dry: .5 })
  s.wipe(B.a); for (let i = 0; i < 90; i++) s.on(B.a, oval(rr(0, 1600), rr(200, 540), Math.pow(R(), 4) * 1.6 + .3), THREE, rr(.4, .9)); s.wash(B.a, { edge: 1.2 })
}

// ---------------------------------------------------------------- our terrace: parapet, the two friends, the tea tray
export function terraceCells() {
  const D = 2, cells = [], add = (name, x0, y0, x1, y1, paint) => cells.push({ name, w: (x1 - x0) * D, h: (y1 - y0) * D, ox: 0, oy: 0, k: x0, y0, draw(s, X, Y) { const at = p => p.map(([a, b]) => [X + (a - x0) * D, Y + (b - y0) * D]); paint(s, (p, k) => blob(at(p), k), (p, w) => ribbon(at(p), w.map(v => v * D)), p => flat(at(p)), (x, y, a, b = a) => oval(X + (x - x0) * D, Y + (y - y0) * D, a * D, b * D)) } })
  const top = x => 812 + x * .034
  for (const [n, a, b] of [[0, -10, 805], [1, 795, 1610]]) add('parapet' + n, a, 800, b, 904, (s, Bl, L, F) => { const { rr } = s, wavy = k => { const p = []; for (let x = a; x <= b + 20; x += 20) p.push([Math.min(x, b), top(x) + k + 1.1 * n1(x / 40, k)]); return p }
    const para = F([...wavy(0), [b, 906], [a, 906]]); s.piece(para, '#b8705a', .85, 3); const face = F([...wavy(17), [b, 906], [a, 906]]); both(s, face, .98, para); s.on(s.B.c, face, '#4a3358', .8, para); for (let i = 0; i < 18; i++) { const x = rr(n ? a + 14 : a, n ? b : b - 124); s.on(s.B.c, L([[x, top(x) + rr(3, 13)], [x + rr(30, 110), top(x) + rr(4, 14)]], [1, rr(2, 5)]), '#7a4a5c', .3, para) } for (let i = 0; i < 16; i++) { const x = rr(n ? a + 20 : a, n ? b : b - 100), y = rr(840, 900); s.on(s.B.c, L([[x, y], [x + rr(20, 80), y + rr(-4, 4)]], [2, rr(5, 14)]), s.pick(['#8a4a4a', '#5a3a5a', '#c98a6a']), .16, para) } })
  const SH = (s, p, a, clip) => s.map(p, ONE, a, clip), SG = (s, p, a, clip) => s.map(p, TWO, a, clip)
  // the friend in the red fez: body, head, the arm with the glass
  { const x = 1530, y = 716, k = 24, INK = '#2e2030'
    add('fez-body', x - 80, y - 10, x + 100, 904, (s, Bl, L) => { const { rr } = s
      const body = Bl([[x - 14, y + 34], [x + 24, y + 30], [x + 62, y + 56], [x + 84, y + 120], [x + 90, 910], [x - 74, 910], [x - 62, y + 128], [x - 44, y + 62]], .8); s.piece(body, '#cdb594', .85, 3); SG(s, Bl([[x + 6, y + 30], [x - 2, y + 90], [x + 12, 910], [x + 130, 910], [x + 100, y + 20]], .7), .95, body); SH(s, Bl([[x - 14, y + 30], [x - 26, y + 90], [x - 30, 910], [x - 100, 910], [x - 90, y + 40]], .7), .9, body); s.map(Bl([[x - 60, y + 40], [x - 20, y + 40], [x - 34, 910], [x - 90, 910]], .7), THREE, .5, body); for (let i = 0; i < 9; i++) { const u = -50 + i * 15; s.on(s.B.c, L([[x + u * .5, y + 36], [x + u * .95, y + 95], [x + u * 1.2, 905]], [1.2, 2.4, 2.8]), '#8a5a44', .55, body) }
      const hood = Bl([[x + 10, y + 26], [x + 46, y + 38], [x + 70, y + 76], [x + 50, y + 98], [x + 24, y + 64]], .9); s.piece(hood, '#b9a088', .85, 2.4); both(s, hood, .5, hood)
      s.piece(Bl([[x - 8, y + 14], [x + 13, y + 8], [x + 20, y + 40], [x - 2, y + 46], [x - 12, y + 34]], .7), '#a5663f', .95, 1.4); both(s, Bl([[x - 8, y + 14], [x + 13, y + 8], [x + 20, y + 40], [x - 2, y + 46], [x - 12, y + 34]], .7), .6) })
    add('fez-head', x - 40, y - 56, x + 36, y + 36, (s, Bl, L, F, O) => { const H = pts => Bl(pts.map(([a, b]) => [x + a * k, y + b * k]), .8)
      const f = H([[-.7, -.6], [-.84, -.24], [-.78, -.06], [-1.0, .24], [-.86, .34], [-.92, .46], [-.82, .52], [-.88, .64], [-.76, .92], [-.36, 1.02], [.12, .72], [.5, .4], [.72, -.1], [.6, -.7], [0, -.9]]); s.piece(f, '#c07a4c', .88, 2)
      const sh = H([[-.34, -1], [-.42, -.2], [-.5, .16], [-.26, .4], [-.3, 1.1], [1, 1], [1, -1]]); SG(s, sh, .9, f); SH(s, H([[-1.2, -1], [-.62, -.6], [-.66, 0], [-.8, .5], [-.6, 1.1], [-1.3, 1.1]]), .85, f); both(s, sh, .3, f)
      s.dark(H([[-.72, .5], [-.62, .98], [-.3, 1.08], [.18, .74], [.24, .2], [.02, .24], [-.16, .56], [-.5, .6]]), INK, .78, f); s.dark(L([[x - 20, y - 6], [x - 15, y - 8], [x - 9, y - 6.5]], [.8, 1.8, .8]), INK, .85); s.dark(L([[x - 18.5, y - 1], [x - 15, y - 2], [x - 11.5, y - .4]], [.8, 1.6, .7]), INK, .9); s.dark(L([[x - 22, y + 9], [x - 16, y + 9], [x - 11, y + 12]], [.8, 2.6, .8]), INK, .85); s.dark(L([[x + 3, y - 3], [x + 8, y - 4], [x + 8, y + 3], [x + 4, y + 7]], [.8, 1.4, 1.4, .8]), '#6a3340', .7); s.dark(L([[x - 16, y + 3], [x - 12, y + 5], [x - 8, y + 4]], [.6, 1, .5]), '#7a4038', .45)
      const fz = F([[x - 20, y - 12], [x - 14, y - 41], [x + 12, y - 44], [x + 18, y - 17]]); s.piece(fz, '#cb3420', .95, 2); SG(s, F([[x + 0, y - 10], [x + 2, y - 46], [x + 20, y - 46], [x + 22, y - 12]]), .95, fz); SH(s, F([[x - 24, y - 10], [x - 18, y - 46], [x - 8, y - 46], [x - 10, y - 12]]), .9, fz); const ts = L([[x, y - 43], [x + 15, y - 39], [x + 20, y - 24], [x + 20, y - 8]], [1.4, 1.8, 2.6, 5]); s.on(s.B.m, ts, '#000'); s.dark(ts, '#241a28', .95) })
    add('fez-arm', x - 94, y + 10, x + 12, y + 158, (s, Bl, L, F) => {
      const up = Bl([[x - 34, y + 52], [x - 8, y + 58], [x + 4, y + 92], [x - 14, y + 134], [x - 46, y + 152], [x - 66, y + 146], [x - 62, y + 112], [x - 46, y + 86]], .85); s.piece(up, '#dcc4a0', .8, 2.6); SG(s, Bl([[x + 8, y + 70], [x - 10, y + 96], [x - 40, y + 116], [x - 64, y + 124], [x - 64, y + 160], [x, y + 150]], .8), .95, up); SH(s, Bl([[x - 40, y + 50], [x - 28, y + 90], [x - 50, y + 130], [x - 80, y + 150], [x - 80, y + 60]], .8), .85, up); for (const [a, b, c, e] of [[-26, 60, -50, 130], [-12, 66, -34, 138]]) s.on(s.B.c, L([[x + a, y + b], [x + c, y + e]], [1.2, 2.4]), '#8a5a44', .55, up)
      const ar = Bl([[x - 82, y + 60], [x - 66, y + 65], [x - 48, y + 60], [x - 44, y + 96], [x - 42, y + 134], [x - 60, y + 150], [x - 82, y + 138], [x - 88, y + 98]], .85); s.piece(ar, '#dcc4a0', .78, 2.6); SG(s, Bl([[x - 40, y + 56], [x - 56, y + 80], [x - 54, y + 110], [x - 74, y + 134], [x - 60, y + 156], [x - 36, y + 140]], .8), .9, ar); SH(s, Bl([[x - 90, y + 56], [x - 72, y + 80], [x - 74, y + 150], [x - 96, y + 140]], .8), .85, ar); for (const u of [-78, -68, -57]) s.on(s.B.c, L([[x + u, y + 66], [x + u + 1, y + 100], [x + u + 5, y + 142]], [1.2, 2, 2]), '#8a5a44', .55, ar)
      const hd = Bl([[x - 77, y + 48], [x - 74, y + 32], [x - 63, y + 27], [x - 54, y + 34], [x - 56, y + 52], [x - 66, y + 58]], .8); s.piece(hd, '#c07a4c', .92, 1.8); SG(s, Bl([[x - 62, y + 24], [x - 60, y + 60], [x - 48, y + 60], [x - 48, y + 24]], .8), .8, hd); SH(s, Bl([[x - 84, y + 24], [x - 70, y + 34], [x - 70, y + 60], [x - 84, y + 60]], .8), .8, hd); for (let i = 0; i < 3; i++) s.dark(L([[x - 75, y + 34 + i * 5], [x - 62, y + 33 + i * 5.5]], [.8, 1.4]), '#6a3340', .6)
      const gs = F([[x - 72, y + 18], [x - 56, y + 16], [x - 58, y + 36], [x - 69, y + 37]]); s.piece(gs, '#dfae4c', .6, 1.4); s.dark(F([[x - 71, y + 26], [x - 57, y + 25], [x - 58, y + 36], [x - 69, y + 37]]), '#a8702a', .6, gs); s.gou(L([[x - 69, y + 19], [x - 67.4, y + 34]], [1.2, 1.2]), '#fffaf0', .9) }) }
  // his companion, seen from behind in a brown burnous
  { const x = 1376, y = 742
    add('burnous-body', x - 96, y + 14, x + 92, 904, (s, Bl, L) => {
      const bd = Bl([[x - 18, y + 24], [x + 20, y + 24], [x + 56, y + 48], [x + 76, y + 110], [x + 84, 910], [x - 88, 910], [x - 78, y + 112], [x - 54, y + 50]], .8); s.piece(bd, '#7f5244', .95, 3); SH(s, Bl([[x - 110, y], [x + 26, y + 20], [x + 40, y + 80], [x + 46, 910], [x - 110, 910]], .7), .98, bd); SG(s, Bl([[x + 110, y], [x - 20, y + 20], [x - 30, y + 80], [x - 40, 910], [x + 110, 910]], .7), .98, bd); for (const u of [-46, -20, 8, 34]) both(s, L([[x + u * .5, y + 40], [x + u, y + 100], [x + u * 1.3, 905]], [2, 7, 4]), .5, bd)
      const hd = Bl([[x - 26, y + 22], [x, y + 32], [x + 26, y + 20], [x + 42, y + 50], [x + 24, y + 92], [x + 4, y + 122], [x - 20, y + 94], [x - 44, y + 54]], .8); s.piece(hd, '#8f6250', .92, 2.6); SH(s, Bl([[x - 50, y + 16], [x - 4, y + 34], [x + 12, y + 56], [x + 2, y + 84], [x + 6, y + 124], [x - 50, y + 84]], .8), .95, hd); SG(s, Bl([[x + 50, y + 16], [x + 4, y + 34], [x - 8, y + 56], [x + 2, y + 84], [x - 2, y + 124], [x + 50, y + 84]], .8), .95, hd) })
    add('burnous-head', x - 34, y - 42, x + 34, y + 42, (s, Bl, L, F, O) => {
      s.piece(Bl([[x - 10, y + 10], [x + 10, y + 10], [x + 12, y + 34], [x - 12, y + 36]], .7), '#8a5038', .95, 1.2); const f = O(x, y, 18, 22); s.piece(f, '#9a5c3e', .95, 1.6); both(s, f, .45, f); SH(s, Bl([[x - 30, y - 10], [x - 2, y - 10], [x + 2, y + 30], [x - 30, y + 30]], .8), .8, f); SG(s, Bl([[x + 30, y - 10], [x + 2, y - 10], [x - 2, y + 30], [x + 30, y + 30]], .8), .8, f); s.piece(Bl([[x + 14, y - 2], [x + 20, y + 1], [x + 17, y + 11]], .8), '#b8704a', .9, .8)
      const tb = Bl([[x - 24, y - 2], [x - 26, y - 20], [x - 10, y - 34], [x + 12, y - 33], [x + 26, y - 18], [x + 24, y - 1], [x, y + 7]], .9); s.piece(tb, '#f0e0c4', .6, 2); SH(s, Bl([[x - 32, y + 8], [x - 30, y - 34], [x - 8, y - 36], [x - 6, y - 20], [x + 6, y - 6], [x + 22, y + 2], [x + 4, y + 12]], .8), .95, tb); SG(s, Bl([[x + 32, y + 8], [x + 30, y - 34], [x + 8, y - 36], [x + 6, y - 20], [x - 6, y - 6], [x - 22, y + 2], [x - 4, y + 12]], .8), .95, tb); for (let i = 0; i < 4; i++) both(s, L([[x - 24, y - 5 - i * 7], [x + 2, y + 1 - i * 9], [x + 25, y - 6 - i * 7]], [1, 2.6, 1]), .7, tb) }) }
  // the tray between them on the wall
  add('teatray', 1396, 822, 1508, 890, (s, Bl, L, F, O) => { const x = 1452, y = 868; s.on(s.B.m, O(x + 4, y + 10, 50, 8), '#000', .5); both(s, O(x + 4, y + 10, 50, 8), .7); s.piece(O(x, y + 5, 46, 9), '#e0a03c', .92, 2); s.dark(Bl([[x - 46, y + 6], [x, y + 12], [x + 46, y + 6], [x, y + 18]], .9), '#7a3f2c', .6)
    const pot = Bl([[x - 14, y + 4], [x - 19, y - 10], [x - 9, y - 24], [x + 7, y - 24], [x + 16, y - 10], [x + 11, y + 4]], .85); s.piece(pot, '#cfd2dc', .6, 1.8); SH(s, Bl([[x - 22, y + 6], [x - 20, y - 26], [x - 4, y - 24], [x - 2, y + 6]], .7), .95, pot); SG(s, Bl([[x + 22, y + 6], [x + 20, y - 26], [x + 2, y - 24], [x + 0, y + 6]], .7), .9, pot); s.piece(Bl([[x - 9, y - 24], [x - 1, y - 37], [x + 6, y - 24]], .7), '#cfd2dc', .6, 1.4); s.piece(O(x - 1, y - 39, 2.4), '#4a3a50', .85, 0); s.piece(L([[x - 15, y - 6], [x - 26, y - 14], [x - 30, y - 25]], [7, 5, 3.5]), '#b9bcd0', .75, 1.2); s.piece(L([[x + 13, y - 18], [x + 25, y - 16], [x + 22, y - 2], [x + 12, y]], [2, 2.6, 2.4, 1.8]), '#4a3a50', .85, 0); s.gou(L([[x + 8, y - 18], [x + 11, y - 8]], [1.6, 2]), '#fffaf0', .9)
    for (const u of [-36, 32]) { const gs = F([[x + u - 6, y - 10], [x + u + 6, y - 10], [x + u + 4.6, y + 6], [x + u - 4.6, y + 6]]); s.piece(gs, '#d9a848', .55, 1.2); s.dark(F([[x + u - 6, y - 4], [x + u + 6, y - 4], [x + u + 4.6, y + 6], [x + u - 4.6, y + 6]]), '#a8702a', .65, gs); s.piece(L([[x + u - 1, y - 8], [x + u + 3, y - 18]], [3, 5]), '#6f9a4c', .9, .8) } })
  return cells
}
