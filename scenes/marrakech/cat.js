// Dunyazad, the cat who comes for the stories. She is called after the sister in the Thousand and One Nights, the one who asks what happened next.
// From the first tale to the last she sits in the open side of Si Brahim's ring with her back to us, and for an hour after it when nobody else is left.
// The rest of her day goes from one warm thing to another: the watchman's fire, the soup man's pot, the sun, and at noon Idir, asleep beside his cart.
// Where she is follows from the day's record and the clock. She takes no numbers from the day's plan, and nobody in it knows about her.
import { dice } from '../../jam/people.js'
import { at, clamp, lerp, smooth } from './move.js'
const { sin, PI, hypot, max, min, floor, abs } = Math, SIZE = 1.46, PACE = .55, WET = 1.5 // a little larger than life, or nobody would find her; metres a second, and the same in the rain

// how she keeps to each place, and after how many seconds she goes to sleep there. d: which way she faces
export const SPOTS = { fire: { at: [-2.9, 28.85], pose: 'sit', d: 1, sleep: 540 }, soup: { at: [-1.8, 27.8], pose: 'sit', d: 1 }, sun: { at: [7.4, 23.2], pose: 'sit', d: -1, sleep: 540 }, nap: { at: [5.35, 23.5], pose: 'sit', d: -1, sleep: 20 }, ring: { at: [-4.35, 29.3], pose: 'back', d: 1 }, under: { at: [5.45, 24.9], pose: 'sit', d: -1 } }
// how she gets about: in and out of the ring by its open side, and under the cart between the wheels
const GAP = [-4.3, 26.6], ROUND = { 'soup sun': [[.4, 25.8], [3, 23], [5.6, 22.8]], 'sun ring': [[5.6, 22.8], [3, 22.8], [-.6, 24.4], [-3.2, 25.5], GAP], 'ring fire': [[-3.7, 28.6]] }, IN = [5.45, 23.6]
const far = p => { let l = 0; for (let i = 1; i < p.length; i++) l += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l }
// corners cut, and cut again
function soft(p) { for (let k = 0; k < 3; k++) p = [p[0], ...p.slice(1).flatMap((b, i) => { const a = p[i], q = u => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; return [...(i ? [q(.25)] : []), ...(i < p.length - 2 ? [q(.75)] : [])] }), p.at(-1)]; return p }
function along(p, d) { for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], l = hypot(b[0] - a[0], b[1] - a[1]); if (d <= l || i === p.length - 1) { const k = l ? clamp(d / l) : 1; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)] } d -= l } }
// from resting in a place to standing ready to go: she gets up by way of sitting, and if she has to turn round we see her back for a moment
const CHANGE = { 'sleep loaf': 1, 'loaf sit': .9, 'sit back': .45, 'sit stand': .85 }, took = (a, b) => CHANGE[a[0] + ' ' + b[0]] ?? CHANGE[b[0] + ' ' + a[0]]
const up = (pose, d, way) => [...(pose === 'sleep' ? [['sleep', d], ['loaf', d]] : []), ...(pose === 'back' ? [['back', 1]] : [['sit', d], ...(d === way ? [] : [['back', 1]])]), ...(pose !== 'back' && d === way ? [] : [['sit', way]]), ['stand', way]]
const lasts = chain => chain.reduce((t, p, i) => i ? t + took(chain[i - 1], p) : 0, 0)
// between two of them: a and b, and how far she has got
function between(chain, u) { let i = 1; while (i < chain.length - 1 && u > took(chain[i - 1], chain[i])) u -= took(chain[i - 1], chain[i++]); return { a: chain[i - 1], b: chain[i], k: clamp(u / took(chain[i - 1], chain[i])) } }
function trip(a, b, pace, slept) {
  const stops = b === 'under' ? [SPOTS[a].at, ...(a === 'ring' ? [GAP] : []), IN, SPOTS.under.at] : a === 'under' ? [SPOTS.under.at, IN, ...(b === 'ring' ? [GAP] : []), SPOTS[b].at] : [SPOTS[a].at, ...(ROUND[a + ' ' + b] ?? []), SPOTS[b].at], path = soft(stops), length = far(path), way = stops.at(-1)[0] < stops[0][0] ? -1 : 1
  const rising = up(slept ? 'sleep' : SPOTS[a].pose, SPOTS[a].d, way), settling = up(SPOTS[b].pose, SPOTS[b].d, way).reverse()
  return { path, length, way, rising, settling, rise: lasts(rising) + (pace > 1 ? 0 : 1), walk: length / pace + 1.2, sit: lasts(settling) + .5 }
}

