// The painter's bench used by bake.js: solid forms, soft forms, a CPU rasteriser and light, and the brush.
// Adapted from concept/kit.js and concept/scene.js, the code that drew the approved picture.
export const W = 1600, H = 900, SCALE = 1.5
import { rng, noise2, lerp, clamp, smooth, sin, cos, sqrt, abs, min, max, PI, floor, exp, hypot, atan2, add, sub, mul, dot, cross, len, norm, mixv, along, s2l, l2s, hex, col, N1, N2, fbm } from './maths.js'
export const RW = W * SCALE, RH = H * SCALE

// ---- transform stack: columns x, y, z and origin ----
export let T = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
export const tp = (x, y, z) => [T[0] * x + T[3] * y + T[6] * z + T[9], T[1] * x + T[4] * y + T[7] * z + T[10], T[2] * x + T[5] * y + T[8] * z + T[11]]
export const tn = (x, y, z) => [T[0] * x + T[3] * y + T[6] * z, T[1] * x + T[4] * y + T[7] * z, T[2] * x + T[5] * y + T[8] * z]
export function frame(X, Y, Z, O, fn) { const S = T, a = tn(...X), b = tn(...Y), c = tn(...Z), o = tp(...O); T = [...a, ...b, ...c, ...o]; const r = fn(); T = S; return r }
export const at = (x, y, z, yaw, fn, s = 1) => frame([cos(yaw) * s, 0, -sin(yaw) * s], [0, s, 0], [sin(yaw) * s, 0, cos(yaw) * s], [x, y, z], fn)

