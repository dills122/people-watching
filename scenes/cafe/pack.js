// Puts models into one compact binary, and finds brush strokes for things built from plain meshes.
import { add, sub, mul, dot, cross, norm, along, len, clamp, lerp, rng, floor, max, min, abs, l2s, N1, sin, cos, round } from './maths.js'
import { MESH, MATS } from './studio.js'
const U = 2000 // model units per metre

// Meshes built with the studio's tools: colour comes from their materials, strokes follow their length.
// bones(p, g, l) may split a thing between bones; the default is one rigid piece.
export function thing(build, o = {}) {
  MESH.length = 0; build(); const verts = [], idx = [], strokes = [], R = rng(o.seed || 5), q = {}
  const look = (g, l, p) => { Object.assign(q, { r: 0, g: 0, b: 0, er: 0, eg: 0, eb: 0, gloss: 0, metal: 0, wet: 0, nx: 0, ny: 1, nz: 0 }); MATS[g.mat].f(q, l[0], l[1], l[2], p[0], p[1], p[2]); return [q.r + q.er * .5, q.g + q.eg * .5, q.b + q.eb * .5, q.gloss] }
  const bones = o.bones || (() => [[0, 1]])
  for (const g of MESH) {
    const base = verts.length, n = g.P.length / 3, at = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]], open = !!g.open
    for (let i = 0; i < n; i++) { const p = at(g.P, i), l = at(g.L, i), c = look(g, l, p); verts.push({ p, n: at(g.N, i), rgb: c, k: 1, w: four(bones(p, g, l)), ao: 1 }) }
    for (const i of g.I) idx.push(base + i)
    // which way the thing runs: the longer of its two local directions
    const cum = [], T = []; let area = 0
    for (let t = 0; t < g.I.length; t += 3) { const i = [g.I[t], g.I[t + 1], g.I[t + 2]], P = i.map(e => at(g.P, e)), L = i.map(e => at(g.L, e)), e1 = sub(P[1], P[0]), e2 = sub(P[2], P[0]), a = len(cross(e1, e2)) / 2; if (a < 1e-7) continue; area += a; cum.push(area); T.push({ i, P, L, e1, e2 }) }
    const { w = .03, l = .12, cover = o.cover || 2.4 } = { ...o.brush, ...g.brush }, count = area / (w * l) * cover, N = floor(count) + (R() < count % 1 ? 1 : 0)
    const lo2 = [0, 1].map(k => { let a = 1e9; for (let i = 0; i < n; i++) a = min(a, g.L[i * 3 + k]); return a }), hi2 = [0, 1].map(k => { let a = -1e9; for (let i = 0; i < n; i++) a = max(a, g.L[i * 3 + k]); return a }), clip = l2 => g.boxy || g.round || l2[1] > lo2[1] - .03 * (hi2[1] - lo2[1]) - 1e-6 && l2[1] < hi2[1] + .03 * (hi2[1] - lo2[1]) + 1e-6
    let ext = [0, 1, 2].map(k => { let a = 1e9, b = -1e9; for (let i = 0; i < n; i++) { a = min(a, g.P[i * 3 + k]); b = max(b, g.P[i * 3 + k]) } return b - a }); const low = [0, 1, 2].map(k => { let a = 1e9; for (let i = 0; i < n; i++) a = min(a, g.P[i * 3 + k]); return a }), longest = ext.indexOf(max(...ext))
    for (let s = 0; s < N; s++) {
      const z = R() * area; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (cum[m] < z) lo = m + 1; else hi = m }
      let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v } const t = T[lo], b = [1 - u - v, u, v], mix = A => t.i.reduce((s, i, k) => add(s, mul(at(A, i), b[k])), [0, 0, 0]), p = mix(g.P), nn = norm(mix(g.N)), ll = mix(g.L), c = look(g, ll, p)
      // surface derivative of the local coordinate chosen as the grain
      const gr = o.grain ?? g.grain; let d
      if (typeof gr === 'function') d = gr(p, nn, ll); else {
        const k = gr ?? (g.round ? 0 : 1), a1 = t.L[1][k] - t.L[0][k], a2 = t.L[2][k] - t.L[0][k], E = dot(t.e1, t.e1), Fz = dot(t.e1, t.e2), G = dot(t.e2, t.e2), D = E * G - Fz * Fz
        d = D > 1e-14 ? add(mul(t.e1, (G * a1 - Fz * a2) / D), mul(t.e2, (E * a2 - Fz * a1) / D)) : [0, 0, 0]; if (len(d) < 1e-6 || g.boxy) d = [0, 1, 2].map(k => k === longest ? 1 : .02)
      }
      d = norm(sub(d, mul(nn, dot(d, nn)))); if (d[0] !== d[0]) continue
      const sz = .7 + R() * .6; let W = w * sz * .5, L = l * sz * .5
      // a turned leg or a cup is thin: go along it, or only a little way round it
      if (g.round) { const r0 = Math.hypot(p[0] - (g.mid ||= [0, 2].map(k => { let a = 1e9, b = -1e9; for (let i = 0; i < n; i++) { a = min(a, g.P[i * 3 + k]); b = max(b, g.P[i * 3 + k]) } return (a + b) / 2 }))[0], p[2] - g.mid[1]); if (abs(nn[1]) < .8) { L = min(L, r0 * .9); if (L < .016) { L = .02; W = min(W, r0 * .6) } } else { L = min(L, max(.006, r0 * .8)); W = min(W, max(.005, r0 * .5)) } }
      // stop where the colour changes, so stripes, print and labels keep their edges
      { const side = cross(nn, d), E = dot(t.e1, t.e1), Fz = dot(t.e1, t.e2), Gg = dot(t.e2, t.e2), D = E * Gg - Fz * Fz, tone = c.map(v => l2s(clamp(v))); if (D > 1e-14 && !g.boxy) { const go = (v, m) => { const a = dot(v, t.e1), b2 = dot(v, t.e2), al = (Gg * a - Fz * b2) / D * m, be = (E * b2 - Fz * a) / D * m, l2 = ll.map((q, k) => q + al * (t.L[1][k] - t.L[0][k]) + be * (t.L[2][k] - t.L[0][k])), c2 = look(g, l2, along(p, v, m)); return clip(l2) && max(abs(l2s(clamp(c2[0])) - tone[0]), abs(l2s(clamp(c2[1])) - tone[1]), abs(l2s(clamp(c2[2])) - tone[2])) < .16 }; while (L > .004 && !(go(d, L) && go(d, -L))) L *= .75; while (W > .003 && !(go(side, W) && go(side, -W))) W *= .75 } }
      // stay on the triangle strip: a stroke never outgrows a thin bar
      if (g.boxy) { const ax = [0, 1, 2].filter(k => abs(nn[k]) < .6).sort((a, b) => ext[b] - ext[a]); if (ax.length > 1) { d = norm([0, 1, 2].map(k => k === ax[0] ? 1 : .02)); d = norm(sub(d, mul(nn, dot(d, nn)))); L = min(l * sz * .5, ext[ax[0]] * .45); W = min(w * sz * .5, max(.004, ext[ax[1]] * .3)); for (const [k, m] of [[ax[0], L], [ax[1], W]]) { const a = low[k] + m, b = low[k] + ext[k] - m; p[k] = a < b ? clamp(p[k], a, b) : (a + b) / 2 } } } else {
      const thin = min(...ext.filter(e => e > 1e-4)); if (ext.filter(e => e > 1e-4).length > 1) { W = min(W, max(.004, thin * .3)) } }
      strokes.push({ p, n: nn, d, rgb: c, k: 1, W, L, w: four(bones(p, g, ll)), ao: 1, pri: R(), two: g.two || o.two })
    }
  }
  MESH.length = 0; if (o.extra) o.extra(strokes, R)
  strokes.sort((a, b) => a.pri - b.pri); return { verts, idx, strokes }
}
export const four = w => { const l = w.filter(q => q[1] > .004).sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((a, q) => a + q[1], 0) || 1; while (l.length < 4) l.push([0, 0]); return l.map(([i, v]) => [i, v / s]) }

