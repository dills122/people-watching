// People with time on their hands: what catches their eye on the way, and those who only pass through.
import { dice } from '../../jam/people.js'
import { stalls, RING, BAND, TUMB, CART, TAILOR } from './place.js'
import { amble, chain, hourOf, lerp, place, reverse, smooth, spot, HOUR } from './move.js'
import { PITCHES, SOUP, LAD } from './day.js'
import { FIRST_TEA } from './hours.js'
const { floor, hypot, cos, sin, PI, max, min } = Math, SEC = 1000

// ================================================================ what there is to look at. from and to: hours of the day. reach: from how far it draws the eye. crowd: how wide the ring of people round it is
let list
const sights = () => list ??= [
  { x: RING.X, y: RING.Z, from: 16.3, to: 22.3, reach: 13, crowd: 7.2, pull: 3 }, { x: BAND.X, y: BAND.Z, from: 16.3, to: 23, reach: 13, crowd: 7, pull: 3 }, { x: TUMB.X, y: TUMB.Z, from: 16.1, to: 20, reach: 15, crowd: 6.4, pull: 3 },
  { x: -4, y: 32, from: 9.3, to: 12.2, reach: 11, crowd: 4.6, pull: 2 }, { x: -8.8, y: 37.8, from: 9.7, to: 12.3, reach: 10, crowd: 4.2, pull: 2 }, { x: -8.8, y: 37.8, from: 14.8, to: 16.7, reach: 10, crowd: 4.2, pull: 2 }, { x: -13.4, y: 53.6, from: 10.1, to: 12.1, reach: 10, crowd: 4.2, pull: 2 },
  { x: CART.X, y: CART.Z, from: 8.4, to: 22.6, reach: 7, pull: 1.4 }, { x: TAILOR.X, y: TAILOR.Z, from: 9, to: 21.4, reach: 8, pull: 1 }, { x: LAD[0], y: LAD[1], from: 16.8, to: 22.4, reach: 6, pull: 1 }, { x: SOUP[0], y: SOUP[1], from: 4.9, to: 7.6, reach: 7, pull: 1.5 }, { x: FIRST_TEA[0], y: FIRST_TEA[1], from: 5, to: 7, reach: 7, pull: 1.5 },
  ...stalls.filter(s => s.Z < 100).map(s => ({ x: s.X, y: s.Z, from: 16.6, to: 23.4, reach: 6, pull: 1 })), ...PITCHES.map(p => ({ x: p.x, y: p.y, from: p.open + .4, to: p.till, reach: 6, pull: 1 }))
]
// Somebody at p, heading along f, may stop here. For what, and for how long? Most look at whatever is near; some only at the sky, or back the way they came, or to their bundle.
export const sightAt = (hour, o = {}) => (p, f, r) => {
  if (p.y > 118) return null
  if (o.mate && r('talk') < .5) return { for: (4 + 11 * r('long') ** 1.6) * SEC, chat: 1, act: 'talk', talk: 1 }
  const seen = []; let all = 0
  for (const s of sights()) { if (hour < s.from || hour > s.to) continue; const x = s.x - p.x, y = s.y - p.y, d = hypot(x, y); if (d > s.reach || d < 1 || (x * f.dx + y * f.dy) / d < -.4) continue; const k = s.pull * (1.15 - d / s.reach); all += k; seen.push([s, d, k]) }
  const q = r('what'), turn = (a, far = 9) => [p.x + far * (f.dx * cos(a) - f.dy * sin(a)), p.y + far * (f.dx * sin(a) + f.dy * cos(a))], side = r('side') < .5 ? -1 : 1
  if (all && q < .78) { let pick = r('which') * all, i = 0; while (i < seen.length - 1 && (pick -= seen[i][2]) > 0) i++; const [s, d] = seen[i], face = [s.x + 1.4 * (r('at') - .5), s.y]
    // near enough to a ring to hear, some stay for a good while
    if (s.crowd && d < s.crowd + 4 && r('stay') < .7) return { for: (14 + 62 * r('long') ** 1.5) * SEC, face, act: r('how') < .5 ? 'listen' : null }
    return { for: (4 + 11 * r('long') ** 1.4) * SEC, face, act: null } }
  if (q < .86) return { for: (3.4 + 4 * r('long')) * SEC, face: turn(side * .5), act: null, doing: 'sky' }
  if (q < .93) return { for: (3.2 + 2 * r('long')) * SEC, face: turn(side * .35), act: null, doing: 'hitch' }
  return { for: (4 + 7 * r('long')) * SEC, face: turn(side * (r('back') < .4 ? 2.6 : 1.1 + .5 * r('about'))), act: null }
}
// how fast somebody goes who is only passing. Every eighth is old, loaded or lost in thought; one in thirty is late
const paceOf = (r, day) => (r < .13 ? lerp(.44, .6, r / .13) : r < .84 ? lerp(.66, .92, (r - .13) / .71) : r < .967 ? lerp(.92, 1.06, (r - .84) / .127) : 0) * day || lerp(1.24, 1.4, (r - .967) / .033)

