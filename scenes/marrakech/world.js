// Who is on the square at any instant, and the state of everything they use. No drawing here.
// The day's comings and goings are planned in day.js, the long stories in tales.js, and the walking is in move.js.
import { curve } from '../../jam/people.js'
import { stalls, RING, bandAt, TUMB, CART, TAILOR, FAR_LAMPS } from './place.js'
import { cat } from './cat.js'
import { at, DOWN, hourOf, HOUR, MINUTE, apart, clamp, lerp, line, longer, map, outside, place, smooth, swing, melting, going, MELT } from './move.js'
import { strollers, abreast } from './stroll.js'
import { planOf, BALL, NEAR_RING, LAST } from './day.js'
import { KITE } from './hours.js'
import { onTheRope, lookUp, headed, BOOTH, TOP } from './troupe.js'
import { forecast, weatherAt, hurry, hurried, kept } from './weather.js'
import { start, step, lateness } from './tales.js'
export { map }
const { floor, sin, cos, PI, hypot, min, max } = Math

const days = {
  revision: '3',
  initial: start,
  step(state, day, { random, local }) {
    const weather = forecast(state, random, local, day === 57 || state.love.stage === 5)
    return {
      ...weather, seed: day, dusk: Math.round(lateness(local.yearDay)), weekday: local.weekday, friday: local.weekday === 5, country: local.weekday === 0 || local.weekday === 4, winter: local.month >= 11 || local.month <= 2,
      music: .7 + .4 * random('music'), leap: .6 + .5 * random('leap'), now: step(state, day, random, { local, sky: weather.sky })
    }
  }
}

// ---------------------------------------------------------------- people crossing. By day most pass close to us; by night the lanes between the lamps are busier
const busy = curve([[4, 1.4], [5.2, 7], [6.4, 19], [7.7, 38], [8.8, 40], [9.8, 33], [11.6, 30], [12.6, 17], [13.2, 12], [14.4, 16], [15.2, 38], [16.2, 42], [17.6, 27], [19, 28], [21, 17], [23, 9], [0.6, 3], [2, .5]])
const daylight = curve([[4, .7], [6, 1], [8, 1], [16, 1], [17.4, 0], [23, 0], [2, .4]])
const near = (day, night) => t => lerp(night, day, daylight(t / HOUR))
// ways in from beside or below the picture begin a little further out, so that couples are out of sight too; the streets and doorways at the back do not
const BESIDE = /^([WS]\d|E[012])$/
// They take their time, so far fewer need to set out for as many to be in view.
const passers = strollers({
  seed: 'marrakech/passers', rate: t => busy(t / HOUR) * .45, width: 2.1,
  routes: [[['W1', 'a', 'L', 'r', 'E1'], near(4.4, 2.2)], [['E1', 'r', 'L', 'a', 'W1'], near(4.4, 2.2)], [['W0', 'M', 'O', 'E0'], near(2.2, .5)], [['E0', 'O', 'M', 'W0'], near(2.2, .5)], [['S1', 'a', 'b', 'c', 'W2'], near(2, 1)], [['S3', 'L', 'a', 'W1'], near(1.8, 1)], [['S1', 'a', 'W1'], .7], [['W1', 'b', 'c', 'K', 'p', 'q', 'S2'], near(2, .8)], [['E1', 'r', 's', 'p', 'K', 'c', 'W2'], near(2, .8)],
    [['N4', 'q', 'S2'], 2.6], [['S3', 'q', 'N4'], 2.6], [['N3', 'k', 's', 'E1'], 1.5], [['E1', 's', 'w', 'N4'], 1.5], [['W1', 'c', 'K', 'p', 'x', 'E2'], 1.7], [['E2', 'x', 'p', 'K', 'W2'], 1.7], [['W3', 'f', 'H', 'n', 'N4'], 1.1], [['N2', 'j', 'I', 'n', 'S2'], 1.4], [['W4', 'h', 'e', 'W2'], 1.1], [['N1', 'i', 'h', 'e', 'W3'], 1.1], [['E3', 'C', 'x', 'r', 'E1'], .8], [['E5', 'E', 'A', 'w', 'N4'], .8], [['N3', 'j', 'h', 'W4'], 1.2], [['E4', 'D', 'z', 'y', 'x', 's', 'S3'], 1], [['S2', 'q', 'o', 'G', 'W2'], 1.4]]
    .map(([names, share], i) => ({ line: longer(line(...names), BESIDE.test(names[0]) ? 2.6 : 0, BESIDE.test(names.at(-1)) ? 2.6 : 0), name: 'r' + i, share }))
})
const LOADS = ['basket', 'basket', 'headbasket', 'sack', 'stick', 'headbasket', 'baby', 'rug', 'mint', 'baskets', 'basket'], EVENING = ['basket', 'basket', 'lantern', 'headbasket', 'stick', 'baby', 'basket', 'mint', 'lantern', 'sack']

