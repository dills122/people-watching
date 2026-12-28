// The square as a real place, in metres. X goes right, Y up, Z away from us. The eye is 12.2 m up, in a gable on the
// near side, looking west-south-west, so mornings light it from the left and the sun goes down beyond the river.
// The painting, the light and the people all use these numbers.
export const HZ = 140, CAM = 12.2, FL = 1300, FACING = 241, LATITUDE = 51
export const M = y => (y - HZ) / CAM                                    // pixels to the metre on the ground at picture height y
export const pr = (X, Y, Z) => [800 + X * FL / Z, HZ + (CAM - Y) * FL / Z] // metres to picture (1600 x 900)
export const gnd = (x, y) => { const Z = FL * CAM / (y - HZ); return [(x - 800) * Z / FL, Z] }
const lerp = (a, b, t) => a + (b - a) * t
// The row of houses on the left runs along this line, 0 near to 1 far.
export const LP = t => [lerp(-15.4, -24.6, t), lerp(21.5, 79, t)], rowH = [10.8, 12.4, 10.2, 11.8, 10, 11.4]
// The town wall runs from the far right corner towards us.
export const WALL = { A: [25.6, 80], B: [40, 47], g0: 0.385, g1: 0.575, at: t => [lerp(25.6, 40, t), lerp(80, 47, t)] }
WALL.gm = (WALL.g0 + WALL.g1) / 2
export const HALL = { L: -11.6, R: 7.6, Z: 84, bays: Array.from({ length: 12 }, (_, i) => -10.8 + i * 1.6).filter(x => x <= -4.4 || x >= 1), belfry: [-4.2, 0.9, 83.4], door: [-1.65, 83.4] }
export const FOUNTAIN = [3, 40.6], TREE = [17.6, 28.4]
// Where the children have their slide when it freezes, and where the snowman stands.
export const SLIDE = [-1.5, 24.4], MAN = [13.4, 41.9]

// Stalls as they stand on market day: front left corner in the picture, width and depth in metres.
export const STALLS = {
  bread: { x: 560, y: 612, w: 4.4, d: 1.5 }, cloth: { x: 338, y: 556, w: 5.2, d: 1.6 }, fish: { x: 1086, y: 566, w: 4.6, d: 1.6 }, cheese: { x: 700, y: 470, w: 4, d: 1.4 },
  fruit: { x: 1068, y: 440, w: 3.6, d: 1.3 }, birds: { x: 560, y: 448, w: 3.6, d: 1.3 }, greens: { x: 196, y: 500, w: 3.4, d: 1.3 }, meat: { x: 436, y: 690, w: 3.6, d: 1.5 }
}
for (const s of Object.values(STALLS)) s.at = gnd(s.x, s.y)