// ---- meshes ----
export const MESH = [], MATS = [null], INFO = [{ size: 1, line: 0, fine: 0 }]
let OBJ = 0
export const obj = (size = 1, line = .5, fine = .5) => { INFO.push({ size, line, fine }); return OBJ = INFO.length - 1 }
export const mat = (f, o = {}) => { MATS.push({ f, ...o }); return MATS.length - 1 }
export const flat = (c, o = {}) => { const [r, g, b] = col(c), v = o.vary ?? .1; return mat((q, x, y, z) => { const k = 1 + v * N1(x * 7 + z * 5, y * 7 + z * 3); q.r = r * k; q.g = g * k; q.b = b * k; if (o.gloss) q.gloss = o.gloss; if (o.metal) q.metal = o.metal }, o) }
export const glow = (c, k = 1) => { const [r, g, b] = col(c); return mat(q => { q.er = r * k; q.eg = g * k; q.eb = b * k }) }
export function addMesh(P, N, L, I, m, o = {}) { const g = { P: P instanceof Float32Array ? P : new Float32Array(P), N: N instanceof Float32Array ? N : new Float32Array(N), L: L instanceof Float32Array ? L : new Float32Array(L), I: I instanceof Uint32Array ? I : new Uint32Array(I), mat: m, obj: OBJ, ...o }; MESH.push(g); return g }
// Flat patch from corner a along u and v, split into nu x nv. Local coordinates run 0..1 unless scaled.
export function patch(a, u, v, m, o = {}) {
  const nu = o.nu || 1, nv = o.nv || 1, P = [], N = [], L = [], I = [], n = norm(cross(tn(...u), tn(...v))), su = o.su ?? 1, sv = o.sv ?? 1
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const s = i / nu, t = j / nv; P.push(...tp(a[0] + u[0] * s + v[0] * t, a[1] + u[1] * s + v[1] * t, a[2] + u[2] * s + v[2] * t)); N.push(...n); L.push(s * su, t * sv, o.w || 0) }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; I.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1) }
  return addMesh(P, N, L, I, m, { two: 1, ...o })
}
export function box(cx, cy, cz, sx, sy, sz, m, o = {}) {
  const P = [], N = [], L = [], I = [], hx = sx / 2, hy = sy / 2, hz = sz / 2
  for (const [n, u, v] of [[[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, 1, 0]]]) {
    const b = P.length / 3, w = norm(tn(...n))
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = [0, 1, 2].map(i => (n[i] + u[i] * s + v[i] * t)); P.push(...tp(cx + q[0] * hx, cy + q[1] * hy, cz + q[2] * hz)); N.push(...w); L.push(q[0] * hx, q[1] * hy, q[2] * hz) }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }
  return addMesh(P, N, L, I, m, { boxy: 1, ...o })
}
// Turned form about the y axis from a profile of [radius, height].
export function lathe(cx, cy, cz, prof, m, o = {}) {
  const seg = o.seg || 18, P = [], N = [], L = [], I = [], ex = o.ex || 1, ez = o.ez || 1, a0 = o.a0 || 0, a1 = o.a1 ?? 2 * PI
  let v = 0
  for (let j = 0; j < prof.length; j++) {
    const p = prof[max(0, j - 1)], q = prof[min(prof.length - 1, j + 1)], dr = q[0] - p[0], dy = q[1] - p[1]
    if (j) v += hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1])
    for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg; P.push(...tp(cx + cos(a) * prof[j][0] * ex, cy + prof[j][1], cz + sin(a) * prof[j][0] * ez)); N.push(...norm(tn(cos(a) * dy, -dr, sin(a) * dy))); L.push(a, prof[j][1], v) }
  }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) { const k = j * (seg + 1) + i; I.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1) }
  return addMesh(P, N, L, I, m, { cut: o.cut, round: 1 })
}
export const ball = (x, y, z, r, m, ry = r) => lathe(x, y, z, Array.from({ length: 9 }, (_, i) => [sin(i / 8 * PI) * r + 1e-4, -cos(i / 8 * PI) * ry]), m, { seg: 12 })
export const disc = (x, y, z, r, m, o) => lathe(x, y, z, [[r, 0], [1e-4, 0]], m, { seg: 24, ...o })
export const cyl = (x, y0, z, r, y1, m, o) => lathe(x, 0, z, [[1e-4, y1], [r, y1], [r, y1], [r, y0], [r, y0], [1e-4, y0]], m, o)
// Round bar through points; r may be a function of 0..1.
export function tube(pts, r, m, o = {}) {
  const seg = o.seg || 6, P = [], N = [], L = [], I = [], n = pts.length; let ref = [0, 1, 0]
  for (let j = 0; j < n; j++) {
    const d = norm(sub(pts[min(n - 1, j + 1)], pts[max(0, j - 1)])); if (abs(dot(d, ref)) > .95) ref = [1, 0, .1]
    const a = norm(cross(d, ref)), b = cross(a, d), rr = typeof r === 'function' ? r(j / (n - 1)) : r
    for (let i = 0; i <= seg; i++) { const q = i / seg * 2 * PI, k = [0, 1, 2].map(e => a[e] * cos(q) + b[e] * sin(q)); P.push(...tp(...along(pts[j], k, rr))); N.push(...norm(tn(...k))); L.push(q, j / (n - 1), 0) }
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const k = j * (seg + 1) + i; I.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1) }
  return addMesh(P, N, L, I, m, o)
}
export const ring = (c, r, w, m, axis = 'x', a0 = 0, a1 = 2 * PI, n = 28) => tube(Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return axis === 'x' ? [c[0], c[1] + sin(a) * r, c[2] + cos(a) * r] : axis === 'z' ? [c[0] + cos(a) * r, c[1] + sin(a) * r, c[2]] : [c[0] + cos(a) * r, c[1], c[2] + sin(a) * r] }), w, m)

