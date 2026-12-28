// Every lamp in the scene, where it hangs and what it can reach. The diner itself is the chief one.
const add = (a, b) => a.map((v, i) => v + b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a); return a.map(v => v / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const DO = [4.73, 0, 8.15], TH = .262, DX = [-Math.cos(TH), 0, Math.sin(TH)], DZ = [-Math.sin(TH), 0, -Math.cos(TH)], Dw = (x, y, z) => [DO[0] + DX[0] * x + DZ[0] * z, y, DO[2] + DX[2] * x + DZ[2] * z]
const axes = d => { const Z = norm(d), side = cross([0, 1, 0], Z), X = Math.hypot(...side) > 1e-3 ? norm(side) : [1, 0, 0]; return [X, cross(Z, X), Z] }
function cone(p, d, wide) { const [X, Y, Z] = axes(d); return [X[0] / wide, Y[0] / wide, 0, Z[0], X[1] / wide, Y[1] / wide, 0, Z[1], X[2] / wide, Y[2] / wide, 0, Z[2], -dot(X, p) / wide, -dot(Y, p) / wide, 0, -dot(Z, p)] }
const POST = Dw(-2.3, 5.4, 1.5), HANG = [1.45, 4.3, 7].map(x => Dw(x, 3.2, -1.45))
export const LAMPS = { maps: [...HANG.map(p => ({ at: p, matrix: new Float32Array(cone(p, [DZ[0], -.42, DZ[2]], 1.75)), bias: .035 })), { at: POST, matrix: new Float32Array(cone(POST, [.05, -1, .1], 1.5)), bias: .05 }] }
// zone: 0 anywhere, 1 inside the diner, 2 outside it, 3 the avenue side, 4 the pavement, 5 the left
const list = [
  ...HANG.flatMap((p, i) => [{ p, c: [2.5, 1.85, .82], r2: 5, reach: 26, zone: 1, map: i, none: 1, by: 'inside' }, { p, c: [17, 11.8, 4.1], r2: 4.2, reach: 26, zone: 2, map: i, none: 0, by: 'spill' }]),
  { p: POST, c: [1.5, 1.75, 1.05], r2: 9, reach: 16, zone: 4, map: 3, none: 0, axis: norm([-.1, -1, .05]), c0: .52, c1: .66, by: 'street' },
  { p: [2.2, 3.1, .6], c: [.42, .52, .38], r2: 24, reach: 17, zone: 2, by: 'night' }, { p: Dw(5.2, 4.6, .4), c: [.62, .13, .06], r2: 1.6, reach: 8, zone: 2, wrap: .2, by: 'sign' },
  { p: [-4.2, 4.3, 10.6], c: [2.9, 2.3, 1.3], r2: 6, reach: 14, zone: 3, wrap: .15, by: 'street' }, { p: [-8.2, 4.4, 14.5], c: [2.6, 1.95, 1], r2: 4, reach: 13, by: 'street' }, { p: [-7.2, 4.4, 24], c: [3.2, 2.4, 1.25], r2: 5, reach: 16, by: 'street' }, { p: [-9.5, 4.4, 36], c: [3, 2.2, 1.1], r2: 6, reach: 18, by: 'street' },
  { p: [-3, 9, 20], c: [.5, .66, .6], r2: 60, reach: 34, wrap: .4, zone: 5, by: 'night' }, { p: Dw(0, 5, -8.5), c: [.32, .3, .16], r2: 30, reach: 22, wrap: .4, by: 'night' }]
const N = 22, uLP = new Float32Array(N * 4), uLC = new Float32Array(N * 4), uLE = new Float32Array(N * 4), uLK = new Float32Array(N * 4), uLC1 = new Float32Array(N), uLM = new Float32Array(6 * 16), uLB = new Float32Array(12)
LAMPS.maps.forEach((m, i) => { uLM.set(m.matrix, i * 16); uLB[i * 2] = m.bias })
const ORDER = all => { const g = [[], [], []]; for (const l of all) { const z = l.zone ?? 0, to = g[z === 1 ? 0 : z ? 2 : 1]; if (l.map !== undefined) to.splice(to.filter(o => o.map !== undefined).length, 0, l); else to.push(l) } return g }
// `small`: the lights that come and go, candles and the jukebox, as { p, c, r2, reach, zone }
export function lamps(H, small = []) {
  // First those that shine only inside the diner, then those that shine anywhere, then those that shine only outside; within each, first those that throw shadows. So nothing has to be asked about a lamp that cannot reach it.
  const by = { inside: H.inside, spill: H.inside * (1 - .88 * H.day), street: H.level[4], night: H.night, sign: H.level[1] }, span = [0, 0, 0, 0]; let n = 0
  for (const [k, group] of ORDER([...list, ...small]).entries()) { for (const l of group) { const k_ = l.by ? by[l.by] : 1; if (n === N) break; if (k_ < .01) continue
    uLP.set([...l.p, l.r2], n * 4); uLC.set([...l.c.map(v => v * k_), l.reach], n * 4); uLE.set([l.wrap ?? 0, l.zone ?? 0, l.map ?? -1, l.none ?? 1], n * 4); uLK.set([...(l.axis ?? [0, 1, 0]), l.c0 ?? 0], n * 4); uLC1[n] = l.c1 ?? 1; n++; if (l.map !== undefined) span[k ? 3 : 2]++ } if (k < 2) span[k] = n }
  return { uLights: n, uSpan: span, uLP, uLC, uLE, uLK, uLC1, uLM, uLB } // uSpan: end of the first group, end of the second, how many of the first and of the third throw shadows
}
// Two views from the sun: one close about the pavement, one of the whole avenue.
const boxes = [[[-.8, 1.4, 9.4], 9], [[-6, 5, 24], 44]], uSunM = new Float32Array(32)
export function sunViews(d) {
  const [X, Y, Z] = axes(d.map(v => -v)), DEPTH = 90
  boxes.forEach(([c, r], i) => uSunM.set([X[0] / r, Y[0] / r, Z[0] / DEPTH, 0, X[1] / r, Y[1] / r, Z[1] / DEPTH, 0, X[2] / r, Y[2] / r, Z[2] / DEPTH, 0, -dot(X, c) / r, -dot(Y, c) / r, -dot(Z, c) / DEPTH, 1], i * 16)); return uSunM
}
