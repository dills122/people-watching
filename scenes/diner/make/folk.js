// The people's bodies, clothes, heads, hair and hats, built once from distance fields in a plain standing pose,
// with every point told which bones it follows. live/rig.js bends them; live/folk.js paints them.
import { soft, take, rc, ell, rbox, loft, uni, smin, smax, smooth, clamp, lerp, norm, add, sub, mul, dot, cross, along, mixv, len } from './stage.js'
import { BONE, HS, restOf, handFrame } from '../live/rig.js'
import { KIND, SLOT } from '../live/dress.js'
const { sin, cos, sqrt, abs, min, max, hypot, atan2, exp, PI } = Math
const B = BONE

// ---- which bones a point follows, as [bone, weight] pairs
const chain = (names, cuts) => s => { // names n0..nk joined at cuts: each cut has a half-bend bone between
  const out = []; let left = 1
  for (const [i, [c, w]] of cuts.entries()) { const g = smooth(c - w, c + w, s), a = max(0, 1 - 2 * g), h = 1 - abs(2 * g - 1); out.push([names[i * 2], left * a], [names[i * 2 + 1], left * h]); left *= max(0, 2 * g - 1) }
  out.push([names[cuts.length * 2], left]); return out
}
const mixw = (a, b, t) => [...a.map(([n, w]) => [n, w * (1 - t)]), ...b.map(([n, w]) => [n, w * t])]
const trunkAt = y => chain(['pel', 'spine', 'chest'], [[1.18, .17]])(y)

// ---- collecting meshes
const book = []
let part = null
function put(f, lo, hi, h, tag, weigh, local) { // tag: [kind, slot, extra]; local: points are already in the carrying bone's own frame
  soft(f, lo, hi, h, 0); const [g] = take(); if (!g) throw new Error('Empty part in ' + part.name)
  part.bits.push({ P: g.P, N: g.N, I: g.I, tag, weigh, local })
}
const box3 = (r, ...v) => [[0, 1, 2].map(i => min(...v.map(a => a[i])) - r), [0, 1, 2].map(i => max(...v.map(a => a[i])) + r)]
const mesh = (name, o, fn) => { part = { name, ...o, bits: [] }; fn(); book.push(part) }

