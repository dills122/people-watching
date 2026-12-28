// What the hour does to the colours. Everything is an amount of pigment, keyed to how high the sun stands.
import { sun, moon } from '../../jam/sun.js'
import { BEARING, CX, F, HY } from './place.js'
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const RAD = Math.PI / 180
export const density = c => [1, 3, 5].map(i => -Math.log(Math.max(5, parseInt(c.slice(i, i + 2), 16)) / 255))

// sky: cobalt, indigo, teal, rose band, rose in clouds, orange band, orange in clouds, white left in clouds
// ground: ochre, rose, blue, dark. shade: colour, side, back, folds. veil: colour and amount over everything unlit.
const KEYS = [
  [40, { sky: [.52, .0, .3, .02, .03, .05, .02, .95], ground: [.27, .15, .0, 0], shade: ['#7277b4', .62, .74, .5], veil: ['#3a4a90', 0], sun: [1, .78, .03], town: [0, 0], atlas: .55 }],
  [14, { sky: [.5, .0, .26, .05, .06, .12, .06, .9], ground: [.33, .17, .0, 0], shade: ['#666cb0', .66, .8, .5], veil: ['#3a4a90', .02], sun: [1, .84, .1], town: [.02, 0], atlas: .6 }],
  [4, { sky: [.52, .03, .26, .16, .3, .5, .3, .7], ground: [.42, .24, .05, 0], shade: ['#5c589c', .62, .8, .48], veil: ['#4a4a90', .06], sun: [.85, .92, .26], town: [.1, .04], atlas: .75 }],
  [-1, { sky: [.66, .1, .3, .26, .58, .72, .32, .3], ground: [.34, .29, .2, 0], shade: ['#50498c', .52, .78, .44], veil: ['#4a4a90', .1], sun: [.12, 1, .2], town: [.2, .1], atlas: .9 }],
  [-5.5, { sky: [.88, .28, .33, .24, .64, .68, .22, .1], ground: [.24, .27, .36, 0], shade: ['#4a4588', .56, .84, .44], veil: ['#4a4a90', .06], sun: [0, 1, 0], town: [.2, .2], atlas: 1 }],
  [-9.9, { sky: [1.02, .4, .34, .2, .56, .64, .18, .05], ground: [.2, .25, .46, 0], shade: ['#474384', .58, .88, .46], veil: ['#4a4a90', .05], sun: [0, 1, 0], town: [.26, .3], atlas: 1 }],
  [-14, { sky: [1.3, .8, .26, .1, .3, .26, .06, 0], ground: [.17, .2, .62, .12], shade: ['#3c3c7c', .5, .76, .42], veil: ['#3a4080', .3], sun: [0, 1, 0], town: [1.15, .3], atlas: 1.25 }],
  [-20, { sky: [1.42, 1.15, .14, .04, .08, .1, .02, .0], ground: [.14, .15, .74, .26], shade: ['#34366f', .46, .7, .38], veil: ['#333a78', .52], sun: [0, 1, 0], town: [1.7, .26], atlas: 1.4 }]
]
const mixAny = (a, b, t) => typeof a === 'number' ? lerp(a, b, t) : typeof a === 'string' ? density(a).map((v, i) => lerp(v, density(b)[i], t)) : a.map((v, i) => mixAny(v, b[i], t))

export function lightAt({ local, time }, latitude = 31.6) {
  const { hour, yearDay } = local, s = sun(yearDay, hour, latitude), e = s.elevation
  let i = 0; while (i < KEYS.length - 2 && e < KEYS[i + 1][0]) i++
  const t = clamp((KEYS[i][0] - e) / (KEYS[i][0] - KEYS[i + 1][0])), out = {}
  for (const k in KEYS[i][1]) out[k] = mixAny(KEYS[i][1][k], KEYS[i + 1][1][k], t)
  const off = ((s.azimuth - BEARING + 540) % 360) - 180, front = Math.cos(off * RAD) // 1: we look into the sun. -1: it is behind us
  out.elevation = e; out.front = front; out.azimuth = s.azimuth
  out.sunX = CX + Math.tan(clamp(off, -70, 70) * RAD) * F; out.sunY = HY - Math.tan(e * RAD) * F / Math.max(.3, Math.cos(clamp(off, -70, 70) * RAD))
  // With the sun behind us the west is quieter: a rose band over a blue one, and little orange.
  const quiet = smooth(.2, -.4, front); out.quiet = quiet
  out.sky[5] *= 1 - .86 * quiet; out.sky[6] *= 1 - .6 * quiet; out.sky[4] *= 1 - .35 * quiet; out.sky[3] *= 1 + .9 * quiet * smooth(8, -2, e) ; out.sky[0] *= 1 - .18 * quiet * smooth(-12, 0, e)
  // where the light comes from, in the square's own directions: x to the right, z away from us
  const az = off * RAD; out.from = [Math.sin(az), Math.cos(az)]; out.up = smooth(18, 60, e)
  out.sunlight = out.sun[0]; out.cot = 1 / Math.tan(Math.max(3.2, e) * RAD)
  const phase = moon(time), m = sun(yearDay, hour - phase * 24 + 24, latitude), mo = ((m.azimuth - BEARING + 540) % 360) - 180
  out.moon = { phase, elevation: m.elevation, off: mo, x: CX + Math.tan(clamp(mo, -70, 70) * RAD) * F, y: HY - Math.tan(m.elevation * RAD) * F / Math.max(.3, Math.cos(clamp(mo, -70, 70) * RAD)), full: .5 - .5 * Math.cos(phase * 2 * Math.PI) }
  out.moonlight = smooth(-2, 12, m.elevation) * out.moon.full * smooth(-7, -15, e); out.moonFrom = [Math.sin(mo * RAD), Math.cos(mo * RAD)]
  out.stars = smooth(-10, -17, e) * (1 - .5 * out.moonlight); out.dark = smooth(4, -8, e)
  out.night = smooth(-11, -18, e)
  out.veil[1] *= 1 - .3 * out.moonlight; out.ground[2] *= 1 - .18 * out.moonlight
  return out
}

// Is a spot on the ground in the sun? Our own roof shades the square in the morning, the far town in the evening.
export const FAR = 193, NEAR = 17
export function sunOn(L, X, Z) {
  if (L.sunlight < .02) return 0
  const tan = 1 / L.cot, [fx, fz] = L.from
  let k = 1
  if (fz > .05) k *= smooth(6.5, 8.5, (FAR - Z) / fz * tan + .3); else if (fz < -.05) k *= smooth(7, 9, (Z - NEAR) / -fz * tan)
  if (fx > .05) k *= smooth(5.6, 7.6, (27 - X) / fx * tan + (X > 24 ? 9 : 0))
  return k * L.sunlight
}
