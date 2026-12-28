// The bake's own stage: solid forms, distance-field cloth and a small software rasteriser.
// Carried over from the approved concept so the live diner is built from the very same shapes.
const W = 1600, H = 900, SCALE = 1.5
// Seeded randomness, so a picture is the same every time.
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
// Smooth 2D value noise, about -1 to 1.
function noise2(seed) {
  const p = new Float32Array(65536), r = rng(seed); for (let i = 0; i < 65536; i++) p[i] = r() * 2 - 1
  const at = (x, y) => p[(x & 255) + (y & 255) * 256], s = t => t * t * (3 - 2 * t)
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j); return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v) }
}
// ===== A small painter's stage: solid forms, light with cast shadows, then brushwork over the top. =====
const RW = W * SCALE, RH = H * SCALE
const { sin, cos, sqrt, abs, min, max, PI, floor, exp, hypot, atan2 } = Math
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = a => hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
const mixv = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], along = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k]
const s2l = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, l2s = v => v <= .0031308 ? max(0, v) * 12.92 : 1.055 * v ** (1 / 2.4) - .055
const hex = h => [1, 3, 5].map(i => s2l(parseInt(h.slice(i, i + 2), 16) / 255))
const col = c => typeof c === 'string' ? hex(c) : c
const N1 = noise2(11), N2 = noise2(77), fbm = (x, y) => N1(x, y) * .6 + N2(x * 2.1, y * 2.1) * .3 + N1(x * 4.3, y * 4.3) * .15

// ---- transform stack: columns x, y, z and origin ----
let T = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
const tp = (x, y, z) => [T[0] * x + T[3] * y + T[6] * z + T[9], T[1] * x + T[4] * y + T[7] * z + T[10], T[2] * x + T[5] * y + T[8] * z + T[11]]
const tn = (x, y, z) => [T[0] * x + T[3] * y + T[6] * z, T[1] * x + T[4] * y + T[7] * z, T[2] * x + T[5] * y + T[8] * z]
function frame(X, Y, Z, O, fn) { const S = T, a = tn(...X), b = tn(...Y), c = tn(...Z), o = tp(...O); T = [...a, ...b, ...c, ...o]; const r = fn(); T = S; return r }
const at = (x, y, z, yaw, fn, s = 1) => frame([cos(yaw) * s, 0, -sin(yaw) * s], [0, s, 0], [sin(yaw) * s, 0, cos(yaw) * s], [x, y, z], fn)

