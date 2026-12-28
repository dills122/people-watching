// The body: a pose says where hands, feet and hips go; this works out every joint and how each part of the cloth should follow.
// Body space is metres for a 1.75 m person: x to their left, y up, z the way they face.
const { sin, cos, sqrt, abs, max, min, hypot } = Math
const clamp = (x, a = 0, b = 1) => min(b, max(a, x))
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, along = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k]

const SLACK = .035 ** 2 // no knee or elbow ever locks quite straight, or it would snap as it did
// Two-bone reach: shoulder to hand or hip to foot, bending towards the pole. Also gives the axis the joint hinges on.
export function reach(a, t, l1, l2, pole) {
  let d = sub(t, a), L = hypot(...d); const m = (l1 + l2) * .995; if (L > m) { t = along(a, d, m / L); d = sub(t, a); L = m }
  const u = mul(d, 1 / L), c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * L), -l1, l1), h = sqrt(max(0, l1 * l1 - c * c) + SLACK), p = norm(sub(pole, mul(u, dot(pole, u)))), e = along(along(a, u, c), p, h)
  return { e, t, n: cross(u, p), u: norm(sub(e, a)), f: norm(sub(t, e)) }
}
export const ARM = [.285, .25], LEG = [.425, .42], HS = 1.12
export function joints(p, { fem = 0, b = 1 } = {}) {
  const pel = p.pel || [0, .95, 0], lean = p.lean || 0, side = p.side || 0, l2 = lean + (p.slouch || 0), tw = p.twist || 0, pt = p.pt ?? tw * .3
  const u1 = norm([sin(side), cos(side) * cos(lean), sin(lean)]), u2 = norm([sin(side * 1.3), cos(l2), sin(l2)]), mid = along(pel, u1, .26), nb = along(mid, u2, .26)
  let ax = [cos(tw), 0, -sin(tw)]; ax = norm(sub(ax, mul(u2, dot(ax, u2)))); const fw = cross(ax, u2); let hx = [cos(pt) * cos(p.pr || 0), sin(p.pr || 0), -sin(pt) * cos(p.pr || 0)]
  const lz = norm(cross(hx, u1)), F0 = [norm(cross(u1, lz)), u1, lz], F1 = [ax, u2, fw], sh = (fem ? .14 : .165) * b
  const SL = add(along(nb, ax, sh), mul(u2, -.062 + (p.shl ?? p.shrug ?? 0))), SR = add(along(nb, ax, -sh), mul(u2, -.062 + (p.shr ?? p.shrug ?? 0)))
  const hy = p.hy || 0, hp = p.hp || 0, hr = p.roll || 0, U0 = norm(add(mul(u2, .35), [0, .65, 0])), fa = norm(sub(fw, mul(U0, dot(fw, U0)))), xa = cross(U0, fa), f0 = add(mul(fa, cos(hy)), mul(xa, sin(hy))), HF = add(mul(f0, cos(hp)), mul(U0, -sin(hp))); let HU = add(mul(U0, cos(hp)), mul(f0, sin(hp))), HX = cross(HU, HF)
  if (hr) { const a = add(mul(HX, cos(hr)), mul(HU, sin(hr))); HU = add(mul(HU, cos(hr)), mul(HX, -sin(hr))); HX = a }
  const HB = along(nb, norm(add(u2, U0)), .07), H = add(add(HB, mul(HU, .098)), mul(HF, .018))
  const hipL = add(along(pel, hx, .088 * b), [0, -.035, 0]), hipR = add(along(pel, hx, -.088 * b), [0, -.035, 0])
  const legL = reach(hipL, p.fl || [.1, .08, .02], ...LEG, p.kl || [.15, .1, 1]), legR = reach(hipR, p.fr || [-.1, .08, 0], ...LEG, p.kr || [-.15, .1, 1])
  const armL = reach(SL, p.hl || [sh + .075, .82, .06], ...ARM, p.el || [.4, -1, -.5]), armR = reach(SR, p.hr || [-sh - .075, .82, .06], ...ARM, p.er || [-.4, -1, -.5])
  return { p, pel, mid, nb, F0, F1, H, FH: [HX, HU, HF], SL, SR, hipL, hipR, legL, legR, armL, armR, sh }
}
// ---- turns, as quaternions
const quat = ([X, Y, Z]) => { const t = X[0] + Y[1] + Z[2]; let q; if (t > 0) { const s = .5 / sqrt(t + 1); q = [(Y[2] - Z[1]) * s, (Z[0] - X[2]) * s, (X[1] - Y[0]) * s, .25 / s] } else if (X[0] > Y[1] && X[0] > Z[2]) { const s = 2 * sqrt(1 + X[0] - Y[1] - Z[2]); q = [.25 * s, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s] } else if (Y[1] > Z[2]) { const s = 2 * sqrt(1 + Y[1] - X[0] - Z[2]); q = [(Y[0] + X[1]) / s, .25 * s, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s] } else { const s = 2 * sqrt(1 + Z[2] - X[0] - Y[1]); q = [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, .25 * s, (X[1] - Y[0]) / s] } return q }
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]
const conj = q => [-q[0], -q[1], -q[2], q[3]], half = (a, b, k = .5) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => v * (1 - k) + b[i] * s * k), l = hypot(...q); return q.map(v => v / l) }
const limb = (n, d) => { const X = norm(sub(n, mul(d, dot(n, d)))); return [X, d, cross(X, d)] }
const footing = (pitch, yaw) => { const Z = [sin(yaw) * cos(pitch), -sin(pitch), cos(yaw) * cos(pitch)], Y = [sin(yaw) * sin(pitch), cos(pitch), cos(yaw) * sin(pitch)]; return [cross(Y, Z), Y, Z] }
export function handFrame(arm, g, roll = 0, w = 1) { const d = g ? w < 1 ? norm(add(mul(arm.f, 1 - w), mul(norm(g), w))) : norm(g) : arm.f, F = limb(arm.n, d); if (!roll) return F; const c = cos(roll), s = sin(roll); return [add(mul(F[0], c), mul(F[2], -s)), F[1], add(mul(F[2], c), mul(F[0], s))] }

