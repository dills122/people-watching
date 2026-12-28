// Surveys the place for the live painting: its solid shape, its own colours, and every brush stroke it is painted with.
import { W, H, SCALE, RW, RH, MESH, MATS, INFO, raster, target, occlude, shadowed, shade, sway, flow, lampsLit, view } from './studio.js'
import { V, COR, GROUND, GROUNDS, HIDDEN, RAILS, SIGNS, LEAVES, LAMPS, CHIMNEYS, ptL, ptR } from './place.js'
import { brushwork } from './brushwork.js'
import { file } from './pack.js'
import { sunDir } from './light.js'
import { lerp, clamp, smooth, exp, sin, cos, sqrt, max, min, abs, floor, round, norm, cross, sub, N1, fbm, l2s, hypot } from './maths.js'

const SHAPE = MESH.slice() // baking models empties the studio, so remember what stood in it
const image = (w, h, put) => { const c = new OffscreenCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { put(im.data, i * 4, i); im.data[i * 4 + 3] = 255 } g.putImageData(im, 0, 0); return c }
export const bend = (u, v) => [9 * sin(v * 5 + u * 2) + 26 * (u - .42) * (v - .55) + 5 * sin(u * 9), 8 * sin(u * 6.5 + 1) + 5 * sin(u * 15 + v * 4)]

