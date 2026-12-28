// How people move. Poses come from distance walked, never from time, so a planted foot stays planted.
import { clamp, lerp, smooth, sin, cos, PI, abs, max, min, sqrt, exp, N1 } from './maths.js'

const TAU = PI * 2, fract = v => v - Math.floor(v), ease = t => t * t * (3 - 2 * t)
// One foot through a stride. ph 0 is the heel touching down; the foot is on the ground until `st`, then swings.
// L is the ground covered by a whole stride (two steps), in body units.
// `h` is how hard the heel comes down and `o` how far the foot rolls up on the toe: a stroller does little of either.
function step(ph, L, st, w, lift, h, o) {
  const reach = L * st, z0 = reach * .43 // the heel lands this far ahead of the hips
  if (ph < st) { // planted: everything moves back at exactly walking speed
    const u = ph / st, back = z0 - u * reach, strike = 1 - smooth(0, .13, u), off = smooth(.52, 1, u), pitch = -h * strike + o * off * off
    if (pitch <= 0) return { z: back - .045 + .045 * cos(pitch) + .04 * sin(-pitch), y: .08 + .045 * sin(-pitch), pitch } // rolling over the heel
    const toe = .125; return { z: back + toe - toe * cos(pitch) - .02 * sin(pitch), y: .08 * cos(pitch) + toe * sin(pitch) + .0, pitch } // rising on the toe
  }
  const a = step(st - 1e-6, L, st, w, lift, h, o), u = (ph - st) / (1 - st), v = -L * (1 - st), b = { z: z0 - .045 + .045 * cos(h) + .04 * sin(h), y: .08 + .045 * sin(h), pitch: -h }
  // Hermite path from toe-off to heel-strike, leaving and arriving at walking speed so the foot never snatches
  const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u
  return { z: h00 * a.z + h10 * v + h01 * b.z + h11 * v * .6, y: lerp(a.y, b.y, ease(u)) * (1 - .25 * sin(PI * u)) + lift * sin(PI * clamp(u * 1.05)) ** 1.5, pitch: lerp(a.pitch, b.pitch, smooth(0, .8, u)) + .26 * o * sin(PI * clamp(u * 2.4)) }
}
// d: metres walked (world), k: how much of a walk this is (0 standing, 1 full stride), S: body scale
export function walkPose(d, o = {}) {
  const S = o.S || 1, k = o.k ?? 1, fem = o.fem, pace = o.pace ?? .8, age = o.age || 0, full = o.stride ?? clamp((.52 + .74 * pace / S) * (1 - .16 * age), .72, 1.72), brisk = clamp((full - .5) / .9, .35, 1.15), L = full * lerp(.45, 1, k), ph = fract(d / S / (o.counted ? full : L) + (o.phase || 0)), st = clamp(.695 - .055 * pace, .56, .67)
  const lift = (o.lift ?? .012 + .024 * brisk), wide = o.wide ?? (fem ? .045 : .07), A = step(ph, L, st, wide, lift, .34 * brisk, .95 * brisk), Bf = step(fract(ph + .5), L, st, wide, lift, .34 * brisk, .95 * brisk), a = ph * TAU, sw = o.sway ?? (fem ? 1.25 : 1)
  const bob = -.019 * brisk * cos(2 * (a - .35)) * k, hipT = .13 * brisk * cos(a) * k * sw, sh = -.16 * brisk * cos(a - .1) * k, side = lerp(.034, .022, brisk) * sin(a + .3) * k * sw // slow walkers roll from foot to foot
  const lean = (o.lean ?? .015 + .035 * brisk) + age * .14 + .015 * k * brisk, slouch = (o.slouch ?? 0) + age * .16
  const swing = (ph0, s) => { // upper arm and forearm as pendulums, half a beat behind the opposite leg
    const c = cos(ph0 * TAU + .12) * k, ua = (.06 + .04 * brisk + .42 * brisk * c) * (o.arms ?? 1), fa = ua + .2 + .28 * brisk * max(0, c) + .1 * brisk, sx = (fem ? .14 : .165) * (o.b || 1); return [s * (sx + .055 + .02 * abs(c)), 1.4 - .06 - .285 * cos(ua) - .25 * cos(fa) + .0, .285 * sin(ua) + .25 * sin(fa) + lean * .45]
  }
  const drop = .055 * sin(a + .3) * k * sw
  return { pel: [side, .925 + .016 * (1 - brisk) - .012 * k * brisk - age * .02 + bob, 0], lean, slouch, side: -.35 * side, hip: hipT, twist: sh, drop, fl: [wide + (o.toe || 0), A.y, A.z], fr: [-wide, Bf.y, Bf.z], flp: A.pitch, frp: Bf.pitch, fly: .1, fry: -.1, hl: swing(ph + .5, 1), hr: swing(ph, -1), hy: -sh * .8, roll: -side * .8, hp: age * -.1, phase: ph, kl: [.06, .1, 1], kr: [-.06, .1, 1], el: [.35, -.6, -1], er: [-.35, -.6, -1], cl: .45, cr: .45 }
}
// Steps shorten while someone starts and stops, so the legs count strides over the ground covered at each length, not over the whole way at the last one.
const START = 1.1, STOP = .9, shorter = T => { const l = [0]; for (let i = 0; i < 64; i++) { const x = (i + .5) / 64 * T; l.push(l[i] + (1 / lerp(.45, 1, max(.12, smooth(0, T, x))) - 1) * T / 64) } return x => { const u = clamp(x / T) * 64, i = min(63, Math.floor(u)); return lerp(l[i], l[i + 1], u - i) } }, begun = shorter(START), ending = shorter(STOP)
export const strode = (walked, toGo = 9) => ({ d: walked + begun(walked) - begun(START) + ending(STOP) - ending(toGo), k: max(.12, smooth(0, START, walked) * smooth(0, STOP, toGo)) })
// Someone who has nowhere to go still breathes, shifts their weight and looks about.
const slow = (t, seed, p) => N1(t / p + seed * 91.7, seed * 53.1 + p)
// Looking about: the head turns to something in a second or so and stays there a good while; often it is only straight ahead again. -1 to 1.
export const glance = (t, seed, p = 5.6) => { const u = t / p + seed * 31.7, j = Math.floor(u), to = i => { const v = N1(i * 7.31 + seed * 97, seed * 13.7); return abs(v) < .3 ? 0 : clamp(v * 1.7, -1, 1) }; return lerp(to(j - 1), to(j), smooth(0, 1.25 / p, u - j)) }
export function alive(pose, t, seed, o = {}) { // t in seconds
  const br = sin(t * TAU / (3.7 + seed) + seed * 9) * .5 + .5, q = { ...pose }; q.breath = (pose.breath || 0) + .008 * br; q.hy = (pose.hy || 0) + (o.look ?? .14) * (.35 * slow(t, seed, 9.1) + glance(t, seed, 5 + 3 * fract(seed * 7.7))) + .02 * slow(t, seed + 3, 2.6); q.hp = (pose.hp || 0) + .05 * slow(t, seed + 1, 5.3); q.roll = (pose.roll || 0) + .05 * slow(t, seed + 2, 5.7); q.lean = (pose.lean || 0) + .012 * slow(t, seed + 5, 6.1); q.side = (pose.side || 0) + .015 * slow(t, seed + 6, 7.3)
  if (o.shift) { const s = glance(t, seed + 8, 11) * .034; q.pel = [pose.pel[0] + s, pose.pel[1] - abs(s) * .25, pose.pel[2]]; q.side += -s * .8 }
  for (const h of ['hl', 'hr']) if (pose[h]) q[h] = [pose[h][0] + .008 * slow(t, seed + (h === 'hl' ? 11 : 12), 2.3), pose[h][1] + .006 * br + .006 * slow(t, seed + 14, 2.9), pose[h][2] + .008 * slow(t, seed + 13, 2.7)]
  return q
}
export function blink(t, seed) { const p = 3.1 + seed * 2.4, u = fract(t / p + seed * 7) * p, second = N1(Math.floor(t / p + seed * 7) * 3.3, seed * 17) > .45 && u > .28 ? .28 : 0, x = u - second; return x < .17 ? sin(PI * clamp(x / .17)) : 0 }
// Halfway between two poses, for rising, sitting, reaching. A number one of them leaves out is nought; a hand without a direction of its own follows its arm.
const USUAL = { el: [.4, -1, -.5], er: [-.4, -1, -.5], hl: [.255, .82, .06], hr: [-.255, .82, .06] }
export function between(a, b, t) {
  const u = ease(clamp(t)), q = {}
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k], y = b[k]; q[k] = Array.isArray(x ?? y) ? (x ?? USUAL[k] ?? y).map((v, i) => lerp(v, (y ?? USUAL[k] ?? x)[i], u)) : k === 'cl' || k === 'cr' ? lerp(x ?? .45, y ?? .45, u) : typeof (x ?? y) === 'number' ? k === 'phase' ? x ?? y : lerp(x ?? 0, y ?? 0, u) : u < .5 ? x : y }
  for (const h of ['gl', 'gr']) if (a[h] || b[h]) { const k = h + 'k', x = a[h] ? a[k] ?? 1 : 0, y = b[h] ? b[k] ?? 1 : 0; q[k] = lerp(x, y, u); if (a[h] && b[h]) q[h] = a[h].map((v, i) => lerp(v * x, b[h][i] * y, u)) }
  return q
}
