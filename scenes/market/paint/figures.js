// The people. Each pose is set in three dimensions and drawn from five sides, in the concept's small rounded manner.
// They are saved as plans, not colours: how much of each pixel is coat, skirt, sleeve, linen, skin or leather, where the
// ink is, and how the form turns when lit from the left and from the right. Colour and light are added live.
import { clamp, ik, lerp, path, S, sheet, thin, tube } from './kit.js'
const { sin, cos, PI, hypot, abs, min, max } = Math
export const UPPER = 0, LOWER = 1, SLEEVE = 2, LINEN = 3, SKIN = 4, LEATHER = 5   // on bodies
export const HAT = 0, HAIR = 1, BAND = 2, BLUSH = 5                               // on heads (linen and skin as above)
export const UNIT = 22 // pixels to the head unit (a quarter of a metre)
const PURE = ['#f00', '#0f0', '#00f']
export function painter(w = 460, h = 460, px = 230, py = 380) {
  const g = [0, 1, 2].map(() => sheet(w, h)), W2 = 0.047
  const each = fn => g.forEach((q, i) => fn(q, i)), slot = (i, s) => i < 2 ? (Math.floor(s / 3) === i ? PURE[s % 3] : '#000') : '#000'
  const grey = v => { const k = Math.round(clamp(v) * 255); return `rgb(0,${k},${k})` }
  const P = {
    g, w, h, px, py,
    begin(scale = UNIT) { each(q => { q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); q.setTransform(scale, 0, 0, scale, px, py) }) },
    push(x = 0, y = 0, rot = 0, sx = 1, sy = sx) { each(q => { q.save(); q.translate(x, y); q.rotate(rot); q.scale(sx, sy) }) },
    pop() { each(q => q.restore()) },
    // A rounded, outlined form. d: how fast it turns away from the light. dim: how much darker the whole thing sits.
    solid(pl, s, { w = W2, d = 0.14, dim = 0, lit = 1 } = {}) {
      each((q, i) => { path(q, pl); if (i < 2) { q.fillStyle = slot(i, s); q.fill() } else {
        q.fillStyle = '#000'; q.fill(); q.save(); q.clip(); q.globalCompositeOperation = 'lighter'
        for (const [m, ch] of [[-1, 1], [1, 2]]) for (const [k, v] of [[1, 0.27], [1.95, 0.23], [4, 0.2 * lit]]) { const c = Math.round(v * (1 - dim) * 255); q.save(); q.translate(d * k * m, -d * k * 0.38); path(q, pl); q.fillStyle = ch === 1 ? `rgb(0,${c},0)` : `rgb(0,0,${c})`; q.fill(); q.restore() }
        q.restore() } })
      if (w) P.ink([...pl, pl[0]], w)
    },
    ink(pl, w = W2, a = 1) { each((q, i) => { q.globalAlpha = a; thin(q, pl, w, i < 2 ? '#000' : '#f00'); q.globalAlpha = 1 }) },
    dot(x, y, rx, ry = rx, a = 1) { each((q, i) => { q.globalAlpha = a; q.fillStyle = i < 2 ? '#000' : '#f00'; q.beginPath(); q.ellipse(x, y, rx, ry, 0, 0, 7); q.fill(); q.globalAlpha = 1 }) },
    line(pl, w, v, a = 0.8) { g[2].globalAlpha = a; thin(g[2], pl, w, grey(v)); g[2].globalAlpha = 1 },     // a fold: 0 dark, 1 light
    tone(pl, v, a) { g[2].globalAlpha = a; path(g[2], pl); g[2].fillStyle = grey(v); g[2].fill(); g[2].globalAlpha = 1 },
    tint(x, y, rx, ry, s, a, v = 0.5) { each((q, i) => { q.globalAlpha = a; q.fillStyle = i < 2 ? slot(i, s) : grey(v); q.beginPath(); q.ellipse(x, y, rx, ry, 0, 0, 7); q.fill(); q.globalAlpha = 1 }) },
    flat(pl, s, v = 0.5) { each((q, i) => { path(q, pl); q.fillStyle = i < 2 ? slot(i, s) : grey(v); q.fill() }) }
  }
  return P
}
// The five sides: 0 to the right, 1 half towards us, 2 facing us, 3 half away, 4 away. The other three are mirrored.
export const VIEWS = [18, 52, 90, -38, -90].map(d => d * PI / 180)
const TILT = 0.27 // we look down on them a little
const ik3 = (s, h, l1, l2, pole) => {
  let d = h.map((v, i) => v - s[i]), L = hypot(...d) || 1e-6; const m = (l1 + l2) * 0.995
  if (L > m) { h = s.map((v, i) => v + d[i] / L * m); d = d.map(v => v * m / L); L = m }
  const n = d.map(v => v / L), a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), r = Math.sqrt(max(0, l1 * l1 - a * a)), k = pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2], q = pole.map((v, i) => v - n[i] * k), ql = hypot(...q) || 1e-6
  return [s.map((v, i) => v + n[i] * a + q[i] / ql * r), h]
}
const DEFAULT = { hip: [0, -3.22, 0], lean: 0, side: 0, twist: 0, bend: 0, R: [0.1, -2.95, 0.85], L: [0.1, -2.95, -0.85], fR: [-0.08, 0, 0.34], fL: [0.14, 0, -0.34], pR: 0, pL: 0, head: 0, nod: 0, sway: 0 }
// body: M tunic and hose, W bodice and long skirt, G long gown, H the black hooded cloak women wore.
export function figure(P, body, pose, view, o = {}) {
  const p = { ...DEFAULT, ...pose }, th = VIEWS[view], ct = cos(th), st = sin(th), long = body !== 'M'
  const prj = ([x, y, z]) => [x * ct - z * st, y + TILT * (x * st + z * ct), x * st + z * ct]
  const h = p.hip, up = [sin(p.lean), -cos(p.lean) * cos(p.side), sin(p.side)], along = (b, x = 0, z = 0) => { const c = cos(p.twist), s = sin(p.twist); return [h[0] + up[0] * b + x * c + z * s, h[1] + up[1] * b, h[2] + up[2] * b + z * c - x * s] }
  const half = (a, b) => hypot(a * st, b * ct), T = (a, b) => { const c = prj(along(b)); return [c[0] + a, c[1] + a * -up[2] * 0.4 * st] }, flat = q => [q[0], q[1]]
  const bd = o.build ?? 1, fem = body === 'W' || body === 'H', be = body === 'G' ? 0.14 : 0
  const sh = half(0.86, 0.62) * bd * (fem ? 0.93 : 1), ch = half(0.84, 0.72) * bd * (fem ? 0.97 : 1) + be * 0.4, wa = half(0.7, 0.6) * bd * (fem ? 0.98 : 1) + be, hp = half(0.82, 0.74) * bd + be
  const front = PI / 2 - th, at = (w, az) => { const b = front + az; return [w * sin(b), cos(b) > -0.05] } // a place round the body at angle az from the front
  const shoe = (f, z, pitch) => { const c = cos(pitch), s = sin(pitch), q = (x, y, dz = 0) => flat(prj([f[0] + x * c + y * s, f[1] - 0.16 + y * c - x * s, f[2] + dz])), w = 0.17
    const pts = [q(-0.26, -0.14), q(0.06, -0.22), q(0.36, -0.06, z * 0.03), q(0.68, 0.08, z * 0.05), q(0.6, 0.18, w * z), q(0.1, 0.19, w), q(-0.26, 0.17, w), q(-0.26, 0.17, -w), q(0.1, 0.19, -w), q(0.6, 0.18, -w)]
    P.solid(hull(pts), LEATHER, { d: 0.06, w: 0.04 }) }
  const leg = (f, z, pitch) => { const a0 = [h[0], h[1] + 0.02, h[2] + z * 0.25], an = [f[0] - 0.02 - sin(pitch) * 0.12, f[1] - 0.24, f[2]], [k, a] = ik3(a0, an, 1.62, 1.5, [1, -0.1, z * 0.12]), A = prj(a0), K = prj(k), N = prj(a), far = (K[2] + N[2]) / 2 < 0 ? 0.24 : 0
    shoe(f, z, pitch); P.solid(tube([flat(A), flat(K), [lerp(K[0], N[0], 0.38) - 0.03 * ct, lerp(K[1], N[1], 0.38)], flat(N)], [0.88 * bd, 0.58, 0.55, 0.31], 4), LOWER, { d: 0.1, dim: far }); P.line(S([[K[0] - 0.1, K[1] + 0.1], [K[0] + 0.12, K[1] + 0.02]], false, 3), 0.05, 0.12, 0.6) }
  const out = {}
  const arm = (t, z) => {
    const s = along(1.68, 0, z * 0.6 * bd * (fem ? 0.92 : 1)), [e, w] = ik3(s, t, 1.28, 1.14, p[z > 0 ? 'poleR' : 'poleL'] || [-0.65, 0.55, z * 0.55]), A = prj(s), E = prj(e), H = prj(w), depth = (E[2] * 0.6 + H[2] * 0.6 - (A[2] * 0.2)), an = Math.atan2(H[1] - E[1], H[0] - E[0]), far = z * ct < -0.3 && E[2] < 0.1 ? 0.22 : 0
    out[z > 0 ? 'R' : 'L'] = [H[0] + cos(an) * 0.16, H[1] + sin(an) * 0.16]
    return { depth: H[2] > 0.35 ? max(depth, 0.35) : depth, draw() {
      { // the hand: a thumb on the side that faces forward and in, a palm, and the gaps between the fingers
        const f = prj([w[0] + 1, w[1], w[2]]), n = prj([w[0], w[1], w[2] - z]), sg = -((f[0] - H[0]) + 0.7 * (n[0] - H[0])) * sin(an) - 0.4 * cos(an) > 0 ? 1 : -1, q = l => l.map(([x, y]) => [x * 1.08, y * 1.08 * sg])
        P.push(H[0], H[1], an); P.solid(S(q([[-0.02, 0.05], [0.10, 0.19], [0.22, 0.31], [0.33, 0.33], [0.35, 0.25], [0.26, 0.14], [0.16, 0.02]]), true, 4), SKIN, { d: 0.04, w: 0.034, dim: far })
        P.solid(S(q([[-0.1, 0.14], [0.14, 0.17], [0.34, 0.13], [0.5, 0.07], [0.53, -0.02], [0.47, -0.11], [0.32, -0.17], [0.12, -0.18], [-0.1, -0.14]]), true, 4), SKIN, { d: 0.05, w: 0.036, dim: far })
        for (const y of [0.055, -0.03, -0.1]) P.ink(q([[0.3, y * 1.1], [0.49 - abs(y) * 0.5, y]]), 0.022, 0.55); P.pop() }
      const roll = o.roll, q = roll ? [lerp(E[0], H[0], 0.12), lerp(E[1], H[1], 0.12)] : [lerp(E[0], H[0], 0.93), lerp(E[1], H[1], 0.93)]
      if (roll) P.solid(tube([flat(E), flat(H)], [0.38, 0.25], 5), SKIN, { d: 0.07, w: 0.04, dim: far })
      const top = [A[0], A[1] - 0.12], mid = [lerp(A[0], E[0], 0.5), lerp(A[1], E[1], 0.5)], wide = body === 'G' ? 0.3 : 0
const cap = [lerp(A[0], E[0], -0.1), lerp(A[1], E[1], -0.1) - 0.05], hi = [lerp(A[0], E[0], 0.16), lerp(A[1], E[1], 0.16)], cx = (E[0] - A[0]) * (H[0] - E[0]) + (E[1] - A[1]) * (H[1] - E[1]), sharp = cx < 0.35 * hypot(E[0] - A[0], E[1] - A[1]) * hypot(H[0] - E[0], H[1] - E[1])
      if (roll) P.solid(tube([cap, hi, mid, q], [0.26, 0.6, 0.7, 0.6], 5), SLEEVE, { d: 0.11, dim: far })
      else if (sharp) { P.solid(tube([cap, hi, mid, flat(E)], [0.26, 0.62, 0.68, 0.56], 5), SLEEVE, { d: 0.11, dim: far }); P.solid(tube([flat(E), [lerp(E[0], H[0], 0.5), lerp(E[1], H[1], 0.5)], q], [0.54, 0.5 + wide * 0.6, 0.36 + wide], 5), SLEEVE, { d: 0.09, dim: far }); P.tint(E[0], E[1], 0.2, 0.2, SLEEVE, 1, 0.5 - far * 0.5) }
      else P.solid(tube([cap, hi, mid, flat(E), q], [0.26, 0.62, 0.68, 0.58 + wide * 0.5, 0.36 + wide], 5), SLEEVE, { d: 0.11, dim: far })
      if (!roll) { P.line([[E[0] - 0.2, E[1] - 0.05], [E[0] + 0.1, E[1] + 0.06]], 0.055, 0.1, 0.7); P.solid(tube([[lerp(E[0], H[0], 0.9), lerp(E[1], H[1], 0.9)], [lerp(E[0], H[0], 1.02), lerp(E[1], H[1], 1.02)]], [0.34, 0.32], 2), LINEN, { w: 0.03, d: 0.04 }) } else P.line([[q[0] - 0.22, q[1] - 0.06], [q[0] + 0.22, q[1] + 0.03]], 0.07, 0.15, 0.7)
    } }
  }
  const arms = [arm(p.R, 1), arm(p.L, -1)].sort((a, b) => a.depth - b.depth)
  for (const a of arms) if (a.depth < 0.02) a.draw()
  // skirts: a bell whose hem follows the feet and lags a little behind the hips
  const bell = (y0, w0, y1, w1, s, folds, dx = 0) => {
    const c0 = prj([h[0], h[1], h[2]]), L0 = [c0[0] - w0, c0[1] + y0], R0 = [c0[0] + w0, c0[1] + y0], L1 = [c0[0] - w1 + dx, y1], R1 = [c0[0] + w1 + dx, y1], m = 0.52, bow = 0.1
    const hem = [], n = 7; for (let i = 0; i <= n; i++) { const t = i / n; hem.push([lerp(L1[0], R1[0], t), y1 + 0.24 * sin(t * PI) + (i % 2 ? 0.05 : -0.03)]) }
    P.solid(S([[L0[0], L0[1], 1], [lerp(L0[0], L1[0], m) - bow, lerp(L0[1], L1[1], m)], [L1[0], L1[1], 1], ...hem.slice(1, -1), [R1[0], R1[1], 1], [lerp(R0[0], R1[0], m) + bow, lerp(R0[1], R1[1], m)], [R0[0], R0[1], 1]], true, 5), s, { d: 0.19 })
    for (let i = 0; i < folds; i++) { const [a, ok] = at(1, (i + 0.5) / folds * 2 * PI); if (!ok || abs(a) > 0.93) continue; const xa = c0[0] + a * w0 * 0.9, xb = c0[0] + dx + a * w1 * 0.93, yb = y1 + 0.2 * Math.sqrt(1 - a * a) - 0.04, k = i % 3 === 0 ? 0.12 : i % 3 === 1 ? 0.3 : 0.45
      P.line(S([[lerp(xa, xb, k), lerp(L0[1], yb, k)], [lerp(xa, xb, 0.65) + 0.05, lerp(L0[1], yb, 0.65)], [xb, yb]], false, 4), 0.1, 0.04, 0.8); P.line(S([[lerp(xa, xb, k + 0.1) - 0.14, lerp(L0[1], yb, k + 0.1)], [xb - 0.17, yb - 0.05]], false, 3), 0.075, 0.92, 0.55); P.line(S([[lerp(xa, xb, k + 0.15) + 0.13, lerp(L0[1], yb, k + 0.15)], [xb + 0.15, yb - 0.1]], false, 3), 0.06, 0.8, 0.35) }
    return (az, t) => { const [a, ok] = at(1, az); return [c0[0] + dx * t + a * lerp(w0, w1, t), lerp(L0[1], y1 + 0.2 * Math.sqrt(max(0, 1 - a * a)), t), ok] }
  }
  const patch = (on, az0, az1, t0, t1, s, folds = 2) => { // a panel lying on the bell: an apron, a gown's open front
    const lim = PI / 2 - front, a0 = max(az0, -PI / 2 - front + 0.04), a1 = min(az1, lim - 0.04 + 0); if (a1 - a0 < 0.25) return; const pl = [], n = 6
    for (let i = 0; i <= 4; i++) pl.push(on(a0, lerp(t0, t1, i / 4)).slice(0, 2)); for (let i = 1; i < n; i++) { const q = on(lerp(a0, a1, i / n), t1); pl.push([q[0], q[1] + (i % 2 ? 0.04 : -0.02)]) } for (let i = 4; i >= 0; i--) pl.push(on(a1, lerp(t0, t1, i / 4)).slice(0, 2))
    P.solid(pl, s, { d: 0.1 }); for (let i = 0; i < folds; i++) { const a = lerp(a0, a1, (i + 0.7) / (folds + 0.4)); P.line(S([on(a, lerp(t0, t1, 0.22)), on(a + 0.05, lerp(t0, t1, 0.6)), on(a, t1 * 0.985)].map(flat), false, 4), 0.075, 0.12, 0.6) } }
  if (p.sit) {
    const kn = prj([h[0] + 1.55, h[1] - 0.1, h[2]]), hc = prj(h), y = long ? min(0.02, 0) : kn[1] + 0.5, fx = (prj(p.fR)[0] + prj(p.fL)[0]) / 2
    if (!long) { leg(p.fL, -1, 0); leg(p.fR, 1, 0) } else { shoe(p.fL, -1, 0); shoe(p.fR, 1, 0) }
    const w = 0.72, s = body === 'W' ? LOWER : UPPER, kx = kn[0]
    P.solid(S([T(-wa, 0.35), [hc[0] - hp, hc[1] + 0.2], [hc[0] - hp * 0.8, hc[1] + 0.7], ...(long ? [[lerp(hc[0], fx, 0.6) - w - 0.2, y - 0.1, 1], [fx, y + 0.18], [fx + w + 0.2, y - 0.1, 1]] : [[kx - 0.2, y + 0.1], [kx + 0.4, y]]), [kx + 0.5 * ct + 0.6 * st, kn[1] + 0.1], [lerp(hc[0], kx, 0.6) + 0.5 * st, lerp(hc[1], kn[1], 0.6) - 0.34], T(wa, 0.35)], true, 5), s, { d: 0.16 })
    if (long) for (let i = 0; i < 4; i++) { const a = lerp(-0.5, 0.75, i / 3); P.line(S([[kx + a * 0.6 - 0.1, kn[1] + 0.3], [lerp(kx, fx, 0.6) + a * 0.8, lerp(kn[1], y, 0.6)], [fx + a, y]], false, 4), 0.09, 0.06, 0.75) }
    if (o.apron && ct + st > 0.2) P.solid(S([[hc[0] + 0.1, hc[1] - 0.25], [lerp(hc[0], kx, 0.6), lerp(hc[1], kn[1], 0.6) - 0.3], [kx + 0.3, kn[1] + 0.05], [kx + 0.36, kn[1] + 1.0], [kx - 0.3, kn[1] + 1.1], [hc[0] + 0.3, hc[1] + 0.35]], true, 4), LINEN, { d: 0.1 })
  } else if (long) {
    shoe(p.fL, -1, p.pL); shoe(p.fR, 1, p.pR)
    const a = prj(p.fR), b = prj(p.fL), mid = (a[0] + b[0]) / 2, spread = abs(a[0] - b[0]) / 2, w1 = max(1.12, spread + 0.86) * bd, y1 = -0.14 + (prj([mid * ct, 0, 0])[1]), on = bell(-0.3, wa * 1.04, y1, w1, body === 'W' ? LOWER : body === 'H' ? LOWER : UPPER, body === 'G' ? 10 : 11, mid * 0.8 + p.sway)
    if (body === 'W') { if (o.tuck) { // the overskirt, looped up at the back and sides
        const c = prj(h), a0 = at(1, 0)[0], lo = 1.15; P.solid(S([[c[0] - wa, c[1] - 0.35], [c[0] - hp * 1.2, c[1] + 0.2], [c[0] - hp * 1.12 - a0 * 0.12, c[1] + lo], [c[0] - 0.35 - a0 * 0.3, c[1] + lo + 0.32], [c[0] + 0.35 - a0 * 0.3, c[1] + lo + 0.22], [c[0] + hp * 1.12 - a0 * 0.12, c[1] + lo - 0.1], [c[0] + hp * 1.2, c[1] + 0.2], [c[0] + wa, c[1] - 0.35]], true, 5), UPPER, { d: 0.16 }); for (const q of [-0.7, -0.25, 0.25, 0.7]) P.line(S([[c[0] + q * wa, c[1] - 0.1], [c[0] + q * hp * 1.1, c[1] + 0.5], [c[0] + q * hp * 0.9 - 0.1, c[1] + lo + 0.1]], false, 4), 0.09, 0.06, 0.7) }
      patch(on, -0.78, 0.78, 0.02, 0.8, LINEN, 3); if (st < -0.3) { const c = T(0, 0.42); P.solid(S([[c[0] - 0.34, c[1] - 0.1], [c[0], c[1]], [c[0] + 0.34, c[1] - 0.14], [c[0] + 0.3, c[1] + 0.12], [c[0], c[1] + 0.04], [c[0] - 0.3, c[1] + 0.14]], true, 3), LINEN, { w: 0.03, d: 0.05 }); for (const q of [-0.08, 0.1]) P.ink([[c[0], c[1] + 0.04], [c[0] + q * 2, c[1] + 0.9]], 0.05, 0.5) } }
    if (body === 'G') patch(on, -0.16, 0.2, 0, 1.0, LINEN, 0)
    if (body === 'H') patch(on, -0.62, 0.62, 0.1, 0.8, LINEN, 2)
  } else {
    const legs = [[p.fR, 1, p.pR], [p.fL, -1, p.pL]].sort((a, b) => prj(a[0])[2] + a[1] * ct * 0.4 - prj(b[0])[2] - b[1] * ct * 0.4); for (const l of legs) leg(...l)
  }
  // the trunk
  const tr = [T(-0.24, 2.16), T(-sh * 0.86, 1.92), T(-sh, 1.62), T(-ch, 1.05), T(-wa, 0.48)], tl = tr.map(([x, y], i) => T([0.24, sh * 0.86, sh, ch, wa][i], [2.16, 1.92, 1.62, 1.05, 0.48][i])).reverse()
  if (body === 'M' && !p.sit) {
    const hc = prj(h), a = prj(p.fR), b = prj(p.fL), hem = o.hem ?? 0.95, lx = hc[0] + min(0, min(a[0], b[0]) - hc[0]) * 0.2 - hp * 1.12 + p.sway, rx = hc[0] + max(0, max(a[0], b[0]) - hc[0]) * 0.2 + hp * 1.12 + p.sway, y = hc[1] + hem
    P.solid(S([...tr, [hc[0] - hp * 0.92, hc[1] + 0.1], [lx, y - 0.04, 1], [lerp(lx, rx, 0.25), y + 0.13], [lerp(lx, rx, 0.5), y + 0.09], [lerp(lx, rx, 0.75), y + 0.14], [rx, y - 0.04, 1], [hc[0] + hp * 0.92, hc[1] + 0.1], ...tl], true, 5), UPPER, { d: 0.17 })
    for (let i = 0; i < 9; i++) { const [q, ok] = at(1, (i + 0.5) / 9 * 2 * PI); if (!ok || abs(q) > 0.92) continue; const m = (lx + rx) / 2, wx = (rx - lx) / 2; P.line(S([[hc[0] + q * wa, hc[1] - 0.3], [lerp(hc[0], m, 0.5) + q * lerp(wa, wx, 0.6), hc[1] + 0.35], [m + q * wx * 0.95, y + 0.05]], false, 4), 0.09, 0.05, 0.75); P.line([[hc[0] + q * wa * 1.05 - 0.13, hc[1]], [m + q * wx - 0.15, y]], 0.06, 0.9, 0.45) }
    if (o.apron && st > -0.3) { const m = at(1, 0)[0]; P.solid(S([T(m * wa * 0.55 - 0.5, 0.6), [hc[0] + m * hp * 0.5 - 0.62, hc[1] + 0.9], [hc[0] + m * hp * 0.5 - 0.5, hc[1] + 1.62], [hc[0] + m * hp * 0.5 + 0.5, hc[1] + 1.62], [hc[0] + m * hp * 0.5 + 0.58, hc[1] + 0.9], T(m * wa * 0.55 + 0.46, 0.6)], true, 4), LINEN, { d: 0.1 }); P.line([[hc[0] + m * 0.4, hc[1] + 0.2], [hc[0] + m * 0.4 + 0.05, hc[1] + 1.4]], 0.07, 0.15, 0.6) }
  } else P.solid(S([...tr, T(-wa * 0.98, 0.2), T(0, 0.04), T(wa * 0.98, 0.2), ...tl], true, 5), UPPER, { d: 0.16 })
  // what lies on the chest and back
  const f = at(1, 0)[0], seen = st > -0.25
  if (seen) { if (body === 'W') P.solid(S([T(f * 0.3 - 0.36, 2.16), T(f * 0.42 - 0.3, 1.7), T(f * 0.5, 1.25), T(f * 0.42 + 0.32, 1.7), T(f * 0.3 + 0.34, 2.16)], true, 4), LINEN, { d: 0.06, w: 0.04 }); P.line(S([T(f * ch * 0.6 - 0.1, 1.4), T(f * wa * 0.7, 0.75)], false, 3), 0.07, 0.1, 0.55)
    if (body === 'M') { P.ink(S([T(f * 0.1 - 0.24, 2.04), T(f * 0.3, 1.86), T(f * 0.1 + 0.22, 2.04)], false, 4), 0.04, 0.7); if (o.open) P.solid(S([T(f * 0.3 - 0.2, 2.12), T(f * 0.42, 1.2), T(f * 0.3 + 0.24, 2.12)], true, 4), LINEN, { d: 0.05, w: 0.035 }) }
    if (body === 'G') P.solid(S([T(f * 0.3 - 0.34, 2.18), T(f * 0.55 - 0.3, 1.3), T(f * wa * 0.75 - 0.18, 0.35), T(f * wa * 0.75 + 0.16, 0.35), T(f * 0.55 + 0.28, 1.3), T(f * 0.3 + 0.34, 2.18)], true, 4), LINEN, { d: 0.05, w: 0.04 }) }
  else { P.line(S([T(-0.05, 1.9), T(0.02, 1.2), T(-0.02, 0.6)], false, 4), 0.07, 0.12, 0.5); P.line(S([T(-sh * 0.7, 1.7), T(-0.2, 1.45)], false, 3), 0.06, 0.15, 0.4) }
  if (body === 'M' || body === 'G') { const a = T(-wa * 1.01, 0.5), c = T(0, 0.36), b = T(wa * 1.01, 0.5); P.solid([...S([a, c, b], false, 5), ...S([[b[0], b[1] + 0.17], [c[0], c[1] + 0.17], [a[0], a[1] + 0.17]], false, 5)], LEATHER, { d: 0.03, w: 0.035 }); const [q, ok] = at(wa, 0.9); if (ok && o.purse !== 0) { const c2 = T(q, 0.3); P.solid(S([[c2[0] - 0.18, c2[1]], [c2[0] + 0.18, c2[1]], [c2[0] + 0.25, c2[1] + 0.42], [c2[0], c2[1] + 0.56], [c2[0] - 0.25, c2[1] + 0.42]], true, 4), LEATHER, { d: 0.05, w: 0.04 }) } }
  const cloak = () => { // the huik: black cloth from the crown to the calves, open in front
    const a0 = at(1, 0)[0], c = prj(h), y1 = -1.0, w1 = 1.22 * bd, x1 = p.sway * 0.8, half_ = st > 0.2 ? 1 : 0
    const L = [T(-0.36, 2.3), T(-sh * 1.04, 1.7), [c[0] - hp * 1.24, c[1]], [c[0] - w1 + x1, y1, 1]], R = [T(0.36, 2.3), T(sh * 1.04, 1.7), [c[0] + hp * 1.24, c[1]], [c[0] + w1 + x1, y1, 1]]
    const folds = (sgn, n) => { for (let i = 0; i < n; i++) { const q = sgn * (0.35 + 0.5 * i / n); P.line(S([T(q * sh, 1.5), [c[0] + q * hp * 1.2, c[1]], [c[0] + q * w1 + x1, y1]], false, 4), 0.08, 0.95, 0.35); P.line(S([T(q * sh + 0.12, 1.4), [c[0] + q * hp * 1.2 + 0.14, c[1]], [c[0] + q * w1 + x1 + 0.12, y1]], false, 4), 0.09, 0.02, 0.7) } }
    if (!half_ && st < 0) { P.solid(S([...L, [c[0] - 0.4 + x1, y1 + 0.2], [c[0] + 0.4 + x1, y1 + 0.16], ...R.reverse()], true, 5), UPPER, { d: 0.17 }); folds(-1, 2); folds(1, 2) }
    else { const m0 = a0 * sh * 0.75, m1 = a0 * hp * 0.9; P.solid(S([...L, [c[0] + m1 - 0.36 + x1, y1 + 0.12, 1], [c[0] + m1 - 0.3, c[1]], T(m0 - 0.14, 1.7)], true, 5), UPPER, { d: 0.15 }); folds(-1, 2); P.solid(S([T(0.3, 2.28), T(sh * 1.04, 1.7), [c[0] + hp * 1.2, c[1]], [c[0] + w1 + x1, y1, 1], [c[0] + m1 + 0.3 + x1, y1 + 0.12, 1], [c[0] + m1 + 0.26, c[1]], T(m0 + 0.16, 1.7)], true, 5), UPPER, { d: 0.12 }) }
  }
  if (body === 'H') cloak()
  o.back?.(P, T)
  const n = prj(along(2.12)); if (!o.nohead) P.solid(S([[n[0] - 0.24, n[1] - 0.3], [n[0] + 0.22, n[1] - 0.3], [n[0] + 0.27, n[1] + 0.16], [n[0], n[1] + 0.26], [n[0] - 0.28, n[1] + 0.16]], true, 4), SKIN, { d: 0.05, dim: 0.3, w: 0.035 })
  for (const a of arms) if (a.depth >= 0.02) a.draw()
  out.head = [n[0] + 0.05 * ct, n[1], p.lean * 0.4 * ct + p.side * 0.5 * st + p.nod * ct]
  return out
}
function hull(p) { p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = l => { const o = []; for (const q of l) { while (o.length > 1 && c(o.at(-2), o.at(-1), q) <= 0) o.pop(); o.push(q) } o.pop(); return o }; return [...half(p), ...half([...p].reverse())] }
export { hull }

