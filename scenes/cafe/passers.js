// The people who go by. Nobody has a train to catch: they stroll, drift from side to side, stop to look at the flowers or in at a window,
// wait at the corner, meet somebody they know, and go on again. Each one's whole way is settled when they set out.
//
// They are worked out a quarter of an hour at a time. The even quarters stand on their own; an odd one fits itself in between its two
// neighbours. So any instant can be asked for alone, and whoever sets out knows of everybody they will meet on the way.
import { curve, dice, path } from '../../jam/people.js'
import { BLOCKS, NODES, left, right } from './ground.js'
import { RAMP, bearing, breathe, covered, rounded, turnTo } from './legs.js'
import { cover } from './rain.js'
import { hash } from './looks.js'
import { at } from './service.js'
const SEC = 1000, MINUTE = 60 * SEC, HOUR = 60 * MINUTE, BLOCK = 15 * MINUTE, LONGEST = 14.4 * MINUTE, GRID = 800, DS = .5, END = 4.3, TURN = 1400
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }, mix = (a, b, k) => a + (b - a) * k

// --- the ways they go: along the front of the terrace, round the corner, across the road, and up and down the two streets
const way = (...n) => path(n.map(k => NODES[k] || k)), back = l => path([...l.points].reverse()), a1 = way('farL', 'midL', 'L2', 'L1', 'gapL', 'K1', 'K2', 'K3', 'K4', 'R0', 'R1', 'RL', 'R2', 'R3', 'midR', 'farR'), a1b = way('farR', 'midR', 'X1', 'X2', 'X3', 'R0', 'K4', 'K3', 'K2', 'K1', 'gapL', 'L1', 'L2', 'midL', 'farL'), a4 = way('farL', 'midL', 'L2', 'L1', 'gapL', [-3.5, 9.3], [-3.75, 8.45], [-4.6, 7.9], [-6, 7.7], 'west', [-11.4, 7.9]), a5 = way('farR', 'midR', 'X1', 'X2', 'X3', 'R0', [4.3, 9.6], [4.35, 8.4], [5, 7.3], [6.2, 6.95], [8.4, 6.9], [11.3, 6.9]), a5b = way([11.3, 6.9], [8.4, 6.9], [6.2, 6.95], [5, 7.3], [4.35, 8.4], [4.3, 9.6], 'R0', 'R1', 'RL', 'R2', 'R3', 'midR', 'farR')
const a2 = way('oppR', 'O1', 'O2', 'E2', [11.4, 8.8]), a3 = way('oppL', 'oppL2', 'oppL3', [-20.8, 18.4]), a6 = path([left(62, 2.2), left(24, 2.2), left(17, 5.5), left(13.6, 9.4), left(13, 9.8), [-20.9, 18.6]]), a7 = path([right(62, 2.0), right(26, 2.2), right(18, 6), right(13.2, 9.4), right(10.5, 9.4), [9.4, 11.9], [9.7, 9.3], [11.4, 8.8]]), a8 = path([left(64, 7), left(42, 6), left(31, 2), left(30, .3)]), a9 = path([right(64, 10.5), right(33, 10.8), right(29, 13.2), right(26.4, 14.8)]), a10 = path([right(64, 3), right(44, 5), right(27, 11), right(24, 13), right(21.6, 14.7)])
const both = (name, l, share, m = back(l)) => [{ name, line: l, share, back: name + 'b' }, { name: name + 'b', line: m, share, back: name }], NEAR = [...both('a1', a1, 1, a1b), ...both('a4', a4, 1), ...both('a5', a5, 1, a5b)], FAR = [...both('a2', a2, 1.1), ...both('a3', a3, .9), ...both('a6', a6, 1.5), ...both('a7', a7, 1.5), ...both('a8', a8, 1.2), ...both('a9', a9, .9), ...both('a10', a10, 1.2)], WAYS = Object.fromEntries([...NEAR, ...FAR].map(w => [w.name, w]))

