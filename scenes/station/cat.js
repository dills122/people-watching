// Dinah, the station's mouser. By day she has the information desk: she naps on the counter, washes, watches, walks round it, or goes in behind
// it to her basket. When the last people have gone the hall is hers. She gets down and sits by the clock that lies in the polished floor, because
// its hand moves like a mouse; when the mops come she watches from the dry side, and afterwards she makes her round.
// Where she is follows from the day and the clock alone. She asks nothing of the crowd, and nobody in the crowd knows about her.
import { thing } from './figure.js'
import { mixed } from './motion.js'
import { KIOSK, PI, TAU, clamp, lerp, smooth } from './view.js'

const at = (h, m = 0) => ((h + m / 60 - 4 + 24) % 24) * 3600, TOP = 1.13, SIZE = 1.45, PACE = 0.55, READY = 1.1, FLY = 0.5   // the height of the counter; a little larger than life, or nobody would find her
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, round = (an, r) => [KIOSK[0] + Math.cos(an) * r, KIOSK[1] + Math.sin(an) * r]
const desk = (an, dir) => ({ on: 'desk', an, at: round(an, 2.52), up: TOP, dir: Math.atan2(Math.cos(an), Math.sin(an)) + dir }), floor = (x, z, dir) => ({ on: 'floor', at: [x, z], up: 0, dir })
// Between the places where people lean on the counter; inside it; and on the floor, which she only visits at night.
export const SPOTS = { front: desk(-1.4, 0.75), left: desk(-2.05, -0.7), right: desk(-0.72, 0.6), basket: { on: 'inside', an: -1.4, at: round(-1.4, 1.55), up: 0.42, dir: 0 }, clock: { ...floor(0.45, 17.95, -PI / 2 - 0.1), side: -1 }, dry: floor(-7.7, 20.9, 2.2), middle: floor(3.9, 37.4, PI + 0.5) }
const DOWN = round(-1.4, 3.42), WAYS = { clock: [DOWN, [-2.6, 25.5], [0.4, 21.8], [1.3, 18.9]], dry: [[-0.6, 19.6], [-4.4, 19.8]], middle: [[-9.3, 26], [-9.6, 34.2], [-5.8, 39.8], [0.2, 40.6]], front: [[4.6, 32.4], [1.6, 28.6], [-1.6, 27.7], DOWN] }

// ---- from one place to the next ----
const long = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l }
function bend(p) { for (let k = 0; k < 3; k++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]]; if (i) q.push([lerp(a[0], b[0], 0.25), lerp(a[1], b[1], 0.25)]); if (i < p.length - 2) q.push([lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75)]) } q.push(p.at(-1)); p = q } return p }
function along(p, d) { for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], l = Math.hypot(bx - ax, bz - az); if (d <= l || i === p.length - 1) { const k = l ? clamp(d / l) : 1; return [lerp(ax, bx, k), lerp(az, bz, k)] } d -= l } return p[0] }
const heading = (p, L, d) => { const [ax, az] = along(p, Math.max(0, d - 0.12)), [bx, bz] = along(p, Math.min(L, d + 0.12)); return Math.atan2(bx - ax, bz - az) }
// She gets up, stretches if she has slept, goes, and takes her time sitting down. off and onto: a jump, from one height to another.
function trip(a, b, slept) {
  const A = SPOTS[a], B = SPOTS[b], leap = (A.on === 'floor') !== (B.on === 'floor') || A.on === 'inside' || B.on === 'inside'; let path
  if (A.on === 'desk' && B.on === 'desk') path = Array.from({ length: 24 }, (_, i) => round(lerp(A.an, B.an, i / 23), 2.52))
  else if (A.on === 'inside' || B.on === 'inside') path = [A.at, A.at]
  else path = bend(A.on === 'desk' ? [...WAYS[b], B.at] : [A.at, ...WAYS[b], ...(B.on === 'desk' ? [] : [B.at])])
  const L = long(path), walks = L > 0.01, T = { rise: 1.9, stretch: slept ? 2.6 : 0, off: leap && A.on !== 'floor' ? READY + FLY + 0.35 : 0, walk: walks ? L / PACE + 1.2 : 0, onto: leap && A.on === 'floor' ? READY + FLY + 0.35 : 0, sit: 2.4 }, from = {}; let t = 0; for (const k in T) { from[k] = t; t += T[k] }
  return { path, L, T, from, lasts: t }
}