// Cloth follows these: [turn, joint]. The in-between ones sit at half the bend, so elbows and knees keep their roundness.
export const CLOTH = ['pel', 'spine', 'chest', 'shL', 'upL', 'elL', 'foL', 'shR', 'upR', 'elR', 'foR', 'hiL', 'thL', 'knL', 'snL', 'hiR', 'thR', 'knR', 'snR']
// Heads, hands and feet are carried whole.
export const WHOLE = ['neck', 'nod', 'head', 'haL', 'haR', 'ftL', 'toL', 'ftR', 'toR']
export const BONE = Object.fromEntries([...CLOTH, ...WHOLE].map((n, i) => [n, i])), BONES = CLOTH.length + WHOLE.length
export const REST = fem => ({ pel: [0, .95, 0], fl: [.13, .08, 0], fr: [-.13, .08, 0], hl: [(fem ? .14 : .165) + .35, 1.03, .03], hr: [-(fem ? .14 : .165) - .35, 1.03, .03] })
function turns(j) {
  const chest = quat(j.F1), pel = quat(j.F0), uL = quat(limb(j.armL.n, j.armL.u)), fL = quat(limb(j.armL.n, j.armL.f)), uR = quat(limb(j.armR.n, j.armR.u)), fR = quat(limb(j.armR.n, j.armR.f)), tL = quat(limb(j.legL.n, j.legL.u)), sL = quat(limb(j.legL.n, j.legL.f)), tR = quat(limb(j.legR.n, j.legR.u)), sR = quat(limb(j.legR.n, j.legR.f))
  return { q: { pel, chest, upL: uL, foL: fL, upR: uR, foR: fR, thL: tL, snL: sL, thR: tR, snR: sR }, at: { pel: j.pel, spine: j.mid, chest: j.mid, shL: j.SL, upL: j.SL, elL: j.armL.e, foL: j.armL.e, shR: j.SR, upR: j.SR, elR: j.armR.e, foR: j.armR.e, hiL: j.hipL, thL: j.hipL, knL: j.legL.e, snL: j.legL.e, hiR: j.hipR, thR: j.hipR, knR: j.legR.e, snR: j.legR.e } }
}
const BETWEEN = { spine: ['pel', 'chest'], shL: ['chest', 'upL'], elL: ['upL', 'foL'], shR: ['chest', 'upR'], elR: ['upR', 'foR'], hiL: ['pel', 'thL'], knL: ['thL', 'snL'], hiR: ['pel', 'thR'], knR: ['thR', 'snR'] }
const rests = new Map()
function rest(d) { const k = d.fem + ':' + d.b; if (!rests.has(k)) { const j = restOf(d), t = turns(j); t.nb = j.nb; t.H = j.H; for (const n in t.q) t.q[n] = conj(t.q[n]); rests.set(k, t) } return rests.get(k) }
export const restOf = d => joints({ ...REST(d.fem), hl: [(d.fem ? .14 : .165) * d.b + .35, 1.03, .03], hr: [-(d.fem ? .14 : .165) * d.b - .35, 1.03, .03] }, d)

