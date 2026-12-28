// What the light is doing at any moment: sun or moon, sky, shade, mist. Colours are multipliers on the painted town.
import { moon as moonAge, sun } from '../../jam/sun.js'
import { FACING, LATITUDE } from './place.js'
const RAD = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)
// By the height of the sun, in degrees: the light in shade, the sun's own light, and the sky from top to horizon, clouds lit and unlit.
const KEYS = [
  [-16, { amb: [.215, .26, .43], sun: [0, 0, 0], top: '#141b33', mid: '#1f2947', low: '#33405c', lit: '#4a5672', dim: '#1b2338', haze: '#2a3552' }],
  [-9, { amb: [.25, .28, .45], sun: [0, 0, 0], top: '#1c2646', mid: '#34406a', low: '#6a6684', lit: '#6b6c8c', dim: '#2a3150', haze: '#424a6c' }],
  [-4, { amb: [.37, .36, .50], sun: [0, 0, 0], top: '#37476f', mid: '#6f7598', low: '#d8997a', lit: '#d99a86', dim: '#4d5273', haze: '#8a7f92' }],
  [0, { amb: [.49, .43, .50], sun: [.24, .11, .03], top: '#5a7298', mid: '#a8a2ae', low: '#f3ba7c', lit: '#f4b688', dim: '#6d6d88', haze: '#c5a496' }],
  [5, { amb: [.54, .46, .50], sun: [.50, .33, .17], top: '#6a8aa8', mid: '#b9bfbc', low: '#f6dba4', lit: '#f9dcb0', dim: '#7c8596', haze: '#d8c4a6' }],
  [13, { amb: [.56, .49, .515], sun: [.48, .42, .32], top: '#7b9db0', mid: '#bccac6', low: '#f4e7c6', lit: '#fbeed4', dim: '#909fa6', haze: '#cfd2c0' }],
  [27, { amb: [.56, .50, .53], sun: [.47, .53, .48], top: '#84a5b6', mid: '#bccdca', low: '#f3ead0', lit: '#fcf4e0', dim: '#95a6ab', haze: '#c5d2cb' }],
  [60, { amb: [.60, .56, .58], sun: [.45, .49, .46], top: '#76a3c2', mid: '#b0ced6', low: '#e9ecdc', lit: '#fdf8ea', dim: '#9aafb8', haze: '#c8d8d6' }]
].map(([e, k]) => [e, Object.fromEntries(Object.entries(k).map(([n, v]) => [n, typeof v === 'string' ? hex(v) : v]))])
function key(el) { let i = 0; while (i < KEYS.length - 2 && el > KEYS[i + 1][0]) i++; const [a, A] = KEYS[i], [b, B] = KEYS[i + 1], t = clamp((el - a) / (b - a)); return Object.fromEntries(Object.keys(A).map(k => [k, mix(A[k], B[k], t)])) }
const toward = (az, el) => { const a = (az - FACING) * RAD, e = el * RAD; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)] }
// weather: { cloud, rain, snowing, wet, snow, mist, fog, wind }, each 0..1
export function lightAt(local, time, { cloud = 0.35, rain = 0, snowing = 0, wet = 0, snow = 0, mist = 0, fog = 0, wind = 0.3 } = {}) {
  const s = sun(local.yearDay, local.hour, LATITUDE), age = moonAge(time), el = s.elevation, k = key(el), am = local.hour < 12
  const m = sun(local.yearDay + age * 365.25, local.hour - age * 24, LATITUDE), full = (1 - Math.cos(age * 2 * Math.PI)) / 2
  const dark = 1 - smooth(-6, 3, el), overcast = smooth(0.6, 1, cloud)
  // Painted shadows are shorter than real ones: enough to tell the hour without burying the square.
  const night = el < -4.5, body = night ? m : s, height = Math.max(body.elevation, 1.2), L = Math.min(4.2, 0.72 * (1 / Math.tan(height * RAD) / 1.96) ** 0.8), dir = toward(body.azimuth, Math.atan(1 / L) / RAD)
  let sunC = night ? [.20, .235, .30].map(v => v * full * smooth(2, 14, m.elevation) * smooth(-4.5, -9, el)) : k.sun.map((v, i) => v * (am ? [.97, 1, 1.06][i] : [1.04, 1, .92][i])), amb = k.amb
  amb = night ? amb.map(v => v * (0.94 + 0.16 * full * smooth(-5, 20, m.elevation))) : amb
  if (overcast) { const grey = lerp(0.30, 0.76, 1 - dark); amb = mix(amb, [grey, grey * .985, grey * 1.01], overcast * 0.8); sunC = sunC.map(v => v * (1 - overcast)) }
  // Snow on the ground throws light back up into every shadow.
  if (snow) amb = amb.map((v, i) => v * (1 + 0.10 * snow * [0.8, 1, 1.35][i]))
  const g = toward(s.azimuth, el), at = (d) => d[2] > 0.05 ? [800 + d[0] / d[2] * 1300, 140 - d[1] / d[2] * 1300] : [d[0] < 0 ? -4000 : 5600, 140 - d[1] * 1300], md = toward(m.azimuth, m.elevation)
  return {
    el, dark, overcast, dir, reach: L, sun: sunC, amb, up: smooth(-1, 6, el),
    // Late in the day we look into the light: the ground throws warm light back up at the house fronts.
    bounce: k.sun.map((v, i) => v * [0.5, 0.42, 0.34][i] * smooth(0.1, 0.8, dir[2]) * (1 - dark) * (1 - overcast)),
    face: lerp(1, 0.58, smooth(0.15, 0.9, dir[2])), side: smooth(-0.35, 0.35, dir[0]),
    top: mix(k.top, k.dim, overcast * 0.7), mid: mix(k.mid, k.dim, overcast * 0.55), low: mix(k.low, k.mid, overcast * 0.8), lit: mix(k.lit, k.mid, overcast * 0.7), dim: k.dim, haze: mix(k.haze, k.haze.map(v => lerp(v, 0.76, 0.35)), fog * (1 - dark)), cloud, snowing, wet, snow, fog, wind,
    glow: at(g), glowC: mix([1, .55, .25], [1, .9, .66], smooth(0, 18, el)), glowK: smooth(-9, 0, el) * (1 - smooth(8, 40, el)) * (1 - overcast) * (g[2] > 0 ? 0.75 : 0.18),
    stars: smooth(-7, -14, el) * (1 - overcast), moon: at(md), moonK: md[2] > 0.05 ? smooth(-2, 3, m.elevation) * (1 - overcast * 0.8) * (0.25 + 0.75 * dark) : 0, age,
    mist: Math.max(mist, 0.5 * smooth(2.5, 0, Math.abs(local.hour - 7.2)) * smooth(14, 0, el)) , rain
  }
}
