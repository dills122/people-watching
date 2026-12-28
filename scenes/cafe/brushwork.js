// Finds the strokes of the unmoving place. The concept's painter ran here once for one light; this one paints the same
// picture under several lights at a time, keeps every stroke that any of them needs, and writes the strokes down instead of the picture.
import { rng, lerp, clamp, sin, cos, atan2, abs, max, min, floor, PI, hypot, N1 } from './maths.js'
import { RW, RH, INFO, BR, TEXW, TEXH, blur3 } from './studio.js'

export function brushwork(ground, K) {
  const n = RW * RH, Cs = Array.from({ length: K }, () => { const C = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) C[i] = ground[i % 3]; return C }), R = rng(4242), strokes = []
  function paint(pts, w, cols, o) {
    const m = pts.length; let L = 0; const S = [0]; for (let i = 1; i < m; i++) { L += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); S.push(L) }
    if (L < 1) return false
    const hw = w / 2, tu = R() * TEXW | 0, tv = R() * TEXH | 0
    for (let i = 0; i < m - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = S[i + 1] - S[i]; if (l < .2) continue
      const dx = (bx - ax) / l, dy = (by - ay) / l, e0 = i ? -.6 : -hw * .7, e1 = l + (i === m - 2 ? hw * .7 : .6), x0 = max(0, floor(min(ax, bx) - hw - 1)), x1 = min(RW - 1, Math.ceil(max(ax, bx) + hw + 1)), y0 = max(0, floor(min(ay, by) - hw - 1)), y1 = min(RH - 1, Math.ceil(max(ay, by) + hw + 1))
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x - ax, py = y - ay, t = px * dx + py * dy; if (t < e0 || t > e1) continue
        const v = (py * dx - px * dy) / hw, av = abs(v); if (av > 1) continue
        const uu = clamp((S[i] + t) / L), br = BR[((v * .5 + .5) * (TEXH - 1) + tv & TEXH - 1) * TEXW + (S[i] + t + tu + 64 & TEXW - 1)], a = .95 * clamp((1 - av) * hw * .9) * clamp((br - .45 * uu * uu) * 6 + 1); if (a <= .01) continue
        const s = (y * RW + x) * 3, ia = 1 - a; for (let k = 0; k < K; k++) { const C = Cs[k], c = cols[k]; C[s] = C[s] * ia + c[0] * a; C[s + 1] = C[s + 1] * ia + c[1] * a; C[s + 2] = C[s + 2] * ia + c[2] * a }
      }
    }
    return true
  }
  const note = (pts, x, y, w, layer, ob, extra) => { // first, middle and last point are enough for a curve
    let L = 0; const S = [0]; for (let i = 1; i < pts.length; i++) S.push(L += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); let i = 1; while (i < pts.length - 1 && S[i] < L / 2) i++; const t = (L / 2 - S[i - 1]) / (S[i] - S[i - 1] || 1), mid = [lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)]
    strokes.push({ x, y, a: pts[0], b: mid, c: pts[pts.length - 1], w, layer, ob, ...extra })
  }
  function layerOf(REFs, G, F, layer, o) {
    const { w, space: sp } = o, nx = Math.ceil(RW / sp), ny = Math.ceil(RH / sp), Bs = REFs.map(r => o.blur ? blur3(r, RW, RH, o.blur) : r), ord = new Uint32Array(nx * ny).map((_, i) => i), same = o.keep ?? 1, stop = o.stop ?? .25; let count = 0
    for (let i = ord.length - 1; i > 0; i--) { const j = floor(R() * (i + 1)), t = ord[i]; ord[i] = ord[j]; ord[j] = t }
    for (const id of ord) {
      const x = (id % nx + R()) * sp | 0, y = ((id / nx | 0) + R()) * sp | 0; if (x >= RW || y >= RH) continue
      const q = y * RW + x, s = q * 3, ob = G.o[q], inf = INFO[ob]; if (o.need && !o.need(inf, q, x, y)) continue
      const cols = Bs.map(B => [B[s], B[s + 1], B[s + 2]])
      if (o.err) { let e = 0; for (let k = 0; k < K; k++) e = max(e, abs(Cs[k][s] - cols[k][0]) + abs(Cs[k][s + 1] - cols[k][1]) + abs(Cs[k][s + 2] - cols[k][2])); if (e < o.err * (1.2 - (inf.fine || 0) * .8)) continue }
      const sz = (o.sizeBy ? inf.size : 1) * (.7 + R() * .6), W1 = max(2, w * sz), Lm = o.len * sz * (.6 + R() * .8), st = max(3, Lm / 7), jit = (R() - .5) * (o.jit ?? .3), path = [[x, y]]
      for (const dirn of [1, -1]) {
        let px = x, py = y, pa = null, l = 0
        while (l < Lm / 2) {
          let a = F(px | 0, py | 0) + jit; if (pa === null) { if (dirn < 0) a += PI } else if (cos(a - pa) < 0) a += PI
          if (pa !== null) a = pa + clamp(atan2(sin(a - pa), cos(a - pa)), -.5, .5)
          px += cos(a) * st; py += sin(a) * st; pa = a; l += st; const X = px | 0, Y = py | 0; if (X < 0 || Y < 0 || X >= RW || Y >= RH) break
          const k = (Y * RW + X); if (same && G.o[k] !== ob) break
          let e = 0; for (let z = 0; z < Bs.length && z < 2; z++) e = max(e, abs(Bs[z][k * 3] - cols[z][0]) + abs(Bs[z][k * 3 + 1] - cols[z][1]) + abs(Bs[z][k * 3 + 2] - cols[z][2])); if (e > stop) break
          if (dirn > 0) path.push([px, py]); else path.unshift([px, py])
        }
      }
      if (path.length < 2) { const a = F(x, y) + jit, k = W1 * .45; path[0] = [x - cos(a) * k, y - sin(a) * k]; path.push([x + cos(a) * k, y + sin(a) * k]) }
      const j = 1 + (R() - .5) * .12; if (paint(path, W1, cols.map(c => c.map(v => v * j)), o)) { note(path, x, y, W1, layer, ob); count++ }
    }
    return count
  }
  // Dark drawn line where one thing stands in front of another.
  function contour(G, layer, o) {
    const seen = q => G.m[q] ? G.z[q] : 0, E = [], C = Cs[0]
    for (let y = 6; y < RH - 6; y += 2) for (let x = 6; x < RW - 6; x += 2) {
      const q = y * RW + x, a = G.o[q], za = seen(q); if (!INFO[a].line) continue; let hit = 0, gx = 0, gy = 0
      for (const [i, j] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, -2], [2, -2], [-2, 2]]) { const k = q + j * RW + i, d = za - seen(k); if ((G.o[k] !== a && d > 0) || (G.m[k] !== G.m[q] && G.o[k] === a && INFO[a].fine > .7 && d >= 0)) { hit++; gx += i; gy += j } }
      if (hit > 1 && hit < 7) E.push([x, y, atan2(gx, -gy), INFO[a].line, INFO[a].size, a])
    }
    for (let i = E.length - 1; i > 0; i--) { const j = floor(R() * (i + 1)), t = E[i]; E[i] = E[j]; E[j] = t }
    const used = new Uint8Array((RW >> 2) * (RH >> 2) + RW), key = (x, y) => (y >> 2) * (RW >> 2) + (x >> 2), M = new Map(); for (const e of E) M.set((e[1] >> 1) * RW + (e[0] >> 1), e); let count = 0
    for (const e of E) {
      if (used[key(e[0], e[1])]) continue; const gate = .5 + .9 * N1(e[0] * .006 + 7, e[1] * .006) + e[3] - o.gate; if (gate < R() * .5) continue
      const path = [[e[0], e[1]]], L = o.len * (.5 + R())
      for (const dirn of [1, -1]) { let px = e[0], py = e[1], a = e[2] + (dirn < 0 ? PI : 0), l = 0; while (l < L / 2) { const nx = px + cos(a) * 5, ny = py + sin(a) * 5; let best = null, bd = 9; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const m = M.get(((ny >> 1) + j) * RW + (nx >> 1) + i); if (m) { const d = hypot(m[0] - nx, m[1] - ny); if (d < bd) { bd = d; best = m } } } if (!best) break; let na = best[2]; if (cos(na - a) < 0) na += PI; if (cos(na - a) < .3) break; a += clamp(atan2(sin(na - a), cos(na - a)), -.6, .6); px = lerp(nx, best[0], .5); py = lerp(ny, best[1], .5); l += 5; if (dirn > 0) path.push([px, py]); else path.unshift([px, py]) } }
      for (const [x, y] of path) used[key(x | 0, y | 0)] = 1
      if (path.length < 3) continue
      for (let k = 0; k < 2; k++) for (let i = 1; i < path.length - 1; i++) path[i] = [(path[i - 1][0] + 2 * path[i][0] + path[i + 1][0]) / 4, (path[i - 1][1] + 2 * path[i][1] + path[i + 1][1]) / 4]
      note(path, e[0], e[1], o.w * (.7 + R() * .7) * (.55 + e[3] * .6) * lerp(1, e[4], .4), layer, e[5], { ink: 1 }); count++
    }
    return count
  }
  return { Cs, layerOf, contour, note, strokes, R }
}