// ---------------------------------------------------------------- the tumblers: up, held, down again, then cartwheels, then up
const SHOW = 176
function tumble(p, tier, i, since, left) {
  const c = since / 1000 % SHOW, off = smooth(3, 9, left / 1000), up1 = smooth(8, 11, c) * (1 - smooth(96, 99, c)) * off, up2 = smooth(16, 20, c) * (1 - smooth(91, 94, c)) * off
  if (tier === 0) { const hold = smooth(4.2, 5, c) * smooth(101.8, 101, c) * smooth(4200, 5000, left), rest = smooth(4.2, 3.4, c) + smooth(101.8, 102.6, c); p.act = hold ? 'pyramid' : 'clap'; p.eased = hold || min(1, rest || smooth(4200, 3400, left)); return }
  const up = tier === 1 ? up1 : up2, k = i - 3, home = [[-1.5, -1.1], [1.5, -1.1], [0, -1.6]][k]; const down = tier === 1 ? smooth(99, 102, c) : smooth(94, 98, c)
  const on = c < 60 ? smooth(tier === 1 ? 5 : 12, tier === 1 ? 8 : 16, c) : 1 - down
  p.up = [0, 1.36, 2.6][tier] * up; p.act = up > .98 ? 'pyramid' : up > .02 ? 'climb' : on > .02 && on < .98 ? 'climb' : 'clap'
  // between one thing and the next the arms come down for a moment
  p.eased = up > .98 ? smooth(.98, 1, up) : up > .02 ? smooth(.02, .2, up) * smooth(.98, .85, up) : on > .02 && on < .98 ? smooth(.02, .2, on) * smooth(.98, .85, on) : smooth(.02, 0, min(on, 1 - on))
  let x = home[0] * (1 - on), y = home[1] * (1 - on)
  // cartwheels, one after another, there and back
  const s = c - 108 - k * 5; if (s > 0 && s < 52) { const w = 2.45, go = smooth(0, 3, s), a = smooth(5, 7.6, s), b = smooth(21, 23.6, s), e = smooth(37, 39.6, s), end = smooth(44, 50, s), pos = lerp(lerp(home[0], -w, go) + (a - b + e) * 2 * w, home[0], end); x = pos; y = home[1] - .5 * k; const spin = a > 0 && a < 1 ? a : b > 0 && b < 1 ? -b : e > 0 && e < 1 ? e : 0; if (spin) { p.roll = spin * 2 * PI; p.act = 'pyramid'; p.eased = smooth(0, .06, Math.abs(spin)) * smooth(1, .94, Math.abs(spin)) } else if (go < 1 || end > 0 && end < 1) { p.walking = true; p.walked = pos * 1; p.stride = go < 1 ? smooth(0, .15, go) * smooth(1, .85, go) : smooth(0, .15, end) * smooth(1, .85, end); p.dx = go < 1 ? Math.sign(-w - home[0]) || -1 : Math.sign(home[0] - w); p.dy = 0; p.act = null } y = lerp(home[1], y, go) + (home[1] - y) * end }
  p.x += x; p.y += y
}

// ---------------------------------------------------------------- a rag ball between five boys
const PASS = 1900
// Each block of a dozen passes starts afresh from its number, so any instant can be worked out alone.
const blockOf = (g, k) => { const b = floor(k / 12) * 12, r = i => { const v = sin(g.seed * 91.7 + i * 12.9898) * 43758.5453; return v - floor(v) }; let who = floor(r(b) * 5); for (let i = b; i < k; i++) { who = (who + 1 + floor(r(i + 1000) * 4)) % 5; if (i === b + 11 && who === floor(r(b + 12) * 5)) who = (who + 1) % 5 } return who }
export function ballAt(games, ms) {
  for (const g of games) { if (ms < g.from || ms > g.to) continue; const k = floor((ms - g.from) / PASS), u = (ms - g.from) % PASS / PASS, a = blockOf(g, k), b = blockOf(g, k + 1), A = g.spots[a], B = g.spots[b], f = clamp((u - .1) / .72), hop = (k * 7 + a) % 3
    const pull = (P, q) => [lerp(P[0], BALL[0], q), lerp(P[1], BALL[1], q)], p = pull(A, .16), q = pull(B, .16); return { x: lerp(p[0], q[0], f), y: lerp(p[1], q[1], f), h: .1 + (hop ? .06 : 1.1) * 4 * f * (1 - f) + (hop === 1 ? .35 * Math.abs(sin(f * PI * 2)) * (1 - f) : 0), kick: a, u, next: b, turn: f * 9 } }
  return null
}

