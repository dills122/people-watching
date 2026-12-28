// Horses, dogs and hens, as in the concept.
import { clamp, FL, INK, inside, lerp, LW, mix, nz, path, rgba, rng, S, setFL, thin, tube, HAIR } from './kit.js'
const PIG = {
  blue: ['#2e55ad', '#14256b', '#a9c3ee'], red: ['#d23f24', '#7c171c', '#f7b092'], green: ['#4b8c4e', '#1b4a33', '#bcd9a2'],
  rose: ['#d8818c', '#96394f', '#fad8d8'], ochre: ['#d49c3d', '#87511f', '#f8e2a2'], grey: ['#8f8c88', '#504c4d', '#dcd9d1'],
  brown: ['#805839', '#43271b', '#c8a37c'], white: ['#efe9da', '#a7a3a6', '#ffffff'], violet: ['#74507f', '#3c254a', '#c9a9cf'],
  black: ['#3b353b', '#171216', '#8b8692'], yellow: ['#ebcf68', '#a67d2a', '#fff8d0'], teal: ['#3f7f86', '#17434f', '#a9d3d0'],
  crim: ['#9e2430', '#4f0f1c', '#e08c84'], straw: ['#dfc27c', '#97743a', '#fbefc2'], russet: ['#a9593a', '#5c2a1e', '#e3aa84'],
  sage: ['#93a878', '#54693f', '#dde6c4']
}
function ink(g, pl, w, col = INK, closed = true) {
  const n = pl.length, m = closed ? n : n - 1, ph = pl[0][0] * 7.13 + pl[0][1] * 3.31
  g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'
  for (let i = 0; i < m; i += 2) {
    let k = 0.86 + 0.42 * nz(ph + i * 0.17, ph * 1.7 + 9)
    if (!closed) k *= 0.3 + 0.75 * Math.pow(Math.sin(Math.PI * clamp((i + 1) / m)), 0.6)
    g.lineWidth = w * k; g.beginPath(); g.moveTo(pl[i][0], pl[i][1])
    for (let j = 1; j <= 2; j++) { const q = pl[closed ? (i + j) % n : Math.min(n - 1, i + j)]; g.lineTo(q[0], q[1]) }
    g.stroke()
  }
}
const line = (g, pts, w, col, n = 7) => ink(g, S(pts, false, n), w, col, false)
function shape(g, pl, fill, w, col = INK) { path(g, pl); if (fill) { g.fillStyle = fill; g.fill() } if (w) ink(g, pl, w, col) }
function form(g, pl, pig, w, d = 0.12) {
  shape(g, pl, pig[1])
  inside(g, pl, () => {
    for (const [k, c] of [[0.3, mix(pig[1], pig[0], 0.35)], [0.6, mix(pig[1], pig[0], 0.65)], [0.95, mix(pig[1], pig[0], 0.9)], [1.4, pig[0]], [2.1, mix(pig[0], pig[2], 0.13)], [2.8, mix(pig[0], pig[2], 0.26)]]) { g.save(); g.translate(-d * k * FL, -d * k * 0.7); g.fillStyle = c; path(g, pl); g.fill(); g.restore() }
  })
  if (w) ink(g, pl, w)
}
// Cloth hanging between a left and a right contour, both listed top to bottom.
function strands(g, pl, pig, w, seed, n = 9, dir = [[0, -1], [-0.55, -0.2]]) {
  const r = rng(seed), xs = pl.map(p => p[0]), ys = pl.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  inside(g, pl, () => { for (let i = 0; i < n; i++) { const t = (i + r() * 0.6) / n, x = lerp(x0, x1, t), c = i % 3 === 1 ? pig[2] : pig[1]; line(g, [[lerp(x, (x0 + x1) / 2 + 0.1, 0.55), y0], [x + 0.03, lerp(y0, y1, 0.35)], [x - 0.03, lerp(y0, y1, 0.7)], [x + 0.05, y1]], w * 0.6, c, 5) } })
}
// The top of a leg is rounded off, so that it grows out of the body instead of being pasted on.
function limb(g, pl, pig, w, d, k = 7) {
  let whole = pl; if (k > 4) { const n = pl.length, a = pl[0], b = pl[n - 1], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = [(pl[1][0] + pl[n - 2][0]) / 2, (pl[1][1] + pl[n - 2][1]) / 2], l = Math.hypot(c[0] - q[0], c[1] - q[1]) || 1, r = Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.36, cap = []; for (let i = 1; i < 9; i++) { const t = i / 9 * Math.PI; cap.push([c[0] + (b[0] - c[0]) * Math.cos(t) + (c[0] - q[0]) / l * r * Math.sin(t), c[1] + (b[1] - c[1]) * Math.cos(t) + (c[1] - q[1]) / l * r * Math.sin(t)]) } whole = [...pl, ...cap] }
  form(g, whole, pig, 0, d); ink(g, pl.slice(k, pl.length - k), w, INK, false) }