// ================================================================ passers-by. Nobody is stored: each one follows from the seed and the clock
const SLOT = 5000
export function strollers({ seed, routes, rate, width = 2 }) {
  const random = dice(seed), slots = new Map(), longest = max(...routes.map(r => r.line.length)) / .42 * SEC + 260 * SEC, back = new Map()
  function fill(slot) {
    if (slots.has(slot)) return slots.get(slot)
    const t = slot * SLOT, wanted = max(0, rate(t)) * SLOT / 60000, people = [], count = floor(wanted) + (random(slot, 'extra') < wanted % 1 ? 1 : 0), shares = routes.map(r => max(0, typeof r.share === 'function' ? r.share(t) : r.share ?? 1)), all = shares.reduce((a, b) => a + b, 0), hour = hourOf(t % (24 * HOUR) - 4 * HOUR), light = 1 + .07 * smooth(6, 8, hour) * (1 - smooth(16, 18, hour))
    for (let i = 0; i < count && all > 0; i++) {
      const r = (...k) => random(slot, i, ...k); let pick = r('route') * all, n = 0; while (n < shares.length - 1 && (pick -= shares[n]) >= 0) n++
      const { line, name } = routes[n], look = r('look'), q = r('pace'), late = q >= .967, pair = !late && look * 53 % 1 < .27, pace = paceOf(q, light) * (pair ? .93 : 1), wide = (r('side') * 2 - 1) * width / 2, sight = sightAt(hour, { mate: pair }), id = slot + ':' + i, from = t + floor(r('start') * SLOT)
      let parts = late ? [{ line, pace, wide }] : amble(line, { r, pace, wide, every: 33, sight })
      // now and then somebody remembers something, and goes back the way he came
      if (!late && !pair && line.length > 40 && r('forgot') < .035) { if (!back.has(line)) back.set(line, reverse(line)); const d = line.length * lerp(.35, .6, r('where')); parts = [{ line, a: 0, b: d, pace, wide, curve: 0 }, { idle: 1, for: 4200 + 2500 * r('think'), act: null }, { line: back.get(line), a: line.length - d, b: line.length, pace: pace * 1.12, wide: -wide, curve: 0 }] }
      const v = chain(id, from, parts, { seed: look, pace }); v.route = name; v.late = late
      if (pair) { const k = look * 31 % 1 < .5 ? 1 : -1, c = look * 97 % 1 * 6; v.mate = { k, c }; for (const g of v.legs) if (g.chat) { const m = abreast(v, v.legs[v.legs.indexOf(g) - 1], null); g.face = [m.x, m.y] } }
      people.push(v)
    }
    slots.set(slot, people); if (slots.size > 4000) slots.delete(slots.keys().next().value)
    return people
  }
  return { at(t) { const out = []; for (let s = floor((t - longest) / SLOT); s <= floor(t / SLOT); s++) for (const v of fill(s)) if (t >= v.from && t < v.to) out.push([v, place(v, t)]); return out } }
}
// Whoever walks with him: at his side, a little behind, now more and now less. Walking towards us or away they keep wide of each other, or they would look like one.
export function abreast(v, g, p) {
  const w = p ? p.along : g.a + g.d, h = spot(g, w), across = Math.abs(h.dx), lag = lerp(.34, .95, across) + .32 * sin(w / 5.5 + v.mate.c), s = spot(g, max(0, w - lag), v.mate.k * lerp(.94, .62, across)); s.along = w - lag
  return s
}

