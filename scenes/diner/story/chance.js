// The rare things. Each is decided from the day's own luck; ODDS says on what share of days it happens at all, so turn them up or down here.
import { dice } from '../../../jam/people.js'
const luck = dice('once in a while'), HOUR = 36e5, MIN = 6e4, ease = u => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u) }
export const ODDS = { cut: .07, tray: .3, stall: .16, dance: .28, hat: .8, row: .2 }
const comes = (day, what) => day > 0 && luck(day, what) < ODDS[what], between = (day, what, a, b) => (a + (b - a) * luck(day, what, 'at')) * HOUR

// The lights go out all along the avenue, for a minute and a half to five minutes, some time after dark. Hours count from four in the morning.
export const cut = day => { if (!comes(day, 'cut')) return null; const from = Math.round(between(day, 'cut', 14.7, 21.4)); return { from, to: from + Math.round((1.6 + 3.4 * luck(day, 'cut', 'long')) * MIN) } }
// How much of the current is on, 0 to 1. `calm` leaves out the stuttering, for anyone who has asked for less motion.
export function power(day, ms) {
  const c = cut(day); if (!c || ms < c.from - 2000 || ms > c.to + 3000) return { on: 1, calm: 1 }
  const a = (ms - c.from) / 1000, b = (ms - c.to) / 1000, calm = 1 - ease((a + .4) / 1.2) * (1 - ease(b / 1.4))
  const on = a < 0 ? a > -1.1 && a < -.85 ? .35 : a > -.5 && a < -.38 ? .5 : 1 : b < 0 ? 0 : b < .16 ? .8 : b < .75 ? 0 : b < .95 ? .6 : b < 1.25 ? .1 : 1
  return { on, calm }
}
// The waitress loses a tray of cups, once, at the first chance after this.
export const tray = day => comes(day, 'tray') ? between(day, 'tray', 3.2, 20.5) : null
// The cab at the rank will not start, and has to be pushed. Cold nights are worse.
export const stall = (day, cold) => day > 0 && luck(day, 'stall') < ODDS.stall * (cold ? 1.4 : .5) ? between(day, 'stall', 14.6, 19.5) : null
// On a day with some wind in it a hat goes. Looks for a gust after the time that luck picks; gives the moment and which way it blows, or null.
export function hat(day, wind, wet) { if (!comes(day, 'hat')) return null; const from = Math.round(between(day, 'hat', 3.4, 13.5) / 1000); for (let s = from; s < from + 3 * 3600; s += 2) { const w = wind(day * 86400 + s); if (w.gust > .5 && w.base > .3 && !wet((day * 86400 + s) * 1000)) return { t: s * 1000, way: Math.sign(w.way) } } return null }
// Somebody puts a dime in the jukebox and holds out a hand.
export const dance = day => comes(day, 'dance') ? between(day, 'dance', 15.2, 19.3) : null
// Two men at the counter fall out, and think better of it.
export const row = day => comes(day, 'row') ? between(day, 'row', 14.5, 21.5) : null
export const SONG = 150 * 1000