const COAT = { white: ['#e9e4d8', '#a3a0a4', '#ffffff'], bay: ['#a05c34', '#552a1b', '#d99b68'], black: ['#4a4147', '#1e181d', '#90879a'], dun: ['#cda869', '#86622f', '#f0dba6'], grey: ['#b9bac0', '#74757f', '#eceef2'], chest: ['#b8683a', '#64301b', '#e8aa78'] }
// Horse looking right, hooves on 0,0. pose: n neck drop 0..1, leg phase arrays, tack colours.
export function horse(g, x, y, u, o = {}) {
  const f = o.face || 1; g.save(); g.translate(x, y); g.scale(u * f, u); const was = FL; setFL(f)
  const w = LW / u, c = COAT[o.coat || 'white'], far = c.map((v, i) => i ? v : mix(v, c[1], 0.42)), mane = o.mane ? HAIR[o.mane] : [mix(c[0], '#ffffff', 0.4), c[1], '#ffffff'], hoof = ['#5b4738', '#2c201a', '#a08a76']
  const L = o.legs || [[0, 0], [0, 0], [0, 0], [0, 0]] // near fore, far fore, near hind, far hind: [knee dx, foot dx, foot lift]
  const fore = (x0, [k, ft, up = 0], p) => {
    const kn = [x0 + k, -1.72 - up * 0.5], fl = [x0 + ft, -0.46 - up], pl = tube([[x0 - 0.05, -3.5], [x0 + k * 0.4, -2.5], kn, [lerp(kn[0], fl[0], 0.5), lerp(kn[1], fl[1], 0.5)], fl, [fl[0] + 0.12, fl[1] + 0.22]], [1.0, 0.66, 0.4, 0.27, 0.34, 0.3]); limb(g, pl, p, w, 0.09, 6)
    form(g, S([[fl[0] - 0.09, fl[1] + 0.16], [fl[0] + 0.26, fl[1] + 0.14], [fl[0] + 0.44, fl[1] + 0.46, 1], [fl[0] - 0.13, fl[1] + 0.46, 1]]), hoof, w, 0.05); line(g, [[kn[0] - 0.13, kn[1]], [kn[0] + 0.14, kn[1] + 0.06]], w * 0.7, p[1])
  }
  const hind = (x0, [k, ft, up = 0], p) => {
    const st = [x0 + 0.42 + k * 0.4, -2.95], hk = [x0 - 0.3 + k, -1.85 - up * 0.5], fl = [x0 - 0.12 + ft, -0.46 - up], pl = tube([[x0 + 0.1, -4.0], st, [lerp(st[0], hk[0], 0.6), lerp(st[1], hk[1], 0.6)], hk, [lerp(hk[0], fl[0], 0.5), lerp(hk[1], fl[1], 0.5)], fl, [fl[0] + 0.12, fl[1] + 0.22]], [1.7, 1.15, 0.66, 0.44, 0.31, 0.36, 0.32]); limb(g, pl, p, w, 0.1, 8)
    form(g, S([[fl[0] - 0.09, fl[1] + 0.16], [fl[0] + 0.26, fl[1] + 0.14], [fl[0] + 0.44, fl[1] + 0.46, 1], [fl[0] - 0.13, fl[1] + 0.46, 1]]), hoof, w, 0.05)
  }
  hind(-1.55, L[3], far); fore(1.95, L[1], far)
  // tail
  const tl = S([[-2.35, -4.95], [-2.75, -4.7], [-3.0, -3.7], [-2.85, -2.4], [-3.15, -1.3, 1], [-2.5, -1.8], [-2.4, -3.0], [-2.45, -4.2]]); form(g, tl, mane, w, 0.08); strands(g, tl, mane, w, 5, 9)
  const nd = o.n || 0, hx = lerp(0, 0.75, nd), hy = lerp(0, 3.3, nd), hr = lerp(0, 0.55, nd) // neck lowered
  const np = (px, py, k) => [px + hx * k, py + hy * k]
  const body = S([[1.15, -5.3], [0.3, -4.98], [-0.8, -5.08], [-1.65, -5.22], [-2.3, -4.85], [-2.62, -4.1], [-2.3, -3.25], [-1.5, -3.12], [-0.4, -2.72], [0.7, -2.62], [1.5, -2.78], [2.15, -3.1], [2.5, -3.85], np(2.62, -4.65, 0.25), np(2.92, -5.3, 0.6), np(3.1, -5.75, 0.92), np(2.85, -6.6, 1), np(2.3, -6.45, 0.85), np(1.8, -5.95, 0.4)])
  form(g, body, c, w, 0.22)
  inside(g, body, () => {
    if (o.dapple) { const r = rng(9); for (let i = 0; i < 70; i++) { const a = -2.4 + r() * 3.6, b = -5 + r() * 2; g.fillStyle = rgba(c[1], 0.16); g.beginPath(); g.ellipse(a, b, 0.17, 0.14, 0, 0, 7); g.fill(); g.fillStyle = rgba('#ffffff', 0.45); g.beginPath(); g.ellipse(a - 0.02 * f, b - 0.03, 0.1, 0.08, 0, 0, 7); g.fill() } }
    for (const q of [[[1.55, -3.0], [1.35, -3.8], [1.5, -4.6]], [[-1.0, -3.2], [-1.15, -3.9], [-0.9, -4.5]], [[2.35, -3.4], [2.25, -4.0], [2.35, -4.4]]]) { line(g, q, w * 0.8, c[1]); line(g, q.map(p => [p[0] - 0.12 * f, p[1]]), w * 0.7, c[2]) }
    for (let i = 0; i < 9; i++) line(g, [[-2.0 + i * 0.34, -5.02], [-1.9 + i * 0.34, -4.72]], w * 0.5, c[2], 4)
  })
  hind(-1.75, L[2], c); fore(1.65, L[0], c)
  // head
  g.save(); const hp = np(2.95, -6.25, 1); g.translate(hp[0], hp[1]); g.rotate((o.headA || 0) + hr); g.scale(1.06, 1.06)
  form(g, S([[-0.12, -0.42], [-0.1, -0.98], [0.05, -1.06], [0.18, -0.55]]), far, w, 0.05)
  const hd = S([[0.12, -0.55], [0.45, -0.42], [0.85, 0.05], [1.3, 0.66], [1.55, 0.98], [1.55, 1.3], [1.28, 1.42], [1.02, 1.28], [0.72, 0.98], [0.38, 0.86], [0.02, 0.72], [-0.2, 0.3], [-0.2, -0.3]]); form(g, hd, c, w, 0.09)
  shape(g, S([[0.52, -0.06], [0.64, -0.13], [0.76, -0.02], [0.63, 0.03]]), '#fff8ea', w * 0.7); g.fillStyle = INK; g.beginPath(); g.arc(0.64, -0.045, 0.058, 0, 7); g.fill(); line(g, [[0.46, -0.08], [0.62, -0.19], [0.8, -0.06]], w, INK, 4)
  line(g, [[1.36, 0.96], [1.46, 0.93], [1.45, 1.05]], w * 1.2, INK, 4); line(g, [[1.52, 1.24], [1.3, 1.2], [1.16, 1.22]], w * 0.9, INK, 4); line(g, [[0.1, 0.62], [0.32, 0.4], [0.3, 0.05]], w * 0.7, c[1]); line(g, [[0.55, 0.12], [0.9, 0.5], [1.2, 0.82]], w * 0.8, c[2])
  form(g, S([[0.02, -0.42], [0.04, -1.02], [0.24, -1.12], [0.34, -0.5]]), c, w, 0.05)
  const br = PIG[o.bridle || 'red'][0]
  for (const q of [[[0.0, -0.4], [0.16, 0.1], [0.55, 0.92]], [[0.02, -0.3], [0.32, -0.36], [0.56, -0.3]], [[1.0, 0.28], [0.9, 0.7], [0.92, 1.18]], [[0.3, 0.35], [0.6, 0.62], [0.98, 1.05], [1.12, 1.3]]]) { const l = S(q, false, 5); thin(g, l, 0.09 + w * 1.5, INK); thin(g, l, 0.09, br); for (let i = 1; i < l.length; i += 3) { g.fillStyle = '#f6dd84'; g.beginPath(); g.arc(l[i][0], l[i][1], 0.045, 0, 7); g.fill() } }
  o.bit = null; g.restore()
  // mane
  const mr = rng(4), mn = S([np(2.95, -6.9, 1), np(2.45, -6.72, 0.9), np(1.85, -6.2, 0.5), [1.25, -5.45], [1.3, -4.95], np(1.7, -5.35, 0.3), np(2.0, -5.45, 0.5), np(2.35, -5.95, 0.8), np(2.7, -6.1, 0.95), np(3.25, -6.25, 1), np(3.35, -6.55, 1)]); form(g, mn, mane, w, 0.05)
  inside(g, mn, () => { for (let i = 0; i < 22; i++) { const t = i / 21, p = [lerp(3.2, 1.2, t), lerp(-6.9, -5.5, t)], k = lerp(1, 0.1, t); line(g, [np(p[0], p[1], k), np(p[0] - 0.02, p[1] + 0.35, k), np(p[0] + 0.12 + mr() * 0.1, p[1] + 0.85, k)], w * 0.7, i % 3 ? mane[1] : mane[2], 4) } })
  // tack
  const strap = q => { const l = S(q, false, 7); thin(g, l, 0.17 + w * 1.6, INK); thin(g, l, 0.17, br); for (let i = 2; i < l.length; i += 4) { g.fillStyle = '#f6dd84'; g.beginPath(); g.arc(l[i][0], l[i][1], 0.07, 0, 7); g.fill() } }
  if (o.saddle) {
    strap([[0.9, -4.6], [1.7, -3.95], [2.5, -3.95]]); strap([[-0.6, -4.7], [-1.6, -4.35], [-2.5, -4.35]])
    const p = PIG[o.saddle]; drape(g, [[-0.75, -5.15], [-0.85, -4.4], [-0.75, -3.35]], [[1.05, -5.3], [1.12, -4.4], [0.95, -3.3]], p, { w, folds: 4, top: 0.4, wave: 0.03, trim: 'ochre', seed: 3 })
    form(g, S([[-0.95, -5.75], [-0.6, -5.35], [0.0, -5.15], [0.7, -5.3], [1.0, -5.85], [1.18, -5.75], [1.1, -5.1], [0.4, -4.85], [-0.5, -4.85], [-1.0, -5.1]]), PIG.brown, w, 0.07)
  }
  o.draw?.(g, w); setFL(was); g.restore()
}
// where the bit is, in horse units
const bitAt = (n = 0, a = 0) => { const h = [2.95 + 0.75 * n, -6.25 + 3.3 * n], q = a + 0.55 * n, x = 1.12 * 1.06, y = 1.3 * 1.06; return [h[0] + x * Math.cos(q) - y * Math.sin(q), h[1] + x * Math.sin(q) + y * Math.cos(q)] }
export function dog(g, x, y, u, o = {}) {
  const f = o.face || 1; g.save(); g.translate(x, y); g.scale(u * f, u); const was = FL; setFL(f); const w = LW / u, c = COAT[o.coat || 'white'], fr = c.map((v, i) => i ? v : mix(v, c[1], 0.4))
  g.rotate(o.rear || 0)
  const leg = (q, p) => limb(g, tube(q, [0.42, 0.24, 0.16, 0.2]), p, w, 0.05, 4)
  leg([[-1.05, -1.3], [-1.0, -0.85], [-1.25, -0.5], [-1.12, -0.05]], fr); leg([[0.75, -1.3], [0.95, -0.85], [1.2 + (o.paw || 0), -0.55], [1.35 + (o.paw || 0), -0.2 - (o.paw || 0)]], fr)
  const t = tube([[-1.25, -1.65], [-1.65, -1.75], [-1.95, -2.15], [-1.75, -2.5]], [0.2, 0.16, 0.13, 0.05]); form(g, t, c, w, 0.03)
  const b = S([[-1.3, -1.7], [-0.6, -1.78], [0.3, -1.9], [0.85, -2.2], [1.15, -2.5], [1.4, -2.2], [1.25, -1.6], [0.95, -1.15], [0.4, -0.95], [-0.3, -1.3], [-0.9, -1.12], [-1.4, -1.25]]); form(g, b, c, w, 0.1)
  if (o.spot) inside(g, b, () => { g.fillStyle = o.spot; g.beginPath(); g.ellipse(-0.75, -1.65, 0.45, 0.3, 0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(0.35, -1.8, 0.25, 0.2, 0.2, 0, 7); g.fill() })
  leg([[-1.0, -1.4], [-0.75, -0.95], [-0.98, -0.5], [-0.8, -0.05]], c); leg([[0.7, -1.4], [0.72, -0.85], [0.7 + (o.paw || 0), -0.45], [0.82 + (o.paw || 0) * 1.5, -0.06 - (o.paw || 0)]], c)
  const h = S([[1.0, -2.65], [1.25, -2.88], [1.55, -2.78], [2.05, -2.5], [2.05, -2.32], [1.7, -2.22], [1.35, -2.1], [1.05, -2.2]]); form(g, h, c, w, 0.05)
  form(g, S([[1.12, -2.78], [0.88, -2.72], [0.78, -2.3], [0.98, -2.16], [1.15, -2.45]]), o.spot ? [o.spot, INK, c[0]] : fr, w, 0.03)
  g.fillStyle = INK; g.beginPath(); g.arc(1.48, -2.6, 0.05, 0, 7); g.fill(); g.beginPath(); g.ellipse(2.04, -2.44, 0.07, 0.06, 0, 0, 7); g.fill(); line(g, [[2.0, -2.32], [1.8, -2.32], [1.65, -2.36]], w * 0.8, INK, 3)
  const cl = S([[1.02, -2.05], [1.2, -1.98], [1.42, -2.05]], false, 4); thin(g, cl, 0.15 + w * 1.5, INK); thin(g, cl, 0.15, PIG.red[0]); setFL(was); g.restore()
}
export function hen(g, x, y, u, o = {}) {
  const f = o.face || 1; g.save(); g.translate(x, y); g.scale(u * f, u); const w = LW * 0.85 / u, c = PIG[o.pig || 'russet'], was = FL; setFL(f)
  for (const q of [-0.1, 0.15]) { thin(g, [[q, -0.5], [q + 0.05, 0]], 0.09, PIG.ochre[1]); thin(g, [[q - 0.1, 0.02], [q + 0.25, 0.02]], 0.07, PIG.ochre[1]) }
  const pk = o.peck, b = S([[-0.95, -1.35], [-0.6, -1.0], [-0.1, -1.0], [0.3, -1.25], pk ? [0.75, -0.85] : [0.42, -1.6], pk ? [0.98, -0.55] : [0.62, -1.7], pk ? [0.82, -0.4] : [0.78, -1.52], pk ? [0.6, -0.5] : [0.7, -1.15], [0.55, -0.7], [0.1, -0.4], [-0.45, -0.5], [-0.8, -0.85], [-1.05, -1.2]]); form(g, b, c, w, 0.07)
  shape(g, S([[-0.55, -0.9], [0.1, -0.95], [0.05, -0.65], [-0.3, -0.6]]), c[2], w * 0.6)
  const hx = pk ? 0.9 : 0.66, hy = pk ? -0.55 : -1.62; g.fillStyle = PIG.red[0]; g.beginPath(); g.arc(hx - 0.04, hy - 0.14, 0.09, 0, 7); g.arc(hx + 0.07, hy - 0.12, 0.07, 0, 7); g.arc(hx + 0.12, hy + 0.17, 0.06, 0, 7); g.fill(); g.fillStyle = PIG.ochre[0]; g.beginPath(); g.moveTo(hx + 0.1, hy - 0.04); g.lineTo(hx + 0.33, hy + 0.06); g.lineTo(hx + 0.1, hy + 0.09); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(hx + 0.03, hy, 0.035, 0, 7); g.fill()
  setFL(was); g.restore()
}
// One foot of four at phase p: planted and carried back, then lifted forward. Gives how far ahead it is, -1 to 1, and how high.
// A planted foot stays where it is on the ground if it swings 2 * reach = d * (length of a whole stride).
export const pace4 = (p, d = 0.64) => { p = ((p % 1) + 1) % 1; if (p < d) return [1 - 2 * p / d, 0]; const t = (p - d) / (1 - d); return [-1 + 2 * t * t * (3 - 2 * t), Math.sin(t * Math.PI)] }
const four = (st, order, d) => order.map(q => st === undefined ? [0, 0] : pace4(st + q, d))
// Cattle, looking right, hooves on 0,0; 4.2 units to the metre. st: how far through a stride, or nothing when it stands.
export function cow(g, u, st, o = {}) {
  g.save(); g.scale(u, u); const was = FL; setFL(1); const w = LW / u, c = o.coat ?? ['#a5623d', '#582a1b', '#d49b70'], far = [mix(c[0], c[1], 0.5), c[1], c[0]], patch = ['#e9e0cd', '#a3978a', '#fbf7ee'], hoof = ['#54443a', '#2a201b', '#8d7a6a'], A = 1.33, [nf, ff, nh, fh] = four(st, [0.25, 0.75, 0, 0.5], 0.64), bob = st === undefined ? 0 : 0.05 * Math.sin(st * 12.566)
  const toe = (x, y, p) => form(g, S([[x - 0.17, y - 0.2], [x + 0.17, y - 0.2], [x + 0.34, y + 0.06, 1], [x - 0.2, y + 0.06, 1]]), p, w, 0.04)
  const fore = (x, [a, l], p) => { const f = [x + a * A, -0.08 - l * 0.42], k = [x + a * A * 0.52 + l * 0.42, -1.42 - l * 0.32]; limb(g, tube([[x, -3.3], [x + a * 0.16, -2.35], k, [f[0] - 0.05 - l * 0.12, f[1] - 0.42], [f[0], f[1] - 0.06]], [1.15, 0.72, 0.42, 0.28, 0.33], 6), p, w, 0.08, 6); toe(f[0], f[1], hoof) }
  const hind = (x, [a, l], p) => { const f = [x + a * A, -0.08 - l * 0.38], h = [x - 0.42 + a * A * 0.62 + l * 0.12, -1.55 - l * 0.34]; limb(g, tube([[x + 0.1, -3.9], [x + 0.36 + a * 0.3, -2.7], [h[0] + 0.1, h[1] - 0.28], h, [f[0] - 0.06, f[1] - 0.44], [f[0], f[1] - 0.06]], [1.9, 1.35, 0.6, 0.44, 0.29, 0.34], 6), p, w, 0.09, 7); toe(f[0], f[1], hoof) }
  hind(-1.75, fh, far); fore(1.95, ff, far); g.translate(0, bob)
  const sway = st === undefined ? 0.05 : 0.22 * Math.sin(st * 6.283); limb(g, tube([[-2.62, -4.62], [-3.02, -4.1], [-3.05 + sway, -2.9], [-2.95 + sway * 1.6, -1.9]], [0.26, 0.2, 0.14, 0.12], 5), c, w, 0.03, 0); form(g, S([[-3.02 + sway * 1.6, -2.0], [-2.84 + sway * 1.6, -2.0], [-2.72 + sway * 1.7, -1.4], [-2.95 + sway * 1.8, -1.12, 1], [-3.14 + sway * 1.7, -1.45]]), [c[1], '#2c1610', c[0]], w, 0.03)
  // the bag, then the barrel of her: hip bone, a slack back, withers, dewlap and a full belly
  if (!o.ox) form(g, S([[-1.7, -2.5], [-0.75, -2.3], [-0.72, -1.85], [-1.0, -1.62], [-1.45, -1.62], [-1.72, -1.95]]), ['#dcb3a0', '#a67868', '#f4ddd0'], w, 0.05)
  const body = S([[-2.78, -4.35], [-2.5, -4.86], [-2.05, -4.95], [-1.3, -4.7], [-0.2, -4.6], [0.9, -4.78], [1.6, -4.98], [2.3, -4.98], [2.9, -5.18], [3.12, -4.55], [2.86, -3.85], [2.66, -3.2], [2.42, -2.55], [1.8, -2.35], [0.9, -2.08], [-0.2, -1.95], [-1.2, -2.12], [-2.0, -2.55], [-2.6, -3.3]]); form(g, body, c, w, 0.2)
  inside(g, body, () => { const spot = (pts, pig = patch) => { const l = S(pts); path(g, l); g.fillStyle = pig[0]; g.fill(); g.strokeStyle = rgba(pig[1], 0.6); g.lineWidth = w * 0.8; g.stroke() }
    if (!o.plain) { spot([[-1.55, -5.1], [-0.5, -5.0], [-0.35, -4.2], [-0.75, -3.7], [-1.25, -3.95], [-1.6, -4.3]]); spot([[0.75, -2.9], [1.35, -2.75], [1.3, -1.9], [-0.6, -1.7], [-0.5, -2.35], [0.2, -2.45]]); spot([[2.35, -4.0], [2.75, -3.8], [2.6, -2.8], [2.1, -2.35], [2.05, -3.1]]) }
    for (const q of [[[1.35, -2.6], [1.15, -3.5], [1.35, -4.4]], [[-1.5, -2.8], [-1.75, -3.5], [-1.6, -4.2]], [[2.5, -4.9], [2.42, -4.2], [2.62, -3.5]], [[2.72, -4.8], [2.68, -4.2], [2.78, -3.8]]]) { line(g, q, w * 0.8, c[1]); line(g, q.map(p => [p[0] - 0.09, p[1]]), w * 0.6, c[2]) } for (let i = 0; i < 5; i++) line(g, [[-0.35 + i * 0.3, -4.0 + i * 0.03], [-0.42 + i * 0.3, -3.2], [-0.3 + i * 0.3, -2.6]], w * 0.5, rgba(c[1], 0.5), 4) })
  hind(-2.0, nh, c); fore(1.62, nf, c)
  // head: two horns, an ear, an eye, a pale muzzle; it nods as she goes
  g.translate(2.92, -4.95); g.rotate((o.down ?? 0.06) + (st === undefined ? 0 : 0.05 * Math.sin(st * 12.566 + 1)))
  const horn = (q, p) => limb(g, tube(q, [0.24, 0.2, 0.15, 0.05], 5), p, w, 0.03, 0); horn([[-0.02, -0.34], [-0.3, -0.72], [-0.28, -1.15], [0.02, -1.42]], ['#cfc2a2', '#8d7d5e', '#efe6cc'])
  form(g, S([[-0.3, -0.36], [0.12, -0.48], [0.6, -0.2], [1.02, 0.42], [1.4, 0.82], [1.46, 1.16], [1.16, 1.32], [0.82, 1.18], [0.42, 0.98], [-0.02, 0.72], [-0.34, 0.24]]), c, w, 0.09); form(g, S([[1.05, 0.62], [1.4, 0.8], [1.47, 1.16], [1.16, 1.32], [0.86, 1.17], [0.9, 0.86]]), ['#d8bfa8', '#94766a', '#f1e2d2'], w * 0.8, 0.04)
  line(g, [[0.02, -0.3], [0.52, -0.02], [0.98, 0.52]], w * 1.4, o.plain ? c[2] : patch[0], 5); g.fillStyle = INK; g.beginPath(); g.ellipse(0.42, 0.18, 0.09, 0.075, 0.5, 0, 7); g.fill(); line(g, [[0.26, 0.1], [0.44, 0.03], [0.6, 0.2]], w, INK, 4); g.beginPath(); g.ellipse(1.33, 0.94, 0.05, 0.035, 0.6, 0, 7); g.fill(); line(g, [[1.38, 1.18], [1.14, 1.13], [0.98, 1.05]], w * 0.9, INK, 4)
  horn([[0.14, -0.4], [0.44, -0.72], [0.62, -1.12], [0.46, -1.5]], ['#e6dabb', '#94835f', '#fdf7e4']); form(g, S([[-0.12, -0.18], [-0.5, -0.36], [-0.86, -0.22], [-0.76, 0.04], [-0.36, 0.1]]), c, w, 0.05); line(g, [[-0.24, -0.08], [-0.66, -0.14]], w * 1.2, '#d8a893', 3)
  setFL(was); g.restore()
}
// Town pigs were lean, long in the leg and bristly down the back. Pixels, 80 to the metre.
export function pig(g, st, c = ['#cc9f86', '#7d5145', '#ecc9b0']) {
  g.save(); const was = FL; setFL(1); const far = [mix(c[0], c[1], 0.55), c[1], c[0]], A = 10.8, legs = four(st, [0.25, 0.75, 0, 0.5], 0.64), w = 1.1
  const leg = (x, [a, l], p, back) => { const f = [x + a * A, -l * 4.5], k = back ? [x - 3 + a * A * 0.6, -13 - l * 3] : [x + 1 + a * A * 0.5 + l * 3, -12 - l * 3]; limb(g, tube([[x, -30], k, [f[0] - 0.6, f[1] - 5], f], [16, 8, 5, 5.6], 5), p, w, 1.2, 5); shape(g, S([[f[0] - 3, f[1] - 3, 1], [f[0] + 3, f[1] - 3, 1], [f[0] + 4.6, f[1] + 1, 1], [f[0] - 3, f[1] + 1, 1]]), '#4a352c', w * 0.7) }
  leg(-23, legs[3], far, 1); leg(24, legs[1], far)
  line(g, [[-40, -40], [-48, -46], [-46, -52], [-51, -50]], 2.4, c[1], 5); const b = S([[-42, -37], [-36, -48], [-20, -54], [4, -56], [24, -53], [36, -48], [46, -41], [58, -30], [66, -25], [66, -19], [58, -17], [46, -20], [34, -20], [22, -15], [-2, -13], [-24, -16], [-38, -24]]); form(g, b, c, w, 3)
  inside(g, b, () => { g.fillStyle = rgba(c[1], 0.32); g.beginPath(); g.ellipse(-12, -50, 11, 9, 0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(-34, -26, 8, 10, 0.2, 0, 7); g.fill() }); for (let i = 0; i < 19; i++) { const t = i / 18, x = lerp(-30, 34, t), y = -51.5 - 4.6 * Math.sin(t * 2.7 + 0.25); line(g, [[x, y + 2], [x - 2.6, y - 2.6]], 1.3, c[1], 2) }
  leg(-28, legs[2], c, 1); leg(29, legs[0], c); form(g, S([[34, -46], [42, -54, 1], [49, -48], [50, -36], [42, -38]]), c, w, 1.4); shape(g, S([[62, -26], [67, -25], [67.5, -19], [63, -18]]), c[2], w); g.fillStyle = INK; g.beginPath(); g.arc(51.5, -32, 1.6, 0, 7); g.fill(); g.beginPath(); g.arc(65.6, -22, 0.8, 0, 7); g.fill(); line(g, [[62, -18.6], [55, -20], [51, -22]], 1.2, INK, 3); setFL(was); g.restore()
}
// Geese. how: 'up', 'down' (grazing), or a number: how far through two steps.
export function goose(g, how, wings) {
  g.save(); const was = FL; setFL(1); const st = typeof how === 'number' ? how : undefined, low = how === 'down', c = ['#e9e3d3', '#a59c8c', '#fdfaf2'], bill = ['#d98a3c', '#94521c', '#f4bd78'], w = 0.95, A = 6.6, L = [0, 0.5].map(q => st === undefined ? [q ? 0.35 : -0.35, 0] : pace4(st + q, 0.6)), roll = st === undefined ? 0 : 0.055 * Math.sin(st * 6.283)
  for (const [i, [a, l]] of L.entries()) { const x = i ? 5 : 0, f = [x + a * A, -l * 5]; line(g, [[x, -13], [x + a * A * 0.4 + l * 2, -7 - l * 2], [f[0], f[1] - 1]], 2.6, bill[i ? 0 : 1], 4); shape(g, S([[f[0] - 2, f[1] - 1.6, 1], [f[0] + 2, f[1] - 2, 1], [f[0] + 7, f[1] + 0.4, 1], [f[0] - 1, f[1] + 0.6, 1]]), bill[i ? 0 : 1], w * 0.7) }
  g.translate(0, -12); g.rotate(roll + (low ? 0.16 : 0)); g.translate(0, 12)
  form(g, S([[-31, -30, 1], [-20, -29], [-8, -33], [6, -33], [14, -27], [16, -20], [10, -12], [0, -9], [-12, -10], [-22, -17]]), c, w, 1.6)
  const nk = low ? [[10, -26], [19, -22], [25, -12], [27, -5]] : [[10, -25], [17, -34], [15.5, -46], [18, -55]]; limb(g, tube(nk, [15, 9, 6.6, 7], 6), c, w, 1.0, 5)
  const [hx, hy, ha] = low ? [27, -4, 0.9] : [19, -56, 0]; g.save(); g.translate(hx, hy); g.rotate(ha); form(g, S([[-5, -1], [-2.5, -4.6], [2.5, -4.6], [5.6, -1.4], [5, 2], [0, 3.6], [-4.4, 2.4]]), c, w, 0.7); form(g, S([[4.6, -2.6, 1], [13, 0.6], [12, 2.6], [4.6, 2.4, 1]]), bill, w * 0.8, 0.5); g.fillStyle = INK; g.beginPath(); g.arc(2, -1.6, 0.95, 0, 7); g.fill(); g.restore()
  if (wings) for (const [k, p] of [[-1, [mix(c[0], c[1], 0.4), c[1], c[0]]], [1, c]]) form(g, S([[4, -30], [-2 + k * 6, -52 - k * 3], [-18 + k * 8, -66 - k * 2, 1], [-20 + k * 4, -54], [-26 + k * 2, -48], [-20, -40], [-14, -28]]), p, w, 1.2)
  else { const wing = S([[8, -28], [-2, -32], [-14, -29], [-30, -27, 1], [-20, -20], [-8, -14], [4, -16], [9, -22]]); form(g, wing, c, w * 0.9, 1.2); for (const q of [[[-26, -26], [-14, -23], [-4, -19]], [[-20, -22], [-10, -19], [0, -17]], [[-18, -28], [-6, -25], [4, -21]]]) line(g, q, w * 0.8, rgba(c[1], 0.85), 4) }
  setFL(was); g.restore()
}
// A town cat: 'sit', 'wash' or how far through a stride.
export function puss(g, how, c = ['#6a584a', '#2a201c', '#a89484']) {
  g.save(); const was = FL; setFL(1); const w = 0.9, sits = typeof how !== 'number', st = sits ? 0 : how, face = () => { form(g, S([[-7, -6], [-8.4, -15.5, 1], [-3, -11.4], [2, -11.6], [6.4, -15.8, 1], [7, -6], [5, -0.6], [0, 1.6], [-5, -0.4]]), c, w, 1); for (const x of [-2.2, 3.2]) { g.fillStyle = '#e8cf62'; g.beginPath(); g.ellipse(x, -5.6, 1.5, 1.15, 0, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(x + 0.2, -5.6, 0.5, 1.1, 0, 0, 7); g.fill() } g.fillStyle = '#c98a78'; g.beginPath(); g.ellipse(0.8, -2.6, 0.9, 0.6, 0, 0, 7); g.fill() }
  if (sits) { limb(g, tube([[-9, -4], [-18, -2], [-24, -4], [-25, -9]], [5, 4.4, 4, 2.6], 5), c, w, 0.8, 2); form(g, S([[-12, 0, 1], [-14, -10], [-8, -21], [0, -29], [7, -29], [10, -20], [9, -10], [11, 0, 1]]), c, w, 1.6); line(g, [[2, -1], [3, -10], [6, -16]], w, c[1], 4); form(g, S([[2, 0, 1], [3.4, -13], [8, -14], [10, 0, 1]]), c, w * 0.8, 0.8); for (let i = 0; i < 4; i++) line(g, [[-12 + i * 2.6, -10 - i * 4], [-6 + i * 2, -9 - i * 4.4]], w, rgba(c[1], 0.7), 3); g.translate(4, how === 'wash' ? -25 : -28); if (how === 'wash') g.rotate(0.5); face(); g.restore(); setFL(was); return }
  const legs = four(st, [0.25, 0.75, 0, 0.5], 0.6), A = 8, far = [c[1], '#1c1412', c[0]], leg = (x, [a, l], p, back) => limb(g, tube([[x, -15], [x + a * A * 0.5 + (back ? -2.4 : l * 2.4), -7.4 - l], [x + a * A, -1.4 - l * 3], [x + a * A + 2, -1 - l * 3]], [8, 4, 3, 2.8], 4), p, w, 0.7, 3)
  leg(-13, legs[3], far, 1); leg(13, legs[1], far); limb(g, tube([[-18, -18], [-27, -20 - 1.6 * Math.sin(st * 6.283)], [-36, -27], [-37 + 1.4 * Math.sin(st * 6.283), -36]], [4.4, 4, 3.6, 2.2], 5), c, w, 0.7, 2)
  const b = S([[-21, -15], [-18, -22], [-8, -22.5], [2, -20.5], [12, -23], [20, -21], [20, -12], [8, -9.5], [-8, -10], [-18, -10]]); form(g, b, c, w, 1.6); inside(g, b, () => { for (let i = 0; i < 6; i++) line(g, [[-14 + i * 5, -24], [-15 + i * 5, -15]], w * 1.4, rgba(c[1], 0.6), 3) }); leg(-16, legs[2], c, 1); leg(15, legs[0], c); g.translate(22, -19); face(); setFL(was); g.restore()
}