// --- what there is to stop for: where one stands, what one looks at, what one does there, for how long, and when it is there
const day_ = (a, b) => (ms, end) => ms > a && end < b, seated = (table, who) => (ms, end, day) => day.sittings.some(s => s.table === table && s.a + 40 * SEC < ms && s.z - 60 * SEC > end && (!who || s.members.some(m => m.id === who && m.doing === 'read'))), PLACES = [
  { at: [-4.72, 8.2], see: [-6.0, 8.75], do: 'flowers', stay: [12, 55], ok: day_(at(8, 6), at(19, 8)), w: 1.2 }, { at: [-5.7, 7.72], see: [-6.05, 8.9], do: 'flowers', stay: [12, 45], ok: day_(at(8, 6), at(19, 8)), w: .7 },
  { at: [-6.25, 7.75], see: [-7.3, 9.75], do: 'poster', stay: [16, 62], w: 1.1 },
  { at: [-1.75, 7.78], see: [-1.1, 6.4], do: 'birds', stay: [10, 42], birds: 1, w: .8 }, { at: [2.15, 7.72], see: [1.7, 6.4], do: 'birds', stay: [12, 50], birds: 1, w: 1 }, { at: [.05, 7.75], see: [.3, 6.4], do: 'birds', stay: [8, 24], birds: 1, w: .45 },
  { at: [4.55, 8.72], see: [2.6, 3], do: 'wait', stay: [10, 48], w: 1.1 }, { at: [-3.35, 8.45], see: [-2.6, 3], do: 'wait', stay: [8, 34], w: .8 }, { at: [5.7, 11.35], see: [7.2, 7], do: 'wait', stay: [10, 60], w: .9 }, { at: [-4.45, 11.75], see: [-7, 9.5], do: 'wait', stay: [10, 55], w: .9 },
  { at: [-3.4, 9.05], see: [-2.3, 9.8], do: 'chat table', stay: [16, 58], ok: seated('t1'), w: 1.3 }, { at: [3.62, 9.3], see: [2.5, 10.1], do: 'chat table', stay: [16, 60], ok: seated('t4'), w: 1.3 }, { at: [.72, 8.72], see: [1.4, 9.85], do: 'peer', stay: [6, 13], ok: seated('t2', 'reader'), w: 1.1 }, { at: [4.75, 12.35], see: [3.6, 12.9], do: 'chat table', stay: [10, 50], ok: seated('t3'), w: 1 }
]
// Shop windows and doorways down both streets, on either side.
for (const side of [left, right]) { for (const s of [16.5, 21.5, 28, 34, 40, 47, 54]) PLACES.push({ at: side(s, 1.0), see: side(s, -1.5), out: side(s - 2, 7), do: 'window', stay: [9, 48], long: .3, w: 1 }); for (const s of [19, 25, 31, 38, 45, 53]) PLACES.push({ at: side(s, 10.55), see: side(s, 13), out: side(s - 2, 4), do: 'window', stay: [9, 48], long: .3, w: 1 }); for (const s of [23, 36, 50]) PLACES.push({ at: side(s, 2.9), see: side(s - 6, 6), do: 'wait', stay: [10, 60], long: .36, w: .7 }) }
const reach = (l, [x, z]) => { let best = 9, s = 0; for (let d = END + 2.4; d < l.length - END - 2.4; d += .1) { const p = l.at(d), e = Math.hypot(p.x - x, p.y - z); if (e < best) { best = e; s = d } } if (best > 2.9) return null; const p = l.at(s), f = l.facing(s); return { s, lat: (x - p.x) * f.dy - (z - p.y) * f.dx } }
for (const w of Object.values(WAYS)) w.stops = PLACES.map((p, i) => { const r = reach(w.line, p.at); return r && { ...r, i, p } }).filter(Boolean)

// --- how many come, by the hour: people who set out in a minute
const near = curve([[4, .05], [5.5, .4], [7, 1.9], [8, 3.1], [9.4, 2.9], [11.9, 3.1], [14, 2.8], [16.6, 3], [16.85, 1.4], [17.02, 1.4], [17.3, 3.1], [19, 3], [21, 2.4], [23, 1.7], [24.5, .9], [26, .15], [27.7, .05]]), far = curve([[4, 0.11], [6, 1.12], [8, 9.41], [10, 9.63], [12.5, 10.08], [14.5, 9.41], [16.5, 12.88], [18.6, 12.88], [20.5, 8.4], [22.5, 5.6], [24, 2.24], [26, 0.34], [27.7, 0.11]]), paired = curve([[7, .08], [12, .16], [15, .2], [18, .28], [20, .5], [24, .5], [26, .3]])

// Between the tables and the kerb there is less room to spread out.
export const tight = (x, y) => { const s = (x - 1) * .47 + (y - 12.5) * .883, o = (x - 1) * .883 - (y - 12.5) * .47; return x < 1 ? 1 - .6 * smooth(1.3, .7, Math.hypot(x + 3.55, (y - 9.7) * .8)) : 1 - .72 * smooth(.6, 2.4, s) * smooth(12, 10, s) * smooth(5.4, 4.6, o) }