// Everything solid, as triangles: x y z, normal, kind (1 building, 2 ground). `seen` is what the picture shows; `casts` throws shadows.
export function solids() {
  const seen = [], casts = []; let bare = 0 // casts up to here leave out the leaves
  const tri = (list, a, b, c, n, kind) => { for (const p of [a, b, c]) list.push(p[0], p[1], p[2], n[0], n[1], n[2], kind) }
  const norm = (a, b, c, up) => { const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l); const d = up ? n[0] * up[0] + n[1] * up[1] + n[2] * up[2] : 1; return d < 0 ? n.map(q => -q) : n }
  const poly = (pts, hint, { see = true, cast = true, kind = 1, n } = {}) => { n ??= norm(pts[0], pts[1], pts[2], hint); for (let i = 1; i < pts.length - 1; i++) { if (see) tri(seen, pts[0], pts[i], pts[i + 1], n, kind); if (cast) tri(casts, pts[0], pts[i], pts[i + 1], n, kind) } }
  const box = (x0, x1, y0, y1, z0, z1, o) => { poly([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], o); poly([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0], o); poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0], o); poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], o) }
  poly([[-400, 0, 15], [400, 0, 15], [400, 0, 400], [-400, 0, 400]], [0, 1, 0], { cast: false, kind: 2 })
  // A front wall with openings [from, to, height] along it (0 to 1), and a dark room behind each.
  const front = (P0, P1, outline, holes, top) => {
    const dx = P1[0] - P0[0], dz = P1[1] - P0[1], l = Math.hypot(dx, dz), n = [dz / l, 0, -dx / l], F = (u, y, in_ = 0) => [P0[0] + dx * u - n[0] * in_, y, P0[1] + dz * u - n[2] * in_]
    poly(outline.map(([u, y]) => F(u, y)), n, { see: false, n })
    const see = pts => poly(pts, n, { cast: false, n })
    see([[0.5, top], ...outline.filter(p => p[1] > top)].map(p => F(...p))); see([F(0, top), F(1, top), F(1, Math.max(top, outline[1][1])), F(0, Math.max(top, outline[1][1]))])
    let u = 0
    for (const [a, b, h] of holes) { see([F(u, 0), F(a, 0), F(a, top), F(u, top)]); see([F(a, h), F(b, h), F(b, top), F(a, top)]); see([F(a, 0, 2), F(b, 0, 2), F(b, h, 2), F(a, h, 2)]); u = b }
    see([F(u, 0), F(1, 0), F(1, top), F(u, top)])
  }
  const house = (P0, P1, h, back, du = 0.24) => {
    const Ye = h * 0.6, st = 5, wd = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), dw = 0.62 / wd, out = [[0, 0], [0, Ye]]
    for (let i = 0; i < st; i++) { const Y = lerp(Ye, h, (i + 1) / st); out.push([i / st * 0.44, Y], [(i + 1) / st * 0.44, Y]) }
    out.push([0.44, h + 0.35], [0.56, h + 0.35]); for (let i = st - 1; i >= 0; i--) { const Y = lerp(Ye, h, (i + 1) / st); out.push([1 - (i + 1) / st * 0.44, Y], [1 - i / st * 0.44, Y]) } out.push([1, Ye], [1, 0])
    front(P0, P1, out, [[du - dw, du + dw, 2.2]], 2.6)
    const A = [(P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2], q = (p, y, k) => [p[0] + back[0] * k, y, p[1] + back[1] * k], see = back[0] < 0
    for (const p of [P0, P1]) { poly([q(A, h - 0.4, 0), q(A, h - 0.4, 1), q(p, Ye, 1), q(p, Ye, 0)], [0, 1, 0], { see }); poly([q(p, 0, 0), q(p, 0, 1), q(p, Ye, 1), q(p, Ye, 0)], [p[0] - A[0], 0, p[1] - A[1]], { see: false }) }
  }
  for (let i = 0; i < 6; i++) house(LP(i / 6), LP((i + 1) / 6), rowH[i], [-9, 0], 0.2)
  for (const [a, b, h] of [[[-25.5, 82], [-19.2, 83], 11], [[-19, 83], [-13.6, 83.6], 9.6], [[10.6, 84], [15.6, 83.6], 10.4], [[15.7, 83.4], [20.4, 82.6], 9.2], [[20.5, 82.4], [25.5, 81], 10.6]]) house(a, b, h, [0, 9])
  { // cloth hall and belfry
    const { L, R, Z, bays, belfry: [bl, br, bz] } = HALL, u = x => (x - L) / (R - L)
    front([L, Z], [R, Z], [[0, 0], [0, 7.2], [1, 7.2], [1, 0]], bays.map(x => [u(x - 0.56), u(x + 0.56), 2.6]), 2.9)
    poly([[L, 6.9, Z], [R, 6.9, Z], [R - 0.8, 11.2, Z + 5], [L + 0.8, 11.2, Z + 5]], [0, 1, 0]); poly([[L, 6.9, Z + 10], [R, 6.9, Z + 10], [R - 0.8, 11.2, Z + 5], [L + 0.8, 11.2, Z + 5]], [0, 1, 0], { see: false })
    const k = x => (x - bl) / (br - bl), m = (bl + br) / 2; front([bl, bz], [br, bz], [[0, 0], [0, 14.5], [1, 14.5], [1, 0]], [[k(m - 1.1), k(m + 1.1), 3.4]], 3.8)
    box(bl, br, 0, 14.5, bz + 0.05, bz + 5, { see: false }); box(m - 1.5, m + 1.5, 14.5, 17, bz, bz + 3); for (const s of [-1, 1]) poly([[m - 1.7 * s, 17, bz], [m, 20.6, bz + 1.5], [m + 1.7 * s, 17, bz + 3 * (s > 0)]], [0, 0.3, -1])
  }
  { // church
    box(15.5, 22.5, 0, 18.5, 128, 135); poly([[16.2, 18.5, 128], [21.8, 18.5, 128], [19, 25.8, 131]], [0, 0.4, -1]); poly([[16.2, 18.5, 135], [16.2, 18.5, 128], [19, 25.8, 131]], [-1, 0.4, 0]); poly([[21.8, 18.5, 135], [21.8, 18.5, 128], [19, 25.8, 131]], [1, 0.4, 0])
    box(22, 38, 0, 9.8, 128, 142); poly([[22, 9.5, 128], [38, 9.5, 128], [37, 17.5, 135], [22, 17.5, 135]], [0, 1, -1])
  }
  { // town wall and gate
    const { A, B, g0, g1, gm } = WALL, dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz), n = [dz / l, 0, -dx / l], F = (t, y, k = 0) => [A[0] + dx * t - n[0] * k, y, A[1] + dz * t - n[2] * k]
    const q = (t0, t1, y0, y1, k = 0, o = {}) => poly([F(t0, y0, k), F(t1, y0, k), F(t1, y1, k), F(t0, y1, k)], n, { n, ...o })
    q(0, g0, 0, 4.8); q(g1, 1, 0, 4.8); q(0, g0, 0, 4.8, 1.4, { see: false }); q(g1, 1, 0, 4.8, 1.4, { see: false })
    q(g0, gm - 0.05, 0, 4.4); q(gm + 0.05, g1, 0, 4.4); q(g0, g1, 4.4, 6.5); poly([F(g0 - 0.01, 6.5), F(g1 + 0.01, 6.5), F(g1 - 0.03, 8.9, 2), F(g0 + 0.03, 8.9, 2)], [0, 1, 0])
    for (const t of [g0 - 0.015, g1 + 0.015]) { const c = F(t, 0), r = 1.7, a = i => i / 14 * Math.PI * 2, P = (i, y, k = 1) => [c[0] + Math.cos(a(i)) * r * k, y, c[2] + Math.sin(a(i)) * r * k]
      for (let i = 0; i < 14; i++) { poly([P(i, 0), P(i + 1, 0), P(i + 1, 7.6), P(i, 7.6)], [Math.cos(a(i + 0.5)), 0, Math.sin(a(i + 0.5))]); poly([P(i, 7.6, 1.16), P(i + 1, 7.6, 1.16), [c[0], 10.5, c[2]]], [Math.cos(a(i + 0.5)), 0.6, Math.sin(a(i + 0.5))]) } }
  }
  { // things that throw shadows but are painted as cut-outs
    const o = { see: false }, [fx, fz] = FOUNTAIN, ring = (r, y0, y1) => { for (let i = 0; i < 8; i++) { const p = k => [fx + Math.cos(k * Math.PI / 4 + 0.39) * r, fz + Math.sin(k * Math.PI / 4 + 0.39) * r], a = p(i), b = p(i + 1); poly([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], null, o); poly([[a[0], y1, a[1]], [b[0], y1, b[1]], [fx, y1, fz]], null, o) } }
    ring(2.5, 0, 0.2); ring(1.75, 0, 1); ring(0.3, 0.9, 3.4); ring(0.5, 2.6, 3.6); ring(0.12, 3.4, 5.2)
    const [tx, tz] = TREE; for (const [x, y, z, r, leaves] of [[0, 1.4, 0, 0.3], [0, 2.4, 0, 0.3], [-0.5, 3.6, 0, 0.28], [0.5, 3.8, 0, 0.28], [0, 4.6, 0, 1.7, 1], [-1.2, 4.2, 0.5, 1.2], [1.3, 4.4, -0.4, 1.3], [0.2, 5.6, 0.3, 1.2]]) { if (leaves) bare = casts.length / 7; for (let i = 0; i < 6; i++) for (let j = -2; j < 2; j++) { const p = (a, b) => { const t = a / 6 * 6.2832, e = b / 4 * Math.PI; return [tx + x + Math.cos(t) * Math.cos(e) * r, y + Math.sin(e) * r, tz + z + Math.sin(t) * Math.cos(e) * r] }; poly([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], null, { ...o, n: [0, 1, 0] }) } }
  }
  return { seen: new Float32Array(seen), casts: new Float32Array(casts), leafless: bare }
}
// A stall's table and awning, as shadow casters.
export function stallSolids(names) {
  const out = [], quad = (a, b, c, d) => { for (const p of [a, b, c, a, c, d]) out.push(...p, 0, 1, 0, 1) }
  for (const [n, out_] of names) { // how far the awning has been drawn forward, 0 to 1
    const { at: [x, z], w, d } = STALLS[n], x1 = x + w, z1 = z + d, zf = z1 + 0.1 - (d + 0.2) * out_, yf = 3.1 - 0.4 * out_
    quad([x - 0.2, yf, zf], [x1 + 0.2, yf, zf], [x1 + 0.2, 3.1, z1 + 0.1], [x - 0.2, 3.1, z1 + 0.1])
    quad([x, 0.86, z], [x1, 0.86, z], [x1, 0.86, z1], [x, 0.86, z1]); quad([x, 0, z], [x1, 0, z], [x1, 0.86, z], [x, 0.86, z]); quad([x, 0, z], [x, 0, z1], [x, 0.86, z1], [x, 0.86, z]); quad([x1, 0, z], [x1, 0, z1], [x1, 0.86, z1], [x1, 0.86, z])
  }
  return new Float32Array(out)
}
