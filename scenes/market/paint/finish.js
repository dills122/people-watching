// The varnish: panel grain and fine cracks, kept as one map to lay over everything. And the cloud stuff.
import { clamp, H, noise2, rng, sheet, W } from './kit.js'
export function paintFinish() { // mid grey (0.8 + value * 0.3) multiplies the picture
  const g = sheet(W * 2, H * 2), cw = W * 2, ch = H * 2, im = g.getImageData(0, 0, cw, ch), d = im.data, a = noise2(61), b = noise2(62), e = noise2(63), r = rng(10), cs = 27, gx = Math.ceil(cw / cs) + 3, gy = Math.ceil(ch / cs) + 3, px = new Float32Array(gx * gy), py = new Float32Array(gx * gy); for (let i = 0; i < gx * gy; i++) { px[i] = r(); py[i] = r() }
  for (let y = 0, i = 0; y < ch; y++) for (let x = 0; x < cw; x++, i += 4) {
    let m = 1 + 0.035 * a(x * 0.0035, y * 0.19 + a(x * .002, y * .01) * 3) + 0.028 * b(x * 0.012, y * 0.55) + 0.035 * e(x * 0.05, y * 0.05)
    const ix = Math.floor(x / cs), iy = Math.floor(y / cs); let f1 = 9, f2 = 9; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const k = ix + u + 1 + (iy + v + 1) * gx, dx = ix + u + px[k] - x / cs, dy = (iy + v + py[k] - y / cs), q = dx * dx + dy * dy; if (q < f1) { f2 = f1; f1 = q } else if (q < f2) f2 = q } if (Math.sqrt(f2) - Math.sqrt(f1) < 0.03) m *= 0.955 + 0.045 * b(x * .008, y * .008)
    d[i] = d[i + 1] = d[i + 2] = Math.round(clamp((m - 0.8) / 0.3) * 255); d[i + 3] = 255
  }
  g.putImageData(im, 0, 0); return g.canvas
}
// Three kinds of cloud that repeat without a seam: broad banks, streaks, and brush marks.
export function paintSky() {
  const n = 512, g = sheet(n * 2, n), im = g.getImageData(0, 0, n * 2, n), d = im.data, r = rng(4), grid = new Float32Array(65536).map(() => r())
  const at = (x, y, px, py, s) => { const i = Math.floor(x), j = Math.floor(y), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), G = (a, b) => grid[(((a % px) + px) % px * 131 + ((b % py) + py) % py * 7919 + s * 1013) & 65535]; return (G(i, j) * (1 - u) + G(i + 1, j) * u) * (1 - v) + (G(i, j + 1) * (1 - u) + G(i + 1, j + 1) * u) * v }
  const fbm = (x, y, px, py, s, o) => { let v = 0, a = 0.5, t = 0; for (let k = 0; k < o; k++) { v += a * at(x, y, px, py, s + k); t += a; x *= 2; y *= 2; px *= 2; py *= 2; a *= 0.55 } return v / t }
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n * 2; x++, i += 4) { const u = x / n / 2, v = y / n, w = fbm(u * 6, v * 6, 6, 6, 90, 3) - 0.5
    const lv = q => Math.round(clamp((q - 0.5) * 2.1 + 0.5) * 255)
    d[i] = lv(fbm(u * 5 + w * 0.8, v * 7 + w, 5, 7, 1, 6)); d[i + 1] = lv(fbm(u * 4 + w * 0.5, v * 26 + w * 2, 4, 26, 30, 5)); d[i + 2] = lv(fbm(u * 24 + w * 2, v * 90 + w * 5, 24, 90, 60, 3)); d[i + 3] = 255 }
  g.putImageData(im, 0, 0); return g.canvas
}