// Every triangle turned so that its outside is its front; the drawn line depends on it.
function outward(m) { for (let t = 0; t < m.idx.length; t += 3) { const [a, b, c] = [m.verts[m.idx[t]], m.verts[m.idx[t + 1]], m.verts[m.idx[t + 2]]], n = cross(sub(b.p, a.p), sub(c.p, a.p)); if (dot(n, a.n) + dot(n, b.n) + dot(n, c.n) < 0) { const k = m.idx[t + 1]; m.idx[t + 1] = m.idx[t + 2]; m.idx[t + 2] = k } } }
// The same triangles in a better order. The graphics card remembers the last few points it worked out, so neighbours should follow each other;
// each next triangle is the one whose points are freshest or nearly finished with (Forsyth's way). Points are then numbered as they are met.
function tidy(m) {
  const { idx, verts } = m, T = idx.length / 3, KEEP = 24, left = new Int32Array(verts.length), at = new Int32Array(verts.length + 1), place = new Int32Array(verts.length).fill(-1); for (const i of idx) left[i]++
  for (let i = 0; i < verts.length; i++) at[i + 1] = at[i] + left[i]; const own = new Int32Array(idx.length), fill = at.slice(); idx.forEach((i, k) => { own[fill[i]++] = k / 3 | 0 })
  const worth = i => left[i] ? (place[i] < 0 ? 0 : place[i] < 3 ? .75 : (1 - (place[i] - 3) / (KEEP - 3)) ** 1.5) + 2 / Math.sqrt(left[i]) : 0, score = t => worth(idx[t * 3]) + worth(idx[t * 3 + 1]) + worth(idx[t * 3 + 2])
  const done = new Uint8Array(T), out = []; let fresh = [], next = 0
  while (out.length < idx.length) {
    let best = -1, top = -1; for (const i of fresh) for (let k = at[i]; k < at[i + 1]; k++) { const t = own[k]; if (!done[t]) { const s = score(t); if (s > top) { top = s; best = t } } }
    if (best < 0) { while (done[next]) next++; best = next }
    done[best] = 1; const tri = [idx[best * 3], idx[best * 3 + 1], idx[best * 3 + 2]]; out.push(...tri); for (const i of tri) left[i]--
    const now = [...new Set([...tri, ...fresh])]; for (const i of now.slice(KEEP)) place[i] = -1; fresh = now.slice(0, KEEP); fresh.forEach((i, k) => { place[i] = k })
  }
  const name = new Int32Array(verts.length).fill(-1), order = []; m.idx = out.map(i => { if (name[i] < 0) { name[i] = order.length; order.push(verts[i]) } return name[i] }); for (let i = 0; i < verts.length; i++) if (name[i] < 0) order.push(verts[i]); m.verts = order
}
export function pack(models) { // [[name, model], ...] -> { json, bytes }
  let nv = 0, ni = 0, ns = 0; const list = {}; for (const [, m] of models) { outward(m); tidy(m) }
  for (const [name, m] of models) { list[name] = { v: nv, nv: m.verts.length, i: ni, ni: m.idx.length, s: ns, ns: m.strokes.length, r: round(1000 * max(.001, ...m.verts.map(q => len(q.p)))) / 1000, ...(m.face && { face: m.face, rest: m.rest }), ...m.info }; nv += m.verts.length; ni += m.idx.length; ns += m.strokes.length }
  const V = new ArrayBuffer(nv * 24), dv = new DataView(V), I = new Uint16Array(ni), S = new ArrayBuffer(ns * 32), ds = new DataView(S)
  const i8 = v => clamp(round(v * 127), -127, 127), u8 = v => clamp(round(v * 255), 0, 255), i16 = v => clamp(round(v * U), -32767, 32767)
  let a = 0, b = 0, e = 0
  const put = (d, a, q) => { // 0 position, slot, brightness; 8 normal, shade; 12 bones; 16 weights; 20 colour
    d.setInt16(a, i16(q.p[0]), true); d.setInt16(a + 2, i16(q.p[1]), true); d.setInt16(a + 4, i16(q.p[2]), true); d.setUint8(a + 6, q.rgb ? 255 : q.s); d.setUint8(a + 7, u8(q.k / 2))
    for (let k = 0; k < 3; k++) d.setInt8(a + 8 + k, i8(q.n[k])); d.setUint8(a + 11, u8(q.ao)); q.w.forEach(([i, v], k) => { d.setUint8(a + 12 + k, i); d.setUint8(a + 16 + k, u8(v)) })
    if (q.rgb) for (let k = 0; k < 4; k++) d.setUint8(a + 20 + k, u8(k < 3 ? l2s(clamp(q.rgb[k])) : q.rgb[3] || 0))
  }
  for (const [, m] of models) {
    for (const q of m.verts) { put(dv, a, q); a += 24 }
    for (const i of m.idx) I[b++] = i
    for (const q of m.strokes) { put(ds, e, q); for (let k = 0; k < 3; k++) ds.setInt8(e + 24 + k, i8(q.d[k])); ds.setUint8(e + 27, (q.two ? 1 : 0) | (q.kind || 0) << 1); ds.setUint8(e + 28, clamp(round(q.W * 2000), 1, 255)); ds.setUint8(e + 29, clamp(round(q.L * 500), 1, 255)); ds.setUint8(e + 30, floor((q.tone ?? .5) * 255)); ds.setUint8(e + 31, floor((q.age ?? 0) * 255)); e += 32 }
  }
  // indices as differences pack far smaller
  const D = new Uint16Array(ni); let last = 0; for (let k = 0; k < ni; k++) { D[k] = I[k] - last & 65535; last = I[k] }
  return { json: { nv, ni, ns, list }, bytes: [V, D.buffer, S] }
}
// A binary file for save(): squeezed, because positions and indices squeeze well.
export const file = parts => ({ convertToBlob: async () => new Blob([await new Response(new Blob(parts).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()]) })
