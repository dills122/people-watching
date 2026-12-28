// Everything slow, done once: npm run bake -- diner [place|folk|things]
import { W, H, RW, RH, MATS, INFO, view, target, raster, l2s, N1, clamp, smooth } from './make/stage.js'
import { plain, C } from './live/matter.js'
import { place, V, ASPH_WALK, LACE } from './make/set.js'
import { folk } from './make/folk.js'
import { things } from './make/things.js'

const packed = parts => ({ convertToBlob: async () => { const s = new Blob(parts).stream().pipeThrough(new CompressionStream('deflate')); return new Response(s).blob() } })
const oct = (x, y, z) => { const k = 1 / (Math.abs(x) + Math.abs(y) + Math.abs(z) || 1); let u = x * k, v = y * k; if (z < 0) { const a = (1 - Math.abs(v)) * (u >= 0 ? 1 : -1), b = (1 - Math.abs(u)) * (v >= 0 ? 1 : -1); u = a; v = b } return [Math.round((u * .5 + .5) * 255), Math.round((v * .5 + .5) * 255)] }
const sheet = (w, h, fill) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h); fill(d.data); g.putImageData(d, 0, 0); return c }

// What each pixel of the empty place is: its colour, which way it faces, how far off it is and what it is made of. No light in it.
async function survey(save, name, V, mirror) {
  const w = V.w, h = V.h, G = raster(V, target(w, h, true), mirror ? { list: place, mirror, skip: g => ASPH_WALK.has(g.mat) } : { list: place })
  const alb = new Uint8ClampedArray(w * h * 4), nor = new Uint8ClampedArray(w * h * 4), code = new Uint8Array(w * h), inv = new Uint16Array(w * h)
  const o = {}, my = mirror ? -1 / mirror : 1, { e, f, cx, cy } = V
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = y * w + x, s = q * 3, k = q * 4, m = G.m[q]; alb[k + 3] = nor[k + 3] = 255
    if (!m) { alb[k] = 40; alb[k + 1] = 70; alb[k + 2] = 80; nor[k] = nor[k + 1] = 128; continue }
    const z = 1 / G.z[q], vx = (x + .5 - cx) / f, vy = -(y + .5 - cy) / f, px = e[0] + vx * z, py = (e[1] + vy * z) * my, pz = e[2] + z
    let nx = G.n[s], ny = G.n[s + 1], nz = G.n[s + 2], l = 1 / (Math.hypot(nx, ny, nz) || 1)
    if (mirror ? nx * (px - e[0]) + ny * (py + e[1]) + nz * (pz - e[2]) > 0 : nx * vx + ny * vy + nz > 0) l = -l
    Object.assign(o, { r: 0, g: 0, b: 0, er: 0, eg: 0, eb: 0, gloss: 0, metal: 0, cls: 0, nx: nx * l, ny: ny * l, nz: nz * l })
    MATS[m].f(o, G.l[s], G.l[s + 1], G.l[s + 2], px, py, pz)
    alb[k] = 255 * l2s(clamp(o.r)); alb[k + 1] = 255 * l2s(clamp(o.g)); alb[k + 2] = 255 * l2s(clamp(o.b))
    const n = 1 / Math.hypot(o.nx, o.ny, o.nz), t = oct(o.nx * n, o.ny * n, o.nz * n); nor[k] = t[0]; nor[k + 1] = t[1]; nor[k + 2] = G.o[q]
    code[q] = o.cls || MATS[m].cls || plain(o.gloss, o.metal); inv[q] = Math.min(65535, Math.round(G.z[q] * 262140))
  }
  await save(name + '-colour.webp', sheet(w, h, d => d.set(alb)), .94)
  await save(name + '-facing.webp', sheet(w, h, d => d.set(nor)), 1)
  // depth: flat things are straight lines in 1/z, so keep only what a straight line fails to foretell
  const hi = new Uint8Array(w * h), lo = new Uint8Array(w * h)
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const q = y * w + x, p = x > 1 ? 2 * inv[q - 1] - inv[q - 2] : x ? inv[q - 1] : y ? inv[q - w] : 0, r = (inv[q] - p) << 16 >> 16, zz = (r << 1 ^ r >> 31) & 65535; hi[q] = zz >> 8; lo[q] = zz & 255 }
  await save(name + '-depth.bin', packed([hi, lo, code]))
  return { G, alb, code }
}

