// The painter's kit: seeded noise, colour, and the brush lines everything here is drawn with.
export const W = 1600, H = 900
export let ctx, canvas, SCALE = 2, FL = 1, LW = 0.55
export const INK = '#2a1a10'
export const setFL = v => { FL = v }
export const use = g => { ctx = g; canvas = g.canvas }
export function sheet(w, h, scale = 1) { const c = document.createElement('canvas'); c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale); const g = c.getContext('2d', { willReadFrequently: true }); g.scale(scale, scale); return g }
export function stage(scale) { SCALE = scale; use(sheet(W, H, scale)); return ctx }
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export function noise2(seed) {
  const p = new Float32Array(65536), r = rng(seed); for (let i = 0; i < 65536; i++) p[i] = r() * 2 - 1
  const at = (x, y) => p[(x & 255) + (y & 255) * 256], s = t => t * t * (3 - 2 * t)
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j); return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v) }
}
export const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(t))).toString(16).padStart(2, '0')).join('') }
export const rgba = (c, a) => `rgba(${hex(c)},${a})`
export const SKIN = { fair: ['#f3d5b6', '#c98f70', '#fff3e2'], ruddy: ['#eab995', '#b06c50', '#fde4cc'], tan: ['#d8a57d', '#93603d', '#f5d4ae'], pale: ['#f5dfc8', '#c99f86', '#fffaf0'] }
export const HAIR = { brown: ['#6b4327', '#38200f', '#b98a58'], fair: ['#cf9b45', '#83561c', '#f6dc96'], red: ['#b5502a', '#692311', '#ec9f68'], grey: ['#a9a49c', '#6a6562', '#efece4'], black: ['#3a2c26', '#18100d', '#7f6c60'], white: ['#e2ddd2', '#9d9893', '#ffffff'] }
export const nz = noise2(3)
// Smooth curve through points; a third value of 1 makes a sharp corner.
export function S(p, closed = true, n = 8) {
  const out = [], N = p.length, get = i => closed ? p[(i + N) % N] : p[clamp(i, 0, N - 1)], segs = closed ? N : N - 1
  for (let i = 0; i < segs; i++) {
    const a = get(i - 1), b = get(i), c = get(i + 1), d = get(i + 2), len = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1e-6
    const dir = (p, q) => { const x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y) || 1e-6; return [x / l * len, y / l * len] }
    const t1 = b[2] ? dir(b, c) : dir(a, c), t2 = c[2] ? dir(b, c) : dir(b, d)
    for (let k = 0; k < n; k++) {
      const t = k / n, t2_ = t * t, t3 = t2_ * t, h1 = 2 * t3 - 3 * t2_ + 1, h2 = t3 - 2 * t2_ + t, h3 = -2 * t3 + 3 * t2_, h4 = t3 - t2_
      out.push([h1 * b[0] + h2 * t1[0] + h3 * c[0] + h4 * t2[0], h1 * b[1] + h2 * t1[1] + h3 * c[1] + h4 * t2[1]])
    }
  }
  if (!closed) out.push([p[N - 1][0], p[N - 1][1]])
  return out
}
export function path(g, pl, closed = true) { g.beginPath(); for (let i = 0; i < pl.length; i++) i ? g.lineTo(pl[i][0], pl[i][1]) : g.moveTo(pl[i][0], pl[i][1]); if (closed) g.closePath() }
export function thin(g, pl, w, col) { path(g, pl, false); g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke() }
export function inside(g, pl, fn) { g.save(); path(g, pl); g.clip(); fn(); g.restore() }
export function tube(pts, ws, n = 6) {
  const c = S(pts, false, n), m = c.length, L = [], R = []
  for (let i = 0; i < m; i++) {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(m - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-6
    const q = i / n, k = Math.min(ws.length - 2, Math.floor(q)), f = q - k, w = lerp(ws[k], ws[k + 1], f * f * (3 - 2 * f)) / 2
    L.push([c[i][0] - dy / l * w, c[i][1] + dx / l * w]); R.push([c[i][0] + dy / l * w, c[i][1] - dx / l * w])
  }
  return [...L, ...R.reverse()]
}
// Rounded form lit from the upper left. FL is the sign that undoes a mirrored figure.
export function ik(a, b, l1, l2, dir) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-6; const m = (l1 + l2) * 0.992
  if (d > m) { b = [a[0] + dx / d * m, a[1] + dy / d * m]; d = m }
  const k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * dir, q = Math.atan2(dy, dx) + k
  return [[a[0] + Math.cos(q) * l1, a[1] + Math.sin(q) * l1], b]
}
export const FP = {
  red: ['#b8362a', '#6b1916', '#df7a5a'], brick: ['#9c4630', '#58211a', '#c97b58'], white: ['#e4dccb', '#9c9284', '#fbf7ee'], black: ['#322e30', '#151214', '#625c5e'], ochre: ['#b98b42', '#70501f', '#dfbd78'],
  brown: ['#70503a', '#3a271b', '#a27e5c'], grey: ['#8d877c', '#524d47', '#bfb9ac'], blue: ['#3d5f86', '#1d3350', '#83a2bf'], green: ['#5c7043', '#2f3f24', '#95a871'], russet: ['#985332', '#552a19', '#c98a60'],
  rose: ['#b97268', '#744040', '#dfaa9c'], yellow: ['#d0aa50', '#8a6728', '#efd894'], slate: ['#56646b', '#2d383e', '#8b9a9f'], straw: ['#cdb27a', '#8a6c3c', '#eddcb0'], plum: ['#6a3f4c', '#371d28', '#9c7280']
}
export const FSK = { a: ['#e2b793', '#a56d4d', '#f6dcc0'], b: ['#d39f78', '#905a3c', '#ecc7a2'], c: ['#dba887', '#a35f49', '#f2cfb2'], d: ['#c08a62', '#7a4a30', '#deb48c'] }
export function solid(g, pl, pig, w, d = 0.14, lit = true) {
  path(g, pl); g.fillStyle = pig[1]; g.fill(); g.save(); g.clip()
  g.translate(-d * FL, -d * 0.35); path(g, pl); g.fillStyle = mix(pig[1], pig[0], 0.6); g.fill(); g.translate(-d * 0.9 * FL, -d * 0.35); path(g, pl); g.fillStyle = pig[0]; g.fill()
  if (lit) { g.translate(-d * 2 * FL, -d * 0.9); path(g, pl); g.fillStyle = rgba(pig[2], 0.42); g.fill() }
  g.restore(); if (w) thin(g, [...pl, pl[0]], w, mix(pig[1], '#120a06', 0.55))
}
export const fill = (pl, c) => { path(ctx, pl); ctx.fillStyle = c; ctx.fill() }
export const edge = (pl, w, c) => thin(ctx, [...pl, pl[0]], w, c)
export const blob = (p, rx, ry, cs, C = z => z) => { ctx.fillStyle = C(cs[1]); ctx.beginPath(); ctx.ellipse(p[0], p[1], rx, ry, 0, 0, 7); ctx.fill(); ctx.fillStyle = C(cs[0]); ctx.beginPath(); ctx.ellipse(p[0] - rx * 0.12, p[1] - ry * 0.16, rx * 0.84, ry * 0.8, 0, 0, 7); ctx.fill(); ctx.fillStyle = rgba(C(cs[2]), 0.8); ctx.beginPath(); ctx.ellipse(p[0] - rx * 0.3, p[1] - ry * 0.36, rx * 0.38, ry * 0.32, 0, 0, 7); ctx.fill() }
// A broken, brushy tone, then an edge-keeping blur that gathers it into dabs of paint.
// n: dab size in pixels, keep: how much of it to use, amp: how uneven the paint is.
export function brush(n, keep, amp) { // n: dab size in pixels, keep: how much of it to use, amp: how uneven the paint is
  const cw = canvas.width, ch = canvas.height, im = ctx.getImageData(0, 0, cw, ch), d = im.data, a = noise2(61), b = noise2(62), e = noise2(63), lum = new Float32Array(cw * ch), src = new Float32Array(cw * ch * 3), nn = n * n
  for (let y = 0, i = 0, j = 0; y < ch; y++) for (let x = 0; x < cw; x++, i += 4, j++) { const k = amp * (0.35 + 0.65 * smooth(120, 620, y)), wx = x + 14 * e(x * 0.021, y * 0.024), wy = y + 9 * e(x * 0.023 + 40, y * 0.019), m = 1 + k * (0.075 * a(wx * 0.045 + wy * 0.05, wy * 0.15 - wx * 0.03) + 0.075 * b(wx * 0.13 - wy * 0.09, wy * 0.22 + wx * 0.05) + 0.045 * e(x * 0.013 + y * 0.004, y * 0.015)); let q = 0; for (let c = 0; c < 3; c++) { const v = d[i + c] * m; src[j * 3 + c] = v; q += v } lum[j] = q / 3 }
  for (let y = n; y < ch - n; y++) for (let x = n; x < cw - n; x++) {
    // The four corners share the pixel, the calmest one by far the most: dabs stay whole and slanting edges stay smooth.
    let R1 = 0, G1 = 0, B1 = 0, W1 = 0
    for (let k = 0; k < 4; k++) { const x0 = k & 1 ? x : x - n + 1, y0 = k & 2 ? y : y - n + 1; let s1 = 0, s2 = 0, r = 0, g = 0, h = 0; for (let v = 0; v < n; v++) for (let u = 0, o = (y0 + v) * cw + x0, j = o * 3; u < n; u++, o++, j += 3) { const l = lum[o]; s1 += l; s2 += l * l; r += src[j]; g += src[j + 1]; h += src[j + 2] } const w = 1 / (Math.max(0, s2 / nn - s1 * s1 / nn / nn) + 1.5) ** 2; R1 += r * w; G1 += g * w; B1 += h * w; W1 += w }
    R1 /= W1; G1 /= W1; B1 /= W1
    const i = (y * cw + x) * 4, o = (y * cw + x) * 3; d[i] = lerp(src[o], R1 / nn, keep); d[i + 1] = lerp(src[o + 1], G1 / nn, keep); d[i + 2] = lerp(src[o + 2], B1 / nn, keep)
  }
  ctx.putImageData(im, 0, 0)
}