// ---------------------------------------------------------------- what they have with them
// Small things stay in the hand while somebody stands. Whatever is heavy, and everything of somebody who sits down, is let down to the ground and taken up again: lower goes from 0, held, to 1, on the ground.
const LIGHT = /^(basket|lantern|stick|mint|baby|satchel|bowl|cup|paper|broom|brolly|orange|tray|bucket|kettle|bread|headbasket)$/
const own = v => v.own !== undefined ? v.own : v.own = v.carry ?? (v.key === undefined && v.cook === undefined && !v.team && !v.kind && v.seed * 97 % 1 < .16 ? LOADS[floor(v.seed * 977 % 1 * LOADS.length)] : null)
function hands(e, v, g, p) {
  e.carry2 = v.carry2; const mine = own(v) ?? undefined
  if (p.walking || p.idle) { e.carry = g.carry ?? mine; return }
  if (g.carry !== undefined) { e.carry = g.carry; return }
  const i = v.legs.indexOf(g), a = v.legs[i - 1], z = v.legs[i + 1], was = a && (a.carry ?? mine), next = z && (z.carry ?? mine), down = DOWN[g.pose], long = g.t1 - g.t0; if (!was && !next) return
  if (!down && was && LIGHT.test(was) && (was === next || mine === was) && !g.act?.match(/lay|haul|cook|reach|clap/)) { e.carry = was; return }
  // on the way down, or in one bend if he stays on his feet
  const put = was ? down ? 1 - smooth(.1, .8, 1 - p.low) * (p.since < long / 2 ? 1 : 0) : smooth(60, 760, p.since) : 1, take = next ? down ? 1 - smooth(.1, .8, 1 - p.low) * (p.left < long / 2 ? 1 : 0) : smooth(60, 760, p.left) : 1
  if (put < 1) { e.carry = was; e.lower = put } else if (take < 1) { e.carry = next; e.lower = take } else if (was && was === next || down && was && !next) e.beside = was
  if (was !== next && !(down && !next)) e.fades = put < 1 ? smooth(1, .5, put) : take < 1 ? smooth(1, .5, take) : 1
  if (!down && e.act !== 'lay') e.dip = max(was ? smooth(0, 700, p.since) * smooth(1600, 800, p.since) : 0, next ? smooth(0, 700, p.left) * smooth(1600, 800, p.left) : 0)
}

// ---------------------------------------------------------------- turning round
// A figure is painted from five sides. Somebody who turns shows two of them for a quarter of a second, the one melting into the other: was says which it was, and how far that has got.
const EIGHTH = PI / 4, seenAs = q => { const r = hypot(q.x, q.y), ex = q.x / r, ez = q.y / r, fx = q.dx * ez - q.dy * ex; return [min(4, Math.round(Math.atan2(Math.abs(fx), -q.dx * ex - q.dy * ez) / EIGHTH)), fx < 0 ? -1 : 1, fx] }
export function turning(e, at) {
  if (e.y > 118) return // no more than two dozen dots high
  const [view, side, fx] = seenAs(e), runs = e.pose === 'run'
  // how quickly he is coming round, so that his head can melt from one view to the next as well
  const b = at(MELT / 2); let a = b ? Math.atan2(e.dy, e.dx) - Math.atan2(b.dy, b.dx) : 0; a = Math.atan2(sin(a), cos(a)); if (a && e.y < 70) e.spin = a * 2 / MELT
  // most people are nowhere near showing another side, and there is nothing more to find out about them
  if (!e.hurries) { const r = hypot(e.x, e.y), u = Math.atan2(Math.abs(fx), -(e.dx * e.x + e.dy * e.y) / r) / EIGHTH, far = 3.2 * Math.abs(a) + .05; if (Math.abs(u % 1 - .5) * EIGHTH > far && !((view === 0 || view === 4) && Math.abs(fx) < far)) return }
  const m = melting(view + (side > 0 ? 8 : 0) + (runs ? 16 : 0), dt => { const q = at(dt); if (!q) return; const [v, d] = seenAs(q); return v + (d > 0 ? 8 : 0) + ((q.runs ?? runs) ? 16 : 0) })
  e.view = [view, side]; if (m) e.was = [m[1] % 8, m[1] & 8 ? 1 : -1, m[0], m[1] & 16 ? 'run' : runs ? 'stand' : e.pose]
}
// the one who walks beside a passer-by: where he is and where he looks
function company(v, p) {
  const g = p.leg, q = abreast(v, p.walking ? g : v.legs[v.legs.indexOf(g) - 1], p); q.hx = q.dx; q.hy = q.dy
  if (!p.walking) { let to = [p.dx, p.dy]; if (g.chat) { const n = hypot(p.x - q.x, p.y - q.y) || 1; to = [(p.x - q.x) / n, (p.y - q.y) / n] } [q.dx, q.dy] = swing(q.dx, q.dy, ...to, min(smooth(250, 1550, p.since), smooth(0, 1100, p.left))) }
  return q
}