// Which way the brush runs: along edges and across the turn of a form.
function grain({ G, alb, code }) {
  const w = RW >> 2, h = RH >> 2, U = new Float32Array(w * h * 2), lum = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((y * 4 + 2) * RW + x * 4 + 2) * 4; lum[y * w + x] = (alb[s] * .3 + alb[s + 1] * .55 + alb[s + 2] * .15) / 255 }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, q = (y * 4 + 2) * RW + x * 4 + 2, gx = lum[i + 1] - lum[i - 1], gy = lum[i + w] - lum[i - w], g2 = gx * gx + gy * gy, k = Math.min(1, g2 * 60) / (g2 + 1e-9) * 1.4
    let a = -(gx * gx - gy * gy) * k, b = -(2 * gx * gy) * k
    if (G.m[q]) { const nx = G.n[q * 3], ny = -G.n[q * 3 + 1], n2 = nx * nx + ny * ny, t = smooth(.02, .3, n2) * .8 / (n2 + 1e-6); a -= (nx * nx - ny * ny) * t; b -= 2 * nx * ny * t; if (G.n[q * 3 + 1] > .9 && G.z[q] < .3) a += .4; if (code[q] === C.STEEL) { a = 3; b = 0 } } else { const t = .12 * N1(x * .008, y * .012); a += Math.cos(2 * t) * .5; b += Math.sin(2 * t) * .5 }
    U[i * 2] = a; U[i * 2 + 1] = b
  }
  let A = U
  for (let p = 0; p < 2; p++) { const B = new Float32Array(A.length); for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) for (let c = 0; c < 2; c++) { let s = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) s += A[((y + j) * w + x + i) * 2 + c]; B[(y * w + x) * 2 + c] = s / 25 } A = B }
  return sheet(w, h, d => { for (let i = 0; i < w * h; i++) { const a = A[i * 2], b = A[i * 2 + 1], l = 1 / (Math.hypot(a, b) + 1e-6); d[i * 4] = 128 + 127 * a * l; d[i * 4 + 1] = 128 + 127 * b * l; d[i * 4 + 3] = 255 } })
}

// The solid shapes, for casting shadows.
function casters() {
  const P = [], I = []; let n = 0
  for (const g of place) {
    if (g.cut || g.clear /* the corner across the avenue lets the late sun by */ || ASPH_WALK.has(g.mat) || LACE.has(g.mat) || MATS[g.mat].cls === C.BOARD) continue
    for (let i = 0; i < g.P.length; i++) P.push(Math.round(clamp(g.P[i] * 250, -32767, 32767))); for (const i of g.I) I.push(i + n); n += g.P.length / 3
  }
  return packed([new Uint32Array([n, I.length]), new Int16Array(P.length + (P.length & 1)).map((_, i) => P[i] ?? 0), new Uint32Array(I)])
}

export default async function bake({ save, only }) {
  if (!only || only === 'place') {
    const main = await survey(save, 'main', { ...V, w: RW, h: RH })
    await save('grain.webp', grain(main), 1)
    await survey(save, 'wet', { ...V, f: V.f / 2, cx: V.cx / 2, cy: V.cy / 2, w: RW >> 1, h: RH >> 1 }, .36)
    await save('shape.bin', casters())
    await save('kinds.json', INFO.map(i => [i.size, i.fine]))
  }
  if (!only || only === 'folk') await folk(save, packed)
  if (!only || only === 'things') await things(save, packed)
}
