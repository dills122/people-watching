// The slow painter. Every wash is pigment density on white paper, dried darker at the rim, then glazed again.
// It is the concept's engine, cut loose from the page so it can paint sheets of any size. The paper's grain is left
// out here and laid over everything at the end, live, because figures move across the paper and the grain does not.
import { rng } from './place.js'
export { rng }
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export function noise2(seed, px = 256, py = 256) {
  const p = new Float32Array(65536), r = rng(seed); for (let i = 0; i < 65536; i++) p[i] = r() * 2 - 1
  const m = (v, n) => ((v % n) + n) % n & 255, at = (x, y) => p[m(x, px) + m(y, py) * 256], s = t => t * t * (3 - 2 * t)
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j); return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v) }
}
export const n1 = noise2(11), n2 = noise2(22), n3 = noise2(33), n4 = noise2(44)
export const fbm = (n, x, y) => n(x, y) * .53 + n(x * 2.1 + 7, y * 2.1 + 3) * .27 + n(x * 4.3 + 1, y * 4.3 + 9) * .13 + n(x * 8.7, y * 8.7) * .07
export const KL = new Float32Array(256); for (let i = 0; i < 256; i++) KL[i] = -Math.log(Math.max(i, 5) / 255)
export const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
export const mixc = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(t))).toString(16).padStart(2, '0')).join('') }

// ---- brush shapes
export function blob(p, k = 1) {
  const q = new Path2D(), n = p.length; q.moveTo(p[0][0], p[0][1])
  for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n]; q.bezierCurveTo(b[0] + (c[0] - a[0]) * k / 6, b[1] + (c[1] - a[1]) * k / 6, c[0] - (d[0] - b[0]) * k / 6, c[1] - (d[1] - b[1]) * k / 6, c[0], c[1]) }
  q.closePath(); return q
}
export const flat = p => { const q = new Path2D(); p.forEach((v, i) => i ? q.lineTo(v[0], v[1]) : q.moveTo(v[0], v[1])); q.closePath(); return q }
export function ribbon(p, w) {
  const c = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], d = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]
    for (let k = 0; k < 6; k++) { const t = k / 6, t2 = t * t, t3 = t2 * t, f = m => .5 * (2 * b[m] + (d[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * d[m] - e[m]) * t2 + (3 * b[m] - a[m] - 3 * d[m] + e[m]) * t3); c.push([f(0), f(1), lerp(w[i], w[i + 1], t)]) } }
  const z = p.length - 1; c.push([p[z][0], p[z][1], w[z]])
  const l = [], r = []
  c.forEach((v, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / m * v[2] / 2, ny = (b[0] - a[0]) / m * v[2] / 2; l.push([v[0] + nx, v[1] + ny]); r.push([v[0] - nx, v[1] - ny]) })
  return flat(l.concat(r.reverse()))
}
export const oval = (x, y, a, b = a, t = 0) => { const q = new Path2D(); q.ellipse(x, y, Math.max(.01, a), Math.max(.01, b), t, 0, 7); return q }

// Colours that carry a plain amount in one channel: an amount of 1 is a density of 1.
export const ONE = '#5effff', TWO = '#ff5eff', THREE = '#ffff5e'