// The middle of each way, its direction, its room, and how far a couple must go one behind the other there, every quarter of a metre: everybody who goes that way reads them from here.
const STEP = .25; for (const w of Object.values(WAYS)) { const l = w.line, n = Math.ceil(l.length / STEP), M = w.mid = new Float32Array((n + 2) * 6); for (let i = 0; i <= n + 1; i++) { const d = Math.min(l.length, i * STEP), p = rounded(l, d); const f = bearing(l, d); M.set([p.x, p.y, f.dx, f.dy, tight(p.x, p.y), 0], i * 6) } for (let i = 0; i <= n + 1; i++) { let a = 0, b = 0; for (let j = -12; j <= 12; j++) { const c = 13 - Math.abs(j); a += c * (1 - M[clamp(i + j, 0, n + 1) * 6 + 4]); b += c } M[i * 6 + 5] = smooth(.05, .5, a / b) } }

// --- one way through the picture, drawn once: `lat` is how far to the right of the middle, and it wanders; near each stop it goes over to where one stands
function track({ line: l, mid: M }, lat, stops, turnAt, a, b, extra) { // extra: a companion, who walks at the left hand
  const full = turnAt ? 2 * turnAt : l.length, n = Math.ceil(full / DS), X = new Float32Array(n + 1), Z = new Float32Array(n + 1), A = new Float32Array(n + 1)
  for (let i = 0; i <= n; i++) {
    const s = Math.min(full, i * DS); let e = s; if (extra) for (const q of stops) if (q.see) e -= .74 * smooth(3.2, .25, Math.abs(s - q.s)) // she stands beside him, not behind
    if (extra) { const v = clamp(s, 0, l.length) / STEP, i6 = Math.floor(v) * 6 + 5, near_ = Math.max(0, ...stops.map(q => q.see ? smooth(3.2, .25, Math.abs(s - q.s)) : 0)); e -= .7 * (1 - near_) * (M[i6] + (M[i6 + 6] - M[i6]) * (v % 1)) }
    const hom = turnAt && s > turnAt, u = clamp(hom ? full - s : e, 0, l.length) / STEP, j = Math.floor(u) * 6, g = u % 1, m = q => M[j + q] + (M[j + 6 + q] - M[j + q]) * g, t = m(4)
    let k = clamp(lat + .24 * Math.sin(s / 2.1 + a) + .13 * Math.sin(s / 1.13 + b), .04, .92) * t * (hom ? -1 : 1); if (extra) k -= .58 * t
    for (const q of stops) { const to = q.lat - (extra && !q.see ? .7 : 0), w = smooth(1.3 + 1.5 * Math.abs(to - k), .25, Math.abs(s - q.s)); k = mix(k, to, w) }
    X[i] = m(0) + m(3) * k; Z[i] = m(1) - m(2) * k
  }
  // brushed smooth, so that the ground goes by evenly on the inside of a bend as well
  for (let q = 0; q < 4; q++) for (const P of [X, Z]) { let was = P[0]; for (let i = 1; i < n; i++) { const now = P[i]; P[i] = (was + 2 * now + P[i + 1]) / 4; was = now } }
  for (let i = 1; i <= n; i++) A[i] = A[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1])
  return { X, Z, A, n, full }
}
const curveAt = (P, u, n) => { const i = Math.min(n - 1, Math.max(0, Math.floor(u))), f = u - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))) }
const arcOf = (T, s) => { const u = clamp(s / DS, 0, T.n), i = Math.min(T.n - 1, Math.floor(u)); return T.A[i] + (T.A[i + 1] - T.A[i]) * (u - i) }, sOf = (T, arc) => { let a = 0, b = T.n; while (b - a > 1) { const m = (a + b) >> 1; if (T.A[m] <= arc) a = m; else b = m } return (a + clamp((arc - T.A[a]) / (T.A[b] - T.A[a] || 1))) * DS }
const spot = (T, s) => { const u = clamp(s / DS, 0, T.n); return [curveAt(T.X, u, T.n), curveAt(T.Z, u, T.n)] }, faces = (T, s, lo, hi) => { const [a, b] = spot(T, Math.max(lo, s - .65)), [c, d] = spot(T, Math.min(hi, s + .65)); return Math.atan2(c - a, d - b) }

