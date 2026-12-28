// What the light is doing: sun, sky, lamps. Pure numbers from the clock, the season and the weather; no drawing.
import { sun } from '../../jam/sun.js'
import { curve } from '../../jam/people.js'
import { weather } from './weather.js'
import { clamp, lerp, smooth, rgb, KIOSK, SCONCES, TICKETS, SHOPS } from './view.js'

// The hall lies across the compass so that at 08:18 in late March the sun stands exactly where the picture has it.
const RIGHT = 126.8, SOLAR = 0.32, RAD = Math.PI / 180
const c = h => rgb(h).map(v => v / 255), blend = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))
// colours by the height of the sun, low to high
const ladder = (...rows) => x => { let i = rows.findIndex(r => r[0] > x); if (i === 0) return rows[0][1]; if (i < 0) return rows.at(-1)[1]; const [a, A] = rows[i - 1], [b, B] = rows[i]; return blend(A, B, smooth(a, b, x)) }
const SUNLIGHT = ladder([-1, c('#ff8f4a')], [4, c('#ffb05e')], [11, c('#ffd08a')], [20, c('#fbe3b4')], [30, c('#fbeac8')], [50, c('#fdf2da')])
const HIGH = ladder([-1, c('#ff9c58')], [6, c('#ffc07a')], [14, c('#ffdba0')], [22, c('#ffe9bd')], [45, c('#fff2d6')])
// sky through the windows: facing the sun, and facing away from it (top and foot of the glass)
const TOWARD = [ladder([-14, c('#0c2935')], [-8, c('#143c48')], [-3, c('#46707e')], [0.5, c('#8f978f')], [4, c('#e9bd8c')], [8, c('#ffe2ae')], [16, c('#fffaf0')], [24, c('#fffdf4')]),
  ladder([-14, c('#2c4a4e')], [-8, c('#4a6a6c')], [-3, c('#e07f48')], [1, c('#ff8c3e')], [4, c('#ffa24e')], [8, c('#ffc177')], [16, c('#fbe0a6')], [24, c('#fbe6b4')])]
const AWAY = [ladder([-14, c('#0c2935')], [-8, c('#123a47')], [-3, c('#2f626e')], [2, c('#6d93a0')], [10, c('#84a9a8')], [22, c('#7fa9a4')], [45, c('#a9c6bd')]),
  ladder([-14, c('#2c4a4e')], [-8, c('#3a626a')], [-3, c('#7f8f92')], [2, c('#d9b39a')], [10, c('#d6cdb0')], [22, c('#c5cfb4')], [45, c('#dfe2c8')])]
const FANLIGHT = [ladder([-14, c('#2c4a4e')], [-8, c('#5a6a6a')], [-3, c('#dc7a45')], [1, c('#ff9a4a')], [5, c('#ffc27c')], [10, c('#fbefd6')], [20, c('#fffaf0')]),
  ladder([-14, c('#0e2c38')], [-8, c('#1a4454')], [-3, c('#3f6874')], [1, c('#8a9490')], [5, c('#dcc4a0')], [10, c('#e6dcbf')], [20, c('#e9e2c2')])]
const GREY = [c('#c9d2c8'), c('#dfe0cd')], STORM = [c('#7d9496'), c('#aab5a6')], THUNDER = [c('#4d666c'), c('#98a391')], MURK = [c('#dcd9c8'), c('#e6dfc6')], SNOWY = [c('#dbe5e8'), c('#f3f5ee')]
const hallLamps = curve([[0, 1], [0.6, 1], [1.2, 0.5], [4.4, 0.5], [5, 1], [23, 1]])

