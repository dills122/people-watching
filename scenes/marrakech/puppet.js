// Joins the painted parts into people, donkeys and a carriage, and lists everything to be drawn, far to near.
import { proj, CAM } from './place.js'
import { lerp, clamp, smooth } from './light.js'
import { od } from './looks.js'
import { melting, MELT } from './move.js'
const HP = 270, PM = 130, SIZE = 2048, VIEWS = ['f', 'q', 's', 'p', 'b'], BEND = .25, BENDS = 12, KNEE = .22, KNEES = 7
const WRAPS = ['#ffffff', '#ffffff', '#e4d8c8', '#d0cce0'].map(od)
export const FLOATS = 24, CASTS = 20
const { sin, cos, abs, sign, atan2, hypot, PI, floor, round, min, max, asin } = Math
// what somebody does with himself while he stands about: he picks one thing and keeps to it for a good while, then slowly changes to another
const luck = (k, s) => { const v = sin(k * 12.9898 + s * 78.233) * 43758.5453; return v - floor(v) }
const held_ = (t, s, long, ease) => { const u = t / long + s * 13, k = floor(u); return [luck(k - 1, s), luck(k, s), smooth(0, ease / long, u - k), (u - k) * long] }
const about = (t, s, long = 9, ease = 1.3) => { const [a, b, m] = held_(t, s, long + 6 * s, ease); return (lerp(a, b, m) - .5) * 2 }
// arms hang; folded in front; a hand on the hip; both behind the back; a hand at the belt
const IDLE = { front: [[.1, .26, -.1, -.02], [.34, 1.62, -.3, -1.5], [.62, -.55, -.1, -.02], [.1, .22, -.1, -.06], [.16, 1.1, -.12, -.04]], side: [[.1, .26, -.1, -.02], [.34, 1.62, .28, 1.5], [-.5, .36, .06, .16], [-.52, .26, -.46, .3], [.16, 1.1, -.06, .06]], back: [[.1, .2, -.1, -.2], [.42, -.75, -.42, .75], [.1, .2, -.1, -.2], [.42, -.75, -.42, .75], [.12, .3, -.12, -.3]] }
// which way the head goes, for each thing somebody may be at. It rests for a while, moves on, and rests again
const LOOKS = { tell: (t, s) => .5 * wave(t * .17, .7), talk: (t, s) => .26 * about(t, s, 5, 1), listen: (t, s) => .16 * about(t, s, 9, 1.4), mind: (t, s) => .5 * about(t, s, 8), watch: (t, s) => .55 * about(t, s, 9, 1.5), show: (t, s) => .5 * wave(t * .14, .7), pipe: (t, s) => .2 * wave(t * .35, s) }
const lookOf = (who, act, t, seed) => LOOKS[act] ? LOOKS[act](t, seed) : act || who.up || who.pose === 'run' ? 0 : who.walking ? (who.stroll ? .3 : .2) * about(t, seed, 7, 1.2) : .42 * about(t, seed, 8, 1.3)
const wave = (t, s) => sin(t + s * 6.283) * .6 + sin(t * .618 + s * 17) * .4

