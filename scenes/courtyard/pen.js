// The concept's brushes again, but every mark becomes triangles, so people and things can move at 60 frames a second.
// A Pen writes flat gouache shapes and swelling ink lines into one buffer. Coordinates are picture units.
//   vertex: x, y | colour | second colour | u, v | mode, zone, param, flags     (28 bytes)
import { INK, clamp, lerp, mixc } from './art.js'
export const MODE = { flat: 0, upright: 1, dots: 2, check: 3, level: 4, brush: 5, stroke: 6, image: 7, pane: 8 }
export const PLATE = 1, SHADE = 2 // flags: moved with the colour plate; darker toward the back, for bodies
const OX = 1.1, OY = .8, inks = new Map()
export function rgba(c, al = 1) {
  let v = inks.get(c); if (v === undefined) { v = parseInt(c.slice(5, 7), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16); inks.set(c, v) }
  return (v | Math.round(clamp(al) * 255) << 24) >>> 0
}
const wob = new Float32Array(1024); { let a = 9; for (let i = 0; i < 1024; i++) { a = Math.imul(a ^ a >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; wob[i] = (a >>> 0) / 4294967296 } }
// Scratch for one sampled line: position, unit normal, half width.
const SX = new Float64Array(600), SY = new Float64Array(600), NX = new Float64Array(600), NY = new Float64Array(600), SH = new Float64Array(600)

export function blobPoints(p, k = 1, steps = 5) {
  const out = [], n = p.length
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n], x1 = b[0] + (c[0] - a[0]) * k / 6, y1 = b[1] + (c[1] - a[1]) * k / 6, x2 = c[0] - (d[0] - b[0]) * k / 6, y2 = c[1] - (d[1] - b[1]) * k / 6
    for (let j = 0; j < steps; j++) { const t = j / steps, s = 1 - t, f0 = s * s * s, f1 = 3 * s * s * t, f2 = 3 * s * t * t, f3 = t * t * t; out.push([f0 * b[0] + f1 * x1 + f2 * x2 + f3 * c[0], f0 * b[1] + f1 * y1 + f2 * y2 + f3 * c[1]]) }
  }
  return out
}
export function ovalPoints(x, y, a, b = a, t = 0, n = 0) { n ||= Math.min(28, Math.max(8, Math.round(6 + Math.max(a, b) * 1.2))); const c = Math.cos(t), s = Math.sin(t), out = []; for (let i = 0; i < n; i++) { const q = i / n * 6.283185, u = Math.cos(q) * a, v = Math.sin(q) * b; out.push([x + u * c - v * s, y + u * s + v * c]) } return out }
export const boxPoints = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
// Keeps the part of a shape inside a rectangle.
export function clipBox(p, x0, y0, x1, y1) {
  for (const [axis, at, side] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]]) { const out = [], n = p.length; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], da = (a[axis] - at) * side, db = (b[axis] - at) * side; if (da >= 0) out.push(a); if (da >= 0 !== db >= 0) { const t = da / (da - db); out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]) } } p = out; if (!p.length) return p }
  return p
}
function ears(p) { // triangulates any simple outline
  const n = p.length, id = [...p.keys()], out = []; let area = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1] } if (area < 0) id.reverse()
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  let guard = n * n
  while (id.length > 3 && guard-- > 0) {
    let cut = false
    for (let i = 0; i < id.length; i++) {
      const ia = id[(i + id.length - 1) % id.length], ib = id[i], ic = id[(i + 1) % id.length], a = p[ia], b = p[ib], c = p[ic]
      if (cross(a, b, c) <= 1e-9) continue
      let clear = true; for (const k of id) { if (k === ia || k === ib || k === ic) continue; const q = p[k]; if (cross(a, b, q) >= 0 && cross(b, c, q) >= 0 && cross(c, a, q) >= 0) { clear = false; break } }
      if (!clear) continue
      out.push(ia, ib, ic); id.splice(i, 1); cut = true; break
    }
    if (!cut) { const i = 1; out.push(id[0], id[1], id[2]); id.splice(i, 1) }
  }
  if (id.length === 3) out.push(id[0], id[1], id[2])
  return out
}