// ---- meshes ----
const MESH = [], MATS = [null], INFO = [{ size: 1, line: 0, fine: 0 }]
let OBJ = 0
const obj = (size = 1, line = .5, fine = .5) => { INFO.push({ size, line, fine }); return OBJ = INFO.length - 1 }
const mat = (f, o = {}) => { MATS.push({ f, ...o }); return MATS.length - 1 }
const flat = (c, o = {}) => { const [r, g, b] = col(c), v = o.vary ?? .1; return mat((q, x, y, z) => { const k = 1 + v * N1(x * 7 + z * 5, y * 7 + z * 3); q.r = r * k; q.g = g * k; q.b = b * k; if (o.gloss) q.gloss = o.gloss; if (o.metal) q.metal = o.metal }, o) }
const glow = (c, k = 1) => { const [r, g, b] = col(c); return mat(q => { q.er = r * k; q.eg = g * k; q.eb = b * k }) }
function addMesh(P, N, L, I, m, o = {}) { const g = { P: P instanceof Float32Array ? P : new Float32Array(P), N: N instanceof Float32Array ? N : new Float32Array(N), L: L instanceof Float32Array ? L : new Float32Array(L), I: I instanceof Uint32Array ? I : new Uint32Array(I), mat: m, obj: OBJ, ...o }; MESH.push(g); return g }
// Flat patch from corner a along u and v, split into nu x nv. Local coordinates run 0..1 unless scaled.
function patch(a, u, v, m, o = {}) {
  const nu = o.nu || 1, nv = o.nv || 1, P = [], N = [], L = [], I = [], n = norm(cross(tn(...u), tn(...v))), su = o.su ?? 1, sv = o.sv ?? 1
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const s = i / nu, t = j / nv; P.push(...tp(a[0] + u[0] * s + v[0] * t, a[1] + u[1] * s + v[1] * t, a[2] + u[2] * s + v[2] * t)); N.push(...n); L.push(s * su, t * sv, o.w || 0) }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; I.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1) }
  return addMesh(P, N, L, I, m, o)
}
function box(cx, cy, cz, sx, sy, sz, m, o = {}) {
  const P = [], N = [], L = [], I = [], hx = sx / 2, hy = sy / 2, hz = sz / 2
  for (const [n, u, v] of [[[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, 1, 0]]]) {
    const b = P.length / 3, w = norm(tn(...n))
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = [0, 1, 2].map(i => (n[i] + u[i] * s + v[i] * t)); P.push(...tp(cx + q[0] * hx, cy + q[1] * hy, cz + q[2] * hz)); N.push(...w); L.push(q[0] * hx, q[1] * hy, q[2] * hz) }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }
  return addMesh(P, N, L, I, m, o)
}
// Turned form about the y axis from a profile of [radius, height].
function lathe(cx, cy, cz, prof, m, o = {}) {
  const seg = o.seg || 18, P = [], N = [], L = [], I = [], ex = o.ex || 1, ez = o.ez || 1, a0 = o.a0 || 0, a1 = o.a1 ?? 2 * PI
  let v = 0
  for (let j = 0; j < prof.length; j++) {
    const p = prof[max(0, j - 1)], q = prof[min(prof.length - 1, j + 1)], dr = q[0] - p[0], dy = q[1] - p[1]
    if (j) v += hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1])
    for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg; P.push(...tp(cx + cos(a) * prof[j][0] * ex, cy + prof[j][1], cz + sin(a) * prof[j][0] * ez)); N.push(...norm(tn(cos(a) * dy, -dr, sin(a) * dy))); L.push(a, prof[j][1], v) }
  }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) { const k = j * (seg + 1) + i; I.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1) }
  return addMesh(P, N, L, I, m, { cut: o.cut })
}
const ball = (x, y, z, r, m, ry = r) => lathe(x, y, z, Array.from({ length: 9 }, (_, i) => [sin(i / 8 * PI) * r + 1e-4, -cos(i / 8 * PI) * ry]), m, { seg: 12 })
const disc = (x, y, z, r, m, o) => lathe(x, y, z, [[r, 0], [1e-4, 0]], m, { seg: 24, ...o })
const cyl = (x, y0, z, r, y1, m, o) => lathe(x, 0, z, [[1e-4, y1], [r, y1], [r, y1], [r, y0], [r, y0], [1e-4, y0]], m, o)
// Round bar through points; r may be a function of 0..1.
function tube(pts, r, m, o = {}) {
  const seg = o.seg || 6, P = [], N = [], L = [], I = [], n = pts.length; let ref = [0, 1, 0]
  for (let j = 0; j < n; j++) {
    const d = norm(sub(pts[min(n - 1, j + 1)], pts[max(0, j - 1)])); if (abs(dot(d, ref)) > .95) ref = [1, 0, .1]
    const a = norm(cross(d, ref)), b = cross(a, d), rr = typeof r === 'function' ? r(j / (n - 1)) : r
    for (let i = 0; i <= seg; i++) { const q = i / seg * 2 * PI, k = [0, 1, 2].map(e => a[e] * cos(q) + b[e] * sin(q)); P.push(...tp(...along(pts[j], k, rr))); N.push(...norm(tn(...k))); L.push(q, j / (n - 1), 0) }
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const k = j * (seg + 1) + i; I.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1) }
  return addMesh(P, N, L, I, m, o)
}
const ring = (c, r, w, m, axis = 'x', a0 = 0, a1 = 2 * PI, n = 28) => tube(Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return axis === 'x' ? [c[0], c[1] + sin(a) * r, c[2] + cos(a) * r] : axis === 'z' ? [c[0] + cos(a) * r, c[1] + sin(a) * r, c[2]] : [c[0] + cos(a) * r, c[1], c[2] + sin(a) * r] }), w, m)

