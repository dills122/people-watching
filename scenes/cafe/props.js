// Things: furniture, glasses, flowers, the cart, the bicycle, the taxi, animals. Built once by bake.js.
// Most forms come from concept/scene.js. Each is a function that builds meshes around the origin, standing on y = 0.
import { rng, lerp, clamp, sin, cos, abs, PI, floor, add, sub, norm, cross, mixv, N1, col, max, min, atan2, smooth, sqrt, mul, along } from './maths.js'
import { onC, onL, onR, COR, NL, NR } from './place.js'
import { MESH, addMesh, tp, tn, patch, box, lathe, ball, disc, cyl, tube, ring, soft, smin, rc, ell, rbox, uni, flat, mat, frame, at, glow } from './studio.js'

const mid = (a, b) => mixv(a, b, .5)
const IRON = flat('#1f2a26', { gloss: .3 }), BRASS = flat('#a9833f', { gloss: .8 }), CANE = flat('#b98a4a', { gloss: .15 })
const wove = (a, b) => { const A = col(a), Bc = col(b); return mat((q, u, v) => { const k = (floor(u * 9) + floor(v * 9)) % 3 === 0 ? Bc : A; q.r = k[0]; q.g = k[1]; q.b = k[2] }) }
const WEAVE = [wove('#e8d9ae', '#2f6b4f'), wove('#e8d9ae', '#a8352a')]

function chair(k) { // the sitter faces +z
  lathe(0, 0, 0, [[1e-4, .465], [.19, .465], [.205, .45], [.19, .435], [1e-4, .435]], CANE, { seg: 16 }); patch([-.13, .468, -.13], [.26, 0, 0], [0, 0, .26], WEAVE[k], { nu: 8, nv: 8 })
  for (const s of [-1, 1]) { tube([[s * .14, .44, .13], [s * .155, .2, .16], [s * .17, 0, .19]], .015, CANE); tube([[s * .19, 0, -.22], [s * .175, .22, -.185], [s * .16, .44, -.15], [s * .18, .7, -.2], [s * .13, .9, -.24], [0, .96, -.25]], .016, CANE) }
  ring([0, .22, 0], .16, .009, CANE, 'y', 0, 2 * PI, 18); patch([-.135, .54, -.175], [.27, 0, 0], [0, .33, -.055], WEAVE[k], { nu: 8, nv: 9 })
}
function table() { // marble top on an iron foot, 75 cm high
  lathe(0, 0, 0, [[1e-4, .752], [.2, .752], [.3, .75], [.315, .74], [.305, .722], [1e-4, .72]], flat('#e4ddd2', { gloss: .4, vary: .18 }), { seg: 28 }); lathe(0, 0, 0, [[.05, .72], [.022, .66], [.03, .4], [.022, .2], [.05, .1], [.03, .06]], IRON, { seg: 10 })
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; tube([[0, .12, 0], [cos(a) * .13, .09, sin(a) * .13], [cos(a) * .26, .015, sin(a) * .26]], .018, IRON) }
}
const cup = () => { disc(0, .008, 0, .07, flat('#f1ede2')); lathe(0, 0, 0, [[.022, .01], [.038, .035], [.045, .07], [.04, .068], [1e-4, .055]], mat((q, a, y, v) => { const c = v > .075 ? col('#4a2817') : col('#f4f0e6'); q.r = c[0]; q.g = c[1]; q.b = c[2] }), { seg: 12 }); ring([.052, .04, 0], .016, .005, flat('#f4f0e6'), 'z', 0, 2 * PI, 8) }
const cupHand = () => { lathe(0, 0, 0, [[.022, 0], [.038, .025], [.045, .06], [.04, .058], [1e-4, .045]], flat('#f4f0e6'), { seg: 12 }) }
const glass = c => (h = .13) => { lathe(0, 0, 0, [[.024, 0], [.03, h * .62], [1e-4, h * .62]], flat(c, { gloss: .8 }), { seg: 10 }); lathe(0, 0, 0, [[.0305, h * .6], [.033, h]], flat('#c9d2c8', { gloss: 1 }), { seg: 10 }) }
const wine = () => { lathe(0, 0, 0, [[.034, 0], [.008, .008], [.006, .06], [.03, .085], [.038, .115], [1e-4, .115]], mat((q, a, y) => { const c = y > .066 ? col('#7a1a22') : col('#cfd6cc'); q.r = c[0]; q.g = c[1]; q.b = c[2]; q.gloss = .9 }), { seg: 10 }); lathe(0, 0, 0, [[.038, .113], [.036, .15]], flat('#cfd6cc', { gloss: 1 }), { seg: 10 }) }
const bottle = c => () => lathe(0, 0, 0, [[.037, 0], [.038, .16], [.02, .21], [.014, .23], [.014, .285], [1e-4, .285]], mat((q, a, y) => { const k = y > .05 && y < .12 ? col('#e8dcb4') : col(c); q.r = k[0]; q.g = k[1]; q.b = k[2]; q.gloss = .9 }), { seg: 12 })
function tray() { lathe(0, 0, 0, [[1e-4, 0], [.2, 0], [.215, .022], [.208, .022], [.195, .007], [1e-4, .007]], flat('#c9cdc8', { gloss: .9 }), { seg: 26 }) }
// An open sheet, held from below at (+-.23, 0, 0); the reader is behind it at -z. The print is drawn on it stroke by stroke.
const PAPER = flat('#ebe4d1', { vary: .08 }), INKY = col('#4d4840')
function newspaper() { for (const [x0, dx, z0, dz] of [[-.29, .29, 0, .05], [0, .29, .05, -.05]]) { patch([x0, -.06, z0], [dx, 0, dz], [0, .4, .05], PAPER, { nu: 6, nv: 8 }); MESH[MESH.length - 1].brush = { w: .03, l: .12, cover: 1.6 } } }
const print = (S, R) => { for (const [x0, dx, z0, dz] of [[-.29, .29, 0, .05], [0, .29, .05, -.05]]) { const n = norm(cross([dx, 0, dz], [0, .4, .05])), d = norm([dx, 0, dz]), put = (u, v, L, W) => { for (const s of [1, -1]) S.push({ p: add([x0 + dx * u, -.06 + .4 * v, z0 + dz * u + .05 * v], mul(n, s * .004)), n: mul(n, s), d, rgb: [...INKY, 0], k: 1, W, L, w: [[0, 1], [0, 0], [0, 0], [0, 0]], ao: 1, pri: -.5 + R() * .1 }) }
  put(.5, .93, .1, .013); for (let c = 0; c < 3; c++) for (let r = 0; r < 11; r++) if (!(c === 1 && r > 2 && r < 7)) put(.18 + c * .32, .84 - r * .072, .033 - R() * .008, .0055); put(.5, .52, .036, .05) } }
