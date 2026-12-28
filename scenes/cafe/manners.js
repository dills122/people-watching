// How people make room for each other. Everything follows from where everybody is at this instant, so it is smooth and can be repeated.
// A walker keeps to his line and leans to one side of it, to the right if there is nothing to choose, so that he goes round and never through.
import { BLOCKS } from './ground.js'
const REACH = 2.6, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = k => k * k * (3 - 2 * k)
export function makeWay(list, spaceOf) {
  const cells = new Map(), key = (x, y) => Math.floor(x / REACH) * 4096 + Math.floor(y / REACH), big = list.filter(spaceOf)
  for (const p of list) { const k = key(p.x, p.y); cells.has(k) ? cells.get(k).push(p) : cells.set(k, [p]) }
  return list.map(p => {
    if (p.fixed || !p.walking || p.kind) return p
    const fx = Math.sin(p.yaw), fy = Math.cos(p.yaw), start = p.edge ? 1 : ease(clamp(p.walked / 1.2)) * ease(clamp((p.toGo ?? 9) / 1.2)); let most = 0, least = 0 // how far right, how far left
    // something at (ex, ey) from him that needs `room` metres; `share` is his part in the stepping aside, `cross` how much it moves across his path
    const avoid = (ex, ey, room, share, cross, long = 1.5, tie = 0) => { const u = ex * fx + ey * fy, n = ex * fy - ey * fx, a = Math.abs(n); if (a >= room || Math.abs(u) > long) return
      // which side, from -1 to 1: it goes over from one to the other by degrees, for lines that cross would otherwise throw him from side to side
      const way = clamp((n - .1 - .12 * tie) / .16, -1, 1), left = way > 0, k = ease(clamp((long - Math.abs(u)) / (long - .4))) * share, whole = (left ? room - n : room + n) * Math.abs(way), m = (cross ? (room - a) * clamp(a / .3) * cross + (1 - cross) * whole : whole) * k; if (left) least = Math.min(least, -m); else most = Math.max(most, m) }
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of cells.get(key(p.x + i * REACH, p.y + j * REACH)) ?? []) {
      if (q === p || q.aboard || q.kind || q.indoors !== p.indoors && q.h > 3 || q.with === p.id || p.with === q.id || p.group && p.group === q.group) continue
      const along = q.walking ? Math.sin(q.yaw) * fx + Math.cos(q.yaw) * fy : 1, par = Math.abs(along); avoid(q.x - p.x, q.y - p.y, q.seat ? .5 : q.walking ? .7 : .6, q.walking && !q.fixed ? .56 : 1, 1 - par * par, 2.5, q.walking && along > .5 ? p.id < q.id ? 1 : -1 : 0)
    }
    for (const [bx, by, r] of BLOCKS) if (Math.abs(bx - p.x) < 2.2 && Math.abs(by - p.y) < 2.2) avoid(bx - p.x, by - p.y, r + .27, 1, 0, r + 1.2)
    const side = most + least; let x = fy * side * start, y = -fx * side * start
    // a horse, a bicycle, a dog on its lead: step back to the side you are already on
    for (const q of big) { if (q === p) continue; const [L, W, ahead] = spaceOf(q), ex = p.x - q.x, ey = p.y - q.y, gx = Math.sin(q.yaw), gy = Math.cos(q.yaw), u = ex * gx + ey * gy - ahead, n = ex * gy - ey * gx, far = Math.max(0, Math.abs(u) - L), k = clamp(1 - far / (u > 0 ? 2.2 : .8)); if (!k) continue; const m = W + .75, a = Math.abs(n); if (a >= m) continue; const push = (m - a) * .7 * clamp(a / .35) * ease(k) * Math.sign(n); x += gy * push; y -= gx * push }
    const n = Math.hypot(x, y), s = n > .01 ? .6 * Math.tanh(n / .6) / n : 1; const X = p.x + x * s, Y = p.y + y * s
    return X !== p.x || Y !== p.y ? { ...p, x: X, y: Y } : p
  })
}
// Whatever else, nobody walks into the furniture.
export function clearOf(p) { for (const [bx, by, r] of BLOCKS) { const ex = p.x - bx, ey = p.y - by, d = Math.hypot(ex, ey), m = r + .17; if (d < m && d > .01) { p.x = bx + ex / d * m; p.y = by + ey / d * m } } return p }