// ---- a suit of clothes: trunk with sleeves, trousers or skirt, whatever is worn over them
function outfit(name, o) {
  const fem = o.fem ? 1 : 0, b = o.b || 1, d = { fem, b }, J = restOf(d), res = o.res || .0155, { pel, mid, nb, F0, F1, SL, SR, hipL, hipR } = J, eL = J.armL.e, eR = J.armR.e, wL = J.armL.t, wR = J.armR.t, kL = J.legL.e, kR = J.legR.e, aL = J.legL.t, aR = J.legR.t, bulk = o.bulk || .012, rx = fem ? .92 : 1
  mesh(name, { fem, b }, () => {
    const arm = (s, S, e, w) => { const U = norm(sub(e, S)), D = norm(sub(w, e)), l = len(sub(e, S)), bis = norm(add(U, D)), side = s > 0 ? 'L' : 'R', c = chain(['chest', 'sh' + side, 'up' + side, 'el' + side, 'fo' + side], [[.015, .085], [l, .075]]); return p => { const q = sub(p, S), t = dot(q, U), k = l + dot(sub(p, e), bis); return c(t < l * .55 ? t : k) } }
    const wA = [arm(1, SL, eL, wL), arm(-1, SR, eR, wR)]
    const leg = (s, H, k, a) => { const U = norm(sub(k, H)), D = norm(sub(a, k)), l = len(sub(k, H)), bis = norm(add(U, D)), side = s > 0 ? 'L' : 'R', c = chain(['pel', 'hi' + side, 'th' + side, 'kn' + side, 'sn' + side], [[.03, .1], [l, .085]]); return p => { const t = dot(sub(p, H), U), q = l + dot(sub(p, k), bis); return c(t < l * .6 ? t : q) } }
    const wLeg = [leg(1, hipL, kL, aL), leg(-1, hipR, kR, aR)], legs = p => mixw(wLeg[1](p), wLeg[0](p), smooth(-.022, .022, p[0]))
    const hang = (p, k) => { const t = smooth(.97, .5, p[1]), L = smooth(-.11, .11, p[0]), low = smooth(.52, .2, p[1]) * .45; return [['pel', 1 - t * k], ['thL', t * k * L * (1 - low)], ['thR', t * k * (1 - L) * (1 - low)], ['snL', t * k * L * low], ['snR', t * k * (1 - L) * low]] } // skirts and coat tails swing with the thighs
    // legs
    if (o.skirt === undefined) {
      const hem = o.wide || .078, f = uni(.018, uni(.05, rc(hipL, kL, .092 * b, .078), rc(kL, along(aL, [0, 1, 0], -.012), .074, hem)), uni(.05, rc(hipR, kR, .092 * b, .078), rc(kR, along(aR, [0, 1, 0], -.012), .074, hem))), hips = ell(along(pel, [0, 1, 0], .02), [.165 * b * rx, .13, .12 * b], F0)
      const crease = (x, y, z) => -.0035 * exp(-(((abs(x) - .115) / .012) ** 2)) * smooth(.7, .4, y) * (z > 0 ? 1 : .6), break_ = (x, y, z) => .004 * sin(y * 60 + 5 * sin(x * 20)) * smooth(.26, .1, y)
      put((x, y, z) => max(smin(f(x, y, z), hips(x, y, z), .05) + crease(x, y, z) + break_(x, y, z), .035 - y), ...box3(.17, hipL, hipR, aL, aR, pel), res, [KIND.CLOTH, SLOT.LEG, 0], legs)
    } else {
      const shin = (k, a) => uni(.04, rc(k, along(k, sub(a, k), .42), .05, .052), rc(along(k, sub(a, k), .42), along(a, [0, 1, 0], -.01), .052, .031)); put(uni(.012, shin(kL, aL), shin(kR, aR)), ...box3(.09, kL, kR, aL, aR), .013, [KIND.SKIN, SLOT.STOCKING, 0], legs)
      const A = along(pel, [0, 1, 0], .12), Bt = [0, o.skirt, 0], w = o.flare || .2; put(loft(A, Bt, [.138 * b * rx, .115 * b], [w * b, w * .86], F0[0], o.pleats || 9, o.fold ?? .012, 1.3, o.bow ?? .25), ...box3(.34, A, Bt), res * 1.1, [KIND.CLOTH, SLOT.SKIRT, 1], p => hang(p, .82))
    }
    // trunk and sleeves
    const chest = ell(along(mid, [0, 1, 0], .09), [(fem ? .137 : .165) * b + bulk, .2, (fem ? .108 : .118) * b + bulk], F1), belly = ell(add(along(pel, [0, 1, 0], .14), [0, 0, .12 * (b - 1)]), [(fem ? .118 : .148) * b + bulk, .17, (fem ? .1 : .115) * b * b + bulk], F0), hips = ell(along(pel, [0, 1, 0], .02), [.162 * b + bulk, .13, .122 * b + bulk], F0), yoke = uni(.05, rc(SL, [0, nb[1] - .03, 0], .05 + bulk * .4, .062), rc(SR, [0, nb[1] - .03, 0], .05 + bulk * .4, .062)), neckbit = rc([0, nb[1] - .05, 0], [0, nb[1] + .012, 0], .085, .06), bust = fem ? uni(.04, ell([.06, mid[1] + .115, .085], [.06, .062, .05]), ell([-.06, mid[1] + .115, .085], [.06, .062, .05])) : null
    const trunk = (x, y, z) => { let q = smin(smin(chest(x, y, z), belly(x, y, z), .09), hips(x, y, z), .07); q = smin(q, yoke(x, y, z), .07); q = smin(q, neckbit(x, y, z), .04); if (bust) q = smin(q, bust(x, y, z), .05); return q }
    const sr = o.sleeve || .05, cut = o.short ? .5 : 1, sleeve = (S, e, w) => o.short ? rc(S, mixv(S, e, .55), sr + .012, sr + .006) : uni(.03, rc(S, e, sr + .012, sr), rc(e, along(w, norm(sub(w, e)), -.004), sr, sr * .84)), armL = sleeve(SL, eL, wL), armR = sleeve(SR, eR, wR), arms = (x, y, z) => min(armL(x, y, z), armR(x, y, z))
    let tail = null, low = pel; const long = o.coat || 0
    if (long) { const hy = pel[1] - long, k = clamp(long / .8), w = (o.coatW || .2) + .02 * k; low = [0, hy, 0]; tail = loft(along(pel, [0, 1, 0], .16), low, [.142 * b + bulk, .122 * b + bulk], [w * b, w * .86], F0[0], 7, .009, b * 3, .3) }
    const body = (x, y, z) => tail ? smin(trunk(x, y, z), tail(x, y, z), .06) : trunk(x, y, z), fold = (x, y, z) => .0028 * sin(y * 42 + 6 * sin(x * 11 - z * 8))
    const isArm = p => smooth(-.012, .03, trunk(...p) - arms(...p))
    put((x, y, z) => { const t = body(x, y, z), a = arms(x, y, z); let q = smin(t, a, .028) + fold(x, y, z); if (!long) q = max(q, (o.hem ?? .8) - y); return q }, ...box3(.17, SL, SR, wL, wR, nb, long ? add(low, [.24, .05, .24]) : [0, .8, 0], long ? add(low, [-.24, .05, -.24]) : [0, .8, 0]), res, [KIND.TRUNK, SLOT.TOP, isArm], p => { const a = isArm(p), t = p[1] < .9 && long ? hang(p, .8) : trunkAt(p[1]); return mixw(t, wA[p[0] > 0 ? 0 : 1](p), a) })
    // shirt cuffs or bare forearms
    if (o.short || o.bare) put(uni(.004, uni(.03, rc(mixv(SL, eL, .4), eL, .046, .042), rc(eL, wL, .044, .031)), uni(.03, rc(mixv(SR, eR, .4), eR, .046, .042), rc(eR, wR, .044, .031))), ...box3(.06, SL, eL, wL, SR, eR, wR), .012, [KIND.SKIN, SLOT.SKIN, 0], p => wA[p[0] > 0 ? 0 : 1](p))
    else if (o.cuff !== 0) put(uni(.004, rc(mixv(eL, wL, .9), along(wL, norm(sub(wL, eL)), .012), .038, .037), rc(mixv(eR, wR, .9), along(wR, norm(sub(wR, eR)), .012), .038, .037)), ...box3(.06, wL, wR), .011, [KIND.CLOTH, SLOT.SHIRT, 0], p => wA[p[0] > 0 ? 0 : 1](p))
    // collars
    const nk = p => trunkAt(p[1]), round = (r, y, h, tilt, open) => (x, yy, z) => { const s = yy - y - z * tilt, q = hypot(x, (z - .004) / 1.12), a = abs(q - r - .22 * max(0, s)) - .006; return max(a, abs(s) - h, open ? open - (abs(x) + max(0, -z) * 9 - z * .0) : -1) }
    if (o.collar === 'coat') put(uni(.05, rc([.075, nb[1], -.05], [.055, nb[1] - .02, .088], .05, .042), rc([-.075, nb[1], -.05], [-.055, nb[1] - .02, .088], .05, .042), rc([.075, nb[1], -.055], [-.075, nb[1], -.055], .052, .052)), ...box3(.09, SL, SR, nb), .013, [KIND.CLOTH, SLOT.COLLAR, 0], nk)
    if (o.collar === 'jacket') put(uni(.012, rc([.066, nb[1] + .022, -.045], [.052, nb[1] - .02, .072], .02, .016), rc([-.066, nb[1] + .022, -.045], [-.052, nb[1] - .02, .072], .02, .016), rc([.066, nb[1] + .022, -.045], [0, nb[1] + .026, -.07], .02, .021), rc([-.066, nb[1] + .022, -.045], [0, nb[1] + .026, -.07], .02, .021)), ...box3(.05, [.08, nb[1] - .05, .1], [-.08, nb[1] + .04, -.09]), .009, [KIND.CLOTH, SLOT.COLLAR, 0], nk)
    if (o.collar === 'shirt' || o.collar === 'jacket') put(uni(.006, rc([.058, nb[1] + .034, -.02], [.012, nb[1] + .004, .083], .015, .013), rc([-.058, nb[1] + .034, -.02], [-.012, nb[1] + .004, .083], .015, .013), rc([.058, nb[1] + .034, -.02], [0, nb[1] + .038, -.064], .015, .015), rc([-.058, nb[1] + .034, -.02], [0, nb[1] + .038, -.064], .015, .015)), ...box3(.035, [.07, nb[1] - .02, .1], [-.07, nb[1] + .05, -.08]), .0075, [KIND.CLOTH, SLOT.SHIRT, 0], nk)
    if (o.collar === 'wide') put((x, y, z) => { const q = hypot(x / .118, (z - .012) / .1), dome = nb[1] - .012 - .055 * q * q; return max(abs(y - dome - .012) - .008, q - 1 - .1 * cos(atan2(z, x) * 2), .062 - hypot(x, z * .95), abs(x) < .014 && z > 0 ? .004 : -1) }, [-.15, nb[1] - .12, -.13], [.15, nb[1] + .06, .15], .009, [KIND.CLOTH, SLOT.COLLAR, 0], p => mixw(nk(p), wA[p[0] > 0 ? 0 : 1](p), .0))
    if (o.collar === 'sailor') put((x, y, z) => { const t = trunk(x, y, z) - .009, back = max(z + .0, abs(x) - .15, nb[1] - .2 - y), v = max(-z, abs(abs(x) - .03 - .5 * max(0, nb[1] - .0 - y) * .55) - .028, nb[1] - .2 - y); return max(t, -trunk(x, y, z) - .004, min(back, v), y - nb[1] - .02) }, [-.19, nb[1] - .23, -.18], [.19, nb[1] + .05, .2], .0095, [KIND.CLOTH, SLOT.COLLAR, 0], nk)
    if (o.scarf) put(uni(.04, ell([0, nb[1] + .03, 0], [.084, .044, .088]), rc([.0, nb[1] + .0, .09], [.03, nb[1] - .22, .15 * b], .034, .03)), ...box3(.1, nb, [0, nb[1] - .24, .16]), .012, [KIND.CLOTH, SLOT.SCARF, 0], nk)
    if (o.apron) { // tied at the waist, down to o.apron above the ground
      const A = along(pel, [0, 1, 0], .1), hem = [0, o.apron, .015], s = loft(A, hem, [.15 * b * rx + .03 + (o.skirt !== undefined ? .01 : 0), .125 * b + .03], [(o.flare || .17) + .035, (o.flare || .15) * .85 + .08], F0[0], 8, .008, 1.3, .85), wrap = o.wrap ?? -.03
      put((x, y, z) => smax(max(s(x, y, z), o.apron - y), wrap - z, .012), ...box3(.3, A, hem), res, [KIND.CLOTH, SLOT.APRON, 0], p => hang(p, .82))
      if (o.bib) put((x, y, z) => { const q = trunk(x, y, z) - .009, v = y - nb[1]; return max(q, abs(x) - .1, v + .13, -.45 - v, .02 - z) }, [-.13, .98, 0], [.13, nb[1] - .1, .26], .012, [KIND.CLOTH, SLOT.APRON, 0], p => trunkAt(p[1]))
      put((x, y, z) => { const t = max(trunk(x, y, z), o.skirt !== undefined ? 0 : -1) - .017; return max(t, abs(y - 1.06) - .022, -t - .02) }, [-.24, 1.02, -.22], [.24, 1.1, .24], .012, [KIND.CLOTH, SLOT.APRON, 0], p => trunkAt(p[1]))
    }
    if (o.belt) put((x, y, z) => { const t = body(x, y, z) - .009; return max(t, abs(y - (o.belt === 1 ? 1.03 : o.belt)) - .02, -t - .02) }, [-.27, .96, -.25], [.27, 1.1, .27], .011, [KIND.CLOTH, SLOT.BELT, 0], p => trunkAt(p[1]))
  })
}