const folded = () => { const P = flat('#e4dcc6'), I = flat('#6a655a'); box(0, 0, 0, .26, .34, .03, P); for (let i = 0; i < 6; i++) box(0, .1 - i * .04, .017, .2, .014, .004, I); box(0, .135, .017, .2, .03, .004, flat('#3b3833')) }
const notebook = () => { box(0, .008, 0, .3, .014, .2, flat('#f4efe0')); box(0, .004, 0, .31, .01, .21, flat('#2f3f5a')); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) box(s * .075, .017, -.07 + i * .026, .11, .002, .006, flat('#4a4a6a')) }
function dominoes() { const m = flat('#f4efe0'), d = flat('#2a2622'); for (let i = 0; i < 9; i++) { const x = -.17 + i * .042, z = (i % 3) * .045 - .05; box(x, .009, z, .038, .016, .02, m); box(x, .018, z, .004, .002, .018, d) } for (let i = 0; i < 4; i++) box(-.05 + i * .03, .02, .2, .024, .04, .01, m) }
const basket = () => { lathe(0, -.22, 0, [[.1, 0], [.135, .05], [.14, .13], [.13, .13], [.12, .04], [1e-4, .03]], flat('#b07a3a', { vary: .4 }), { seg: 16 }); tube([[-.13, -.1, 0], [-.09, 0, 0], [0, .03, 0], [.09, 0, 0], [.13, -.1, 0]], .012, CANE) }
const handbag = () => { box(0, -.16, 0, .06, .16, .24, flat('#8f5a24', { gloss: .3 })); box(0, -.1, 0, .068, .03, .1, BRASS); ring([0, -.08, 0], .065, .009, flat('#5a3a1a'), 'x', 0, PI, 10) }
const can = () => { cyl(0, -.16, 0, .078, 0, flat('#3f7a5a', { gloss: .5 }), { seg: 14 }); tube([[.05, -.12, 0], [.2, -.06, 0], [.33, .02, 0]], .015, flat('#3f7a5a')); ring([-.02, .01, 0], .055, .009, flat('#2f5a42'), 'z', 0, PI, 10); disc(.34, .03, 0, .03, flat('#8aa88a')) }
const pipe = () => { tube([[0, 0, -.02], [0, -.012, .06], [0, -.02, .1]], .007, flat('#2a1a10')); lathe(0, -.03, .115, [[.012, 0], [.021, .012], [.023, .05], [.016, .05], [1e-4, .04]], flat('#6a3a1c', { gloss: .4 }), { seg: 10 }) }
const pen = () => tube([[0, 0, 0], [.02, .12, -.05]], .006, flat('#1d1d28'))
const note = () => patch([-.06, 0, 0], [.12, 0, 0], [0, .15, .06], flat('#f0e6c8'), { nu: 2, nv: 3 })
const cloth = () => { const m = flat('#fbf6e8', { vary: .15 }); patch([-.07, .03, -.02], [.14, 0, .05], [0, -.36, .02], m, { nu: 4, nv: 6 }) }
const broom = () => { tube([[0, 1.45, 0], [0, .3, 0]], .014, flat('#8a6a42')); lathe(0, 0, 0, [[.13, 0], [.1, .12], [.04, .34], [.02, .38]], flat('#9a7a3a', { vary: .5 }), { seg: 10, ez: .5 }) }
const baguettes = () => { for (let i = 0; i < 3; i++) tube([[(i - 1) * .05, -.12, .01 * i], [(i - 1) * .055, .1, .03], [(i - 1) * .06, .42, .05 * i]], t => .033 * (1 - .5 * abs(2 * t - 1) ** 3), flat(i % 2 ? '#d8933a' : '#c87f2c', { vary: .3 })) }
const cane = () => { tube([[0, .04, 0], [0, -.4, 0], [0, -.86, 0]], .012, flat('#3a2018')); ring([0, .04, .035], .035, .012, flat('#3a2018'), 'x', 0, PI, 8) }
const pole = () => { tube([[0, -1, 0], [0, 1.6, 0]], .013, flat('#8a6a42')); ball(0, 1.63, 0, .03, BRASS) }
const bucketOf = (r, h) => lathe(0, 0, 0, [[1e-4, .005], [r * .75, 0], [r, h], [r * 1.06, h], [r * .92, h * .96], [1e-4, h * .9]], flat('#8a949a', { gloss: .4 }), { seg: 16 })
const greens = r => ball(0, 0, 0, r, flat('#3f6b35', { vary: .4 }))
const crate = () => { box(0, .09, 0, .62, .18, .2, flat('#b8602f', { vary: .25 })); box(0, .175, 0, .58, .02, .17, flat('#3a2a1c')) }
function cart() { const wd = flat('#7a4f2c', { vary: .25 }), w2 = flat('#8a5a32', { vary: .2 }); box(0, .62, 0, 1.5, .06, .75, w2); box(0, .56, -.375, 1.5, .1, .03, wd); box(0, .95, .3, 1.5, .05, .3, w2); for (const x of [-.7, .7]) { box(x, .3, -.32, .06, .6, .06, wd); box(x, .5, .36, .06, .95, .06, wd) } wheelAt(-.82, .36, .05, .36, .03, flat('#4a3424'), wd, 10, .016); wheelAt(.82, .36, .05, .36, .03, flat('#4a3424'), wd, 10, .016); tube([[-.3, .62, .4], [-.3, .66, .8], [-.28, .7, 1.05]], .022, wd); tube([[.3, .62, .4], [.3, .66, .8], [.28, .7, 1.05]], .022, wd) }
function wheelAt(x, y, z, r, w, tyre, hub, spokes = 12, t = .015) { ring([x, y, z], r - w, w, tyre, 'x', 0, 2 * PI, 32); for (let i = 0; i < spokes; i++) { const a = i / spokes * 2 * PI; tube([[x, y, z], [x, y + sin(a) * (r - w), z + cos(a) * (r - w)]], t, hub, { seg: 4 }) } ball(x, y, z, .05, hub) }
// The bicycle comes in three parts, so that its wheels and pedals can go round.
const FR = flat('#1c2a3a', { gloss: .6 }), TY = flat('#2a2624'), RM = flat('#b8b4a8', { gloss: .8 })
const bikeWheel = () => { ring([0, 0, 0], .325, .02, TY, 'x', 0, 2 * PI, 36); ring([0, 0, 0], .3, .009, RM, 'x', 0, 2 * PI, 36); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI + .1; tube([[0, sin(a) * .03, cos(a) * .03], [0, sin(a) * .3, cos(a) * .3]], .0042, RM, { seg: 3 }) } ball(0, 0, 0, .03, RM) }
const pedals = () => { ring([.03, 0, 0], .09, .009, RM, 'x', 0, 2 * PI, 16); for (const s of [-1, 1]) { tube([[s * .06, 0, 0], [s * .08, s * -.16, 0]], .011, RM); box(s * .13, s * -.16, 0, .1, .02, .07, TY) } }
function bikeFrame() {
  const Bb = [0, .29, -.06], S1 = [0, .8, -.22], H1 = [0, .84, .32]; for (const [a, b] of [[Bb, S1], [Bb, H1], [S1, H1], [Bb, [0, .34, -.54]], [S1, [0, .34, -.54]], [H1, [0, .34, .54]], [[0, .84, .32], [0, 1.0, .28]], [S1, [0, .93, -.25]]]) tube([a, mid(a, b), b], .016, FR)
  lathe(0, .93, -.26, [[1e-4, .04], [.09, .02], [.06, -.02], [1e-4, -.03]], flat('#5a3018'), { ez: 1.5, seg: 12 }); tube([[.25, 1.02, .16], [.22, 1.03, .28], [0, 1.0, .3], [-.22, 1.03, .28], [-.25, 1.02, .16]], .013, RM); tube([[.12, .86, .45], [0, .4, .54]], .012, FR); tube([[-.12, .86, .45], [0, .4, .54]], .012, FR)
  ring([0, .34, .54], .37, .012, FR, 'x', .35, 2.4, 12); ring([0, .34, -.54], .37, .012, FR, 'x', .6, 2.9, 12)
}
const breadBasket = () => { const k1 = col('#c08a3a'), k2 = col('#8a5a24'), WK = mat((q, u, v, w) => { const k = (floor(u * 22) + floor(v * 22) + floor(w * 22)) % 2 ? k1 : k2; q.r = k[0]; q.g = k[1]; q.b = k[2] }); for (const [a, u, v] of [[[-.25, .83, .41], [.5, 0, 0], [0, .3, 0]], [[-.25, .83, .83], [.5, 0, 0], [0, .3, 0]], [[-.25, .83, .41], [0, 0, .42], [0, .3, 0]], [[.25, .83, .41], [0, 0, .42], [0, .3, 0]], [[-.25, .83, .41], [.5, 0, 0], [0, 0, .42]], [[-.25, 1.08, .41], [.5, 0, 0], [0, 0, .42]]]) patch(a, u, v, WK, { nu: 12, nv: 8 }); ring([0, 1.13, .62], .24, .014, CANE, 'y', 0, 2 * PI, 4) }
const loaves = n => () => { for (let i = 0; i < n; i++) { const a = -.2 + i * .066; tube([[a, .95, .52 + (i % 2) * .1], [a * 1.15, 1.25 + (i % 3) * .05, .6 + (i % 2) * .08], [a * 1.3, 1.48 + (i % 3) * .06, .7 + (i % 2) * .06]], t => .036 * (1 - .5 * abs(2 * t - 1) ** 3), flat(i % 2 ? '#d8933a' : '#c87f2c', { vary: .3 })) } }
// A pigeon on its feet, standing up straight: 0 and 3 its legs, 1 the body, 2 the neck and head. Pecking and stepping are done with these (beasts.js).
const pigeon = c => () => { soft(uni(.02, rc([0, .12, -.06], [0, .13, .05], .045, .05), rc([0, .13, .05], [0, .22, .09], .03, .022), rc([0, .12, -.06], [0, .1, -.18], .03, .012), rc([0, .22, .09], [0, .215, .125], .012, .004)), [-.08, .03, -.22], [.08, .27, .2], .013, mat((q, x, y, z) => { const k = z > .05 ? col('#4a6a6a') : col(c), d = z < -.08 ? .6 : 1; q.r = k[0] * d; q.g = k[1] * d; q.b = k[2] * d })); for (const s of [-1, 1]) tube([[s * .02, .1, 0], [s * .02, 0, .01]], .006, flat('#b5523a')) }
const pigeonBones = p => { if (p[1] < .072 && abs(p[0]) < .032 && abs(p[2]) < .03) return [[p[0] > 0 ? 0 : 3, 1]]; const u = (p[1] - .135) * .85 + (p[2] - .045) * .52, k = max(0, min(1, (u + .012) / .05)); return [[1, 1 - k], [2, k]] }
// The awning, drawn where it hangs but with z counted from 14 m. Bone 0 is the wall; 1, 2 and 3 are the front bars of the three sides.
const RED = col('#b8402f'), CREAM = col('#f4e6c2'), YW = 3.5, YE = 2.42, OUT = 1.85, LS = 13.5
const striped = f => mat((q, u, v, w) => { const c = f(u) ? RED : CREAM; q.r = c[0]; q.g = c[1]; q.b = c[2] }), wide = striped(u => ((u / .56) % 1 + 1) % 1 < .5), plain = striped(() => false)
function valance(pts, side) { // hanging strip with a scalloped edge; pts(s) -> [x, z, nx, nz]
  const P = [], N = [], L = [], I = [], n = pts.length; pts.forEach(([x, z, nx, nz, s], i) => { const y0 = YE - .29 + .1 * (1 - abs(sin(s / .28 * PI))); for (const [y, v] of [[YE, 1], [(YE + y0) / 2, .5], [y0, 0]]) { P.push(...tp(x, y, z)); N.push(...tn(nx, 0, nz)); L.push(s, v, 0) } if (i < n - 1) for (const j of [0, 1]) { const a = i * 3 + j; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4) } })
  const g = addMesh(P, N, L, I, plain, {}) || MESH[MESH.length - 1]; MESH[MESH.length - 1].side = side; MESH[MESH.length - 1].front = 1; MESH[MESH.length - 1].brush = { w: .06, l: .2, cover: 2.2 }; MESH[MESH.length - 1].two = 1; MESH[MESH.length - 1].grain = 1 }
