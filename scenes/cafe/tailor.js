// Dresses the jointed body once, in its REST pose: soft forms for flesh and cloth, the bones each point follows,
// and the brush strokes that will live on the surface and travel with it. Used by bake.js only.
import { add, sub, mul, dot, cross, norm, along, len, clamp, smooth, lerp, mixv, sin, cos, sqrt, max, min, abs, exp, hypot, atan2, PI, floor, rng, N1, N2, col } from './maths.js'
import { MESH, soft, smin, smax, rc, ell, rbox, loft, uni } from './studio.js'
import { B, restRig } from './rig.js'
import { SLOTS } from './slots.js'

// Palette slots a figure carries with it, so one cut of clothes can be worn in many colours.
const SLOT = Object.fromEntries(SLOTS.map((k, i) => [k, i]))

const segT = (p, a, b) => { const d = sub(b, a); return dot(sub(p, a), d) / dot(d, d) }
export function dress(o) {
  const J = restRig(o), { pel, mid, nb, H, SL, SR, eL, eR, wL, wR, kL, kR, aL, aR, hipL, hipR, F0, F1, u1, u2, ax, fw, FH } = J
  const fem = !!o.fem, b = o.b || 1, HS = J.HS, rx = fem ? .92 : 1, bulk = o.bulk ?? .012, parts = [], c = o.has || {}
  const box = (r, ...v) => [[0, 1, 2].map(i => min(...v.map(a => a[i])) - r), [0, 1, 2].map(i => max(...v.map(a => a[i])) + r)]
  // f form, region(p) -> [slot, brightness], weigh(p) -> [[bone, weight]...], lay(p, n) -> stroke direction, brush { w, l, gap }
  const put = (f, r, h, v, region, weigh, lay, brush = {}) => { const [lo, hi] = box(r, ...v); MESH.length = 0; const m = soft(f, lo, hi, h * (o.res || (h < .012 ? 1.3 : 1.85)), 0); if (m) parts.push({ f: brush.shell || f, lo, hi, cap: brush.cap, P: m.P, N: m.N, I: m.I, region, weigh, lay, brush }); MESH.length = 0 }
  const S = SLOT, one = s => () => [s, 1]
  // --- which bones a point follows
  const skirtW = p => { const x = p[0], h = (hipL[1] - p[1]) / (hipL[1] - kL[1]), a = smooth(.0, .5, h), l = smooth(.75, 1.25, h), s = smooth(-.11, .11, x); return [[B.pel, 1 - a], [B.suL, a * (1 - l) * s], [B.suR, a * (1 - l) * (1 - s)], [B.slL, a * l * s], [B.slR, a * l * (1 - s)]] }
  const legW = p => { const x = p[0], a = smooth(pel[1] + .0, hipL[1] - .1, p[1]), s = smooth(-.03, .03, x), k = smooth(kL[1] + .055, kL[1] - .055, p[1]); return [[B.pel, 1 - a], [B.thL, a * s * (1 - k)], [B.thR, a * (1 - s) * (1 - k)], [B.shL, a * s * k], [B.shR, a * (1 - s) * k]] }
  const trunkW = p => { if (p[1] < pel[1] - .02) return skirtW(p); const t = smooth(pel[1] + .0, mid[1] + .1, p[1]); return [[B.pel, 1 - t], [B.chest, t]] }
  const headW = p => { const t = smooth(nb[1] - .02, nb[1] + .06, p[1]), h = smooth(H[1] - .15 * HS, H[1] - .07 * HS, p[1]); return [[B.chest, 1 - t], [B.neck, t * (1 - h)], [B.head, t * h]] }
  const isHead = () => [[B.head, 1]]
  // --- shoes
  const foot = (a, bone, s) => { const hl = add(a, [0, -.042, -.045]), tt = add(a, [0, -.052, fem ? .125 : .155]), heel = fem ? rc(add(a, [0, -.05, -.05]), add(a, [0, -.07, -.05]), .02, .015) : null, f0 = uni(.03, rc(hl, tt, .038, .03), rc(a, add(a, [0, .02, -.005]), .036, .036)), f = (x, y, z) => { let d = smax(f0(x, y, z), a[1] - .079 - y, .006); return heel ? min(d, heel(x, y, z)) : d }; put(f, .07, .0115, [hl, tt, a], p => [S.shoe, p[1] < a[1] - .066 ? .5 : 1], () => [[bone, 1]], () => [0, 0, 1], { w: .02, l: .06 }) }
  foot(aL, B.ftL); foot(aR, B.ftR)
  // --- trousers, or stockings and a skirt
  const skirted = o.skirt !== undefined
  if (!skirted) {
    const hem = o.wide || .078, short = o.shorts, end = (k, a) => short ? along(k, sub(a, k), .12) : add(a, [0, .012, 0]), fold = (x, y, z) => .0045 * sin(y * 34 + 5 * sin(x * 13 + z * 9)) * smooth(.8, .3, y) + .0035 * cos(abs(x) * 60) * smooth(.9, .6, y)
    const f = uni(.018, uni(.05, rc(hipL, kL, .094 * b, .08), rc(kL, end(kL, aL), .077, hem)), uni(.05, rc(hipR, kR, .094 * b, .08), rc(kR, end(kR, aR), .077, hem))), hips = ell(along(pel, u1, .02), [.165 * b * rx, .13, .12 * b], F0)
    const y0 = short ? 0 : .035
    put((x, y, z) => max(smin(f(x, y, z), hips(x, y, z), .05) + fold(x, y, z), y0 - y), .17, .0175, [hipL, hipR, kL, kR, aL, aR, pel], p => [S.leg, 1 + .08 * sin(p[1] * 34 + 5 * sin(p[0] * 13 + p[2] * 9))], legW, () => [0, 1, 0], { w: .034, l: .17 })
  }
  if (skirted || o.shorts) { const calf = (k, a) => uni(.04, rc(k, along(k, sub(a, k), .45), .052, .05), rc(along(k, sub(a, k), .45), a, .05, .031)); put(uni(.02, calf(kL, aL), calf(kR, aR)), .08, .0135, [kL, kR, aL, aR], one(S.stocking), legW, () => [0, 1, 0], { w: .022, l: .1 }) }
  const hang = o.hang || [o.fold ?? .012, o.pleats || 9]
  if (skirted) {
    const A = along(pel, u1, .13), Bt = [0, o.skirt, 0], w = o.flare || .2, s = loft(A, Bt, [.138 * b * rx, .115 * b], [w * b, w * .86 * b], [1, 0, 0], hang[1], hang[0], o.fseed || 1, o.bow ?? .25)
    put((x, y, z) => s(x, y, z) - .004, .3, .018, [A, Bt], p => [S.skirt, 1 + .16 * cos(atan2(p[2], p[0]) * hang[1] + (o.fseed || 1)) * smooth(.9, .4, p[1])], skirtW, () => [0, 1, 0], { w: .036, l: .2 })
  }
  // --- coat, jacket, waistcoat, sleeves
  const chest = ell(along(mid, u2, .09), [(fem ? .137 : .165) * b + bulk, .2, (fem ? .108 : .118) * b + bulk], F1), belly = ell(add(along(pel, u1, .14), mul(fw, .012 * (b - 1) * 10)), [(fem ? .118 : .148) * b + bulk, .17, (fem ? .1 : .115) * (b * b) + bulk], F0), hips = ell(along(pel, u1, .02), [.162 * b + bulk, .13, .122 * b + bulk], F0)
  const yoke = uni(.05, rc(SL, along(nb, u2, -.03), .05 + bulk * .4, .062), rc(SR, along(nb, u2, -.03), .05 + bulk * .4, .062)), neckbit = rc(along(nb, u2, -.05), along(nb, u2, .015), .085, .058)
  const bust = fem && !o.child ? uni(.04, ell(add(along(mid, u2, .115), add(mul(fw, .085), mul(ax, .06))), [.06, .062, .05], F1), ell(add(along(mid, u2, .115), add(mul(fw, .085), mul(ax, -.06))), [.06, .062, .05], F1)) : null
  const trunk = (x, y, z) => { let d = smin(smin(chest(x, y, z), belly(x, y, z), .09), hips(x, y, z), .07); d = smin(d, yoke(x, y, z), .07); d = smin(d, neckbit(x, y, z), .04); if (bust) d = smin(d, bust(x, y, z) + (o.flat ?? 1 ? .02 : 0), .05); return d }
  const sr = o.sleeve || .05, puff = o.cuff ?? .78, arm = (s, e, w) => uni(.03, rc(s, e, sr + .012, sr), rc(e, w, sr, sr * puff)), armL = arm(SL, eL, wL), armR = arm(SR, eR, wR)
  let tail = null, tv = []; const long = o.coat || 0
  if (long) { const A = along(pel, u1, .16), Bt = [0, pel[1] - long, -.006], k = clamp(long / .8), w = (o.coatW || .2) + .02 * k; tail = loft(A, Bt, [.142 * b + bulk, .122 * b + bulk], [w * b, w * .84 * b], [1, 0, 0], 7, .011, (o.fseed || 1) * 3, .3); tv = [add(Bt, [.22, 0, .22]), add(Bt, [-.22, 0, -.22])] }
  const crease = (x, y, z) => .003 * sin(y * 42 + 6 * sin(x * 11 - z * 8)), arms = (x, y, z) => min(armL(x, y, z), armR(x, y, z)), torso = (x, y, z) => { const d = trunk(x, y, z); return tail ? smin(d, tail(x, y, z), .06) : d }
  const bodyF = (x, y, z) => smin(torso(x, y, z), arms(x, y, z), .03) + crease(x, y, z)
  const nm = o.front, deep = o.deep || .3
  const bodyRegion = p => {
    const q = sub(p, nb), u = dot(q, ax), v = dot(q, u2), w = dot(q, fw), sleeve = arms(...p) < torso(...p) - .004, k = 1 + .1 * sin(p[1] * 42 + 6 * sin(p[0] * 11 - p[2] * 8))
    if (sleeve) return [c.sleeve ? S.sleeve : S.top, k]
    if (w > .015 && nm) {
      const a = abs(u), V = .012 + .078 * clamp((v + deep) / deep)
      if (nm === 'open' || nm === 'vest') {
        if (v > -deep && a < V) { if (c.tie && (a < (v > -.06 ? .024 : .017 - v * .035) || nm === 'vest' && v > -.055 && a < .05)) return [S.tie, 1]; return [S.shirt, 1] }
        if (v > -deep - .02 && a < V + .036) return [S.top, 1.4]
        if (a < .007) return [S.top, .45]
        if (c.trim && a < .05 && a > .026 && abs(((v * 9) % 1 + 1) % 1 - .5) < .16 && v < -deep) return [S.trim, 1]
      } else if (nm === 'shirt') {
        if (c.tie && a < (v > -.06 ? .022 : .015 - v * .05) && v > -.34) return [S.tie, 1]
        if (o.braces && a > .066 && a < .1) return [S.trim, 1]
        if (a < .007) return [S.top, .72]; if (v > -.05 && a > .02) return [S.top, 1.15]
      } else if (nm === 'neck') { if (v > -.1 && a < .062 * clamp((v + .1) / .08)) return [S.skin, 1] }
    } else if (nm === 'shirt' && o.braces && abs(abs(u) - .02 - clamp(v + .4) * .19) < .017) return [S.trim, 1]
    if (c.trim && o.sash && v < -.42 && v > -.5) return [S.trim, 1]
    return [S.top, k]
  }
  const armDir = { L: norm(sub(eL, SL)), R: norm(sub(eR, SR)) }
  const bodyW = p => {
    const L = p[0] > 0, s = L ? SL : SR, e = L ? eL : eR, f = L ? armL : armR, d = L ? armDir.L : armDir.R, along1 = dot(sub(p, s), d)
    const wa = smooth(-.04, .045, torso(...p) - f(...p)) * smooth(-.05, .075, along1), wf = smooth(-.05, .05, dot(sub(p, e), d)), base = trunkW(p).map(([i, w]) => [i, w * (1 - wa)])
    return [...base, [L ? B.uaL : B.uaR, wa * (1 - wf)], [L ? B.faL : B.faR, wa * wf]]
  }
  const bodyLay = p => { const L = p[0] > 0; return arms(...p) < torso(...p) - .004 ? (L ? armDir.L : armDir.R) : norm([.22 * p[0] * 5, 1, 0]) }
  put(bodyF, .2, .0165, [pel, nb, SL, SR, eL, eR, wL, wR, ...tv], bodyRegion, bodyW, bodyLay, { w: .034, l: .15 })
  if (o.bare) put(uni(.02, rc(mixv(eL, wL, .1), wL, .042, .03), rc(mixv(eR, wR, .1), wR, .042, .03)), .06, .012, [eL, wL, eR, wR], one(S.skin), bodyW, bodyLay, { w: .02, l: .07 })
  if (c.collar) put(uni(.05, rc(add(along(nb, ax, .075), mul(fw, -.05)), add(add(along(nb, u2, -.02), mul(fw, .09)), mul(ax, .05)), .05, .045), rc(add(along(nb, ax, -.075), mul(fw, -.05)), add(add(along(nb, u2, -.02), mul(fw, .09)), mul(ax, -.05)), .05, .045), rc(add(along(nb, ax, .075), mul(fw, -.055)), add(along(nb, ax, -.075), mul(fw, -.055)), .052, .052)), .1, .014, [nb, SL, SR], one(S.collar), () => [[B.chest, 1]], p => norm([-p[2], .1, p[0]]), { w: .024, l: .06 })
  if (c.scarf) put(uni(.04, ell(along(nb, u2, .035), [.08, .045, .082], F1), rc(add(along(nb, u2, .0), mul(fw, .085)), add(along(nb, u2, -.22), add(mul(fw, .15), mul(ax, .03))), .035, .03)), .1, .012, [nb, add(along(nb, u2, -.24), mul(fw, .16))], one(S.scarf), () => [[B.chest, 1]], p => p[1] < nb[1] - .05 ? [0, 1, 0] : norm([-p[2], .2, p[0]]), { w: .024, l: .07 })
  if (o.apron) {
    const A = along(pel, u1, .1), hem = [0, o.apron, .015], s = loft(A, hem, [.15 * b * rx + .036 + (skirted ? .012 : 0), .125 * b + .042], [(o.flare || .17) + .04, (o.flare || .15) * .9 + .085], [1, 0, 0], 8, .01, 1.3, .85), wrap = o.wrap ?? -.03
    const solid = (x, y, z) => smax(max(s(x, y, z), o.apron - y), wrap - z, .012); put(solid, .3, .0165, [A, hem], p => [S.apron, p[1] > A[1] - .03 ? .82 : 1 + .06 * cos(atan2(p[2], p[0]) * 8 + 1.3)], skirtW, () => [0, 1, 0], { w: .036, l: .2, under: (x, y, z) => y > o.apron + .03 && solid(x, y, z) < 0, shell: (x, y, z) => { const d = solid(x, y, z); return max(d, -d - .02) }, cap: (p, n) => p[2] < wrap + .012 && n[2] < -.75 || n[1] < -.8 })
  }
  if (o.bib) put((x, y, z) => { const q = [x - nb[0], y - nb[1], z - nb[2]], a = abs(dot(q, ax)), v = dot(q, u2); return max(trunk(x, y, z) - .01, a - .1, v + .13, -.45 - v, .02 - dot(q, fw)) }, .12, .012, [nb, pel, along(mid, fw, .12)], one(S.apron), trunkW, () => [0, 1, 0], { w: .03, l: .12 })
  // --- hands: palm, four fingers and a thumb; the fingers fold about their knuckles
  const hand = (Bh, Bf, F, w, sgn) => {
    const q = (x, y, z) => { const v = [x - w[0], y - w[1], z - w[2]]; return [dot(F[0], v), dot(F[1], v), dot(F[2], v)] }, palm = rbox([0, 0, .05], [.036, .0165, .046], .016), wr = rc([0, 0, -.03], [0, 0, .02], .026, .027), th = uni(.01, rc([sgn * .022, .006, .022], [sgn * .047, .014, .058], .0145, .0115), rc([sgn * .047, .014, .058], [sgn * .046, .02, .087], .0115, .009)), fg = [-1.5, -.5, .5, 1.5].map((i, n) => rc([i * .0178, 0, .084], [i * .0185, .004, .084 + [.058, .072, .069, .05][sgn > 0 ? n : 3 - n]], .0108, .0085)), four = uni(.004, ...fg)
    put((x, y, z) => { const [a, c1, d] = q(x, y, z); return smin(smin(smin(palm(a, c1, d), wr(a, c1, d), .02), th(a, c1, d), .012), four(a, c1, d), .012) }, .06, .0078, [w, along(w, F[2], .12)], () => [c.glove ? S.glove : S.skin, 1], p => { const d = q(...p)[2], f = smooth(.068, .092, d) * (abs(q(...p)[0] - sgn * .045) < .014 ? .15 : 1); return [[Bh, 1 - f], [Bf, f]] }, () => F[2], { w: .014, l: .045 })
  }
  hand(B.haL, B.fiL, J.out[B.haL], wL, 1); hand(B.haR, B.fiR, J.out[B.haR], wR, -1)
  // --- head
  const [HX, HU, HF] = FH, K = (x, y, z) => add(add(add(H, mul(HX, x * HS)), mul(HU, y * HS)), mul(HF, z * HS)), FS = FH.map(v => mul(v, 1 / HS)), HL = (x, y, z) => { const q = [x - H[0], y - H[1], z - H[2]]; return [dot(q, HX) / HS, dot(q, HU) / HS, dot(q, HF) / HS] }
  const jaw = (fem ? .92 : 1) * (o.jaw || 1), old = o.old, headF = uni(.035, ell(K(0, .035, -.012), [.073, .09, .092], FS), ell(K(0, -.04, .02), [.054 * jaw, .072, .068], FS), ell(K(0, -.092, .05), [.026 * jaw, .02, .022], FS)), nz = o.nose || 1, nose = fem ? rc(K(0, .005, .082), K(0, -.028, .094 + .004 * nz), .007, .0105) : rc(K(0, .008, .084), K(0, -.03, (old ? .104 : .098) + .004 * nz), .0095, .0135 * sqrt(nz))
  const ears = uni(.005, ell(K(.074, -.008, -.008), [.012, .03, .018], FS), ell(K(-.074, -.008, -.008), [.012, .03, .018], FS)), sock = uni(.004, ell(K(.031, .006, .098), [.02, .012, .02], FS), ell(K(-.031, .006, .098), [.02, .012, .02], FS)), neck = rc(along(nb, u2, -.03), K(0, -.07, -.02), .057 * (fem ? .85 : 1), .052 * (fem ? .86 : 1))
  const faceR = p => { const [x, y, z] = HL(...p), a = abs(x); if (c.beard && y < -.045 && z > -.02 && !(abs(y + .066) < .006 && a < .022)) return [S.beard, 1]; let k = 1; if (!fem && !c.beard && !o.child && y < -.045 && z > 0) k = .92; if (z > .045 && y > .004 && y < .028 && a < .052 && a > .014) k = .82; return [S.skin, k] }
  put((x, y, z) => smin(smin(smax(headF(x, y, z), -sock(x, y, z), .012), min(nose(x, y, z), ears(x, y, z)), .012), neck(x, y, z), .02), .16, .0092, [H, nb], faceR, headW, p => { const [x, y] = HL(...p); return norm(add(mul(HU, 1), mul(HX, -x * 9 * (y < 0 ? 1 : -1)))) }, { w: .02, l: .045 })
  if (c.beard) { const f = o.long === 'beard' ? ell(K(0, -.115, .045), [.05, .07, .035], FS) : ell(K(0, -.085, .035), [.052, .045, .042], FS); put((x, y, z) => { const q = HL(x, y, z); return max(f(x, y, z), q[1] + .052 + abs(q[0]) * -.45) }, .13, .0095, [K(0, -.09, .04)], one(S.beard), isHead, () => HU, { w: .012, l: .04 }) }
  // --- hair and hats
  const hs = o.hair ?? (o.hat === 'scarf' ? 'none' : fem ? 'bob' : 'short'), pl = (n, d) => (x, y, z) => { const q = HL(x, y, z); return q[0] * n[0] + q[1] * n[1] + q[2] * n[2] - d }
  const hairLay = p => { const [x, y, z] = HL(...p); return y > .06 ? norm(add(mul(HF, 1), mul(HU, .2))) : norm(add(mul(HU, 1), mul(HF, .25))) }, hb = { w: .014, l: .06 }, hairP = (f, r = .14) => put(f, r * HS / 1.1, .0095, [H], p => [S.hair, 1 + .25 * sin(p[0] * 190 + p[1] * 60)], isHead, hairLay, hb)
  if (hs === 'short') { const s = ell(K(0, .035, -.016), [.08, .097, .1], FS), a = pl([0, -.75, .66], -.012); hairP((x, y, z) => { const q = HL(x, y, z); return max(s(x, y, z), min(a(x, y, z), max(q[2] - .004, -.04 - q[1]))) }) }
  if (hs === 'bald') { const s = ell(K(0, .015, -.02), [.081, .062, .096], FS), a = pl([0, .3, .95], 0); hairP((x, y, z) => max(s(x, y, z), a(x, y, z))) }
  if (hs === 'bob' || hs === 'wave' || hs === 'bun' || hs === 'long') { const s = uni(.03, ell(K(0, .035, -.018), hs === 'wave' ? [.095, .1, .11] : [.085, .1, .104], FS), hs === 'bun' ? ell(K(0, .02, -.12), [.045, .045, .04], FS) : ell(K(0, hs === 'long' ? -.08 : -.045, -.035), [hs === 'wave' ? .1 : .086, hs === 'long' ? .11 : .075, .072], FS)), cut = hs === 'bun' ? pl([0, -.6, .8], 0) : pl([0, -.42, .9], .018); hairP((x, y, z) => max(s(x, y, z), cut(x, y, z)) + .002 * sin(y * 130 + x * 40), .22) }
  hat(o.hat, o)
  function hat(kind) {
    if (!kind) return
    const E = (cx, cy, cz, a, b1, d) => ell([cx, cy, cz], [a, b1, d]), go = (f, band, r = .2, lay) => put((x, y, z) => { const q = HL(x, y, z); return f(q[0], q[1], q[2]) * HS }, r * HS, .0115, [K(0, .04, 0)], p => { const q = HL(...p); return band && band(q[0], q[1], q[2]) ? [S.band, 1] : [S.hat, 1] }, isHead, lay || (p => { const [x, y, z] = HL(...p); return norm(add(mul(HX, -z), add(mul(HF, x), mul(HU, .05)))) }), { w: .022, l: .075 })
    if (kind === 'cloche') { const d = E(0, .045, -.008, .099, .1, .115), fl = (x, y, z) => { const t = clamp((.012 - y) / .05), rr = .097 + t * .024; return (sqrt((x / rr) ** 2 + ((z + .008) / (rr * 1.13)) ** 2) - 1) * rr }, tilt = .5; go((x, y, z) => { const s = y - z * tilt - .008; return smax(min(d(x, y, z), max(fl(x, s, z), abs(s) - .026)), -s - .03, .01) }, (x, y, z) => { const s = y - z * tilt - .008; return s > .012 && s < .04 || (x > .06 && s > 0 && s < .065 && z > 0) }) }
    if (kind === 'cap') { const a = E(0, .1, 0, .112, .036, .125), d = E(0, .07, -.01, .088, .05, .103), v = E(0, .055, .1, .066, .011, .05); go((x, y, z) => { const s = y - z * .16 + .01; return min(smin(a(x, s, z), max(d(x, s, z), -s + .045), .03), v(x, y + (z - .1) * .45, z)) }) }
    if (kind === 'newsboy') { const a = E(0, .108, -.01, .128, .047, .138), d = E(0, .07, -.01, .089, .05, .103), v = E(0, .052, .1, .07, .011, .055); go((x, y, z) => { const s = y - z * .1; return min(smin(a(x, s, z), max(d(x, s, z), -s + .045), .03), v(x, y + (z - .1) * .45, z)) }) }
    if (kind === 'bowler') { const d = E(0, .062, -.005, .088, .108, .104), e = E(0, .06, 0, .125, .011, .15); go((x, y, z) => min(max(d(x, y, z), .055 - y), e(x, y - 2.2 * x * x + .4 * z * z, z)), (x, y, z) => y > .062 && y < .088 && x * x + z * z * .75 < .0092) }
    if (kind === 'top') { const e = E(0, .06, 0, .125, .011, .15); go((x, y, z) => { const r = sqrt(x * x + (z / 1.14) ** 2); return min(max(r - .088 - .1 * (y - .1) ** 2, abs(y - .13) - .08), e(x, y - 2.2 * x * x + .4 * z * z, z)) }, (x, y, z) => y > .062 && y < .092 && x * x + z * z * .75 < .0092, .26) }
    if (kind === 'boater') go((x, y, z) => { const r = sqrt(x * x + (z / 1.14) ** 2), s = y - z * .06; return min(max(r - .092, abs(s - .095) - .038), max(r - .152, abs(s - .057) - .007)) }, (x, y, z) => { const s = y - z * .06; return s > .066 && s < .1 && x * x + (z / 1.14) ** 2 < .01 })
    if (kind === 'fedora' || kind === 'wide') { const wd = kind === 'wide' ? 1.22 : 1, e = E(0, .055, 0, .145 * wd, .01, .168 * wd); go((x, y, z) => { const t = clamp((y - .05) / .12), qx = lerp(.09, .066 - (z > .03 ? .012 : 0), t), qz = lerp(.106, .088, t), r = sqrt((x / qx) ** 2 + ((z + .004) / qz) ** 2), top = y - .165 - 5 * x * x + .022 * exp(-(x * x) / .0007); return min(smax((r - 1) * qx, max(top, .05 - y), .014), e(x, y + .28 * max(0, z) - .1 * max(0, -z) - 1.2 * x * x, z)) }, (x, y, z) => y > .06 && y < .09 && x * x + z * z * .75 < .0092, .24) }
    if (kind === 'peaked') { const t = E(0, .118, .005, .128, .026, .14), v = E(0, .058, .105, .072, .008, .05); go((x, y, z) => { const r = sqrt(x * x + (z / 1.14) ** 2), s = y - z * .12; return min(smin(t(x, s, z), max(r - .09, abs(s - .078) - .026), .02), v(x, y + (z - .1) * .6, z)) }, (x, y, z) => { const s = y - z * .12; return s > .055 && s < .085 || z > .088 && y < .075 }) }
    if (kind === 'scarf') { const a = E(0, .025, -.022, .092, .108, .108), n = E(0, -.075, -.01, .075, .05, .075), k = E(0, -.12, .05, .03, .025, .024); go((x, y, z) => min(max(smin(a(x, y, z), n(x, y, z), .05), z - .045 - max(0, y - .055) * 1.1), k(x, y, z)), null, .22) }
    if (kind === 'beret') { const a = E(.015, .098, -.02, .125, .036, .13); go((x, y, z) => smin(a(x, y + x * .25, z), max(sqrt(x * x + z * z) - .092, abs(y - .068) - .012), .02)) }
    if (kind === 'toque') go((x, y, z) => { const r = sqrt(x * x + (z / 1.1) ** 2); return smin(max(r - .09, abs(y - .09) - .04), ell([0, .17, -.005], [.12, .05, .12])(x, y, z), .03) })
    if (kind === 'bow') { const a = E(.05, .115, -.03, .05, .03, .02), d = E(-.05, .115, -.03, .05, .03, .02); go((x, y, z) => smin(a(x, y - x * .3, z), d(x, y + x * .3, z), .01)) }
  }
  // --- where the features sit on this head, in head units, for the live brush
  const surf = (x, y) => { for (let z = .15; z > .02; z -= .002) if (headF(...K(x, y, z)) < 0) return z; return .05 }, on = (x, y, d = 0) => [x, y, surf(x, y) + d], ew = fem ? .0185 : .017, my = -.068, mw = (fem ? .021 : .025)
  const eye = s => ({ line: [-1, -.4, .3, 1].map(t => on(s * (.032 + ew * t), .004 + .0068 * (1 - t * t) - .001 * t)), low: [-.8, 0, .8].map(t => on(s * (.032 + ew * t), .004 - .0062 * (1 - t * t))), iris: on(s * .032, .0035), brow: [[.012, .026], [.03, .034], [.054, .027]].map(([x, y]) => on(s * x, y)), bag: [on(s * .018, -.013), on(s * .032, -.017), on(s * .046, -.012)], fold: [on(s * .021, -.036), on(s * .034, -.052), on(s * .037, -.07)], cheek: on(s * .042, -.028), mous: [on(s * .003, -.05, .006), on(s * .02, -.053, .005), on(s * .036, -.06, .002)] })
  const face = { HS, fem, old: !!old, beard: !!c.beard, mous: !!c.mous, glasses: !!o.glasses, eyes: [eye(1), eye(-1)], bridge: [on(0, .012, .006), [0, -.02, (old ? .106 : .098) + .012]], under: [on(-.014, -.041, .004), [0, -.044, .1], on(.014, -.041, .004)], side: [1, -1].map(s => [on(s * .012, .016), on(s * .014, -.012), [s * .016, -.034, .092]]), mouth: [-1, -.45, 0, .45, 1].map(t => on(t * mw, my)), lower: [-.6, 0, .6].map(t => on(t * mw, my - .0085)), upper: [-.6, 0, .6].map(t => on(t * mw, my + .0045)), chin: on(0, -.105) }
  return finish(parts, J, o, face)
}

