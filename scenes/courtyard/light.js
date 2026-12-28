// What the light is doing. We look east at a wall that faces west: the sun comes up behind the roofs, reaches the
// wall soon after noon from the right, and slides up it in the evening as our own building's shadow climbs.
import { sun } from '../../jam/sun.js'
import { clamp, lerp, smooth, hex } from './art.js'
import { ROOF } from './place.js'
const rgb = c => typeof c === 'string' ? hex(c).map(v => v / 255) : c

// Paint for each height of the sun, evening and morning. At 9 degrees on the way down these are the concept's own colours.
const E = [
  [-16, { low: '#2a3658', lowS: '#35446c', up: '#1a2746', upS: '#152039', c1: '#33426a', c2: '#2c3a60', far: '#222b4b', near: '#161d36', out: [.27, .31, .50], add: [.002, .008, .026], room: [.13, .165, .29], radd: [.008, .016, .04], shade: .5 }],
  [-8, { low: '#66608a', lowS: '#7d6f92', up: '#2f4468', upS: '#263a5c', c1: '#6f6690', c2: '#55507a', far: '#3f3d66', near: '#2c2f52', out: [.40, .42, .60], add: [.002, .006, .02], room: [.18, .22, .36], radd: [.008, .016, .038], shade: .7 }],
  [-3, { low: '#cd8286', lowS: '#e0a294', up: '#50708f', upS: '#40597c', c1: '#cf919a', c2: '#a06684', far: '#6b5a80', near: '#474265', out: [.63, .60, .76], add: [0, .002, .01], room: [.25, .30, .43], radd: [.01, .018, .036], shade: .9 }],
  [3, { low: '#ef9d7e', lowS: '#f7c095', up: '#7ba3ae', upS: '#578799', c1: '#f3b592', c2: '#dc7a70', far: '#9a788c', near: '#645872', out: [.86, .83, .90], add: [0, 0, .004], room: [.35, .40, .51], radd: [.01, .02, .034], shade: 1 }],
  [9, { low: '#f2b388', lowS: '#f8d3a2', up: '#86b8b2', upS: '#5f9ea2', c1: '#f7d8ae', c2: '#e98f74', far: '#b98f93', near: '#7a6a7c', out: [1, 1, 1], add: [0, 0, 0], room: [.45, .50, .58], radd: [.01, .02, .032], shade: 1 }],
  [20, { low: '#f1d5aa', lowS: '#fbe8c4', up: '#86bfba', upS: '#5da2a8', c1: '#fcecd2', c2: '#f0c09c', far: '#b9a9a5', near: '#878590', out: [1.1, 1.06, 1.02], add: [.005, .005, .005], room: [.73, .76, .77], radd: [.01, .012, .016], shade: .7 }],
  [36, { low: '#d3e2cf', lowS: '#eff1de', up: '#7fbdc0', upS: '#589fae', c1: '#fbf3e0', c2: '#e6ecdb', far: '#abbcb6', near: '#8a9da0', out: [1.16, 1.12, 1.06], add: [.012, .012, .012], room: [.88, .90, .88], radd: [.01, .012, .014], shade: .45 }],
  [70, { low: '#cfe2d4', lowS: '#eaf0e2', up: '#77b9c0', upS: '#5099ac', c1: '#fdf7e8', c2: '#e3ecdf', far: '#a9beba', near: '#869da2', out: [1.2, 1.16, 1.1], add: [.015, .015, .015], room: [.90, .92, .91], radd: [.01, .012, .014], shade: .35 }]
]
const A = [
  [-16, E[0][1]],
  [-9, { ...E[1][1], low: '#7a5f7c', lowS: '#94718a', up: '#2b426a', upS: '#23385e', c1: '#7f6a8c', c2: '#5c4f78', far: '#38375c', near: '#272b4c' }],
  [-4, { ...E[2][1], low: '#e08d78', lowS: '#f2b48c', up: '#557a98', upS: '#446487', c1: '#eaa892', c2: '#b8657a', far: '#5d5075', near: '#403d5f', out: [.52, .54, .70] }],
  [1, { low: '#f6b578', lowS: '#fcd896', up: '#8ab4b6', upS: '#6398a4', c1: '#fbdca4', c2: '#e67a62', far: '#8d7388', near: '#5c526e', out: [.76, .76, .85], add: [0, .002, .008], room: [.36, .41, .52], radd: [.01, .02, .034], shade: .8 }],
  [8, { low: '#f9d79a', lowS: '#fdecc0', up: '#92c3bd', upS: '#68a6ab', c1: '#fef0cc', c2: '#f2a880', far: '#ab929a', near: '#736a80', out: [.93, .92, .95], add: [.002, .003, .006], room: [.56, .60, .65], radd: [.01, .016, .024], shade: .7 }],
  [20, { low: '#f0e3c0', lowS: '#faf0d2', up: '#88c1bf', upS: '#5fa4ac', c1: '#fdf4dc', c2: '#f0d0b0', far: '#b2aeaa', near: '#868a94', out: [1.05, 1.04, 1.02], add: [.008, .008, .01], room: [.75, .78, .80], radd: [.01, .012, .016], shade: .5 }],
  [36, E[6][1]], [70, E[7][1]]
]
function blend(table, el) {
  let i = table.findIndex(k => k[0] > el); if (i === 0) return mixed(table[0][1], table[0][1], 0); if (i === -1) return mixed(table.at(-1)[1], table.at(-1)[1], 0)
  const a = table[i - 1], b = table[i], t = (el - a[0]) / (b[0] - a[0]); return mixed(a[1], b[1], t * t * (3 - 2 * t))
}
const mixed = (a, b, t) => Object.fromEntries(Object.keys(b).map(k => [k, typeof b[k] === 'number' ? lerp(a[k], b[k], t) : rgb(a[k]).map((v, i) => lerp(v, rgb(b[k])[i], t))]))
const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))