// ---- her day: a list of places, each from when she sets off for it until she leaves it again ----
const days = new Map()
export function dayOf(day) {
  let list = days.get(day); if (list) return list
  const die = (...k) => mixed('Dinah', day, ...k) % 9973 / 9973, here = () => list.at(-1); list = [{ k: 'basket', t0: -1e5, t1: -1e5, nap: true }]
  const go = (k, t, o) => { const was = here(), m = trip(was.k, k, was.nap && t - was.t1 > 500); list.push({ k, t0: t, t1: t + m.lasts, was, trip: m, ...o }) }
  // On the desk from before the first commuters until the last train: naps of an hour or so, and short spells of looking about.
  let t = at(5, 14) + die('up') * 900, i = 0
  while (t < at(0, 30)) { const was = here().k, others = was === 'basket' ? ['front'] : was === 'front' ? ['left', 'right', 'left', 'right', 'basket'] : ['front', 'front', was === 'left' ? 'right' : 'left'], k = others[Math.floor(die('where', i) * others.length)], nap = k !== 'basket' && die('nap', i) < 0.58; go(k, t, { nap }); t += k === 'basket' ? 700 + die('long', i) * 1100 : nap ? 2000 + die('long', i) * 2800 : 500 + die('long', i) * 900; i++ }
  if (here().k !== 'front') { const last = Math.max(here().t1 + 60, at(0, 44)); if (here().k === 'basket' || last < at(1)) go('front', last, { nap: false }) }
  go('clock', Math.max(here().t1 + 120, at(1, 6) + die('down') * 420), { nap: false }); go('dry', at(1, 52) + die('mops') * 300, { nap: false }); go('middle', at(3, 2) + die('round') * 540, { nap: false }); go('front', at(3, 24) + die('home') * 480, { nap: false }); go('basket', at(3, 50) + die('bed') * 300, { nap: true })
  if (days.size > 4) days.delete(days.keys().next().value); days.set(day, list); return list
}

// ---- how she holds herself: everything from 0 to 1. lie, sit; the rest is standing. bow: a stretch. low: gathered, about to jump. air: in the jump ----
const between = (a, b, soft, t) => smooth(a, a + soft, t) * smooth(b, b - soft, t)
function resting(s, t) { // settled: asleep or awake, washing now and then, her head going where something moves
  const spot = SPOTS[s.k], since = t - s.t1, drop = s.nap ? smooth(50, 56, since) : 0, k = Math.floor(t / 40), seed = mixed('Dinah looks', k), u = t - k * 40, was = mixed('Dinah looks', k - 1) % 97 / 97 - 0.5, now = seed % 97 / 97 - 0.5, q = { x: spot.at[0], y: spot.at[1], up: spot.up, dir: spot.dir, side: spot.side ?? 1, lie: drop, sit: 1 - drop, look: lerp(was, now, smooth(0, 1.6, u)) * 1.5 * (1 - drop), nod: 0, wash: 0, pat: 0, gone: 0, go: 0, bow: 0, low: 0, air: 0, pitch: 0 }
  if (s.k === 'clock') { q.nod = 1; q.look *= 0.2; q.pat = seed % 3 ? 0 : Math.max(between(9, 11.2, 0.7, u), between(12, 14.4, 0.7, u)) } else if (!drop && since > 12 && seed % 5 < 2) q.wash = between(4, 33, 1.5, u)
  q.beat = Math.sin(t * 2.6) * q.wash; q.breath = Math.sin(t * 1.3); q.tail = Math.sin(t * 0.7) * 0.5 + Math.sin(t * 0.31 + 2) * 0.5; return q
}
// Crouched behind the counter, out of sight: the last thing before a jump out, and the first after a jump in. Then she is in her basket, and nowhere.
const HID = 3, tucked = (s, t) => ({ ...resting(s, t), lie: 0, sit: 0, look: 0, nod: 0, wash: 0, pat: 0, low: 1, up: SPOTS.basket.up, inside: true })