// Turn the parts into vertices, triangles and strokes.
function finish(parts, J, o, face) {
  const R = rng(o.seed || 7), all = (x, y, z, skip) => { let d = 9; for (const q of parts) { if (q === skip || x < q.lo[0] - .08 || y < q.lo[1] - .08 || z < q.lo[2] - .08 || x > q.hi[0] + .08 || y > q.hi[1] + .08 || z > q.hi[2] + .08) continue; d = min(d, q.f(x, y, z)) } return d }
  const four = w => { const m = new Map(); for (const [i, v] of w) if (v > .004) m.set(i, (m.get(i) || 0) + v); const l = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((a, q) => a + q[1], 0); while (l.length < 4) l.push([0, 0]); return l.map(([i, v]) => [i, v / s]) }
  const ao = (p, n) => { let a = 0; for (const [h, k] of [[.03, .5], [.08, .35], [.18, .22]]) a += k * clamp((h - all(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h)) / h); return clamp(1 - a, .12, 1) }
  const verts = [], idx = [], strokes = [], under = parts.find(q => q.brush.under)?.brush.under // cloth beneath an apron is left out, so it can never come through
  for (const q of parts) {
    const base = verts.length, nv = q.P.length / 3, keep = new Int32Array(nv).fill(-1)
    // Forget what is buried inside another part.
    const buried = i => { const x = q.P[i * 3], y = q.P[i * 3 + 1], z = q.P[i * 3 + 2]; return all(x, y, z, q) < -.02 }
    const hid = Array.from({ length: nv }, (_, i) => buried(i))
    const hides = under && !q.brush.under && (q.brush.w || .03) > .025, capped = i => q.cap && q.cap([...q.P.subarray(i * 3, i * 3 + 3)], [...q.N.subarray(i * 3, i * 3 + 3)]) || hides && under(q.P[i * 3], q.P[i * 3 + 1], q.P[i * 3 + 2])
    for (let t = 0; t < q.I.length; t += 3) { const v = [q.I[t], q.I[t + 1], q.I[t + 2]]; if (v.every(i => hid[i]) || (q.cap || hides) && v.every(capped)) continue; for (const i of v) { if (keep[i] < 0) { keep[i] = verts.length; const p = [...q.P.subarray(i * 3, i * 3 + 3)], n = [...q.N.subarray(i * 3, i * 3 + 3)], [s, k] = q.region(p); verts.push({ p, n, s, k, w: four(q.weigh(p)), ao: ao(p, n) }) } idx.push(keep[i]) } }
    if (o.bare2) continue // the plain body, for shadows and distance
    // --- strokes, thrown evenly over the surface and thinned until they sit a brush apart
    const { w = .03, l = .12 } = q.brush, tri = [], cum = []; let area = 0
    for (let t = 0; t < q.I.length; t += 3) { const [a, b1, c1] = [0, 1, 2].map(e => [...q.P.subarray(q.I[t + e] * 3, q.I[t + e] * 3 + 3)]); if (hid[q.I[t]] || capped(q.I[t])) continue; area += len(cross(sub(b1, a), sub(c1, a))) / 2; tri.push([a, b1, c1]); cum.push(area) }
    const n = floor(area / (w * l) * 6), gx = w * 1.02, cell = new Map(), key = p => floor(p[0] / gx) + ',' + floor(p[1] / gx) + ',' + floor(p[2] / gx)
    for (let i = 0; i < n; i++) {
      const at = R() * area; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (cum[m] < at) lo = m + 1; else hi = m }
      let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v } const [a, b1, c1] = tri[lo], p = add(a, add(mul(sub(b1, a), u), mul(sub(c1, a), v)))
      const e = .004, nn = norm([q.f(p[0] + e, p[1], p[2]) - q.f(p[0] - e, p[1], p[2]), q.f(p[0], p[1] + e, p[2]) - q.f(p[0], p[1] - e, p[2]), q.f(p[0], p[1], p[2] + e) - q.f(p[0], p[1], p[2] - e)]); if (all(...p, q) < -.004) continue
      const [s, k] = q.region(p); let d = q.lay(p, nn); d = norm(sub(d, mul(nn, dot(d, nn)))); if (!(d[0] === d[0])) continue
      const side = cross(nn, d), ang = (R() - .5) * .5; d = norm(add(mul(d, cos(ang)), mul(side, sin(ang))))
      // Shorten the stroke where the colour changes, so ties, lapels and hat bands keep their edges.
      const same = z => q.f(...z) < .011 && q.region(z)[0] === s && abs(q.region(z)[1] - k) < .3, sz = .7 + R() * .6; let L = l * sz * .5, W = w * sz * .5; while (L > .004 && !(same(along(p, d, L)) && same(along(p, d, -L)))) L *= .72; const sd = cross(nn, d); while (W > .003 && !(same(along(p, sd, W)) && same(along(p, sd, -W)))) W *= .72
      const small = min(1, L * W * 4 / (w * l * .5)), r = lerp(w * .35, w * .8, small); let crowded = 0; const [ci, cj, ck] = key(p).split(',').map(Number); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (const g of cell.get((ci + x) + ',' + (cj + y) + ',' + (ck + z)) || []) if (g.s === s && len(sub(g.p, p)) < max(r, g.r)) crowded++
      if (crowded > 0) continue
      const g = { p, n: nn, d, s, k, W: max(W, .0035), L: max(L, .005), r, w: four(q.weigh(p)), ao: ao(p, nn), pri: R() - (small < .5 ? .25 : 0) }; strokes.push(g); const kk = key(p); cell.has(kk) ? cell.get(kk).push(g) : cell.set(kk, [g])
    }
  }
  strokes.sort((a, b) => a.pri - b.pri)
  return { verts, idx, strokes, face, rest: { fem: !!o.fem, b: o.b || 1, hs: J.HS } }
}