// Writes one 3 x 4 matrix per bone into out, already carried into the world: M = { x, y, z, yaw, s }.
export function bones(out, at, j, d, M) {
  const R = rest(d), T = turns(j), c = cos(M.yaw) * M.s, s = sin(M.yaw) * M.s; let o = at
  const put = (r, t) => { // r: rows of a rotation, t: translation, in body space
    for (let k = 0; k < 4; k++) { const x = k < 3 ? r[k] : t[0], y = k < 3 ? r[3 + k] : t[1], z = k < 3 ? r[6 + k] : t[2]; out[o + k] = c * x + s * z + (k === 3 ? M.x : 0); out[o + 4 + k] = M.s * y + (k === 3 ? M.y : 0); out[o + 8 + k] = -s * x + c * z + (k === 3 ? M.z : 0) } o += 12 }
  const rows = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]
  const turn = {}; for (const n in T.q) turn[n] = qmul(T.q[n], R.q[n]); for (const n in BETWEEN) turn[n] = half(turn[BETWEEN[n][0]], turn[BETWEEN[n][1]])
  for (const n of CLOTH) { const r = rows(turn[n]), a = R.at[n], b = T.at[n]; put(r, [b[0] - r[0] * a[0] - r[1] * a[1] - r[2] * a[2], b[1] - r[3] * a[0] - r[4] * a[1] - r[5] * a[2], b[2] - r[6] * a[0] - r[7] * a[1] - r[8] * a[2]]) }
  const whole = (F, a, k = 1) => put([F[0][0] * k, F[1][0] * k, F[2][0] * k, F[0][1] * k, F[1][1] * k, F[2][1] * k, F[0][2] * k, F[1][2] * k, F[2][2] * k], a), p = j.p
  const from = (r, a, b) => put(r, [b[0] - r[0] * a[0] - r[1] * a[1] - r[2] * a[2], b[1] - r[3] * a[0] - r[4] * a[1] - r[5] * a[2], b[2] - r[6] * a[0] - r[7] * a[1] - r[8] * a[2]])
  const fh = quat(j.FH); from(rows(half(quat(j.F1), fh, .5)), R.nb, j.nb); from(rows(fh), R.H, j.H); whole(j.FH, j.H, d.hs || 1)
  whole(handFrame(j.armL, p.gl, p.rl, p.wgl), j.armL.t); whole(handFrame(j.armR, p.gr, p.rr, p.wgr), j.armR.t)
  for (const [l, pitch, yaw, toe] of [[j.legL, p.flp || 0, p.fly || 0, p.tl], [j.legR, p.frp || 0, p.fry || 0, p.tr]]) { const F = footing(pitch, yaw), G = footing(pitch + (toe ?? 0), yaw); whole(F, l.t); whole(G, add(l.t, add(mul(F[2], .085), mul(F[1], -.06)))) }
}
// Where something held sits, in the world: hand 'L' or 'R', offset in the hand's own frame.
export function grip(j, M, which, off = [0, .07, 0]) { const a = which === 'L' ? j.armL : j.armR, F = handFrame(a, which === 'L' ? j.p.gl : j.p.gr, which === 'L' ? j.p.rl : j.p.rr, which === 'L' ? j.p.wgl : j.p.wgr), q = add(a.t, add(add(mul(F[0], off[0]), mul(F[1], off[1])), mul(F[2], off[2]))), c = cos(M.yaw) * M.s, s = sin(M.yaw) * M.s; return [M.x + c * q[0] + s * q[2], M.y + M.s * q[1], M.z - s * q[0] + c * q[2]] }