// ---- soft forms: distance functions meshed with surface nets ----
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25 }
export const smax = (a, b, k) => -smin(-a, -b, k)
export function rc(a, b, r1, r2) { // tapered limb
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz + 1e-9, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, sg = Math.sign(rr)
  return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = px * bx + py * by + pz * bz, u = t - l2, qx = px * l2 - bx * t, qy = py * l2 - by * t, qz = pz * l2 - bz * t, x2 = qx * qx + qy * qy + qz * qz, y2 = t * t * l2, z2 = u * u * l2, k = sg * rr * rr * x2; if (Math.sign(u) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2; if (Math.sign(t) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1; return (sqrt(x2 * a2 * il2) + t * rr) * il2 - r1 }
}
export const ident = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
export function ell(c, r, F = ident) { const [X, Y, Z] = F, [a, b, d] = r; return (x, y, z) => { const px = x - c[0], py = y - c[1], pz = z - c[2], u = (px * X[0] + py * X[1] + pz * X[2]) / a, v = (px * Y[0] + py * Y[1] + pz * Y[2]) / b, w = (px * Z[0] + py * Z[1] + pz * Z[2]) / d, k0 = sqrt(u * u + v * v + w * w), k1 = sqrt(u * u / a / a + v * v / b / b + w * w / d / d); return k1 < 1e-6 ? -min(a, b, d) : k0 * (k0 - 1) / k1 } }
export function rbox(c, h, r, F = ident) { const [X, Y, Z] = F; return (x, y, z) => { const px = x - c[0], py = y - c[1], pz = z - c[2], u = abs(px * X[0] + py * X[1] + pz * X[2]) - h[0] + r, v = abs(px * Y[0] + py * Y[1] + pz * Y[2]) - h[1] + r, w = abs(px * Z[0] + py * Z[1] + pz * Z[2]) - h[2] + r; return hypot(max(u, 0), max(v, 0), max(w, 0)) + min(max(u, v, w), 0) - r } }
// Cloth hanging between two centres with elliptical sections and folds that deepen toward the hem.
export function loft(A, B, r0, r1, X, folds = 0, amp = 0, ph = 0, bow = 0) {
  const d = sub(B, A), L = len(d), D = mul(d, 1 / L), Xn = norm(sub(X, mul(D, dot(X, D)))), Z = cross(Xn, D)
  return (x, y, z) => { const px = x - A[0], py = y - A[1], pz = z - A[2], s = px * D[0] + py * D[1] + pz * D[2], t = clamp(s / L), u = px * Xn[0] + py * Xn[1] + pz * Xn[2], w = px * Z[0] + py * Z[1] + pz * Z[2], e = t + bow * t * (1 - t), rx = r0[0] + (r1[0] - r0[0]) * e, rz = r0[1] + (r1[1] - r0[1]) * e; let k = sqrt(u * u / rx / rx + w * w / rz / rz); let q = (k - 1) * min(rx, rz); if (folds) { const a = atan2(w / rz, u / rx); q += amp * t * (cos(a * folds + ph) + .5 * cos(a * (folds - 3) + ph * 2.3)) } return max(q, -s, s - L) }
}
export const uni = (k, ...f) => { const n = f.length; return (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < n; i++) d = smin(d, f[i](x, y, z), k); return d } }
export const NG = [], EDGE = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]]
export function soft(f, lo, hi, h, m, loc, o) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, g = new Float32Array(nx * ny * nz).fill(1), bs = 4, R = bs * h * .87 * 1.5 + .004
  for (let k = 0; k < nz; k += bs) for (let j = 0; j < ny; j += bs) for (let i = 0; i < nx; i += bs) {
    const d = f(lo[0] + (i + 1.5) * h, lo[1] + (j + 1.5) * h, lo[2] + (k + 1.5) * h), far = abs(d) > R; if (far && d > 0) continue
    for (let c = k; c < min(nz, k + bs); c++) for (let b = j; b < min(ny, j + bs); b++) for (let a = i, q = i + nx * (b + ny * c); a < min(nx, i + bs); a++, q++) g[q] = far ? -1 : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h)
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], Lc = [], I = [], sx = 1, sy = nx, sz = nx * ny, off = [0, sx, sy, sx + sy, sz, sz + sx, sz + sy, sz + sy + sx]
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = i + nx * (j + ny * k); let mk = 0; for (let e = 0; e < 8; e++) if (g[q + off[e]] < 0) mk |= 1 << e
    if (!mk || mk === 255) continue
    let n = 0, x = 0, y = 0, z = 0
    for (const [a, b] of EDGE) { const A = g[q + off[a]], Bv = g[q + off[b]]; if (A < 0 === Bv < 0) continue; const t = A / (A - Bv); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); n++ }
    x = lo[0] + (i + x / n) * h; y = lo[1] + (j + y / n) * h; z = lo[2] + (k + z / n) * h
    const e = h * .5, d1 = f(x + e, y - e, z - e), d2 = f(x - e, y - e, z + e), d3 = f(x - e, y + e, z - e), d4 = f(x + e, y + e, z + e)
    id[q] = P.length / 3; P.push(...tp(x, y, z)); N.push(...norm(tn(d1 - d2 - d3 + d4, -d1 - d2 + d3 + d4, -d1 + d2 - d3 + d4))); if (loc) { const l = loc(x, y, z); Lc.push(l[0], l[1], l[2]) } else Lc.push(x, y, z)
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const q = i + nx * (j + ny * k), a = g[q] < 0
    if (a !== g[q + sx] < 0) quad(q, q - sy, q - sy - sz, q - sz); if (a !== g[q + sy] < 0) quad(q, q - sx, q - sx - sz, q - sz); if (a !== g[q + sz] < 0) quad(q, q - sx, q - sx - sy, q - sy)
  }
  function quad(a, b, c, d) { a = id[a]; b = id[b]; c = id[c]; d = id[d]; if (a < 0 || b < 0 || c < 0 || d < 0) return; I.push(a, b, c, a, c, d) }
  return P.length ? addMesh(P, N, Lc, I, m, o) : null
}