const days = new WeakMap(), sleepsAt = s => SPOTS[s.k].sleep ? s.t1 + SPOTS[s.k].sleep : Infinity
// Her day: where she goes, when she sets off (t0) and when she has settled there (t1), in seconds from four in the morning.
export function dayOf(day) {
  if (days.has(day)) return days.get(day)
  const R = dice('dunyazad/' + day.seed), when = (h, m, more, k) => at(h, m) / 1000 + R(k) * more * 60, list = [{ k: 'fire', t0: -1e5, t1: -1e5 }]
  const plan = [['soup', when(5, 5, 7, 'soup')], ['sun', when(7, 38, 8, 'sun')], ['nap', when(12, 46, 8, 'nap')], ['sun', when(15, 12, 6, 'late sun')], ['ring', when(16, 20, 8, 'ring')], ['fire', when(23, 19, 8, 'fire')]]
  // she does not care for rain: under the cart with her until it is over and the worst of the wet has gone
  if (day.rain) { const a = day.rain.from / 1000 + 5, b = day.rain.to / 1000 + 300, now = plan.filter(p => p[1] < b + 600).at(-1); for (let i = plan.length - 1; i >= 0; i--) if (plan[i][1] > a - 60 && plan[i][1] < b + 600) plan.splice(i, 1); plan.push(['under', a, WET], [now?.[0] ?? 'fire', b]); plan.sort((a, b) => a[1] - b[1]) }
  for (const [k, t, pace = PACE] of plan) { const was = list.at(-1), dozes = sleepsAt(was); let t0 = max(t, was.t1 + 5); if (was.k === k) continue; if (t0 > dozes && t0 < dozes + 5) t0 = dozes + 5; was.t2 = t0; const m = trip(was.k, k, pace, t0 > dozes); list.push({ k, t0, t1: t0 + m.rise + m.walk + m.sit, was, trip: m }) }
  days.set(day, list); return list
}

// How she keeps still: awake, or on her way to sleep. Her head rests a good while, moves, and rests again; now and then she looks round.
function settled(s, t, R) {
  const spot = SPOTS[s.k], here = [spot.pose, spot.d], k = floor(t / 11), look = i => R('look', i) - .5, n = floor(t / 47), v = t - n * 47
  return { x: spot.at[0], y: spot.at[1], ...(t > sleepsAt(s) ? between([here, ['loaf', spot.d], ['sleep', spot.d]], t - sleepsAt(s)) : { a: here, b: here, k: 0 }), look: lerp(look(k - 1), look(k), smooth(0, 1.5, t - k * 11)), aside: spot.pose === 'back' && R('aside', n) < .34 ? smooth(6, 6.4, v) * (1 - smooth(13, 13.4, v)) * smooth(0, .5, t - s.t1) * (1 - smooth(s.t2 - 1, s.t2 - .5, t)) : 0, side: R('side', n) < .5 ? -1 : 1, go: 0, gone: 0 }
}
const slot = (list, t) => { let i = list.length - 1; while (i > 0 && t < list[i].t0) i--; return list[i] }
/** where she is at this moment, t seconds into the day, and how she holds herself */
export function catAt(day, t) {
  const R = dice('dunyazad/' + day.seed), s = slot(dayOf(day), t); if (t >= s.t1) return settled(s, t, R)
  const { path, length, way, rising, settling, rise, walk } = s.trip, u = t - s.t0
  if (u < rise) { const was = settled(s.was, s.t0, R), on = smooth(0, .4, u); return { ...was, ...between(rising, u), look: was.look * (1 - on) } }
  // she sets off, and slows down again, over a second or so
  const v = min(u - rise, walk), d = length * clamp((v < 1.2 ? v * v / 2.4 : v > walk - 1.2 ? walk - 1.2 - (walk - v) ** 2 / 2.4 : v - .6) / (walk - 1.2)), [x, y] = along(path, d), [x1, y1] = along(path, max(0, d - .25)), [x2, y2] = along(path, min(length, d + .25)), n = hypot(x2 - x1, y2 - y1) || 1, on = ['stand', way]
  const q = { x, y, a: on, b: on, k: 0, look: 0, aside: 0, side: 1, gone: d, go: smooth(0, .8, v) * smooth(walk, walk - .8, v), dx: (x2 - x1) / n, dy: (y2 - y1) / n }, w = u - rise - walk - .3
  return w > 0 ? { ...q, ...between(settling, w), look: settled(s, t, R).look * smooth(0, .9, w) } : q
}
// Somebody who would rather not see things move finds her where she is going to be, and quite still.
export function stillAt(day, t) { const s = slot(dayOf(day), t), { at: [x, y], pose, d, sleep } = SPOTS[s.k], a = [sleep ? 'sleep' : pose, d]; return { x, y, a, b: a, k: 0, look: 0, aside: 0, side: 1, go: 0, gone: 0 } }
export const cat = frame => { const q = catAt(frame.today, frame.local.ms / 1000); return { id: 'Dunyazad', kind: 'cat', x: q.x, y: q.y, dx: q.dx ?? q.a[1], dy: q.dy ?? 0, walking: q.go > 0, walked: q.gone, fixed: q.go === 0, stride: q.go, cat: q } }

