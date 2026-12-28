// The light by the clock: where the sun is, what colour the air is, and which lamps are lit.
import { sun } from '../../../jam/sun.js'
import { TABLE, SWITCH } from './matter.js'
import { dice } from '../../../jam/people.js'
const RAD = Math.PI / 180, FACING = 322 // the painter looks north-west: the sun is on the diner from breakfast on, and late in the day it comes low from the left between the railway's legs and rakes along the front; on summer evenings it goes down along the avenue
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const chance = dice('windows')

export function hours(local, sky) {
  const on = sky.power ?? 1, s = sun(local.yearDay, local.hour, 40.7), e = s.elevation, a = (s.azimuth - FACING) * RAD, c = Math.cos(e * RAD), gray = sky.gray
  const dir = [Math.sin(a) * c, Math.sin(e * RAD), Math.cos(a) * c]
  const day = ease(-7, 7, e), night = 1 - ease(-8, 3, e), low = 1 - ease(2, 26, e), dusk = ease(-9, -1, e) * (1 - ease(1, 14, e)), evening = local.hour > 12 ? 1 : .55
  const sunC = mix([3.95, 3.3, 2.25], [5.2, 2.7, .95], low ** 1.6).map(v => v * ease(-.6, 5, e) * (1 - gray) ** 1.5)
  const top = mix(mix([.09, .27, .43], [.09, .17, .3], dusk), [.33, .38, .39], gray * .85), under = mix(mix([.44, .6, .56], [1.15, .55, .24], dusk * evening), [.5, .55, .53], gray * .8)
  { const k = 1 - .34 * low * clamp(sunC[0] / 3.95); for (const c of [top, under]) c.forEach((v, i) => { c[i] = v * k }) } // a low sun leaves the shade deeper
  const warm = clamp(sunC[0] / 3.95), ground = mix([.15, .18, .19], [.5, .42, .29], warm)
  const level = []; level[SWITCH.on] = 1; const lampday = 1 - .4 * day // eyes adjust: by day the same lamps look weaker
  const dark = clamp(1 - ease(1, 6, e) + gray * .75 * ease(12, 15, local.hour) * (e < 14 ? 1 : 0))
  level[SWITCH.sign] = Math.max(.14, dark) * (1 - .25 * day); level[SWITCH.open] = .5 + .5 * night; level[SWITCH.inside] = lampday; level[SWITCH.juke] = (sky.juke ?? .4) * lampday; level[SWITCH.bulbs] = Math.max(.12, dark)
  level[SWITCH.street] = 1 - ease(-3.5, -2.5, e); level[SWITCH.room] = level[SWITCH.room2] = .12 + .88 * night; level[SWITCH.cars] = .08 + .92 * dark; level[SWITCH.trains] = .15 + .85 * night; level[SWITCH.face] = (1 - .3 * day) * (.3 + .7 * Math.max(on, day)); for (const k of ['sign', 'open', 'inside', 'street', 'room', 'room2', 'juke', 'bulbs']) level[SWITCH[k]] *= on
  return { dir, day, night, sunC, rake: low * clamp(sunC[0] / 3.95), top: [...top, local.hour * .35 + local.day * 1.7], low: [...under, gray * .55 - .12], ground, level, inside: lampday * on, on, dark, warm, fog: mix([.06, .08, .066], mix([.3, .4, .39], under, .35).map(v => v * (1 + .2 * warm)), day), elevation: e, haze: 1 - .5 * day * (1 - gray) }
}
// Lamps behind the windows across the way. Each has its own habits: when it is lit, when it goes to bed, and a few that never sleep.
function pane(i, local) {
  const h = (local.hour + 20) % 24, d = local.day, home = 13.2 + chance(i, 'home') * 3 + chance(i, d, 'home') * .7, bed = 17.6 + chance(i, 'bed') * 2.6 + chance(i, d, 'bed') * 1, up = 1.1 + chance(i, 'up') * 2.2 + chance(i, d, 'up') * .4
  if (chance(i, 'owl') < .2) return h > home || h < 2.2 ? 1 : 0
  return (h > home && h < bed) || (h > up && h < up + 1.1) ? 1 : 0
}
export function matter(out, H, local) {
  for (let i = 0; i < 64; i++) { const [g, m, r, w, k] = TABLE[i]; out.set([g, m, r, w * H.level[k]], i * 4) }
  for (let i = 0; i < 64; i++) { out.set([.3, 0, .16, 0], (64 + i) * 4); out[(128 + 64 + i) * 4] = pane(i, local) * (.16 + .84 * H.night) * H.on }
}