// Where somebody is on their way, and what they are doing there. `who` is 0, or 1 for a companion, who drops behind a little and catches up again.
const lagOf = (p, t) => 420 + 330 * Math.sin(t / 5300 + p.a) + 120 * Math.sin(t / 2100 + p.b)
export function whereOn(p, t, who = 0) {
  if (who) t = Math.max(p.from, t - lagOf(p, t)); const { legs } = p; if (t < p.from || t >= p.to) return null; let i = 0; while (i < legs.length - 1 && t >= legs[i].to) i++
  const l = legs[i], T = p.T, U = who ? p.U : T, since = t - l.from, left = l.to - t
  if (l.stay) {
    const [x, z] = spot(U, l.s), yaw = l.yaw[who], a = legs[i - 1], b = legs[i + 1]; let y = yaw; if (a && since < TURN) y = turnTo(a.stay ? a.yaw[who] : faces(U, a.s1, a.s0, a.s1), y, smooth(0, TURN, since)); if (b && !b.stay && left < TURN) y = turnTo(y, faces(U, b.s0, b.s0, b.s1), smooth(TURN, 0, left))
    return { x, y: z, yaw: y, walking: false, walked: 0, toGo: 0, s: l.s, doing: l.doing[who], since, left, before: a?.stay ? a.doing[who] : undefined, after: b?.stay ? b.doing[who] : undefined, pace: 0, gait: l.v }
  }
  const T0 = arcOf(T, l.s0), n = arcOf(T, l.s1) - T0, s = sOf(T, T0 + breathe(covered(since, l.to - l.from, n, l.r0, l.r1), n, l.seed)), [x, z] = spot(U, s), u0 = who ? arcOf(U, l.s0) : T0, u = arcOf(U, s)
  return { x, y: z, yaw: faces(U, s, l.s0, l.s1), walking: true, walked: l.r0 ? u - u0 : u - u0 + 9, toGo: l.r1 ? arcOf(U, l.s1) - u : 9, s, since, left, pace: l.v, gait: l.v }
}

