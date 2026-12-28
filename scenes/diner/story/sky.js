// ---- weather and the seasons. The street is washed down before dawn, so it shines at four; showers do the rest, and when it is cold enough they fall as snow.
import { dice } from '../../../jam/people.js'
const sky = dice('weather'), { floor, min, max, sin, cos, PI, tanh } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ramp = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const wander = (key, x) => { const i = floor(x), f = x - i, u = f * f * (3 - 2 * f); return (sky(key, i) * (1 - u) + sky(key, i + 1) * u) * 2 - 1 } // -1 to 1, changing slowly
export const yearDay = day => ((day + 250) % 365 + 365) % 365 // the story opens on 8 September
export const WASH = 22.42 // hours after four: when the washing truck comes by, give or take
export const washAt = day => WASH + (sky(day, 'truck') - .5) * .2

// Degrees, by the season, a spell of warm or cold days, and the hour. h: hours since 04:00.
export const warmth = (day, h) => 12.4 - 12.6 * cos((yearDay(day) + h / 24 - 24) / 365 * 2 * PI) + 5 * wander('spell', (day + h / 24) / 3.4) + 3.4 * cos((h - 11.5) / 12 * PI)

// Each day has at most one spell of gray weather, and on two days in five something falls out of it.
const spells = new Map()
function spell(day) {
  if (spells.has(day)) return spells.get(day); const kind = sky(day, 'kind'); let s = null
  if (kind >= .45) { const from = 1 + sky(day, 'from') * 16, long = 1 + sky(day, 'long') * (kind > .8 ? 9 : 4), falls = kind > .6; s = { from, to: from + long, falls, snow: falls && warmth(day, from + long / 2) < 4.4, heavy: kind > .8 } }
  spells.set(day, s); if (spells.size > 900) spells.clear(); return s
}
const pour = (s, k, d) => ramp(s.from, s.from + .2, k) * (1 - ramp(s.to - .25, s.to, k)) * (.55 + .45 * sin(k * 5 + d) ** 2)

// How much snow lies, 0 to 1, hour by hour. It is worked out in order from the first day, since today's snow is yesterday's.
const beds = [new Float32Array(25)]
function bed(day) {
  if (day < 0) return beds[0]
  while (beds.length <= day + 1) { const d = beds.length - 1, was = beds[d], out = new Float32Array(25); out[0] = was[24]
    for (let h = 0; h < 24; h++) { let v = out[h]; for (const e of [d - 1, d]) { const s = spell(e), k = h + .5 + (d - e) * 24; if (s?.snow && k > s.from && k < s.to) v += s.heavy ? .15 : .1 } const T = warmth(d, h + .5) - (spell(d)?.snow ? 4 : 0); v -= .006 + max(0, T - .5) * .013; out[h + 1] = clamp(v) }
    beds.push(out) }
  return beds[day + 1]
}
export function lying(day, h) { const b = bed(day), i = min(23, floor(h)); return b[i] + (b[i + 1] - b[i]) * (h - i) }

// A night when so much came down since morning that nobody can get home.
export const snowbound = day => lying(day, 18) > .65 && lying(day, 18) - lying(day, 0) > .3

// The truck comes along the front from the right at a walking pace, unless there is snow down or it would freeze. x: where its spray bar is, in the diner's measure; ahead of it the street is as it was.
const FROM = -9, TO = 30, PACE = 2.3
export const washes = day => lying(day, WASH) < .06 && warmth(day, WASH) > -1.5
export function washing(day, h) { const s = (h - washAt(day)) * 3600, x = FROM + s * PACE; return s > 0 && x < TO && washes(day) ? x : null }
export const washedAt = (day, x) => washes(day) ? (day * 24 + washAt(day)) * 3600 + (x - FROM) / PACE : -1 // in seconds since the story began

// The wind, at so many seconds into the story. way: -1 to 1, towards the left or the right of the picture; base: how it blows today; gust: what comes on top, a few seconds at a time.
export function wind(sec) {
  const x = sec / 86400, season = .5 + .5 * cos((yearDay(floor(x)) + x % 1 - 325) / 365 * 2 * PI), way = tanh(4 * wander('way', x / 2.3)), base = Math.abs(way) * (.14 + .3 * (.5 + .5 * wander('blow', x * 1.7)) + .3 * season * (.5 + .5 * wander('blow', x * .6 + 50)))
  let gust = 0; const n = floor(sec / 38); for (const k of [n - 1, n]) { const a = k * 38 + 22 * sky('gust', k, 'at'), long = 4 + 7 * sky('gust', k, 'long'), u = (sec - a) / long; if (u > 0 && u < 1) gust = max(gust, sin(PI * u) ** 2 * (.25 + .75 * sky('gust', k))) }
  return { way, base, gust: gust * (.25 + base), now: base * .55 + gust * (.25 + base) }
}
// Leaves come down through October and are gone by the middle of December. A few scraps blow about all year.
export const leafage = day => { const y = yearDay(day); return .05 + .95 * ramp(280, 302, y) * (1 - ramp(330, 352, y)) }
// Christmas: strings of lights from the first week of December until Twelfth Night.
// The two weeks before Christmas, when people carry parcels home, and trees.
export const shopping = day => { const y = yearDay(day); return y >= 344 && y < 358 }
export const festive = day => { const y = yearDay(day); return y >= 339 || y < 6 }

export function weather(day, h) { // h: hours since 04:00
  const at = washAt(day), T = warmth(day, h) - (spell(day)?.snow ? 3 : 0), lies = lying(day, h); let gray = 0, wet = washes(day - 1) || day < 1 ? 1 - ramp(1.5, 4.5, h) : 0, rain = 0, glass = 0, snow = 0 // last night's washing dries by breakfast
  for (const d of [day - 1, day]) { const k = h + (day - d) * 24, s = spell(d); if (!s) continue
    gray = max(gray, ramp(s.from - 2, s.from - .3, k) * (1 - ramp(s.to, s.to + 2, k)) * (s.falls ? 1 : .8)); if (!s.falls) continue
    if (s.snow) snow = max(snow, ramp(s.from, s.from + .4, k) * (1 - ramp(s.to - .5, s.to, k)) * (s.heavy ? 1 : .6) * (.6 + .4 * sin(k * 3 + d) ** 2))
    else { wet = max(wet, ramp(s.from, s.from + .3, k) * (1 - ramp(s.to, s.to + 3, k))); glass = max(glass, ramp(s.from, s.from + .12, k) * (1 - ramp(s.to, s.to + .7, k))); rain = max(rain, pour(s, k, d)) } }
  wet = max(wet, ramp(.02, .3, lies) * (.35 + .4 * ramp(-1, 3, T))) // slush
  const x = washing(day, h), before = wet; if (h >= at && washes(day)) wet = 1
  return { gray, wet, rain, glass, snow, lies, warmth: T, wind: wind((day * 24 + h) * 3600), leaves: leafage(day), wash: x === null ? null : { x, before } }
}
const falls = (t, snow) => { const day = floor(t / 864e5), h = t % 864e5 / 36e5; for (const d of [day - 1, day]) { const s = spell(d), k = h + (day - d) * 24; if (s?.falls && s.snow === snow && k > s.from && k < s.to && pour(s, k, d) > .2) return true } return false }
export const raining = t => falls(t, false), snowing = t => falls(t, true)