// ---- views and rasteriser ----
export function view(eye, target, o) { const Z = norm(sub(target, eye)), X = norm(cross([0, 1, 0], Z).some(v => abs(v) > 1e-3) ? cross([0, 1, 0], Z) : [1, 0, 0]), Y = cross(Z, X); return { e: eye, X, Y, Z, ...o } }
export const target = (w, h, full) => ({ w, h, z: new Float32Array(w * h).fill(-1e9), ...(full ? { m: new Uint16Array(w * h), o: new Uint16Array(w * h), n: new Float32Array(w * h * 3), l: new Float32Array(w * h * 3) } : {}) })
let SX = new Float32Array(1 << 16), SY = new Float32Array(1 << 16), SZ = new Float32Array(1 << 16)
export function raster(V, G, o = {}) {
  const { e, X, Y, Z, f, cx, cy, ortho } = V, { w, h, z: D } = G, full = !!G.m, my = o.mirror ? -o.mirror : 1, near = o.near || .3
  for (const g of MESH) {
    if (o.skip?.(g)) continue
    const { P, N, L, I, cut } = g, nv = P.length / 3
    if (nv > SX.length) { SX = new Float32Array(nv * 2); SY = new Float32Array(nv * 2); SZ = new Float32Array(nv * 2) }
    let any = false
    for (let i = 0, q = 0; i < nv; i++, q += 3) {
      const x = P[q] - e[0], y = P[q + 1] * my - e[1], z = P[q + 2] - e[2], a = x * X[0] + y * X[1] + z * X[2], b = x * Y[0] + y * Y[1] + z * Y[2], c = x * Z[0] + y * Z[1] + z * Z[2]
      if (ortho) { SX[i] = cx + a * f; SY[i] = cy - b * f; SZ[i] = -c } else if (c < near) SZ[i] = -1; else { const k = 1 / c; SX[i] = cx + a * f * k; SY[i] = cy - b * f * k; SZ[i] = k }
      if (!any && (ortho || c >= near) && SX[i] > -400 && SX[i] < w + 400) any = true
    }
    if (!any && nv > 60) continue
    for (let t = 0; t < I.length; t += 3) {
      let a = I[t], b = I[t + 1], c = I[t + 2]; if (!ortho && (SZ[a] < 0 || SZ[b] < 0 || SZ[c] < 0)) continue
      const ax = SX[a], ay = SY[a]; let ar = (SX[b] - ax) * (SY[c] - ay) - (SY[b] - ay) * (SX[c] - ax); if (ar === 0) continue
      if (ar < 0) { const s = b; b = c; c = s; ar = -ar }
      const bx = SX[b], by = SY[b], dx = SX[c], dy = SY[c], x0 = max(0, Math.ceil(min(ax, bx, dx) - .5)), x1 = min(w - 1, floor(max(ax, bx, dx) - .5)), y0 = max(0, Math.ceil(min(ay, by, dy) - .5)), y1 = min(h - 1, floor(max(ay, by, dy) - .5))
      if (x0 > x1 || y0 > y1) continue
      const inv = 1 / ar, za = SZ[a] * inv, zb = SZ[b] * inv, zc = SZ[c] * inv, A0 = by - dy, B0 = dx - bx, A1 = dy - ay, B1 = ax - dx, A2 = ay - by, B2 = bx - ax
      const px = x0 + .5, py = y0 + .5; let r0 = (dx - bx) * (py - by) - (dy - by) * (px - bx), r1 = (ax - dx) * (py - dy) - (ay - dy) * (px - dx), r2 = (bx - ax) * (py - ay) - (by - ay) * (px - ax)
      for (let y = y0; y <= y1; y++, r0 += B0, r1 += B1, r2 += B2) {
        let w0 = r0, w1 = r1, w2 = r2, q = y * w + x0
        for (let x = x0; x <= x1; x++, q++, w0 += A0, w1 += A1, w2 += A2) {
          if (w0 < 0 || w1 < 0 || w2 < 0) continue
          const iz = w0 * za + w1 * zb + w2 * zc; if (iz <= D[q]) continue
          if (full || cut) {
            const k = ortho ? inv : 1 / iz, k0 = w0 * (ortho ? k : za * k), k1 = w1 * (ortho ? k : zb * k), k2 = w2 * (ortho ? k : zc * k), A = a * 3, B = b * 3, C = c * 3, l0 = L[A] * k0 + L[B] * k1 + L[C] * k2, l1 = L[A + 1] * k0 + L[B + 1] * k1 + L[C + 1] * k2, l2 = L[A + 2] * k0 + L[B + 2] * k1 + L[C + 2] * k2
            if (cut && !cut(l0, l1, l2)) continue
            if (full) { const s = q * 3; G.l[s] = l0; G.l[s + 1] = l1; G.l[s + 2] = l2; G.n[s] = N[A] * k0 + N[B] * k1 + N[C] * k2; G.n[s + 1] = N[A + 1] * k0 + N[B + 1] * k1 + N[C + 1] * k2; G.n[s + 2] = N[A + 2] * k0 + N[B + 2] * k1 + N[C + 2] * k2; G.m[q] = g.mat; G.o[q] = g.obj }
          }
          D[q] = iz
        }
      }
    }
  }
  return G
}
// Ambient occlusion from the depth buffer, half resolution.
export function occlude(V, G, rad = .45, strength = 1.3) {
  const w = G.w >> 1, h = G.h >> 1, A = new Float32Array(w * h).fill(1), r = rng(5), J = Array.from({ length: 64 }, () => [r() * 6.283, r()]), { X, Y, Z, f } = V
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = (y * 2) * G.w + x * 2; if (!G.m[q]) continue
    const z = 1 / G.z[q], s = q * 3; let nx = G.n[s], ny = G.n[s + 1], nz = G.n[s + 2]; let a = nx * X[0] + ny * X[1] + nz * X[2], b = nx * Y[0] + ny * Y[1] + nz * Y[2], c = nx * Z[0] + ny * Z[1] + nz * Z[2]
    const vx = (x * 2 - V.cx) / f, vy = -(y * 2 - V.cy) / f; if (a * vx + b * vy + c > 0) { a = -a; b = -b; c = -c }
    const pr = clamp(rad * f / z, 3, 160), j = J[(x & 7) + (y & 7) * 8]; let o = 0
    for (let i = 0; i < 9; i++) { const t = j[0] + i * 2.4, k = pr * sqrt((i + j[1]) / 9), sx = floor(x * 2 + cos(t) * k), sy = floor(y * 2 + sin(t) * k); if (sx < 0 || sy < 0 || sx >= G.w || sy >= G.h) continue; const iz = G.z[sy * G.w + sx]; if (iz <= 0) continue; const zz = 1 / iz, dx = (sx - V.cx) / f * zz - vx * z, dy = -(sy - V.cy) / f * zz - vy * z, dz = zz - z, l = sqrt(dx * dx + dy * dy + dz * dz) + 1e-5; o += max(0, (dx * a + dy * b + dz * c) / l - .12) * (l < rad ? 1 : max(0, 1 - (l - rad) / rad)) }
    A[y * w + x] = clamp(1 - o / 9 * strength * 2)
  }
  const B = new Float32Array(A); for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { let s = 0; for (let j = -2; j <= 1; j++) for (let i = -2; i <= 1; i++) s += A[(y + j) * w + x + i]; B[y * w + x] = s / 16 }
  return { w, h, a: B }
}
// Light views. Directional and cone lights carry a depth map for shadows.
export function shadowed(l, size = 2048) { l.map = raster(l.V, target(size, size), { skip: g => g.noshadow || (l.skip && l.skip(g)), near: l.near || .1 }); return l }
export function lit(l, x, y, z) {
  const V = l.V, G = l.map, dx = x - V.e[0], dy = y - V.e[1], dz = z - V.e[2], a = dx * V.X[0] + dy * V.X[1] + dz * V.X[2], b = dx * V.Y[0] + dy * V.Y[1] + dz * V.Y[2], c = dx * V.Z[0] + dy * V.Z[1] + dz * V.Z[2]
  let u, v, d; if (V.ortho) { u = V.cx + a * V.f; v = V.cy - b * V.f; d = -c + l.bias } else { if (c < .05) return l.back ?? 0; u = V.cx + a * V.f / c; v = V.cy - b * V.f / c; d = 1 / (c - l.bias) }
  const i = floor(u - .5), j = floor(v - .5); if (i < 0 || j < 0 || i >= G.w - 1 || j >= G.h - 1) return l.next ? lit(l.next, x, y, z) : l.out ?? 1
  const q = j * G.w + i, fu = u - .5 - i, fv = v - .5 - j, z0 = G.z
  return lerp(lerp(z0[q] > d ? 0 : 1, z0[q + 1] > d ? 0 : 1, fu), lerp(z0[q + G.w] > d ? 0 : 1, z0[q + G.w + 1] > d ? 0 : 1, fu), fv)
}
let LIT = () => true
export const lampsLit = f => { LIT = f } // which glowing things are on, by id
export function shade(V, G, env, ao) {
  const { w, h } = G, C = new Float32Array(w * h * 3), { e, X, Y, Z, f, cx, cy } = V, my = env.mirror ? -1 / env.mirror : 1, vm = env.mirror ? -1 : 1
  const o = { r: 0, g: 0, b: 0, er: 0, eg: 0, eb: 0, gloss: 0, metal: 0, wet: 0, nx: 0, ny: 0, nz: 0, wrap: 0 }, out = [0, 0, 0], refl = env.refl
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = y * w + x, s = q * 3, m = G.m[q], u = (x + .5 - cx) / f, v = -(y + .5 - cy) / f
    let vx = X[0] * u + Y[0] * v + Z[0], vy = X[1] * u + Y[1] * v + Z[1], vz = X[2] * u + Y[2] * v + Z[2]
    if (!m) { env.sky(out, vx, vy * vm, vz, (x + .5) * W / w, (y + .5) * H / h); C[s] = out[0]; C[s + 1] = out[1]; C[s + 2] = out[2]; continue }
    const z = 1 / G.z[q], px = e[0] + vx * z, py = (e[1] + vy * z) * my, pz = e[2] + vz * z; vy *= vm
    let nx = G.n[s], ny = G.n[s + 1], nz = G.n[s + 2], l = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); if (nx * vx + ny * vy * 1 + nz * vz > 0 && !env.mirror) l = -l
    if (env.mirror) { const my2 = (e[1] * -1); if (nx * (px - e[0]) + ny * (py - my2) + nz * (pz - e[2]) > 0) l = -abs(l) }
    o.nx = nx * l; o.ny = ny * l; o.nz = nz * l; o.r = o.g = o.b = o.er = o.eg = o.eb = o.gloss = o.metal = o.wet = o.wrap = 0
    o.id = o.glass = 0; MATS[m].f(o, G.l[s], G.l[s + 1], G.l[s + 2], px, py, pz); if (o.id && !LIT(o.id)) { o.er = o.eg = o.eb = 0; if (o.glass) { o.er = .1 * o.glass; o.eg = .17 * o.glass; o.eb = .3 * o.glass } }
    nx = o.nx; ny = o.ny; nz = o.nz
    const a = ao ? ao.a[min(ao.h - 1, y >> 1) * ao.w + min(ao.w - 1, x >> 1)] : .85
    env.amb(out, nx, ny, nz, px, py, pz, a); let R = out[0] * a, Gg = out[1] * a, B = out[2] * a, sr = 0, sg = 0, sb = 0
    const vl = 1 / sqrt(vx * vx + vy * vy + vz * vz)
    for (const L of env.lights) {
      let lx, ly, lz, k
      if (L.dir) { lx = -L.dir[0]; ly = -L.dir[1]; lz = -L.dir[2]; k = 1 } else { lx = L.p[0] - px; ly = L.p[1] - py; lz = L.p[2] - pz; const d2 = lx * lx + ly * ly + lz * lz; if (d2 > L.reach * L.reach) continue; const d = 1 / sqrt(d2 + 1e-6); lx *= d; ly *= d; lz *= d; k = L.r2 / (d2 + L.r2) * (1 - d2 / (L.reach * L.reach)); if (L.cone) { const cc = -(lx * L.cone[0] + ly * L.cone[1] + lz * L.cone[2]); k *= smooth(L.c0, L.c1, cc) } }
      let nl = nx * lx + ny * ly + nz * lz; const wr = L.wrap || 0; nl = (nl + wr) / (1 + wr); if (nl <= 0 || k <= .001) continue
      if (L.map) { k *= lit(L, px + nx * .02, py + ny * .02, pz + nz * .02); if (k <= 0) continue }
      if (L.only && !L.only(px, py, pz)) continue
      R += L.c[0] * nl * k; Gg += L.c[1] * nl * k; B += L.c[2] * nl * k
      if (o.gloss) { let hx = lx - vx * vl, hy = ly - vy * vl, hz = lz - vz * vl; const hl = 1 / sqrt(hx * hx + hy * hy + hz * hz), hd = max(0, (hx * nx + hy * ny + hz * nz) * hl), sp = hd ** 28 * o.gloss * k; sr += L.c[0] * sp; sg += L.c[1] * sp; sb += L.c[2] * sp }
    }
    R = o.r * R + o.er + sr; Gg = o.g * Gg + o.eg + sg; B = o.b * B + o.eb + sb
    if (o.metal && env.env) { const d = 2 * (vx * nx + vy * ny + vz * nz) * vl; env.env(out, vx * vl - d * nx, vy * vl - d * ny, vz * vl - d * nz, px, py, pz); const F = o.metal; R = R * (1 - F * .6) + out[0] * F; Gg = Gg * (1 - F * .6) + out[1] * F; B = B * (1 - F * .6) + out[2] * F }
    if (o.wet && refl) {
      const sc = refl.w / w, n = 7; let rr = 0, rg = 0, rb = 0, ws = 0; const n1 = N1(px * 1.7, pz * 3.1), n2 = N2(px * 6, pz * 11), sp = env.streak * h / z
      for (let i = 0; i < n; i++) { const t = (i / (n - 1) - .5) * 2, xx = clamp(floor((x + (n1 * 5 + n2 * 3) * h / 1350 * 2.2) * sc), 0, refl.w - 1), yy = clamp(floor((y + t * sp + n2 * 5) * sc), 0, refl.h - 1), k = (yy * refl.w + xx) * 3, W1 = 1.2 - abs(t); rr += refl.c[k] * W1; rg += refl.c[k + 1] * W1; rb += refl.c[k + 2] * W1; ws += W1 }
      const F = o.wet; R = R * (1 - F * .55) + rr / ws * F; Gg = Gg * (1 - F * .55) + rg / ws * F; B = B * (1 - F * .55) + rb / ws * F
    }
    if (env.fog) { env.fog(out, z, px, py, pz); const k = env.fogk; R = lerp(R, out[0], k); Gg = lerp(Gg, out[1], k); B = lerp(B, out[2], k) }
    if (!(R + Gg + B >= 0)) { R = s ? C[s - 3] : 0; Gg = s ? C[s - 2] : 0; B = s ? C[s - 1] : 0 }
    C[s] = R; C[s + 1] = Gg; C[s + 2] = B
  }
  return { w, h, c: C }
}
export const project = (V, x, y, z) => { const d = [x - V.e[0], y - V.e[1], z - V.e[2]], c = dot(d, V.Z); return [(V.cx + dot(d, V.X) * V.f / c) / SCALE, (V.cy - dot(d, V.Y) * V.f / c) / SCALE, V.f / c / SCALE] }

