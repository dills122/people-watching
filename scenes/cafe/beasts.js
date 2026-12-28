// Animals and wheels: a dog, a cat, dray horses, pigeons, and the wagons. Legs follow the ground covered, as people's do, so hooves do not slide.
import { sin, cos, PI, atan2, smooth, clamp, lerp, max, N1, floor } from './maths.js'
// 3 rows by 4, as the painting's table wants them
export const by = (A, B) => { const o = new Array(12); for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) o[r * 4 + q] = A[r * 4] * B[q] + A[r * 4 + 1] * B[4 + q] + A[r * 4 + 2] * B[8 + q] + (q === 3 ? A[r * 4 + 3] : 0); return o }
export const SAME = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], turnX = (py, pz, a) => { const C = cos(a), Q = sin(a); return [1, 0, 0, 0, 0, C, -Q, py - C * py + Q * pz, 0, Q, C, pz - Q * py - C * pz] }, spinX = (y, z, a, x = 0) => { const c = cos(a), s = sin(a); return [1, 0, 0, x, 0, c, -s, y, 0, s, c, z] }, turnZ = (px, py, a) => { const C = cos(a), Q = sin(a); return [C, -Q, 0, px - C * px + Q * py, Q, C, 0, py - Q * px - C * py, 0, 0, 1, 0] }, turnY = (px, pz, a) => { const C = cos(a), Q = sin(a); return [C, 0, Q, px - C * px - Q * pz, 0, 1, 0, 0, -Q, 0, C, pz + Q * px - C * pz] }
const put = (x, y, z, yaw, s = 1) => { const c = cos(yaw) * s, k = sin(yaw) * s; return [c, 0, k, x, 0, s, 0, y, -k, 0, c, z] }

// A terrier's trot: opposite corners together, twice as quick as a person.
export function terrier(x, y, z, yaw, d, s) {
  const ph = d / .62 * 2 * PI, W0 = put(x, y + .012 * sin(ph * 2), z, yaw, s), M = [W0, by(W0, turnX(.38, .18, .04 * sin(ph))), by(W0, [cos(.5 * sin(ph * 2)), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0])], legs = [[.15, 0], [.15, PI], [-.16, PI], [-.16, 0]], U = legs.map(([lz, f]) => turnX(.27, lz, .5 * sin(ph + f)))
  return [...M, ...U.map(m => by(W0, m)), ...legs.map(([lz, f], i) => by(W0, by(U[i], turnX(.12, lz, max(0, cos(ph + f)) * .9))))].flat()
}
// A four-beat walk. `leg` is the height of the shoulder; a foot on the ground goes back exactly as fast as the body goes forward.
function amble(W0, ph, { front, hind, knee, stride, plant, bend, k = 1 }) {
  const beats = [.25, .75, 0, .5], legs = [[...front], [...front], [...hind], [...hind]], U = [], L = []
  legs.forEach(([y, z], i) => { const u = ((ph + beats[i]) % 1 + 1) % 1, half = stride * plant / 2; let foot, lift = 0; if (u < plant) foot = lerp(half, -half, u / plant); else { const v = (u - plant) / (1 - plant); foot = lerp(-half, half, v * v * (3 - 2 * v)); lift = sin(PI * v) } const a = -atan2(foot, y) * k, b = lift * bend * k; U.push(turnX(y, z, a - b * .45 * (i < 2 ? 1 : -.2))); L.push(turnX(knee[i < 2 ? 0 : 1], z, i < 2 ? b * 1.25 : b * .9)) })
  return [...U.map(m => by(W0, m)), ...U.map((m, i) => by(W0, by(m, L[i])))]
}
export function horse(x, y, z, yaw, d, t, seed, go) { // go: 0 standing, 1 walking
  const ph = d / 1.72, bob = .018 * sin(ph * 4 * PI) * go, W0 = put(x, y + bob, z, yaw), nod = .05 * sin(ph * 4 * PI + .8) * go + (1 - go) * (.16 * smooth(.1, .6, N1(t * .13, seed)) + .03 * N1(t * .8, seed)), swish = .35 * smooth(.2, .7, N1(t * .5, seed + 4)) * sin(t * 5)
  return [W0, by(W0, turnX(1.25, .6, nod)), by(W0, turnZ(0, 1.36, swish + .05 * sin(ph * 2 * PI))), ...amble(W0, ph, { front: [1.0, .5], hind: [1.02, -.58], knee: [.58, .62], stride: 1.72, plant: .62, bend: .95, k: go })].flat()
}
export function cat(x, y, z, yaw, d, t) { const ph = d / .42, W0 = put(x, y, z, yaw); return [W0, by(W0, turnX(.22, .14, .05 * sin(ph * 4 * PI))), by(W0, turnY(0, -.16, .35 * sin(t * 1.3))), ...amble(W0, ph, { front: [.15, .11], hind: [.15, -.12], knee: [.075, .08], stride: .42, plant: .62, bend: 1 })].flat() }
export function bird(x, y, z, yaw, pitch, beat, spread) { const W0 = by(put(x, y, z, yaw), turnX(0, 0, -pitch)), a = spread * (.15 + .95 * sin(beat)); return [W0, by(W0, turnZ(.035, .02, a)), by(W0, turnZ(-.035, .02, -a))].flat() }