// ---- her parts, put together. Heights and lengths are a cat's own; SIZE makes them the picture's
const STEP = .34, LEG = .2, HEAD = { stand: [.165, .315, 0], sit: [.012, .318, -.12], loaf: [.118, .205, -.04], sleep: [.125, .085, .25] }
export function paintCat(pup, q, light, t) {
  const { x, y, a: [from, da], b: [to, db], k } = q, part = (name, u, w, o) => pup.thing(name, x, y, w * SIZE, light, { ...o, u: u * SIZE, scale: SIZE }), is = p => from === p ? to === p ? 1 : 1 - k : to === p ? k : 0, sway = .5 * sin(t * .7) + .5 * sin(t * .31)
  // one painted body melts into the next, quickly and while they cover the same ground. Her head is one and the same and only moves
  const body = (pose, d, al) => { if (al <= 0) return
    if (pose === 'stand') { // lean: on her way down to sitting, or up from it
      const lean = smooth(0, .8, is('sit')), wide = q.dx == null ? 1 : lerp(.55 + .45 * smooth(.15, .8, abs(q.dx)), 1, lean), o = { d, wide, al }, step = q.gone / (STEP * SIZE), bob = .006 * sin(step * 4 * PI) * q.go
      // each foot stays where it is put while she goes over it, for two thirds of a step: hind, fore, hind, fore
      const leg = (u, a, hind) => { const c = ((step + a) % 1 + 1) % 1, down = c < .64, f = (down ? .32 - c : .64 * (smooth(.64, 1, c) - .5)) * STEP * q.go, lift = down ? 0 : .03 * sin((c - .64) / .36 * PI) * q.go; part('puss-leg', lerp(u, hind ? u + .05 : u - .035, lean), LEG * (hind ? Math.cos(1.15 * lean) : 1) + lift, { ...o, turn: -Math.asin(clamp(f / LEG, -.7, .7)) - (hind ? 1.15 * lean : 0) }) }
      part('puss-tail', lerp(-.19, -.13, lean), lerp(.235 + bob, .04, lean), { ...o, turn: .05 * sin(t * 1.1) + .04 * sin(step * 2 * PI) * q.go - 1.45 * lean }); leg(-.118, .5, 1); leg(.112, .75); leg(-.14, 0, 1); leg(.085, .25); part('puss-body', -.035 * lean, lerp(.205 + bob, .16, lean), { ...o, turn: -.9 * lean })
    } else if (pose === 'back') { part('puss-lie', .06, .016, { al, d: 1, turn: -.05 - .08 * sway }); part('puss-back', 0, 0, { al, d: 1, tall: 1 + .012 * sin(t * 1.5) }) }
    else part('puss-' + pose, 0, 0, { al, d, tall: 1 + (pose === 'sleep' ? .03 : .012) * sin(t * 1.3) }) }
  const m = from === to ? 0 : from === 'stand' ? smooth(.55, .95, k) : to === 'stand' ? smooth(.05, .45, k) : from === 'sleep' ? smooth(0, .4, k) : to === 'sleep' ? smooth(.6, 1, k) : smooth(.2, .8, k)
  const out = 1 - smooth(.5, 1, m), into = smooth(0, .5, m); body(from, da, out); if (from !== to) body(to, db, into)
  const profile = (d, al, [u, w, turn]) => { if (al > 0) part('puss-head', u, w, { al, d, turn: turn + .3 * q.look }) }, behind = al => { if (al > 0) part('puss-backhead', .02 * q.look, .302, { al, d: 1, turn: .3 * q.look }) }
  if (from === 'back' && to === 'back') { behind(1 - smooth(.5, 1, q.aside)); profile(q.side, smooth(0, .5, q.aside), [0, .3, -.1]) }
  else if (from === 'back') { behind(out); profile(db, into, HEAD[to]) } else if (to === 'back') { profile(da, out, HEAD[from]); behind(into) }
  else if (from !== 'sleep' || to !== 'sleep') { const j = from === 'sleep' ? smooth(.3, 1, k) : to === 'sleep' ? smooth(0, .7, k) : smooth(0, 1, k), bob = .006 * sin(q.gone / (STEP * SIZE) * 4 * PI + 1) * q.go; profile(db, from === 'sleep' ? into : to === 'sleep' ? out : 1, HEAD[from].map((v, i) => lerp(v, HEAD[to][i], j) + (i === 1 ? bob : 0))) }
}
// What of her throws a shadow: [part, which way, how much of it, and its box in metres]
const SHAPE = { stand: [['puss-body', 0, .205], ['puss-leg', -.13, LEG], ['puss-leg', .09, LEG], ['puss-head', .165, .315]], sit: [['puss-sit', 0, 0], ['puss-head', .012, .318]], back: [['puss-back', 0, 0], ['puss-backhead', 0, .302]], loaf: [['puss-loaf', 0, 0], ['puss-head', .118, .205]], sleep: [['puss-sleep', 0, 0]] }
export const outline = (pup, { a, b, k }) => (a === b ? [[a, 1]] : [[a, 1 - k], [b, k]]).flatMap(([[pose, d], al]) => al < .02 ? [] : SHAPE[pose].map(([name, u, w]) => { const c = pup.p[name]; return [c, d, al, (u + c.x) * SIZE, (w - c.y - c.h) * SIZE, (u + c.x + c.w) * SIZE, (w - c.y) * SIZE] }))
