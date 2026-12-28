// The light of any hour. Colours are linear light, and 17:00 on a clear autumn afternoon after rain is the light of the concept picture.
// lightAt() is worked out from the clock, the calendar and the weather, never from what was on screen before.
import { sun, moon } from '../../jam/sun.js'
import { norm, cross, dot, sub, mul, lerp, clamp, smooth, mixv, sin, cos, PI, max, min, floor, exp } from './maths.js'
const RAD = PI / 180, HEAD = 11.5 // the way we look, in degrees from north
const early = (hour, yearDay) => yearDay > 87 && yearDay < 299 ? 1.79 : .79
export const solar = (hour, yearDay) => hour - early(hour, yearDay) // clocks run ahead of the sun
export function sunDir(yearDay, hour) { const { elevation: e, azimuth: a } = sun(yearDay, solar(hour, yearDay), 48.9), r = (a - HEAD) * RAD, c = cos(e * RAD); return { dir: [-sin(r) * c, -sin(e * RAD), -cos(r) * c], el: e } }
export function basis(D, c, half, deep) { const Z = D, X = norm(cross(Math.abs(D[1]) > .98 ? [0, 0, 1] : [0, 1, 0], Z)), Y = cross(Z, X); return [[...mul(X, 1 / half), -dot(X, c) / half], [...mul(Y, 1 / half), -dot(Y, c) / half], [...mul(Z, 1 / deep), -dot(Z, c) / deep]] }

// Afternoon and evening, by the height of the sun: sky overhead, sky low down, its warm side, cloud in shade, cloud in light,
// light from above, light from below, haze left, haze right, sunlight, exposure.
const EVE = [
  [-16, [.004, .008, .022], [.012, .018, .04], [.03, .02, .016], [.008, .01, .022], [.018, .018, .03], [.020, .030, .062], [.030, .021, .018], [.035, .03, .04], [.025, .03, .055], [0, 0, 0], 2.5],
  [-9, [.007, .018, .06], [.03, .055, .13], [.09, .06, .06], [.014, .018, .045], [.045, .04, .075], [.032, .055, .125], [.035, .03, .045], [.075, .065, .095], [.045, .06, .12], [0, 0, 0], 2.25],
  [-4, [.018, .06, .18], [.26, .2, .24], [.72, .26, .12], [.06, .055, .13], [.5, .2, .16], [.075, .12, .24], [.085, .06, .09], [.34, .2, .2], [.15, .14, .26], [0, 0, 0], 1.95],
  [0, [.035, .13, .3], [.62, .33, .24], [1.15, .42, .1], [.13, .1, .2], [1.0, .38, .18], [.12, .17, .32], [.15, .095, .13], [.62, .34, .24], [.3, .25, .4], [.9, .22, .05], 1.72],
  [6, [.05, .19, .37], [.75, .43, .26], [1.0, .45, .16], [.18, .15, .28], [1.02, .5, .28], [.15, .21, .37], [.2, .125, .175], [.76, .46, .3], [.38, .35, .52], [2.3, .92, .2], 1.6],
  [20, [.07, .25, .42], [.78, .5, .3], [.85, .5, .22], [.2, .19, .36], [.95, .56, .36], [.165, .24, .39], [.23, .14, .23], [.74, .5, .36], [.42, .42, .6], [3.0, 1.56, .42], 1.5],
  [34, [.08, .27, .56], [.5, .58, .66], [.62, .56, .46], [.3, .32, .46], [.95, .86, .74], [.22, .33, .5], [.27, .2, .23], [.6, .55, .52], [.44, .5, .64], [2.95, 2.2, 1.18], 1.32],
  [64, [.08, .28, .66], [.4, .6, .82], [.5, .58, .6], [.34, .38, .5], [1.0, .95, .86], [.26, .38, .56], [.3, .25, .25], [.55, .57, .6], [.46, .54, .68], [2.9, 2.5, 1.75], 1.22]
]
// Mornings are paler: lemon and rose where evenings are orange.
const MORN = EVE.map(([e, top, low, side, dark, lit, up, down, fl, fr, s, x]) => { const k = smooth(-14, -2, e) * (1 - smooth(20, 40, e)), pale = (c, a) => mixv(c, a, k * .55); return [e, pale(top, [top[0] * 1.3, top[1] * 1.15, top[2] * 1.12]), pale(low, [low[0] * .95, low[1] * 1.2, low[2] * 1.55]), pale(side, [side[0] * .95, side[1] * 1.45, side[2] * 1.9]), dark, pale(lit, [lit[0], lit[1] * 1.3, lit[2] * 1.7]), pale(up, [up[0] * 1.02, up[1] * 1.08, up[2] * 1.12]), down, pale(fr, [fl[0] * .8, fl[1] * 1.1, fl[2] * 1.7]), pale(fl, [fl[0], fl[1] * 1.15, fl[2] * 1.4]), pale(s, [s[0] * .95, s[1] * 1.3, s[2] * 1.8]), x] })
const at = (T, e) => { let i = 0; while (i < T.length - 2 && e > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], t = clamp((e - a[0]) / (b[0] - a[0])); return a.map((v, j) => Array.isArray(v) ? mixv(v, b[j], t) : lerp(v, b[j], t)) }
const grey = (c, k, by = [1, 1, 1]) => { const l = .3 * c[0] + .5 * c[1] + .2 * c[2]; return c.map((v, i) => lerp(v, l * by[i], k)) }
const h1 = i => { let a = Math.imul(i + 1, 0x9E3779B1); a = Math.imul(a ^ a >>> 15, 0x2c1b3c6d); return ((a ^ a >>> 13) >>> 0) / 4294967296 }

