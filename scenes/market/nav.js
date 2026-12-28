// The ground people walk on: what is in the way, how to get round it, and where one can come in or go out of sight.
// Metres: x right, y away from us.
import { FL, FOUNTAIN, gnd, LP, STALLS, TREE, WALL } from './place.js'
const pic = (X, Y) => { const [x, y] = gnd(X, Y); return [x, y] }

// ---- ways in and out. Each is a short path from out of sight to a spot in the open, with the last point walkable.
const inward = [-0.916, -0.4], G = WALL.at(WALL.gm)
export const DOORS = {
  gate: [[G[0] + 8.6, G[1] - 3.4], [G[0] + 4.2, G[1] + 1.6], [G[0], G[1]], [G[0] + inward[0] * 3.4, G[1] + inward[1] * 3.4]],
  hall: [[0.3, 83.8], [-1.0, 83.75], [-1.65, 82.2]], alleyR: [[12.6, 88.6], [9.2, 87.6], [9.1, 82.4]], alleyL: [[-15.2, 88.2], [-12.6, 87.4], [-12.5, 82.0]],
  near1: [[-0.9, 16.2], [-1.2, 21.6]], near2: [[2.6, 16.2], [3.0, 21.6]], near3: [[6.4, 16.2], [6.8, 21.6]], near4: [[9.8, 16.2], [10.0, 21.4]],
  right1: [[17.2, 23.6], [13.9, 23.0]], right2: [[22.6, 33.2], [19.4, 32.4]], right3: [[27.2, 41.0], [23.8, 40.4]], right4: [[31.6, 48.0], [28.2, 47.6]],
  roof1: [[-6.6, 16.0], [-6.9, 22.6]], roof2: [[-10.4, 16.0], [-11.0, 23.6]]
}
const ROW = { 1: 23.42, 2: 33.0, 3: 42.58, 4: 52.17, 5: 61.75, 6: 71.33 }
for (const [id, z] of Object.entries(ROW)) { const t = (z - 21.5) / 57.5, x = LP(t)[0]; DOORS['house' + id] = [[x - 1.5, z + 0.1], [x + 1.6, z - 0.2]] }
for (const [id, x, z] of [[7, -23.99, 82.24], [8, -17.7, 83.14], [9, 11.8, 83.9], [10, 16.83, 83.2], [11, 21.7, 82.06]]) DOORS['house' + id] = [[x + 1.5, z + 1.2], [x + 0.3, z + 1.1], [x, z - 1.7]] // in, and then aside, behind the wall
export const BAKERY = 'house3', TAVERN = 'house2', INN = 'house10'