// Sunsets come in sorts, and the day decides which. The picture's own is 'usual'.
const TONES = {
  gold: { low: '#f7c564', lowS: '#fde6a6', up: '#93bfb4', upS: '#6fa79f', c1: '#fdeab4', c2: '#ef9d48', out: [1.05, 1, .88] },
  rose: { low: '#ef9196', lowS: '#f9c1b2', up: '#86b0b8', upS: '#6394a4', c1: '#fad0c6', c2: '#dc6880', out: [1.04, .98, .97] },
  clear: { low: '#f2ddb0', lowS: '#f7ecc9', up: '#74bcc4', upS: '#58a3b6', c1: '#f3e6c4', c2: '#c4d3bd', out: [1, 1.02, 1.02] },
  mauve: { low: '#cda7b4', lowS: '#e6c9c8', up: '#6f96ab', upS: '#557c97', c1: '#e6cdce', c2: '#a87590', out: [.97, .97, 1.02] }
}
// American clocks went forward on the last Sunday in April 1963 and back on the last Sunday in October.
export const summerTime = l => l.month > 4 && l.month < 10 || l.month === 4 && l.date >= 28 || l.month === 10 && l.date < 27
export function lightAt(frame, latitude, weather = {}) {
  const l = frame.local, solar = l.hour - (summerTime(l) ? 1 : 0) + .07, night = l.hour < 4 ? 1 : 0, s = sun(l.yearDay + night, (solar + 24) % 24, latitude), el = s.elevation, az = s.azimuth * Math.PI / 180
  const evening = clamp((solar - 11.5) / 1.5) * (solar > 4 ? 1 : 0), late = solar < 4 ? 1 : evening, grey = weather.cloud || 0, storm = weather.storm || 0
  const p = mixed(blend(A, el), blend(E, el), late), c = Math.cos(el * Math.PI / 180)
  const tone = TONES[frame.today?.tone]; if (tone) { const k = .8 * smooth(-11, -5, el) * (1 - smooth(16, 30, el)); if (k > 0) { const shade = lerp(.55, 1, smooth(-8, 5, el)); for (const n of ['low', 'lowS', 'up', 'upS', 'c1', 'c2']) p[n] = mix3(p[n], rgb(tone[n]).map(v => v * shade), k); p.out = mix3(p.out, p.out.map((v, i) => v * tone.out[i]), k) } }
  if (grey) { const day = smooth(-10, 8, el), g = mix3([.09, .11, .18], [.62, .66, .66], day); for (const k of ['low', 'lowS', 'up', 'upS', 'c1', 'c2']) p[k] = mix3(p[k], g.map((v, i) => v * (k === 'lowS' || k === 'c1' ? 1.08 : k === 'upS' ? .9 : 1)), grey * .85); for (const k of ['far', 'near']) p[k] = mix3(p[k], g.map(v => v * (k === 'far' ? .86 : .68)), grey * .7); p.out = mix3(p.out, p.out.map((v, i) => v * [.84, .88, .93][i]), grey); p.room = p.room.map(v => v * (1 - .22 * grey)) }
  if (storm) { const day = smooth(-10, 8, el); for (const k of ['low', 'lowS', 'up', 'upS', 'c1', 'c2']) p[k] = mix3(p[k], [.24, .29, .37].map(v => v * (k === 'low' || k === 'lowS' ? 1.5 : 1)), .75 * storm * day); for (const k of ['far', 'near']) p[k] = mix3(p[k], k === 'far' ? [.30, .34, .42] : [.20, .23, .32], .7 * storm * day); p.out = mix3(p.out, p.out.map((v, i) => v * [.60, .67, .80][i]), storm * day); p.room = mix3(p.room, [.40, .45, .55], .6 * storm * day) }
  const dir = [-Math.cos(az) * c, Math.sin(el * Math.PI / 180), -Math.sin(az) * c] // right, up, toward us
  const low = 1 - smooth(6, 34, el), strength = smooth(-1, 5, el) * (1 - grey)
  // The moon keeps the painting's own calendar: it is full around the picture's week, and comes up behind the roofs.
  const age = ((l.day + (l.hour + (l.hour < 4 ? 24 : 0)) / 24 - 60.6 + .5 * 29.53) / 29.53 % 1 + 1) % 1, back = (age - .5) * 24, m = sun(Math.round(l.yearDay + 365 * age) % 365, ((solar - 12 - back) % 24 + 48) % 24, latitude)
  const across = a => 800 + (a - 90) * 15.5, high = e => 128 - e * 7.2
  return {
    solar, el, az: s.azimuth, dir, pal: p, grey, dark: Math.max(1 - smooth(-7, 7, el), .62 * storm), storm, night: 1 - smooth(-14, -3, el),
    sun: { on: strength, mul: mix3([1.42, 1.34, 1.16], [1.34, 1.08, .84], low), add: mix3([.06, .045, .02], [.17, .075, .01], low), low },
    disc: el > -3 && s.azimuth < 180 && high(el) > -30 ? { x: across(s.azimuth), y: high(el), r: 17, c: mix3([1, .96, .82], [1, .80, .52], 1 - smooth(0, 8, el)), al: 1 - grey, age: .5 } : null,
    moon: m.elevation > -4 && m.azimuth < 180 && high(m.elevation) > -20 ? { x: 800 + (m.azimuth - 90) * 5, y: high(m.elevation), r: 13, c: [.984, .953, .878], al: (1 - grey) * (1 - .75 * smooth(14, 40, el)), age } : null,
    stars: (1 - smooth(-15, -7, el)) * (1 - grey)
  }
}
// Is a spot on the wall or in the yard in the sun? The same sums as the shader, for shadows people throw.
export function yardSun(L, x, z) { const [X, Y, Z] = L.dir; if (Y <= 0) return 0; const up = 822 - ROOF; if (Z > 0 && (560 - z) * Y / Z < 667 + .197 * (x + (560 - z) * X / Z)) return 0; if (Z < 0 && z * Y / -Z < up) return 0; if (X > 0 && (1292 - x) * Y / X < up && z + (1292 - x) * Z / X < 600) return 0; return L.sun.on }