// ---- walking. The feet stay where story/walk.js has planted them; the rest of the body goes along with them.
// at: { yaw, phase, pace }, q: where the body is { x, z, y, yaw, s }, steps: the two feet, from feet()
const herm = (a, b, ma, mb, t) => { const t2 = t * t, t3 = t2 * t; return a * (2 * t3 - 3 * t2 + 1) + ma * (t3 - 2 * t2 + t) + b * (3 * t2 - 2 * t3) + mb * (t3 - t2) }, soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const HEEL = [-.055, .08], BALL = [.1, .078], BACK = -.045, ST = .62
export function gait(at, steps, q, o = {}) {
  const s = q.s, v = min(1.35, at.pace / s), cy = cos(q.yaw), sy = sin(q.yaw), w2 = o.width ?? .072, [ox, oz] = o.aside || [0, 0]
  const local = (p, side) => { const x = p.x + ox + side * w2 * s * cos(p.yaw) - q.x, z = p.z + oz - side * w2 * s * sin(p.yaw) - q.z; return [(x * cy - z * sy) / s, (x * sy + z * cy) / s + BACK, (p.y - q.y) / s] }
  const foot = (F, side) => {
    const a = local(F.a, side), b = local(F.b, side), far = hypot(F.b.x - F.a.x, F.b.z - F.a.z) / s, k = min(1, far / .5), climb = abs(F.b.y - F.a.y) > .05, stride0 = hypot(F.a.x - F.was.x, F.a.z - F.was.z) / s, strike = F.first || abs(F.a.y - F.was.y) > .05 ? 0 : -.32 * min(1, v * v + .1) * min(1, stride0 / .5), push = F.last ? 0 : (climb ? .6 : .95 * min(1.1, v * .78 + .06)) * k, f = F.f
    const heel = (th, p) => [p[0], p[1] + HEEL[0] - HEEL[0] * cos(th) + HEEL[1] * sin(th), p[2] + HEEL[1] * cos(th) + HEEL[0] * sin(th)], ball = (th, p) => [p[0], p[1] + BALL[0] - BALL[0] * cos(th) + BALL[1] * sin(th), p[2] + .002 + BALL[1] * cos(th) + BALL[0] * sin(th)]
    if (f < .12) { const th = strike * (1 - soft(0, .12, f)); return { p: heel(th, a), th, toe: 0 } }
    if (f < ST) { const th = push * clamp((f - ST * .57) / (ST * .43)) ** 2.1; return { p: ball(th, a), th, toe: -th * .92 } }
    const u = (f - ST) / (1 - ST), land = climb ? 0 : -.32 * min(1, v * v + .1) * k, c0 = ball(push, a), c1 = heel(land, b), h = herm(0, 1, .3, .17, u), up = climb && F.b.y > F.a.y ? soft(0, .62, u) : climb ? soft(.05, 1, u) : u
    return { p: [c0[0] + (c1[0] - c0[0]) * h, c0[1] + (c1[1] - c0[1]) * h, c0[2] + (c1[2] - c0[2]) * up + (climb ? .06 : (.012 + .022 * min(1, v * v)) * k) * sin(Math.PI * u) ** 2], th: push * (1 - soft(0, .5, u)) + land * soft(.45, 1, u), toe: -push * .92 * (1 - soft(0, .35, u)) }
  }
  const l = foot(steps[0], 1), r = foot(steps[1], -1), w = Math.PI * (at.phase + ST), brisk = min(1, v * v), rolls = (o.roll ?? 1) * min(1, v * 1.6) * (1.45 - .45 * brisk), swing = (o.swing ?? 1) * (.012 + .16 * v * (.35 + .65 * brisk)), c = cos(w + .2), both = of => steps.reduce((n, F) => n + of(F) * sin(Math.PI * F.f) ** 2, 0), L = min(1.5, both(F => hypot(F.b.x - F.a.x, F.b.z - F.a.z)) / s), climb = min(1, both(F => abs(F.b.y - F.a.y)) / .16) // both feet count, each as far as it is into its stride, so nothing jumps when one lands
  const bob = -.017 * cos(2 * w - .8) * min(1.15, v), y0 = .953 - .018 * climb - .0135 * L * L * min(1, v), A = (o.fem ? .14 : .165) * (o.b || 1) + .05, up = c => .845 + .1 * swing + .24 * swing * max(0, -c) + .06 * swing * max(0, c)
  return {
    pel: [.016 * sin(w) * rolls, y0 + bob, 0], lean: .008 + .046 * v * v + .07 * climb + (o.lean || 0), pt: -.13 * v * c, twist: .11 * v * c, pr: .03 * sin(w) * rolls, side: -.02 * sin(w) * rolls,
    fl: [l.p[0], l.p[2], l.p[1]], flp: l.th, tl: l.toe, fly: .1, fr: [r.p[0], r.p[2], r.p[1]], frp: r.th, tr: r.toe, fry: -.1, kl: [.06, .1, 1], kr: [-.06, .1, 1],
    hl: [A - .035 * max(0, -c), up(c), .05 - swing * c * 1.2], hr: [-A + .035 * max(0, c), up(-c), .05 + swing * c * 1.2], hp: .02 * cos(2 * w) * min(1, v), hy: .04 * c * min(1, v)
  }
}