export async function place(save) {
  MESH.length = 0; MESH.push(...SHAPE); const t0 = performance.now(), log = k => console.warn(k, round(performance.now() - t0))
  // --- the solid shape, for shadows and for reading depth
  { let nv = 0, ni = 0; for (const g of MESH) { nv += g.P.length / 3; ni += g.I.length }
    const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), I = new Uint32Array(ni); let v = 0, k = 0; for (const g of MESH) { P.set(g.P, v * 3); for (let i = 0; i < g.P.length / 3; i++) { for (let e = 0; e < 3; e++) N[(v + i) * 4 + e] = round(g.N[i * 3 + e] * 127); N[(v + i) * 4 + 3] = GROUNDS.has(g.obj) ? 1 : g.obj === HIDDEN ? 2 : 0 } for (const i of g.I) I[k++] = i + v; v += g.P.length / 3 }
    const D = new Int32Array(ni); let last = 0; for (let i = 0; i < ni; i++) { D[i] = I[i] - last; last = I[i] }
    const Lf = new Float32Array(LEAVES.length * 8); LEAVES.forEach((l, i) => { const n = norm(cross(l.u, l.v)); Lf.set([...l.p, l.s, n[0], n[1], n[2], l.hue + min(.999, l.r)], i * 8) })
    await save('place.bin', file([P.buffer, N.buffer, D.buffer, Lf.buffer])); await save('place.json', { nv, ni, leaves: LEAVES.length, lamps: LAMPS, chimneys: CHIMNEYS }) ; log('shape ' + nv + ' ' + ni / 3 + ' leaves ' + LEAVES.length) }
  // --- its own colours, straight on and as the wet ground sees them
  const hide = g => g.obj === HIDDEN, G0 = raster(V, target(RW, RH, true), { skip: hide }), AO = occlude(V, G0, .5, 1.25); log('raster')
  const own = async (G, V1, my, name) => {
    const { w, h } = G, A = new Float32Array(w * h * 3), E = new Float32Array(w * h * 3), M = new Uint8Array(w * h * 4), o = {}
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = y * w + x, m = G.m[q]; if (!m) continue; const z = 1 / G.z[q], u = (x + .5 - V1.cx) / V1.f, v = -(y + .5 - V1.cy) / V1.f; Object.assign(o, { r: 0, g: 0, b: 0, er: 0, eg: 0, eb: 0, gloss: 0, metal: 0, wet: 0, id: 0, glass: 0, nx: 0, ny: 1, nz: 0 }); MATS[m].f(o, G.l[q * 3], G.l[q * 3 + 1], G.l[q * 3 + 2], u * z, (2.3 + v * z) * my, z); A.set([o.r, o.g, o.b], q * 3); E.set([o.er, o.eg, o.eb], q * 3); M.set([o.id || 0, 255 * clamp(max(o.gloss * .5, o.glass ? .5 + .5 * o.glass : 0)), 255 * clamp(o.wet), 0], q * 4) }
    await save(name + '-own.webp', image(w, h, (d, a, i) => { for (let c = 0; c < 3; c++) d[a + c] = 255 * clamp(l2s(A[i * 3 + c])) }), .95)
    await save(name + '-glow.webp', image(w, h, (d, a, i) => { for (let c = 0; c < 3; c++) d[a + c] = 255 * clamp(l2s(E[i * 3 + c] / 2.6)) }), .93)
    await save(name + '-what.bin', file([M.buffer]))
  }
  await own(G0, V, 1, 'place'); await save('place-shade.webp', image(AO.w, AO.h, (d, a, i) => { d[a] = d[a + 1] = d[a + 2] = 255 * AO.a[i] }), .92)
  const V2 = { ...V, f: V.f / 2, cx: V.cx / 2, cy: V.cy / 2 }, isGround = g => GROUNDS.has(g.obj), Gm = raster(V2, target(RW >> 1, RH >> 1, true), { mirror: true, skip: g => isGround(g) || hide(g) }); await own(Gm, V2, -1, 'mirror'); log('own colours')
  // --- the place under three lights: the picture's hour, a high sun, and lamplight. Strokes are laid where any of them needs one.
  const oc = [0, 1, 13], inn = (x, y, z) => z > 12.55 && y < 3.5 && (x + 3.6) * -.88276 - (z - 12.5) * .46987 < -.05 && (x - 1) * .88276 - (z - 12.5) * .46987 < -.05
  const cloud = (x, y) => { const v = fbm(x * .0042 + 3, y * .0105 + 2) + .35 * fbm(x * .013, y * .024 + 9); return smooth(.02, .5, v) }
  const sky = (o, x, y) => { const t = clamp(y / 500), w = 1 - x / 1600; let r = lerp(.07, .78, t ** 1.6), g = lerp(.25, .5, t ** 1.1), b = lerp(.42, .3, t); r = lerp(r, .85, w * .25); b = lerp(b, .22, w * .25); const c = cloud(x, y), li = clamp(.5 + (cloud(x - 14, y - 9) < c ? .5 : -.35)); o[0] = lerp(r, lerp(.2, .95, li), c * .85); o[1] = lerp(g, lerp(.19, .56, li), c * .85); o[2] = lerp(b, .36, c * .85) }
  const inside = [{ p: [-3, 2.7, 14], c: [2.6, 1.55, .6], r2: 2.2, reach: 7 }, { p: [.4, 2.7, 14], c: [2.6, 1.55, .6], r2: 2.2, reach: 7 }, { p: [-1.3, 2.4, 11.6], c: [1.5, .8, .3], r2: 1.2, reach: 4.5, wrap: .3 }], street = LAMPS.map(p => ({ p, c: [3.2, 1.9, .8], r2: 3, reach: 16, wrap: .2 }))
  const light = (hour, c, amb, lamps, skyK) => { const D = sunDir(277, hour).dir, LV = (ct, far, sz, px) => view([ct[0] - D[0] * far, ct[1] - D[1] * far, ct[2] - D[2] * far], ct, { f: px / sz, cx: px / 2, cy: px / 2, ortho: true }), s = c && shadowed({ dir: D, c, V: LV(oc, 60, 24, 2400), bias: .05 }, 2400); if (s) s.next = shadowed({ V: LV([0, 1, 45], 150, 130, 1400), bias: .25 }, 1400)
    const env = { lights: [...(s ? [s] : []), ...lamps], streak: .34, sky: (o, vx, vy, vz, x, y) => { sky(o, x, y); for (let i = 0; i < 3; i++) o[i] *= skyK }, amb: (o, nx, ny, nz, x, y, z) => { if (inn(x, y, z)) { o[0] = .34; o[1] = .2; o[2] = .1; return } const k = .5 + .5 * ny, u = .5 + .5 * nx; o[0] = (lerp(.18, .165, k) + .05 * (1 - k)) * amb; o[1] = lerp(.14, .24, k) * amb; o[2] = (lerp(.23, .39, k) + .04 * u) * amb }, fog: (o, z, x) => { env.fogk = .8 * (1 - exp(-max(0, z - 14) / 85)); const w = x < 0 ? 1 : 0; o[0] = lerp(.42, .74, w) * skyK; o[1] = lerp(.42, .5, w) * skyK; o[2] = lerp(.6, .36, w) * skyK }, fogk: 0 }
    const refl = shade(V2, Gm, { ...env, mirror: true, refl: null }, null); return shade(V, G0, { ...env, refl }, AO).c }
  const tone = C => { for (let i = 0; i < C.length; i += 3) { const l = .3 * C[i] + .5 * C[i + 1] + .2 * C[i + 2]; for (let c = 0; c < 3; c++) { const v = max(0, C[i + c] + (C[i + c] - l) * .1) * 1.5; C[i + c] = l2s(clamp(v * (1 + v / 9) / (1 + v * .82))) } } return C }
  lampsLit(id => id < 64 || id > 186); const now = tone(light(17, [3, 1.56, .42], 1, inside, 1)); log('17:00')
  lampsLit(id => id < 4 || id > 200); const night = tone(light(22, null, .55, [...inside, ...street], .3)); log('night')
  lampsLit(id => id < 3); const noon = tone(light(12.2, [2.6, 2.2, 1.6], 1.6, inside, 1.4)); log('noon')
  const [G, REF] = sway(G0, now, bend), REFs = [REF, sway(G0, night, bend)[1], sway(G0, noon, bend)[1]]
  // --- strokes
  const dir = flow(REF, G, { smooth: 2, dir: (x, y, z, o) => z === 0 ? [.18 * sin(x * .006) + .9 * N1(x * .004 + 9, y * .007) + .1, .5] : z > 0 && o === GROUND ? [.05 * sin(x * .01) + (x - 700) * .00012, .25] : null })
  const P = brushwork([.62, .47, .33], 3), say = (k, n) => log(k + ' ' + n)
  say('broad', P.layerOf(REFs, G, dir, 0, { w: 36, len: 150, space: 21, blur: 7, stop: .5, jit: .5, keep: 0 }))
  say('middle', P.layerOf(REFs, G, dir, 1, { w: 20, len: 84, space: 10.5, blur: 3, stop: .24, jit: .36, sizeBy: 1, need: i => i.size > .55 }))
  say('small', P.layerOf(REFs, G, dir, 2, { w: 12, len: 46, space: 7, blur: 1, stop: .2, jit: .3, sizeBy: 1, err: .13 }))
  say('fine', P.layerOf(REFs, G, dir, 3, { w: 7, len: 24, space: 4.4, stop: .2, jit: .25, err: .2, need: i => i.fine > .25 }))
  say('detail', P.layerOf(REFs, G, dir, 4, { w: 4.2, len: 13, space: 2.7, stop: .2, jit: .2, err: .24, need: i => i.fine >= .7 }))
  say('lettering', P.layerOf(REFs, G, dir, 5, { w: 3, len: 8, space: 2.1, stop: .16, jit: .15, err: .2, need: i => i.fine >= .9 }))
  say('drawn', P.contour(G, 6, { w: 3.1, len: 60, gate: .74 }))
  // --- railings: every bar is one stroke, hidden where a tree or a wall stands in front
  const to = p => { const z = p[2], X = V.cx + p[0] * V.f / z, Y = V.cy - (p[1] - 2.3) * V.f / z; let x = X, y = Y; for (let i = 0; i < 3; i++) { const [a, b] = bend(x / RW, y / RH); x = X - a; y = Y - b } return [x, y, z] }; let rails = 0
  for (const r of RAILS) { if (r.pts.some(p => p[2] < 2)) continue; const [a, b, c] = r.pts.map(to), k = V.f / b[2]; if (r.near === 1 && r.w < .03 && k < 40) continue; if (b[0] < 1 || b[1] < 1 || b[0] >= RW - 1 || b[1] >= RH - 1 || [a, c].some(q => q[0] < -20 || q[1] < -20 || q[0] > RW + 20 || q[1] > RH + 20)) continue; const q = (b[1] | 0) * RW + (b[0] | 0); if (G.m[q] && 1 / G.z[q] < b[2] - .25) continue; P.note([a, b, c], b[0], b[1], max(r.w > .03 ? 2.6 : 1.7, r.w * k), 7, 0, { depth: b[2] }); rails++ }
  for (const r of SIGNS) { const [a, b, c] = r.pts.map(to), k = V.f / b[2]; if (b[0] < 1 || b[1] < 1 || b[0] >= RW - 1) continue; const q = (b[1] | 0) * RW + (b[0] | 0); if (G.m[q] && 1 / G.z[q] < b[2] - .2) continue; const view1 = min(1, .35 + hypot(c[0] - a[0], c[1] - a[1]) / (k * .4)); P.note([a, b, c], b[0], b[1], max(2, r.w * k * (hypot(a[0] - c[0], .01) < 3 && b[2] > 12.8 ? .62 : 1) * view1), 5, G.o[q], {}) }
  log('rails ' + rails)
  // --- written down: 16 bytes a stroke. seed point, three offsets, width, kind, fineness, depth
  const S = P.strokes, buf = new ArrayBuffer(S.length * 16), d = new DataView(buf); S.forEach((s, i) => { const o = i * 16, inf = INFO[s.ob], big = s.layer === 0 ? 1.25 : .625, i8 = v => clamp(round(v / big), -127, 127), sky = G.m[(s.y | 0) * RW + (s.x | 0)] === 0, z = s.depth || (sky ? 0 : 1 / G.z[(s.y | 0) * RW + (s.x | 0)]); d.setUint16(o, clamp(s.x, 0, 2399) * 16, true); d.setUint16(o + 2, clamp(s.y, 0, 1349) * 16, true); [s.a, s.b, s.c].forEach((p, k) => { d.setInt8(o + 4 + k * 2, i8(p[0] - s.x)); d.setInt8(o + 5 + k * 2, i8(p[1] - s.y)) }); d.setUint8(o + 10, clamp(round(s.w * 5), 1, 255)); d.setUint8(o + 11, s.layer | (s.depth ? 0 : sky ? 8 : 0) | (!s.depth && !sky && GROUNDS.has(s.ob) ? 16 : 0)); d.setUint8(o + 12, clamp(inf.fine) * 255); d.setUint8(o + 13, 0); d.setUint16(o + 14, clamp(round(z * 400), 0, 65535), true) })
  await save('strokes.bin', file([buf])); await save('strokes.json', { count: S.length, layers: [0, 1, 2, 3, 4, 5, 6, 7].map(l => S.filter(s => s.layer === l).length) }); log('strokes ' + S.length)
}