// ---- feet, hands: in the frame of the bone that carries them
function shoe(name, o = {}) {
  mesh(name, { local: 1 }, () => { const w = o.fem ? .85 : 1, f = uni(.03, rc([0, -.04, -.045], [0, -.052, o.fem ? .098 : .14], .038 * w, .031 * w), rc([0, 0, 0], [0, -.035, .05], .037 * w, .036 * w)), sole = rbox([0, -.071, .045], [.036 * w, .009, .12 * (o.fem ? .92 : 1)], .02), heel = o.fem ? rc([0, -.045, -.05], [0, -.074, -.055], .02, .012) : rbox([0, -.068, -.045], [.032, .012, .032], .008); put((x, y, z) => max(smin(min(sole(x, y, z), heel(x, y, z)), f(x, y, z), .008), -.0795 - y), [-.06, -.09, -.11], [.06, .05, .2], .0095, [KIND.CLOTH, SLOT.SHOE, 0], p => { const t = smooth(.06, .11, p[2]); return [['foot', 1 - t], ['toe', t]] }, 1) })
}
function hand(name, side, curl, o = {}) { // side +1: the left. Palm faces -x on the left, thumb towards -z.
  mesh(name, { local: 1 }, () => {
    const P = -side, fs = [], K = o.big || 1.08, v = (x, y, z) => [x * P * K, y * K, z * K]
    const palm = uni(.02, rbox(v(0, .045, 0), [.0135 * K, .05 * K, .036 * K], .013), rc(v(0, -.012, 0), v(0, .03, 0), .026 * K, .028 * K))
    for (let i = 0; i < 4; i++) { const z = -.0275 + i * .0183, l = [.036, .04, .038, .03][i], c = curl * (1 + i * .12), a = c * .7, b2 = a + c * 1.05, c2 = b2 + c * .8; let p = [0, .088 - abs(i - 1.2) * .003, z]; const step = (q, t, k) => [q[0] + sin(t) * k, q[1] + cos(t) * k, q[2] * 1.0]; const p1 = step(p, a, l), p2 = step(p1, b2, l * .72), p3 = step(p2, c2, l * .5); fs.push(rc(v(...p), v(...p1), .0098 * K, .0092 * K), rc(v(...p1), v(...p2), .0092 * K, .0083 * K), rc(v(...p2), v(...p3), .0083 * K, .0068 * K)) }
    const th = o.thumb ?? .35, t0 = [.004, .022, -.03], t1 = [.012 + .02 * th, .055, -.053 + .012 * th], t2 = [.018 + .045 * th, .085 - .01 * th, -.055 + .03 * th]; const thumb = uni(.006, rc(v(...t0), v(...t1), .0135 * K, .0112 * K), rc(v(...t1), v(...t2), .0112 * K, .008 * K)), fingers = uni(.0035, ...fs)
    put((x, y, z) => smin(smin(palm(x, y, z), fingers(x, y, z), .012), thumb(x, y, z), .012), [-.12, -.05, -.09], [.12, .23, .07], .0062, [KIND.SKIN, SLOT.HAND, 0], () => [['hand', 1]], 1)
  })
}

