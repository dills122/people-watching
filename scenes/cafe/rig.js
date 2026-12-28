// A jointed body. solve() turns a pose (where the hips, hands and feet go) into joints and bone frames.
// The bake dresses the body once in REST; the live painting asks for a new pose for everybody, every frame.
// Body space is metres for a person of 1.75 m: x to their left, y up, z the way they face.
import { add, sub, mul, dot, cross, norm, along, len, clamp, smooth, lerp, sin, cos, sqrt, max, min, abs, PI } from './maths.js'

export const BONES = 22, TH = .425, SHN = .42, UA = .285, FA = .25
export const B = { pel: 0, chest: 1, head: 2, uaL: 3, faL: 4, haL: 5, fiL: 6, uaR: 7, faR: 8, haR: 9, fiR: 10, thL: 11, shL: 12, ftL: 13, thR: 14, shR: 15, ftR: 16, suL: 17, slL: 18, suR: 19, slR: 20, neck: 21 }

export function reach(a, t, l1, l2, pole) {
  let d = sub(t, a), L = len(d); const m = (l1 + l2) * .997; if (L > m) { t = along(a, d, m / L); d = sub(t, a); L = m }
  const u = mul(d, 1 / (L || 1)), c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * L), -l1, l1), h = sqrt(max(0, l1 * l1 - c * c)), p = norm(sub(pole, mul(u, dot(pole, u))))
  return [along(along(a, u, c), p, h), t]
}
// The smallest turn that carries direction a onto direction b, applied to a frame. Limbs never wring their sleeves.
function carry(F, a, b) {
  const c = dot(a, b), v = cross(a, b), k = 1 / (1 + max(-.999, c))
  return [spin(F[0], v, c, k), spin(F[1], v, c, k), spin(F[2], v, c, k)]
}
function spin(x, v, c, k) { const X = x[0], Y = x[1], Z = x[2], a = v[0], b = v[1], e = v[2], d = (a * X + b * Y + e * Z) * k; return [X * c + (b * Z - e * Y) + a * d, Y * c + (e * X - a * Z) + b * d, Z * c + (a * Y - b * X) + e * d] }
const slerpF = (A, Bf, t) => { // near enough for the small angles between cloth and leg
  const u = 1 - t, a = A[0], b = Bf[0], c = A[1], e = Bf[1]; let p = c[0] * u + e[0] * t, q = c[1] * u + e[1] * t, r = c[2] * u + e[2] * t, l = sqrt(p * p + q * q + r * r) || 1; p /= l; q /= l; r /= l
  let x = a[0] * u + b[0] * t, y = a[1] * u + b[1] * t, z = a[2] * u + b[2] * t; const d = x * p + y * q + z * r; x -= p * d; y -= q * d; z -= r * d; l = sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l
  return [[x, y, z], [p, q, r], [y * r - z * q, z * p - x * r, x * q - y * p]]
}
const loc = (F, v) => [dot(F[0], v), dot(F[1], v), dot(F[2], v)], wor = (F, v) => { const [a, b, c] = F, x = v[0], y = v[1], z = v[2]; return [a[0] * x + b[0] * y + c[0] * z, a[1] * x + b[1] * y + c[1] * z, a[2] * x + b[2] * y + c[2] * z] }