// ---- textures drawn with the 2D canvas, sampled in linear light ----
export function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); draw(g, w, h); const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h * 4); for (let i = 0; i < d.length; i += 4) { L[i] = s2l(d[i] / 255); L[i + 1] = s2l(d[i + 1] / 255); L[i + 2] = s2l(d[i + 2] / 255); L[i + 3] = d[i + 3] / 255 }
  const o = [0, 0, 0, 0]; o.w = w; return (u, v) => { const x = clamp(u, 0, .9999) * (w - 1), y = clamp(v, 0, .9999) * (h - 1), i = floor(x), j = floor(y), a = x - i, b = y - j, p = (j * w + i) * 4, q = min(p + 4, L.length - 4), r = min(p + w * 4, L.length - 4), s = min(r + 4, L.length - 4); for (let k = 0; k < 4; k++) o[k] = (L[p + k] * (1 - a) + L[q + k] * a) * (1 - b) + (L[r + k] * (1 - a) + L[s + k] * a) * b; return o }
}
export const texMat = (t, k = 1, e = 0, o) => mat((q, u, v) => { const c = t(u, 1 - v); q.r = c[0] * k; q.g = c[1] * k; q.b = c[2] * k; q.er = c[0] * e; q.eg = c[1] * e; q.eb = c[2] * e }, o)
// ===== Brushwork: repaints a finished colour study with directional, loaded strokes. =====
export const toLab = (r, g, b) => { r = s2l(r); g = s2l(g); b = s2l(b); const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s] }
export const fromLab = (L, a, b) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [clamp(l2s(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s)), clamp(l2s(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s)), clamp(l2s(-.0041960863 * l - .7034186147 * m + 1.707614701 * s))] }
export function blur3(C, w, h, r) { // two box passes, three channels
  const A = new Float32Array(C), B = new Float32Array(C.length)
  for (let p = 0; p < 2; p++) for (const [S, D, n, m, a, b] of [[A, B, h, w, w * 3, 3], [B, A, w, h, 3, w * 3]]) for (let j = 0; j < n; j++) for (let c = 0; c < 3; c++) { let s = 0; const o = j * a + c; for (let i = -r; i <= r; i++) s += S[o + clamp(i, 0, m - 1) * b]; const k = 1 / (2 * r + 1); for (let i = 0; i < m; i++) { D[o + i * b] = s * k; s += S[o + min(m - 1, i + r + 1) * b] - S[o + max(0, i - r) * b] } }
  return A
}
// Direction field, doubled angles: follows form (across the surface normal) and strong tonal edges. Quarter resolution.
export function flow(REF, G, o) {
  const w = RW >> 2, h = RH >> 2, U = new Float32Array(w * h * 3), lum = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((y * 4 + 2) * RW + x * 4 + 2) * 3; lum[y * w + x] = REF[s] * .3 + REF[s + 1] * .55 + REF[s + 2] * .15 }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, q = (y * 4 + 2) * RW + x * 4 + 2, gx = lum[i + 1] - lum[i - 1] + .5 * (lum[i + w + 1] - lum[i + w - 1] + lum[i - w + 1] - lum[i - w - 1]), gy = lum[i + w] - lum[i - w] + .5 * (lum[i + w + 1] - lum[i - w + 1] + lum[i + w - 1] - lum[i - w - 1]), g2 = gx * gx + gy * gy, k = min(1, g2 * 40) / (g2 + 1e-9)
    let a = -(gx * gx - gy * gy) * k * 1.4, b = -(2 * gx * gy) * k * 1.4
    if (G.m[q]) { const nx = G.n[q * 3], ny = -G.n[q * 3 + 1], n2 = nx * nx + ny * ny, t = smooth(.02, .3, n2) * .8 / (n2 + 1e-6); a -= (nx * nx - ny * ny) * t; b -= 2 * nx * ny * t }
    const e = o.dir?.(x * 4 / SCALE, y * 4 / SCALE, G.m[q] ? 1 / G.z[q] : 0, G.o[q]); if (e) { a += cos(2 * e[0]) * e[1]; b += sin(2 * e[0]) * e[1] }
    U[i * 3] = a; U[i * 3 + 1] = b
  }
  const S = blur3(U, w, h, o.smooth || 2); return (x, y) => { const i = (clamp(y >> 2, 0, h - 1) * w + clamp(x >> 2, 0, w - 1)) * 3; return atan2(S[i + 1], S[i]) / 2 }
}
export const TEXW = 512, TEXH = 64
export const BR = (() => { const r = rng(91), t = new Float32Array(TEXW * TEXH), n = noise2(5); for (let v = 0; v < TEXH; v++) { const b = r(); for (let u = 0; u < TEXW; u++) t[v * TEXW + u] = clamp(.5 + .55 * (b - .5) + .5 * n(u * .035 + 40, v * .85) + .25 * n(u * .12, v * 1.7 + 90)) } return t })()
// Bend the whole study gently before painting, so nothing is ruler-straight.
export function sway(G, C, dx) {
  const n = RW * RH, G2 = { w: RW, h: RH, z: new Float32Array(n), m: new Uint16Array(n), o: new Uint16Array(n), n: new Float32Array(n * 3) }, C2 = new Float32Array(n * 3)
  for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) { const [a, b] = dx(x / RW, y / RH), X = clamp(x + a, 0, RW - 1) | 0, Y = clamp(y + b, 0, RH - 1) | 0, q = y * RW + x, k = Y * RW + X; G2.z[q] = G.z[k]; G2.m[q] = G.m[k]; G2.o[q] = G.o[k]; for (let i = 0; i < 3; i++) { G2.n[q * 3 + i] = G.n[k * 3 + i]; C2[q * 3 + i] = C[k * 3 + i] } }
  return [G2, C2]
}