// One sheet of paper, w x h units at S pixels to the unit. It keeps two sets of three densities:
//   od: pigment. sh: what the light does (shade when lit from the right, shade when lit from the left, and a third map).
export function sheet(w, h, S = 1, seed = 1934, detail = 1) {
  const PW = Math.round(w * S), PH = Math.round(h * S), N = PW * PH, f32 = () => new Float32Array(N)
  const od = [f32(), f32(), f32()], sh = [f32(), f32(), f32()], cover = f32()
  let R = rng(seed); const rr = (a, b) => a + (b - a) * R(), pick = a => a[Math.floor(R() * a.length)], chance = p => R() < p, reseed = s => { R = rng(s) }
  const D = 4.2 * detail, QW = (PW >> 2) + 3, QH = (PH >> 2) + 3, wobX = new Float32Array(QW * QH), wobY = new Float32Array(QW * QH), pool = new Float32Array(QW * QH)
  for (let y = 0, i = 0; y < QH; y++) for (let x = 0; x < QW; x++, i++) { wobX[i] = n1(x / D, y / D) + .8 * n2(x / D / 3.1, y / D / 3.1); wobY[i] = n3(x / D, y / D + 50) + .8 * n4(x / D / 3.1, y / D / 3.1 + 50); pool[i] = fbm(n2, x / D / 6.2, y / D / 6.2) + .5 * n1(x / D / 1.7, y / D / 1.7) }
  const T1 = f32(), T2 = f32(), T3 = f32(), colsum = new Float32Array(PW), A0 = f32(), C0 = [f32(), f32(), f32()]
  function box(src, dst, r) {
    const n = 2 * r + 1
    for (let y = 0; y < PH; y++) { const o = y * PW; let s = 0; for (let k = -r; k <= r; k++) s += src[o + clamp(k, 0, PW - 1)]; for (let x = 0; x < PW; x++) { T3[o + x] = s / n; s += src[o + Math.min(PW - 1, x + r + 1)] - src[o + Math.max(0, x - r)] } }
    colsum.fill(0); for (let k = -r; k <= r; k++) { const o = clamp(k, 0, PH - 1) * PW; for (let x = 0; x < PW; x++) colsum[x] += T3[o + x] }
    for (let y = 0; y < PH; y++) { const o = y * PW, p = Math.min(PH - 1, y + r + 1) * PW, q = Math.max(0, y - r) * PW; for (let x = 0; x < PW; x++) { dst[o + x] = colsum[x] / n; colsum[x] += T3[p + x] - T3[q + x] } }
  }
  const mk = () => { const g = new OffscreenCanvas(PW, PH).getContext('2d', { willReadFrequently: true }); g.scale(S, S); g.lineJoin = g.lineCap = 'round'; return g }
  const wipe = g => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, PW, PH); g.restore() }
  const rowX = new Float32Array(QW), rowY = new Float32Array(QW), rowP = new Float32Array(QW)
  function warpRow(y) { const v = y / 4, j = v | 0, f = v - j, a = j * QW, b = a + QW; for (let i = 0; i < QW; i++) { rowX[i] = wobX[a + i] + (wobX[b + i] - wobX[a + i]) * f; rowY[i] = wobY[a + i] + (wobY[b + i] - wobY[a + i]) * f; rowP[i] = pool[a + i] + (pool[b + i] - pool[a + i]) * f } }
  // Let a layer dry into three densities. Edges are nudged by the paper, sampled between pixels so they never step.
  function wash(L, { edge = .7, wob = 1.6, r = 2, pools = .22, k = 1, into = od, dry = 0, soft = 0 } = {}) {
    const px = L.getImageData(0, 0, PW, PH).data, [cR, cG, cB] = C0, [oR, oG, oB] = into
    for (let i = 0, j = 0; i < N; i++, j += 4) { const a = px[j + 3] / 255; if (a) { const p = a * KL[px[j]], q = a * KL[px[j + 1]], c = a * KL[px[j + 2]]; A0[i] = a; cR[i] = p; cG[i] = q; cB[i] = c; T1[i] = (p + q + c) / 3 } else A0[i] = cR[i] = cG[i] = cB[i] = T1[i] = 0 }
    if (soft) for (const a of [A0, cR, cG, cB]) { box(a, T2, soft); a.set(T2) }
    if (edge) box(T1, T2, r)
    for (let y = 0, i = 0; y < PH; y++) { warpRow(y); for (let x = 0; x < PW; x++, i++) {
      const u = x / 4, m = u | 0, f = u - m; let sx = x + (rowX[m] + (rowX[m + 1] - rowX[m]) * f) * wob, sy = y + (rowY[m] + (rowY[m + 1] - rowY[m]) * f) * wob
      if (sx < 0) sx = 0; else if (sx > PW - 1.01) sx = PW - 1.01; if (sy < 0) sy = 0; else if (sy > PH - 1.01) sy = PH - 1.01
      const ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy, s = iy * PW + ix, w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy
      const A = A0[s] * w0 + A0[s + 1] * w1 + A0[s + PW] * w2 + A0[s + PW + 1] * w3; if (A < .004) continue
      let d = k
      if (dry) { const t = (A * (1 + dry) - (.5 + .34 * n1(x / 3.4, y / 3.4) + .3 * n2(x / 1.8, y / 1.8)) * dry * .9) * 2; d *= t <= 0 ? 0 : t >= 1 ? 1 : t }
      if (edge) { const D = T1[s] * w0 + T1[s + 1] * w1 + T1[s + PW] * w2 + T1[s + PW + 1] * w3, e = (D - T2[s]) / (D + .06); d *= 1 - edge * .16 + (e > 0 ? e * edge * 1.9 : e * edge * .35) }
      d *= 1 + pools * (rowP[m] + (rowP[m + 1] - rowP[m]) * f); if (d <= 0) continue
      oR[i] += d * (cR[s] * w0 + cR[s + 1] * w1 + cR[s + PW] * w2 + cR[s + PW + 1] * w3); oG[i] += d * (cG[s] * w0 + cG[s + 1] * w1 + cG[s + PW] * w2 + cG[s + PW + 1] * w3); oB[i] += d * (cB[s] * w0 + cB[s + 1] * w1 + cB[s + PW] * w2 + cB[s + PW + 1] * w3)
    } }
  }
  // Paper kept white by painting round it.
  function lift(L, amt = .9, wob = 1.6) {
    const px = L.getImageData(0, 0, PW, PH).data, z = PW * 4
    for (let y = 0, i = 0; y < PH; y++) { warpRow(y); for (let x = 0; x < PW; x++, i++) {
      const u = x / 4, m = u | 0, f = u - m; let sx = x + (rowX[m] + (rowX[m + 1] - rowX[m]) * f) * wob, sy = y + (rowY[m] + (rowY[m + 1] - rowY[m]) * f) * wob
      if (sx < 0) sx = 0; else if (sx > PW - 1.01) sx = PW - 1.01; if (sy < 0) sy = 0; else if (sy > PH - 1.01) sy = PH - 1.01
      const ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy, s = (iy * PW + ix) * 4 + 3, a = (px[s] * (1 - fx) * (1 - fy) + px[s + 4] * fx * (1 - fy) + px[s + z] * (1 - fx) * fy + px[s + z + 4] * fx * fy) / 255; if (a < .004) continue
      const g = 1 - amt * a; for (const o of od) o[i] *= g; for (const o of sh) o[i] *= g; cover[i] += (1 - cover[i]) * a
    } }
  }
  function body(L, amt = .95) { const px = L.getImageData(0, 0, PW, PH).data; for (let i = 0, j = 0; i < N; i++, j += 4) { const A = px[j + 3]; if (!A) continue; const b = Math.min(1, A / 255 * amt); for (let c = 0; c < 3; c++) od[c][i] += (KL[px[j + c]] - od[c][i]) * b; cover[i] = Math.max(cover[i], b) } }

  // m mask, a first wash, b light maps, c darks, g gouache
  const B = { m: mk(), a: mk(), b: mk(), c: mk(), g: mk() }, tops = [B.a, B.b, B.c, B.g]
  // halo: how much of the bare-paper line round this piece also covers whatever is behind it
  let halo = 0
  function piece(p, col, al = .9, gap = 1) {
    gap *= pick([0, .5, .8, 1, 1.25])
    for (const L of tops) { L.globalCompositeOperation = 'destination-out'; L.globalAlpha = 1; L.fillStyle = L.strokeStyle = '#000'; L.fill(p); if (gap) { L.lineWidth = gap; L.stroke(p) } L.globalCompositeOperation = 'source-over' }
    B.m.fillStyle = B.m.strokeStyle = '#000'; if (halo && gap) { B.m.globalAlpha = halo; B.m.lineWidth = gap; B.m.stroke(p); B.m.globalAlpha = 1 } B.m.fill(p)
    if (col) { B.a.globalAlpha = al; B.a.fillStyle = col; B.a.fill(p); B.a.globalAlpha = 1 }
    return p
  }
  const on = (L, p, col, al = 1, clip) => { L.save(); if (clip) L.clip(clip); L.globalAlpha = clamp(al); L.fillStyle = col; L.fill(p); L.restore() }
  const map = (p, col, al, clip) => { const L = B.b; L.save(); L.globalCompositeOperation = 'multiply'; if (clip) L.clip(clip); L.globalAlpha = clamp(al); L.fillStyle = col; L.fill(p); L.restore() }
  const dark = (p, col, al, clip) => on(B.c, p, col, al, clip), gou = (p, col, al = 1) => on(B.g, p, col, al)
  function stage(fn, o = {}) {
    for (const k in B) wipe(B[k])
    fn(); lift(B.m, o.lift ?? .95, o.a?.wob ?? 1.6)
    wash(B.a, { edge: .8, ...o.a }); wash(B.b, { edge: .75, wob: 1.9, into: sh, ...o.b }); wash(B.c, { edge: .4, wob: 1.2, pools: .1, ...o.c }); body(B.g)
  }
  const image = fill => { const c = new OffscreenCanvas(PW, PH), g = c.getContext('2d'), im = g.createImageData(PW, PH), d = im.data; for (let i = 0, j = 0; i < N; i++, j += 4) fill(d, j, i); g.putImageData(im, 0, 0); return c }
  // Densities are stored as amounts, so nothing at all (0) means bare paper.
  const pigment = (top = 3, solid) => image((d, j, i) => { for (let c = 0; c < 3; c++) d[j + c] = 255 * clamp(od[c][i] / top); d[j + 3] = solid ? 255 : 255 * clamp(cover[i]) })
  const maps = (top = 1.6) => image((d, j, i) => { for (let c = 0; c < 3; c++) d[j + c] = 255 * clamp(sh[c][i] / top); d[j + 3] = 255 })
  return { w, h, S, PW, PH, od, sh, cover, B, rr, pick, chance, reseed, R: () => R(), piece, on, map, dark, gou, stage, wash, lift, wipe, image, pigment, maps, setHalo: v => { halo = v } }
}

// Packs named cells onto square sheets, biggest first, then lets each one paint itself.
//   cells: [{ name, w, h, ox, oy, draw(sheet, x, y) }]  ox, oy: the anchor inside the cell, passed on in absolute units.
export function pack(cells, size, pad = 8) {
  const order = [...cells].sort((a, b) => b.h - a.h || b.w - a.w), sheets = []
  for (const c of order) {
    c.w = Math.ceil(c.w); c.h = Math.ceil(c.h)
    let done = false
    for (let i = 0; !done; i++) {
      const s = sheets[i] ??= { shelves: [], top: 0 }
      for (const f of s.shelves) if (c.h <= f.h && f.x + c.w + pad <= size) { c.sheet = i; c.x = f.x; c.y = f.y; f.x += c.w + pad; done = true; break }
      if (!done && s.top + c.h + pad <= size) { s.shelves.push({ y: s.top, h: c.h, x: c.w + pad }); c.sheet = i; c.x = 0; c.y = s.top; s.top += c.h + pad; done = true }
      if (!done && i > 40) throw new Error('Too big: ' + c.name)
    }
  }
  return sheets.length
}
