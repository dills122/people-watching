// Small mathematics shared by the bake and the live painting. No drawing here.
// Seeded randomness, so a picture is the same every time.
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
// Smooth 2D value noise, about -1 to 1.
export function noise2(seed) {
  const p = new Float32Array(65536), r = rng(seed); for (let i = 0; i < 65536; i++) p[i] = r() * 2 - 1
  const at = (x, y) => p[(x & 255) + (y & 255) * 256], s = t => t * t * (3 - 2 * t)
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j); return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v) }
}
export const { sin, cos, sqrt, abs, min, max, PI, floor, ceil, exp, hypot, atan2, round } = Math
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = a => sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const mixv = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], along = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k]
export const s2l = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, l2s = v => v <= .0031308 ? max(0, v) * 12.92 : 1.055 * v ** (1 / 2.4) - .055
export const hex = h => [1, 3, 5].map(i => s2l(parseInt(h.slice(i, i + 2), 16) / 255))
export const col = c => typeof c === 'string' ? hex(c) : c
export const N1 = noise2(11), N2 = noise2(77), fbm = (x, y) => N1(x, y) * .6 + N2(x * 2.1, y * 2.1) * .3 + N1(x * 4.3, y * 4.3) * .15