export function createPuppets(figures, props) {
  const layers = figures.sheets, cell = (book, base, S) => { const m = {}; for (const [n, [sheet, x, y, w, h, ox, oy, k, y0]] of Object.entries(book.index)) m[n] = { layer: base + sheet, u0: x / SIZE, v0: y / SIZE, u1: (x + w) / SIZE, v1: (y + h) / SIZE, x: -ox / S, y: -oy / S, w: w / S, h: h / S, k, y0, pw: w, ph: h }; return m }
  const f = cell(figures, 0, HP), p = cell(props, layers, PM)
  for (const c of Object.values(p)) if (c.k != null && c.y0 == null && c.k !== 1) { c.x /= c.k; c.y /= c.k; c.w /= c.k; c.h /= c.k }
  const table = (type, n) => Object.fromEntries(VIEWS.map(v => [v, n ? Array.from({ length: n }, (_, i) => f[`${type}-${v}${i}`]) : f[`${type}-${v}`]]))
  const bodies = Object.fromEntries(['djel', 'gown', 'burn', 'haik', 'tunic', 'dress'].map(t => [t, table(t, 4)])), heads = Object.fromEntries(['turban', 'turbanb', 'turbanw', 'fez', 'fezb', 'cap', 'capb', 'hood', 'hoodb', 'hoodw', 'haik', 'veil', 'bare', 'boycap', 'girl', 'straw', 'shaven'].map(t => [t, table(t)]))
  const sits = table('sit'), mounds = table('mound'), benches = { f: f['bench-f'], q: f['bench-s'], s: f['bench-s'], p: f['bench-b'], b: f['bench-b'] }, arms = Object.fromEntries(['wide', 'tight', 'bare'].map(t => [t, Array.from({ length: BENDS }, (_, i) => f[t + i])])), legs = Object.fromEntries(['leg', 'trouser'].map(t => [t, Array.from({ length: KNEES }, (_, i) => f[t + i])]))
  let data = new Float32Array(6000 * FLOATS), n = 0, cast = new Float32Array(3000 * CASTS), m = 0
  const NONE = [0, 0, 0]
  // everything drawn inside faded(k, …) is that much fainter
  let veil = 1; const faded = (k, draw) => { veil = k; draw(); veil = 1 }
  function push(ox, oy, ax, ay, bx, by, c, kind, t1, t2, al, dx, back, I, sun, extra) {
    al *= veil
    if (n * FLOATS >= data.length) { const d = new Float32Array(data.length * 2); d.set(data); data = d }
    let i = n++ * FLOATS; const d = data
    d[i++] = ox; d[i++] = oy; d[i++] = c ? c.layer : 0; d[i++] = kind; d[i++] = ax; d[i++] = ay; d[i++] = bx; d[i++] = by
    if (c) { d[i++] = c.u0; d[i++] = c.v0; d[i++] = c.u1; d[i++] = c.v1 } else i += 4
    d[i++] = extra ?? t1[0]; d[i++] = t1[1]; d[i++] = t1[2]; d[i++] = 0; d[i++] = t2[0]; d[i++] = t2[1]; d[i++] = t2[2]; d[i++] = al; d[i++] = dx; d[i++] = back; d[i++] = I; d[i++] = sun
  }
  // a shadow on the ground. u0..u1 across the light, w0..w1 up the thing, all in metres
  function shade(X, Z, u0, w0, u1, w1, c, sx, sz, a, lampA, contact, kind = 0, up = 0) {
    if (m * CASTS >= cast.length) { const d = new Float32Array(cast.length * 2); d.set(cast); cast = d }
    let i = m++ * CASTS; const d = cast
    d[i++] = X; d[i++] = Z; d[i++] = up; d[i++] = kind ? 1 : 0; d[i++] = u0; d[i++] = w0; d[i++] = u1; d[i++] = w1; if (c) { d[i++] = c.u0; d[i++] = c.v1; d[i++] = c.u1; d[i++] = c.v0 } else i += 4; d[i++] = sx; d[i++] = sz; d[i++] = 0; d[i++] = 0; d[i++] = a; d[i++] = lampA; d[i++] = contact; d[i++] = c ? c.layer : -kind || -1
  }
  // someone's reflection in wet ground, in his own colours: tipped towards us instead of away from the light
  let glass = new Float32Array(CASTS * 256), mirrored = 0
  function image(X, Z, u0, w0, u1, w1, c, tint) {
    if (mirrored * CASTS >= glass.length) { const d = new Float32Array(glass.length * 2); d.set(glass); glass = d }
    glass.set([X, Z, 0, 0, u0, w0, u1, w1, c.u0, c.v1, c.u1, c.v0, -X / 8.4, -Z / 8.4, 0, 0, tint[0], tint[1], tint[2], c.layer], mirrored++ * CASTS)
  }
  // One figure under construction. Local lengths are fractions of its height; positive u is the way it faces.
  const A = { x: 0, y: 0, H: 1, d: 1, lean: 0, cl: 1, sl: 0, dx: 0, back: 0, I: 0, sun: 0, al: 1, wide: 1, tall: 1 }
  function part(c, au, aw, turn, flip, kind, t1, t2, scale = 1, extra) {
    const a = turn - A.lean, C = cos(a), S = sin(a), u = au * A.cl - aw * A.sl, w = aw * A.cl + au * A.sl, k = A.H * scale, fl = flip ? -1 : 1
    const ux = C * fl, uy = -S * fl, wx = S, wy = C, x0 = c.x * A.wide, y0 = c.y * A.tall, d = A.d, cw = c.w * A.wide, ch = c.h * A.tall
    push(A.x + d * (u * A.H + (x0 * ux + y0 * wx) * k), A.y + w * A.H + (x0 * uy + y0 * wy) * k, d * ux * cw * k, uy * cw * k, d * wx * ch * k, wy * ch * k, c, kind, t1, t2, A.al, A.dx * d * fl, A.back, A.I, A.sun, extra)
  }
  const MH = 1 / 1.72 // metres to a figure's own height, for things people hold
  const REST = { sack: -.4, basket: -.37, headbasket: -.03, rug: -.62, baskets: -.58, satchel: -.36, mint: -.2, lantern: -.29, tray: -.02 } // how far below its hold a thing ends, for when it is set down
  const held = (name, u, w, turn = 0, scale = 1, flip = false, glow = 0) => part(p[name], u, w, turn, flip, 1, NONE, NONE, MH * 1.72 / A.ht * scale, glow)
  const hand = [0, 0]
  function arm(type, sx, sy, a0, a1, L) { const b = a1 - a0, flip = b < 0, q = min(BENDS - 1, abs(b) / BEND), cloth = type === 'bare' ? L.robe : L.cloth ??= L.robe.map((v, i) => v * 1.12 + (L.stripe && L.second ? L.second[i] * .16 : .03)), bent = i => part(arms[type][i], sx, sy, a0 + (q - i) * BEND * (flip ? -.5 : .5), flip, 0, cloth, L.skin)
    if (A.H < 56) bent(round(q)); else { const i = floor(q + .16), more = q - i; bent(min(BENDS - 1, i)); if (more > .16 && i < BENDS - 1) { const al = A.al; A.al *= more; bent(i + 1); A.al = al } }
    hand[0] = sx + sin(a0) * .165 + sin(a1) * .19; hand[1] = sy + cos(a0) * .165 + cos(a1) * .19; return hand }

  // which way the head of the one under construction points, so long ago, in eighths of a turn
  const G = { who: null, act: null, t: 0, seed: 0, ease: 1, ex: 0, ez: 1 }
  const headTo = ago => {
    const { who, act, ex, ez } = G; let look = who.looking === 1 ? 0 : lookOf(who, act, G.t - ago / 1000, G.seed) * (LOOKS[act] ? G.ease : who.walking ? who.stride ?? 1 : smooth(0, 1300, (who.since ?? 1e4) - ago) * smooth(0, 1100, (who.left ?? 1e4) + ago))
    if (who.looks) { const i = min(3, floor(ago / MELT * 4)), u = ago / MELT * 4 - i; look = lerp(look, lerp(who.looks[i], who.looks[i + 1], u), who.looking) } if (who.spin) look -= who.spin * ago
    const cr = cos(look), sr = sin(look), hx = who.dx * cr - who.dy * sr, hy = who.dx * sr + who.dy * cr; return atan2(hx * ez - hy * ex, -hx * ex - hy * ez) / (PI / 4)
  }, headAt = ago => { const a = headTo(ago); return min(4, round(abs(a))) + (a < 0 ? 10 : 0) }

  // who: { x, y, dx, dy, walking, walked, pose, act, seed, up }
  function person(who, L, light, t) {
    // somebody who is just turning is painted twice: as he was, and over that as he is
    if (who.was && !who.once) { const [view, side, k, gait] = who.was, al = who.fade ?? 1; person({ ...who, view: [view, side], pose: gait ?? who.pose, once: 1, fade: al * (1 - smooth(.4, 1, k)) }, L, light, t); person({ ...who, once: 1, fade: al * smooth(0, .6, k) }, L, light, t); return }
    const [px, py, s] = proj(who.x, who.y, who.up || 0), H = s * L.ht, seed = who.seed ?? .5; let pose = who.pose || 'stand'
    // which way they face, as seen from the terrace
    const r = hypot(who.x, who.y), ex = who.x / r, ez = who.y / r, fx = who.dx * ez - who.dy * ex, fz = who.dx * ex + who.dy * ez, turnA = atan2(abs(fx), -fz), vi = who.view ? who.view[0] : min(4, round(turnA / (PI / 4))), v = VIEWS[vi]
    A.x = px; A.y = py; A.H = H; A.ht = L.ht; A.d = who.view ? who.view[1] : fx < 0 ? -1 : 1; A.dx = light.dx; A.back = light.back; A.I = light.I; A.sun = light.sun; A.al = who.fade ?? 1
    const small = H < 26, tiny = H < 15
    const brisk = min(1, max(0, ((who.pace ?? .75) - .45) / .8)); let e = 0, bob = 0, swing = 0, roll = 0, u1 = 0, u2 = 0, l1 = 0, l2 = 0, run = pose === 'run', act = who.act ?? (who.walking ? who.mood : null)
    if (who.walking && pose !== 'sit' && pose !== 'bench') {
      // The foot on the ground stays where it was put: the body moves over it by exactly the distance walked.
      // An unhurried step is short, the foot hardly leaves the ground, and the weight goes over from one side to the other. It shortens as he comes to a stop.
      const step = (run ? .95 : L.kind === 'boy' || L.kind === 'girl' ? .56 : lerp(.44, .62, brisk)) * L.ht / 1.72, ph = (who.walked / (2 * step) + seed) % 1, short = who.stride ?? 1, half = step / 2 / L.ht * short
      const foot = q => q < .5 ? [half * (1 - 4 * q), 0] : [half * (4 * q - 3) , sin((q - .5) * 2 * PI)]
      ;[u1, l1] = foot(ph);[u2, l2] = foot((ph + .5) % 1); if (!run) { l1 *= lerp(.42, .7, brisk) * short; l2 *= lerp(.42, .7, brisk) * short } e = min(3, abs(u1) / .17 * 3); swing = half ? u1 / half * short * (run ? 1 : lerp(.55, 1, brisk)) : 0; bob = -.012 * (1 - abs(half ? u1 / half : 1)) * short * (run ? 2.4 : .75); if (!run) roll = sin(ph * 2 * PI) * short * lerp(.026, .012, brisk) * (A.H > 26 ? 1 : 0)
    } else if (!who.still) { bob = .0025 * sin(t * 1.3 + seed * 40); if (!who.up && pose === 'stand' && H > 26) roll = .013 * about(t, seed * 1.7 % 1, 11, 1.8) * smooth(0, 1700, who.since ?? 1e4) * smooth(0, 1500, who.left ?? 1e4) }
    A.lean = (who.lean ?? (run ? .2 : who.walking ? .02 : 0) * (who.walking ? who.stride ?? 1 : 1)) * abs(fx) + roll + (who.sway ? .05 * sin(t * 1.3 + seed * 6) * who.sway + .045 * sin(t * 2.6 + seed * 9) * (who.wobble ?? 0) : 0); A.cl = cos(A.lean); A.sl = sin(A.lean)
    let low = pose === 'sit' || pose === 'bench' ? who.low ?? 1 : 0
    // getting down or up: a bow forward, one hand to the ground, the feet folded under the robe
    const getting = pose === 'sit' && low > 0 && low < 1 ? sin(PI * low) : 0; if (getting) { A.lean += .22 * getting * abs(fx); A.cl = cos(A.lean); A.sl = sin(A.lean) }
    if (pose === 'sleep') { const down = who.low ?? 1, lie = smooth(.62, 1, down); low = smooth(0, .38, down); pose = 'sit'
      if (lie > 0) { const keep = [A.d, A.al, A.lean, A.cl, A.sl]; A.d = seed * 3 % 1 < .5 ? -1 : 1; A.al = lie; A.lean = 0; A.cl = 1; A.sl = 0; part(f[seed < .5 ? 'sleep-a' : 'sleep-b'], 0, .006 * sin(t * 1.1 + seed * 30) * 0, 0, false, 0, L.robe, L.skin); part(heads[L.head.startsWith('hood') ? 'shaven' : L.head].s, -.325, -.075, 1.28 + .012 * sin(t * 1.1 + seed * 30), false, 0, L.skin, L.hat); if (lie > .98) return; [A.d, A.al, A.lean, A.cl, A.sl] = keep; A.al = 1 - lie; A.lean = -.9 * lie * (A.d === (seed * 3 % 1 < .5 ? -1 : 1) ? 1 : -1); A.cl = cos(A.lean); A.sl = sin(A.lean) } }
    // bending to something on the ground: part of the way down, and up and down a little with the work
    const stoop = act === 'lay' && !who.walking ? smooth(0, 800, who.since ?? 1e4) * smooth(0, 700, who.left ?? 1e4) * (.52 + .06 * sin(t * 1.3 + seed * 30)) : act === 'climb' ? .3 * (who.eased ?? 1) : .46 * (who.dip ?? 0)
    if (who.roll) { const a = who.roll; A.lean = a; A.cl = cos(a); A.sl = sin(a); A.x += A.d * -.5 * A.sl * H; A.y += (-.5 + .5 * A.cl) * H }
    const seated = pose === 'sit' && low > .72, bench = pose === 'bench' && low > .6, drop = pose === 'sit' ? .46 * low : pose === 'bench' ? .2 * low : .46 * stoop, going = seated ? smooth(.72, 1, low) : bench ? smooth(.6, 1, low) : 0, top = -.845 + drop + bob, side = abs(fx), sh = v === 's' ? 0 : v === 'f' || v === 'b' ? .084 : .052
    // ---- what the hands are doing
    let a0 = .1, a1 = .26, b0 = -.1, b1 = -.02, aOn = true, bOn = true, nod = 0; const tt = t + seed * 50, moving = who.walking
    if (moving) { const k = run ? .8 : lerp(.12, .3, brisk); a0 = .1 - swing * k; a1 = a0 + (run ? lerp(.16, 1.3, who.stride ?? 1) : .16); b0 = -.1 + swing * k + .2 * (who.stride ?? 1); b1 = b0 + lerp(.08, run ? 1.3 : .16, who.stride ?? 1); if (v === 'f' || v === 'b') { a0 = .1; a1 = lerp(.26, .12, who.stride ?? 1) + .09 * swing; b0 = -.1; b1 = lerp(-.02, -.12, who.stride ?? 1) + .09 * swing } if (L.kind === 'man' && !run && brisk < .6 && !who.carry && seed * 379 % 1 < .22) { const k = v === 's' || v === 'q' ? [-.5, .3, -.46, .34] : v === 'f' ? null : [.42, -.75, -.42, .75]; if (k) { const m = who.stride ?? 1; a0 = lerp(a0, k[0], m); a1 = lerp(a1, k[1], m); b0 = lerp(b0, k[2], m); b1 = lerp(b1, k[3], m) } } }
    else if (!small && pose === 'stand' && L.kind === 'man' && !who.carry && !(act && act !== 'listen')) { // nothing to do but stand there
      const [p, q, m, s] = held_(t, seed * 3.1 % 1, 21 + 13 * seed, 1.7), set = v === 'b' || v === 'p' ? IDLE.back : v === 's' ? IDLE.side : IDLE.front, A0 = set[floor(p * 5)], B0 = set[floor(q * 5)], w = smooth(0, 1300, who.since ?? 1e4) * smooth(0, 1100, who.left ?? 1e4)
      a0 = lerp(a0, lerp(A0[0], B0[0], m), w); a1 = lerp(a1, lerp(A0[1], B0[1], m), w); b0 = lerp(b0, lerp(A0[2], B0[2], m), w); b1 = lerp(b1, lerp(A0[3], B0[3], m), w)
      if (q > .3 && q < .5 && set !== IDLE.back) { const k = smooth(4, 5.2, s) * smooth(9, 7.8, s) * w; a0 = lerp(a0, 1.05, k); a1 = lerp(a1, 2.72 + .07 * sin(t * 5) * smooth(5.2, 5.6, s) * smooth(7.6, 7.2, s), k) } // a hand to the head for a moment
    }
    if (getting && !act) { a0 = lerp(a0, .75, getting); a1 = lerp(a1, .55, getting); b0 = lerp(b0, .55, getting); b1 = lerp(b1, .4, getting); nod = .12 * getting }
    // Whatever the hands are to do, they come to it and leave it by degrees.
    const ease = moving ? who.stride ?? 1 : smooth(0, 1000, who.since ?? 1e4) * smooth(0, 900, who.left ?? 1e4) * (who.eased ?? 1), from0 = a0, from1 = a1, from2 = b0, from3 = b1, swell = (pace, a = .1, b = .7) => smooth(a, b, wave(t * pace, seed))
    switch (act) {
      case 'tell': { const g = wave(t * .56, 0), k = wave(t * .37, .3); a0 = 1.0 + .5 * g; a1 = 1.7 + .6 * k; b0 = -.95 + .3 * k; b1 = -1.35 + .3 * g; break }
      case 'talk': { const c = who.talk ? swell(.42, -.1, .5) : 0; a0 = .3 + .32 * c; a1 = 1.2 + .65 * c + .1 * c * sin(tt * 1.5); break }
      case 'listen': if (seed > .55) { aOn = v !== 'b'; if (seed > .8) { a0 = .2; a1 = 1.5 + .1 * sin(seed * 9); b0 = -.1; b1 = -.1 } } break
      case 'clap': { const c = .16 * sin(t * 5 + (seed * 2 | 0) * .5); a0 = .55; a1 = 1.95 + c; b0 = -.5; b1 = -1.9 - c; break }
      case 'drum': { const c = .28 * max(0, sin(t * 6.4 + seed * 3)); a0 = .5; a1 = 1.45 - c; b0 = -.45; b1 = -1.35 + .28 * max(0, sin(t * 6.4 + seed * 3 + PI)); break }
      case 'lute': a0 = .4; a1 = 1.5 + .1 * sin(t * 6); b0 = -.6; b1 = -1.9; break
      case 'iron': { const c = .25 * sin(t * 6.4); a0 = 1.9; a1 = 2.6 + c; b0 = -1.9; b1 = -2.6 - c; break }
      case 'dance': { const c = wave(t * 1.8, seed); a0 = 1.6 + .3 * c; a1 = 2.4 + .4 * c; b0 = -1.5 + .3 * c; b1 = -2.2 + .4 * c; A.lean += .1 * sin(t * 2.6) * ease; A.cl = cos(A.lean); A.sl = sin(A.lean); break }
      case 'eat': { const c = smooth(.3, .95, sin(tt * .5)); a0 = .45 + .15 * c; a1 = 1.5 + 1.0 * c; nod = .1 * c; bOn = v === 'f'; break }
      case 'cook': { const c = sin(tt * 1.05); a0 = .35 + .1 * c; a1 = 1.1 + .35 * c; b0 = -.25; b1 = -1.0 + .3 * sin(tt * .7); nod = .1; break }
      case 'offer': a0 = .55; a1 = 1.7 + .1 * sin(tt * .6); break
      case 'reach': a0 = .6; a1 = 1.45 + .12 * sin(tt * .5); break
      case 'pull': a0 = .85; a1 = 1.25; b0 = .75; b1 = 1.15; break
      case 'sew': { const c = sin(tt * 1.5); a0 = .7; a1 = 1.6 + .3 * c; b0 = .6; b1 = 1.4; nod = .16; break }
      case 'thread': a0 = 1.25; a1 = 1.6 + .08 * sin(tt * 1.2); b0 = 1.15; b1 = 1.5; break
      case 'point': a0 = 1.3; a1 = 1.7; break
      case 'sweep': { const c = sin(tt * 1.5); a0 = .55 + .2 * c; a1 = 1.15 + .3 * c; b0 = .35 + .2 * c; b1 = .8 + .3 * c; nod = .14; break }
      case 'write': a0 = .5; a1 = 1.5 + .06 * sin(tt * 3.4); b0 = -.3; b1 = -1.1; nod = .2; break
      case 'pour': a0 = .9; a1 = 1.9 + .1 * sin(tt * .4); break
      case 'pyramid': a0 = 1.35; a1 = 1.6; b0 = -1.35; b1 = -1.6; break
      case 'drive': a0 = .8; a1 = 1.45; b0 = .75; b1 = 1.4; break
      case 'mind': { const c = smooth(.55, .95, sin(tt * .22)); a0 = .3 + .3 * c; a1 = 1.35 + .35 * c; break }
      case 'watch': a0 = .3; a1 = 1.3; break
      case 'sip': { const c = smooth(.45, .95, sin(tt * .34)); a0 = .4 + .25 * c; a1 = 1.5 + 1.15 * c; nod = -.05 * c; break }
      case 'haul': { const c = sin(tt * 1.05); a0 = 1.75 + .25 * c; a1 = 2.5 + .2 * c; b0 = 1.6 - .25 * c; b1 = 2.35 - .2 * c; nod = -.12; break }
      case 'lay': { const c = sin(tt * 1.25); a0 = .55 + .15 * c; a1 = .7 + .2 * c; b0 = .45 - .15 * c; b1 = .6 - .2 * c; nod = .24; break }
      case 'pointup': a0 = 2.0 + .04 * sin(tt * .8); a1 = 2.2; break
      case 'cheer': { const c = .22 * sin(t * 4.4 + seed * 9); a0 = 2.35 + c; a1 = 2.75 + c; b0 = -2.3 + c; b1 = -2.7 + c; break }
      case 'climb': { const c = sin(t * 3.6 + seed * 9); a0 = 1.9 + .4 * c; a1 = 2.6 + .3 * c; b0 = 1.9 - .4 * c; b1 = 2.6 - .3 * c; break }
      case 'push': a0 = .95; a1 = 1.4; b0 = .88; b1 = 1.35; break
      case 'tug': a0 = 1.3; a1 = 1.5; b0 = 1.2; b1 = 1.45; break
      case 'argue': { const g = wave(t * 1.3, seed), k = wave(t * .9, seed + .4); a0 = 1.2 + .6 * g; a1 = 1.9 + .8 * k; b0 = -.7 + .5 * k; b1 = -1.3 + .7 * g; break }
      case 'pipe': a0 = .5; a1 = 2.2 + .06 * sin(tt * 5); b0 = .35; b1 = 1.95 + .06 * sin(tt * 4 + 1); break
      case 'show': { const g = wave(t * .42, seed); a0 = .85 + .25 * g; a1 = 1.6 + .3 * g; b0 = -.8 + .2 * g; b1 = -1.7 + .25 * g; break }
      case 'steer': a0 = 1.02; a1 = 1.32; b0 = .98; b1 = 1.28; break
    }
    if (act && ease < 1) { a0 = lerp(from0, a0, ease); a1 = lerp(from1, a1, ease); b0 = lerp(from2, b0, ease); b1 = lerp(from3, b1, ease); nod *= ease }
    if (who.stroll && !who.carry) { const c = swell(.4) * (who.stride ?? 1); a0 = lerp(a0, .35, c); a1 = lerp(a1, 1.5 + .2 * sin(tt * 1.4), c) }
    if (who.doing === 'hitch') { const c = smooth(300, 1300, who.since) * smooth(300, 1200, who.left); a0 = lerp(a0, .55, c); a1 = lerp(a1, 2.35 + .12 * sin(tt * 2.2), c) }
    if (who.kick) { u1 = .34 * who.kick; l1 = .5 * who.kick }
    const down_ = who.lower ?? 0, free0 = a0, free1 = a1, free2 = b0, free3 = b1
    switch (who.carry) {
      case 'orange': case 'pole': case 'bench': a0 = .5; a1 = 2.2; break
      case 'headbasket': b0 = -.5; b1 = -2.7; if (v === 's' || v === 'q') { b0 = .9; b1 = 2.95 } break
      case 'bread': a0 = 1.0; a1 = 2.98; break
      case 'basket': case 'bucket': a0 = .08; a1 = .12; break
      case 'lantern': a0 = .35; a1 = .75; break
      case 'stick': { const k = act === 'tell' ? 1 - ease : 1; a0 = lerp(a0, .4, k); a1 = lerp(a1, 1.1 + (moving ? .12 * swing : 0), k); break }
      case 'tray': a0 = .7; a1 = 2.4; break
      case 'balance': a0 = b0 = .62; a1 = b1 = 1.5; break
      case 'brolly': a0 = .25; a1 = 2.8; break
      case 'sack': a0 = -.1; a1 = 2.4; break
      case 'mint': case 'bowl': case 'paper': case 'cup': { const k = act ? 1 - ease : 1; a0 = lerp(a0, .3, k); a1 = lerp(a1, 1.55, k); break }
    }
    // setting it down, or taking it up: both hands go with it, and then they are free
    if (down_) { const c = 4 * down_ * (1 - down_); a0 = lerp(lerp(a0, free0, down_), .62, c); a1 = lerp(lerp(a1, free1, down_), .42, c); b0 = lerp(lerp(b0, free2, down_), .5, c); b1 = lerp(lerp(b1, free3, down_), .32, c) }
    const ground = (seed * 7 % 1 < .5 ? -.32 : .32), bear = (name, u, w, turn = 0, scale = 1, flip = false, glow = 0) => { if (!down_ && who.fades === undefined) return held(name, u, w, turn, scale, flip, glow); const al = A.al; A.al *= who.fades ?? 1; held(name, lerp(u, ground + (name === 'sack' || name === 'rug' ? .14 : 0), down_), lerp(w, (REST[name] ?? -.3) / A.ht - .012, down_), turn * (1 - down_), lerp(scale, 1, down_), flip, glow); A.al = al }
    // A lantern, a basket and a bucket stay in the right hand whichever way he turns: where that hand is follows from his heading and never jumps.
    const right = (who.carry === 'lantern' || who.carry === 'basket' || who.carry === 'bucket' || who.carry === 'brolly') && !small && !seated && !bench, front = A.d > 0 || v === 'f', turnR = (fx + .16 * fz) * A.d, grip = () => carryHand(who, arm(L.sleeve, .084 * fz * A.d, sy, atan2(turnR * sin(a0), cos(a0)), atan2(turnR * sin(a1), cos(a1)), L), t, bear)
    const back = v === 'b' || v === 'p', shy = (seated || bench ? .81 : .795) - drop, sy = -shy + bob
    const robeT = L.stripe && L.second ? L.second : NONE, lapT = L.body === 'gown' ? NONE : robeT
    // what they carried stands beside them while they sit
    if (who.beside && !small && REST[who.beside] != null) { const own = who.beside === 'sack' || who.beside === 'rug' ? .14 : 0, k = (seed * 7 % 1 < .5 ? -.32 : .32) + own; const keep = [A.lean, A.cl, A.sl]; A.lean = 0; A.cl = 1; A.sl = 0; held(who.beside, k, REST[who.beside] / A.ht - .012, 0, 1, false, who.beside === 'lantern' ? 1 : 0); [A.lean, A.cl, A.sl] = keep }
    // ---- far things first
    if (seated || bench) {
      if (!small && bOn && v !== 'b' && act) { if (v === 's') arm(L.sleeve, 0, sy, b0, b1, L) }
      const al = A.al; if (going < 1) { A.al = al * (1 - smooth(.55, 1, going)); A.tall = max(.4, 1 - drop / .845); A.wide = 1 + drop * .8; part(bodies[L.body][v][0], 0, 0, 0, false, 0, L.robe, robeT); A.tall = A.wide = 1 }
      A.al = al * smooth(0, .6, going); part((seated ? (L.kind === 'woman' ? mounds : sits) : benches)[v], 0, 0, 0, false, 0, L.robe, lapT); A.al = al
    } else {
      if (!tiny && !(pose === 'sit' && low > .3)) {
        const hip = -.46 + bob + drop * .7, side2 = v === 'f' || v === 'b', persp = CAM / who.y
        const leg = (u, l, k) => { if (!(who.kick && k > 0)) { const still = who.walking ? 1 - (who.stride ?? 1) : 1; if (!who.walking) u = l = 0; if (!side2) u += k * .034 * still } const du = side2 ? k * .045 : u * side + (v === 's' ? 0 : k * .025), dv = -u * fz * persp - l * .055, bend = side2 ? 0 : min(KNEES - 1, round(l * (run ? 1.3 : .75) / KNEE)), hx = side2 ? k * .04 : 0, a = atan2(du - hx, -hip + dv), len = hypot(du - hx, -hip + dv) / .455
          const c = side2 ? f[L.leg + 'F'] : legs[L.leg][bend]; const keep = [A.lean, A.cl, A.sl]; if (!who.roll) { A.lean = 0; A.cl = 1; A.sl = 0 } part(c, hx, hip, a + bend * KNEE * .5, false, 0, L.legs, L.shoe, min(1.06, len)); [A.lean, A.cl, A.sl] = keep }
        leg(u2, l2, -1); leg(u1, l1, 1)
      }
      if (right && !front) grip(); else if (!small && (v === 's' || v === 'q') && bOn) { const h = arm(L.sleeve, v === 'q' ? -.05 : 0, sy, b0, b1, L); if (who.carry2 === 'stick' || act === 'tell') held('stick', h[0], h[1] + .01, -.06, 1) }
      if (!small && back && (act || who.carry) && aOn && !right) { const al = A.al; if (!who.carry) A.al *= ease; const h = arm(L.sleeve, v === 'b' ? sh : .04, sy, a0, a1, L); carryHand(who, h, t, bear); A.al = al }
      if (L.gear === 'water' && !small) held('skin', -.03, -.6 + bob, 0, 1)
      if (drop) { A.tall = 1 - drop / .845; A.wide = 1 + drop * .75 } { const e0 = H > 46 ? floor(e + .16) : round(e), more = H > 46 ? e - e0 : 0; part(bodies[L.body][v][min(3, e0)], 0, bob, 0, false, 0, L.robe, robeT); if (more > .16 && e0 < 3) { const al = A.al; A.al *= more; part(bodies[L.body][v][e0 + 1], 0, bob, 0, false, 0, L.robe, robeT); A.al = al } } A.tall = A.wide = 1
      if (L.apron && !small && !back) held('apron', v === 's' ? .03 : v === 'q' ? .02 : 0, -.66 + bob, 0, v === 's' ? .8 : 1)
      if (L.gear === 'water' && !small && !back) held('cups', .02 * side, -.62 + bob)
      if (who.carry === 'baby' && !small && back) held('baby', 0, -.68 + bob, 0, 1)
      if (who.carry === 'sack' && !tiny) bear('sack', -.02, -.8 + bob, 0, .95); if (who.carry === 'rug' && !tiny) bear('rug', .0, -.78 + bob, 0, .9); if (who.carry === 'satchel' && !small) bear('satchel', .0, -.74 + bob, 0, .62); if (who.carry === 'bench') bear('bench', .02, -.8 + bob, -.12, .62); if (who.carry === 'pole') bear('post', -.52, -.62 + bob, 1.28, .62)
    }
    // ---- head
    if (who.high_) { nod -= .68 * who.high_; }
    if (who.doing === 'sky') nod -= .5 * smooth(500, 1700, who.since) * smooth(400, 1500, who.left)
    const top_ = top + .005, face = n => { const hv = VIEWS[n % 10], hd = (n > 9 ? -1 : 1) * A.d, tilt = -(nod + .03 * wave(t * .4, seed)) * (hv === 'b' || hv === 'f' ? .3 : 1), hc = heads[L.head][hv]; part(hc, v === 's' ? .004 : 0, top_, hd < 0 ? -tilt : tilt, hd < 0, 0, L.skin, L.hat) }
    // a head on its way from one side to another is painted as both for a moment. Most are nowhere near that, and are not asked about any further
    { G.who = who; G.act = act; G.t = t; G.seed = seed; G.ease = ease; G.ex = ex; G.ez = ez; const to = headTo(0), now = min(4, round(abs(to))) + (to < 0 ? 10 : 0), near = min(abs(abs(to) % 1 - .5), abs(to), 4 - abs(to)); let m = null
      if (H > 26 && (near < .32 || who.spin || who.looks)) { const was = abs(headTo(MELT) - to) + abs(headTo(MELT / 2) - to); if (was > .002 && near < was * 1.3 + .05) m = melting(now, headAt) }
      if (!m) face(now); else { const al = A.al; A.al = al * (1 - smooth(.4, 1, m[0])); face(m[1]); A.al = al * smooth(0, .6, m[0]); face(now); A.al = al } }
    if (L.gear === 'water') held('wshat', .02 * side, top - .125 + (small ? .01 : 0), 0, 1); if (who.carry === 'headbasket') bear('headbasket', .01, top - .145, 0, 1); if (who.carry === 'bread') bear('bread', .02, top - .13, 0, 1); if (who.carry === 'baskets') bear('baskets', .0, top - .35, 0, 1)
    if (who.wrap && !small && !who.carry) part(p['blanket' + floor(seed * 53 % 1 * 5)], 0, top + .15, 0, false, 1, NONE, WRAPS[floor(seed * 97 % 1 * WRAPS.length)], 1 / 1.72)
    if (who.carry === 'balance') { const al = A.al; A.wide = .72; A.al *= who.fades ?? 1; held('balance', .06, -.6 + bob, .05 * sin(t * 1.9) + .1 * sin(t * 2.7) * (who.wobble ?? 0), 1); A.wide = 1; A.al = al }
    // ---- near arm, or both arms in front
    if (!small) {
      if (act === 'drum' && !back) held('drum', .01, -.47 + bob + drop * .6, 0, 1); if (act === 'lute' && !back) held('lute', .03, -.5 + bob + drop * .6, 0, 1); if (act === 'pipe' && !back) held('pipe', .055, top - .035, -.5, 1); if (act === 'show' && !tiny) held('snake', 0, -.79 + bob, 0, 1)
      if (act === 'write' && !back) held('paper', .05, -.6 + drop)
      // a woman's hands stay under her veil until she needs them
      const al = A.al; if (L.kind === 'woman' && !who.carry) A.al *= moving ? who.stride ?? 1 : act ? ease : 0
      if (!back && A.al > .01) {
        if (v === 'f' || (v === 'q' && act && act !== 'talk' && act !== 'eat')) { if (bOn) { const h = arm(L.sleeve, right ? sh * A.d : -sh, sy, b0, b1, L); if (act === 'iron') held('clappers', h[0], h[1], 0, 1) } }
        if (right) { if (front) grip(); else arm(L.sleeve, v === 's' ? 0 : sh * .9, sy, b0, b1, L) } else if (aOn) { const h = arm(L.sleeve, v === 's' ? 0 : sh * (v === 'q' ? .9 : 1), sy, a0, a1, L); if (act === 'iron') held('clappers', h[0], h[1]); carryHand(who, h, t, bear) }
      } else if (right && back) { if (front) grip() } else if (back && !(act && ease === 1) && !who.carry && L.kind !== 'woman' && !seated && !bench) { if (act) A.al *= 1 - ease; arm(L.sleeve, sh, sy, a0 * .6, a1 * .6, L); arm(L.sleeve, -sh, sy, -a0 * .6, -a1 * .6, L) }
      A.al = al
    }
  }
  function carryHand(who, h, t, bear) {
    const c = who.carry; if (!c || c === 'pole' || c === 'bench' || c === 'satchel' || c === 'headbasket' || c === 'sack' || c === 'baby' || c === 'rug' || c === 'bread' || c === 'baskets' || c === 'balance') return
    if (c === 'broom') bear('broom', h[0], h[1], .5 + .2 * sin((t + (who.seed ?? .5) * 50) * 1.5)); else if (c === 'brolly') bear(c, h[0] - .01, h[1] - .2, -.06, .95); else if (c === 'tray') bear('tray', h[0], h[1] - .02); else bear(c, h[0], h[1], 0, 1, false, c === 'lantern' ? 1 : 0)
  }
  // Things on wheels and legs, in metres. d: 1 heads right.
  const M = { s: 1 }
  function thing(name, X, Z, w, light, { d = 1, turn = 0, scale = 1, glow = 0, u = 0, al = 1, tint = NONE, wide = 1, tall = 1, reveal = 1 } = {}) {
    const c = p[name], [x, y, s] = proj(X, Z, 0), C = cos(turn), S = sin(turn), k = s * scale, W = c.w * reveal, ax = C * W * k, ay = S * W * k, bx = -S * c.h * tall * k, by = C * c.h * tall * k, ox = c.x * k, oy = c.y * tall * k
    push(x + d * wide * (u * s + ox * C - oy * S), y - w * s + ox * S + oy * C, d * wide * ax, ay, d * wide * bx, by, reveal < 1 ? { layer: c.layer, u0: c.u0, v0: c.v0, u1: c.u0 + (c.u1 - c.u0) * reveal, v1: c.v1 } : c, 1, NONE, tint, al, light.dx * d, light.back, light.I, light.sun, glow)
  }
  // something lying on the ground, tipped back to lie flat
  function flat(name, X, Z, scale, light, al, d = 1, tint = NONE) { const c = p[name], [x, y, s] = proj(X, Z, 0), k = s * scale, v = k * CAM / Z * 2.1; push(x + d * c.x * k, y + (c.y + c.h * 0) * v, d * c.w * k, 0, 0, c.h * v, c, 1, NONE, tint, al, 0, .2, light.I, light.sun, 0) }
  function fixed(name, light, glow, al = 1, extra = NONE, { tall = 1, foot = 0, reveal = 1, skew = 0 } = {}) { const c = p[name]; if (!c) return; const w = c.pw / 2 * reveal, h = c.ph / 2 * tall; push(c.k + skew * h, foot ? foot - (foot - c.y0) * tall : c.y0, w, 0, -skew * h, h, reveal < 1 ? { layer: c.layer, u0: c.u0, v0: c.v0, u1: c.u0 + (c.u1 - c.u0) * reveal, v1: c.v1 } : c, 1, NONE, extra, al, light.dx, light.back, light.I, light.sun, glow) }
  // More of something below the edge of the picture, drawn out from the last of it
  function deeper(names, from, to, light, extra) { for (const n of names) { const c = p[n], h = c.ph / 2, a = (from - c.y0) / h, v = k => c.v0 + (c.v1 - c.v0) * k; push(c.k, from, c.pw / 2, 0, 0, to - from, { layer: c.layer, u0: c.u0, u1: c.u1, v0: v(a), v1: v(a + (1 - a) * .55) }, 1, NONE, extra, 1, light.dx, light.back, light.I, light.sun, 0) } }
  const near = (name, dx, dy, turn, ax, ay, light) => { const c = p[name], w = c.pw / 2, h = c.ph / 2, C = cos(turn), S = sin(turn), ox = c.k - ax, oy = c.y0 - ay; push(ax + dx + ox * C - oy * S, ay + dy + ox * S + oy * C, C * w, S * w, -S * h, C * h, c, 1, NONE, NONE, 1, light.dx, light.back, light.I, light.sun, 0) }
  const BUILD = { horse: { leg: .95, y: 1.02, reach: .3, body: .14, neck: .5, at: .74, front: .52, rear: -.58 }, donkey: { leg: .66, y: .7, reach: .2, body: .12, neck: .3, at: .48, front: .32, rear: -.4 }, dog: { leg: .34, y: .36, reach: .13, body: .06, neck: .16, at: .33, front: .24, rear: -.28 } }
  // how much of its length a thing shows: all of it crossing in front of us, much less coming or going
  const broad = b => { const r = hypot(b.x, b.y), side = (b.dx * b.y - b.dy * b.x) / r; return .5 + .5 * smooth(.1, .8, abs(side)) }
  function beast(kind, b, light, t, al = 1) { // four legs driven by the ground covered
    const m = BUILD[kind] ?? BUILD.donkey, q = b.walked / (m.reach * 4), sd = b.seed ?? .3, wide = b.wide ?? 1, o = { d: b.d, wide, al }
    const leg = (u, a) => { const ph = ((q + a) % 1 + 1) % 1, st = ph < .6, go = b.walking ? b.stride ?? 1 : 0, k = lerp((a * 7 % 1 - .5) * .3, st ? 1 - ph / .3 : -1 + (ph - .6) / .2, go), lift = st ? 0 : sin((ph - .6) / .4 * PI) * m.reach * .42 * go; thing(kind + '-leg', b.x, b.y, m.y - .02 + lift, light, { ...o, u, turn: -asin(clamp(k * m.reach / m.leg, -.6, .6)) }) }
    leg(m.front - .06, .5); leg(m.rear - .06, .0)
    thing(kind + '-body', b.x, b.y, m.y + m.body, light, o); leg(m.front, .0); leg(m.rear, .5)
    const set = b.stubborn ? -.28 + .12 * sin(t * 1.3) : b.drink ? .98 * b.drink * smooth(-.75, -.2, wave(t * .16, sd)) : 0; thing(kind + '-head', b.x, b.y, m.y + m.neck, light, { ...o, u: m.at, turn: (kind === 'horse' ? .04 : .1) * sin(t * .9 + sd * 9) + (b.walking ? .04 * (b.stride ?? 1) * sin(q * 12.566) : 0) + set })
  }
  // A bicycle and its rider: the wheels turn by the ground covered, and the feet go round with them.
  function cycle(b, L, light, t) {
    const [px, py, s] = proj(b.x, b.y, 0), H = s * L.ht, wide = broad(b), o = { d: b.d, wide }, a = b.walked / .335, crank = b.walked / 1.05
    for (const u of [-.53, .56]) thing('cyclewheel', b.x, b.y, .335, light, { ...o, u, turn: a })
    A.x = px; A.y = py; A.H = H; A.ht = L.ht; A.d = b.d; A.dx = light.dx; A.back = light.back; A.I = light.I; A.sun = light.sun; A.al = 1; A.lean = 0; A.cl = 1; A.sl = 0; A.wide = 1
    const hx = -.2 * wide / L.ht, hy = -.93 / L.ht, foot = k => { const c = crank + k * PI, fx = .17 * sin(c) * wide / L.ht, fy = -(.32 - .17 * cos(c)) / L.ht, du = fx - hx, dv = fy - hy, len = min(1, hypot(du, dv) / .47), bend = min(KNEES - 1, round(2 * Math.acos(len) / KNEE)); part(legs[L.leg][bend], hx, hy, atan2(du, dv) + bend * KNEE * .5, false, 0, L.legs, L.shoe) }
    foot(1); thing('cycle', b.x, b.y, 0, light, o); foot(0)
    A.x += A.d * (hx - .075 * wide) * H; A.y = py + (hy + .205) * H; A.wide = wide; A.lean = .16; A.cl = cos(.16); A.sl = sin(.16); part(benches.s, 0, 0, 0, false, 0, L.robe, L.stripe && L.second ? L.second : NONE); A.wide = 1
    part(heads[L.head].s, .004, -.64, -.12, false, 0, L.skin, L.hat); if (H > 26) arm(L.sleeve, .0, -.585, 1.0, 1.42, L)
  }
  return { f, p, push, faded, shade, image, person, thing, flat, fixed, deeper, near, beast, cycle, broad, get data() { return data }, get count() { return n }, get cast() { return cast }, get casts() { return m }, get glass() { return glass }, get mirrored() { return mirrored }, begin() { n = m = mirrored = 0 }, start() { n = 0 } }
}