export const SPILL = [-1.3, 2.55, 15.2], SHUT = [.417, .77]
// Which lamps burn: 1 the cafe's rooms, 2 its globes, 3 street lamps, 32-63 shops along the streets, 64-255 homes.
export function burning(hour, el, open, out = new Float32Array(256)) {
  const h = hour < 4 ? hour + 24 : hour, dusk = h > 12
  out.fill(0); out[1] = open; out[2] = open; out[3] = 1 - smooth(-2.1, -1.5, el)
  for (let i = 32; i < 64; i++) { const r = h1(i), shut = 18.6 + 2.6 * r * r + (r > .86 ? 3 : 0); out[i] = h > 7.4 + 1.6 * r && h < shut ? .35 + .65 * (1 - smooth(4, 22, el)) : r > .8 ? .05 : .015 }
  for (let i = 64; i < 256; i++) { const f = (i - 64) / 191, r = h1(i * 3), q = h1(i * 7 + 1), bed = 21.4 + 3.1 * r + (q > .93 ? 2.6 : 0), rise = 28 + 1.3 + 2.4 * q
    out[i] = dusk ? (h < bed && el < -4 + 24 * (f / .64) ** 1.5 ? .92 : 0) : (h > 4 + 1.3 + 2.4 * q && el < 3 + 9 * r && r < .72 ? .85 : 0); if (h >= 24 && q > .985) out[i] = .8 }
  return out
}
const F0 = 80
// One instant of light for everything that is painted. w: { cover, rain, wet, fog, snow, wind, drift, leaves, autumn }, open: how lit the cafe is.
export function lightAt(o) {
  const { hour, yearDay, time, w, open, lamps: posts } = o, { dir, el } = sunDir(yearDay, hour), am = 1 - smooth(-1.6, 1.6, solar(hour, yearDay) - 12), side = clamp((solar(hour, yearDay) - 12) / 2.2, -1, 1)
  const night = solar(hour, yearDay) < 4 ? -1 : 1, A = at(EVE, el), M = at(MORN, el), Q = A.map((v, i) => Array.isArray(v) ? mixv(v, M[i], am) : v)
  let [, top, low, warm, dark, lit, up, down, fl, fr, sunC, ex] = Q; const F = new Float32Array(F0 * 4), set = (i, ...v) => F.set(v, i * 4), dull = clamp(w.cover * 1.15 - .1), day = smooth(-8, 6, el)
  // cloud takes the sun away, and what is left comes from everywhere
  const lum = .3 * up[0] + .5 * up[1] + .2 * up[2]; sunC = mul(sunC, (1 - dull) ** 1.6); up = mixv(up, mul([.92, 1, 1.12], lum * 1.75), dull * .85); down = mixv(down, mul([.95, .97, 1.05], lum * .85), dull * .8)
  top = grey(top, dull * .8, [.95, 1, 1.12]).map(v => v * (1 + dull * .3)); low = grey(low, dull * .85, [.98, 1, 1.05]); warm = grey(warm, dull * .85, [.98, 1, 1.05]); lit = grey(lit, dull * .85, [.98, 1, 1.06]); dark = grey(dark, dull * .6, [.95, 1, 1.1]); fl = grey(fl, max(dull, w.fog) * .75, [1, 1, 1.05]); fr = grey(fr, max(dull, w.fog) * .75, [.97, 1, 1.06])
  // the moon, when it is up and the sky lets it through
  const ph = moon(time), full = .5 - .5 * cos(ph * 2 * PI), late = ((hour - 12 + 24) % 24) / 24, rise = ph + .0, up2 = clamp(cos((late - rise) * 2 * PI) * 1.4 + .15), moonK = full * up2 * (1 - smooth(-10, -4, el)) * (1 - dull), across = clamp((late - rise) * 2 + .5, 0, 1), useMoon = el < -4
  const MD = norm([.55 - 1.1 * across, -.62, .52]), D = useMoon ? MD : dir, C = useMoon ? mul([.075, .105, .17], moonK) : sunC, on = max(...C) > .003 ? 1 : 0
  set(2, ...D, on); set(3, ...C, .000278); set(4, ...up, ex); set(5, ...down, lerp(1 / 85, 1 / 13, w.fog)); set(6, .05 * (el > 0 ? 1 : .2) * 0, 0, .04 * day, lerp(.8, .97, w.fog))
  const glow = open; set(7, ...mixv(mul(up, .35), [.34, .2, .1], glow), lerp(14, 6, w.fog)); set(8, ...fl, 0); set(9, ...fr, 0)
  basis(D, [0, 1, 13], 12, 90).forEach((v, i) => set(10 + i, ...v)); basis(D, [0, 1, 45], 65, 200).forEach((v, i) => set(13 + i, ...v))
  set(16, SHUT[0], 0, 0, -SHUT[0] * SPILL[0]); set(17, 0, SHUT[1], 0, -SHUT[1] * SPILL[1])
  const dark_ = 1 - day; const post = 1 - smooth(-2.1, -1.5, el), L = []; if (glow > .02) L.push([-3, 2.7, 14, 7, 2.6 * glow, 1.55 * glow, .6 * glow, 2.2, 0, 0, 0, 0], [.4, 2.7, 14, 7, 2.6 * glow, 1.55 * glow, .6 * glow, 2.2, 0, 0, 0, 0], [-1.3, lerp(2.4, 2.75, dark_), lerp(11.6, 10.2, dark_), lerp(4.5, 10, dark_), lerp(1.5, 2.3, dark_) * glow, lerp(.8, 1.28, dark_) * glow, lerp(.3, .44, dark_) * glow, lerp(1.2, 5.5, dark_), 0, dark_ > .35 ? -dark_ : 0, 0, lerp(.3, .5, dark_)])
  if (post > .01) { for (const p of posts) L.push([p[0], p[1], p[2], 19, 1.5 * post, .92 * post, .4 * post, 6, 0, 0, 0, .25]); L.push([2.5, 5.2, -1.5, 24, 1.15 * post, .72 * post, .33 * post, 22, 0, 0, 0, .3]) } // the third post stands behind us
  for (const [x, y, z, reach, r, g, b, soft] of w.glows || []) if (dark_ > .05) L.push([x, y, z, reach, r * dark_, g * dark_, b * dark_, soft, 0, 0, 0, .4]) // the season's own
  set(19, L.length, glow > .02 ? 1 : 0, 0, 0); L.forEach((l, i) => { set(20 + i * 3, l[0], l[1], l[2], l[3]); set(21 + i * 3, l[4], l[5], l[6], l[7]); set(22 + i * 3, l[8], l[9], l[10], l[11]) })
  const sp = glow * lerp(1, .55, day); set(57, ...SPILL, 0); set(58, ...mul([3.5, 1.95, .7], sp * lerp(1.35, 1, day)), lerp(34, 14, day)); set(59, .11, .012)
  const cl = lerp(.02, -.62, clamp(w.cover * 1.1)) + (w.cover < .25 ? (.25 - w.cover) * .9 : 0), nightK = (1 - smooth(-12, -6, el)) * (1 - dull)
  set(64, ...top, nightK); set(65, ...low, 1); set(66, ...warm, side); set(67, ...dark, cl); set(68, ...lit, w.drift); set(69, 1190 + 220 * across, 150 - 260 * across * (1 - across), 17, full > .06 ? up2 * full : 0)
  set(70, w.leaves, w.wet, w.snow, lerp(1, .8, w.snow)); set(71, w.autumn, ph, ph < .5 ? 1 : -1, w.bow || 0)
  return { F, el, dir: D, sun: on, day, lit: burning(hour, el, open), wind: w.wind, exposure: ex }
}
