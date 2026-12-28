// People, painted in parts: robe, head, arms, legs. The live painting joins them up, so everyone can turn, walk and
// use their hands, and any head can go with any robe. Cloth, skin and hat are painted as plain amounts and dyed live.
// Lengths are fractions of standing height. d = 1 faces right. Views: s side, q three-quarter, f front, p three-quarter from behind, b back.
import { blob, flat, ribbon, oval, lerp, ONE, TWO, THREE } from './paint.js'
export const HP = 270 // pixels to one standing height
export const VIEWS = ['f', 'q', 's', 'p', 'b']
export const BENDS = 12, BEND = .25, KNEES = 7, KNEE = .22

const mix3 = (v, f, q, s) => v === 'f' || v === 'b' ? f : v === 's' ? s : q
// rows down the body: [height, behind, in front]
const SIDE = [[-.84, -.045, .035], [-.785, -.072, .052], [-.72, -.084, .074], [-.6, -.09, .083], [-.45, -.096, .09], [-.3, -.1, .097], [0, -.103, .112]]
const FRONT = [[-.845, -.04, .04], [-.785, -.102, .102], [-.72, -.123, .123], [-.6, -.129, .129], [-.45, -.127, .127], [-.3, -.133, .133], [0, -.147, .147]]
const TYPES = {
  djel: { hem: -.07, w: 1, flare: 1 }, gown: { hem: -.085, w: .93, flare: .95, sash: 1 }, burn: { hem: -.1, w: 1.12, flare: 1.42 },
  haik: { hem: -.055, w: 1.07, flare: 1.12 }, tunic: { hem: -.35, w: 1.08, flare: 1.02 }, dress: { hem: -.2, w: 1.06, flare: 1.18 }
}

