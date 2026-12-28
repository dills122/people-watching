// The concept picture's own brushes, kept as they were, wrapped so the bake can point them at any canvas.
import { W, H } from './place.js'
export const INK = '#1e1a25', CREAM = '#f6e8cb', BUTTER = '#f7d27a', MUST = '#e9a93a', TANG = '#e8853a', HOT = '#e2432b', PINK = '#ee9c86', TURQ = '#7fb8ab', SEA = '#a7c39a', TEAL = '#2b5d68', DEEP = '#1d3a46', PLUM = '#4b2a3a', OLIVE = '#a59a45', BRICK = '#7c3a37', WHITE = '#fbf3e0', SKY = '#8fbdb4', BLUE = '#4f8794'
export const SK = ['#f3bb93', '#e8a475', '#cf8355', '#9c5b3a', '#6f412f', '#f6c7a4']
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export function lattice(seed) { const p = new Float32Array(65536), r = rng(seed); for (let i = 0; i < 65536; i++) p[i] = r() * 2 - 1; return p }
export function noise2(seed) {
  const p = lattice(seed), at = (x, y) => p[(x & 255) + (y & 255) * 256], s = t => t * t * (3 - 2 * t)
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j); return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v) }
}
export const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
export const mixc = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(t))).toString(16).padStart(2, '0')).join('') }

export const TS = 1024 // one brush tile covers 512 picture units, as in the concept
let masks
export function brushMasks() {
  if (masks) return masks
  const lat = new Float32Array(65536); { const q = rng(77); for (let i = 0; i < 65536; i++) lat[i] = q() * 2 - 1 }
  const pn = (x, y, px, py, o = 0) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = t => t * t * (3 - 2 * t), a = (m, n) => lat[(((m % px) + px) % px + o * 37 & 255) + ((((n % py) + py) % py + o * 91 & 255) << 8)]; return lerp(lerp(a(i, j), a(i + 1, j), s(u)), lerp(a(i, j + 1), a(i + 1, j + 1), s(u)), s(v)) }
  masks = {}
  for (const kind of ['streak', 'scum', 'fine']) {
    const m = new Uint8ClampedArray(TS * TS)
    for (let b = 0, i = 0; b < TS; b++) for (let a = 0; a < TS; a++, i++) { const x = a * .75, y = b * .75; m[i] = 255 * (kind === 'streak' ? smooth(-.02, .3, pn(x / 128, y / 3, 6, 256, 1) * .6 + pn(x / 48, y / 6, 16, 128, 2) * .4 + pn(x / 12, y / 3, 64, 256, 3) * .3) : kind === 'scum' ? smooth(.02, .34, pn(x / 48, y / 48, 16, 16, 4) * .55 + pn(x / 12, y / 12, 64, 64, 5) * .35 + pn(x / 3, y / 3, 256, 256, 6) * .35) : smooth(.1, .5, pn(x / 3, y / 3, 256, 256, 7) * .7 + pn(x / 24, y / 24, 32, 32, 8) * .5)) }
    masks[kind] = m
  }
  return masks
}