// What nobody can walk or stand in: tables, trees, the pillar, the flower stall and the woman who keeps it.
const SOLID = [...BLOCKS, [-6.75, 9.62, .5], [-6.1, 9.45, .55], [-5.45, 9.28, .5], [-5.08, 9.75, .34], [-5.95, 8.72, .42], [-6.65, 8.95, .34], [-5.4, 8.72, .34]].filter(([x, z]) => z < 30), free = (T, a = 0, b = T.n) => { for (let i = Math.max(0, a); i <= Math.min(T.n, b); i++) for (const [x, z, r] of SOLID) if (Math.abs(T.X[i] - x) < r + .15 && Math.hypot(T.X[i] - x, T.Z[i] - z) < r + .15) return false; return true }
for (const w of Object.values(WAYS)) w.stops = w.stops.filter(q => { const s = [{ s: q.s, lat: q.lat, see: q.p.see }], a = Math.floor(q.s / DS) - 14, ok = free(track(w, .42, s, 0, 1, 2), a, a + 28); q.pair = ok && free(track(w, .76, s, 0, 1, 2, 1), a, a + 28); return ok })
// --- somebody sets out
const time = (n, v, r0, r1) => n / v * 1000 + (r0 + r1) / 2
function person(R, w, from, k, tryN, day, sky, friend, door) {
  const r = (...q) => R(k, tryN, ...q), h = from / HOUR + 4, two = !friend && R(k, 'two') < paired(h), id = friend ? k : 'q' + k, brolly = R(k, 'brolly') < (sky.cover > .5 ? .85 : .65), line = w.line
  const old = R(k, 'old') < .13, v0 = friend?.v ?? (old ? .46 + .14 * r('v') : .67 + .47 * r('v') ** 1.05) * (two ? .92 : 1), lat = two ? .76 : .42 + .22 * (r('lat') * 2 - 1), a = R(k, 'a') * 6.28, b = R(k, 'b') * 6.28, r1 = hash(id + 'u1')
  // the rain they set out into, and the rain that will catch them on the way
  const wet = day.showers.find(([x, y]) => from > x - 5 * SEC && from < y - 40 * SEC), catches = day.showers.map(([x, y]) => [x + (22 + 75 * r1) * SEC - 1000, y]).find(([x]) => x > from + 4 * SEC)
  if (wet && R(k, 'stays in') < (brolly ? .25 : .62)) return null
  // what they stop for
  let picks = [], wait = 0; const many = !w.stops.length || tryN > 2 ? 0 : wet ? brolly ? .4 + 1.3 * r('many') : 1.2 : w.near ? 1.2 + 2.4 * r('many') : 1.6 + 1.7 * r('many'), seenAt = s => from + arcGuess(s, v0)
  if (friend) picks = [friend.stop]
  else if (many || tryN > 2 && tryN < 6 && !wet) {
    const pool = w.stops.map(q => ({ ...q, u: r('pick', q.i) ** (1 / (q.p.w * (w.near && q.s > 40 && q.s < line.length - 40 ? 2.4 : 1))) })).sort((x, y) => y.u - x.u)
    for (const q of pool) { if (picks.length >= Math.round(many)) break; if (two && !q.pair) continue; if (picks.some(o => Math.abs(o.s - q.s) < 5.5)) continue
      if (wet && (q.p.at[1] < 12.6 || !brolly && !q.p.out)) continue
      const dry = wet && !brolly, long = dry ? Math.min(60 + 240 * r('waits', q.i), Math.max(20, (wet[1] - seenAt(q.s)) / SEC)) : q.p.long && r('long', q.i) < q.p.long ? 75 + 290 * r('how long', q.i) ** 1.6 : q.p.stay[0] + (q.p.stay[1] - q.p.stay[0]) * r('stay', q.i) ** 1.2, dur = long * (sky.cold > .6 ? .75 : 1) * SEC, t0 = seenAt(q.s) - 25 * SEC, t1 = seenAt(q.s) + 90 * SEC + dur + wait
      if (q.p.ok && !q.p.ok(t0, t1, day)) continue; if (q.p.birds && (t0 < at(7, 20) || t1 > at(18, 40) || sky.falls.length)) continue; if (q.p.at[1] < 12.6 && t1 > at(16, 58) && t0 < at(17, 1, 30)) continue
      picks.push({ s: q.s, lat: q.lat, dur, doing: dry ? 'doorway' : q.p.do, see: dry ? q.p.out : q.p.see, i: q.i }); wait += dur }
    // or for nothing at all: the time, the sky, a hat, a word that will not wait
    if (!wet && (tryN > 2 || r('idle') < (w.near ? .6 : .55))) { const s = END + 3 + (line.length - 2 * END - 6) * r('idle at'), p = line.at(s), front = Math.abs(p.x) < 4 && p.y < 9.6; if (!front && !picks.some(o => Math.abs(o.s - s) < 5.5)) picks.push({ s, lat: (two ? .8 : .5) * tight(p.x, p.y), dur: (two ? 9 + 22 * r('idle for') : 4.5 + 7 * r('idle for')) * SEC, doing: two ? 'talk' : ['the time', 'look up', 'hat', 'the time'][Math.floor(4 * r('idle do'))], i: -1 }) }
    if (door) picks = [...picks.filter(q => q.s < door.s - 3), door]; picks.sort((x, y) => x.s - y.s)
  }
  // Now and then somebody has forgotten something, and goes back the way he came.
  const forgets = !two && !friend && !wet && !catches && !w.near && tryN < 2 && R(k, 'forgets') < .035 ? line.length * (.35 + .3 * r('forgets at')) : 0; if (forgets) picks = [...picks.filter(q => q.s < forgets - 6), { s: forgets, lat: 0, dur: 5200, doing: 'forgot', i: -1 }]
  const T = track(w, lat, picks, forgets, a, b), U = two ? track(w, lat, picks, forgets, a, b, 1) : null, p = { id, w, from, T, U, two, brolly, a, b, late: from > at(20) || from < at(6, 30), old: old && !friend, legs: [], lat }, full = T.full
  // the walk itself: from stop to stop, and an unlooked-for one where the rain begins
  let t = from, s0 = 0, v = wet ? brolly ? Math.min(.95, v0 * 1.12) : 1.1 : v0, r0 = 0; const quick = brolly ? Math.min(.98, v0 * 1.15) : 1.32 + .16 * r('runs')
  const stay = (s, dur, doing, see, i) => {
    const says = U && see && r('says', s) < .55, y = [0, 1].map(q => { if (q && !U) return 0; const S = q ? U : T, [x, z] = spot(S, s), o = U && spot(q ? T : U, s), on = faces(S, s, Math.max(0, s - .7), s), other = o && Math.atan2(o[0] - x, o[1] - z); if (see) return q && says ? turnTo(Math.atan2(see[0] - x, see[1] - z), other, .6) : Math.atan2(see[0] - x, see[1] - z); if (o && doing === 'talk') return turnTo(other, on, .25); return on + (r('aside', s) - .5) * .8 })
    p.legs.push({ stay: 1, from: t, to: t + dur, s, doing: [doing, says ? 'talk' : doing], yaw: y, v, i }); t += dur; r0 = RAMP }
  const walk = (s1, r1) => { const n = arcOf(T, s1) - arcOf(T, s0), dt = time(n, v, r0, r1); p.legs.push({ from: t, to: t + dt, s0, s1, v, r0, r1, seed: r('breath', s0) }); t += dt; s0 = s1 }
  let i = 0; for (; i < picks.length; i++) {
    const q = picks[i]; if (q.s - s0 < 2.2 || full - q.s < 2.5 || q === door) continue
    if (catches && t + time(arcOf(T, q.s) - arcOf(T, s0), v, r0, RAMP) > catches[0]) break // the rain finds them before they get there
    walk(q.s, RAMP); let dur = Math.round(q.dur); if (catches && t + dur > catches[0]) dur = Math.max(1500, catches[0] - t + (brolly ? 2800 : 900 + 1800 * r('drops'))); stay(q.s, dur, q.doing, q.see, q.i); if (catches && t > catches[0]) { v = quick; break }
  }
  if (catches && t <= catches[0] && t + time(arcOf(T, full) - arcOf(T, s0), v, r0, 0) > catches[0]) { // it begins to rain: they stop, look up, and put an umbrella up or make a run for it
    const s = sOf(T, arcOf(T, s0) + v * Math.max(0, catches[0] - t - (r0 + RAMP) / 2) / 1000); if (s - s0 > 1.6 && full - s > 3) { walk(s, RAMP); stay(s, brolly ? 3400 : 1900 + 1500 * r('drops'), brolly ? 'brolly' : 'drops', null, -1) } v = quick }
  // those who have no umbrella make for a doorway, if there is one ahead, and wait there for the worst to be over
  if (catches && !brolly && v === quick) { if (!door) { const q = tryN < 3 && r('doorway') < .75 && w.stops.find(q => q.p.out && q.s > s0 + 4 && q.s < s0 + 34 && q.s < full - 4); if (q) return person(R, w, from, k, tryN, day, sky, friend, { s: q.s, lat: q.lat, doing: 'doorway', see: q.p.out, i: q.i }) } else if (door.s > s0 + 2.2) { walk(door.s, RAMP); stay(door.s, clamp(catches[1] - t + 40 * SEC * r('peeps out'), 20 * SEC, (70 + 190 * r('doorway for')) * SEC), 'doorway', door.see, door.i); v = t > catches[1] ? v0 : 1.1 } }
  walk(full, 0)
  // what was guessed about the time of day must still be true now that it is known
  for (const l of p.legs) if (l.stay && l.i >= 0) { const q = PLACES[l.i]; if (l.doing[0] === q.do && q.ok && !q.ok(l.from - 2000, l.to + 2000, day) || q.at[1] < 12.6 && l.to > at(16, 58, 20) && l.from < at(17, 1)) return 0 }
  if (!free(T) || U && !free(U)) return 0
  p.to = Math.round(t); if (p.to - p.from > LONGEST) { if (tryN < 3) return 0; return null }
  // where they are every eight tenths of a second, to see whom they would meet
  p.g0 = Math.ceil(from / GRID); const m = Math.max(0, Math.floor(p.to / GRID) - p.g0 + 1); p.G = [0, 1].slice(0, two ? 2 : 1).map(q => { const g = new Float32Array(m * 3); for (let i = 0; i < m; i++) { const e = whereOn(p, (p.g0 + i) * GRID, q); if (e) { g[i * 3] = e.x; g[i * 3 + 1] = e.y; g[i * 3 + 2] = e.walking ? 1 : 0 } else g[i * 3] = 1e4 } return g })
  return p
}
const arcGuess = (s, v) => s / v * 1000
// Would these two be in each other's pocket for more than a moment? Passing by is all right: they step aside for one another.
function clash(p, q) {
  const a = Math.max(p.g0, q.g0), b = Math.min(p.g0 + p.G[0].length / 3, q.g0 + q.G[0].length / 3); if (a >= b) return false; let close = 0
  for (let t = a; t < b;) { let d = 1e9; for (const g of p.G) for (const h of q.G) { const i = (t - p.g0) * 3, j = (t - q.g0) * 3, e = Math.hypot(g[i] - h[j], g[i + 1] - h[j + 1]); if (e < .52 && (e < .3 || !g[i + 2] || !h[j + 2] || close)) close++; else if (e < .52) close += .6; d = Math.min(d, e) } if (close > 2.5) return true; t += d > 4 ? Math.floor((d - 1) / 2.2) : 1 }
  return false
}
// Nobody walks through a horse, a bicycle or a dog, nor through somebody who has stopped there for a good while.
function blocked(p, day) {
  const m = p.G[0].length / 3, t0 = p.g0 * GRID, t1 = t0 + m * GRID
  for (const v of day.wagons) {
    if (v.b < t0 || v.a > t1) continue; const [L, W, ahead] = v.space, i0 = Math.max(0, Math.floor((v.a - t0) / GRID)), slack = v.p.legs ? .1 : .7
    for (let i = i0; i < m && t0 + i * GRID < v.b; i++) for (const e of [0, 1]) {
      const c = Math.round((t0 + i * GRID - v.g) / GRID * 2 + e) * 3, V = v.G; if (c < 0 || c >= V.length || V[c] > 9e3) continue
      for (const g of p.G) { const j = Math.min(m - 1, i + e), ex = (g[i * 3] + g[j * 3]) / 2 - V[c], ey = (g[i * 3 + 1] + g[j * 3 + 1]) / 2 - V[c + 1]; if (Math.abs(ex) > 6 || Math.abs(ey) > 6) continue; const fx = Math.sin(V[c + 2]), fy = Math.cos(V[c + 2]), u = Math.max(0, Math.abs(ex * fx + ey * fy - ahead) - L - slack), n = Math.max(0, Math.abs(ex * fy - ey * fx) - W); if (Math.hypot(u, n) < .55) return true } }
  }
  for (const [x, z, r, a, b] of day.standing) { if (b < t0 - 3000 || a > t1 + 3000) continue; for (const g of p.G) for (let i = Math.max(0, Math.floor((a - 3000 - t0) / GRID)); i < m && t0 + i * GRID < b + 3000; i++) { const ex = Math.abs(g[i * 3] - x), ez = Math.abs(g[i * 3 + 1] - z); if (ex > 3) { i += Math.floor((ex - 2) / 1.2); continue } if (Math.hypot(ex, ez) < (g[i * 3 + 2] ? r : .72)) return true } }
  return false
}
for (const w of NEAR) w.near = 1
export { WAYS }
export function passers(day, sky, seed, spotOn, spaceOf) {
  const R = dice(seed), blocks = new Map(), pick = (list, r) => { let q = r * list.reduce((a, w) => a + w.share, 0); return list.find(w => (q -= w.share) < 0) || list[0] }, known = { showers: sky.showers, sittings: day.sittings, wagons: day.wagons.map(({ p }) => { const a = p.from ?? p.legs[0].to, b = p.to ?? p.legs.at(-1).from + 20000, g = Math.floor(a / GRID) * GRID, G = new Float32Array(Math.ceil((b - g) / GRID * 2 + 1) * 3); for (let i = 0; i < G.length; i += 3) { const c = spotOn(p, g + i / 6 * GRID); G.set(c ? [c.x, c.y, c.yaw] : [1e4, 0, 0], i) } return { p, a, b, g, G, space: spaceOf(p) } }), standing: day.standing }
  // A quarter is made person by person, so that the next one can be got ready a little at a time while this one is being watched.
  const making = new Map(), work = b => { if (blocks.has(b) || b < 0 || b >= 96) return false; let g = making.get(b); if (!g) making.set(b, g = make(b)); if (g.next().done) making.delete(b); return true }
  const block = b => { while (work(b)); return blocks.get(b) || [] }
  function* make(b) {
    const here = [], others = b % 2 ? [...block(b - 1), ...block(b + 1)] : [], fits = (p, but) => { const all = but ? [...here, ...others].filter(q => q !== but) : null; return !blocked(p, known) && !(all || here).some(q => clash(p, q)) && !(all ? false : others.some(q => clash(p, q))) }
    for (let m = 0; m < BLOCK / MINUTE; m++) { const T = b * BLOCK + m * MINUTE, h = T / HOUR + 4; if (h > 27.75) break
      for (const [set, rate, tag] of [[NEAR, near(h), 'n'], [FAR, far(h), 'f']]) { const n = Math.floor(rate) + (R(b, m, tag, 'one more') < rate % 1 ? 1 : 0)
        for (let i = 0; i < n; i++) { const k = b + '.' + m + tag + i, w = pick(set, R(k, 'way')); let p = null
          for (let q = 0; q < 7 && !p; q++) { const from = Math.floor(T + Math.min(MINUTE - 1, MINUTE * (i + R(k, q, 'from')) / n)), e = person(R, w, from, k, q, known, sky); if (e === null) break; if (e && fits(e)) p = e }
          if (p) { here.push(p); meet(p, k, here, fits) } yield
        } } }
    blocks.set(b, here)
  }
  // Somebody they know comes along while they stand there, and stays for a word or two.
  function meet(p, k, here, fits) {
    if (p.two || R(k, 'meets') > .55) return; const j = p.legs.findIndex(l => l.stay && l.to - l.from > 34 * SEC && l.i >= 0 && !['chat table', 'peer'].includes(l.doing[0])); if (j < 0) return; const l = p.legs[j], [x, z] = spot(p.T, l.s)
    for (const w of [WAYS[p.w.back], ...(p.w.near ? NEAR : FAR)]) {
      if (w === p.w) continue; const r = w.stops.find(q => q.i === l.i); if (!r) continue; const f = w.line.facing(r.s), s = r.s - .74, q = w.line.at(s), v = .6 + .35 * R(k, 'friend v'), lat = (x - q.x) * f.dy - (z - q.y) * f.dx + .1, comes = l.from + (9 + 14 * R(k, 'friend comes')) * SEC; if (comes > l.to - 16 * SEC) return
      const probe = person(R, w, 0, k + '+f', 0, { showers: [] }, sky, { v, stop: { s, lat, dur: 1000, see: [x, z], doing: 'talk', i: -1 } }); if (!probe) continue; const arrives = probe.legs[0].to, from = Math.floor(comes - arrives); if (from < Math.floor(p.from / BLOCK) * BLOCK) return
      if (known.showers.some(([a, e]) => e > from && a < l.to + 5 * MINUTE)) return
      const goes = l.to + (R(k, 'who goes') < .5 ? -1 : 1) * (1.6 + 5 * R(k, 'goes')) * SEC, e = person(R, w, from, k + '+f', 0, { showers: [] }, sky, { v, stop: { s, lat, dur: Math.max(9 * SEC, goes - comes), see: [x, z], doing: 'talk', i: -1 } }); if (!e || e.to > (Math.floor(p.from / BLOCK) + 2) * BLOCK - 2000 || !fits(e, p)) return
      const [X, Z] = spot(e.T, s), split = comes - 700, yaw = Math.atan2(X - x, Z - z), until = Math.min(l.to, e.legs[1].to - 400); if (split - l.from < 3000 || until - split < 7000) return
      const talk = { ...l, from: split, to: until < l.to - 3500 ? until : l.to, doing: ['talk', 'talk'], yaw: [yaw, yaw] }, rest = talk.to < l.to ? [{ ...l, from: talk.to }] : []; p.legs.splice(j, 1, { ...l, to: split }, talk, ...rest); here.push(e); return
    }
  }
  let slot = -1, now = [] // those who are about in this quarter of a minute
  return {
    block,
    at(t) {
      const out = [], b = Math.floor(t / BLOCK), next = b + 1, k = Math.floor(t / 15000); if (k !== slot) { now = [...block(b - 1), ...block(b)].filter(p => p.from <= (k + 1) * 15000 && p.to + 1000 >= k * 15000); slot = k }
      for (const p of now) {
        const e = whereOn(p, t); if (!e) continue; const len = p.T.full, edge = e.s < END || len - e.s < END, one = { ...e, id: 'p' + p.id, crowd: true, edge, brolly: p.brolly, late: p.late, old: p.old }; out.push(one)
        if (p.two) { const f = whereOn(p, t, 1); if (f) { out.push({ ...f, id: 'p' + p.id + '+', crowd: true, with: 'p' + p.id, edge: f.s < END || len - f.s < END || edge, brolly: false, share: p.brolly, late: p.late }); one.arm = 1 } }
      }
      if (next % 2) work(next + 1) || work(next); else work(next); return out
    }
  }
}