// ---- heads. Local to the head bone, scaled by HS.
const K = (x, y, z) => [x * HS, y * HS, z * HS], E = (c, r) => ell(K(...c), r.map(v => v * HS)), RC = (a, b, r, s) => rc(K(...a), K(...b), r * HS, s * HS)
const headAt = () => [['head', 1]]
function head(name, o = {}) {
  const fem = o.fem, w = o.w ?? 1, jaw = o.jaw ?? (fem ? .92 : 1), old = o.old, long = o.long ?? 1, soft_ = o.soft || 0, n = o.nose ?? 1
  mesh(name, { local: 1 }, () => {
    const skull = uni(.035, E([0, .035, -.012], [.073 * w, .09, .092]), E([0, -.04 * long, .02], [.054 * jaw * w, .072 * long, .068]), E([0, -.092 * long, .05], [.026 * jaw, .02, .022]), E([.038 * w, -.034, .052], [.022 + soft_ * .012, .026 + soft_ * .01, .024 + soft_ * .006]), E([-.038 * w, -.034, .052], [.022 + soft_ * .012, .026 + soft_ * .01, .024 + soft_ * .006]))
    const nose = fem ? uni(.006, RC([0, .008, .082], [0, -.026, .093 + .004 * n], .007, .0092), E([0, -.032, .088], [.0125, .0075, .011])) : uni(.006, RC([0, .01, .084], [0, -.028, (old ? .102 : .096) + .006 * n], .0088, .0118 * n), E([0, -.035, .09], [.0165 * n, .0088, .012])), ears = uni(.005, E([.074 * w, -.008, -.008], [.012, .031, .018]), E([-.074 * w, -.008, -.008], [.012, .031, .018])), sock = uni(.004, E([.031, .006, .098], [.02, .0125, .02]), E([-.031, .006, .098], [.02, .0125, .02])), brow = fem ? null : E([0, .028, .075], [.05, .009, .017]), lips = uni(.004, E([0, -.064, .081], [.0205, .0055, .0085]), E([0, -.074, .08], [.018, .006, .0085])), lid = uni(.004, E([.032, .0035, .072], [.0195, .0125, .0125]), E([-.032, .0035, .072], [.0195, .0125, .0125]))
    const chin2 = soft_ > .4 ? E([0, -.108, .018], [.05, .03, .045]) : null
    const f = (x, y, z) => { let d = skull(x, y, z); if (chin2) d = smin(d, chin2(x, y, z), .03); d = smax(d, -sock(x, y, z), .014); d = smin(d, lid(x, y, z), .006); if (brow) d = smin(d, brow(x, y, z), .016); d = smin(d, min(nose(x, y, z), ears(x, y, z)), .011); return smin(d, lips(x, y, z), .008) }
    put(f, K(-.11, -.15, -.13), K(.11, .15, .135), .0072, [KIND.FACE, SLOT.SKIN, 0], headAt, 1)
    // the neck starts in the collar and ends inside the jaw: it bends between the two
    const r = fem ? .046 : .056 * (o.neck ?? 1); part.neck = { r }
  })
}
function neck(name, r) { // built where the resting head stands; follows chest then head
  const J = restOf({ fem: 0, b: 1 }); mesh(name, { fem: 0, b: 1, neck: 1 }, () => { const a = [0, J.nb[1] - .05, 0], b = add(J.H, [0, -.06, -.025]); put(rc(a, b, r * 1.08, r), ...box3(.09, a, b), .011, [KIND.SKIN, SLOT.SKIN, 0], p => { const g = smooth(J.nb[1] + .0, J.H[1] - .07, p[1]); return [['chest', max(0, 1 - 2 * g)], ['nk', 1 - abs(2 * g - 1)], ['hd', max(0, 2 * g - 1)]] }) })
}
// A woollen scarf, round the neck over the collar, one end longer than the other down the front.
function muffler(name, fem) {
  const J = restOf({ fem, b: 1 }), n = J.nb[1]; mesh(name, { fem, b: 1 }, () => {
    const up = fem ? .052 : .034, ring = uni(.02, ell([0, n + up, .004], [fem ? .098 : .092, .036, fem ? .102 : .1]), ell([0, n + up - .026, .02], [fem ? .1 : .094, .03, fem ? .105 : .1])), knot = ell([.012, n + up - .034, fem ? .118 : .108], [.036, .034, .026])
    const end = (x0, lean, low, flat) => (x, y, z) => { const s = (n + up - .03 - y) / .2, at = (fem ? .112 + .062 * smooth(0, .7, s) - .012 * smooth(.8, 1.4, s) : .1 + .058 * smooth(0, 1, s)) + flat; return max(abs(x - x0 - lean * s) - .034 - .004 * sin(y * 40), abs(z - at) - .013, y - n - up + .02, n - low - y) - .004 }
    put(uni(.012, ring, knot, end(.022, .022, .27, 0), end(-.014, -.03, .19, -.006)), [-.16, n - .31, -.16], [.16, n + .16, .23], .0085, [KIND.CLOTH, SLOT.SCARF, 0], p => { const g = .7 * smooth(n - .02, n + .09, p[1]); return [['chest', 1 - g], ['nk', g]] })
  })
}
const pl = (n, d) => (x, y, z) => (x * n[0] + y * n[1] + z * n[2]) / HS - d
function hair(name, o) {
  mesh(name, { local: 1 }, () => {
    const k = o.kind, lock = (x, y, z) => .0018 * sin(x * 150 + 9 * sin(y * 24 + z * 17)) + .0012 * sin(z * 190 + y * 70); let f, lo = K(-.15, -.24, -.2), hi = K(.15, .17, .15)
    if (k === 'short') { const s = E([0, .035, -.016], [.0795, .0965, .0995]), a = pl([0, -.75, .66], -.012), back = (x, y, z) => max(z / HS - .004, -.045 - y / HS), burn = (x, y, z) => max(abs(z / HS - .008) - .012, abs(y / HS + .012) - .03, .06 - abs(x) / HS); f = (x, y, z) => max(s(x, y, z) + lock(x, y, z), min(a(x, y, z), back(x, y, z), burn(x, y, z))) }
    if (k === 'slick') { const s = uni(.02, E([0, .042, -.012], [.081, .098, .101]), E([.012, .108, .042], [.05, .024, .045])), a = pl([.12, -.8, .58], -.028), back = (x, y, z) => max(z / HS - .004, -.05 - y / HS); f = (x, y, z) => max(s(x, y, z) + lock(x * .4, y, z * .3) * .8, min(a(x, y, z), back(x, y, z))) }
    if (k === 'curly') { const s = E([0, .045, -.014], [.088, .1, .104]), a = pl([0, -.75, .66], -.022), back = (x, y, z) => max(z / HS - .004, -.05 - y / HS); f = (x, y, z) => max(s(x, y, z) + .0045 * sin(x * 105) * sin(y * 105) * sin(z * 105), min(a(x, y, z), back(x, y, z))) }
    if (k === 'fringe') { const s = E([0, .012, -.02], [.0815, .06, .096]), a = pl([0, .3, .95], 0); f = (x, y, z) => max(s(x, y, z) + lock(x, y, z), a(x, y, z)) }
    if (k === 'bob' || k === 'wave' || k === 'bun' || k === 'long' || k === 'tail') {
      const s = uni(.03, E([0, .035, -.018], k === 'wave' ? [.093, .1, .11] : [.085, .099, .104]), k === 'bun' ? E([0, .015, -.118], [.044, .044, .038]) : k === 'tail' ? RC([0, .02, -.11], [0, -.14, -.12], .04, .016) : E([0, k === 'long' ? -.08 : -.045, -.036], [k === 'wave' ? .101 : .087, k === 'long' ? .11 : .075, .072])), cut = k === 'bun' || k === 'tail' ? pl([0, -.6, .8], 0) : pl([0, -.42, .9], .018)
      f = (x, y, z) => { const part_ = k === 'wave' ? .006 * exp(-(((x / HS - .03) / .007) ** 2)) * (y > 0 ? 1 : 0) : 0, roll = k === 'wave' ? .0055 * sin(y / HS * 95 + 2.2 * sin(x / HS * 26)) : 0; return max(s(x, y, z) + lock(x, y, z) + part_ + roll, cut(x, y, z) + (k === 'wave' ? .006 * sin(y / HS * 95) : 0)) } }
    put(f, lo, hi, .0088, [KIND.HAIR, SLOT.HAIR, 0], headAt, 1)
  })
}
function hat(name, id, fn, h = .0085) { mesh('hat-' + name, { local: 1, hat: 1 }, () => { put((x, y, z) => fn(x / HS, y / HS, z / HS) * HS, K(-.18, -.16, -.2), K(.18, .2, .2), h, [KIND.HAT, SLOT.HAT, id], headAt, 1) }) }