export class Pen {
  // `loose` pens record a reusable mesh: the colour plate's slip is then added when the mesh is stamped down.
  constructor(vertices = 200000, loose = false) {
    this.buffer = new ArrayBuffer(vertices * 28); this.f = new Float32Array(this.buffer); this.u = new Uint32Array(this.buffer)
    this.index = new Uint32Array(vertices * 3); this.n = 0; this.m = 0; this.zone = 0; this.loose = loose; this.k = 0
    this.sx = loose ? 0 : OX; this.sy = loose ? 0 : OY; this.lit = 1
  }
  clear() { this.n = this.m = 0; return this }
  fade(from, k) { const u = this.u; k = Math.min(1, Math.max(0, k)); for (let i = from * 7 + 2; i < this.n * 7; i += 7) { const c = u[i]; u[i] = (c & 0xffffff | Math.round((c >>> 24) * k) << 24) >>> 0 } return this } // whatever has been drawn since `from`, k as strong
  seed(k) { this.k = k * 37 & 1023; return this }
  r() { return wob[this.k = this.k + 1 & 1023] }
  put(x, y, c, c2, u, v, meta) { const o = this.n * 7, f = this.f, w = this.u; f[o] = x; f[o + 1] = y; w[o + 2] = c; w[o + 3] = c2; f[o + 4] = u; f[o + 5] = v; w[o + 6] = meta; return this.n++ }
  // The rectangle that everything drawn so far fits in.
  box() { const f = this.f; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0, o = 0; i < this.n; i++, o += 7) { const x = f[o], y = f[o + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y } return [x0 - .6, y0 - .6, x1 + .6, y1 + .6] }
  colour(c, al) { return rgba(c, al) }
  meta(mode, param = 0, flags = 0) { return (mode | this.zone << 8 | param << 16 | flags << 24) >>> 0 }
  tri(a, b, c) { const i = this.index; i[this.m++] = a; i[this.m++] = b; i[this.m++] = c }

  // A filled shape. `look` is { mode, c2, param, uv(x, y), flags }, for cloth patterns and brushwork.
  fill(p, c, al = 1, look) {
    const n = p.length; if (n < 3) return
    const col = rgba(c, al), mode = look?.mode ?? 0, c2 = look?.c2 !== undefined ? rgba(look.c2, look.al2 ?? 1) : 0, slip = look?.still ? 0 : 1, flags = (slip ? PLATE : 0) | (look?.flags ?? 0), meta = this.meta(mode, look?.param ?? 0, flags), uv = look?.uv
    const base = this.n, dx = slip * this.sx, dy = slip * this.sy; let cx = 0, cy = 0
    for (let i = 0; i < n; i++) { const [x, y] = p[i]; cx += x; cy += y; if (uv) { const q = uv(x, y); this.put(x + dx, y + dy, col, c2, q[0], q[1], meta) } else this.put(x + dx, y + dy, col, c2, 0, 0, meta) }
    cx /= n; cy /= n
    let sign = 0, star = true
    for (let i = 0; i < n && star; i++) { const a = p[i], b = p[(i + 1) % n], z = (a[0] - cx) * (b[1] - cy) - (b[0] - cx) * (a[1] - cy); if (Math.abs(z) < 1e-6) continue; if (!sign) sign = Math.sign(z); else if (Math.sign(z) !== sign) star = false }
    if (star) { const q = uv?.(cx, cy), m = this.put(cx + dx, cy + dy, col, c2, q ? q[0] : 0, q ? q[1] : 0, meta); for (let i = 0; i < n; i++) this.tri(base + i, base + (i + 1) % n, m) }
    else { const t = ears(p); for (let i = 0; i < t.length; i += 3) this.tri(base + t[i], base + t[i + 1], base + t[i + 2]) }
  }
  blob(p, c, k = 1, al = 1, look) { this.fill(blobPoints(p, k), c, al, look) }
  oval(x, y, a, b, c, t = 0, al = 1) { this.fill(ovalPoints(x, y, a, b, t), c, al) }
  rect(x, y, w, h, c, al = 1, look) { this.fill(boxPoints(x, y, w, h), c, al, look) }