// ================================================================ the evening drift. Most people have not come for one ring. They stand at the edge of it, hear a little, and wander on to the next
// rings: { X, Z, r (outside the last row), open, close, draw(hour) }. free(x, y): nothing else stands there.
export function drift({ R, job, visit, rings, free, many }) {
  let made; const plan = () => {
    if (made) return made; made = []
    const spots = rings.map((c, k) => { const out = [], n = floor(2 * PI * c.r / 1.08); for (let i = 0; i < n; i++) { const a = (i + .5 + .3 * (R('edge', k, i) - .5)) / n * 2 * PI, r = c.r + .34 * R('edge out', k, i); if (sin(a) < -.5) continue; const p = [c.X + cos(a) * r, c.Z + sin(a) * r * 1.02]; if (free(...p)) out.push({ p, taken: [] }) } return out })
    const first = 16.35 - 4, last = 22.3 - 4
    for (let i = 0; i < many; i++) {
      const r = (...q) => R('drift', i, ...q), pace = lerp(.54, .92, r('pace')), two = r('two') < .3, stops = [], n = 2 + floor(3.4 * r('stops')); let t = (first + (last - first) * r('when') ** 1.12) * HOUR, k = -1, here = null
      for (let s = 0; s < n; s++) {
        const open = rings.map((c, j) => j === k || t < c.open || t > c.close - 6 * 60 * SEC ? 0 : c.draw(hourOf(t)) * (here ? 1 / (6 + hypot(c.X - here[0], c.Z - here[1])) : 1)), all = open.reduce((a, b) => a + b, 0); if (!all) break
        let pick = r('ring', s) * all, j = 0; while (j < open.length - 1 && (pick -= open[j]) >= 0) j++; const c = rings[j], list = spots[j]; if (!list.length) break
        const go = here ? hypot(c.X - here[0], c.Z - here[1]) / pace * 1.2 * SEC : 0, until = min(t + go + (45 + 330 * r('stay', s) ** 1.7) * SEC, c.close); let place_ = null
        for (let q = 0; q < 7 && !place_; q++) { const m = floor(r('spot', s, q) * (list.length - 1)), pair = two ? [list[m], list[m + 1]] : [list[m]]; if (pair.every((l, h) => !h || hypot(l.p[0] - pair[0].p[0], l.p[1] - pair[0].p[1]) < 1.7) && pair.every(l => l.taken.every(([a, b]) => until + 2 * SEC < a || t + go * .6 > b))) place_ = pair }
        if (!place_) continue; for (const l of place_) l.taken.push([t + go * .6, until + 2 * SEC])
        stops.push({ c, at: place_.map(l => l.p), from: t + go, until, act: r('how', s) < .42 ? 'listen' : r('how', s) < .55 ? 'talk' : null }); t = until; k = j; here = place_[0].p
      }
      if (stops.length) made.push({ i, pace, two, stops, r })
    }
    return made
  }
  for (let m = 0; m < 24; m++) job((16 - 4) * HOUR, () => plan().forEach((d, q) => { if (q % 24 !== m) return
    for (let h = 0; h < (d.two ? 2 : 1); h++) visit(`drift${d.i}${h ? '+' : ''}`, d.stops.map((s, n) => ({ at: s.at[h], ...(n ? {} : { from: s.from + h * 900 }), until: s.until + h * 1100, face: [s.c.X, s.c.Z], act: s.act === 'talk' && !d.two ? null : s.act, talk: s.act === 'talk' && d.two ? 1 : undefined })), { pace: d.pace, side: d.two ? (h - .5) * .86 : undefined, seed: d.r('look', h), ...(d.two ? { team: 'drift' + d.i, twist: d.r('twist'), gate: undefined } : {}) }) }))
}
