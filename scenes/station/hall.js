// The slow painting: the empty hall, brushed in one light at a time, and the masks that let the live version relight it.
// light.l and light.r say how much each side glows with bounced sun (0 in its own shade, 1 facing the light).
import { W, H, VX, EYE, F, HW, END, SPR, CROWN, WIN, FAN, BAYS as ALLBAYS, SEEN, KIOSK, STAIRS as ST, DOORS, SHOPS, TICKETS, SCONCES, BOARD, cam, winPts, TAU, PI, lerp, clamp, rng, mix } from './view.js'

export const LIGHTS = { morning: { l: 1, r: 0 }, evening: { l: 0, r: 1 }, cloudy: { l: 0.42, r: 0.42 } }
const BAYS = ALLBAYS.filter(b => b > -2)

export function painter(scale, light = LIGHTS.morning, want = null) {
  let mark = null
  const warm = s => s < 0 ? light.l : light.r, dir = light.l - light.r
  const shades = ['fillStyle', 'strokeStyle'].map(k => [k, Object.getOwnPropertyDescriptor(OffscreenCanvasRenderingContext2D.prototype, k)])
  // In a mask, whatever is being marked comes out white and everything in front of it black.
  const guard = g => { if (want) for (const [k, d] of shades) Object.defineProperty(g, k, { get: () => '#000', set: v => { const a = typeof v === 'string' && v.startsWith('rgba') ? +v.slice(5, -1).split(',')[3] : 1; d.set.call(g, mark === want ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`) } }); return g }
  const sheet = (w, h, s = 1) => { const c = new OffscreenCanvas(Math.round(w * s), Math.round(h * s)), g = guard(c.getContext('2d', { willReadFrequently: !!want })); g.scale(s, s); return g }
  const as = (name, f) => { const was = mark; mark = name; f(); mark = was }
  const trace = (g, pts) => { pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath() }
  const poly = (g, pts, fill) => { g.beginPath(); trace(g, pts); g.fillStyle = fill; g.fill() }
  const Q = (g, a, fill) => poly(g, a.map(cam), fill)
  const lin = (g, x0, y0, x1, y1, ...st) => { const k = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => k.addColorStop(o, c)); return k }
  const rad = (g, x, y, r, ...st) => { const k = g.createRadialGradient(x, y, 0, x, y, r); st.forEach(([o, c]) => k.addColorStop(o, c)); return k }
  const haze = z => clamp((z - 14) / 95), air = (c, z, k = 1, to = '#d9d3b6') => mix(c, to, haze(z) * 0.36 * k)
  const tex = (w, h, draw) => { const g = sheet(w, h); draw(g, w, h); return g.canvas }
  function warp(g, t, o, u, v, nx = 12, ny = 4) {
    const at = (a, b) => cam([o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b]), tw = t.width / nx, th = t.height / ny
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const p = at(i / nx, j / ny), q = at((i + 1) / nx, j / ny), r = at(i / nx, (j + 1) / ny), s = at((i + 1) / nx, (j + 1) / ny)
      const ax = ((q[0] - p[0]) + (s[0] - r[0])) / 2, ay = ((q[1] - p[1]) + (s[1] - r[1])) / 2, bx = ((r[0] - p[0]) + (s[0] - q[0])) / 2, by = ((r[1] - p[1]) + (s[1] - q[1])) / 2
      g.save(); g.transform(ax / tw, ay / tw, bx / th, by / th, p[0], p[1]); const ew = i < nx - 1 ? tw * 1.09 : tw, eh = j < ny - 1 ? th * 1.09 : th; g.drawImage(t, i * tw, j * th, ew, eh, 0, 0, ew, eh); g.restore()
    }
  }
  const R0 = rng(77), near = (z, d) => 1 - clamp((z - 12) / d)

  function vault(g) {
    const NA = 26, arc = a => [Math.cos(a) * HW, SPR + Math.sin(a) * (CROWN - SPR)], zs = []; for (let z = 5.5; z < END; z += 13 / 5) zs.push(z)
    const cell = (a0, a1, z0, z1, col) => { const p = arc(a0), q = arc(a1); Q(g, [[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]], col) }
    const tone = (a, z) => { const c = Math.cos(a), lit = light.l * (0.5 - 0.5 * c) + light.r * (0.5 + 0.5 * c), n = 1 - clamp((z - 8) / 44); return air(mix(mix('#2a585b', '#bd8a4c', 0.25 + 0.55 * lit), '#0c262e', 0.84 * n), z, 1.25) }
    for (let k = zs.length - 1; k >= 0; k--) {
      const z0 = zs[k], z1 = Math.min(END, z0 + 13 / 5)
      for (let i = 0; i < NA; i++) {
        const a0 = i / NA * PI, a1 = (i + 1) / NA * PI, t = tone((a0 + a1) / 2, z0); cell(a0 - 0.002, a1 + 0.002, z0, z1 + 0.05, t)
        if (i > 0 && i < NA - 1 && k % 5 !== 4) { const ia = (a1 - a0) * 0.15, iz = (z1 - z0) * 0.13; cell(a0 + ia, a1 - ia, z0 + iz, z1 - iz, mix(t, '#0b242c', 0.42)); cell(a0 + ia * 1.9, a1 - ia * 1.2, z0 + iz * 2.2, z1 - iz, mix(t, '#0b242c', 0.2)); cell(a0 + ia * 2.7, a1 - ia * 2.7, z0 + iz * 3, z1 - iz * 3, mix(t, '#f8ecd0', 0.24)) }
      }
    }
    for (const b of BAYS) {
      const z = b + 6.5; if (z < 6 || z > END - 1) continue
      const p0 = [], p1 = [], p2 = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * PI, q = arc(a), y = q[1] - 0.7 * Math.sin(a); p0.push(cam([q[0], q[1], z])); p1.push(cam([q[0] * 0.965, y, z])); p2.push(cam([q[0] * 0.965, y, z + 1.7])) }
      const n = 1 - clamp((z - 8) / 44), end = w => air(mix(mix('#3a6260', '#0e2a32', 0.3 + 0.6 * n), mix('#e0b878', '#16404a', 0.25 + 0.55 * n), w), z, 1.05)
      poly(g, [...p1, ...p2.reverse()], air(mix('#8a6a42', '#0e2a32', 0.35 + 0.5 * n), z, 1.1))
      poly(g, [...p0, ...p1.slice().reverse()], lin(g, cam([-HW, 0, z])[0], 0, cam([HW, 0, z])[0], 0, [0, end(light.l)], [0.5, air(mix('#a98a58', '#16404a', 0.4 + 0.5 * n), z, 1.1)], [1, end(light.r)]))
    }
  }

  function endWall(g) {
    const z = END, p = (x, y) => cam([x, y, z]), wall = [[-HW, 0], [-HW, SPR]]
    for (let i = 1; i < 40; i++) { const a = PI - i / 40 * PI; wall.push([Math.cos(a) * HW, SPR + Math.sin(a) * (CROWN - SPR)]) } wall.push([HW, SPR], [HW, 0])
    const pts = wall.map(q => p(...q)); poly(g, pts, lin(g, pts[0][0], 0, p(HW, 0)[0], 0, [0, mix('#365f5d', '#a88a5c', light.l)], [dir < 0 ? 0.45 : 0.55, '#6b8172'], [1, mix('#365f5d', '#a88a5c', light.r)]))
    const cy = FAN.y, r = FAN.r, arch = (rr, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const a = PI - i / n * PI; return p(Math.cos(a) * rr, cy + Math.sin(a) * rr) })
    poly(g, arch(r + 1.1), '#3f6462'); poly(g, arch(r + 0.55), '#d7c08e')
    const c = p(0, cy), Rr = r * c[3]
    as('glassE', () => poly(g, arch(r), rad(g, c[0], c[1], Rr, [0, '#fffaf0'], [0.55, '#fdf1d3'], [1, '#e9e2c2'])))
    g.strokeStyle = '#4d7672'; g.lineCap = 'butt'
    const arc = (rr, w) => { g.lineWidth = w * c[3]; g.beginPath(); g.arc(c[0], c[1], rr * c[3], PI, TAU); g.stroke() }
    arc(4.2, 0.34); arc(8.6, 0.24); arc(11.3, 0.12); arc(4.8, 0.1)
    const ray = (a, r0, r1, w) => { g.lineWidth = w * c[3]; g.beginPath(); g.moveTo(c[0] - Math.cos(a) * r0 * c[3], c[1] - Math.sin(a) * r0 * c[3]); g.lineTo(c[0] - Math.cos(a) * r1 * c[3], c[1] - Math.sin(a) * r1 * c[3]); g.stroke() }
    for (let i = 1; i < 12; i++) ray(i / 12 * PI, i % 2 ? 4.2 : 0, r, i % 2 ? 0.13 : 0.34)
    for (let i = 0; i < 24; i++) ray((i + 0.5) / 24 * PI, 8.6, r, 0.07)
    const bar = (x0, x1, y0, y1, col) => poly(g, [p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y1)], col)
    bar(-HW, HW, cy - 0.7, cy, '#e8d3a0'); bar(-HW, HW, cy - 1.0, cy - 0.7, '#6d7f6e')
    DOORS.forEach(([x, y0, w, h], i) => {
      bar(x - w / 2 - 0.5, x + w / 2 + 0.5, y0, y0 + h + 0.5, '#3f6664')
      const a = p(x - w / 2, y0 + h), b = p(x + w / 2, y0), frame = [p(x - w / 2, y0), p(x + w / 2, y0), p(x + w / 2, y0 + h), p(x - w / 2, y0 + h)]
      as('door', () => poly(g, frame, lin(g, 0, a[1], 0, b[1], [0, '#cfd8c4'], [0.6, '#fbf3dc'], [1, '#f3e4bd'])))
      // where an engine stands when a train is in
      as('train', () => { if (want === 'train') poly(g, [p(x - w * 0.32, y0), p(x + w * 0.2, y0), p(x + w * 0.2, y0 + h * 0.62), p(x - w * 0.06, y0 + h * 0.76), p(x - w * 0.32, y0 + h * 0.62)], 'rgba(255,255,255,.92)') })
      g.strokeStyle = '#3f6664'; g.lineWidth = 0.9; for (const k of [-0.18, 0.18]) { g.beginPath(); g.moveTo(...p(x + w * k, y0)); g.lineTo(...p(x + w * k, y0 + h)); g.stroke() }
      const s = p(x, y0 + h + 1.15); g.fillStyle = '#0b242c'; g.beginPath(); g.arc(s[0], s[1], 7.4, 0, 7); g.fill()
      as('letters', () => { g.fillStyle = '#f8ecd0'; g.font = '700 10px Futura'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), s[0], s[1] + 0.8) })
    })
    const b0 = cam([BOARD.x, BOARD.y, BOARD.z]), k = b0[3]; g.fillStyle = '#7a4f29'; g.fillRect(b0[0], b0[1], BOARD.w * k, BOARD.h * k)
  }

  function sideWalls(g) {
    const wl = (x, z0, z1, y0, y1, col) => Q(g, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], col)
    for (const s of [-1, 1]) for (let z = 10; z < END; z += 1) wl(s * HW, z, Math.min(END, z + 1.05), 0, SPR + 0.1, air(mix(mix('#38615f', '#0a222a', 0.3 + 0.62 * near(z, 50)), mix('#a47a45', '#133a42', 0.18 + 0.7 * near(z, 45)), warm(s)), z, 1.08))
    const winPoly = (x, b, inset) => winPts(b, inset).map(([z, y]) => cam([x, y, z]))
    for (const b of SEEN) for (const s of [-1, 1]) {
      const x = s * HW, n = near(b, 50), k = warm(s)
      poly(g, winPoly(x, b, -1.0), air(mix(mix('#2c5558', '#07161c', 0.55 * n), mix('#c9a165', '#1b4a50', 0.1 + 0.6 * n), k), b))
      poly(g, winPoly(x, b, -0.5), air(mix(mix('#17383e', '#07161c', 0.6), mix('#6f5a38', '#123840', 0.3 + 0.5 * n), k), b))
      const w = winPoly(x, b, 0), ys = w.map(q => q[1]), top = Math.min(...ys), bot = Math.max(...ys)
      as(s < 0 ? 'glassL' : 'glassR', () => poly(g, w, mix('#fff6dd', air('#a5bcae', b), k)))
      const col = mix('#4a6a62', air('#2f5a5c', b), k)
      const ln = (z0, y0, z1, y1, t) => { const dz = t / 2, h = y0 === y1; Q(g, h ? [[x, y0 - dz, z0], [x, y0 + dz, z0], [x, y1 + dz, z1], [x, y1 - dz, z1]] : [[x, y0, z0 - dz], [x, y0, z0 + dz], [x, y1, z1 + dz], [x, y1, z1 - dz]], col) }
      for (const q of [-2, 0, 2]) ln(b + q, WIN.sill, b + q, WIN.spring + Math.sqrt(16 - q * q), q ? 0.14 : 0.3)
      for (const q of [-3, -1, 1, 3]) ln(b + q, WIN.sill, b + q, WIN.spring, 0.08)
      for (let y = WIN.sill + 1.72; y <= WIN.spring + 0.1; y += 1.72) ln(b - 4, y, b + 4, y, y > WIN.spring - 0.2 ? 0.34 : 0.1)
      for (const a of [0.25, 0.5, 0.75]) { const q = a * PI; g.strokeStyle = col; g.lineWidth = 0.1 * F / b; g.beginPath(); g.moveTo(...cam([x, WIN.spring, b])); g.lineTo(...cam([x, WIN.spring + Math.sin(q) * 4, b + Math.cos(q) * 4])); g.stroke() }
    }
    for (const b of BAYS) for (const s of [-1, 1]) {
      const z = b + 6.5; if (z < 14 || z > END - 1) continue
      const x = s * HW, xi = s * (HW - 0.95), n = near(z, 46), lo = z - 1.15, hi = z + 1.15, k = warm(s)
      const face = air(mix(mix('#2b5659', '#061319', 0.35 + 0.4 * n), mix('#d5a868', '#1b4a50', 0.15 + 0.55 * n), k), z)
      Q(g, [[xi, 0, lo], [xi, 0, hi], [xi, SPR, hi], [xi, SPR, lo]], face)
      Q(g, [[x, 0, lo], [xi, 0, lo], [xi, SPR, lo], [x, SPR, lo]], mix(mix(face, '#c9934f', 0.34), mix(face, '#0b242c', 0.42), k))
      for (const q of [-0.7, -0.25, 0.2, 0.65]) Q(g, [[xi, 1.6, z + q - 0.09], [xi, 1.6, z + q + 0.11], [xi, SPR - 2.4, z + q + 0.11], [xi, SPR - 2.4, z + q - 0.09]], mix(face, '#07161c', 0.35))
      for (const [j, d] of [[0, 0.25], [1, 0.5], [2, 0.75]]) { const y0 = SPR - 1.8 + j * 0.6, y1 = y0 + 0.6, xx = s * (HW - 0.95 - d), a = lo - d * 0.5, e = hi + d * 0.5, m = mix(face, '#e6b866', 0.4 + j * 0.12); Q(g, [[xx, y0, a], [xx, y0, e], [xx, y1, e], [xx, y1, a]], m); Q(g, [[x, y0, a], [xx, y0, a], [xx, y1, a], [x, y1, a]], mix(m, '#0b242c', lerp(0.25, 0.5, k))) }
      Q(g, [[s * (HW - 1.1), 0, lo - 0.15], [s * (HW - 1.1), 0, hi + 0.15], [s * (HW - 1.1), 1.4, hi + 0.15], [s * (HW - 1.1), 1.4, lo - 0.15]], mix(face, '#07161c', 0.55)); Q(g, [[x, 0, lo - 0.15], [s * (HW - 1.1), 0, lo - 0.15], [s * (HW - 1.1), 1.4, lo - 0.15], [x, 1.4, lo - 0.15]], mix(face, '#07161c', 0.7))
    }
    for (const s of [-1, 1]) for (const [y0, y1, d, k] of [[SPR - 0.2, SPR + 0.5, 1.1, 0.5], [SPR + 0.5, SPR + 1.0, 0.7, 0.2]]) for (let z = 8; z < END; z += 2) Q(g, [[s * (HW - d), y0, z], [s * (HW - d), y0, z + 2.05], [s * (HW - d), y1, z + 2.05], [s * (HW - d), y1, z]], air(mix(mix('#4d7470', '#e0b878', warm(s)), '#0e2a32', k * 0.5 + 0.5 * near(z, 46)), z))
    // a bronze torch on each pilaster
    for (const z of SCONCES) for (const s of [-1, 1]) {
      const c = cam([s * (HW - 1.3), 8.6, z]), k = c[3]; if (c[0] < -40 || c[0] > W + 40) continue
      poly(g, [[c[0] - 0.09 * k, c[1] + 1.15 * k], [c[0] + 0.09 * k, c[1] + 1.15 * k], [c[0] + 0.3 * k, c[1]], [c[0] - 0.3 * k, c[1]]], mix('#5c3a20', '#c9934f', 0.35 + 0.5 * warm(s)))
      as('lamps', () => { g.fillStyle = mix('#cbbd97', '#f6e6bf', warm(s)); g.beginPath(); g.moveTo(c[0] - 0.38 * k, c[1]); g.quadraticCurveTo(c[0] - 0.42 * k, c[1] - 0.62 * k, c[0], c[1] - 0.95 * k); g.quadraticCurveTo(c[0] + 0.42 * k, c[1] - 0.62 * k, c[0] + 0.38 * k, c[1]); g.fill() })
      poly(g, [[c[0] - 0.42 * k, c[1] - 0.05 * k], [c[0] + 0.42 * k, c[1] - 0.05 * k], [c[0] + 0.34 * k, c[1] + 0.12 * k], [c[0] - 0.34 * k, c[1] + 0.12 * k]], mix('#7a4f29', '#e6b866', 0.3 + 0.5 * warm(s)))
    }
  }

  function tickets(g) {
    const { x, z0, z1, n } = TICKETS, dz = (z1 - z0) / n, q = (a, b, y0, y1, col, xx = x) => Q(g, [[xx, y0, a], [xx, y0, b], [xx, y1, b], [xx, y1, a]], col), dim = c => mix(c, '#0b242c', 0.16 * light.r)
    for (let i = n - 1; i >= 0; i--) {
      const a = z0 + i * dz, b = a + dz, m = (a + b) / 2, A = c => air(dim(c), m, 0.8)
      q(a, b + 0.03, 0, 5.4, A('#6d4a28')); q(a, b + 0.03, 0, 1.05, A('#123840')); q(a, b + 0.03, 1.05, 1.22, A('#e0b878'), x + 0.35)
      const top = cam([x, 3.7, m])[1], bot = cam([x, 1.2, m])[1]
      q(a + 0.55, b - 0.55, 1.22, 3.7, A('#33211a')); as('tickets', () => q(a + 0.75, b - 0.75, 1.22, 3.5, lin(g, 0, top, 0, bot, [0, air('#ffd489', m, 0.8)], [1, air('#e08a3e', m, 0.8)])))
      for (let k = 1; k < 6; k++) q(lerp(a + 0.75, b - 0.75, k / 6) - 0.03, lerp(a + 0.75, b - 0.75, k / 6) + 0.03, 1.9, 3.5, A('#7a4f29'))
      q(a + 0.75, b - 0.75, 1.9, 1.98, A('#7a4f29')); q(a - 0.12, a + 0.14, 0, 5.4, A('#c9934f'), x + 0.2)
      const s = cam([x, 4.1, m]); as('letters', () => { g.fillStyle = A('#f8ecd0'); g.beginPath(); g.ellipse(s[0], s[1], 0.3 * s[3] * 0.5, 0.3 * s[3], 0, 0, 7); g.fill() })
    }
    q(z0 - 0.2, z1, 4.6, 6.1, air('#0b242c', 34, 0.5), x + 0.45); q(z0 - 0.2, z1, 6.1, 6.35, air(dim('#e6b866'), 36), x + 0.6); q(z0 - 0.2, z1, 4.42, 4.6, air(dim('#e6b866'), 36), x + 0.6)
    as('letters', () => warp(g, tex(2600, 130, (k, w, h) => { k.fillStyle = '#f8dfa8'; k.font = '700 118px Futura'; k.textBaseline = 'middle'; k.textAlign = 'center'; for (let r = 0; r < 2; r++) [...'TICKETS'].forEach((ch, i) => k.fillText(ch, 240 + r * 1300 + i * 130, h / 2 + 8)) }), [x + 0.46, 5.98, z0 + 0.4], [0, 0, z1 - z0 - 1], [0, -1.26, 0], 40, 1))
  }

  function shops(g) {
    const x = HW - 0.5, q = (a, b, y0, y1, col, xx = x) => Q(g, [[xx, y0, a], [xx, y0, b], [xx, y1, b], [xx, y1, a]], col)
    const dot = (z, y, r, col) => { const c = cam([x, y, z]); g.fillStyle = col; g.beginPath(); g.ellipse(c[0], c[1], r * c[3] * 0.5, r * c[3], 0, 0, 7); g.fill() }
    const lift = 0.3 * light.r
    for (const [a, b, name] of SHOPS) {
      const glow = { FLOWERS: '#d98a4a', BOOKS: '#e9a552' }[name] ?? '#f0b45e', m = (a + b) / 2, A = c => air(c, m, 0.6), D = c => A(mix(c, '#8a6a42', lift)), P = (b - a) / 6
      q(a - 0.3, b + 0.3, 0, 4.4, D('#07161c')); const T = cam([x, 3.2, m])[1], Bm = cam([x, 0.3, m])[1], tone = () => lin(g, 0, T, 0, Bm, [0, A(mix(glow, '#fff0c8', 0.45))], [1, A(mix(glow, '#5c3a20', 0.4))])
      as('shops', () => { q(a, b, 0.6, 3.1, tone()); q(a + P * 2, a + P * 3, 0.12, 3.1, tone()) })
      const panel = z => Math.floor((z - a) / P), S = (z0, z1, y0, y1, c) => { if (panel(z0) !== 2 && panel(z1) !== 2) q(z0, z1, y0, y1, A(c)) }
      if (name === 'CAFÉ') { // shelves of cups and bottles behind a counter, an urn, lamps over the tables
        for (const y of [1.62, 2.2]) for (let z = a; z < b; z += P) S(z + 0.02, z + P - 0.02, y, y + 0.05, '#5c3a20')
        for (let z = a + 0.12; z < b - 0.2; z += 0.17 + R0() * 0.12) for (const y of [1.67, 2.25]) { const t = 0.16 + R0() * 0.26, c = mix('#5c3a20', ['#143f48', '#2b6266', '#a9572f', '#33211a'][Math.floor(R0() * 4)], 0.75); if (R0() < 0.8) { S(z, z + 0.1, y, y + t, c); S(z + 0.03, z + 0.07, y + t, y + t + 0.1, c) } }
        for (let z = a; z < b; z += P) S(z + 0.02, z + P - 0.02, 0.6, 1.12, '#4a2f1b')
        S(b - 1.05, b - 0.5, 1.12, 1.62, '#c9934f'); S(a + 0.35, a + 0.8, 1.12, 1.4, '#f4ead2')
        for (const z of [a + 0.7, a + 4.3, b - 0.6]) { S(z - 0.02, z + 0.02, 2.85, 3.1, '#33211a'); as('shops', () => dot(z, 2.74, 0.17, A('#fff6da'))) }
      } else if (name === 'BOOKS') {
        for (const y of [0.62, 1.22, 1.82, 2.42]) { for (let z = a; z < b; z += P) S(z + 0.02, z + P - 0.02, y, y + 0.06, '#33211a'); for (let z = a + 0.06; z < b - 0.16;) { const w = 0.07 + R0() * 0.09; if (R0() < 0.9) S(z, z + w, y + 0.06, y + 0.32 + R0() * 0.18, mix(['#143f48', '#a9572f', '#5c3a20', '#d8c39a', '#2b6266', '#7a4f29'][Math.floor(R0() * 6)], '#33211a', 0.15)); z += w + 0.02 } }
      } else {
        for (const y of [0.62, 1.25, 1.9]) { for (let z = a; z < b; z += P) S(z + 0.02, z + P - 0.02, y, y + 0.07, '#4a2f1b'); for (let z = a + 0.3; z < b - 0.2; z += 0.42) if (panel(z) !== 2 && R0() < 0.92) { S(z - 0.09, z + 0.09, y + 0.07, y + 0.24, '#7a4f29'); for (let i = 0; i < 5; i++) dot(z + (R0() - 0.5) * 0.34, y + 0.3 + R0() * 0.2, 0.09, A(i < 2 ? '#2b5257' : ['#dc4a28', '#f8ecd0', '#e9a552', '#d98a7a'][Math.floor(z * 3) % 4])) } }
      }
      for (let k = 0; k <= 6; k++) q(lerp(a, b, k / 6) - 0.05, lerp(a, b, k / 6) + 0.05, 0, 3.1, D('#0b242c')); q(a + P * 2 + 0.12, a + P * 2 + 0.2, 1.0, 1.5, A('#e0b878')); q(a, b, 2.62, 2.68, D('#0b242c'))
      q(a - 0.3, b + 0.3, 3.3, 4.3, D('#143f48'), x - 0.15)
      as('letters', () => warp(g, tex(900, 128, (k, w, h) => { k.fillStyle = '#f6cf86'; k.font = '700 104px Futura'; k.textAlign = 'center'; k.textBaseline = 'middle'; [...name].forEach((ch, i) => k.fillText(ch, w / 2 + (i - (name.length - 1) / 2) * 108, h / 2 + 6)) }), [x - 0.2, 4.25, b], [0, 0, a - b], [0, -0.9, 0], 12, 1))
    }
  }

  function floor(g) {
    const Y0 = cam([0, 0, END])[1], tall = H - Y0
    g.save(); g.beginPath(); trace(g, [[-HW, 0, 6], [HW, 0, 6], [HW, 0, END], [-HW, 0, END]].map(cam)); g.clip()
    as('floor', () => { g.fillStyle = lin(g, 0, Y0, 0, 900, [0, '#6f8f84'], [0.16, '#4b7774'], [0.45, '#2a5a5e'], [1, '#123840']); g.fillRect(0, Y0, W, tall) })
    if (!want) {
      if (light.l > 0.5) { g.fillStyle = lin(g, 700, 0, 1600, 0, [0, 'rgba(7,22,28,0)'], [1, 'rgba(7,22,28,.45)']); g.fillRect(0, Y0, W, tall) }
      if (light.r > 0.5) { g.fillStyle = lin(g, 700, 0, 0, 0, [0, 'rgba(7,22,28,0)'], [1, 'rgba(7,22,28,.45)']); g.fillRect(0, Y0, W, tall) }
    }
    g.restore()
  }
  // the pattern laid into the marble; kept apart so sun and shade can both fall under it
  function inlay(g) {
    g.save(); g.beginPath(); trace(g, [[-HW, 0, 6], [HW, 0, 6], [HW, 0, END], [-HW, 0, END]].map(cam)); g.clip()
    as('inlay', () => {
      const K = KIOSK, ring = (r0, r1, a) => { const p = [], q = []; for (let i = 0; i <= 64; i++) p.push(cam([K[0] + Math.cos(i / 64 * TAU) * r1, 0, Math.max(8, K[1] + Math.sin(i / 64 * TAU) * r1)])); for (let i = 64; i >= 0; i--) q.push(cam([K[0] + Math.cos(i / 64 * TAU) * r0, 0, Math.max(8, K[1] + Math.sin(i / 64 * TAU) * r0)])); g.beginPath(); trace(g, p); trace(g, q); g.fillStyle = `rgba(9,36,44,${a})`; g.fill('evenodd') }
      ring(4.6, 5.2, 0.34); ring(8.4, 8.7, 0.24); ring(9.1, 10.4, 0.2)
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, d = 0.09, P = (r, t) => cam([K[0] + Math.cos(t) * r, 0, Math.max(8, K[1] + Math.sin(t) * r)]); poly(g, [P(5.2, a - d), P(5.2, a + d), P(8.4, a)], 'rgba(9,36,44,.22)') }
      g.strokeStyle = 'rgba(9,36,44,.13)'
      for (let x = -18; x <= 18; x += 3) { g.lineWidth = 1; g.beginPath(); g.moveTo(...cam([x, 0, 9])); g.lineTo(...cam([x, 0, END])); g.stroke() }
      for (let z = 10; z < END; z += 3) { g.lineWidth = clamp(26 / z, 0.4, 1.6); g.beginPath(); g.moveTo(...cam([-HW, 0, z])); g.lineTo(...cam([HW, 0, z])); g.stroke() }
      for (const s of [-1, 1]) Q(g, [[s * 16, 0, 9], [s * 16.7, 0, 9], [s * 16.7, 0, END], [s * 16, 0, END]], 'rgba(9,36,44,.28)')
    })
    g.restore()
  }

  function stairs(g) {
    for (let i = ST.n - 1; i >= 0; i--) {
      const z = lerp(ST.z0, ST.z1, i / ST.n), z2 = lerp(ST.z0, ST.z1, (i + 1) / ST.n), y = ST.h * i / ST.n, y2 = ST.h * (i + 1) / ST.n, back = i === ST.n - 1 ? END : z2
      Q(g, [[-ST.w, y2, z], [ST.w, y2, z], [ST.w, y2, back], [-ST.w, y2, back]], '#f6e6bf'); Q(g, [[-ST.w, y, z], [ST.w, y, z], [ST.w, y2, z], [-ST.w, y2, z]], '#3f605e')
    }
    for (const s of [-1, 1]) {
      const x = s * ST.w, x2 = s * (ST.w + 1.2)
      Q(g, [[x, 0, ST.z0 - 0.6], [x2, 0, ST.z0 - 0.6], [x2, 1.4, ST.z0 - 0.6], [x, 1.4, ST.z0 - 0.6]], '#5f8580'); Q(g, [[x, 1.4, ST.z0 - 0.6], [x2, 1.4, ST.z0 - 0.6], [x2, 5.8, ST.z1], [x, 5.8, ST.z1]], '#e2c98f')
      Q(g, [[x, 0, ST.z0 - 0.6], [x, 1.4, ST.z0 - 0.6], [x, 5.8, ST.z1], [x, 4.6, ST.z1]], s * (x - EYE[0]) > 0 ? mix('#c4b487', '#86988a', 0) : '#86988a')
      const a = cam([(x + x2) / 2, 1.4, ST.z0 - 0.3]), b = cam([(x + x2) / 2, 4.2, ST.z0 - 0.3]); g.strokeStyle = '#33211a'; g.lineWidth = 2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); as('lamps', () => { g.fillStyle = '#fff8e2'; g.beginPath(); g.arc(b[0], b[1] - 3, 5.4, 0, 7); g.fill() })
    }
  }

  // The whole empty hall. Glass, doors and lamps are repainted live.
  function hall() {
    const g = sheet(W, H, scale)
    g.fillStyle = '#143f48'; g.fillRect(0, 0, W, H)
    vault(g); endWall(g); sideWalls(g); floor(g); if (want === 'inlay') inlay(g)
    if (!want) { const c = cam([0, 12, END]); g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rad(g, c[0], c[1], 520, [0, 'rgba(255,226,170,.12)'], [0.35, 'rgba(255,220,164,.05)'], [1, 'rgba(255,220,170,0)']); g.fillRect(0, 0, W, H); g.restore() }
    stairs(g); shops(g); tickets(g)
    return g.canvas
  }

  // The information kiosk, in two halves so the clerks can stand inside. Cut out of the picture at `cut`.
  function kiosk(part, cut) {
    const g = sheet(cut[2], cut[3], scale); g.translate(-cut[0], -cut[1])
    const [kx, kz] = KIOSK, n = 12, ringAt = (r, y, nn = n) => Array.from({ length: nn }, (_, i) => { const a = (i + 0.5) / nn * TAU; return [kx + Math.cos(a) * r, y, kz + Math.sin(a) * r] })
    const drum = (r0, r1, y0, y1, fn, nn = n) => { const a = ringAt(r0, y0, nn), b = ringAt(r1, y1, nn); for (let i = 0; i < nn; i++) { const j = (i + 1) % nn, th = (i + 1) / nn * TAU, nx = Math.cos(th), nz = Math.sin(th); if (nx * (EYE[0] - a[i][0]) + nz * (EYE[2] - a[i][2]) <= 0) continue; Q(g, [a[i], a[j], b[j], b[i]], fn(nx, nz)) } }
    const side = (dark, mid, lit) => (nx, nz) => { const l = dir ? nx * 0.92 * dir + nz * 0.28 : nx * 0.12 - nz * 0.18; return l > 0 ? mix(mid, lit, l * 1.1) : mix(mid, dark, -l * 1.2) }
    const cap = (r, y, col, nn = 32) => poly(g, ringAt(r, y, nn).map(cam), col)
    const base = () => { drum(2.55, 2.55, 0, 0.25, side('#07161c', '#143f48', '#c9934f')); drum(2.45, 2.45, 0.25, 1.1, side('#33211a', '#7a4f29', '#f0c582')) }
    if (part === 'back') { base(); cap(2.45, 1.12, '#4a2f1b'); cap(2.2, 1.0, '#33211a'); return g.canvas }
    g.save(); g.beginPath(); const rim = ringAt(2.28, 1.13, 48).filter(p => p[2] < kz + 0.05).map(cam).sort((p, q) => p[0] - q[0]), e = rim[rim.length - 1]; trace(g, [...rim, [e[0] + 60, e[1]], [e[0] + 60, 700], [rim[0][0] - 60, 700], [rim[0][0] - 60, rim[0][1]]]); g.clip(); base(); g.restore()
    { const o = ringAt(2.75, 1.13, 48).map(cam), i = ringAt(2.26, 1.13, 48).map(cam); drum(2.75, 2.75, 1.0, 1.13, side('#33211a', '#9a6434', '#fbe7b8'), 48); g.beginPath(); trace(g, o); trace(g, i.reverse()); g.fillStyle = '#f7dda4'; g.fill('evenodd') }
    for (const p of ringAt(2.3, 1.13, 6)) { const a = cam(p), b = cam([p[0], 2.75, p[2]]); if (p[2] < kz + 1) { g.strokeStyle = '#7a4f29'; g.lineWidth = 0.09 * a[3]; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke() } }
    drum(2.75, 2.75, 2.72, 3.15, side('#a8733d', '#cf9a58', '#f8d99a'), 32)
    g.fillStyle = '#2a1a12'; g.font = '700 9.8px Futura'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...'INFORMATION'].forEach((ch, i) => { const a = -PI / 2 + (i - 5) * 0.158 + 0.2, p = cam([kx + Math.cos(a) * 2.78, 2.93, kz + Math.sin(a) * 2.78]); g.save(); g.translate(p[0], p[1]); g.scale(Math.max(0.3, Math.cos((i - 5) * 0.165)), 1); g.fillText(ch, 0, 0.6); g.restore() })
    cap(2.75, 3.15, '#f0cb8a'); cap(2.1, 3.17, '#8a5a2e')
    drum(1.9, 1.6, 3.17, 3.5, side('#33211a', '#8a5a2e', '#f0c582'), 24); cap(1.6, 3.5, '#d8a861'); drum(1.0, 0.8, 3.5, 4.0, side('#33211a', '#7a4f29', '#f0c582'), 16); cap(0.8, 4.0, '#d8a861', 16)
    const cy = 5.25, hs = 1.18, tilt = 0.5, P4 = [0, 1, 2, 3].map(i => i * PI / 2 - PI / 2 + tilt), lights = nx => dir ? clamp(nx * 0.9 * dir + 0.25) : clamp(0.42 + nx * 0.12)
    P4.slice().sort((a, b) => Math.sin(b) - Math.sin(a)).forEach(a => {
      const nx = Math.cos(a), nz = Math.sin(a), tx = -nz, tz = nx; if (nx * (EYE[0] - kx) + nz * (EYE[2] - kz) <= 0) return
      const pt = (u, v, o = hs) => cam([kx + nx * o + tx * u, cy + v, kz + nz * o + tz * u]), disc = (r, col, o) => poly(g, Array.from({ length: 36 }, (_, i) => pt(Math.cos(i / 36 * TAU) * r, Math.sin(i / 36 * TAU) * r, o)), col)
      poly(g, [pt(-hs, -hs), pt(hs, -hs), pt(hs, hs), pt(-hs, hs)], mix('#4a2f1b', '#e2ac62', lights(nx)))
      disc(1.08, '#33211a', hs + 0.02); as('dial', () => { disc(1.0, '#fff6da', hs + 0.05); disc(0.62, '#ffe9b4', hs + 0.05) })
      g.strokeStyle = '#0b242c'; for (let i = 0; i < 12; i++) { const q = i / 12 * TAU; g.lineWidth = i % 3 ? 1.3 : 2.4; g.beginPath(); g.moveTo(...pt(Math.sin(q) * 0.76, Math.cos(q) * 0.76, hs + 0.06)); g.lineTo(...pt(Math.sin(q) * 0.93, Math.cos(q) * 0.93, hs + 0.06)); g.stroke() }
    })
    const sq = (h, y) => P4.map(a => { const nx = Math.cos(a), nz = Math.sin(a), tx = -nz, tz = nx; return [kx + (nx + tx) * h, y, kz + (nz + tz) * h] })
    const slab = (h0, h1, y0, y1, k) => { const a = sq(h0, y0), b = sq(h1, y1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, mx = (a[i][0] + a[j][0]) / 2 - kx, mz = (a[i][2] + a[j][2]) / 2 - kz; if (mx * (EYE[0] - kx) + mz * (EYE[2] - kz) <= 0) continue; Q(g, [a[i], a[j], b[j], b[i]], mix('#4a2f1b', '#f0c582', (dir ? clamp(mx / h0 * 0.8 * dir + 0.25) : 0.4) * k)) } poly(g, b.map(cam), mix('#8a5a2e', '#f8dca0', k * 0.7)) }
    slab(1.32, 1.32, cy + hs, cy + hs + 0.2, 1); slab(1.0, 0.8, cy + hs + 0.2, cy + hs + 0.5, 1); slab(0.6, 0.3, cy + hs + 0.5, cy + hs + 0.95, 1)
    const f0 = cam([kx, cy + hs + 0.9, kz]), f1 = cam([kx, cy + hs + 1.9, kz]); poly(g, [[f0[0] - 4, f0[1]], [f0[0] + 4, f0[1]], f1], '#f0c582')
    return g.canvas
  }

  // the gallery rail we lean on
  function rail(top) {
    const g = sheet(W, H - top, scale), Yr = 848; g.translate(0, -top)
    g.fillStyle = lin(g, 0, Yr - 10, 0, 900, [0, '#0d2a32'], [1, '#050f14']); g.fillRect(0, Yr, W, H - Yr)
    g.fillStyle = lin(g, 0, Yr - 8, 0, Yr + 12, [0, '#f0c582'], [0.35, '#a9713c'], [1, '#33211a']); g.fillRect(0, Yr - 6, W, 17)
    for (let x = -40; x < W + 80; x += 132) { g.save(); g.translate(x, Yr + 11); g.fillStyle = '#7a4f29'; for (const [a, b] of [[0, 9], [16, 4], [26, 2]]) { g.fillRect(a, 0, b, 60); g.fillRect(-a - b, 0, b, 60) } g.strokeStyle = '#9a6434'; g.lineWidth = 3; for (const r of [18, 28, 38]) { g.beginPath(); g.arc(66, 48, r, PI, TAU); g.stroke() } g.fillStyle = '#c9934f'; g.beginPath(); g.arc(66, 48, 10, PI, TAU); g.fill(); g.restore() }
    return g.canvas
  }
  return { hall, kiosk, rail }
}