  // Samples a smooth line through p with full widths w into the scratch arrays. Returns how many samples.
  line(p, w, steps = 4) {
    let n = 0; const z = p.length - 1
    if (z === 1) { for (let k = 0; k <= 2; k++) { const t = k / 2; SX[n] = lerp(p[0][0], p[1][0], t); SY[n] = lerp(p[0][1], p[1][1], t); SH[n++] = lerp(w[0], w[1], t) / 2 } }
    else {
      for (let i = 0; i < z; i++) {
        const a = p[i ? i - 1 : 0], b = p[i], d = p[i + 1], e = p[i + 2 > z ? z : i + 2]
        for (let k = 0; k < steps; k++) {
          const t = k / steps, t2 = t * t, t3 = t2 * t
          SX[n] = .5 * (2 * b[0] + (d[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * d[0] - e[0]) * t2 + (3 * b[0] - a[0] - 3 * d[0] + e[0]) * t3)
          SY[n] = .5 * (2 * b[1] + (d[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * d[1] - e[1]) * t2 + (3 * b[1] - a[1] - 3 * d[1] + e[1]) * t3)
          SH[n++] = lerp(w[i], w[i + 1], t) / 2
        }
      }
      SX[n] = p[z][0]; SY[n] = p[z][1]; SH[n++] = w[z] / 2
    }
    for (let i = 0; i < n; i++) { const a = i ? i - 1 : 0, b = i < n - 1 ? i + 1 : i, x = SX[b] - SX[a], y = SY[b] - SY[a], m = Math.hypot(x, y) || 1; NX[i] = -y / m; NY[i] = x / m }
    return n
  }
  strip(n, col, meta, dx, dy) { const base = this.n; for (let i = 0; i < n; i++) { const h = SH[i]; this.put(SX[i] + NX[i] * h + dx, SY[i] + NY[i] * h + dy, col, 0, 0, 0, meta); this.put(SX[i] - NX[i] * h + dx, SY[i] - NY[i] * h + dy, col, 0, 0, 0, meta) } this.join(base, n) }
  join(base, n) { const q = this.index; let m = this.m; for (let i = 0, a = base; i < n - 1; i++, a += 2) { q[m++] = a; q[m++] = a + 1; q[m++] = a + 2; q[m++] = a + 1; q[m++] = a + 3; q[m++] = a + 2 } this.m = m }
  // An ink line that swells and thins with the hand.
  ln(p, w = 1.25, c = INK, al = 1, steps = 4) {
    const n = p.length; if (n < 2) return; const ws = []
    for (let i = 0; i < n; i++) ws.push(w * (i === 0 ? .55 : i === n - 1 ? .35 : .85 + .35 * this.r()))
    if (n === 2) { p = [p[0], [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], p[1]]; ws.splice(1, 0, w * (.9 + .25 * this.r())) }
    this.strip(this.line(p, ws, n === 3 && ws.length === 3 ? 3 : steps), rgba(c, al), this.meta(0), 0, 0)
  }
  rule(x0, y0, x1, y1, w = 1.25, c = INK, al = 1) { this.ln([[x0, y0], [(x0 + x1) / 2 + this.r() * .8 - .4, (y0 + y1) / 2 + this.r() * .8 - .4], [x1, y1]], w, c, al) }
  frame(x, y, w, h, t = 1.2, c = INK) { this.rule(x - 1, y, x + w + 1, y, t, c); this.rule(x + w, y - 1, x + w, y + h, t, c); this.rule(x + w, y + h, x, y + h, t, c); this.rule(x, y + h, x, y, t, c) }
  slab(x, y, w, h, c, t = 1.1) { this.rect(x, y, w, h, c); if (t) { this.rule(x, y, x + w, y, t); this.rule(x + w, y, x + w, y + h, t * .8); if (h > 3) this.rule(x, y + h, x + w, y + h, t * .8); this.rule(x, y, x, y + h, t * .8) } }
  poly(p, c, w = 1.1, al = 1, look) { if (c) this.fill(p, c, al, look); for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; this.rule(a[0], a[1], b[0], b[1], w) } }
  ring(x, y, a, b = a, w = 1, c = INK, al = 1, t = 0, from = 0, to = 6.2832) { // an even line round an oval, or part of one
    const n = Math.max(6, Math.round((8 + a * .7) * (to - from) / 6.2832)), ct = Math.cos(t), st = Math.sin(t), col = rgba(c, al), meta = this.meta(0), base = this.n
    for (let i = 0; i <= n; i++) { const q = from + (to - from) * i / n, s = Math.sin(q), k = Math.cos(q); for (const o of [w / 2, -w / 2]) { const u = k * (a + o), v = s * (b + o); this.put(x + u * ct - v * st, y + u * st + v * ct, col, 0, 0, 0, meta) } }
    this.join(base, n + 1)
  }
  // A limb: colour first, slightly off its place, then ink along one or both edges.
  tube(p, w, c, lw, ink = 3, steps = 4) {
    const n = this.line(p, w, steps); this.strip(n, rgba(c), this.meta(0, 0, PLATE), this.sx, this.sy)
    if (ink) this.edges(n, lw, ink)
  }
  edges(n, lw, ink = 3, c = INK) {
    const col = rgba(c), meta = this.meta(0)
    for (const s of [1, -1]) {
      if (!(ink & (s > 0 ? 1 : 2))) continue
      const base = this.n; let sw = this.r()
      for (let i = 0; i < n; i++) { if (i % 3 === 0) sw = lerp(sw, this.r(), .7); const e = i === 0 ? .55 : i === n - 1 ? .35 : .85 + .35 * sw, h = lw * e / 2, X = SX[i] + NX[i] * SH[i] * s, Y = SY[i] + NY[i] * SH[i] * s; this.put(X + NX[i] * h, Y + NY[i] * h, col, 0, 0, 0, meta); this.put(X - NX[i] * h, Y - NY[i] * h, col, 0, 0, 0, meta) }
      this.join(base, n)
    }
  }
  // Dry brush over a shape: nothing but the strokes, in colour c. kind: 0 streak, 1 scum, 2 fine.
  strokes(p, kind, c, al = .5, ang = 0, sc = 1) { const a = ang * Math.PI / 180, cs = Math.cos(a) / (512 * sc), sn = Math.sin(a) / (512 * sc), o = this.r(), q = this.r(); this.fill(p, c, al, { mode: MODE.stroke, param: kind, still: 1, uv: (x, y) => [x * cs + y * sn + o, -x * sn + y * cs + q] }) }
  image(x, y, w, h, u0, v0, u1, v1, c = '#ffffff', al = 1) { const col = rgba(c, al), m = this.meta(MODE.image), b = this.n; this.put(x, y, col, 0, u0, v0, m); this.put(x + w, y, col, 0, u1, v0, m); this.put(x, y + h, col, 0, u0, v1, m); this.put(x + w, y + h, col, 0, u1, v1, m); this.tri(b, b + 1, b + 2); this.tri(b + 1, b + 3, b + 2) }

  mesh() { return { f: this.f.slice(0, this.n * 7), i: this.index.slice(0, this.m), n: this.n, m: this.m, w: undefined } }
  // Puts a recorded mesh down, moved by the matrix [a b c d e f].
  stamp(g, a = 1, b = 0, c = 0, d = 1, e = 0, f = 0) {
    g.w ||= new Uint32Array(g.f.buffer); const s = g.f, w = g.w, F = this.f, U = this.u, base = this.n, zone = this.zone << 8, sx = this.sx, sy = this.sy, n = g.n
    for (let i = 0, o = 0, q = base * 7; i < n; i++, o += 7, q += 7) { const x = s[o], y = s[o + 1], m = w[o + 6], p = m >>> 24 & 1; F[q] = a * x + c * y + e + (p ? sx : 0); F[q + 1] = b * x + d * y + f + (p ? sy : 0); U[q + 2] = w[o + 2]; U[q + 3] = w[o + 3]; F[q + 4] = s[o + 4]; F[q + 5] = s[o + 5]; U[q + 6] = (m & 0xffff00ff | zone) >>> 0 }
    const t = g.i, I = this.index; let m = this.m; for (let i = 0; i < g.m; i++) I[m++] = t[i] + base
    this.m = m; this.n += n
  }
}
const loose = new Pen(60000, true)
// Draws something once with a loose pen and keeps the triangles.
export function record(draw, seed = 1) { loose.clear().seed(seed); loose.zone = 0; draw(loose); return loose.mesh() }
export { INK, mixc, lerp, clamp }