// ---------------------------------------------------------------- everyone who can be seen: people, animals, carts and bicycles. The drawing and the checks both read this
// every person's record has the same fields in the same order, which makes them quicker to read
const BLANK = { id: '', x: .5, y: .5, dx: .5, dy: .5, walked: .5, hx: .5, hy: .5, walking: false, soft: undefined, stride: undefined, pace: undefined, idle: undefined, here: undefined, seed: undefined, team: undefined, fixed: undefined, edge: undefined, who: undefined, pale: undefined, key: undefined, cook: undefined, pose: undefined, low: undefined, act: undefined, talk: undefined, since: undefined, left: undefined, doing: undefined, wrap: undefined, carry2: undefined, carry: undefined, fades: undefined, stroll: undefined, was: undefined, view: undefined, with: undefined, spin: undefined, dip: undefined, fade: undefined, beside: undefined, up: undefined, kick: undefined, looks: undefined, looking: undefined, lower: undefined, eased: undefined, roll: undefined, home: undefined, high: undefined, sway: undefined, wobble: undefined, along: undefined, cheer: undefined, gaze: undefined, high_: undefined, hurries: undefined, once: undefined }
const cache = { t: null, list: null, day: null }, TENT = [...BOOTH, 2.3], LATELY = [0, 1, 2, 3, 4].map(i => i * MELT / 4)
// out of the dark of a side street or a far gateway people come by degrees
const streets_ = e => e.here < 1 && (e.x > 25 || e.y > 150)
// how long after arriving, and before leaving, somebody is still on the move
const PARKED = 8000, settling = g => max(1700, DOWN[g.pose] ?? 0) + 100
const ends = v => { if (v.open === undefined) { const a = v.legs[0], z = v.legs.at(-1), p = a.walk ? a.line.at(0) : { x: a.at[0], y: a.at[1] }, q = z.walk ? z.line.at(z.line.length) : { x: z.at[0], y: z.at[1] }; v.open = [outside(p.x, p.y), outside(q.x, q.y)] } return v.open }
export const cast = frame => [...crowd(frame), cat(frame)]
export function crowd(frame) {
  if (cache.day === frame.today && cache.t === frame.time) return cache.list
  const { ms } = frame.local, day = frame.today, plan = planOf(day); plan.upTo(ms); plan.ahead(); const out = [], rope = LATELY.map(() => []), h = hourOf(ms), ball = ballAt(plan.props.games, ms)
  for (const v of plan.during(ms)) {
    if (v.from > ms || ms >= v.to) continue
    if (v.kept && ms >= v.keptFrom && ms < v.keptTo) { out.push(v.kept); continue }
    const p = place(v, ms), g = p.leg, r = v.kind === 'cab' ? 3.4 : v.kind ? 1 : .4, [a, z] = ends(v), pace = g.pace ?? 1
    const e = { ...BLANK, id: v.id, x: p.x, y: p.y, dx: p.dx, dy: p.dy, walking: p.walking, walked: p.walked, soft: p.soft, stride: p.stride, pace, idle: p.idle, hx: p.hx, hy: p.hy, here: smooth(0, 1.5, min(p.enter, p.toGo)), seed: v.seed, team: v.team, fixed: !p.walking && !p.idle, edge: outside(p.x, p.y, r) || a && p.enter < max(3, pace * 2.3) || z && p.toGo < max(3, pace * 2.3) }
    if (v.kind) { e.kind = v.kind; const m = p.walking && v.kind !== 'dog' && melting(p.dx < 0 ? -1 : 1, dt => { const q = place(v, ms - dt); return q ? q.dx < 0 ? -1 : 1 : undefined }); if (m) e.was = [m[1], m[0]]; e.r = v.r; e.load = v.dropped && ms > v.dropped ? 'saddle' : v.load; e.lamp = v.lamp; e.who = v.who; e.key = v.key; e.stubborn = g.stubborn; e.drink = g.drink ? smooth(0, 4000, p.since) * smooth(0, 3000, p.left) : 0; if (!p.walking) { e.since = min(p.since, PARKED); e.left = min(p.left, PARKED); if (v.kind === 'handcart' && !v.emptied && !v.dropped && !g.drink && p.since > PARKED && p.left > PARKED) { v.kept = e; v.keptFrom = g.t0 + PARKED; v.keptTo = g.t1 - PARKED } } if (v.kind === 'dog') { e.pose = g.pose ?? 'stand'; e.low = p.low } if (v.emptied) e.full = ms < v.filled[0] ? 1 - smooth(...v.emptied, ms) : smooth(...v.filled, ms); out.push(e)
      if (v.kind === 'cab') { const d = p.dx < 0 ? -1 : 1; out.push({ id: v.id + ' coachman', key: 'cabman', x: p.x + .62 * d, y: p.y - .03, up: .8, dx: d, dy: 0, walking: false, walked: 0, pose: 'sit', low: 1, act: 'drive', seed: .3, fixed: true, team: v.id, riding: true, edge: e.edge }); if (v.legs.length === 1) out.push({ id: v.id + ' fare', x: p.x - .62 * d, y: p.y - .02, up: .72, dx: d, dy: -.35, walking: false, walked: 0, pose: 'sit', low: 1, act: null, who: 'man', seed: .37, fixed: true, riding: true, edge: e.edge }) }
      if (v.kind === 'tank') { const d = p.dx < 0 ? -1 : 1; out.push({ id: v.id + ' driver', key: v.key, x: p.x + .82 * d, y: p.y - .02, up: .98, dx: d, dy: 0, walking: false, walked: 0, pose: 'sit', low: 1, act: 'drive', seed: .3, fixed: true, team: v.team, riding: true, edge: e.edge }) }
      continue }
    if (streets_(e)) e.fade = e.here
    e.who = v.who; e.pale = v.pale; e.key = v.key; e.cook = v.cook; e.pose = p.walking ? v.run ? 'run' : 'stand' : g.pose ?? 'stand'; e.low = p.low
    const settled = p.walking || !DOWN[g.pose] || p.low > .96; e.act = settled ? g.act ?? (p.walking ? v.act : null) : null; e.talk = e.act === 'talk'; if (!p.walking) { const slow = settling(g); e.since = min(p.since, slow); e.left = min(p.left, slow); e.doing = g.doing }
    e.wrap = day.cold > .4 && (v.from > at(17, 20) || v.to < at(8, 20)) && !v.key && v.cook === undefined && !v.run && v.act !== 'push' && v.who !== 'boy' && v.seed * 37 % 1 < .08 + .2 * day.cold
    hands(e, v, g, p)
    if (g.raise) e.up = g.raise * p.low
    if (g.turn != null) { if (g.act === 'ball') { e.kick = ball && ball.kick === g.turn && ball.u < .3 ? sin(ball.u / .3 * PI) : 0; e.act = null; if (ball && e.fixed) { e.looks = headed(e, LATELY.map(ago => { const b = ballAt(plan.props.games, ms - ago); return b && [b.x, b.y] })); e.looking = smooth(0, 1500, p.since) * smooth(0, 1200, p.left) } } else if (e.act === 'tell') { const span = 7 * MINUTE, u = ms % span; e.eased = smooth(0, 1800, u) * smooth(span, span - 1800, u); if (floor(ms / span) % 2 !== g.turn) e.act = 'listen' } }
    if (v.gaze && !p.walking && !p.idle) e.gaze = min(p.since, p.left)
    if (g.rope == null && g.tier == null && (p.walking || p.since < 1600 || p.left < 1400)) turning(e, dt => place(v, ms - dt))
    if (g.rope != null && !p.walking) { const was = ago => { const q = { x: p.x, y: p.y, dx: p.dx, dy: p.dy }; onTheRope(q, g.rope, p.since - ago, p.left + ago); return q }; LATELY.forEach((ago, i) => rope[i].push(was(ago))); onTheRope(e, g.rope, p.since, p.left); turning(e, was) } if (v.tent) e.home = 1, e.fade = smooth(0, .8, min(p.enter, p.toGo))
    if (g.tier != null && !p.walking) tumble(e, g.tier, +v.id.slice(-1), p.since, p.left)
    out.push(e)
    // somebody who has settled somewhere is the same from one moment to the next, so the record is kept until they stir
    if (!p.walking && !p.idle && g.tier == null && g.rope == null && g.turn == null && g.act !== 'lay' && !v.gaze) { const slow = settling(g); if (p.since > slow && p.left > slow) { v.kept = e; v.keptFrom = g.t0 + slow; v.keptTo = g.t1 - slow } }
  }
  const loads = h > 6.5 && h < 17 ? LOADS : EVENING
  const rush = hurry(day, ms), stride = day.rain && ms > day.rain.from && ms < day.rain.from + 110000 ? 8.5 : 3.5
  const now = frame.time + Math.round(rush)
  for (const [v, p] of passers.at(now)) {
    const g = p.leg, look = v.seed, wet = day.rain ? kept(day, ms, v.from - frame.time + ms, look) : 0; if (wet === 1) continue
    const runs = q => q && !q.idle && hurried(day, q.ms) && q.ms > day.rain.from + (4 + 5 * (look * 17 % 1)) * 1000 ? 1 : 0, run = runs({ idle: p.idle, ms }), near = p.enter < stride || p.toGo < stride, e = { ...BLANK, id: 'p' + v.id, x: p.x, y: p.y, dx: p.dx, dy: p.dy, hx: p.hx, hy: p.hy, walking: p.walking, idle: p.idle, walked: p.walked, stride: p.stride, pace: v.pace, soft: 1, here: smooth(0, 1.5, min(p.enter, p.toGo)), seed: look, pale: +v.route.slice(1) < 9, pose: run ? 'run' : 'stand', act: g.act, talk: g.talk, doing: g.doing, since: p.since, left: p.left, who: wet ? 'man' : undefined, carry: wet ? 'brolly' : look * 89 % 1 < .34 ? loads[floor(look * 991 % 1 * loads.length)] : undefined, edge: outside(p.x, p.y) || near }
    if (streets_(e)) e.fade = e.here
    if (day.rain && ms > day.rain.from && ms < day.rain.from + 110000) e.hurries = 1
    const then = dt => { const b = place(v, now - dt); if (b && e.hurries) b.runs = runs({ idle: b.idle, ms: ms - dt }); return b }; turning(e, then); out.push(e)
    if (!v.mate || wet || p.along < .6) continue
    // and whoever is with him, seldom quite in step
    const q = company(v, p), c = look * 17 % 1, f = { ...e, id: e.id + '+', x: q.x, y: q.y, dx: q.dx, dy: q.dy, hx: q.hx, hy: q.hy, walked: q.along, seed: c, who: look * 7 % 1 < .2 ? 'boy' : undefined, carry: c < .2 ? 'basket' : undefined, act: g.chat ? 'listen' : g.act, talk: 0, doing: undefined, was: undefined, view: undefined, stroll: p.walking ? 1 : 0, with: e.id, edge: e.edge || q.along < stride }; e.stroll = p.walking ? 1 : 0
    turning(f, dt => { const b = then(dt), c = b && company(v, b); if (c) c.runs = b.runs; return c }); out.push(f)
  }
  birds(out, ms, h, plan.R)
  // the two friends at our parapet
  const { R } = plan, sit = at(17, 5) + R('tea') * 35 * MINUTE, rise = at(20, 10) + R('tea end') * 60 * MINUTE
  // when it rains they take their tea indoors, and come out again once the stools are wiped
  const wet = day.rain, sat = !wet || wet.from > rise || wet.to < sit - 6 * MINUTE ? [[sit, rise]] : [[sit, wet.from + 34000], [max(sit, wet.to + 6 * MINUTE), rise]].filter(([a, b]) => b > a + 8 * MINUTE), stay = sat.find(([a, b]) => ms > a && ms < b)
  if (stay) for (const [i, id] of ['friend in the fez', 'friend in brown'].entries()) out.push({ id, x: 3 + i * 1.6, y: 7, dx: -1, dy: 0, walking: false, walked: 0, terrace: i + 1, enter: smooth(0, 5000, min(ms - stay[0] - i * 4000, stay[1] - ms - i * 3000)), seed: .3 + i * .3, fixed: true, edge: true })
  if (day.now.troupe) lookUp(out, rope)
  // what people on foot have to go round: the tent, and the carriage while it stands there with the horse in front of it
  const solid = day.now.troupe ? [TENT] : []; for (const p of out) if (p.kind === 'cab' && p.fixed) solid.push([p.x + (p.dx < 0 ? -.8 : .8), p.y, 1.35, 3.1, p.id, smooth(0, 5000, p.since) * smooth(0, 5000, p.left)])
  cache.list = shoo(apart(out, solid)); cache.t = frame.time; cache.day = frame.today
  return cache.list
}