export async function folk(save, packed) {
  // men
  outfit('jacket', { front: 1, collar: 'jacket', coat: .17, coatW: .172 })
  outfit('jacket-stout', { b: 1.13, collar: 'jacket', coat: .17, coatW: .175 })
  outfit('overcoat', { collar: 'jacket', coat: .52, bulk: .018 })
  outfit('overcoat-stout', { b: 1.12, collar: 'jacket', coat: .54, bulk: .018 })
  outfit('uniform', { b: 1.12, collar: 'jacket', coat: .33 })
  outfit('shirt', { b: 1.06, collar: 'shirt', cuff: 0, bare: 0, hem: .86 })
  outfit('kitchen', { b: 1.12, collar: 'shirt', cuff: 0, apron: .42, bib: 0 })
  outfit('sailor', { collar: 'sailor', cuff: 0, wide: .098, hem: .84 })
  // women
  outfit('dress', { fem: 1, collar: 'wide', skirt: .42, flare: .23, cuff: 0 })
  outfit('waitress', { fem: 1, collar: 'wide', skirt: .43, flare: .24, apron: .56, bib: 1, wrap: .06, short: 1, cuff: 0 })
  outfit('coat-w', { fem: 1, collar: 'coat', skirt: .4, flare: .22, coat: .5, coatW: .235, bulk: .016, cuff: 0 })
  outfit('dress-stout', { fem: 1, b: 1.17, collar: 'wide', skirt: .4, flare: .24, cuff: 0 })
  shoe('shoe'); shoe('shoe-w', { fem: 1 })
  for (const [n, s] of [['L', 1], ['R', -1]]) { hand('hand-' + n, s, .3); hand('grip-' + n, s, 1.05, { thumb: .9 }); hand('open-' + n, s, .1, { thumb: .1 }) }
  head('head-m'); head('head-lean', { w: .95, jaw: .94, long: 1.07, nose: 1.15 }); head('head-stout', { w: 1.07, jaw: 1.14, soft: .7, nose: 1.12 }); head('head-old', { old: 1, w: .98, jaw: .98, nose: 1.3, long: 1.03 })
  head('head-w', { fem: 1 }); head('head-round', { fem: 1, w: 1.04, jaw: 1.02, soft: .45 }); head('head-w-old', { fem: 1, old: 1, w: 1.03, jaw: 1.05, soft: .8, nose: 1.5 })
  neck('neck-m', .056); neck('neck-w', .046); muffler('muffler', 0); muffler('muffler-w', 1)
  for (const k of ['short', 'slick', 'curly', 'fringe', 'bob', 'wave', 'bun', 'long']) hair('hair-' + k, { kind: k })
  // hats; the two-tone ones say which band is which by their number in live/dress.js
  const e = (cx, cy, cz, a, b, d) => ell([cx, cy, cz], [a, b, d])
  { const b = e(0, .055, 0, .145, .009, .168); hat('fedora', 1, (x, y, z) => { const t = clamp((y - .05) / .12), rx = lerp(.09, .066 - (z > .03 ? .012 : 0), t), rz = lerp(.106, .088, t), r = sqrt((x / rx) ** 2 + ((z + .004) / rz) ** 2), top = y - .165 - 5 * x * x + .022 * exp(-(x * x) / .0007); return min(smax((r - 1) * rx, max(top, .05 - y), .014), b(x, y + .28 * max(0, z) - .1 * max(0, -z) - 1.2 * x * x, z)) }) }
  { const a = e(0, .1, 0, .112, .036, .125), b = e(0, .07, -.01, .088, .05, .103), v = e(0, .055, .1, .066, .011, .05); hat('cap', 2, (x, y, z) => { const s = y - z * .16 + .01; return min(smin(a(x, s, z), max(b(x, s, z), -s + .045), .03), v(x, y + (z - .1) * .45, z)) }) }
  { const a = e(0, .108, -.01, .128, .047, .138), b = e(0, .07, -.01, .089, .05, .103), v = e(0, .052, .1, .07, .011, .055); hat('newsboy', 2, (x, y, z) => { const s = y - z * .1; return min(smin(a(x, s, z), max(b(x, s, z), -s + .045), .03) + .002 * cos(atan2(x, z) * 8), v(x, y + (z - .1) * .45, z)) }) }
  { const t = e(0, .118, .005, .128, .026, .14), v = e(0, .058, .105, .072, .008, .05); hat('peaked', 3, (x, y, z) => { const r = sqrt(x * x + (z / 1.14) ** 2), s = y - z * .12; return min(smin(t(x, s, z), max(r - .09, abs(s - .078) - .026), .02), v(x, y + (z - .1) * .6, z)) }) }
  { const f = rbox([0, .1, -.005], [.05, .05, .11], .02); hat('paper', 0, (x, y, z) => f(x * (1 + max(0, y - .08) * 3), y - z * .12, z)) }
  hat('maid', 0, (x, y, z) => { const r = sqrt(x * x + (y - .02) ** 2); return max(abs(r - .128) - .02 - .003 * sin(atan2(y, x) * 26), abs(z - .02 + (y - .1) * .3) - .009, .09 - y) }, .0075)
  { const a = e(0, .025, -.022, .092, .108, .108), n = e(0, -.075, -.01, .075, .05, .075), k = e(0, -.12, .05, .03, .025, .024); hat('scarf', 0, (x, y, z) => min(max(smin(a(x, y, z), n(x, y, z), .05), z - .045 - max(0, y - .055) * 1.1), k(x, y, z))) }
  hat('pillbox', 0, (x, y, z) => { const r = sqrt(x * x + (z + .01) ** 2); return max(r - .082, abs(y + z * -.2 - .118) - .028) })
  hat('sailor', 4, (x, y, z) => { const r = sqrt(x * x + ((z + .006) / 1.1) ** 2), s = y - z * .12, up = max(abs(r - .1 - (s - .1) * .2) - .008, abs(s - .1) - .026), crown = e(0, .1, -.006, .092, .045, .102)(x, s, z); return min(up, max(crown, .075 - s)) })
  { const a = e(.015, .098, -.02, .125, .036, .13); hat('beret', 0, (x, y, z) => smin(a(x, y + x * .25, z), max(sqrt(x * x + z * z) - .092, abs(y - .068) - .012), .02)) }
  await pack(save, packed)
}