export function light(frame, latitude) {
  const { hour, yearDay } = frame.local, air = weather(frame), { cloud, rain, snow, fog, mist, storm } = air
  const s = sun(yearDay, hour - SOLAR, latitude), el = s.elevation, a = (s.azimuth - RIGHT) * RAD, up = Math.sin(el * RAD), flat = Math.cos(el * RAD)
  const S = [Math.cos(a) * flat, up, Math.cos(a + Math.PI / 2) * flat]                     // towards the sun
  const strength = smooth(-0.5, 5, el) * (1 - smooth(0.35, 0.8, cloud)) * (1 - 0.94 * smooth(0.12, 0.6, fog)), side = S[0] >= 0 ? 1 : -1
  const square = smooth(0.02, 0.4, Math.abs(S[0])), through = strength * square, w = strength * smooth(0.05, 0.55, Math.abs(S[0]))
  const daylight = smooth(-7.5, 11, el) * (1 - 0.26 * storm) * (1 - 0.18 * cloud - 0.2 * rain - 0.05 * fog + 0.16 * Math.max(snow, air.lying * 0.6 * cloud)), veil = clamp(Math.max(cloud * 1.25, fog * 1.5)), dusk = smooth(10, 3.5, el) * smooth(-8, -2.5, el) * (1 - 0.7 * veil)   // the quarter of an hour when the sky and the lamps are equally bright
  const facing = (x, z) => smooth(-0.55, 0.75, (S[0] * x + S[2] * z) / (flat || 1)), f = { l: facing(-1, 0), r: facing(1, 0), e: facing(0, 1) }
  const grey = GREY.map((g, i) => blend(blend(blend(blend(g, STORM[i], clamp(rain * 1.1)), THUNDER[i], storm), SNOWY[i], clamp(snow * 1.6)), MURK[i], clamp(fog * 1.3)))
  const sky = (pair, away, k) => [0, 1].map(i => blend(blend(away[i](el), pair[i](el), k), grey[i].map(v => v * lerp(0.05, 0.98, daylight)), veil * smooth(-8, 0, el)))
  const lampsUp = Math.max(1 - smooth(0, 10, el), veil * 0.55, rain * 0.85, storm, snow * 0.7, fog * 0.6), hall = lampsUp * hallLamps(hour)
  const warmth = SUNLIGHT(el).map((v, i) => v * lerp(1, [1, 0.95, 1.06][i], side > 0 ? smooth(16, 2, el) : 0))   // dawn is rosier than dusk
  return {
    S, el, side, through, daylight, dusk, hour, night: 1 - daylight,
    week: w, mixes: { morning: side > 0 ? w : 0, evening: side < 0 ? w : 0, cloudy: 1 - w },
    sunlit: warmth, high: HIGH(el), end: strength * smooth(0.35, 0.7, S[2]),
    // the painted hall was mixed for a mid-morning sun; this leans it towards the colour of the hour
    tint: blend([1, 1, 1], blend(warmth, c('#fbe3b4'), 0).map((v, i) => clamp(v / c('#fbe3b4')[i], 0.3, [1.02, 1.03, 1.05][i])), 0.55 * strength).map((v, i) => v * lerp([0.6, 0.72, 0.86][i], 1, smooth(-6, 9, el)) * lerp(1, [0.9, 0.95, 0.98][i], veil * (1 - snow)) * lerp(1, [0.93, 1, 1.07][i], Math.max(snow, air.lying * 0.5) * daylight) * lerp(1, [1.16, 1.05, 0.84][i], air.heat * strength * (1 - 0.7 * through))),
    skies: { l: sky(TOWARD, AWAY, f.l), r: sky(TOWARD, AWAY, f.r), e: sky(FANLIGHT, FANLIGHT, 1) }, heat: air.heat * strength,
    // from which side bodies catch the light, in the picture (y down)
    // about noon it comes round over their heads, in half an hour or so
    rim: (() => { const k = smooth(24, 55, el), over = smooth(-0.12, 0.12, S[0]) * 2 - 1, x = over * lerp(1, 0.55, k), y = -lerp(0, 0.85, k) - 0.6 * (1 - over * over), n = Math.hypot(x, y); return [x / n, y / n] })(),
    beam: through * lerp(side > 0 ? 0.08 : 0.42, 1.03, smooth(side > 0 ? 6 : 3, 20, el)) * lerp(1, 0.75, smooth(28, 48, el)) * (1 + 1.5 * mist), air, hall, lampsUp,
    city: Math.max(smooth(4, -6, el), rain * 0.3, storm * 0.36) * (1 - 0.85 * fog) * (1 - 0.4 * snow), haze: blend(c('#1d3a40'), c('#d9d3b6'), daylight).map((v, i) => v * lerp(1, [1.05, 0.98, 0.86][i], strength * smooth(18, 4, el)))
  }
}

// How warmly the lamps fall on someone standing at (x, z), and from which side of the picture. The hall's shader uses the same sums.
export function lampAt(x, z, lit) {
  let I = 0.5 * lit.hall, side = 0
  const add = (v, dx) => { I += v; side += v * clamp(dx / 4, -1, 1) }
  for (const s of [-1, 1]) for (const q of SCONCES) { const dx = s * 17.7 - x, dz = q - z; add(lit.hall * 15 / (dx * dx + dz * dz * 0.8 + 34), dx) }
  const [kx, kz] = KIOSK, r2 = (x - kx) ** 2 + (z - kz) ** 2; add(lit.kiosk * 0.85 * Math.exp(-r2 / 34), kx - x)
  const strip = (near, a, b) => Math.exp(-Math.abs(near) / 4.6) * smooth(-2.2, 1, z - a) * smooth(-2.2, 1, b - z)
  add(lit.tickets * 0.85 * strip(x - TICKETS.x, TICKETS.z0, TICKETS.z1), -4)
  SHOPS.forEach(([a, b], i) => add(lit.shops[i] * 0.95 * strip(18.5 - x, a, b), 4))
  return [clamp(I, 0, 1.15), clamp(side / (I + 0.05) * 1.6, -1, 1)]
}