// pigeons on the ground step out of the way of feet, and flutter if the feet come too close
function shoo(list) {
  const down = list.filter(b => b.kind === 'bird' && b.air < .3); if (!down.length) return list
  // each keeps to the side it favours, so that it never darts across under somebody's foot
  for (const p of list) if (p.walking) for (const b of down) { const x = b.x - p.x, y = b.y - p.y; if (x > 1.2 || x < -1.2 || y > 1.2 || y < -1.2) continue; const u = hypot(x, y) / 1.2; if (u < 1) { const k = (1 - u) ** 2 * going(p), side = Math.tanh((x * p.dy - y * p.dx + (b.seed < .5 ? .3 : -.3)) / .5) * .95 * k; b.px = (b.px ?? 0) + p.dy * side + x * k * .9; b.py = (b.py ?? 0) - p.dx * side + y * k * .9; b.near = max(b.near ?? 0, 1 - u) } }
  for (const b of down) if (b.near) { const n = hypot(b.px, b.py), k = 1.3 * Math.tanh(n / 1.3) / (n || 1) * smooth(.3, 0, b.air); b.x += b.px * k; b.y += b.py * k; b.h += .16 * smooth(.45, .8, b.near); if (n > .1) b.d = b.px > 0 ? 1 : -1 }
  return list
}
// pigeons: they feed in one spot, then something puts them up and they settle in another. They sleep on the roofs of the souk
const PERCH = [[-1.4, 25], [2.8, 33.6], [-12.4, 28.6], [-16.4, 44], [2.7, 54.6], [-12, 71], [-24, 56], [8.2, 36], [-2.8, 53.4]], ROOST = [29, 66, 6.5], UP = at(6, 20), HOME = at(16, 24)
function birds(out, ms, h, R) {
  for (let k = 0; k < 2; k++) {
    const span = 210000 + 90000 * k, n0 = floor(UP / span), n1 = floor(HOME / span); if (ms < n0 * span || ms > (n1 + 1) * span) continue
    const n = floor(ms / span), u = ms % span, spot = i => i <= n0 || i > n1 ? ROOST : [...PERCH[floor(R('perch', k, i) * PERCH.length)], 0], a = spot(n), b = spot(n + 1), long = (6 + hypot(b[0] - a[0], b[1] - a[1]) / 5) * 1000, far = (a[2] || b[2] ? 1 : 0)
    if (a[2] && u < span - long - 2000) continue
    for (let i = 0; i < 13; i++) {
      const ox = (i % 4 - 1.5 + .7 * (R('bx', k, i) - .5)) * 1.15, oy = (floor(i / 4) - 1.5 + .7 * (R('by', k, i) - .5)) * 1, off = R('bo', k, i) * 1800, f = clamp((u - (span - long - 1800) - off) / long), peck = floor(ms / 900 + R('bp', k, i) * 9), beat = ms / 900 + R('bp', k, i) * 9 - peck, hop = (lerp(R('hop', k, i, (peck - 1) % 97), R('hop', k, i, peck % 97), smooth(0, .15, beat)) - .5) * .3, e = f * f * (3 - 2 * f), up = sin(f * PI), y = lerp(a[1], b[1], e) + oy * (1 + up) + up * 5, hh = lerp(a[2], b[2], e) + up * (far ? 3 : 6 + 3 * R('bh', k, i)), x = lerp(a[0], b[0], e) + ox * (1 + up * .6) + hop * smooth(.1, 0, f) + up * 4 * sin(f * 5 + k)
      if (a[2] && f === 0) continue; if (b[2] && f >= .995) continue
      out.push({ id: `bird ${k}-${i}`, kind: 'bird', seed: R('bs', k, i), air: f > .5 ? 1 - f : f, x, y, h: hh, d: f ? (b[0] > a[0] ? 1 : -1) : hop > 0 ? 1 : -1, flap: floor(ms / 90 + i * 1.7) % 2, fixed: true, edge: outside(x, y) || hh > 2.5 })
    }
  }
}