// ---- one file for all of them: 24 bytes a point
async function pack(save, packed) {
  const list = [], points = [], index = []; let v0 = 0, i0 = 0
  const LOCAL = { foot: 0, toe: 1, hand: 0, head: 0 } // carried bones are named again when a person is put together
  for (const m of book) {
    let n = 0, ni = 0; const start = v0
    for (const b of m.bits) {
      const c = b.P.length / 3, buf = new ArrayBuffer(c * 24), S = new Int16Array(buf), I8 = new Int8Array(buf), U8 = new Uint8Array(buf)
      for (let i = 0; i < c; i++) {
        const p = [b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2]], w = b.weigh(p).filter(a => a[1] > .004).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = w.reduce((s, a) => s + a[1], 0)
        for (let k = 0; k < 3; k++) { S[i * 12 + k] = Math.round(p[k] * 12000); I8[i * 24 + 8 + k] = Math.round(b.N[i * 3 + k] * 127) }
        let left = 255; w.forEach(([name, x], k) => { const q = k === w.length - 1 ? left : Math.round(x / sum * 255); left -= q; U8[i * 24 + 12 + k] = m.local ? LOCAL[name] : name === 'nk' ? B.neck : name === 'hd' ? B.nod : B[name]; U8[i * 24 + 16 + k] = q })
        U8[i * 24 + 20] = b.tag[0]; U8[i * 24 + 21] = b.tag[1]; const x = b.tag[2]; U8[i * 24 + 22] = typeof x === 'function' ? Math.round(x(p) * 255) : x
      }
      // wind every face the same way round, outward, so hidden sides can be skipped
      const I = b.I, P = b.P, N = b.N; for (let t = 0; t < I.length; t += 3) { const [a, c1, d] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], u = [0, 1, 2].map(k => P[c1 + k] - P[a + k]), v = [0, 1, 2].map(k => P[d + k] - P[a + k]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (x[0] * (N[a] + N[c1] + N[d]) + x[1] * (N[a + 1] + N[c1 + 1] + N[d + 1]) + x[2] * (N[a + 2] + N[c1 + 2] + N[d + 2]) < 0) { const w = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = w } }
      points.push(buf); index.push(b.I.map(i => i + n)); n += c; ni += b.I.length
    }
    if (n > 65535) throw new Error(m.name + ' is too fine')
    // two plainer versions of the same garment, for people far off and for shadows: points that share a small cube become one
    const whole = index.slice(-m.bits.length).flatMap(a => Array.from(a)), bufs = points.slice(-m.bits.length).flatMap(b => { const S = new Int16Array(b), U = new Uint8Array(b), out = []; for (let i = 0; i < S.length / 12; i++) out.push([S[i * 12] / 12000, S[i * 12 + 1] / 12000, S[i * 12 + 2] / 12000, U[i * 24 + 12] * 4096 + U[i * 24 + 20] * 64 + U[i * 24 + 21]]); return out })
    let edge = 0; for (let i = 0; i < whole.length; i += 30) edge += Math.hypot(...[0, 1, 2].map(k => bufs[whole[i]][k] - bufs[whole[i + 1]][k])); edge /= Math.ceil(whole.length / 30)
    const plainer = [2.2, 5].map(by => { const cell = edge * by, best = new Map(), home = bufs.map((p, i) => { const g = p.slice(0, 3).map(v => Math.floor(v / cell)), key = p[3] % 64 === SLOT.BELT && Math.floor(p[3] / 64) % 64 === 0 ? 'belt' + (by < 3 ? i : i % 4 ? g.join() : i) : g.join() + '/' + p[3], d = Math.hypot(...g.map((v, k) => (v + .5) * cell - p[k])), was = best.get(key); if (!was || d < was[1]) best.set(key, [i, d]); return key }), out = []; for (let i = 0; i < whole.length; i += 3) { const t = [0, 1, 2].map(k => best.get(home[whole[i + k]])[0]); if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) out.push(...t) } index.push(out); return out.length })
    list.push({ name: m.name, v: v0, n, i: i0, c: ni, far: [i0 + ni, plainer[0]], dim: [i0 + ni + plainer[0], plainer[1]], fem: m.fem, b: m.b, local: m.local, hat: m.hat }); v0 += n; i0 += ni + plainer[0] + plainer[1]
  }
  const flat = new Uint16Array(i0 + (i0 & 1)); let at = 0; for (const a of index) { flat.set(a, at); at += a.length }
  // like bytes together, each as the step from the last, so the file packs small
  const all = new Uint8Array(v0 * 24); { let o = 0; for (const b of points) { all.set(new Uint8Array(b), o); o += b.byteLength } }
  const S = new Uint16Array(all.buffer); const cols = []; for (let c = 0; c < 4; c++) { const hi = new Uint8Array(v0), lo = new Uint8Array(v0); let was = 0; for (let i = 0; i < v0; i++) { const d = (S[i * 12 + c] - was) << 16 >> 16, z = (d << 1 ^ d >> 31) & 65535; was = S[i * 12 + c]; hi[i] = z >> 8; lo[i] = z & 255 } cols.push(hi, lo) }
  for (let c = 8; c < 24; c++) { const o = new Uint8Array(v0); let was = 0; for (let i = 0; i < v0; i++) { o[i] = all[i * 24 + c] - was; was = all[i * 24 + c] } cols.push(o) }
  { const hi = new Uint8Array(i0), lo = new Uint8Array(i0); let was = 0; for (let i = 0; i < i0; i++) { const d = (flat[i] - was) << 16 >> 16, z = (d << 1 ^ d >> 31) & 65535; was = flat[i]; hi[i] = z >> 8; lo[i] = z & 255 } cols.push(hi, lo) }
  await save('folk.bin', packed(cols)); await save('folk.json', { points: v0, index: i0, list })
  console.log(v0, 'points', i0 / 3, 'faces')
}