// ---- heads ----------------------------------------------------------------
// Chin near 0,0, crown at 0,-1. side: 0 three-quarter, 1 facing us, 2 profile, 3 turned away with a cheek showing, 4 from behind.
export const HATS = ['bare', 'cap', 'felt', 'straw', 'fur', 'hood', 'coif', 'tonsure', 'kettle', 'chaperon', 'kerchief', 'huik', 'braids', 'bride', 'veil']
export function head(P, hat, side, { beard = 0, old = 0, fem = 0, blind = 0 } = {}) {
  const F = side === 1, Q = side === 0, PR = side === 2, LO = side === 3, B = side === 4, dx = [0.06, 0, 0.12, 0.05, 0][side], cloth = ['hood', 'coif', 'kerchief', 'huik', 'veil'].includes(hat), so = (pl, s, o) => P.solid(S(pl, true, 5), s, { w: 0.04, d: 0.08, ...o })
  const face = [[[0.02, -0.95], [0.26, -0.9], [0.375, -0.68], [0.365, -0.52], [0.415, -0.37], [0.34, -0.15], [0.17, 0.03], [-0.04, 0.0], [-0.24, -0.2], [-0.27, -0.6], [-0.17, -0.87]], [[0, -0.95], [0.29, -0.82], [0.37, -0.5], [0.31, -0.2], [0.13, 0.04], [-0.13, 0.04], [-0.31, -0.2], [-0.37, -0.5], [-0.29, -0.82]],
    [[0.06, -0.96], [0.27, -0.9], [0.35, -0.68], [0.33, -0.55], [0.485, -0.37], [0.37, -0.3], [0.385, -0.2], [0.33, -0.13], [0.34, -0.02], [0.2, 0.05], [-0.02, -0.05], [-0.12, -0.3], [-0.1, -0.7]], [[0.2, -0.9], [0.36, -0.7], [0.35, -0.48], [0.41, -0.37], [0.35, -0.26], [0.31, -0.06], [0.16, 0.0], [0.06, -0.3], [0.08, -0.7]]][side]
  // the mass behind: hair, or the cloth itself
  const back = (s, k = 1, y = 0) => so([[0, -1.09], [0.34 * k, -1.0], [0.5 * k, -0.68], [0.46 * k, -0.28], [0.3 * k, -0.04 + y], [-0.3 * k, -0.04 + y], [-0.48 * k, -0.28], [-0.52 * k, -0.68], [-0.36 * k, -1.0]].map(([x, q]) => [x - dx * 0.9, q]), s, { d: 0.1 })
  const hairs = (x0, x1, y0, y1, n) => { for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n); P.line(S([[x * 0.5, y0], [x, lerp(y0, y1, 0.5)], [x * 0.96, y1]], false, 3), 0.035, i % 2 ? 0.95 : 0.05, 0.55) } }
  if (hat === 'hood') { so([[0, -1.17], [0.38, -1.04], [0.56, -0.68], [0.52, -0.2], [0.74, 0.34], [0.4, 0.6], [-0.1, 0.64], [-0.6, 0.52], [-0.74, 0.2], [-0.56, -0.2], [-0.6, -0.7], [-0.42, -1.04]].map(([x, y]) => [x - dx * 0.6, y]), HAT, { d: 0.12 }); so([[-0.5, -0.98], [-0.86, -0.7], [-0.98, -0.1], [-0.84, 0.0], [-0.68, -0.4], [-0.5, -0.6]].map(([x, y]) => F ? [x * 0.9, y] : B ? [x * 0.3 + 0.1, y] : [x, y]), HAT, { d: 0.06 }); P.line(S([[-0.5, 0.05], [0, 0.3], [0.5, 0.1]], false, 4), 0.07, 0.08, 0.6); P.line(S([[-0.44, 0.28], [0, 0.46], [0.5, 0.3]], false, 4), 0.06, 0.9, 0.4) }
  else if (hat === 'kerchief' || hat === 'veil') { const v = hat === 'veil' ? 0.3 : 0; so([[0, -1.12], [0.36, -1.02], [0.53, -0.7], [0.5, -0.26], [0.44, 0.1], [0.3, 0.3], [-0.2, 0.34 + v], [-0.62, 0.24 + v], [-0.56, -0.2], [-0.56, -0.7], [-0.38, -1.03]].map(([x, y]) => [x - dx * 0.8, y]), LINEN, { d: 0.11 }); P.line(S([[-0.1, -1.04], [-0.4, -0.68], [-0.44, 0.1]], false, 4), 0.045, 0.1, 0.6); P.line(S([[-0.3, -0.98], [-0.5, -0.5], [-0.54, 0.05]], false, 4), 0.04, 0.12, 0.5); if (B || LO) { P.line(S([[0, -1.0], [0.05, -0.4], [0, 0.2]], false, 4), 0.045, 0.1, 0.6); P.line(S([[0.25, -0.9], [0.28, -0.4], [0.2, 0.15]], false, 4), 0.04, 0.12, 0.5) } }
  else if (hat === 'huik') { so([[0, -1.16], [0.4, -1.08], [0.58, -0.75], [0.56, -0.2], [0.5, 0.28], [0, 0.4], [-0.54, 0.3], [-0.6, -0.2], [-0.6, -0.74], [-0.4, -1.07]].map(([x, y]) => [x - dx * 0.7, y]), HAT, { d: 0.12 }); if (Q || PR || F) so([[0.03, -0.98], [0.3, -0.86], [0.42, -0.5], [0.36, -0.1], [0.1, 0.12], [-0.2, 0.02], [-0.32, -0.4], [-0.22, -0.85]].map(([x, y]) => [x + dx * 0.2, y]), LINEN, { w: 0.03, d: 0.05 }) }
  else if (hat === 'coif') { back(LINEN, 0.98); P.line(S([[-0.1, -1.0], [-0.34, -0.7], [-0.3, -0.25]], false, 4), 0.04, 0.12, 0.6) }
  else if (hat === 'tonsure') { back(HAIR, 0.98); hairs(-0.46, 0.44, -0.7, -0.1, 8) }
  else if (hat === 'braids') { back(HAIR, 0.94); hairs(-0.44, 0.42, -1.0, -0.2, 9); for (const m of B || LO ? [-1, 1] : F ? [-1, 1] : [-1]) for (let i = 0; i < 5; i++) so([[-0.13, -0.09], [0.1, -0.1], [0.12, 0.07], [-0.08, 0.12]].map(([x, y]) => [m * (0.36 + 0.02 * i) + x - dx, -0.12 + i * 0.17 + y]), HAIR, { d: 0.03, w: 0.03 }) }
  else if (hat === 'bride') { so([[0, -1.08], [0.32, -0.98], [0.46, -0.6], [0.44, -0.1], [0.5, 0.5], [0.3, 1.1], [-0.3, 1.2], [-0.62, 1.0], [-0.58, 0.2], [-0.52, -0.6], [-0.36, -0.98]].map(([x, y]) => [x - dx * 1.2, y]), HAIR, { d: 0.1 }); hairs(-0.6, 0.4, -0.9, 1.0, 12) }
  else { back(HAIR, 1, beard ? 0.02 : 0); hairs(-0.48, 0.44, -1.0, -0.12, 10) }
  if (!B) {
    P.solid(S(face, true, 5), SKIN, { d: 0.085, w: 0.036 })
    const eye = (x, y, s) => { P.tint(x, y, 0.075 * s, 0.045, LINEN, 0.85, 0.75); P.dot(x + (Q || PR ? 0.018 : 0), y + 0.004, 0.036, 0.042); P.ink(S([[x - 0.09 * s, y - 0.012], [x, y - 0.062], [x + 0.09 * s, y - 0.01]], false, 4), 0.036); P.ink(S([[x - 0.1 * s, y - 0.13], [x, y - 0.165], [x + 0.105 * s, y - 0.125]], false, 4), 0.035 + 0.02 * !fem, 0.62); P.line([[x - 0.05, y + 0.07], [x + 0.06 * s, y + 0.065]], 0.03, 0.12, old ? 0.7 : 0.3) }
    if (Q) { P.tint(0.04, -0.29, 0.13, 0.1, BLUSH, 0.38); P.tint(0.33, -0.3, 0.06, 0.08, BLUSH, 0.3); if (!blind) { eye(0.07, -0.53, 1); eye(0.292, -0.535, 0.62) } P.line(S([[0.2, -0.6], [0.225, -0.48], [0.205, -0.36]], false, 4), 0.05, 0.95, 0.5); P.line(S([[0.24, -0.58], [0.3, -0.38], [0.235, -0.315]], false, 4), 0.045, 0.04, 0.85); P.tint(0.26, -0.36, 0.05, 0.045, BLUSH, 0.35)
      P.tint(0.2, -0.17, 0.085, 0.035, BLUSH, 0.8, 0.35); P.ink(S([[0.105, -0.185], [0.2, -0.175], [0.285, -0.19]], false, 4), 0.03, 0.75); P.line([[0.15, -0.09], [0.25, -0.095]], 0.04, 0.15, 0.4) }
    if (F) { for (const m of [-1, 1]) { P.tint(m * 0.2, -0.3, 0.1, 0.085, BLUSH, 0.36); if (!blind) eye(m * 0.15, -0.53, 0.92) } P.line([[-0.02, -0.55], [-0.02, -0.36]], 0.05, 0.95, 0.45); P.line(S([[0.045, -0.56], [0.06, -0.38], [0.0, -0.325], [-0.045, -0.34]], false, 4), 0.042, 0.05, 0.75); P.tint(0, -0.355, 0.05, 0.04, BLUSH, 0.35); P.tint(0, -0.17, 0.09, 0.035, BLUSH, 0.8, 0.35); P.ink(S([[-0.1, -0.185], [0, -0.175], [0.1, -0.185]], false, 4), 0.03, 0.75); P.line([[-0.05, -0.085], [0.05, -0.085]], 0.04, 0.15, 0.4) }
    if (PR) { P.tint(0.1, -0.29, 0.12, 0.1, BLUSH, 0.38); if (!blind) eye(0.215, -0.55, 0.8); P.tint(0.43, -0.37, 0.05, 0.045, BLUSH, 0.35); P.line(S([[0.4, -0.31], [0.34, -0.33]], false, 3), 0.04, 0.05, 0.7); P.tint(0.33, -0.19, 0.06, 0.035, BLUSH, 0.8, 0.35); P.ink([[0.24, -0.185], [0.37, -0.2]], 0.03, 0.75); if (!cloth && hat !== 'braids') { so([[-0.12, -0.55], [-0.04, -0.58], [-0.02, -0.46], [-0.08, -0.34], [-0.13, -0.42]], SKIN, { w: 0.03, d: 0.03 }) } }
    if (LO) P.tint(0.26, -0.34, 0.07, 0.09, BLUSH, 0.35)
    if (old && !LO) { const c = F ? 0 : 0.1; for (const q of [[[c - 0.12, -0.78], [c + 0.14, -0.79]], [[c - 0.08, -0.85], [c + 0.1, -0.855]], [[c - 0.13, -0.32], [c - 0.1, -0.18]], [[c + 0.22, -0.3], [c + 0.2, -0.18]]]) P.line(q, 0.028, 0.05, 0.55) }
    if (beard) { const b = { 0: [[-0.26, -0.42], [-0.12, -0.24], [0.06, -0.235], [0.12, -0.25], [0.3, -0.255], [0.38, -0.24], [0.41, 0.02], [0.24, 0.34], [0.02, 0.32], [-0.18, 0.1]], 1: [[-0.34, -0.42], [-0.2, -0.24], [0, -0.26], [0.2, -0.24], [0.34, -0.42], [0.32, 0.02], [0.14, 0.34], [-0.14, 0.34], [-0.32, 0.02]], 2: [[-0.08, -0.45], [0.06, -0.25], [0.24, -0.24], [0.4, -0.25], [0.46, 0.02], [0.32, 0.3], [0.1, 0.28], [-0.08, 0.04]], 3: [[0.12, -0.3], [0.34, -0.26], [0.38, 0.02], [0.22, 0.2], [0.08, 0.0]] }[side]; so(b, HAIR, { d: 0.06 }); const c = [0.12, 0, 0.22, 0.24][side]; for (let i = -3; i < 4; i++) P.line(S([[c + i * 0.06, -0.18], [c + i * 0.065, 0.05], [c + i * 0.035, 0.24]], false, 3), 0.03, i % 2 ? 0.95 : 0.05, 0.5); if (!LO) { const m = [0.2, 0, 0.33][side]; P.tint(m, -0.165, 0.08, 0.03, BLUSH, 0.9, 0.35); P.ink([[m - 0.09, -0.18], [m + 0.08, -0.18]], 0.03, 0.8) } }
  }
  // what frames the face from in front, then the hat
  const fringe = () => { if (B) return; const q = Q ? [[0.04, -1.08], [0.31, -0.95], [0.36, -0.76], [0.14, -0.78], [-0.08, -0.66], [-0.13, -0.3], [-0.24, -0.12], [-0.46, -0.2], [-0.5, -0.7], [-0.3, -1.02]] : F ? [[0, -1.08], [0.34, -0.98], [0.47, -0.6], [0.42, -0.2], [0.33, -0.26], [0.31, -0.66], [0, -0.76], [-0.31, -0.66], [-0.33, -0.26], [-0.42, -0.2], [-0.47, -0.6], [-0.34, -0.98]] : PR ? [[0.08, -1.08], [0.32, -0.95], [0.33, -0.76], [0.1, -0.76], [-0.01, -0.6], [-0.14, -0.22], [-0.34, -0.08], [-0.54, -0.3], [-0.54, -0.72], [-0.32, -1.02]] : [[0.1, -1.08], [0.34, -0.94], [0.36, -0.76], [0.18, -0.7], [0.12, -0.3], [0.08, -0.04], [-0.3, 0.0], [-0.52, -0.3], [-0.54, -0.72], [-0.32, -1.02]]
    so(q, HAIR, { d: 0.08 }); hairs(Q ? -0.48 : F ? -0.4 : -0.5, Q ? 0.1 : F ? 0.4 : 0.05, -1.02, -0.72, 7) }
  const c = -dx * 0.5
  if (['bare', 'cap', 'felt', 'straw', 'fur', 'kettle', 'chaperon'].includes(hat)) fringe()
  if (hat === 'tonsure') { so(B || LO ? [[-0.26, -1.02], [0, -1.08], [0.24, -1.0], [0.2, -0.82], [-0.04, -0.76], [-0.26, -0.84]] : [[-0.36, -0.98], [-0.05, -1.09], [0.27, -0.99], [0.33, -0.86], [0, -0.9], [-0.34, -0.86]], SKIN, { d: 0.05, w: 0.03 }); if (!B) so([[0.35, -0.82], [0.2, -0.88], [-0.06, -0.86], [-0.34, -0.84], [-0.38, -0.72], [-0.1, -0.76], [0.2, -0.78], [0.36, -0.72]].map(([x, y]) => F ? [x * 1.02 - 0.0, y] : [x, y]), HAIR, { d: 0.03, w: 0.03 }) }
  if (hat === 'cap') { so([[-0.64, -0.76], [-0.6, -1.0], [-0.14, -1.19], [0.42, -1.08], [0.62, -0.86], [0.26, -0.75], [-0.28, -0.72]].map(([x, y]) => [x + c, y]), HAT, { d: 0.09 }); P.line(S([[-0.5, -0.86], [0, -0.83], [0.5, -0.9]], false, 4), 0.05, 0.06, 0.6); P.line(S([[-0.34, -1.04], [0, -1.1], [0.3, -1.04]], false, 4), 0.05, 0.95, 0.35) }
  if (hat === 'felt') { so([[-0.44, -0.8], [-0.4, -1.24], [-0.1, -1.42], [0.22, -1.32], [0.38, -1.0], [0.4, -0.82]].map(([x, y]) => [x + c, y]), HAT, { d: 0.1 }); so([[-0.76, -0.7], [-0.44, -0.9], [0.3, -0.92], [0.7, -0.77], [0.24, -0.71]].map(([x, y]) => [x + c, y]), HAT, { d: 0.05 }); P.line(S([[-0.4, -0.93], [0, -0.97], [0.36, -0.94]], false, 4), 0.07, 0.04, 0.8) }
  if (hat === 'straw') { so([[-0.42, -0.82], [-0.35, -1.2], [0, -1.32], [0.32, -1.18], [0.38, -0.84]].map(([x, y]) => [x + c, y]), HAT, { d: 0.08 }); so([[-1.0, -0.63], [-0.52, -0.9], [0.32, -0.94], [0.92, -0.72], [0.3, -0.72], [-0.3, -0.64]].map(([x, y]) => [x + c, y]), HAT, { d: 0.05 }); for (let i = -4; i < 5; i++) P.line([[i * 0.08 + c, -1.26 + abs(i) * 0.03], [i * 0.17 + c, -0.8]], 0.03, i % 2 ? 0.05 : 0.95, 0.4); P.ink(S([[-0.4 + c, -0.93], [0 + c, -0.99], [0.36 + c, -0.96]], false, 4), 0.08, 0.6) }
  if (hat === 'fur') { so([[-0.56, -0.68], [-0.54, -1.08], [-0.05, -1.26], [0.42, -1.1], [0.48, -0.74], [0, -0.75]].map(([x, y]) => [x + c, y]), HAT, { d: 0.1 }); for (let i = 0; i < 16; i++) { const x = c - 0.46 + (i * 0.618 % 1) * 0.86, y = -1.14 + (i * 0.381 % 1) * 0.36; P.line([[x, y], [x - 0.04, y + 0.09]], 0.035, i % 2 ? 0.95 : 0.05, 0.5) } }
  if (hat === 'kettle') { so([[-0.4, -0.84], [-0.35, -1.2], [0, -1.35], [0.32, -1.2], [0.37, -0.86]].map(([x, y]) => [x + c, y]), HAT, { d: 0.13 }); so([[-0.7, -0.66], [-0.42, -0.88], [0.32, -0.9], [0.64, -0.71], [0, -0.69]].map(([x, y]) => [x + c, y]), HAT, { d: 0.05 }); P.line(S([[-0.18 + c, -1.22], [-0.24 + c, -0.95]], false, 3), 0.06, 1, 0.8) }
  if (hat === 'chaperon') { so([[-0.58, -0.72], [-0.6, -0.98], [-0.1, -1.1], [0.46, -1.0], [0.5, -0.78], [0, -0.74]].map(([x, y]) => [x + c, y]), HAT, { d: 0.09 }); so([[-0.4, -1.0], [-0.32, -1.34], [0.06, -1.46], [0.42, -1.3], [0.52, -1.02], [0.8, -0.86], [0.72, -0.66], [0.42, -0.94]].map(([x, y]) => [(B ? -x : x) + c, y]), HAT, { d: 0.07 }); so([[-0.5, -0.86], [-0.72, -0.5], [-0.74, 0.3], [-0.54, 0.34], [-0.5, -0.3], [-0.34, -0.74]].map(([x, y]) => [x + c, y]), HAT, { d: 0.05 }) }
  if (hat === 'coif' && !B) { so(F ? [[0, -1.08], [0.36, -0.94], [0.45, -0.6], [0.36, -0.12], [0.3, -0.3], [0.3, -0.7], [0, -0.82], [-0.3, -0.7], [-0.3, -0.3], [-0.36, -0.12], [-0.45, -0.6], [-0.36, -0.94]] : [[0.06, -1.08], [0.32, -0.93], [0.24, -0.86], [0.02, -0.78], [-0.13, -0.6], [-0.16, -0.14], [-0.34, -0.1], [-0.5, -0.36], [-0.5, -0.8], [-0.28, -1.05]].map(([x, y]) => [x + (LO ? 0.16 : PR ? 0.05 : 0), y]), LINEN, { d: 0.07 }); if (!LO) P.line(S([[F ? -0.34 : -0.16, -0.14], [F ? -0.12 : 0.04, 0.05], [F ? 0.0 : 0.16, 0.06]], false, 4), 0.05, 0.85, 0.9) }
  if ((hat === 'kerchief' || hat === 'veil') && !B) { so(F ? [[0, -1.12], [0.38, -0.98], [0.5, -0.6], [0.4, -0.1], [0.24, 0.2], [0.26, -0.02], [0.33, -0.34], [0.28, -0.74], [0, -0.86], [-0.28, -0.74], [-0.33, -0.34], [-0.26, -0.02], [-0.24, 0.2], [-0.4, -0.1], [-0.5, -0.6], [-0.38, -0.98]] : [[0.1, -1.12], [0.36, -0.95], [0.3, -0.84], [0.06, -0.82], [-0.14, -0.66], [-0.22, -0.3], [-0.1, 0.0], [0.16, 0.08], [0.32, 0.18], [-0.1, 0.32], [-0.5, 0.18], [-0.52, -0.4], [-0.5, -0.82], [-0.26, -1.08]].map(([x, y]) => [x + (LO ? 0.17 : PR ? 0.06 : 0), y]), LINEN, { d: 0.07 }); if (!LO) P.line(S([[F ? -0.4 : -0.05, -1.0], [F ? -0.42 : -0.34, -0.66], [F ? -0.34 : -0.34, -0.05]], false, 4), 0.04, 0.1, 0.6) }
  if (hat === 'huik' && !B) so(F ? [[0, -1.18], [0.42, -1.04], [0.6, -0.6], [0.52, 0.1], [0.42, -0.2], [0.38, -0.74], [0, -0.94], [-0.38, -0.74], [-0.42, -0.2], [-0.52, 0.1], [-0.6, -0.6], [-0.42, -1.04]] : [[0.62, -1.0], [0.24, -1.18], [-0.26, -1.14], [-0.6, -0.74], [-0.64, -0.1], [-0.34, 0.34], [-0.2, -0.1], [-0.18, -0.62], [0.08, -0.88]].map(([x, y]) => [x + (LO ? 0.18 : 0), y]), HAT, { d: 0.09 })
  if (hat === 'hood' && !B) so(F ? [[0, -1.16], [0.4, -1.0], [0.52, -0.6], [0.44, 0.0], [0.2, 0.22], [0.3, -0.06], [0.36, -0.44], [0.27, -0.8], [0, -0.92], [-0.27, -0.8], [-0.36, -0.44], [-0.3, -0.06], [-0.2, 0.22], [-0.44, 0.0], [-0.52, -0.6], [-0.4, -1.0]] : [[0.36, -0.94], [0.12, -1.16], [-0.26, -1.12], [-0.54, -0.76], [-0.52, -0.2], [-0.3, 0.24], [0.2, 0.3], [0.32, 0.12], [0.06, 0.06], [-0.18, -0.26], [-0.13, -0.7], [0.1, -0.9]].map(([x, y]) => [x + (LO ? 0.18 : PR ? 0.05 : 0), y]), HAT, { d: 0.08 })
  if (hat === 'bride') { P.solid(S([[-0.46 + c, -0.8], [-0.4 + c, -1.0], [0.0 + c, -1.06], [0.36 + c, -0.96], [0.4 + c, -0.8], [0 + c, -0.88]], true, 4), BAND, { d: 0.05, w: 0.035 }); for (const q of [-0.34, -0.1, 0.14, 0.32]) so([[q + c - 0.07, -0.98], [q + c, -1.24, 1], [q + c + 0.07, -0.98]], BAND, { d: 0.03, w: 0.03 }) }
  if (blind) P.solid(S([[-0.36, -0.66], [0.1, -0.62], [0.42, -0.66], [0.4, -0.42], [0.1, -0.4], [-0.38, -0.44]], true, 4), LINEN, { d: 0.05, w: 0.035 })
}