export function figureCells() {
  const cells = [], add = (name, u0, w0, u1, w1, paint) => cells.push({
    name, w: (u1 - u0) * HP + 6, h: (w1 - w0) * HP + 6, ox: -u0 * HP + 3, oy: -w0 * HP + 3,
    draw(s, x, y) { const ox = x + this.ox, oy = y + this.oy; paint(s, (u, w) => [ox + u * HP, oy + w * HP]) }
  })
  const h = HP
  // shade on the side away from the light, once for each side, with a wandering edge
  const turned = (s, q, p, top, bottom, mid = 0, a = .92) => {
    for (const [k, col] of [[1, ONE], [-1, TWO]]) {
      const n = 6, pts = [q(mid - .5 * k, top - .06)]; for (let i = 0; i <= n; i++) pts.push(q(mid + k * (.012 + (i % 2 ? .035 : -.02) + s.rr(-.028, .028)), lerp(top - .05, bottom + .04, i / n))); pts.push(q(mid - .5 * k, bottom + .05))
      s.map(blob(pts, .8), col, a, p)
    }
  }
  const fold = (s, q, pts, ws, al, clip) => s.map(ribbon(pts.map(a => q(...a)), ws.map(v => v * h)), THREE, al, clip)

  // ---------------------------------------------------------------- robes, standing and walking
  for (const [type, T] of Object.entries(TYPES)) for (const v of VIEWS) for (let e = 0; e < 4; e++) add(`${type}-${v}${e}`, -.33, -.9, .34, .01, (s, q) => {
    const spread = e / 3, { rr } = s, hem = T.hem, t0 = v === 's' ? 1 : v === 'q' || v === 'p' ? .5 : 0, back = [], front = []
    const wob = rr(-.005, .005)
    SIDE.forEach(([y, a, b], i) => {
      const [y2, a2, b2] = FRONT[i], k = i / 6, w = (i < 2 ? 1 : T.w) * lerp(1, T.flare, Math.max(0, k - .15)), low = Math.max(0, (k - .45) / .55), yy = lerp(-.845, hem, (lerp(y2, y, t0) + .845) / .845)
      let u0 = lerp(a2, a, t0) * w - low * low * spread * lerp(.02, .1, t0), u1 = lerp(b2, b, t0) * w + low * low * spread * lerp(.02, .105, t0)
      if (T.sash && i === 3) { u0 *= .9; u1 *= .9 } if (i > 2 && i < 6) { u0 += rr(-.004, .004) + wob; u1 += rr(-.004, .004) + wob }
      back.push([u0, yy]); front.push([u1, yy])
    })
    const mid = [lerp(back[6][0], front[6][0], .5) + rr(-.02, .02), hem + rr(.004, .014)], P = blob([...front.map(a => q(...a)), q(...mid), ...back.reverse().map(a => q(...a))], .82)
    s.piece(P, ONE, .95, 3)
    // stripes run down the cloth
    const L0 = lerp(FRONT[2][1], SIDE[2][1], t0), L1 = lerp(FRONT[2][2], SIDE[2][2], t0), wide = front[6][0] - back[0][0]
    if (!T.sash) for (let i = 0; i < 6; i++) { const t = (i + .5) / 6, a = lerp(L0, L1, t), b = back[0][0] + wide * t; s.on(s.B.c, ribbon([q(a * .7, -.83), q(lerp(a, b, .3), -.55), q(b, hem + .01)], [.009 * h, .016 * h, .02 * h]), TWO, .58, P) }
    if (type === 'burn' && v !== 'b' && v !== 'p') s.on(s.B.c, ribbon([q(.02 + t0 * .03, -.82), q(.03 + t0 * .05, -.45), q(.0 + t0 * .1, hem)], [.004 * h, .012 * h, .026 * h]), THREE, .6, P)
    else if ((v === 'f' || v === 'q') && type === 'djel') s.on(s.B.c, ribbon([q(t0 * .05, -.83), q(t0 * .08, -.5), q(t0 * .09, hem + .03)], [2, 1.5, 1.2]), THREE, .4, P)
    if (T.sash) { const y = -.5; s.on(s.B.c, ribbon([q(-.14, y + .01), q(0, y + .018), q(.14, y)], [.036 * h, .042 * h, .036 * h]), TWO, 1, P) }
    turned(s, q, P, -.84, hem, t0 * .0)
    // folds hang from the shoulders and the hip, and swing out over the leading foot
    const n = type === 'burn' || type === 'haik' ? 4 : 2
    for (let i = 0; i < n; i++) { const t = (i + rr(.25, .75)) / n, a = lerp(L0, L1, t) * .75, b = back[0][0] + wide * t, top = rr(-.74, -.5); fold(s, q, [[a, top], [lerp(a, b, .45) + rr(-.012, .012), lerp(top, hem, .5)], [b, hem - .005]], [.004, rr(.02, .042), rr(.01, .026)], rr(.3, .6), P) }
    if (spread > .3 && t0) { fold(s, q, [[.0, -.44], [.05 * t0, -.28], [front[6][0] * .8, hem]], [.006, .03, .012], .6 * spread, P); fold(s, q, [[-.02, -.4], [-.05 * t0, -.25], [back[0][0] * .8, hem]], [.006, .036, .014], .75 * spread, P) }
    if (type === 'haik') { for (let i = 0; i < 3; i++) fold(s, q, [[rr(-.08, .08), -.8], [rr(-.02, .1) * (1 + t0), -.62 + i * .06], [lerp(L0, L1, rr(.1, .4)) * 1.1, -.42 + i * .1]], [.004, .024, .006], .6, P); s.on(s.B.c, ribbon([q(L1 * .9, -.7), q(.0, -.55), q(L0 * 1.05, -.38)], [1, 2.4, 1]), THREE, .3, P) }
    // the dark under the hem, and a hood lying on the back
    s.dark(ribbon([q(back[0][0] + .02, hem + .002), q(mid[0], mid[1] - .006), q(front[6][0] - .02, hem + .002)], [1, .013 * h, 1]), THREE, .7, P)
    if ((type === 'djel' || type === 'burn') && v !== 'f') {
      const p = blob((v === 's' ? [[-.02, -.845], [-.085, -.83], [-.128, -.735], [-.118, -.66], [-.07, -.655], [-.03, -.76]] : v === 'q' ? [[-.03, -.85], [-.09, -.835], [-.118, -.77], [-.085, -.735], [-.035, -.8]] : v === 'p' ? [[-.075, -.835], [.03, -.845], [.035, -.76], [-.03, -.62], [-.07, -.63], [-.1, -.75]] : [[-.068, -.835], [.068, -.835], [.062, -.74], [.018, -.61], [-.018, -.61], [-.062, -.74]]).map(a => q(...a)), .8)
      s.piece(p, ONE, .95, 1.6); s.map(p, THREE, .45, p); if (v === 'b' || v === 'p') s.map(blob([q(-.05, -.82), q(.04, -.82), q(.0, -.73)], .8), THREE, .7, p)
    }
    if (type !== 'haik' && (v === 'f' || v === 'q')) s.dark(blob([q(-.03 + t0 * .02, -.845), q(.032 + t0 * .02, -.845), q(.004 + t0 * .03, -.8)], .6), THREE, .5)
  })

  // ---------------------------------------------------------------- sitting on the ground, on a bench, lying down
  const seat = (name, rows, o = {}) => add(name, -.34, -.42, .36, .02, (s, q) => {
    const P = blob(rows.map(a => q(...a)), .85); s.piece(P, ONE, .95, 2.2)
    for (let i = 0; i < 7; i++) { const t = (i + .5) / 7; s.on(s.B.c, ribbon([q(lerp(-.06, .06, t), -.37), q(lerp(-.13, .13, t) + (o.lean || 0), -.16), q(lerp(-.24, .25, t), 0)], [1.6, 2.6, 3]), TWO, .75, P) }
    turned(s, q, P, -.38, .02)
    if (o.knees) { s.map(blob([q(-.13, -.12), q(0, -.15), q(.14, -.12), q(.1, -.05), q(-.1, -.05)], .9), THREE, .8, P); for (const k of [-1, 1]) fold(s, q, [[k * .05, -.18], [k * .14, -.12], [k * .24, -.04]], [.008, .022, .008], .7, P); s.dark(blob([q(-.07, -.05), q(.08, -.055), q(.05, -.01), q(-.05, -.01)], .8), THREE, .45, P) }
    else for (let i = 0; i < 4; i++) fold(s, q, [[s.rr(-.06, .06), -.32], [s.rr(-.1, .1), -.18], [s.rr(-.2, .22), -.01]], [.004, .022, .012], s.rr(.4, .7), P)
    if (o.hood) { const p = blob(o.hood.map(a => q(...a)), .8); s.piece(p, ONE, .95, 1.4); s.map(p, THREE, .5, p) }
    s.dark(ribbon([q(-.24, -.004), q(0, .008), q(.25, -.004)], [1, .012 * h, 1]), THREE, .6, P)
  })
  const sitF = [[-.045, -.385], [.045, -.385], [.122, -.33], [.142, -.18], [.205, -.1], [.285, -.045], [.25, .0], [0, .008], [-.25, .0], [-.285, -.045], [-.205, -.1], [-.142, -.18], [-.122, -.33]]
  seat('sit-f', sitF, { knees: 1 }); seat('sit-q', sitF.map(([u, w]) => [u * .95 + (w > -.2 ? .035 : .008), w]), { knees: 1, lean: .02 })
  seat('sit-s', [[-.055, -.38], [.045, -.385], [.082, -.3], [.092, -.2], [.2, -.17], [.285, -.09], [.3, -.02], [.24, .004], [0, .008], [-.16, .0], [-.17, -.08], [-.13, -.24], [-.09, -.34]], { hood: [[-.02, -.385], [-.09, -.37], [-.13, -.27], [-.1, -.21], [-.04, -.3]] })
  seat('sit-p', sitF.map(([u, w]) => [u * .9 + (w > -.2 ? .02 : 0), w]), { hood: [[-.07, -.375], [.03, -.385], [.035, -.3], [-.03, -.17], [-.07, -.18], [-.1, -.29]] })
  seat('sit-b', sitF.map(([u, w]) => [u * .92, w]), { hood: [[-.068, -.375], [.068, -.375], [.062, -.28], [.018, -.16], [-.018, -.16], [-.062, -.28]] })
  // wrapped women seated: one soft mound
  for (const v of VIEWS) seat('mound-' + v, (v === 's' ? [[-.06, -.38], [.05, -.385], [.1, -.29], [.13, -.19], [.24, -.13], [.27, -.03], [.2, .004], [0, .008], [-.18, .002], [-.2, -.07], [-.15, -.23], [-.1, -.33]] : [[-.05, -.385], [.05, -.385], [.13, -.32], [.165, -.18], [.235, -.07], [.225, .0], [0, .008], [-.225, .0], [-.235, -.07], [-.165, -.18], [-.13, -.32]]))
  const bench = (name, rows, o = {}) => add(name, -.24, -.66, .34, .02, (s, q) => {
    if (o.legs) for (const [x, k] of o.legs) { s.piece(ribbon([q(x, -.2), q(x + k, -.03)], [.05 * h, .035 * h]), THREE, .5, 1); s.piece(ribbon([q(x + k - .015, -.016), q(x + k + (o.side ? .055 : .012), -.012)], [.03 * h, .026 * h]), THREE, .75, .6) }
    const P = blob(rows.map(a => q(...a)), .82); s.piece(P, ONE, .95, 2.2)
    for (let i = 0; i < 7; i++) { const t = (i + .5) / 7; s.on(s.B.c, ribbon([q(lerp(-.07, .07, t), -.63), q(lerp(-.12, .12, t), -.38), q(lerp(-.15, .15, t) + (o.side ? .05 : 0), -.1)], [2, 2.8, 3]), TWO, .75, P) }
    turned(s, q, P, -.64, -.03); for (let i = 0; i < 4; i++) fold(s, q, [[s.rr(-.08, .08), -.55], [s.rr(-.1, .1), -.35], [s.rr(-.14, .16), -.08]], [.004, .022, .012], s.rr(.4, .7), P)
    if (o.lap) { s.map(blob([q(-.14, -.26), q(.14, -.26), q(.16, -.18), q(-.16, -.18)], .8), THREE, .6, P) }
    if (o.hood) { const p = blob(o.hood.map(a => q(...a)), .8); s.piece(p, ONE, .95, 1.4); s.map(p, THREE, .5, p) }
  })
  bench('bench-b', [[-.045, -.64], [.045, -.64], [.122, -.57], [.138, -.36], [.17, -.2], [.155, -.05], [0, -.03], [-.155, -.05], [-.17, -.2], [-.138, -.36], [-.122, -.57]], { hood: [[-.068, -.63], [.068, -.63], [.062, -.535], [.018, -.41], [-.018, -.41], [-.062, -.535]] })
  bench('bench-f', [[-.045, -.64], [.045, -.64], [.122, -.57], [.138, -.36], [.16, -.22], [.15, -.07], [0, -.05], [-.15, -.07], [-.16, -.22], [-.138, -.36], [-.122, -.57]], { lap: 1, legs: [[-.06, 0], [.06, 0]] })
  bench('bench-s', [[-.05, -.635], [.04, -.64], [.082, -.56], [.09, -.38], [.21, -.33], [.275, -.27], [.265, -.12], [.17, -.075], [.13, -.2], [0, -.18], [-.11, -.2], [-.12, -.3], [-.1, -.46], [-.085, -.57]], { side: 1, legs: [[.2, .01], [.235, .03]], hood: [[-.02, -.64], [-.09, -.625], [-.13, -.52], [-.1, -.46], [-.04, -.56]] })
  // asleep in the shade on his back, one knee drawn up, an arm across him and his head on a rolled cloak. The head is laid on live
  for (const [n, k] of [['a', 0], ['b', 1]]) add('sleep-' + n, -.56, -.3, .56, .03, (s, q) => {
    const roll = blob([q(-.5, .0), q(-.51, -.05), q(-.43, -.075), q(-.33, -.06), q(-.32, .0)], .9); s.piece(roll, ONE, .6, 1.4); s.map(roll, THREE, .6, roll)
    const foot = (u, w) => s.piece(blob([q(u - .03, w - .03), q(u + .02, w - .05), q(u + .05, w - .055), q(u + .055, w - .01), q(u - .02, w + .004)], .8), TWO, .95, 1)
    foot(k ? .36 : .44, -.002); foot(k ? .43 : .3, 0)
    const body = blob([q(-.33, .0), q(-.345, -.07), q(-.27, -.125), q(-.14, -.115), q(-.02, -.1), q(.08, -.135), q(k ? .18 : .15, k ? -.2 : -.245), q(k ? .25 : .215, k ? -.19 : -.23), q(k ? .29 : .26, -.1), q(k ? .36 : .4, -.055), q(k ? .38 : .43, .0), q(0, .008)], .8); s.piece(body, ONE, .95, 2.4)
    s.map(blob([q(-.33, .01), q(-.3, -.045), q(0, -.045), q(.12, -.06), q(.24, -.05), q(.42, -.02), q(.42, .02)], .8), ONE, .8, body); s.map(blob([q(-.33, .01), q(-.3, -.045), q(0, -.045), q(.12, -.06), q(.24, -.05), q(.42, -.02), q(.42, .02)], .8), TWO, .8, body); s.map(blob([q(.2, -.24), q(.3, -.2), q(.3, .0), q(.19, .0), q(.17, -.12)], .8), TWO, .7, body)
    for (const [a, b, c] of [[[.0, -.1], [.1, -.09], [.17, -.2]], [[.08, -.02], [.17, -.07], [.2, -.19]], [[-.28, -.03], [-.1, -.03], [.05, -.02]]]) s.on(s.B.c, ribbon([q(...a), q(...b), q(...c)], [1.4, 3.4, 1.4]), THREE, .4, body)
    const arm = ribbon([q(-.27, -.09), q(-.17, -.045), q(-.06, -.105)], [h * .055, h * .064, h * .06]); s.piece(oval(...q(-.03, -.12), 5.5, 4.6), TWO, .95, .8); s.piece(arm, ONE, .95, 1.8); s.map(ribbon([q(-.27, -.07), q(-.17, -.025), q(-.06, -.085)], [2, 7, 3]), THREE, .8, arm)
  })

  // ---------------------------------------------------------------- heads. Anchor: the root of the neck
  const N = -.845
  const HEADS = {
    turban: {}, turbanb: { beard: 1 }, turbanw: { beard: 2 }, fez: { tash: 1 }, fezb: { beard: 1 }, cap: { tash: 1 }, capb: { beard: 1 }, hood: {}, hoodb: { beard: 1 }, hoodw: { beard: 2 },
    haik: { soft: 1 }, veil: { soft: 1 }, bare: { young: 1 }, boycap: { young: 1 }, girl: { young: 1, soft: 1 }, straw: { soft: 1 }, shaven: { beard: 2 }
  }
  for (const [type, T] of Object.entries(HEADS)) for (const v of VIEWS) add(`${type}-${v}`, -.21, -.2, .21, .13, (s, q0) => {
    s.setHalo(.8)
    const q = (u, w) => q0(u, w - N), k = T.young ? 1.14 : 1, t0 = v === 's' ? 1 : v === 'q' ? .55 : v === 'p' ? .4 : 0, hx = .022 * t0, hy = -.905, away = v === 'b' || v === 'p', g = 2
    const at = (u, w) => q(hx + u * k, hy + w * k), hood = type.startsWith('hood'), hat = type.replace(/[bw]$/, '') === 'tur' ? 'turban' : type.startsWith('turban') ? 'turban' : type.startsWith('fez') ? 'fez' : type.startsWith('cap') ? 'cap' : hood ? 'hood' : type
    if (!hood && hat !== 'haik' && hat !== 'veil') { const p = ribbon([q(hx * .2, -.8), q(hx * .8, -.875)], [h * .058, h * .05]); s.piece(p, ONE, .95, 0); s.map(p, THREE, .8, p) }
    const head = v === 's' ? blob([at(-.045, -.02), at(-.03, -.056), at(.01, -.062), at(.036, -.04), at(.04, -.012), at(.062, .016), at(.045, .026), at(.044, .046), at(.022, .064), at(-.012, .05), at(-.034, .028)], .85) : v === 'q' ? blob([at(-.046, -.015), at(-.034, -.052), at(.004, -.062), at(.037, -.045), at(.044, -.012), at(.041, .03), at(.02, .062), at(-.01, .056), at(-.036, .03)], .9) : oval(...at(0, 0), h * .046 * k, h * .0625 * k)
    s.piece(head, ONE, away ? 1.0 : .92, g)
    turned(s, (u, w) => at(u, w), head, -.07, .07, .004, .75)
    const ink = (p, a) => s.dark(p, THREE, a), hair = p => { s.dark(p, THREE, .95, head) }, nape = () => s.dark(blob([at(-.05, -.034), at(.05, -.034), at(.04, .004), at(.016, .024), at(-.016, .024), at(-.04, .004)], .9), THREE, .3, head)
    if (!away) {
      if (v === 's') { ink(oval(...at(.027, -.011), h * .0085, h * .0065), 1); ink(ribbon([at(.014, -.024), at(.028, -.028), at(.04, -.022)], [1, 2, 1.1]), .85); ink(ribbon([at(.03, .034), at(.046, .033)], [1.6, 1.5]), .55); s.map(blob([at(.034, -.012), at(.05, .018), at(.036, .022)], .6), THREE, .55, head); s.map(oval(...at(-.012, .0), h * .009, h * .014), THREE, .7, head) }
      else { const c = t0 * .02, w = v === 'q' ? .0165 : .019
        for (const m of [-1, 1]) { ink(oval(...at(c + m * w, -.01), h * .0082, h * .0062), 1); ink(ribbon([at(c + m * w - .011, -.022 + (m < 0 ? .002 : 0)), at(c + m * w, -.0265), at(c + m * w + .011, -.022 + (m > 0 ? .002 : 0))], [1, 1.9, 1]), .8) }
        s.map(ribbon([at(c + .003 * (1 + t0), -.012), at(c + .005 + t0 * .012, .012), at(c - .004, .018)], [1.2, 2.6, 1.6]), THREE, .85, head); ink(ribbon([at(c - .013, .036), at(c + .001, .038), at(c + .015, .036)], [1, 1.9, 1]), .55); s.map(blob([at(c - .02, .05), at(c + .02, .05), at(c, .06)], .8), THREE, .5, head) }
      const c = t0 * .024
      if (T.tash) ink(ribbon([at(c - .019, .03), at(c + .002, .0255), at(c + (v === 's' ? .028 : .021), .03)], [1.6, 4.2, 1.6]), .95)
      if (T.beard === 1) { const p = v === 's' ? blob([at(-.022, .004), at(-.004, .026), at(.016, .0275), at(.046, .026), at(.047, .04), at(.036, .075), at(.008, .07), at(-.02, .036)], .8) : blob([at(c - .042, .008), at(c - .03, .028), at(c - .012, .027), at(c + .002, .024), at(c + .016, .027), at(c + .033, .026), at(c + .043 - t0 * .012, .008), at(c + .034, .055), at(c + .002, .082), at(c - .03, .056)], .8); s.piece(p, THREE, .92, 0); ink(ribbon([at(c - .01, .037), at(c + .013, .037)], [1.4, 1.4]), .7) }
      if (T.beard === 2) { const p = v === 's' ? blob([at(-.018, .02), at(.006, .032), at(.046, .03), at(.047, .046), at(.036, .098), at(.014, .1), at(-.008, .056)], .8) : blob([at(c - .034, .022), at(c - .014, .031), at(c + .002, .0285), at(c + .018, .031), at(c + .034, .022), at(c + .028, .062), at(c + .004, .112), at(c - .024, .064)], .8); s.piece(p, THREE, .17, .8); s.map(p, THREE, .75, p); for (let i = -1; i < 2; i++) s.map(ribbon([at(c + i * .012, .04), at(c + i * .008, .085)], [1.4, 1]), THREE, .8, p); ink(ribbon([at(c - .009, .0385), at(c + .013, .0385)], [1.3, 1.3]), .5) }
    } else if (v === 'p') { s.map(oval(...at(.012, .0), h * .009, h * .015), THREE, .8, head) }
    const hatc = (p, a = .95, gap = 2.4) => { s.piece(p, TWO, a, gap); turned(s, at, p, -.12, .02, 0, .85); return p }
    if (hat === 'turban' || type === 'shaven' && false) {
      const p = hatc(blob([at(-.063, -.012), at(-.062, -.06), at(-.018, -.094), at(.03, -.09), at(.061, -.056), at(.058, -.018), at(.0, -.034 + (away ? .012 : 0))], .9))
      for (let i = 0; i < 4; i++) s.map(ribbon([at(-.062, -.02 - i * .014), at(-.005, -.043 - i * .017 + (away ? .008 : 0)), at(.06, -.03 - i * .012)], [1, 2.8, 1]), THREE, .8, p)
      if (away) s.piece(ribbon([at(-.02, -.02), at(-.03, .03), at(-.022, .07)], [5, 7, 5]), TWO, .9, .8)
    } else if (hat === 'fez') {
      const p = hatc(flat([at(-.046, -.026), at(-.036, -.098), at(-.03, -.102), at(.029, -.102), at(.036, -.098), at(.047, -.028), at(0, -.022)]), 1); ink(ribbon([at(0, -.1), at(-.036, -.094), at(-.048, -.05), at(-.047, -.03)], [1.4, 1.8, 2.4, 4.4]), .95); if (away) nape()
    } else if (hat === 'cap' || type === 'boycap') {
      if (away && !T.young) nape(); else if (T.young) hair(away ? blob([at(-.056, -.03), at(.056, -.03), at(.05, .006), at(.03, .046), at(-.03, .046), at(-.05, .006)], .85) : blob([at(-.052, -.02), at(-.02, -.02), at(-.024, .016), at(-.034, .016)], .8))
      const p = hatc(blob([at(-.05, -.02), at(-.042, -.056), at(-.004, -.074), at(.038, -.06), at(.048, -.024), at(0, -.026)], .9)); s.map(ribbon([at(-.05, -.03), at(0, -.037), at(.048, -.032)], [2, 3.4, 2]), THREE, .8, p)
    } else if (type === 'bare') {
      hair(away ? blob([at(-.06, -.08), at(.06, -.08), at(.055, .028), at(0, .04), at(-.055, .028)], .8) : blob([at(-.06, .016), at(-.06, -.08), at(.05, -.08), at(.05, -.03), at(.02, -.04), at(-.018, -.032), at(-.026, .004), at(-.034, .02)], .7))
    } else if (type === 'shaven') { if (!away) s.map(blob([at(-.05, .01), at(-.05, -.07), at(.03, -.07), at(-.01, -.035), at(-.026, .01)], .8), THREE, .5, head); else s.map(head, THREE, .5, head)
    } else if (type === 'girl') {
      hair(away ? blob([at(-.06, -.08), at(.06, -.08), at(.055, .05), at(-.055, .05)], .8) : blob([at(-.06, .03), at(-.06, -.08), at(.05, -.08), at(.05, -.03), at(.01, -.042), at(-.02, -.02), at(-.028, .03)], .7))
      const p = hatc(blob([at(-.052, .0), at(-.052, -.05), at(-.006, -.076), at(.04, -.058), at(.046, -.034), at(0, -.044 + (away ? .03 : 0)), at(-.03, -.01)], .9)); s.map(p, THREE, .2, p)
      s.piece(ribbon([at(-.036, .02), at(-.052, .07), at(-.046, .11)], [7, 6, 3]), THREE, .95, .8); s.piece(oval(...at(-.05, .09), 3, 2.6), TWO, 1, 0)
    } else if (type === 'straw') {
      const veil = blob([at(-.052, -.04), at(-.062, .03), at(-.05, .1), at(0, .11), at(.045, .1), at(away ? .056 : .034, .04), at(away ? .052 : .026, -.03)], .8); if (away) { s.piece(veil, null, 1, 1); s.map(veil, THREE, .4, veil) } else { const p = blob([at(-.052, -.03), at(-.058, .04), at(-.04, .09), at(-.008, .06), at(-.026, .02), at(-.03, -.03)], .8); s.piece(p, null, 1, 1); s.map(p, THREE, .45, p) }
      const brim = blob([at(-.15, .0), at(-.08, -.03), at(0, -.04), at(.08, -.03), at(.15, .002), at(.08, .012), at(0, .016), at(-.08, .012)], .9); s.piece(brim, TWO, .95, 1.4); s.map(blob([at(-.15, .0), at(0, -.008), at(.15, .0), at(0, .03)], .8), THREE, .9, brim)
      const cone = blob([at(-.055, -.024), at(-.036, -.082), at(0, -.108), at(.036, -.082), at(.055, -.024), at(0, -.014)], .7); hatc(cone); for (const u of [-.1, .1, -.13]) s.dark(oval(...at(u, .006), 3.2, 3), THREE, .8); s.on(s.B.c, ribbon([at(-.054, -.034), at(0, -.026), at(.054, -.034)], [3, 3.6, 3]), THREE, .7, cone)
    } else if (hood) {
      const p = v === 'b' ? blob([q(-.082, -.785), at(-.07, .0), at(-.052, -.075), at(-.01, -.128), at(.012, -.126), at(.052, -.075), at(.07, .0), q(.082, -.785), q(0, -.755)], .72)
        : v === 'p' ? blob([q(-.09, -.785), at(-.078, -.0), at(-.074, -.08), at(-.04, -.124), at(.014, -.098), at(.05, -.05), at(.046, .02), q(.066, -.785), q(-.01, -.755)], .7)
          : v === 's' ? blob([q(-.09, -.78), at(-.074, .0), at(-.092, -.07), at(-.078, -.112), at(-.016, -.088), at(.034, -.06), at(.052, -.02), at(.024, -.004), at(.006, .03), at(.012, .062), q(.056, -.79), q(-.01, -.765)], .62)
            : blob([q(-.075, -.78), at(-.066, .0), at(-.05, -.08), at(-.016, -.128), at(.012, -.122), at(.05, -.075), at(.064, -.0), q(.075, -.78), at(.03 + t0 * .012, .062), at(.043, .02), at(.035 + t0 * .01, -.036), at(t0 * .01, -.053), at(-.032 + t0 * .008, -.036), at(-.04 + t0 * .012, .02), at(-.026 + t0 * .01, .062)], .55)
      s.piece(p, TWO, .95, 1.8); turned(s, at, p, -.13, .14, 0); if (!away) { s.map(blob([at(-.04, -.06), at(.05, -.06), at(.04, -.022), at(-.026, -.018)], .8), THREE, .85, head); if (v === 's') s.map(blob([at(-.05, -.04), at(-.01, -.03), at(-.004, .06), at(-.06, .06)], .8), THREE, .5, p) } else { s.map(ribbon([at(.0, -.11), at(.004, .02), q(-.004, -.77)], [2, 5, 2]), THREE, .8, p) }
    } else if (type === 'haik' || type === 'veil') {
      const p = v === 'b' ? blob([q(-.112, -.755), at(-.066, .02), at(-.054, -.044), at(-.02, -.078), at(.02, -.078), at(.054, -.044), at(.066, .02), q(.112, -.755), q(.05, -.735), q(-.05, -.735)], .82)
        : v === 'p' ? blob([q(-.105, -.755), at(-.07, .02), at(-.062, -.044), at(-.022, -.08), at(.022, -.072), at(.05, -.03), at(.05, .03), q(.1, -.755), q(0, -.735)], .8)
          : v === 's' ? blob([q(-.09, -.755), at(-.066, .02), at(-.066, -.04), at(-.03, -.078), at(.012, -.072), at(.036, -.044), at(.02, -.02), at(.008, .02), at(.028, .062), q(.088, -.755), q(0, -.735)], .8)
            : blob([q(-.1, -.755), at(-.064, .02), at(-.056, -.044), at(-.02, -.08), at(.024, -.078), at(.056, -.042), at(.062, .02), q(.1, -.755), q(.03, -.74), at(.026 + t0 * .012, .056), at(.041, .012), at(.034 + t0 * .01, -.034), at(t0 * .01, -.049), at(-.032 + t0 * .012, -.034), at(-.038 + t0 * .016, .012), at(-.022 + t0 * .012, .058), q(-.03, -.74)], .6)
      s.piece(p, TWO, .95, 1.6); turned(s, at, p, -.09, .15, 0); for (let i = 0; i < 3; i++) s.map(ribbon([at(-.03 + i * .01, -.06), at(-.055 + i * .012, .01), q(-.07 + i * .05, -.75)], [1, 3.4, 2]), THREE, .7, p)
      if (type === 'veil' && !away) { const c = t0 * .024, f = v === 's' ? blob([at(-.004, .006), at(.054, .008), at(.056, .05), at(.062, .11), at(.03, .15), at(.002, .08)], .7) : blob([at(c - .038, .006), at(c + .002, .002), at(c + .04 - t0 * .01, .006), at(c + .036, .07), at(c + .02, .13), at(c + .002, .155), at(c - .018, .13), at(c - .034, .07)], .7); s.piece(f, TWO, .95, .9); s.on(s.B.c, f, THREE, .1, f); s.map(f, THREE, .5, f); for (const k of [-.012, .012]) s.map(ribbon([at(c + k * .4, .03), at(c + k, .08), at(c + k * .8, .135)], [1, 3, 1.4]), THREE, .8, f) }
    }
    if (type === 'shaven') { /* bare scalp */ }
    s.setHalo(0)
  })

  // ---------------------------------------------------------------- arms. Anchor: the shoulder. The elbow bends by a fixed step from one frame to the next
  for (const type of ['wide', 'tight', 'bare']) for (let i = 0; i < BENDS; i++) add(`${type}${i}`, -.12, -.07, .3, .41, (s, q) => {
    s.setHalo(.42); const b = i * BEND, e = [0, .165], w = [Math.sin(b) * .15, .165 + Math.cos(b) * .15], hand = [Math.sin(b) * .19, .165 + Math.cos(b) * .19], tip = [Math.sin(b) * .215 + Math.cos(b) * .006, .165 + Math.cos(b) * .215 - Math.sin(b) * .006]
    const HS = type === 'bare' ? 1.15 : 1; s.piece(blob([[Math.sin(b) * .165 - Math.cos(b) * .014, .165 + Math.cos(b) * .165 + Math.sin(b) * .014], [hand[0] - Math.cos(b) * .017 * HS, hand[1] + Math.sin(b) * .017 * HS], tip, [hand[0] + Math.cos(b) * .015 * HS, hand[1] - Math.sin(b) * .015 * HS], [Math.sin(b) * .165 + Math.cos(b) * .013, .165 + Math.cos(b) * .165 - Math.sin(b) * .013]].map(a => q(...a)), .9), TWO, .95, 1)
    s.dark(ribbon([q(hand[0], hand[1]), q(...tip)], [1, 1.3]), THREE, .4)
    if (type === 'bare') { const p = ribbon([q(0, .1), q(...e), q(...w), q(Math.sin(b) * .18, .165 + Math.cos(b) * .18)], [h * .046, h * .043, h * .032, h * .027]); s.piece(p, TWO, .95, 1); s.map(ribbon([q(-.012, .1), q(-.012, .172), q(w[0] - .008, w[1] + .012)], [2, 5, 3]), ONE, .7, p); s.map(ribbon([q(.012, .1), q(.016, .15), q(w[0] + .008, w[1] - .008)], [2, 5, 3]), TWO, .7, p) }
    const wr = type === 'wide' ? .098 : type === 'tight' ? .05 : 0, p = type === 'bare' ? ribbon([q(.004, -.03), q(0, .016), q(0, .115)], [h * .012, h * .066, h * .084]) : ribbon([q(.004, -.03), q(0, .016), q(...e), q(...w)], [h * .012, h * .066, h * (type === 'wide' ? .08 : .062), h * wr])
    s.piece(p, ONE, .95, 2); for (const [k, col] of [[-1, ONE], [1, TWO]]) s.map(ribbon(type === 'bare' ? [q(k * .02, .0), q(k * .024, .11)] : [q(k * .022, .0), q(k * .026, .15 + (k > 0 ? -.02 : .015)), q(w[0] + k * Math.cos(b) * .028, w[1] - k * Math.sin(b) * .028)], [h * .02, h * .038, h * .04]), col, .85, p)
    if (type !== 'bare') { for (let j = 0; j < 2; j++) fold(s, q, [[-.03 + j * .05, .15 + j * .01], [.0 + j * .01, .172], [w[0] * .4, lerp(.165, w[1], .4)]], [.004, .012, .004], .6 * Math.min(1, .4 + b), p); if (type === 'wide') s.dark(ribbon([q(w[0] - Math.cos(b) * .045, w[1] + Math.sin(b) * .045), q(w[0] + Math.sin(b) * .006, w[1] + Math.cos(b) * .006), q(w[0] + Math.cos(b) * .045, w[1] - Math.sin(b) * .045)], [2, .016 * h, 2]), THREE, .6, p) }
    s.setHalo(0)
  })
  // ---------------------------------------------------------------- legs. Anchor: the hip. Cloth or skin in the first dye, slipper in the second
  for (const type of ['leg', 'trouser']) for (let i = 0; i < KNEES; i++) add(`${type}${i}`, -.34, -.03, .14, .48, (s, q) => {
    const b = i * KNEE, k = [0, .22], a = [-Math.sin(b) * .2, .22 + Math.cos(b) * .2], fx = Math.cos(b), fy = Math.sin(b), w = type === 'leg' ? [.07, .056, .032] : [.095, .085, .05]
    const p = ribbon([q(0, 0), q(...k), q(...a)], w.map(v => v * h)); if (type === 'trouser') s.piece(ribbon([q(...a), q(a[0] - Math.sin(b) * .03, a[1] + Math.cos(b) * .03)], [.03 * h, .028 * h]), THREE, .55, .6)
    s.piece(p, ONE, .95, 1.2); s.map(ribbon([q(-.02, 0), q(-.022, .22), q(a[0] - .012, a[1])], [6, 9, 5]), ONE, .8, p); s.map(ribbon([q(.02, 0), q(.022, .21), q(a[0] + .01, a[1])], [6, 9, 5]), TWO, .8, p)
    const t = (u, v) => q(a[0] - Math.sin(b) * v + fx * u, a[1] + Math.cos(b) * v + fy * u); s.piece(blob([t(-.024, .015), t(.004, .012), t(.038, .026), t(.062, .036), t(.03, .042), t(-.026, .04)], .8), TWO, .95, .8)
  })
  for (const type of ['leg', 'trouser']) add(type + 'F', -.07, -.03, .07, .48, (s, q) => {
    const w = type === 'leg' ? [.066, .052, .034] : [.09, .08, .05]; if (type === 'trouser') s.piece(ribbon([q(0, .4), q(0, .445)], [.03 * h, .03 * h]), THREE, .55, .6); const p = ribbon([q(0, 0), q(0, .22), q(0, .42)], w.map(v => v * h)); s.piece(p, ONE, .95, 1.2); s.map(ribbon([q(-.02, 0), q(-.018, .42)], [7, 6]), ONE, .8, p); s.map(ribbon([q(.02, 0), q(.018, .42)], [7, 6]), TWO, .8, p)
    s.piece(blob([q(-.02, .43), q(.02, .43), q(.025, .455), q(0, .468), q(-.025, .455)], .9), TWO, .95, .8)
  })
  return cells
}