function awning() {
  const tag = o => Object.assign(MESH[MESH.length - 1], o), brush = { w: .065, l: .34, cover: 2.6 }
  at(0, 0, -14, 0, () => { for (const [on, len, side] of [[onC, 4.6, 1], [onL, LS, 2], [onR, LS, 3]]) on(() => {
    patch([0, YW, .1], [len, 0, 0], [0, YE - YW, OUT - .1], wide, { nu: floor(len / .14), nv: 6, su: len }); tag({ side, brush, two: 1, grain: 1 })
    valance(Array.from({ length: floor(len / .0467) + 1 }, (_, i) => [min(len, i * .0467), OUT, 0, 1, i * .0467]), side)
    const bars = floor(len / 1.1); for (let i = 0; i < bars; i++) { tube([[len * i / bars, YE, OUT + .01], [len * (i + .5) / bars, YE, OUT + .01], [len * (i + 1) / bars, YE, OUT + .01]], .02, flat('#7a1f18')); tag({ side }) }
    for (let i = 0; i <= len / 2.7; i++) { tube([[i * 2.7 + .06, YE, OUT - .02], [i * 2.7 + .06, 2.46, 1], [i * 2.7 + .06, 2.5, .1]], .014, IRON); tag({ side }) } })
  for (const [x, a0, a1, s0, s1] of [[COR.ax, atan2(NL[2], NL[0]) - (atan2(NL[2], NL[0]) > 0 ? 2 * PI : 0), -PI / 2, 2, 1], [COR.bx, -PI / 2, atan2(NR[2], NR[0]), 1, 3]]) {
    lathe(x, 0, COR.z, [[.1, YW], [.55, lerp(YW, YE, .26)], [1, lerp(YW, YE, .52)], [1.42, lerp(YW, YE, .76)], [OUT, YE]], mat((q, a) => { const c = ((a * OUT / .56) % 1 + 1) % 1 < .5 ? RED : CREAM; q.r = c[0]; q.g = c[1]; q.b = c[2] }), { a0, a1, seg: 12 }); tag({ fan: [x, a0, a1, s0, s1], brush, two: 1, round: 0, grain: 1 })
    const n = 24; valance(Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [x + cos(a) * OUT, COR.z + sin(a) * OUT, cos(a), sin(a), i / n * .28 * Math.round((a1 - a0) * OUT / .28)] }), 0); tag({ fan: [x, a0, a1, s0, s1], front: 1 }) } })
}
const awningBones = (p, g) => { const z = p[2] + 14, dx = p[0] - (g.fan ? g.fan[0] : 0); if (g.fan) { const [, a0, a1, s0, s1] = g.fan, a = atan2(z - COR.z, dx), b = a > a1 + .3 ? a - 2 * PI : a, t = g.front ? 1 : clamp((Math.hypot(dx, z - COR.z) - .1) / (OUT - .1)), u = clamp((b - a0) / (a1 - a0)); return [[0, 1 - t], [s0, t * (1 - u)], [s1, t * u]] } const t = g.front ? 1 : clamp((YW - p[1]) / (YW - YE)); return [[0, 1 - t], [g.side || 1, t]] }
// Flowers: green underneath, then one dab for every bloom, in the two colours of the day (palette slots 0 and 1).
const blooms = (c, r, n, slots = 2, flat1 = .95) => (S, R) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, e = R() * 1.85 - .3, k = r * (.72 + R() * .42), nn = [cos(a) * cos(e), sin(e), sin(a) * cos(e)], leaf = R() < .16, sz = r * (.17 + R() * .12); S.push({ p: [c[0] + nn[0] * k * (c[3] || 1), c[1] + nn[1] * k * flat1, c[2] + nn[2] * k], n: nn, d: norm([R() - .5, R() - .5, R() - .5]), ...(leaf ? { rgb: [...col('#4a7a38'), 0] } : { s: floor(R() * slots) }), k: .8 + R() * .5, W: sz, L: sz * 1.25, w: [[0, 1], [0, 0], [0, 0], [0, 0]], ao: .55 + .45 * smooth(-.5, .8, nn[1]), pri: R() - .2, two: 1 }) } }
const bunch = r => () => ball(0, -.01, 0, r * .55, flat('#35592c', { vary: .4 }))
const potted = () => { bucketOf(.12, .24); ball(0, .28, 0, .085, flat('#35592c', { vary: .4 })) }, pottedL = () => { bucketOf(.15, .3); ball(0, .36, 0, .11, flat('#35592c', { vary: .4 })) }
const windowbox = () => { crate(); for (let i = 0; i < 4; i++) ball(-.24 + i * .16, .23, 0, .07, flat('#35592c', { vary: .4 })) }
const geraniums = (S, R) => { for (let i = 0; i < 4; i++) blooms([-.24 + i * .16, .27, 0], .125, 34)(S, R) }
// The terrier. Bones: 0 body, 1 head, 2 tail, 3-6 legs above the knee, 7-10 below: left front, right front, left back, right back.
const HOUND = [[.86, .8, .68], [.42, .2, .08]]
function dog() {
  const m = mat((q, a, b, c) => { const p = N1(a * 9 + 3, c * 6 + b * 4) > .34 || c > .2 && b > .36 && abs(a) > .012, v = b > .435 && b < .47 && c > .385 ? [.03, .02, .02] : p ? HOUND[1] : HOUND[0]; q.r = v[0]; q.g = v[1]; q.b = v[2] }), leg = (x, z) => uni(.02, rc([x, .25, z], [x, .12, z + .006], .037, .023), rc([x, .12, z + .006], [x, .02, z], .023, .02), rc([x, .016, z], [x, .014, z + .03], .02, .016))
  const f = uni(.035, rc([0, .3, -.15], [0, .31, .14], .085, .098), rc([0, .35, .15], [0, .42, .22], .07, .062), ell([0, .455, .24], [.066, .06, .07]), rc([0, .435, .28], [0, .42, .36], .046, .032), leg(.055, .15), leg(-.055, .15), leg(.055, -.16), leg(-.055, -.16)), ears = uni(.004, rc([.045, .5, .22], [.066, .48, .26], .02, .014), rc([-.045, .5, .22], [-.066, .48, .26], .02, .014), rc([0, .36, -.22], [0, .48, -.25], .018, .009)); soft((x, y, z) => smin(f(x, y, z), ears(x, y, z), .015), [-.14, -.02, -.36], [.14, .64, .5], .0135, m)
  for (const s of [-1, 1]) ball(s * .05, .475, .285, .0095, flat('#120c0a')); ring([0, .385, .195], .072, .009, flat('#a8352a'), 'z', 0, 2 * PI, 12)
}
const dogBones = p => { const [x, y, z] = p, h = smooth(.17, .25, z) * smooth(.32, .42, y), t = smooth(-.19, -.23, z) * smooth(.33, .38, y), l = smooth(.27, .19, y) * (1 - h), k = smooth(.145, .1, y), i = (z > 0 ? 0 : 2) + (x > 0 ? 0 : 1); return [[0, max(0, 1 - h - t - l)], [1, h], [2, t], [3 + i, l * (1 - k)], [7 + i, l * k]] }
// The taxi. Bones: 0 body, 1 front wheels, 2 back wheels.
function taxi() {
  const BD = flat('#94342a', { gloss: .9, vary: .05 }), BK = flat('#23212a', { gloss: .9, vary: .05 }), GL = flat('#3a4650', { gloss: .9 }), wh = flat('#d8b25a'), BR2 = flat('#d8b25a', { gloss: 1 }), wheel = (n, ...a) => { const k = MESH.length; wheelAt(...a); for (let i = k; i < MESH.length; i++) MESH[i].bone = n }
  soft(rbox([0, .92, -.95], [.74, .5, .82], .12), [-.85, .3, -1.9], [.85, 1.55, 0], .078, BD); soft(uni(.06, rbox([0, .8, .1], [.7, .3, .5], .08), rbox([0, .96, .98], [.38, .34, .6], .14)), [-.85, .3, -.5], [.85, 1.5, 1.7], .078, BD)
  soft(rbox([0, 1.72, -.95], [.7, .42, .78], .12), [-.8, 1.2, -1.85], [.8, 2.25, 0], .075, BK); soft(rbox([0, 2.08, -.2], [.72, .05, .95], .04), [-.85, 1.93, -1.25], [.85, 2.22, .95], .05, BK)
  for (const s of [-1, 1]) { patch([s * .712, 1.4, -1.55], [0, 0, 1.1], [0, .5, 0], GL, { nu: 12, nv: 6 }); tube([[s * .66, 1.2, .62], [s * .66, 1.6, .59], [s * .66, 2.05, .56]], .02, BRASS); ball(s * .5, 1.05, 1.62, .13, BR2); frame([1, 0, 0], [0, 0, 1], [0, 1, 0], [s * .5, 1.05, 1.755], () => disc(0, 0, 0, .1, flat('#fff0c0', { gloss: 1 })))
    for (const z0 of [1.25, -1.2]) { const pts = Array.from({ length: 9 }, (_, i) => { const a = lerp(-.15, PI * 1.02, i / 8); return [s * .72, .42 + sin(a) * .47, z0 + cos(a) * .47] }); soft(uni(.03, ...pts.slice(1).map((p, i) => { const c = mid(pts[i], p), d = norm(sub(p, pts[i])); return rbox(c, [.12, .02, .11], .02, [[1, 0, 0], cross(d, [1, 0, 0]), d]) })), [s * .72 - .16, .3, z0 - .6], [s * .72 + .16, .98, z0 + .6], .05, BK) }
    box(s * .74, .42, 0, .24, .04, 1.6, BK); wheel(1, s * .72, .4, 1.25, .4, .045, flat('#2a2626'), wh, 10, .018); wheel(2, s * .72, .4, -1.2, .4, .045, flat('#2a2626'), wh, 10, .018) }
  for (const [y, z] of [[1.3, .6], [2.02, .56]]) tube([[-.66, y, z], [0, y, z], [.66, y, z]], .02, BRASS); box(0, 1.0, 1.6, .56, .52, .05, BR2); box(0, 1.0, 1.63, .46, .42, .03, flat('#2c2a30')); patch([-.64, 1.3, .6], [1.28, 0, 0], [0, .7, -.05], flat('#4a5560', { gloss: .9, vary: .2 }), { nu: 16, nv: 9 }); box(0, .55, 1.85, 1.5, .07, .05, flat('#c9c4b4', { gloss: 1 })); box(0, .62, 1.75, .34, .12, .02, flat('#f0ead8')); frame([1, 0, 0], [0, .8, -.6], [0, .6, .8], [.32, 1.38, .34], () => ring([0, 0, 0], .19, .016, BK, 'z'))
}
function pram() { const N = flat('#2f3f5a', { gloss: .4 }); soft(rbox([0, .72, .45], [.2, .16, .36], .08), [-.3, .5, 0], [.3, .95, .9], .03, N); lathe(0, .85, .28, [[.24, 0], [.2, .2], [.02, .3]], N, { seg: 12 }); for (const s of [-1, 1]) { for (const k of [.22, .68]) ring([s * .22, .22, k], .2, .014, IRON, 'x', 0, 2 * PI, 18); tube([[s * .18, 1.0, .02], [s * .18, .92, .1], [s * .18, .85, .2]], .014, IRON) } tube([[-.18, 1.0, .02], [0, 1, .02], [.18, 1.0, .02]], .014, IRON) }
// Fallen plane leaves, thrown over the ground in front. Only as many as the season allows are drawn.
const fallen = (S, R) => { const LC = ['#c79a35', '#a8702a', '#8a8a3a', '#d8a83a', '#8a5226'].map(col); for (let i = 0; i < 420; i++) { const u = R(), x = u < .55 ? 6.4 + (R() + R() + R() - 1.5) * 3.2 : lerp(-7, 8, R()), z = u < .55 ? 9.2 + (R() + R() - 1) * 2.6 : lerp(6, 11, R()), up = Math.hypot(x - 9.4, z - 8.2) < 4.7 || Math.hypot(x + 9.6, z - 9.6) < 4.9 || z > 8.65, s = .035 + R() * .03, a = R() * 6.28; if (Math.hypot(x - 6.42, z - 9.25) < .4) continue; S.push({ p: [x, up ? .155 : .015, z - 10], n: norm([(R() - .5) * .5, 1, (R() - .5) * .5]), d: [cos(a), 0, sin(a)], rgb: [...LC[floor(R() * 5)], 0], k: 1, W: s * .62, L: s, w: [[0, 1], [0, 0], [0, 0], [0, 0]], ao: 1, pri: R(), two: 1 }) } }
const umbrella = () => { lathe(0, 0, 0, [[.52, .0], [.44, .1], [.28, .19], [.02, .24]], flat('#26242c', { vary: .25 }), { seg: 16 }); tube([[0, .24, 0], [0, -.2, 0], [0, -.72, 0]], .009, flat('#5a3a1c')) }
export const things = {
  chair0: () => chair(0), chair1: () => chair(1), table, cup, cupHand, wine, glassA: glass('#c8862a'), glassP: glass('#b8c86a'), bottleG: bottle('#1f4a35'), bottleB: bottle('#4a7f9a'), tray, newspaper: [newspaper, { extra: print }], folded, notebook, dominoes, basket, handbag, can, pipe, pen, note, cloth, baguettes, cane, broom, umbrella,
  potted: [potted, { extra: blooms([0, .32, 0], .15, 80) }], pottedL: [pottedL, { extra: blooms([0, .4, 0], .19, 90) }], bunch: [bunch(.12), { extra: blooms([0, .02, 0], .13, 60) }], windowbox: [windowbox, { extra: geraniums }], cart, bikeWheel, pedals, bikeFrame, breadBasket, loaves7: loaves(7), loaves3: loaves(3), pigeonG: [pigeon('#6f7488'), { bones: pigeonBones }], pigeonW: [pigeon('#b9a898'), { bones: pigeonBones }],
  awning: [awning, { bones: awningBones, cover: 2.2 }], dog: [dog, { bones: dogBones, brush: { w: .026, l: .075 }, cover: 3 }], taxi: [taxi, { bones: (p, g) => [[g.bone || 0, 1]], brush: { w: .045, l: .2 } }], pram, fallen: [() => {}, { extra: fallen }]
}