// Where she is at this moment, and how. `inside`: behind the counter. Nothing when she is in her basket.
export function catAt(day, t) {
  const list = dayOf(day); let i = list.length - 1; while (i > 0 && t < list[i].t0) i--; const s = list[i]
  if (t >= s.t1) { const next = list[i + 1]; return SPOTS[s.k].on !== 'inside' ? { ...resting(s, t), still: true } : t < s.t1 + HID || next && t > next.t0 + next.trip.from.off - HID ? tucked(s, t) : null }
  const { path, L, T, from } = s.trip, A = SPOTS[s.was.k], B = SPOTS[s.k], u = t - s.t0, part = k => T[k] ? clamp((u - from[k]) / T[k]) : u >= from[k] ? 1 : 0, soft = k => smooth(0, 1, part(k)), q = resting(s.was, t), first = { ...q }, up = 1 - soft('rise')
  for (const k of ['lie', 'sit', 'look', 'nod', 'wash', 'pat']) q[k] *= up
  q.bow = T.stretch ? Math.sin(PI * part('stretch')) ** 0.8 : 0
  // a jump: she gathers herself, and is through the air in half a second
  const leap = (k, a, b) => { const v = part(k) * T[k], f = clamp((v - READY) / FLY), e = lerp(f, f * f * (3 - 2 * f), 0.4), dir = Math.atan2(b[0] - a[0], b[2] - a[2]); q.dir = turn(q.dir, dir, smooth(0, 1, v)); q.low = smooth(0.35, 1.05, v) * (1 - smooth(0, 0.3, f)) + smooth(0.75, 1, f) * (1 - smooth(READY + FLY, T[k], v)); q.air = Math.sin(PI * f) ** 0.7; q.x = lerp(a[0], b[0], e); q.y = lerp(a[2], b[2], e); q.up = lerp(a[1], b[1], b[1] > a[1] ? 1 - (1 - f) ** 2.2 : f ** 2.2) + 0.16 * Math.sin(PI * f); q.pitch = (b[1] > a[1] ? -1 : 1) * 0.7 * Math.cos(PI * f * 0.9) * q.air }
  const P = (p, h) => [p[0], h, p[1]]
  if (B.on === 'inside') { leap('off', P(A.at, A.up), P(B.at, B.up)); if (part('off') * T.off > READY + FLY) q.low = 1; q.inside = Math.hypot(q.x - KIOSK[0], q.y - KIOSK[1]) < 2.26; return q }
  if (A.on === 'inside') { q.sit = q.lie = q.bow = 0; if (u < from.off) return u > from.off - HID ? tucked(s.was, t) : null; leap('off', P(A.at, A.up), P(B.at, B.up)); if (part('off') * T.off < READY) q.low = 1; q.inside = Math.hypot(q.x - KIOSK[0], q.y - KIOSK[1]) < 2.26 }
  else if (T.off && part('off') < 1) { if (u >= from.off) leap('off', P(A.at, A.up), P(path[0], 0)) }
  if (T.walk && u >= from.walk) { // she sets off and slows down over a second or so
    const v = u - from.walk, W = T.walk, m = W - 1.2, far = L * clamp((v < 1.2 ? v * v / 2.4 : v > W - 1.2 ? m - Math.max(0, W - v) ** 2 / 2.4 : v - 0.6) / m), [x, z] = along(path, far); q.x = x; q.y = z; q.up = B.on === 'desk' && A.on === 'desk' ? TOP : 0; q.gone = far; q.go = smooth(0, 1, v) * smooth(W, W - 1, v); q.dir = turn(T.off ? heading(path, L, 0) : first.dir, heading(path, L, far), smooth(0, 1.4, v)); q.low = q.air = q.pitch = 0; q.look = Math.sin(t * 0.5) * 0.25 * q.go }
  if (T.onto && u >= from.onto) leap('onto', P(path.at(-1), 0), P(B.at, B.up))
  if (u >= from.sit) { const k = soft('sit'), w = resting(s, t); for (const n of ['lie', 'sit', 'look', 'nod', 'wash', 'pat']) q[n] = w[n] * k; q.dir = turn(q.dir, w.dir, smooth(0, 0.9, part('sit'))); q.side = w.side; q.low *= 1 - k }
  return q
}
// Somebody who would rather not see things move finds her asleep on the counter.
const QUIET = { x: SPOTS.front.at[0], y: SPOTS.front.at[1], up: TOP, dir: SPOTS.front.dir, side: 1, lie: 1, sit: 0, look: 0, nod: 0, wash: 0, pat: 0, gone: 0, go: 0, bow: 0, low: 0, air: 0, pitch: 0, beat: 0, breath: 0, tail: 0, still: true }
export const quiet = () => QUIET
// The cat as one of the things in the hall, or nothing.
export function cat(frame) { const q = catAt(frame.local.day, frame.local.ms / 1000); return q ? { id: 'Dinah', x: q.x, y: q.y, up: q.up, dir: q.dir, within: q.inside ? 'desk' : undefined, cat: q, edge: !!q.inside || q.up > 0 && q.up < TOP } : null }