// p: pel hips, lean, slouch, side, twist (shoulders), hip (hips yaw), drop (hip tilt), hy hp roll (head yaw, pitch, tilt),
//    fl fr ankles, flp frp foot pitch, fly fry foot yaw, hl hr wrists, el er elbow poles, gl gr hand directions, cl cr finger curl.
export function solve(p, o = {}) {
  const fem = !!o.fem, b = o.b || 1, pel = p.pel || [0, .945, 0], lean = p.lean || 0, side = p.side || 0, l2 = lean + (p.slouch || 0), tw = p.twist || 0, hw = p.hip ?? tw * .3, HS = o.hs || 1.2
  const u1 = norm([sin(side), cos(side) * cos(lean), sin(lean)]), u2 = norm([sin(side * 1.3), cos(l2), sin(l2)]), mid = along(pel, u1, .26), nb = along(mid, u2, .26 + (p.breath || 0) * .4)
  let ax = [cos(tw), 0, -sin(tw)]; ax = norm(sub(ax, mul(u2, dot(ax, u2)))); const fw = cross(ax, u2)
  let hx = norm([cos(hw), p.drop || 0, -sin(hw)]); const F0 = [norm(sub(hx, mul(u1, dot(hx, u1))))]; F0[1] = u1; F0[2] = cross(F0[0], u1); const F1 = [ax, u2, fw]
  const sh = (fem ? .14 : .165) * b, up = -.062 + (p.shrug || 0) + (p.breath || 0) * .5, SL = add(along(nb, ax, sh), mul(u2, up)), SR = add(along(nb, ax, -sh), mul(u2, up))
  // head
  const hy = p.hy || 0, hp = p.hp || 0, hr = p.roll || 0, U0 = norm(add(mul(u2, .35), [0, .65, 0])), fa = norm(sub(fw, mul(U0, dot(fw, U0)))), xa = cross(U0, fa), f0 = add(mul(fa, cos(hy)), mul(xa, sin(hy))), HF = add(mul(f0, cos(hp)), mul(U0, -sin(hp)))
  let HU = add(mul(U0, cos(hp)), mul(f0, sin(hp))), HX = cross(HU, HF); if (hr) { const a = add(mul(HX, cos(hr)), mul(HU, sin(hr))); HU = add(mul(HU, cos(hr)), mul(HX, -sin(hr))); HX = a }
  const HB = along(nb, norm(add(u2, U0)), .07), H = add(add(HB, mul(HU, .098)), mul(HF, .018))
  // limbs
  const fl = p.fl || [.1, .08, .02], fr = p.fr || [-.1, .08, 0], hipL = add(along(pel, F0[0], .088 * b), [0, -.035, 0]), hipR = add(along(pel, F0[0], -.088 * b), [0, -.035, 0])
  const [kL, aL] = reach(hipL, fl, TH, SHN, p.kl || [.12, .1, 1]), [kR, aR] = reach(hipR, fr, TH, SHN, p.kr || [-.12, .1, 1])
  const [eL, wL] = reach(SL, p.hl || [sh + .075, .82, .06], UA, FA, p.el || [.4, -1, -.5]), [eR, wR] = reach(SR, p.hr || [-sh - .075, .82, .06], UA, FA, p.er || [-.4, -1, -.5])
  return { p, o, pel, mid, nb, H, HB, HS, SL, SR, eL, eR, wL, wR, kL, kR, aL, aR, hipL, hipR, F0, F1, FH: [HX, HU, HF], u1, u2, ax, fw, sh, gL: null, gR: null }
}
const footF = (pitch, yaw) => { const d = [sin(yaw) * cos(pitch), -sin(pitch), cos(yaw) * cos(pitch)], n = [sin(yaw) * sin(pitch), cos(pitch), cos(yaw) * sin(pitch)]; return [cross(n, d), n, d] }
const handF = (e, w, g) => { const d = norm(g || sub(w, e)), si = norm(cross(d, [0, 1, .3])); return [si, cross(d, si), d] } // side, palm, along the fingers

