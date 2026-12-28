// The floor as walkers know it: doors, stairs, things to walk round, and smooth lines from one place to another.
import { DOORS, END, EYE, H, KIOSK, SHOPS, STAIRS as ST, W, cam, clamp, lerp, smooth } from './view.js'

// How high the floor is. The stairs climb to the landing in front of doors 2 to 4.
export const height = (x, z) => Math.abs(x) < 9.7 && z > ST.z0 ? clamp((z - ST.z0) / (ST.z1 - ST.z0)) * ST.h : 0
// Places where people come and go. `gate` is the opening they pass through; past it the wall hides them.
const track = n => ({ kind: 'track', n, gate: n, x: DOORS[n - 1][0], z: 70, high: n > 1 && n < 5 })
export const shopDoor = i => SHOPS[i][0] + (SHOPS[i][1] - SHOPS[i][0]) * 5 / 12
const shop = (i, gate) => ({ kind: 'shop', i, gate, x: 18.5, z: shopDoor(i) })
export const PLACES = { 1: track(1), 2: track(2), 3: track(3), 4: track(4), 5: track(5), flowers: shop(0, 6), books: shop(1, 7), cafe: shop(2, 8), front: { kind: 'front' }, left: { kind: 'left' }, right: { kind: 'right' } }
// Out of the picture: under the gallery's rail, past the frame, or behind a wall.
export function hidden(x, z) {
  if (z < 13.1 || z > 70.4 || x > 19) return true
  const c = cam([x, height(x, z) + 0.9, z]); return c[0] < -0.35 * c[3] - 8 || c[0] > W + 0.35 * c[3] + 8 || c[1] > H + 40
}

