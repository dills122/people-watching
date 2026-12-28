// The same grain of chance the concept was painted with.
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export function noiseTable() { const o = new Float32Array(65536 * 2); [11, 77].forEach((s, c) => { const r = rng(s); for (let i = 0; i < 65536; i++) o[i * 2 + c] = r() * 2 - 1 }); return o }
export function bristles() {
  const r = rng(91), p = new Float32Array(65536), q = rng(5), o = new Uint8Array(512 * 64); for (let i = 0; i < 65536; i++) p[i] = q() * 2 - 1
  const s = t => t * t * (3 - 2 * t), n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j), a = (a, b) => p[(a & 255) + (b & 255) * 256]; return (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v }
  for (let v = 0; v < 64; v++) { const b = r(); for (let u = 0; u < 512; u++) o[v * 512 + u] = 255 * Math.min(1, Math.max(0, .5 + .55 * (b - .5) + .5 * n(u * .035 + 40, v * .85) + .25 * n(u * .12, v * 1.7 + 90))) }
  return o
}
// A square of brush strokes for people to wear, half a metre across and seamless. Each point knows its way to the middle of its stroke.
export function strokes(size = 512) {
  const r = rng(7), o = new Uint8Array(size * size * 4), P = .5, br = bristles(), k = size / P
  const lay = (cx, cy, w, l, a, id) => { const c = Math.cos(a), s = Math.sin(a), R = Math.ceil((l / 2 + w) * k), row = r() * 64 | 0, run = r() * 512 | 0
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const u = (x * c + y * s) / k / (l / 2), v = (-x * s + y * c) / k / (w / 2), b = br[((v * 13 + row | 0) & 63) * 512 + ((u * 60 + run | 0) & 511)] / 255; if (Math.abs(v) > .92 + (b - .5) * .3 || Math.abs(u) > 1 - .25 * v * v + (b - .5) * .35) continue
      const X = ((cx * k + x | 0) % size + size) % size, Y = ((cy * k + y | 0) % size + size) % size, q = (Y * size + X) * 4; o[q] = 127.5 - x / k / .08 * 127.5; o[q + 1] = 127.5 - y / k / .08 * 127.5; o[q + 2] = 255 * Math.min(1, b * .7 + v * v * .3); o[q + 3] = id } }
  for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) lay((i + .5) / 9 * P, (j + .5) / 9 * P, .075, .1, Math.PI / 2, 1 + r() * 254)
  for (let i = 0; i < 520; i++) lay(r() * P, r() * P, .018 + r() * .016, .06 + r() * .06, Math.PI / 2 + (r() - .5) * .75, 1 + r() * 254)
  return o
}
