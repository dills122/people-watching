// The time of year and the weather. A day's weather is settled once, when the day begins (skyFor); after that it is only read off the clock.
import { clamp, lerp, smooth, TAU } from './view.js'

const at = (h, m = 0) => ((h + m / 60 - 4 + 24) % 24) * 3600, DAY = 864e5, START = Date.UTC(1936, 0, 28)   // manifest.calendarStart
// How warm the season is: 0 in the last week of January, 1 in the last week of July.
export const season = yearDay => 0.5 - 0.5 * Math.cos((yearDay - 24) / 365 * TAU)

// Holidays, kept on the visitor's own weekdays. Easter is the Sunday nearest to where the calendar puts it. n: days before (-) or after it.
function easter(year) { const a = year % 19, b = Math.floor(year / 100), c = year % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), q = h + l - 7 * m + 114; return Date.UTC(year, Math.floor(q / 31) - 1, q % 31 + 1) }
export function feastOf(day, { month, date, weekday }) {
  const now = START + day * DAY, days = t => Math.round((now - t) / DAY), wd = weekday > 3 ? weekday - 7 : weekday, off = days(easter(new Date(now).getUTCFullYear()))
  if (Math.abs(off - wd) <= 3 && wd >= -3 && wd <= 1) return { name: 'easter', n: wd }
  if (month === 7 && date >= 3 && date <= 5) return { name: 'fourth', n: date - 4 }
  if (month === 11 && date >= 22 && date <= 29) { const t = date - (weekday + 3) % 7; if (t >= 22 && t <= 28 || weekday === 3 && date + 1 <= 28) return weekday === 3 ? { name: 'thanks', n: -1 } : date - t <= 3 ? { name: 'thanks', n: date - t } : null }
  if (month === 12 && date >= 6) return { name: 'christmas', n: date - 25 }
  return null
}

// wet: whether this is one of the wet days. cloud: how grey it is, 0 to 1. warm: how warm.
export function skyFor({ random, local, wet, cloud, warm, lying = 0 }) {
  const d = local.yearDay, spring = d >= 59 && d < 152, summer = d >= 152 && d < 244, autumn = d >= 244 && d < 335, falls = []; let base = cloud, heavy = false, thunder = false
  const fall = (from, long, hard, what = 'rain') => falls.push({ from, to: from + long, hard, what }), die = (...k) => random('sky', ...k)
  if (wet && warm < 0.12 && (d < 70 || d > 320) && die('snow') < 0.7) { heavy = die('deep') < 0.24; fall(at(heavy ? 13 : 6) + die('from') * 3600 * (heavy ? 4 : 9), 3600 * (heavy ? 13 : 3 + die('long') * 7), heavy ? 1 : 0.4 + die('hard') * 0.4, 'snow') }
  else if (wet && summer) { base = 0.12 + die('base') * 0.25; thunder = true; fall(at(14.5) + die('from') * 5.5 * 3600, 1300 + die('long') * 2000, 0.85 + die('hard') * 0.15); if (die('twice') < 0.4) fall(at(20.8) + die('from 2') * 5000, 1100 + die('long 2') * 1600, 0.7) }
  else if (wet && spring && die('showers') < 0.8) { base = 0.1 + die('base') * 0.22; let t = at(5.5) + die('first') * 5400; for (let i = 0; t < at(23.2); i++) { const long = 540 + die('long', i) ** 1.6 * 2300; fall(t, long, 0.45 + die('hard', i) * 0.55); t += long + 2100 + die('gap', i) * 7200 } }
  else if (wet) { let t = at(4.6) + die('first') * 9000; for (let i = 0; t < at(23) && i < 4; i++) { const long = 5400 + die('long', i) * 13000; fall(t, long, 0.35 + die('hard', i) * 0.4); t += long + 3600 + die('gap', i) * 9000 } }
  else if (spring && die('passing') < 0.42) fall(at(11.5) + die('from') * 10.5 * 3600, 600 + die('long') * 900, 0.5 + die('hard') * 0.4)      // out of a clear sky
  const misty = die('fog') < (wet ? 0 : spring ? 0.24 : autumn ? 0.34 : summer ? 0.05 : 0.16), fog = misty ? { until: at(8.1) + die('lifts') * 7200, thick: 0.6 + die('thick') * 0.4 } : null
  return { base, falls, fog, heavy, thunder, lying, windy: die('wind') < (autumn ? 0.4 : spring ? 0.3 : 0.15), hot: summer && warm > 0.86 && !wet }
}