// Where people stop to talk. Everybody else's way leads round these spots.
export const TALKERS = [[-0.4, 23.6], [4.6, 21.2], [7.6, 25.2], [1.6, 28.3], [6.4, 31.4], [11, 22.3], [-8.6, 25.4], [3.4, 36.6], [-1.2, 41], [8.6, 45.4], [-7.4, 48.6], [2.4, 51], [-11.4, 21.6], [10.4, 35.3], [-3.6, 20.6], [11.6, 51.4], [-6.4, 34.8], [6.2, 55], [-4.6, 54.4], [11.8, 19.2], [-5.6, 45.2], [5.2, 41.8]]
// Clear floor, where cases burst open and children lose their mothers.
export const OPEN = [[-3.4, 25.2], [4.2, 25.6], [6.8, 42.6], [-8.4, 42.4], [0.6, 47.4], [8.3, 33.4], [-1.2, 37.4], [-7.4, 29.2]]
// Where a family waits for somebody off a train, by track, in plain view.
export const MEET = [null, [-1, 47], [-0.4, 49], [4, 50.6], [7.6, 48.6], [9.4, 46.6]]
// Mr. Osei's and Mr. Blum's table, between two benches.
export const CHESSTABLE = [12.6, 37.9]
// What stands in the way: [x, z, radius]. The café's tables stand in two pairs, too close to pass between.
// Where the tree stands from the first week of December to the new year. The floor there is always left clear. extra: what else has to be walked round today.
export const TREE = [6.8, 42.6]; let extra = [], round = null
// Where people dance when the band plays, and where the band stands.
export const DANCE = [7.3, 25.5], BAND = [12.4, 30.9]
let stage = false
// While they play, dancers, listeners and band together stand right across from the open floor to the benches. Whoever would have to pass between them goes round the open side.
const ACROSS = [[5.6, 23.7], [14.6, 33.2]], left = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0
const beside = q => { const [a, b] = ACROSS, dx = b[0] - a[0], dz = b[1] - a[1], u = clamp(((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(q[0] - a[0] - dx * u, q[1] - a[1] - dz * u) < 3 }
const blocked = (p, q) => stage && !beside(p) && !beside(q) && left(p, q, ACROSS[0]) !== left(p, q, ACROSS[1]) && left(...ACROSS, p) !== left(...ACROSS, q)
export const walkRound = (list, plays = false) => { stage = plays; extra = list; round = ROUND.filter(q => !list.some(e => Math.hypot(q[0] - e[0], q[1] - e[1]) < e[2])) }
export const kept = ([x, z], more = 0) => extra.some(e => Math.hypot(x - e[0], z - e[1]) < e[2] + more)
// Is this a place where somebody on their way may stand still for a moment? Not on the stairs or in a door, not in a line, not where somebody else will be standing.
// standing: every spot that is spoken for, [x, z, radius] (see crowd.js). whose: a number of their own; of any two people a third may share a yard of floor.
export const standing = []
export const loiter = (x, z, whose) => z > 17.6 && z < 57.4 && Math.abs(x) < 12.9 && !(x < -9 && z > 25.6 && z < 56) && Math.hypot(x - KIOSK[0], z - KIOSK[1]) > 4.5 && !kept([x, z], 0.4) && (((Math.floor(x / 1.3) * 7919 + Math.floor(z / 1.3) * 104729) % 3 + 3) % 3) === whose % 3 && standing.every(q => Math.hypot(q[0] - x, q[1] - z) > q[2] + 0.22)
// A point on the way that fell inside such a spot is moved to its edge.
const off = p => { for (const [x, z, R] of extra) { const dx = p[0] - x, dz = p[1] - z, d = Math.hypot(dx, dz); if (d < R + 0.5) return [x + dx / (d || 1) * (R + 0.7), z + dz / (d || 1) * (R + 0.7)] } return p }
const ROUND = [[KIOSK[0], KIOSK[1], 4.0], [-10, 59.7, 0.6], [10, 59.7, 0.6], [-12.9, 20.6, 1.1], [12.2, 29.2, 1.0], [...CHESSTABLE, 1.25], ...TALKERS.map(q => [...q, 0.95])]
const BENCH = [31.5, 44.5, 57], BOX = [...BENCH.map(z => [13.7, 16.2, z - 3.1, z + 3.1]), [13.6, 18.6, 25.4, 29.1], [13.6, 18.6, 19.7, 23.1]]   // benches, with room for knees, and the tables of the café: nobody squeezes along the wall behind those

function around(a, b, r, deep = 0) {
  if (deep > 4) return []
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.5) return []
  const ux = dx / L, uz = dz / L; let best = null
  const test = (cx, cz, R, side) => { const s = (cx - a[0]) * ux + (cz - a[1]) * uz; if (s < 0.05 || s > L - 0.05) return; const o = (cx - a[0]) * -uz + (cz - a[1]) * ux; if (Math.abs(o) >= R || best && best.s < s) return
    if (Math.hypot(cx - b[0], cz - b[1]) < R - 0.35 || Math.hypot(cx - a[0], cz - a[1]) < R - 0.35) return
    const k = Math.abs(o) < 1.7 && side || (Math.abs(o) < 0.35 ? -1 : o > 0 ? -1 : 1), reach = R < 1 ? R + 0.15 + r() * 0.4 : R + 0.45 + r() * 0.85; best = { s, p: off([cx - uz * k * reach, cz + ux * k * reach]) } }
  for (const [x, z, R] of extra) test(x, z, R, stage && x === DANCE[0] ? Math.sign(-uz * (DANCE[0] - BAND[0]) + ux * (DANCE[1] - BAND[1])) || 1 : undefined); for (const [x, z, R] of round ?? ROUND) test(x, z, R)
  for (const [x0, x1, z0, z1] of BOX) { // a line crossing a bench goes round the nearer end, on the hall's side
    const t0 = (x0 - a[0]) / (dx || 1e-6), t1 = (x1 - a[0]) / (dx || 1e-6), u0 = (z0 - a[1]) / (dz || 1e-6), u1 = (z1 - a[1]) / (dz || 1e-6), lo = Math.max(Math.min(t0, t1), Math.min(u0, u1), 0), hi = Math.min(Math.max(t0, t1), Math.max(u0, u1), 1)
    const inA = a[0] > x0 && a[0] < x1 && a[1] > z0 && a[1] < z1, inB = b[0] > x0 && b[0] < x1 && b[1] > z0 && b[1] < z1
    if (lo < hi && !inA && !inB && (!best || lo * L < best.s)) { const zm = a[1] + dz * (lo + hi) / 2, end = Math.abs(zm - z0) < Math.abs(zm - z1) ? z0 - 0.3 : z1 + 0.3, side = x1 > 18 || Math.min(a[0], b[0]) < x0 && Math.max(a[0], b[0]) < x1 ? x0 - 0.3 - r() * 0.4 : (x0 + x1) / 2; best = { s: lo * L, p: [side, x1 > 18 ? (a[0] >= x0 === a[1] > b[1] ? z1 + 0.25 : z0 - 0.25) : side < x0 ? clamp(zm, z0, z1) : end] } }
  }
  if (!best) return []
  return [...around(a, best.p, r, deep + 1), best.p, ...around(best.p, b, r, deep + 1)]
}

// The lines at the ticket windows reach a third of the way across the hall. Whoever is only passing goes round their ends,
// and whoever joins or leaves one goes along the gap beside it.
const LINES = { z0: 27, z1: 54.6, x: -9.8 }, among = q => q[0] < LINES.x && q[1] > LINES.z0 && q[1] < LINES.z1
function past(a, b, r) {
  const A = among(a), B = among(b), x = LINES.x + 0.6 + r() * (A || B ? 1.7 : 5.5); if (A && B) return Math.abs(a[1] - b[1]) < 2.6 ? [] : [[x, a[1]], [x + 0.3, b[1]]]
  if (A) return b[0] < x && b[1] > LINES.z0 - 1 && b[1] < LINES.z1 + 1 ? [] : [[Math.max(x, Math.min(a[0] + 1, x + 1)), a[1] + (b[1] - a[1]) * 0.02]]
  if (B) return a[0] < x && a[1] > LINES.z0 - 1 && a[1] < LINES.z1 + 1 ? [] : [[x, b[1] + (a[1] - b[1]) * 0.02]]
  const out = []; for (const z of a[1] > b[1] ? [LINES.z1 + 0.6, LINES.z0 - 0.6] : [LINES.z0 - 0.6, LINES.z1 + 0.6]) { const u = (z - a[1]) / (b[1] - a[1] || 1e-6); if (u > 0.02 && u < 0.98 && a[0] + (b[0] - a[0]) * u < x) out.push([x + r() * 0.5, z + (r() - 0.5) * 2]) } return out
}

// A smooth line through points, measured in effort: a metre of stairs counts for more than a metre of floor.
const STEP = 0.3
// Nobody sets off, or arrives, by way of a little loop: a start that curls back on itself within the first few metres is walked straight.
function unhook(p) { let s = 0, cut = 0; const g = Math.atan2(p[1][0] - p[0][0], p[1][1] - p[0][1]); for (let i = 1; i < p.length; i++) { s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (s > 2.8) break; const a = Math.atan2(p[i][0] - p[0][0], p[i][1] - p[0][1]) - g; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.05) cut = i } if (cut > 1) p.splice(1, cut - 1) }
export function line(points) {
  let p = points.filter((q, i) => !i || Math.hypot(q[0] - points[i - 1][0], q[1] - points[i - 1][1]) > 0.05); if (p.length < 2) p = [points[0], [points[0][0] + 0.05, points[0][1]]]
  for (let k = 0; k < 3 && p.length > 2; k++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]]; if (i) q.push([lerp(a[0], b[0], 0.25), lerp(a[1], b[1], 0.25)]); if (i < p.length - 2) q.push([lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75)]) } q.push(p.at(-1)); p = q }
  // In short steps, kept off the information desk: whoever would clip it follows its curve instead.
  const dense = [p[0]], R = Math.max(3.2, Math.min(3.8, ...[p[0], p.at(-1)].map(q => Math.hypot(q[0] - KIOSK[0], q[1] - KIOSK[1]))))
  for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4)); for (let k = 1; k <= n; k++) dense.push([lerp(ax, bx, k / n), lerp(az, bz, k / n)]) }
  const off = q => Math.hypot(q[0] - KIOSK[0], q[1] - KIOSK[1]), angle = q => Math.atan2(q[0] - KIOSK[0], q[1] - KIOSK[1]), ring = []; let moved = false
  for (let i = 0; i < dense.length; i++) {
    if (off(dense[i]) >= R - 0.001) { ring.push(dense[i]); continue }
    let j = i; while (j < dense.length - 1 && off(dense[j + 1]) < R - 0.001) j++   // from where the line cuts in to where it comes out, round the nearer side
    const g = angle(dense[Math.max(0, i - 1)]), h = angle(dense[Math.min(dense.length - 1, j + 1)]), turn = Math.atan2(Math.sin(h - g), Math.cos(h - g)), n = Math.max(1, Math.ceil(Math.abs(turn) * R / 0.4)); for (let k = 0; k <= n; k++) { const q = g + turn * k / n; ring.push([KIOSK[0] + Math.sin(q) * R, KIOSK[1] + Math.cos(q) * R]) }
    i = j; moved = true }
  if (moved) { ring[0] = p[0]; ring[ring.length - 1] = p.at(-1); for (let k = 0; k < 6; k++) for (let i = 1; i < ring.length - 1; i++) for (const j of [0, 1]) ring[i][j] = (ring[i - 1][j] + ring[i][j] * 2 + ring[i + 1][j]) / 4; p = ring }
  if (p.length > 3) { p = p.slice(); unhook(p); p.reverse(); if (p.length > 3) unhook(p); p.reverse() }
  // Nor do they brush through a bench: behind its back or in front of the seat, a yard clear either way, and round its ends.
  const seat = q => { const [x, z] = q; if (x > 14.6 && x < 16.1) for (const b of BENCH) if (Math.abs(z - b) < 2.95) return Math.abs(z - b) > 2 ? [x, b + Math.sign(z - b) * 2.95] : [x > 15.3 ? 16.1 : 14.6, z]; return q }
  if (p.some((q, i) => i && BENCH.some(b => Math.min(p[i - 1][1], q[1]) < b + 2.95 && Math.max(p[i - 1][1], q[1]) > b - 2.95) && Math.max(p[i - 1][0], q[0]) > 14.6 && Math.min(p[i - 1][0], q[0]) < 16.1)) {
    let d = [p[0]]; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4)); for (let k = 1; k <= n; k++) d.push([lerp(ax, bx, k / n), lerp(az, bz, k / n)]) }
    const inner = i => i > 0 && i < d.length - 1; if (d.some((q, i) => inner(i) && seat(q) !== q)) { for (let k = 0; k < 5; k++) { d = d.map((q, i) => inner(i) ? seat(q) : q); d = d.map((q, i) => inner(i) ? [(d[i - 1][0] + q[0] * 2 + d[i + 1][0]) / 4, (d[i - 1][1] + q[1] * 2 + d[i + 1][1]) / 4] : q) } p = d } }
  const X = [], Z = [], D = []; let next = 0, total = 0, was = null
  for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], d = Math.hypot(bx - ax, bz - az), up = Math.abs(ax) < 9.7 && Math.max(az, bz) > ST.z0 && Math.min(az, bz) < ST.z1 ? 1.5 : 1, e = d * up; let a = Math.atan2(bx - ax, bz - az)
    if (was !== null) a = was + Math.atan2(Math.sin(a - was), Math.cos(a - was)); was = a
    while (next <= total + e) { const u = e ? (next - total) / e : 0; X.push(ax + (bx - ax) * u); Z.push(az + (bz - az) * u); D.push(a); next += STEP }
    total += e
  }
  X.push(p.at(-1)[0], p.at(-1)[0]); Z.push(p.at(-1)[1], p.at(-1)[1]); D.push(was, was)
  for (let k = 0; k < 2; k++) for (let i = 1, prev = D[0]; i < D.length - 1; i++) { const v = (prev + D[i] * 2 + D[i + 1]) / 4; prev = D[i]; D[i] = v }
  // The same headings taken more calmly, for whoever keeps beside or behind a walker and for stepping aside: a tight bend should not fling them round.
  const B = D.slice(); for (let k = 0; k < 14; k++) for (let i = 1, prev = B[0]; i < B.length - 1; i++) { const v = (prev + B[i] * 2 + B[i + 1]) / 4; prev = B[i]; B[i] = v }
  return { length: total, X: Float32Array.from(X), Z: Float32Array.from(Z), D: Float32Array.from(D), B: Float32Array.from(B) }
}
// How close to a shop door this is, 0 to 1: it is narrow, and whoever comes along beside somebody falls in behind them there.
export function narrow(l, e) {
  if (l.door === undefined) { const n = l.X.length - 3, inside = i => l.X[i] > 18.1 && l.Z[i] > 17; let a = -1e9, b = 1e9; if (inside(0)) { let i = 0; while (i < n && inside(i)) i++; a = i * STEP } if (inside(n)) { let i = n; while (i > 0 && inside(i)) i--; b = i * STEP } l.door = [a, b] }
  return Math.max(smooth(3, 0.6, e - l.door[0]), smooth(3, 0.6, l.door[1] - e))
}
// Where the line is after e metres of effort: out = [x, z, heading, calm heading]
export function along(l, e, out) {
  const q = clamp(e, 0, l.length) / STEP, i = Math.min(l.X.length - 2, Math.floor(q)), last = i >= l.X.length - 3, rest = l.length - (l.X.length - 3) * STEP, u = last ? clamp((q - i) * STEP / Math.max(rest, 1e-3)) : q - i
  out[0] = l.X[i] + (l.X[i + 1] - l.X[i]) * u; out[1] = l.Z[i] + (l.Z[i + 1] - l.Z[i]) * u; out[2] = l.D[i] + (l.D[i + 1] - l.D[i]) * u; out[3] = l.B[i] + (l.B[i + 1] - l.B[i]) * u; return out
}