// ---------------------------------------------------------------- things: stalls going up and coming down, lamps, fires, goods
const step01 = (k, n) => k >= 1 ? 1 : floor(k * n) / n
export function scenery(frame) {
  const { ms } = frame.local, day = frame.today, plan = planOf(day), { stall, props, R, open } = plan, h = hourOf(ms), late = day.dusk, lamps = [], out = { stalls: [], lamps, goods: [], smoke: [] }; plan.upTo(ms)
  for (const s of stall) {
    if (ms < s.from || ms > s.off) continue
    const st = stalls[s.n], w = s.when, up = (a, b, ta, tb) => (a == null ? 0 : smooth(a + 2500, a + 2500 + ta, ms) * (b == null ? 1 : 1 - smooth(b + 1500, b + 1500 + tb, ms))), lamp = smooth(s.lamp, s.lamp + 9000, ms) * (1 - smooth(s.pack, s.pack + 5000, ms))
    out.stalls.push({ n: s.n, posts: st.tent ? [0, 1, 2, 3].map(i => up(w['post' + i], w['unpost' + i], 5000, 4000)) : null, canvas: st.tent ? up(w.canvas, w.uncanvas, 16000, 14000) : 0, cloth: up(w.cloth, w.uncloth, 4000, 3500), pots: min(step01(clamp((ms - w.pots - 4000) / (s.up - w.pots - 8000)), 8), 1 - step01(clamp((ms - w.unpots) / 92000), 8)), bench: ms > w.bench + 2500 && ms < w.unbench + 6000 ? 1 : 0, lamp })
    if (lamp > 0) lamps.push({ X: st.X + st.lampX, Z: st.Z + .2, h: 2, I: st.power * lamp * (1 + .12 * s.wild), big: 1 + .06 * s.wild, seed: st.seed })
    const cooking = smooth(s.up, s.up + 6 * MINUTE, ms) * (1 - smooth(s.pack - 15 * MINUTE, s.pack, ms)); if (cooking > 0 && (st.smoke < .36 || st.Z < 56)) out.smoke.push({ X: st.X + st.lampX * 1.2, Z: st.Z, k: (.8 + st.smoke * 1.2) * cooking, seed: st.seed })
  }
  const lit = (a, b, slow = 8000) => smooth(a, a + slow, ms) * (1 - smooth(b, b + 6000, ms)), add = (X, Z, hh, I, big, k, o) => { if (k > 0) lamps.push({ X, Z, h: hh, I: I * k, big, seed: (X * 7.3 % 1 + 1) % 1, ...o }) }, fire = { fire: 1, small: 1 }
  // a fire of embers and rags for each ring
  const flame = (X, Z, I, a, b) => { const k = lit(a, b, 30000); if (k > 0) { out.goods.push({ name: 'fire', x: X, y: Z, glow: k }); add(X, Z, .45, I, .8, k, fire) } }
  const BAND = bandAt(day.now.troupe); flame(BAND.X - .7, BAND.Z + .4, .8, at(15, 54), at(16, 17)); flame(BAND.X - .7, BAND.Z + .4, 1.25, at(17, 38) + late, at(23, 4)); flame(TUMB.X + 1.8, TUMB.Z - 2.6, 1, at(17, 40) + late, at(20, 2)); if (day.now.tell.stage === 'far') flame(-5.7, 76.3, 1, at(17, 45) + late, at(21, 54)); else if (day.now.tell.stage === 'near') flame(NEAR_RING.X + .9, NEAR_RING.Z + .3, 1.1, at(17, 45) + late, at(21, 54))
  const cartOn = lit(at(17, 26) + late, at(22, 46)), tailorOn = lit(at(17, 8) + late, at(21, 28)); add(CART.X + 1.15, CART.Z + .3, 1.88, 1.15, .85, cartOn, { small: 1 }); add(TAILOR.X + .2, TAILOR.Z + .3, 1.9, 1, 1, tailorOn)
  FAR_LAMPS.forEach(([X, Z], i) => add(X, Z, 1.2, .7, .8, lit(at(17, 40 + i * 4) + late, at(22, 20 + i * 13))))
  // everything set down on the ground, from the plan
  for (const p of props) {
    if (ms < p.from || ms > p.to) continue
    const grow = p.grow ? clamp((ms - p.from) / p.grow) : 1, pack = p.pack ? clamp((p.to - ms) / p.pack) : 1, k = min(grow, pack), g = { name: p.name, x: p.x, y: p.y, flat: p.flat, tall: p.tall, cloth: p.cloth, tint: p.tint, size: p.k ?? 1 }
    if (p.flat) g.al = (p.al ?? 1) * smooth(0, 1, k); else if (p.opens) { g.tall = 1; g.wide = min(lerp(.12, 1, smooth(1200, 3000, ms - p.from)), lerp(.12, 1, smooth(900, 2700, p.to - ms))) } else if (p.raise) g.rise = min(smooth(0, p.raise, ms - p.from), smooth(0, p.raise, p.to - ms)); else if (k < 1) g.reveal = p.grow > 20000 || p.pack > 20000 ? step01(k, 9) : smooth(0, 1, k)
    if (p.glow) { const a = lit(p.glow[0], p.glow[1], 5000) * smooth(p.to, p.to - 5500, ms); g.glow = a; // however hastily it is snatched up, a lamp dies down first
      if (a > 0) add(p.x, p.y, p.name === 'soup' ? .4 : p.name === 'awning' ? 1.9 : .3, p.name === 'brazier' ? 1.2 : p.name === 'soup' ? .5 : p.x > -6 && p.y > 31 ? 1.5 : .85, p.name === 'awning' ? .9 : p.name === 'hurricane' ? 1.15 : .7, a, { fire: p.name !== 'hurricane' && p.name !== 'awning', small: 1 }) }
    if (p.name === 'mast' && p.lit) add(p.x, p.y - .1, TOP + .35, .75, .55, lit(p.lit[0], p.lit[1]) * (g.rise ?? 1), { small: 1 })
    if (p.steam || p.name === 'soup') out.smoke.push({ X: p.x, Z: p.y, k: .22 * min(1, (ms - p.from) / 120000) * smooth(p.to, p.to - 7000, ms), seed: .37, steam: 1 })
    out.goods.push(g)
  }
  // oranges: stacked up when he comes, sold off through the day, and now and then all over the ground
  const come = smooth(at(8, 14), at(8, 20), ms) * (1 - smooth(at(22, 40), at(22, 47), ms)), spill = props.spill, gone = spill && ms > spill.from ? 1 : 0, rebuilt = gone ? smooth(spill.from + 90000, spill.from + 240000, ms) : 0
  out.cart = { left: Math.round((gone ? 3 * rebuilt : 5 - floor(3 * smooth(at(17), at(22, 40), ms) + R('sold') * .9)) * come), right: Math.round((4 - floor(3 * smooth(at(16), at(22), ms) + R('sold2') * .9)) * come), lamp: cartOn, cloth: day.now.love.wed > 24 ? 1 : 0 }
  if (gone && ms < spill.from + 200000) out.spill = spill.at.map((o, i) => { const s = (ms - spill.from) / 1000 - o.wait, to = o.rest; if (s < 0 || ms > (spill.picks[i] ?? spill.from + 60000)) return null; const fall = clamp(s / .5), k = 1 - (1 - clamp((s - .35) / o.long)) ** 2.4; return { x: lerp(CART.X - .7 + sin(i * 2.4) * .3, to[0], k), y: lerp(CART.Z - .55, to[1], k), h: s < .5 ? 1.3 * (1 - fall * fall) + .07 : .07 + .22 * Math.abs(sin((s - .5) * 7)) * max(0, 1 - (s - .5) / .9) } }).filter(Boolean)
  out.tailor = { curtain: ms < at(12) || ms > at(16) ? max(1 - smooth(open.tailor[0], open.tailor[0] + 14000, ms), smooth(open.tailor[1], open.tailor[1] + 14000, ms)) : 0, lamp: tailorOn }
  out.ball = ballAt(props.games, ms)
  // the kite: up with a few tugs, then leaning about on the wind, and hauled in again
  if (props.kite && ms > props.kite[0] && ms < props.kite[1]) { const [a, b] = props.kite, s = ms / 1000, k = min(smooth(a, a + 50000, ms), smooth(b, b - 40000, ms)), w = day.wind; out.kite = { X: KITE.X, Z: KITE.Z, x: KITE.X - (4 + 7 * w) * k + 1.3 * sin(s * .23) + .5 * sin(s * .71), y: KITE.Z + 5 * k, h: 1.3 + (11.5 + 3 * w) * k + .7 * sin(s * .31 + 1) + .3 * sin(s * .9), turn: .25 * sin(s * .5) + .12 * sin(s * 1.7) } }
  // on the hottest afternoons a whirl of dust gets up and wanders across
  if (day.heat > .4 && !day.rain) for (let i = 0; i < 3; i++) { const a = at(12, 30) + (i * 70 + 55 * R('devil', i)) * MINUTE, long = (45 + 30 * R('devil long', i)) * 1000, u = (ms - a) / long; if (u > 0 && u < 1 && R('devil?', i) < .4 + .6 * day.heat) { const s = R('devil way', i) < .5 ? 1 : -1; out.devil = { X: lerp(-31, -4, s > 0 ? u : 1 - u) + 1.6 * sin(u * 9), Z: lerp(88, 52, u) + 4 * sin(u * 5 + i), k: smooth(0, .15, u) * smooth(1, .75, u), h: 5 + 3 * R('devil h', i) } } }
  // lights in the town: how many windows and shops are lit
  out.windows = max(smooth(17.1 + late / HOUR, 18.2 + late / HOUR, h) * (1 - .75 * smooth(21, 24, h)), h < 4 ? .22 - .16 * smooth(0, 3, h) : 0, .2 * smooth(4.6, 5.4, h) * (1 - smooth(6, 6.6, h)))
  return out
}

export default { days, initial: { nights: 0 }, rules: {} }