// What it is doing outside at one moment, s seconds after 04:00. All 0 to 1: cloud, rain, snow, fog, damp (floors and coats since the last rain), mist (in the air of the hall).
function read(today, s) {
  const { base, falls, fog, lying } = today.sky; let cloud = base, rain = 0, snow = 0, damp = 0, storm = 0
  for (const f of falls) {
    if (s < f.from - 1000 || s > f.to + 3000) continue
    const over = smooth(f.from - 840, f.from - 90, s) * smooth(f.to + 460, f.to - 60, s), k = smooth(f.from, f.from + 80, s) * smooth(f.to + 50, f.to - 110, s) * f.hard * (0.86 + 0.14 * Math.sin(s / 97 + f.from))
    cloud = Math.max(cloud, lerp(base, lerp(0.86, 1, f.hard), over)); if (today.sky.thunder) storm = Math.max(storm, over * f.hard); if (f.what === 'rain') { rain = Math.max(rain, k); damp = Math.max(damp, smooth(f.from + 40, f.from + 500, s) * smooth(f.to + 2700, f.to + 500, s)) } else snow = Math.max(snow, k)
  }
  const murk = fog ? fog.thick * smooth(600, 4200, s) * smooth(fog.until + 1500, fog.until - 1500, s) : 0
  const heat = today.sky.hot ? smooth(at(9.5), at(13), s) * smooth(at(20.5), at(18), s) : 0
  return { cloud, rain, snow, storm, fog: murk, damp, heat, mist: clamp(0.42 * murk + (fog ? 0.16 * smooth(fog.until - 1200, fog.until, s) * smooth(fog.until + 5400, fog.until + 1200, s) : 0) + 0.1 * damp + 0.12 * heat), lying: clamp(lying + (falls[0]?.what === 'snow' ? smooth(falls[0].from, falls[0].from + 7200, s) * 0.8 : 0)) }
}
const CLEAR = { cloud: 0, rain: 0, snow: 0, storm: 0, fog: 0, damp: 0, heat: 0, mist: 0, lying: 0 }
export function weather(frame) {
  if (!frame.today?.sky) return CLEAR
  const s = frame.local.ms / 1000, now = read(frame.today, s); if (s > 5400 || !frame.yesterday?.sky) return now
  const was = read(frame.yesterday, 86399), k = smooth(0, 5400, s); for (const q in now) now[q] = lerp(was[q], now[q], k); return now   // nothing outside changes at the stroke of four
}
// Lightning: one flash and its echo, at no regular time, while a summer storm is overhead. How bright, and through which windows it falls (-1 left, 1 right).
const DARK = [0, 1]
export function flash(frame) {
  const sky = frame.today?.sky; if (!sky?.thunder) return DARK
  const s = frame.local.ms / 1000, f = sky.falls.find(f => s > f.from - 420 && s < f.to + 240); if (!f) return DARK
  let out = 0, side = 1; for (const k of [0, 1]) { const n = Math.floor(s / 17) - k, a = Math.sin(n * 91.7 + f.from) * 43758.5, die = a - Math.floor(a); if (die > 0.42) continue; const b = die * 389, u = s - n * 17 - (b - Math.floor(b)) * 15; for (const [w, h] of [[0, 1], [0.5 + die * 0.5, 0.7]]) if (u > w) { const v = h * Math.exp((w - u) * 6.5) * smooth(w, w + 0.02, u); if (v > out) { out = v; side = die * 53 % 1 < 0.5 ? -1 : 1 } } } return [out, side]
}
// How hard it rains or snows on somebody who comes in at s.
export const caught = (sky, s) => { let rain = 0, snow = 0; for (const f of sky.falls) if (s > f.from + 60 && s < f.to + 420) { if (f.what === 'rain') rain = Math.max(rain, f.hard); else snow = Math.max(snow, f.hard) } return { rain, snow, now: sky.falls.some(f => s > f.from && s < f.to) } }