export function artist(S15) {
  let R = rng(1962), G
  const rr = (a, b) => a + (b - a) * R(), pick = a => a[Math.floor(R() * a.length)], chance = p => R() < p, D = Math.PI / 180
  const layer = () => { const c = document.createElement('canvas'); c.width = W * S15; c.height = H * S15; const g = c.getContext('2d'); g.scale(S15, S15); return g }
  const tiles = new Map()
  const tile = (kind, col) => { const k = kind + col; if (tiles.has(k)) return tiles.get(k); const c = document.createElement('canvas'); c.width = c.height = TS; const g = c.getContext('2d'), im = g.createImageData(TS, TS), [r, gr, b] = hex(col), m = brushMasks()[kind]; for (let i = 0; i < TS * TS; i++) { im.data[i * 4] = r; im.data[i * 4 + 1] = gr; im.data[i * 4 + 2] = b; im.data[i * 4 + 3] = m[i] } g.putImageData(im, 0, 0); tiles.set(k, c); if (tiles.size > 40) tiles.delete(tiles.keys().next().value); return c }
const flat = p => { const q = new Path2D(); p.forEach((v, i) => i ? q.lineTo(v[0], v[1]) : q.moveTo(v[0], v[1])); q.closePath(); return q }
function blob(p, k = 1) { const q = new Path2D(), n = p.length; q.moveTo(p[0][0], p[0][1]); for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n]; q.bezierCurveTo(b[0] + (c[0] - a[0]) * k / 6, b[1] + (c[1] - a[1]) * k / 6, c[0] - (d[0] - b[0]) * k / 6, c[1] - (d[1] - b[1]) * k / 6, c[0], c[1]) } q.closePath(); return q }
const oval = (x, y, a, b = a, t = 0) => { const q = new Path2D(); q.ellipse(x, y, a, b, t, 0, 7); return q }
const box = (x, y, w, h, j = .8) => flat([[x + rr(-j, j), y + rr(-j, j)], [x + w + rr(-j, j), y + rr(-j, j)], [x + w + rr(-j, j), y + h + rr(-j, j)], [x + rr(-j, j), y + h + rr(-j, j)]])
function sides(p, w) {
  const c = []; if (p.length === 2) p = [p[0], [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], p[1]], w = [w[0], (w[0] + w[1]) / 2, w[1]]
  for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], d = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < 6; k++) { const t = k / 6, t2 = t * t, t3 = t2 * t, f = m => .5 * (2 * b[m] + (d[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * d[m] - e[m]) * t2 + (3 * b[m] - a[m] - 3 * d[m] + e[m]) * t3); c.push([f(0), f(1), lerp(w[i], w[i + 1], t)]) } }
  const z = p.length - 1; c.push([p[z][0], p[z][1], w[z]]); const l = [], r = []
  c.forEach((v, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / m * v[2] / 2, ny = (b[0] - a[0]) / m * v[2] / 2; l.push([v[0] + nx, v[1] + ny]); r.push([v[0] - nx, v[1] - ny]) })
  return { l, r, path: flat(l.concat(r.slice().reverse())) }
}
const OX = 1.1, OY = .8                                            // how far the colour plate has slipped
function col(path, c, al = 1) { G.save(); G.translate(OX + rr(-.4, .4), OY + rr(-.4, .4)); G.globalAlpha = al; G.fillStyle = c; G.fill(path); G.restore() }
function tex(path, kind, c, al = .5, ang = 0, sc = 1) { G.save(); G.clip(path); G.globalAlpha = al; const p = G.createPattern(tile(kind, c), 'repeat'); p.setTransform(new DOMMatrix().rotate(ang).scale(sc / S15, sc / S15).translate(rr(0, TS), rr(0, TS))); G.fillStyle = p; G.fillRect(-50, -50, W + 100, H + 100); G.restore() }
// an ink line that swells and thins with the hand
function ln(p, w = 1.25, c = INK, al = 1) { if (p.length < 2) return; const n = p.length, ws = p.map((_, i) => w * (i === 0 ? .55 : i === n - 1 ? .35 : rr(.85, 1.2))), s = sides(p, ws); G.save(); G.globalAlpha = al; G.fillStyle = c; G.fill(s.path); G.restore() }
const rule = (x0, y0, x1, y1, w = 1.25, c = INK, al = 1) => ln([[x0, y0], [lerp(x0, x1, .5) + rr(-.5, .5), lerp(y0, y1, .5) + rr(-.5, .5)], [x1, y1]], w, c, al)
const frame = (x, y, w, h, t = 1.2, c = INK) => { rule(x - 1, y, x + w + 1, y, t, c); rule(x + w, y - 1, x + w, y + h, t, c); rule(x + w, y + h, x, y + h, t, c); rule(x, y + h, x, y, t, c) }
const slab = (x, y, w, h, c, t = 1.1) => { col(box(x, y, w, h, .5), c); if (t) { rule(x, y, x + w, y, t); rule(x + w, y, x + w, y + h, t * .8); if (h > 3) rule(x, y + h, x + w, y + h, t * .8); rule(x, y, x, y + h, t * .8) } }
const dots = c => (q, S) => { G.save(); G.clip(q); G.fillStyle = c; for (let y = 0; y < H; y += 5) for (let x = (y / 5 & 1) * 3; x < W; x += 6) if (G.isPointInPath(q, x * S15, y * S15)) G.fill(oval(x, y, .9)); G.restore() }
const stripes = (c, a = 0, g = 5, w = 1.6) => q => { G.save(); G.clip(q); G.translate(800, 450); G.rotate(a * D); G.fillStyle = c; for (let x = -1100; x < 1100; x += g) G.fillRect(x, -1100, w, 2200); G.restore() }
const check = c => q => { stripes(c, 0, 6, 2)(q); G.globalAlpha = .6; stripes(c, 90, 6, 2)(q); G.globalAlpha = 1 }
function pigeon(x, y, s, d, fly) {
  const q = (u, w) => [x + d * u * s, y + w * s], c = pick(['#d9d3cf', '#8d9aa6', '#6c7a88', WHITE])
  if (fly) { const w1 = blob([q(-.1, 0), q(-.55, -.75), q(-1.15, -1.0), q(-.75, -.45), q(.2, .05)], .7), w2 = blob([q(.0, 0), q(.05, -.8), q(.5, -1.25), q(.5, -.55), q(.35, .05)], .7), bd = blob([q(-1.0, .22), q(-.4, -.02), q(.4, -.08), q(.72, -.2), q(.86, -.1), q(.6, .14), q(.1, .28), q(-.5, .2)], .8); col(w1, mixc(c, INK, .3)); ln([q(-.1, 0), q(-.55, -.75), q(-1.15, -1.0), q(-.75, -.45), q(-.2, .05)], .9); col(bd, c); ln([q(-1.0, .22), q(-.4, -.02), q(.4, -.08), q(.72, -.2), q(.86, -.1), q(.6, .14), q(.1, .28), q(-1, .22)], .9); col(w2, c); ln([q(.0, 0), q(.05, -.8), q(.5, -1.25), q(.5, -.55), q(.35, .05)], .9); return }
  col(blob([q(-.9, -.1), q(-.3, -.55), q(.25, -.62), q(.35, -.95), q(.62, -.9), q(.6, -.45), q(.3, -.1), q(-.3, -.02)], .85), c); ln([q(-.9, -.1), q(-.3, -.55), q(.25, -.62), q(.35, -.95), q(.62, -.9), q(.6, -.45), q(.3, -.1)], .9); ln([q(-.6, -.2), q(.1, -.4)], .9); G.fillStyle = INK; G.fill(oval(...q(.48, -.8), .7)); rule(...q(0, -.05), ...q(0, .12), .9, HOT)
}
const lampGlow = (x, y, w0, w1, h, c = WHITE, al = .5) => { const q = flat([[x - w0, y], [x + w0, y], [x + w1, y + h], [x - w1, y + h]]); col(q, c, al) }
const pendant = (x, y0, y1, c = HOT, s = 1) => { rule(x, y0, x, y1, 1); col(flat([[x - 4 * s, y1], [x + 4 * s, y1], [x + 15 * s, y1 + 11 * s], [x - 15 * s, y1 + 11 * s]]), c); ln([[x - 15 * s, y1 + 11 * s], [x - 4 * s, y1], [x + 4 * s, y1], [x + 15 * s, y1 + 11 * s], [x - 15 * s, y1 + 11 * s]], 1.1); col(oval(x, y1 + 12 * s, 4 * s), WHITE) }
const floorLamp = (x, y, h, c = BUTTER) => { rule(x, y, x, y - h, 1.8); col(flat([[x - 7, y - h - 14], [x + 7, y - h - 14], [x + 14, y - h + 2], [x - 14, y - h + 2]]), c); ln([[x - 14, y - h + 2], [x - 7, y - h - 14], [x + 7, y - h - 14], [x + 14, y - h + 2], [x - 14, y - h + 2]], 1.1) }
const picture = (x, y, w, h, f) => { slab(x, y, w, h, CREAM, 1.2); G.save(); G.clip(box(x + 2, y + 2, w - 4, h - 4, 0)); f ? f(x, y, w, h) : (col(oval(x + w * .4, y + h * .45, w * .22), pick([HOT, MUST, TEAL])), col(flat([[x, y + h], [x + w * .6, y + h * .5], [x + w, y + h]]), pick([TEAL, OLIVE, PLUM]))); G.restore() }
const plant = (x, y, s = 1, c = '#4f7a52', pot = '#b5583c') => { for (let i = 0; i < 7; i++) { const a = -Math.PI * (.12 + .76 * i / 6), l = rr(10, 17) * s, e = [x + Math.cos(a) * l, y - 7 * s + Math.sin(a) * l], m = [x + Math.cos(a) * l * .5, y - 7 * s + Math.sin(a) * l * .6], q = sides([[x, y - 7 * s], m, e], [1.2, 5 * s, .6]); col(q.path, i % 2 ? c : mixc(c, BUTTER, .25)); ln([[x, y - 7 * s], m, e], .7) } col(flat([[x - 6 * s, y - 9 * s], [x + 6 * s, y - 9 * s], [x + 4.4 * s, y], [x - 4.4 * s, y]]), pot); ln([[x - 6 * s, y - 9 * s], [x - 4.4 * s, y], [x + 4.4 * s, y], [x + 6 * s, y - 9 * s], [x - 6 * s, y - 9 * s]], 1) }
const flowers = (x, y, s = 1, c = HOT) => { for (let i = 0; i < 9; i++) { const u = rr(-9, 9) * s, v = rr(-22, -10) * s; ln([[x, y - 6 * s], [x + u * .6, y + v * .7], [x + u, y + v]], .9, '#355a42'); col(oval(x + u, y + v, 2.8 * s), i % 3 ? c : PINK) } for (let i = 0; i < 6; i++) col(oval(x + rr(-9, 9) * s, y - rr(7, 12) * s, 3.6 * s, 2.2 * s, rr(0, 3)), '#4f7a52'); col(flat([[x - 7 * s, y - 9 * s], [x + 7 * s, y - 9 * s], [x + 5 * s, y], [x - 5 * s, y]]), '#b5583c'); ln([[x - 7 * s, y - 9 * s], [x - 5 * s, y], [x + 5 * s, y], [x + 7 * s, y - 9 * s], [x - 7 * s, y - 9 * s]], 1) }
const chair = (x, y, d, c = PLUM, S = 110) => { const s = S / 110; rule(x - d * 9 * s, y - 60 * s, x - d * 11 * s, y, 2.2, c); rule(x + d * 9 * s, y - 28 * s, x + d * 11 * s, y, 2, c); slab(x - 11 * s, y - 31 * s, 22 * s, 4 * s, c, .8); slab(x - d * 10 * s - 2, y - 61 * s, 4, 14 * s, c, .8) }
const glass = (x, y, c = WHITE) => { col(box(x - 2, y - 7, 4, 7, .2), c); frame(x - 2, y - 7, 4, 7, .7) }
const plate = (x, y, w = 8, f) => { col(oval(x, y - 1.4, w, 2.2), WHITE); G.save(); G.lineWidth = .8; G.strokeStyle = INK; G.stroke(oval(x, y - 1.4, w, 2.2)); G.restore(); if (f) col(oval(x, y - 3, w * .55, 2), f) }
const cat = (x, y, s, d, c = INK) => { const q = (u, w) => [x + d * u * s, y + w * s]; col(blob([q(-.5, 0), q(-.52, -.45), q(-.2, -.85), q(.1, -.95), q(.24, -.6), q(.3, 0)], .8), c); col(oval(...q(.16, -1.1), .27 * s, .24 * s), c); col(flat([q(-.04, -1.2), q(-.04, -1.5), q(.14, -1.3)]), c); col(flat([q(.2, -1.3), q(.36, -1.5), q(.38, -1.18)]), c); ln([q(-.45, -.05), q(-.9, -.1), q(-1.1, .25), q(-.9, .6)], s * .13, c); col(oval(...q(.12, -1.12), .035 * s), BUTTER); col(oval(...q(.27, -1.12), .035 * s), BUTTER) }
const F = 14 // floor sits this far under the sill
const wallStripe = (c, g = 12, w = 3) => (X, Y, ww, h) => { G.fillStyle = c; for (let u = 4; u < ww; u += g) G.fillRect(X(u) + rr(-.5, .5), Y(-h), w, h + 4) }
const wallDots = (c, g = 13) => (X, Y, ww, h) => { for (let j = 0, v = -h + 6; v < 6; v += g * .8, j++) for (let u = 6 + (j & 1) * g / 2; u < ww; u += g) col(flat([[X(u), Y(v) - 2.4], [X(u) + 2, Y(v)], [X(u), Y(v) + 2.4], [X(u) - 2, Y(v)]]), c, .8) }
  return {
    to(g, seed) { G = g; if (seed !== undefined) R = rng(seed); return g }, get g() { return G }, layer, rr, pick, chance,
    flat, blob, oval, box, sides, col, tex, ln, rule, frame, slab, stripes, check, pigeon,
    lampGlow, pendant, floorLamp, picture, plant, flowers, chair, glass, plate, cat, wallStripe, wallDots
  }
}