// ---- things to walk round. Boxes are [x0, y0, x1, y1]; rounds are [x, y, r]. A little room for shoulders is added.
export const TABLES = [[-11.8, 34.6], [-7.4, 36.4], [-13.2, 39.6], [-8.6, 31.4]], FARTABLES = [[14.6, 74.4], [19.4, 72.6]]
export const POSTS = [[17.2, 36.6, -1], [-15.2, 27.4, 1], [9.7, 23.4, 1], [-9.4, 52, 1], [10.6, 57.5, -1], [-15.6, 66, 1], [-4.1, 22.45, 1]]
export const FIRES = { tavern: [-5.4, 29.0], dance: [7.4, 29.4], gate: [28.0, 54.6], coals: [0.4, 30.4], big: [-3.2, 60] }
export const POTS = [pic(1180, 700), pic(1400, 638)], BOARDS = [pic(1244, 590), pic(1372, 556)], BOX = [pic(1376, 780), pic(1512, 740)], BENCH = [17.6, 28.6]
const always = { rounds: [[FOUNTAIN[0], FOUNTAIN[1], 2.85], [TREE[0], TREE[1], 0.9]], boxes: [[16.2, 28.0, 19.0, 29.0], [BOARDS[0][0], BOARDS[0][1], BOARDS[1][0], BOARDS[1][1]], [-15.6, 44.9, -14.1, 45.7]] }
const stall = n => { const { at: [x, y], w, d } = STALLS[n]; return [x - 0.1, y, x + w + 0.1, y + d + 0.75] }
export function ground({ stalls = [], pots, box, tables, fires = [], extra = [] }) {
  const boxes = [...always.boxes, ...stalls.map(stall)], rounds = [...always.rounds, ...fires.map(f => [...FIRES[f], f === 'big' ? 1.0 : 0.45]), ...extra]
  if (pots) boxes.push([POTS[0][0], POTS[0][1], POTS[1][0], POTS[1][1]]); if (box) boxes.push([BOX[0][0], BOX[0][1], BOX[1][0], BOX[1][1]]); if (tables) for (const [x, y] of [...TABLES, ...FARTABLES]) boxes.push([x - 1.15, y - 1.0, x + 1.15, y + 1.05])
  return new Ground(boxes, rounds)
}
const ROOM = 0.42
class Ground {
  constructor(boxes, rounds) {
    this.seen = new Map()
    this.b = boxes.map(([a, b, c, d]) => [Math.min(a, c) - ROOM, Math.min(b, d) - ROOM, Math.max(a, c) + ROOM, Math.max(b, d) + ROOM]); this.r = rounds.map(([x, y, r]) => [x, y, r + ROOM])
    const n = []; for (const [a, b, c, d] of this.b) n.push([a - 0.06, b - 0.06, -1, -1], [c + 0.06, b - 0.06, 1, -1], [c + 0.06, d + 0.06, 1, 1], [a - 0.06, d + 0.06, -1, 1])
    for (const [x, y, r] of this.r) { const k = r > 1.6 ? 8 : 4, q = (r + 0.06) / Math.cos(Math.PI / k); for (let i = 0; i < k; i++) { const a = (i + 0.5) / k * 2 * Math.PI; n.push([x + Math.cos(a) * q, y + Math.sin(a) * q, Math.cos(a), Math.sin(a)]) } }
    this.n = n.filter(p => inside(p[0], p[1]) && !this.within(p[0], p[1])); const m = this.n.length, INF = 1e9; this.d = []; this.via = []
    for (let i = 0; i < m; i++) { this.d.push(new Float64Array(m).fill(INF)); this.via.push(new Int16Array(m).fill(-1)) }
    for (let i = 0; i < m; i++) { this.d[i][i] = 0; for (let j = 0; j < i; j++) if (this.clear(this.n[i][0], this.n[i][1], this.n[j][0], this.n[j][1])) { const q = Math.hypot(this.n[i][0] - this.n[j][0], this.n[i][1] - this.n[j][1]); this.d[i][j] = this.d[j][i] = q; this.via[i][j] = j; this.via[j][i] = i } }
    for (let k = 0; k < m; k++) for (let i = 0; i < m; i++) { const a = this.d[i][k]; if (a < INF) for (let j = 0; j < m; j++) if (a + this.d[k][j] < this.d[i][j] - 1e-9) { this.d[i][j] = a + this.d[k][j]; this.via[i][j] = this.via[i][k] } }
  }
  within(x, y, room = 0) { for (const b of this.b) if (x > b[0] - room && x < b[2] + room && y > b[1] - room && y < b[3] + room) return true; for (const r of this.r) if ((x - r[0]) ** 2 + (y - r[1]) ** 2 < (r[2] + room) ** 2) return true; return false }
  clear(ax, ay, bx, by) { // can one walk straight from a to b? Something you are standing right against need not leave room for your shoulders, but you still go round it.
    const dx = bx - ax, dy = by - ay, on = (b, x, y) => x > b[0] && x < b[2] && y > b[1] && y < b[3], LESS = ROOM - 0.04
    for (let b of this.b) { if (on(b, ax, ay) || on(b, bx, by)) b = [b[0] + LESS, b[1] + LESS, b[2] - LESS, b[3] - LESS]; if (Math.max(ax, bx) <= b[0] || Math.min(ax, bx) >= b[2] || Math.max(ay, by) <= b[1] || Math.min(ay, by) >= b[3]) continue
      let t0 = 0, t1 = 1; if (Math.abs(dx) > 1e-9) { let u = (b[0] - ax) / dx, v = (b[2] - ax) / dx; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v) } if (Math.abs(dy) > 1e-9) { let u = (b[1] - ay) / dy, v = (b[3] - ay) / dy; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v) }
      if (t1 - t0 > 1e-6 && !((t0 === 0 && ax > b[0] && ax < b[2] && ay > b[1] && ay < b[3]) || (t1 === 1 && bx > b[0] && bx < b[2] && by > b[1] && by < b[3]))) return false }
    const l = dx * dx + dy * dy || 1e-9
    for (let r of this.r) { if ((ax - r[0]) ** 2 + (ay - r[1]) ** 2 <= r[2] * r[2] || (bx - r[0]) ** 2 + (by - r[1]) ** 2 <= r[2] * r[2]) r = [r[0], r[1], r[2] - LESS]; const u = Math.min(1, Math.max(0, ((r[0] - ax) * dx + (r[1] - ay) * dy) / l)), q = (ax + dx * u - r[0]) ** 2 + (ay + dy * u - r[1]) ** 2, rr = r[2] * r[2]; if (q < rr - 1e-6 && (ax - r[0]) ** 2 + (ay - r[1]) ** 2 > rr && (bx - r[0]) ** 2 + (by - r[1]) ** 2 > rr) return false }
    return true
  }
  near(a) { const key = a[0].toFixed(1) + ',' + a[1].toFixed(1); let l = this.seen.get(key); if (!l) { l = []; for (let i = 0; i < this.n.length; i++) if (this.clear(a[0], a[1], this.n[i][0], this.n[i][1])) l.push([i, Math.hypot(a[0] - this.n[i][0], a[1] - this.n[i][1])]); if (this.seen.size > 3000) this.seen.clear(); this.seen.set(key, l) } return l }
  // The points between a and b on the shortest way round everything. `wide` 0..1: how wide this person takes corners.
  route(a, b, wide = 0.3) {
    if (this.clear(a[0], a[1], b[0], b[1])) return []
    const N = this.n, A = this.near(a), B = this.near(b)
    let best = 1e9, p = -1, q = -1; for (const [i, u] of A) for (const [j, v] of B) { const c = u + v + this.d[i][j]; if (c < best) { best = c; p = i; q = j } }
    if (p < 0 || best >= 1e9) return []
    const way = [N[p]]; let guard = 0; while (p !== q && guard++ < 40) { p = this.via[p][q]; way.push(N[p]) }
    // Swing out a little at the corners where there is room for it.
    const out = way.map(([x, y, u, v]) => [x + u * wide * 0.6, y + v * wide * 0.6]), all = [a, ...out, b]
    for (let i = 1; i < all.length; i++) if (!this.clear(all[i - 1][0], all[i - 1][1], all[i][0], all[i][1])) return way.map(([x, y]) => [x, y])
    return out
  }
}
// Is this spot in the square, in the picture, and not behind our own roof?
export function inside(x, y) { return y > 21 && y < 82 && x > -15.4 - 9.2 * (y - 21.5) / 57.5 + 1.0 && !(y > 47 && x > 40 - (y - 47) / 33 * 14.4 - 1.6) && x < 0.62 * y + 3 }
export function onView(x, y, room = 0) { const X = 800 + x * FL / y, Y = 140 + 12.2 * FL / y; return inside(x, y) && X > 24 + room && X < 1576 - room && Y < 872 && !(X < 575 && Y > 748 + (X + 20) * 0.182 - 6) }