// ---- what she looks like: the outline of a few balls, like everybody else here ----
// hips, chest, head, a fore paw, a hind paw, and the tail in three. Right is plus, then up, then forward, in metres
const POSE = {
  stand: [[0, 0.205, -0.125], [0, 0.2, 0.09], [0, 0.3, 0.2], [0.036, 0, 0.1], [0.042, 0, -0.135], [0, 0.26, -0.225], [0, 0.37, -0.285], [0, 0.475, -0.25]],
  sit: [[0, 0.09, -0.07], [0, 0.205, 0.02], [0, 0.335, 0.05], [0.03, 0, 0.08], [0.07, 0, 0.03], [0.07, 0.03, -0.16], [0.16, 0.022, -0.09], [0.17, 0.02, 0.03]],
  lie: [[0, 0.078, -0.1], [0.02, 0.07, 0.07], [0.115, 0.075, 0.1], [0.06, 0, 0.12], [0.08, 0, -0.05], [0.09, 0.03, -0.19], [0.185, 0.03, -0.1], [0.19, 0.028, 0.02]],
  bow: [[0, 0.215, -0.13], [0, 0.105, 0.1], [0, 0.155, 0.21], [0.04, 0, 0.26], [0.045, 0, -0.14], [0, 0.31, -0.22], [0, 0.42, -0.25], [0, 0.5, -0.2]],
  low: [[0, 0.125, -0.1], [0, 0.125, 0.08], [0, 0.21, 0.18], [0.038, 0, 0.1], [0.05, 0, -0.08], [0, 0.07, -0.22], [0, 0.045, -0.32], [0, 0.05, -0.41]],
  air: [[0, 0.18, -0.14], [0, 0.21, 0.1], [0, 0.27, 0.21], [0.03, 0.06, 0.26], [0.036, 0.04, -0.3], [0, 0.2, -0.27], [0, 0.23, -0.39], [0, 0.28, -0.49]]
}
const FUR = '#cd803c', DARK = '#b96f32', WHITE = '#f0e6cf', REACH = 0.34   // ginger, with a white front and white feet. REACH: how far she goes while each foot takes one step
// a paw on its way: on the floor it stays where it is while she passes over it
const paw = u => { u -= Math.floor(u); if (u < 0.64) return [REACH * (0.32 - u), 0]; const v = (u - 0.64) / 0.36; return [REACH * 0.64 * (smooth(0, 1, v) - 0.5), Math.sin(PI * v)] }
function parts(q) {
  const free = clamp(1 - q.lie - q.sit), rest = free * (1 - q.air) * (1 - q.low), w = { lie: q.lie, sit: q.sit, air: free * q.air, low: free * (1 - q.air) * q.low, bow: rest * q.bow, stand: rest * (1 - q.bow) }, [hip, chest, head, fore, hind, t1, t2, t3] = POSE.stand.map((_, i) => [0, 1, 2].map(j => { let v = 0; for (const k in w) v += POSE[k][i][j] * w[k]; return v }))
  const step = q.gone / (REACH * SIZE), bob = 0.006 * Math.sin(step * 2 * TAU) * q.go, cp = Math.cos(q.pitch), sp = Math.sin(q.pitch), tip = ([u, v, f]) => [u * SIZE, (0.17 + (v - 0.17) * cp - f * sp) * SIZE, ((v - 0.17) * sp + f * cp) * SIZE], B = (p, r) => [tip(p), r * SIZE], plus = (a, u, v, f) => [a[0] + u, a[1] + v, a[2] + f], mid = (a, b, k = 0.5) => a.map((v, i) => lerp(v, b[i], k))
  for (const p of [t1, t2, t3]) p[0] *= q.side   // which side her tail lies on when she is down
  hip[1] += bob; chest[1] += 0.003 * q.breath * (q.lie + q.sit) - bob; head[1] -= 0.055 * q.nod + 0.05 * q.wash + 0.01 * q.beat; head[2] += 0.045 * q.nod + 0.035 * q.wash; t3[0] += 0.03 * q.tail * (1 - q.lie); t3[1] += 0.02 * q.go * Math.sin(step * TAU); t2[0] += 0.012 * q.tail * (1 - q.lie)
  const ls = Math.sin(q.look), lc = Math.cos(q.look), ns = Math.sin(0.55 * q.nod + 0.5 * q.wash), nc = Math.cos(0.55 * q.nod + 0.5 * q.wash), H = (u, v, f) => { const y = v * nc - f * ns, z = v * ns + f * nc; return plus(head, u * lc + z * ls, y, z * lc - u * ls) }, curl = q.lie
  const out = [], put = (c, b, ...s) => out.push([s, c, b])
  const shade = q.up >= TOP ? 0.095 * (1 - q.air) : 0; put('#7a5f41', 0.9, ...[[-1, -0.7], [1, -0.7], [-1, 0.8], [1, 0.8], [0, -1.35], [0, 1.25]].map(([u, f]) => B([u * shade * (1 + 0.3 * curl), -0.004, f * shade * (0.95 + 0.3 * curl) - 0.02], 0.02 * (shade ? 1 : 0.01))))   // the dark under her on the counter
  put(FUR, 0.02, B(t1, 0.02), B(t2, 0.018)); put(DARK, 0.02, B(t2, 0.018), B(t3, 0.015)); put(FUR, 0.01, B(mid(hip, t1, 0.4), 0.04), B(t1, 0.021))
  for (const [x, back, off] of [[-1, 1, 0], [-1, 0, 0.25], [1, 1, 0.5], [1, 0, 0.75]]) {
    const [z, lift] = paw(step + off), r = back ? hind : fore, to = [r[0] * x, r[1] + 0.014 + 0.035 * lift * q.go, r[2] + z * q.go], top = back ? plus(hip, x * 0.04, -0.01, 0) : plus(chest, x * 0.036, -0.03, 0.01), knee = plus(mid(top, to), x * 0.004, 0.01, back ? 0.026 * (1 - q.lie) : -0.012 * (1 - q.lie))
    if (!back && x > 0) { const k = Math.max(q.wash, q.pat); if (k) { const t = q.wash > q.pat ? H(0.02, -0.035, 0.07) : [0.02, 0.05 + 0.06 * Math.abs(Math.sin(q.pat * PI)), 0.23]; for (let j = 0; j < 3; j++) { to[j] = lerp(to[j], t[j], k); knee[j] = lerp(knee[j], (top[j] + t[j]) / 2 + (j === 1 ? -0.03 : 0), k) } } }
    put(FUR, 0, B(top, back ? 0.036 : 0.026), B(knee, back ? 0.026 : 0.02)); put(back ? FUR : WHITE, -0.005, B(knee, 0.019), B(to, 0.016)); put(WHITE, -0.01, B(to, 0.017), B(plus(to, 0, -0.001, 0.018), 0.015))
  }
  put(FUR, 0, B(hip, 0.082), B(mid(hip, chest), 0.076), B(chest, 0.072)); put(DARK, -0.03, B(plus(hip, 0, 0.05, -0.02), 0.032), B(plus(mid(hip, chest), 0, 0.045, 0), 0.032), B(plus(chest, 0, 0.042, -0.02), 0.026))
  for (const x of [-1, 1]) put(FUR, -0.01, B([x * 0.05, hip[1] - 0.005 - 0.01 * q.sit, hip[2] + 0.035 * q.sit], 0.05 + 0.014 * q.sit))   // haunches
  put(WHITE, -0.02, B(plus(chest, 0, -0.035, 0.032), 0.046), B(plus(chest, 0, 0.02 + 0.02 * q.sit, 0.034), 0.036)); put(FUR, -0.03, B(plus(chest, 0, 0.02, 0), 0.06), B(plus(head, 0, -0.015, -0.02), 0.05))
  put(FUR, -0.06, B(H(-0.01, 0, 0), 0.06), B(H(0.01, 0, 0), 0.06), B(H(0, 0.004, -0.02), 0.054)); for (const x of [-1, 1]) put(FUR, -0.07, B(H(x * 0.018, 0.046, 0), 0.011), B(H(x * 0.058, 0.024, 0), 0.011), B(H(x * 0.052, 0.086, -0.004), 0.005))
  put(WHITE, -0.09, B(H(-0.014, -0.022, 0.046), 0.023), B(H(0.014, -0.022, 0.046), 0.023)); for (const x of [-1, 1]) put('#2a1812', -0.1, B(H(x * 0.027, 0.01, 0.053), 0.0085)); put('#a5523c', -0.1, B(H(0, -0.01, 0.066), 0.008))
  return out
}
// One body, moved into shape for every picture.
let body = null
export function shaped(q) {
  const list = parts(q); if (!body) { body = thing(({ add }) => { for (const [s, c, b] of list) add(s, c, b) }); body.solid.fill(1); body.solid[0] = 0; body.edge[0] = 0 }
  let i = 0; for (const [s] of list) for (const [p, r] of s) { body.loc[i * 3] = p[0]; body.loc[i * 3 + 1] = p[1]; body.loc[i * 3 + 2] = p[2]; body.rad[i++] = r } return body
}