// ---- soft forms: distance functions meshed with surface nets ----
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25 }
const smax = (a, b, k) => -smin(-a, -b, k)
function rc(a, b, r1, r2) { // tapered limb
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz + 1e-9, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, sg = Math.sign(rr)
  return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = px * bx + py * by + pz * bz, u = t - l2, qx = px * l2 - bx * t, qy = py * l2 - by * t, qz = pz * l2 - bz * t, x2 = qx * qx + qy * qy + qz * qz, y2 = t * t * l2, z2 = u * u * l2, k = sg * rr * rr * x2; if (Math.sign(u) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2; if (Math.sign(t) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1; return (sqrt(x2 * a2 * il2) + t * rr) * il2 - r1 }
}
const ident = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
function ell(c, r, F = ident) { const [X, Y, Z] = F, [a, b, d] = r; return (x, y, z) => { const px = x - c[0], py = y - c[1], pz = z - c[2], u = (px * X[0] + py * X[1] + pz * X[2]) / a, v = (px * Y[0] + py * Y[1] + pz * Y[2]) / b, w = (px * Z[0] + py * Z[1] + pz * Z[2]) / d, k0 = sqrt(u * u + v * v + w * w), k1 = sqrt(u * u / a / a + v * v / b / b + w * w / d / d); return k1 < 1e-6 ? -min(a, b, d) : k0 * (k0 - 1) / k1 } }
function rbox(c, h, r, F = ident) { const [X, Y, Z] = F; return (x, y, z) => { const px = x - c[0], py = y - c[1], pz = z - c[2], u = abs(px * X[0] + py * X[1] + pz * X[2]) - h[0] + r, v = abs(px * Y[0] + py * Y[1] + pz * Y[2]) - h[1] + r, w = abs(px * Z[0] + py * Z[1] + pz * Z[2]) - h[2] + r; return hypot(max(u, 0), max(v, 0), max(w, 0)) + min(max(u, v, w), 0) - r } }
// Cloth hanging between two centres with elliptical sections and folds that deepen toward the hem.
function loft(A, B, r0, r1, X, folds = 0, amp = 0, ph = 0, bow = 0) {
  const d = sub(B, A), L = len(d), D = mul(d, 1 / L), Xn = norm(sub(X, mul(D, dot(X, D)))), Z = cross(Xn, D)
  return (x, y, z) => { const px = x - A[0], py = y - A[1], pz = z - A[2], s = px * D[0] + py * D[1] + pz * D[2], t = clamp(s / L), u = px * Xn[0] + py * Xn[1] + pz * Xn[2], w = px * Z[0] + py * Z[1] + pz * Z[2], e = t + bow * t * (1 - t), rx = r0[0] + (r1[0] - r0[0]) * e, rz = r0[1] + (r1[1] - r0[1]) * e; let k = sqrt(u * u / rx / rx + w * w / rz / rz); let q = (k - 1) * min(rx, rz); if (folds) { const a = atan2(w / rz, u / rx); q += amp * t * (cos(a * folds + ph) + .5 * cos(a * (folds - 3) + ph * 2.3)) } return max(q, -s, s - L) }
}
const uni = (k, ...f) => { const n = f.length; return (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < n; i++) d = smin(d, f[i](x, y, z), k); return d } }
const NG = [], EDGE = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]]
function soft(f, lo, hi, h, m, loc, o) {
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
function view(eye, target, o) { const Z = norm(sub(target, eye)), X = norm(cross([0, 1, 0], Z).some(v => abs(v) > 1e-3) ? cross([0, 1, 0], Z) : [1, 0, 0]), Y = cross(Z, X); return { e: eye, X, Y, Z, ...o } }
const target = (w, h, full) => ({ w, h, z: new Float32Array(w * h).fill(-1e9), ...(full ? { m: new Uint16Array(w * h), o: new Uint16Array(w * h), n: new Float32Array(w * h * 3), l: new Float32Array(w * h * 3) } : {}) })
let SX = new Float32Array(1 << 16), SY = new Float32Array(1 << 16), SZ = new Float32Array(1 << 16)
function raster(V, G, o = {}) {
  const { e, X, Y, Z, f, cx, cy, ortho } = V, { w, h, z: D } = G, full = !!G.m, my = o.mirror ? -o.mirror : 1, near = o.near || .3
  for (const g of o.list || MESH) {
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
const project = (V, x, y, z) => { const d = [x - V.e[0], y - V.e[1], z - V.e[2]], c = dot(d, V.Z); return [(V.cx + dot(d, V.X) * V.f / c) / SCALE, (V.cy - dot(d, V.Y) * V.f / c) / SCALE, V.f / c / SCALE] }

// ---- textures drawn with the 2D canvas, sampled in linear light ----
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); draw(g, w, h); const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h * 4); for (let i = 0; i < d.length; i += 4) { L[i] = s2l(d[i] / 255); L[i + 1] = s2l(d[i + 1] / 255); L[i + 2] = s2l(d[i + 2] / 255); L[i + 3] = d[i + 3] / 255 }
  const o = [0, 0, 0, 0]; o.w = w; return (u, v) => { const x = clamp(u, 0, .9999) * (w - 1), y = clamp(v, 0, .9999) * (h - 1), i = floor(x), j = floor(y), a = x - i, b = y - j, p = (j * w + i) * 4, q = min(p + 4, L.length - 4), r = min(p + w * 4, L.length - 4), s = min(r + 4, L.length - 4); for (let k = 0; k < 4; k++) o[k] = (L[p + k] * (1 - a) + L[q + k] * a) * (1 - b) + (L[r + k] * (1 - a) + L[s + k] * a) * b; return o }
}
const texMat = (t, k = 1, e = 0, o) => mat((q, u, v) => { const c = t(u, 1 - v); q.r = c[0] * k; q.g = c[1] * k; q.b = c[2] * k; q.er = c[0] * e; q.eg = c[1] * e; q.eb = c[2] * e }, o)
// Everything meshed since the last call, taken off the stage.
const take = () => MESH.splice(0)
const cloth = (c, o = {}) => { const [r, g, b] = col(c), v = o.vary ?? .16; return mat((q, x, y, z) => { const k = 1 + v * N1(x * 9 + z * 6 + 3, y * 7 + z * 4); q.r = r * k; q.g = g * k; q.b = b * k; if (o.gloss) q.gloss = o.gloss }) }
export { cloth, floor, W, H, SCALE, RW, RH, rng, lerp, clamp, smooth, noise2, add, sub, mul, dot, cross, len, norm, mixv, along, s2l, l2s, hex, col, N1, N2, fbm, tp, tn, frame, at, MESH, MATS, INFO, obj, mat, flat, glow, addMesh, patch, box, lathe, ball, disc, cyl, tube, ring, smin, smax, rc, ident, ell, rbox, loft, uni, soft, view, target, raster, project, tex, texMat, take }