// Once through a platform door, people turn aside and are gone behind the wall between it and the next, as seen from where we stand.
const WALLS = [-21.5, -10.45, -3, 3, 10.45, 21.5], behind = (n, s, j, z) => [EYE[0] + (WALLS[n - (s < 0 ? 1 : 0)] - EYE[0]) * z / END + j, z]
// How a place is reached from the hall side, as points from its hidden end inwards.
function mouth(p, r, up) {
  if (Array.isArray(p)) return [p]
  if (p.kind === 'track') { const j = (r() + r() - 1) * 1.5, s = (r() < 0.5 ? -1 : 1); const out = [behind(p.n, s, j * 0.12, 73.3 + r() * 0.8), [p.x + j, 71.4], [p.x + j, 69.4]]
    if (!p.high) return [...out, [p.x + j * 1.5 + (p.x < 0 ? 0.6 : -0.6), 60.5 + r() * 3]]
    const mid = up ? clamp(p.x * 0.55 + 2.6 + (r() - 0.35) * 7.5, -4, 8.6) : clamp(p.x * 0.6 - 2 + (r() - 0.5) * 8.5, -8.6, 6); return [...out, [mid, 68], [mid + (r() - 0.5) * 1.2, 59.4]] }
  if (p.kind === 'shop') { const s = r() < 0.5 || p.i < 2 ? -1 : 1, j = (r() - 0.5) * 0.3; return [[20.1, p.z + s * 3.6 + (s > 0 ? 1.6 : 0)], [19.7, p.z + j], [18.2, p.z + j], [17, p.z + j + (r() - 0.5) * 0.6]] }
  if (p.kind === 'front') { const x = -11.5 + r() * 25; return [[x, 9.5], [x + (r() - 0.5) * 0.6, 13.5]] }
  if (p.kind === 'left') return [[-17.6 + r() * 2, 13 + r() * 2], [-17 + r() * 1.6, 17.5 + r() * 1.5]]
  return [[18.4 - r(), 12.5 + r() * 2], [17.6 - r() * 1.2, 16.5 + r()]]
}
// Whoever is already near a door, or up on the landing, goes straight to it instead of down to the floor and back.
function trim(M, from, first) { if (!Array.isArray(from)) return; const [x, z] = from, high = M.length === 5; if (high ? z > 60 && Math.abs(x) < 9.7 : z > 57) M.splice(first ? 0 : 3, M.length - 3) }
// The way from a to b. Each is a point [x, z] or one of PLACES. r: a die of its own, so no two people take quite the same way.
// roam: whoever is in no hurry does not take the shortest line over open floor, but drifts a little to one side and then to the other.
export function way(a, b, r, via = [], roam = false) {
  const A = mouth(a, r, false), B = mouth(b, r, true).reverse(); if (a.kind === 'track') trim(A, b); if (b.kind === 'track') trim(B, a, true)
  // The café's door is reached from the open floor, not along the wall behind its tables.
  const cafe = q => q.kind === 'shop' && q.i === 2, beyond = q => (Array.isArray(q) ? q[1] : q.kind === 'front' || q.kind === 'left' || q.kind === 'right' ? 0 : q.z) > 29.2, gap = [11.4 + r() * 0.8, 25.4 + r() * 0.5]
  if (cafe(b) && beyond(a)) via = [...via, gap]; else if (cafe(a) && beyond(b)) via = [gap, ...via]
  const core = [...A, ...via, ...B], out = [core[0]]
  for (let i = 1; i < core.length; i++) {
    const p = core[i - 1], q = core[i], hall = i >= A.length && i <= A.length + via.length
    if (hall) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); let mid = []
      mid = past(p, q, r); if (!mid.length && roam && d > 7) { const n = d > 27 ? 3 : d > 14 ? 2 : 1, nx = (q[1] - p[1]) / d, nz = (p[0] - q[0]) / d; let side = r() < 0.5 ? -1 : 1; for (let k = 0; k < n; k++) { const u = (k + 0.7 + r() * 0.6) / (n + 0.4), o = side * Math.min(1.9, d / n * (0.05 + r() * 0.1)); side = r() < 0.75 ? -side : side; mid.push([clamp(lerp(p[0], q[0], u) + nx * o, -9.2, 12.6), clamp(lerp(p[1], q[1], u) + nz * o, 15.5, 57.5)]) } mid = mid.filter(m => Math.abs(p[0]) < 13 && Math.abs(q[0]) < 14 || m[0] > -9 && m[0] < 12) }
      else if (!mid.length && d > 9 && !via.length) { const bow = (r() + r() - 1) * Math.min(2.6, d * 0.09) - 0.3, u = 0.35 + r() * 0.3; mid = [[lerp(p[0], q[0], u) - (q[1] - p[1]) / d * -bow, clamp(lerp(p[1], q[1], u) - (q[0] - p[0]) / d * bow, 10, 59)]] }
      { const e = p[1] > q[1] ? p : q, o = e === p ? mid[0] ?? q : mid.at(-1) ?? p, sx = Math.sign(e[0]); if (e[1] > 58.8 && sx * e[0] > 9.7 && sx * o[0] < 10 && o[1] + (e[1] - o[1]) * (sx * 10 - o[0]) / (e[0] - o[0]) > 55) { const foot = [sx * (11.4 + r() * 1.3), 57 + r() * 0.8]; mid = e === q ? [...mid, foot] : [foot, ...mid] } }   // round the foot of the stair wall, not through it
      let from = p; const on = [...mid.map(off), q]; if (stage) for (let k = 0; k < on.length; k++) if (blocked(k ? on[k - 1] : p, on[k])) { on.splice(k, 0, [2.9 - r() * 1.7, 24.6 + r() * 3]); k++ }
      for (const m of on) { out.push(...around(from, m, r), m); from = m } }
    else out.push(q)
  }
  // Nobody doubles back round a thing they have already passed.
  for (let i = 1; i < out.length - 1; i++) { const [a, b, c] = [out[i - 1], out[i], out[i + 1]], ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1]; if (i >= A.length && i < out.length - B.length && ux * vx + uz * vz < -0.2 * Math.hypot(ux, uz) * Math.hypot(vx, vz)) { out.splice(i, 1); i = Math.max(0, i - 2) } }
  return line(out)
}