// All bone frames: [X, Y, Z, origin] each. `rest` is the same list for the REST pose, needed to carry limbs without twisting.
export function frames(J, rest) {
  const { p, F0, F1 } = J, out = new Array(BONES), dir = (a, b) => norm(sub(b, a))
  const set = (i, F, O) => { out[i] = [F[0], F[1], F[2], O]; return F }
  set(0, F0, J.pel); set(1, F1, J.mid); set(2, J.FH, J.H); set(21, slerpF(F1, J.FH, .5), J.HB)
  const D0 = []; D0[B.uaL] = dir(J.SL, J.eL); D0[B.faL] = dir(J.eL, J.wL); D0[B.uaR] = dir(J.SR, J.eR); D0[B.faR] = dir(J.eR, J.wR); D0[B.thL] = dir(J.hipL, J.kL); D0[B.shL] = dir(J.kL, J.aL); D0[B.thR] = dir(J.hipR, J.kR); D0[B.shR] = dir(J.kR, J.aR)
  const chain = (i, parent, O) => {
    const Fp = out[parent]
    if (!rest) return set(i, [Fp[0], Fp[1], Fp[2]], O) // at rest every limb frame is simply its parent's
    return set(i, carry(Fp, wor(Fp, rest.lay[i]), D0[i]), O)
  }
  chain(B.uaL, B.chest, J.SL); chain(B.faL, B.uaL, J.eL); chain(B.uaR, B.chest, J.SR); chain(B.faR, B.uaR, J.eR)
  chain(B.thL, B.pel, J.hipL); chain(B.shL, B.thL, J.kL); chain(B.thR, B.pel, J.hipR); chain(B.shR, B.thR, J.kR)
  set(B.ftL, footF(p.flp || 0, p.fly || 0), J.aL); set(B.ftR, footF(p.frp || 0, p.fry || 0), J.aR)
  const aim = (g, k, e, w) => { if (!g || (k ?? 1) >= 1) return g; const f = norm(sub(w, e)), n = norm(g); return add(mul(f, 1 - k), mul(n, k)) } // glk, grk: how far a hand has turned from the line of the forearm to its own direction
  for (const [h, f, e, w, g, c, s] of [[B.haL, B.fiL, J.eL, J.wL, aim(p.gl, p.glk, J.eL, J.wL), p.cl ?? .45, 1], [B.haR, B.fiR, J.eR, J.wR, aim(p.gr, p.grk, J.eR, J.wR), p.cr ?? .45, -1]]) {
    const F = handF(e, w, g), pa = p[s > 0 ? 'pl' : 'pr'] || 0 // palm turn about the fingers' line
    const X = add(mul(F[0], cos(pa)), mul(F[1], sin(pa))), Y = add(mul(F[1], cos(pa)), mul(F[0], -sin(pa))); set(h, [X, Y, F[2]], w)
    const a = c * 1.5, kn = along(w, F[2], .078); set(f, [X, add(mul(Y, cos(a)), mul(F[2], -sin(a))), add(mul(F[2], cos(a)), mul(Y, sin(a)))], kn)
    J[s > 0 ? 'gL' : 'gR'] = along(add(w, mul(Y, .022)), F[2], .082)
  }
  // Skirts, coat tails and aprons hang from the hips, ride on the thighs and fall from the knees.
  const seat = smooth(.86, .66, J.pel[1]); J.seat = seat
  for (const [u, l, t, s, hip, k] of [[B.suL, B.slL, B.thL, B.shL, J.hipL, J.kL], [B.suR, B.slR, B.thR, B.shR, J.hipR, J.kR]]) {
    if (!rest) { set(u, F0, hip); set(l, F0, k); continue }
    const FU = set(u, slerpF(F0, out[t], lerp(.9, 1, seat)), hip), at = add(hip, wor(FU, rest.lay[u]))
    const down = slerpF(F0, [F0[0], [0, 1, 0], F0[2]], .6); set(l, slerpF(down, out[s], lerp(.42, .93, seat)), at)
  }
  J.out = out; J.dirs = D0
  return out
}
export const REST = o => ({ pel: [0, .945, 0], fl: [.105, .08, 0], fr: [-.105, .08, 0], hl: [.44, .98, .015], hr: [-.44, .98, .015], el: [.2, -.4, -1], er: [-.2, -.4, -1], cl: 0, cr: 0, kl: [0, 0, 1], kr: [0, 0, 1] })
// What never changes about somebody at rest: how each limb lies in its parent's frame (lay), and all the frames in one row of numbers (flat).
export function restRig(o) {
  const J = solve(REST(o), o); frames(J, null); J.lay = []; for (const [i, q] of [[B.uaL, B.chest], [B.faL, B.uaL], [B.uaR, B.chest], [B.faR, B.uaR], [B.thL, B.pel], [B.shL, B.thL], [B.thR, B.pel], [B.shR, B.thR]]) J.lay[i] = loc(J.out[q], J.dirs[i])
  for (const [u, l] of [[B.suL, B.slL], [B.suR, B.slR]]) J.lay[u] = loc(J.out[u], sub(J.out[l][3], J.out[u][3])); J.flat = Float64Array.from(J.out.flat(2)); return J
}
// Writes bone matrices (three rows each, world space) for a body at x, y, z with a yaw and a scale.
export function place(out, rest, x, y, z, yaw, S, dst, at) {
  const c = cos(yaw) * S, s = sin(yaw) * S, R = rest.flat
  for (let i = 0, a = at, r = 0; i < BONES; i++, a += 12, r += 12) {
    const F = out[i], A = F[0], B = F[1], C = F[2], O = F[3], a0 = A[0], a1 = A[1], a2 = A[2], b0 = B[0], b1 = B[1], b2 = B[2], c0 = C[0], c1 = C[1], c2 = C[2], ox = R[r + 9], oy = R[r + 10], oz = R[r + 11]
    // M = F * R^-1 : three columns, then where the bone starts
    let X, Y, Z, p, q, k; p = R[r]; q = R[r + 3]; k = R[r + 6]; X = a0 * p + b0 * q + c0 * k; Y = a1 * p + b1 * q + c1 * k; Z = a2 * p + b2 * q + c2 * k; dst[a] = c * X + s * Z; dst[a + 4] = Y * S; dst[a + 8] = c * Z - s * X; let U = O[0] - X * ox, V = O[1] - Y * ox, W = O[2] - Z * ox
    p = R[r + 1]; q = R[r + 4]; k = R[r + 7]; X = a0 * p + b0 * q + c0 * k; Y = a1 * p + b1 * q + c1 * k; Z = a2 * p + b2 * q + c2 * k; dst[a + 1] = c * X + s * Z; dst[a + 5] = Y * S; dst[a + 9] = c * Z - s * X; U -= X * oy; V -= Y * oy; W -= Z * oy
    p = R[r + 2]; q = R[r + 5]; k = R[r + 8]; X = a0 * p + b0 * q + c0 * k; Y = a1 * p + b1 * q + c1 * k; Z = a2 * p + b2 * q + c2 * k; dst[a + 2] = c * X + s * Z; dst[a + 6] = Y * S; dst[a + 10] = c * Z - s * X; U -= X * oz; V -= Y * oz; W -= Z * oz
    dst[a + 3] = c * U + s * W + x; dst[a + 7] = V * S + y; dst[a + 11] = c * W - s * U + z
  }
}