// --- the pigeons between the setts. When a horse or the bicycle comes they are off over the street, and by and by they come back.
const HOME = [[-1.4, 6.3, .6], [-1.0, 6.45, 2.2], [1.8, 6.55, 1.2], [1.08, 6.2, 4], [1.3, 6.4, 5.2], [2.25, 6.4, 3.4]], OTHER = [[[-2.7, 6.0, 1.1], [.5, 5.7, 3.0], [-.35, 6.75, 5.0]], [[-3.1, 6.35, 4.1], [.85, 5.85, .4], [-.05, 6.95, 2.4]], [[3.3, 6.1, 2.0], [-1.9, 5.75, 5.6], [.35, 6.9, .8]], [[3.0, 6.45, 5.1], [-2.2, 6.0, 1.7], [-3.6, 6.0, 2.2]], [[3.65, 6.4, 3.7], [-1.75, 6.1, .2], [-3.95, 6.3, .7]], [[2.75, 5.9, .9], [.15, 5.95, 4.4], [-3.3, 5.75, 3.5]]], PICTURE = [12.4, 13.4], flights = new WeakMap(), h = (i, k) => { const v = sin(i * 91.7 + k * 37.3 + 5) * 43758.5; return v - floor(v) }
export function pigeons(day, at) { // -> for each bird, the times it is away; `at` says where a wagon is
  if (flights.has(day)) return flights.get(day); const away = HOME.map(() => [])
  for (const { id, p } of day.wagons) { if (id === 'walker') continue; const a = p.from ?? p.legs[0].to, b = p.to ?? p.legs.at(-1).from + 20000; HOME.forEach(([x, z], i) => { let up = 0, last = 0; for (let t = a; t < b; t += 250) { const q = at(p, t); if (!q) continue; const near = Math.hypot(q.x + sin(q.yaw) * 1.2 - x, q.y - z) < (p.ride ? 1.5 : 2.9); if (near) { up ||= t; last = t } } if (up) away[i].push([up - 250 + 500 * h(i, up % 997), last + (6 + 50 * h(i, last % 991)) * 1000]) }) }
  // and a few times an hour something or other puts them up; they seldom come down again on the same stones
  for (let k = 0; k < 26; k++) { const t = (k * .83 + .5 * h(k, day.sittings.length)) * 36e5, T = k === 15 ? 12.45 * 36e5 : t; if (k !== 15 && T > 12.2 * 36e5 && T < 13.4 * 36e5) continue; away.forEach((l, i) => l.push([T + 700 * h(i, k), T + (24 + 60 * h(i, k + 40)) * 1000])) }
  for (const l of away) { l.sort((a, b) => a[0] - b[0]); for (let i = 1; i < l.length; i++) if (l[i][0] < l[i - 1][1] + 9000) { l[i - 1][1] = Math.max(l[i][1], l[i - 1][1]); l.splice(i--, 1) } }
  away.forEach((l, i) => { let here = HOME[i]; l.forEach((q, j) => { const to = q[1] > PICTURE[0] * 36e5 && q[1] < PICTURE[1] * 36e5 ? HOME[i] : [HOME[i], ...OTHER[i]].filter(s => s !== here)[floor(3 * h(i * 7 + j, day.sittings.length + 3))]; q.push(here, to); here = to }); l.last = here })
  flights.set(day, away); return away
}
const FLY = 3200
export function flock(away, ms) { // where each bird is now
  const t = ms / 1000; return HOME.map((_, i) => {
    const l = away[i], n = l.find(q => ms <= q[1]); let [x, z, a] = n ? ms < n[0] + FLY || ms < n[0] ? n[2] : n[3] : l.last
    for (const [up, down] of n ? [n] : []) { if (ms < up) continue; const go = ms < up + FLY ? (ms - up) / FLY : ms > down - FLY ? (down - ms) / FLY : 2; if (go > 1) return null; const u = go * go * .35 + go * .65, q = [-13 + 5 * h(i, 3), 6.4 + 2 * h(i, 5), 15 + 4 * h(i, 7)], X = lerp(x, q[0], u), Z = lerp(z, q[2], u ** 1.3), Y = lerp(0, q[1], sin(u * PI / 2) ** .8), back = ms > up + FLY; return { fly: 1, x: X, y: Y + .05, z: Z, yaw: atan2(q[0] - x, q[2] - z) + (back ? PI : 0), pitch: (back ? -.25 : .7) * (1 - u), beat: t * 2 * PI * (6.4 + h(i, 9)), spread: 1 } }
    const k = floor(t / 2.1 + i * .37), peck = (t / 2.1 + i * .37) % 1, step = smooth(.75, 1, peck), hop = j => [x + .06 * sin(j * 2.3 + i), z + .06 * sin(j * 1.7), a + .5 * sin(j * 1.1 + i)], A = hop(k), B = hop(k + 1); return { x: lerp(A[0], B[0], step), z: lerp(A[1], B[1], step), yaw: lerp(A[2], B[2], step), peck: peck < .5 ? sin(peck * 2 * PI * 2) > -.2 : false }
  })
}
