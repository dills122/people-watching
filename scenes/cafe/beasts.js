// Animals and wheels: a dog, a cat, dray horses, pigeons, and the wagons. Legs follow the ground covered, as people's do, so hooves do not slide.
import { sin, cos, PI, atan2, smooth, clamp, lerp, max, N1, floor } from './maths.js'
// 3 rows by 4, as the painting's table wants them
export const by = (A, B) => { const o = new Array(12); for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) o[r * 4 + q] = A[r * 4] * B[q] + A[r * 4 + 1] * B[4 + q] + A[r * 4 + 2] * B[8 + q] + (q === 3 ? A[r * 4 + 3] : 0); return o }
export const SAME = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], turnX = (py, pz, a) => { const C = cos(a), Q = sin(a); return [1, 0, 0, 0, 0, C, -Q, py - C * py + Q * pz, 0, Q, C, pz - Q * py - C * pz] }, spinX = (y, z, a, x = 0) => { const c = cos(a), s = sin(a); return [1, 0, 0, x, 0, c, -s, y, 0, s, c, z] }, turnZ = (px, py, a) => { const C = cos(a), Q = sin(a); return [C, -Q, 0, px - C * px + Q * py, Q, C, 0, py - Q * px - C * py, 0, 0, 1, 0] }, turnY = (px, pz, a) => { const C = cos(a), Q = sin(a); return [C, 0, Q, px - C * px - Q * pz, 0, 1, 0, 0, -Q, 0, C, pz + Q * px - C * pz] }
const put = (x, y, z, yaw, s = 1) => { const c = cos(yaw) * s, k = sin(yaw) * s; return [c, 0, k, x, 0, s, 0, y, -k, 0, c, z] }

// A terrier's trot: opposite corners together, twice as quick as a person.
export function terrier(x, y, z, yaw, d, s, go = 1, sniff = 0, t = 0) { // go: 0 standing, 1 trotting; sniff: nose to the ground
  const ph = d / .62 * 2 * PI, W0 = put(x, y + .012 * sin(ph * 2) * go, z, yaw, s), wag = go * sin(ph * 2) + (1 - go) * sin(t * 9), M = [W0, by(W0, turnX(.38, .18, .04 * sin(ph) * go + .85 * sniff + .05 * sniff * sin(t * 6))), by(W0, [cos(.5 * wag), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0])], legs = [[.15, 0], [.15, PI], [-.16, PI], [-.16, 0]], U = legs.map(([lz, f]) => turnX(.27, lz, .5 * go * sin(ph + f)))
  return [...M, ...U.map(m => by(W0, m)), ...legs.map(([lz, f], i) => by(W0, by(U[i], turnX(.12, lz, max(0, cos(ph + f)) * .9 * go))))].flat()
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
export function bird(x, y, z, yaw, pitch, beat, spread) { // spread: from 0, wings folded to nothing at its sides, to 1
  const W0 = by(put(x, y, z, yaw), turnX(0, 0, -pitch)), a = spread * (.15 + .95 * sin(beat)), wing = s => { const m = by(W0, turnZ(.035 * s, .02, a * s)), k = .12 + .88 * spread; for (const r of [0, 4, 8]) { m[r + 3] += m[r] * .035 * s * (1 - k); m[r] *= k } return m }; return [W0, wing(1), wing(-1)].flat()
}

// A pigeon on its feet. `down` 0 to 1 is how far it has bent to peck, `look` where the head is turned, `step` a walk of a few centimetres.
export function pecker(x, y, z, yaw, { down = 0, look = 0, step = 0, bob = 0 }) {
  const W0 = put(x, y, z, yaw), body = by(W0, turnX(.09, 0, .42 * down + .04 * bob)), neck = by(by(body, turnY(0, .045, look)), turnX(.135, .045, 1.3 * down - .25 * bob)), leg = s => by(W0, turnX(.09, 0, .45 * sin(step * 2 * PI + (s > 0 ? 0 : PI)) * (step > 0 && step < 1 ? sin(PI * step) : 0)))
  return [leg(1), body, neck, leg(-1)].flat()
}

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
// On the ground nothing is done in a hurry: it looks about, takes a step or two, pecks once or twice, and stands
function stood(i, [x, z, a], t) {
  const T = 3.4 + .5 * h(i, 21), k = floor(t / T + i * .37), u = ((t / T + i * .37) % 1) * T, hop = j => [x + .09 * sin(j * 2.3 + i), z + .08 * sin(j * 1.7), a + .55 * sin(j * 1.1 + i)], A = hop(k), B = hop(k + 1), go = clamp((u - T + 1.15) / 1.1), step = go * go * (3 - 2 * go), r = h(i + 3, k % 977), look = j => (h(i + 5, j % 983) - .5) * (h(i + 3, (j - 1) % 977) < .3 ? 1.5 : .5), dip = c => smooth(c - .24, c - .02, u) * (1 - smooth(c + .1, c + .4, u))
  return { x: lerp(A[0], B[0], step), z: lerp(A[1], B[1], step), yaw: lerp(A[2], B[2], step), step: go, bob: go > 0 && go < 1 ? sin(go * 4 * PI) * sin(PI * go) : 0, down: r < .3 ? 0 : max(dip(.7), r > .6 ? dip(1.45) : 0), look: lerp(look(k), look(k + 1), smooth(.05, .4, u)) }
}
export function flock(away, ms) { // where each bird is now
  const t = ms / 1000; return HOME.map((_, i) => {
    const l = away[i], n = l.find(q => ms <= q[1]), at_ = n ? ms < n[0] + FLY ? n[2] : n[3] : l.last
    if (n && ms >= n[0]) { // it goes up from just where it stood, and comes down to just where it will stand
      const [up, down] = n, go = ms < up + FLY ? (ms - up) / FLY : ms > down - FLY ? (down - ms) / FLY : 2; if (go > 1) return null
      const back = ms > up + FLY, { x, z, yaw } = stood(i, at_, (back ? down : up) / 1000), u = go * go * (1.7 - .7 * go), q = [-13 + 5 * h(i, 3), 6.4 + 2 * h(i, 5), 15 + 4 * h(i, 7)], d = atan2(q[0] - x, q[2] - z) + (back ? PI : 0) - yaw
      return { fly: 1, x: lerp(x, q[0], u), y: lerp(.12, q[1], sin(u * PI / 2)), z: lerp(z, q[2], u ** 1.3), yaw: yaw + atan2(sin(d), cos(d)) * smooth(0, .2, go), pitch: (back ? -.25 : .7) * (1 - u) * smooth(0, .1, go), beat: t * 2 * PI * (6.4 + h(i, 9)), spread: smooth(0, .09, go) }
    }
    const before = l[(n ? l.indexOf(n) : l.length) - 1], calm = (before ? smooth(100, 700, ms - before[1]) : 1) * (n ? smooth(0, 500, n[0] - ms) : 1), g = stood(i, at_, t); return { ...g, down: g.down * calm, look: g.look * calm, bob: g.bob * calm }
  })
}
