// Things that came to the square later: the hot hours, the travelling troupe, rain and winter. Same strokes and measures as props.js.
import { blob, flat, ribbon, oval, lerp, THREE } from './paint.js'
import { adder, both, round, line, pole, loaf } from './props.js'
const INK = '#2c2238', TAU = Math.PI * 2

export function moreCells() {
  const cells = [], add = adder(cells), lay = (name, w, paint) => add(name, -w, -w * .5, w, w * .5, paint)

  // ---------------------------------------------------------------- the hot hours
  // one dish for everybody, on a low round table
  add('dish', -.6, -.05, .6, .52, (s, q, m) => {
    for (const u of [-.3, .3]) pole(s, [q(u * .8, .2), q(u, 0)], [5, 5], '#6a4636')
    const t = oval(...q(0, .22), m * .52, m * .11); s.piece(t, '#a5683a', .95, 1.4); both(s, blob([q(-.54, .2), q(0, .14), q(.54, .2), q(.3, .08), q(-.3, .08)], .8), .7, t)
    const d = oval(...q(0, .26), m * .32, m * .075); s.piece(d, '#4f7f94', .9, 1.2); s.on(s.B.c, oval(...q(0, .27), m * .27, m * .055), '#efe4c8', 0, d)
    const c = blob([q(-.24, .27), q(-.13, .37), q(.02, .42), q(.15, .36), q(.24, .27), q(0, .22)], .85); s.piece(c, '#e8c67c', .95, 1); round(s, q, c, -.24, .22, .24, .42, .6)
    for (const [u, w, a, k] of [[-.07, .36, .5, '#dd7a2c'], [.05, .38, -.4, '#dd7a2c'], [.11, .33, .9, '#7f9a4c'], [-.13, .31, -.7, '#c9542f'], [0, .33, 1.4, '#c9542f'], [.02, .42, .1, '#7a4a34']]) s.piece(ribbon([q(u - Math.cos(a) * .05, w - Math.sin(a) * .025), q(u + Math.cos(a) * .05, w + Math.sin(a) * .025)], [7, 5]), k, .95, .5)
    loaf(s, q, m, -.41, .25, .075); loaf(s, q, m, .42, .24, .075); loaf(s, q, m, .36, .2, .07)
  })
  // draughts on an upturned crate
  add('board', -.42, -.05, .42, .5, (s, q) => {
    const f = flat([q(-.31, .26), q(.31, .26), q(.31, 0), q(-.31, 0)]); s.piece(f, '#a5683a', .92, 1.4); both(s, f, .55, f); for (const w of [.09, .17]) line(s, [q(-.31, w), q(.31, w)], [2, 2], '#5a3428', .6)
    const P = (i, j) => q((i - 4) * .085 * (1 - j * .02), .27 + j * .022); s.piece(flat([P(-.5, -.4), P(8.5, -.4), P(8.5, 8.4), P(-.5, 8.4)]), '#8a4a30', .95, 1.2); s.on(s.B.c, flat([P(0, 0), P(8, 0), P(8, 8), P(0, 8)]), '#ecd6a4', 0)
    for (let j = 0; j < 8; j++) for (let i = j % 2; i < 8; i += 2) s.dark(flat([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]), '#6a3828', .85)
    for (const [i, j, k] of [[1.5, .5, 0], [3.5, .5, 0], [6.5, 1.5, 0], [2.5, 2.5, 0], [5.5, 2.5, 0], [4.5, 4.5, 1], [1.5, 5.5, 1], [6.5, 6.5, 1], [3.5, 7.5, 1], [7.5, 7.5, 1]]) { const c = P(i, j); s.piece(oval(c[0], c[1] - 2, 4.6, 2.8), k ? '#f4ead2' : INK, .95, .4) }
  })
  // where the animals drink
  add('trough', -1.0, -.12, 1.0, .75, (s, q) => {
    s.dark(blob([q(-.9, .06), q(-.4, -.06), q(.4, -.08), q(.92, .04), q(.7, .14), q(-.7, .14)], .8), '#6a4438', .5)
    const f = flat([q(-.82, .44), q(.82, .44), q(.8, .02), q(-.8, .02)]); s.piece(f, '#c99a7c', .92, 1.8); both(s, f, .5, f); for (const u of [-.3, .28]) line(s, [q(u, .43), q(u + .01, .03)], [1.4, 1.6], '#6a4438', .6); for (let i = 0; i < 16; i++) line(s, [q(s.rr(-.7, .7), s.rr(.06, .38)), q(s.rr(-.7, .7), s.rr(.06, .38))].map((p, j, a) => [lerp(a[0][0], p[0], .12 * j), lerp(a[0][1], p[1], .12 * j)]), [1.6, 1], '#7a4a3a', .4)
    s.dark(blob([q(-.82, .1), q(0, .16), q(.82, .08), q(.82, 0), q(-.82, 0)], .6), '#6f7a5a', .35)
    const t = flat([q(-.84, .44), q(.84, .44), q(.76, .63), q(-.76, .63)]); s.piece(t, '#dcb494', .9, 1.4); const w = flat([q(-.73, .48), q(.73, .48), q(.67, .59), q(-.67, .59)]); s.on(s.B.c, w, '#5f93a8', .95); both(s, flat([q(-.7, .6), q(.7, .6), q(.7, .56), q(-.7, .56)]), .8, w)
    s.gou(ribbon([q(-.45, .51), q(-.1, .515), q(.2, .505)], [1, 3, 1]), '#f4f6f2', .8); s.gou(ribbon([q(.3, .55), q(.5, .553)], [1, 2]), '#f4f6f2', .7)
  })
  // the water cart: a cask on two wheels, a pipe with holes at the back
  add('tank', -1.4, -.05, 1.9, 1.75, (s, q) => {
    pole(s, [q(.8, .7), q(1.82, .86)], [7, 5], '#5a3428'); pole(s, [q(-1.0, .6), q(1.05, .66)], [9, 9], '#5a3428'); for (const u of [-.7, .6]) pole(s, [q(u, .62), q(u, .84)], [8, 8], '#5a3428')
    const p = blob([q(-1.02, .86), q(-1.06, 1.12), q(-1.0, 1.4), q(-.5, 1.54), q(0, 1.58), q(.5, 1.54), q(.98, 1.4), q(1.04, 1.12), q(1.0, .86), q(.5, .75), q(0, .72), q(-.5, .75)], .6); s.piece(p, '#4f8a8c', .92, 1.8); round(s, q, p, -1.06, .72, 1.04, 1.58, .5); both(s, blob([q(-1.2, 1.02), q(0, .98), q(1.2, 1.02), q(1.2, .6), q(-1.2, .6)], .7), .85, p)
    for (const w of [.9, 1.05, 1.2, 1.34]) line(s, [q(-1.0, w), q(0, w + (w - 1.12) * .16), q(1.0, w)], [1, 1.5, 1], '#2f5a68', .4); for (const u of [-.78, -.28, .28, .78]) line(s, [q(u, 1.5 - Math.abs(u) * .05), q(u * 1.05, 1.15), q(u, .78 + Math.abs(u) * .03)], [5, 5.6, 5], INK, .75)
    s.piece(flat([q(-.14, 1.55), q(.14, 1.55), q(.12, 1.66), q(-.12, 1.66)]), '#8a5a3a', .95, 1); s.piece(flat([q(.62, 1.5), q(1.1, 1.36), q(1.12, 1.44), q(.64, 1.58)]), '#8a5a3a', .95, 1)
    pole(s, [q(-1.0, .84), q(-1.16, .74), q(-1.17, .56)], [6, 6, 6], '#6a5a4a'); pole(s, [q(-1.25, .52), q(-1.08, .54)], [7, 7], '#6a5a4a')
  }, .85)
  for (let k = 0; k < 3; k++) add('spray' + k, -1.2, -.12, .12, .62, (s, q) => {
    for (let i = 0; i < 34; i++) { const l = s.rr(.25, 1.0), z = s.rr(-.09, .09), h = s.rr(.0, .05), P = t => q(-l * t, .52 + h * 4 * t * (1 - t) - (.52 - z) * t * t), t0 = s.rr(0, .75), t1 = Math.min(1, t0 + s.rr(.1, .4)); s.gou(ribbon([P(t0), P((t0 + t1) / 2), P(t1)], [1, 1.9, .8]), s.pick(['#ffffff', '#eef4f4', '#dcebee']), .85) }
    for (let i = 0; i < 26; i++) s.gou(oval(...q(s.rr(-1.1, -.2), s.rr(-.08, .12)), s.rr(.8, 1.8)), '#f6fbfb', .9)
  })
  // a wet place with a spattered edge
  lay('sprinkled', 1.35, (s, q) => { const pts = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * TAU, k = s.rr(.82, 1.06); return q(Math.cos(a) * .98 * k, Math.sin(a) * .5 * k) }); s.piece(blob(pts, .9), '#6a4438', .8, 0); for (let i = 0; i < 90; i++) { const a = s.rr(0, TAU), r = s.rr(.95, 1.28); s.piece(oval(...q(Math.cos(a) * r, Math.sin(a) * r * .5), s.rr(1, 3.4), s.rr(.8, 2)), '#6a4438', .8, 0) } })

  // a paper kite with a rag tail
  add('kite', -.45, -1.5, .45, .62, (s, q) => { const p = flat([q(0, .55), q(.36, .1), q(0, -.5), q(-.36, .1)]); s.piece(p, '#e9b04a', .9, 1.2); s.on(s.B.c, flat([q(0, .55), q(.36, .1), q(0, .1)]), '#c8432c', .9, p); s.on(s.B.c, flat([q(0, .1), q(-.36, .1), q(0, -.5)]), '#3f7a88', .9, p); line(s, [q(0, .55), q(0, -.5)], [2, 2], '#5a3428', .8); line(s, [q(-.36, .1), q(.36, .1)], [2, 2], '#5a3428', .8); pole(s, [q(0, -.5), q(.08, -.75), q(-.05, -1.0), q(.07, -1.25), q(0, -1.42)], [2, 2, 2, 2, 2], '#6a4636'); for (let i = 0; i < 4; i++) { const w = -.68 - i * .21, u = i % 2 ? -.02 : .05; s.piece(blob([q(u - .09, w + .05), q(u + .09, w - .05), q(u + .09, w + .05), q(u - .09, w - .05)], .3), ['#c8432c', '#efe2c4'][i % 2], .95, .5) } })

  // ---------------------------------------------------------------- before sunrise: what the gardens have sent in
  add('garden', -1.3, -.1, 1.3, .95, (s, q, m) => {
    for (const [u, w, r, c] of [[-.75, .3, .34, '#7f9a4c'], [-.1, .34, .38, '#5f8052'], [.62, .3, .36, '#93a852']]) { const p = blob([q(u - r, w - .28), q(u - r * .9, w + .1), q(u - r * .2, w + .36), q(u + r * .5, w + .3), q(u + r, w - .04), q(u + r * .9, w - .3)], .85); s.piece(p, c, .95, 1.6); round(s, q, p, u - r, w - .3, u + r, w + .36, .6); for (let i = 0; i < 22; i++) { const x = s.rr(-r * .85, r * .85), y = s.rr(-.2, .26); s.piece(ribbon([q(u + x, w + y - .05), q(u + x + s.rr(-.07, .07), w + y + s.rr(.03, .1))], [6, 2]), s.pick(['#7f9a4c', '#5f8052', '#a9b868', '#4f7048']), .9, .5) } }
    for (let i = 0; i < 15; i++) { const c = q(-1.0 + i * .135 + s.rr(-.03, .03), .05 + s.rr(-.04, .05)), p = oval(c[0], c[1], m * s.rr(.05, .075)); s.piece(p, i < 6 ? '#c9542f' : i < 11 ? '#8a4a68' : '#e0a040', .95, .8); both(s, oval(c[0], c[1] + m * .03, m * .05, m * .03), .5, p) }
  })

  // ---------------------------------------------------------------- the troupe that stays a week: two crossed masts, a rope, a tent
  add('mast', -1.7, -.05, 1.9, 10.3, (s, q) => {
    const leg = (k, w) => w < 9 ? lerp(1.5, .02, w / 9) * k : -k * .24 * (w - 9) // two long poles, crossed and lashed at nine metres
    for (const k of [-1, 1]) { pole(s, [q(leg(k, 0), 0), q(leg(k, 3), 3), q(leg(k, 6), 6), q(leg(k, 9), 9), q(leg(k, 9.9), 9.9)], [14, 13, 11, 9, 7], '#8a5a3c'); for (let i = 0; i < 12; i++) { const w = .7 + i * .74, u = leg(k, w); line(s, [q(u - .08, w), q(u + .08, w + .08)], [6, 6], i % 2 ? '#f0e4c8' : '#b5402c', .95) } }
    for (let i = 0; i < 7; i++) { const w = 1.3 + i * 1.12, u = leg(1, w); pole(s, [q(-u - .1, w), q(0, w - .03), q(u + .1, w + .02)], [4, 5, 4], '#a87a4c') } // rungs to climb by
    for (let i = 0; i < 5; i++) line(s, [q(-.13, 8.84 + i * .08), q(.13, 8.88 + i * .08)], [5, 5], '#e2c896', .95)
    { const u = leg(-1, 9.9), f = blob([q(u, 9.95), q(u + .7, 10.08), q(u + 1.35, 9.86), q(u + 1.8, 9.92), q(u + 1.42, 9.68), q(u + 1.7, 9.46), q(u + 1.2, 9.5), q(u + .6, 9.52), q(u, 9.42)], .35); s.piece(f, '#c2432c', .95, 1.2); s.on(s.B.c, ribbon([q(u + .05, 9.68), q(u + .7, 9.8), q(u + 1.5, 9.68)], [9, 8, 3]), '#e8b84a', .85, f); both(s, ribbon([q(u + .45, 10.0), q(u + .5, 9.5)], [3, 8]), .5, f) }
  }, .55)
  add('balance', -2.6, -.6, 2.6, .3, (s, q) => { pole(s, [q(-2.5, -.42), q(-1.3, -.08), q(0, 0), q(1.3, -.08), q(2.5, -.42)], [4, 6, 7, 6, 4], '#7a4a34'); for (const k of [-1, 1]) s.piece(ribbon([q(k * 2.5, -.42), q(k * 2.42, -.55)], [9, 3]), '#c2432c', .95, .6) }, .7)
  add('booth', -2.2, -.05, 2.2, 3.3, (s, q) => {
    const p = blob([q(-1.95, 0), q(-1.62, 1.75), q(-.8, 2.5), q(0, 3.0), q(.8, 2.5), q(1.62, 1.75), q(1.95, 0)], .28); s.piece(p, '#ead7ae', .9, 2); for (let i = 0; i < 6; i++) { const a = -1.75 + i * .7, b = a * .86, c = a * .12; s.on(s.B.c, flat([q(a - .16, 0), q(a + .18, 0), q(b + .15, 1.75), q(c + .03, 2.95), q(c - .03, 2.95), q(b - .14, 1.75)]), i % 2 ? '#3f6a78' : '#b8452e', .82, p) }
    round(s, q, p, -1.95, 0, 1.95, 3, .8); s.dark(blob([q(-.42, 0), q(-.3, 1.0), q(0, 1.7), q(.1, .9), q(.34, 0)], .5), '#3a2430', .92); s.piece(blob([q(.34, 0), q(.1, .9), q(0, 1.7), q(.36, 1.1), q(.66, .05)], .5), '#f0e2c4', .9, 1); for (let i = 0; i < 12; i++) s.dark(flat([q(-1.62 + i * .28, 1.76), q(-1.36 + i * .28, 1.76), q(-1.49 + i * .28, 1.58)]), i % 2 ? '#3f6a78' : '#d9a53c', .9); pole(s, [q(0, 2.95), q(0, 3.25)], [5, 3], '#7a4a34')
  }, .7)

  // ---------------------------------------------------------------- the orange cart gets a cloth of her making
  add('cartcloth', -1.6, .5, 1.6, 2.6, (s, q) => {
    for (const u of [-1.2, 1.2]) pole(s, [q(u, .6), q(u, 2.1)], [5, 5], '#7a4a34'); const p = blob([q(-1.46, 1.98), q(-1.2, 2.44), q(0, 2.5), q(1.2, 2.44), q(1.46, 1.98), q(.75, 1.9), q(0, 1.88), q(-.75, 1.9)], .4); s.piece(p, '#efe2c4', .85, 1.8); for (let i = 0; i < 7; i++) { const a = -1.28 + i * .43; s.on(s.B.c, flat([q(a - .1, 1.9), q(a + .12, 1.9), q(a * .86 + .1, 2.46), q(a * .86 - .08, 2.46)]), '#4f7f9a', .8, p) }
    both(s, blob([q(-1.5, 2.04), q(0, 1.94), q(1.5, 2.04), q(1, 1.8), q(-1, 1.8)], .6), .55, p); for (let i = 0; i < 11; i++) s.piece(blob([q(-1.42 + i * .26, 1.98 - .06 * Math.sin((i + .5) / 11 * Math.PI)), q(-1.18 + i * .26, 1.98 - .06 * Math.sin((i + .5) / 11 * Math.PI)), q(-1.3 + i * .26, 1.84 - .06 * Math.sin((i + .5) / 11 * Math.PI))], .5), i % 2 ? '#c8542f' : '#efe2c4', .9, .8)
  })

  // ---------------------------------------------------------------- rain and cold
  add('brolly', -.62, -.75, .62, .72, (s, q) => { pole(s, [q(0, .5), q(0, -.62), q(.04, -.68), q(.08, -.62)], [3.4, 3.4, 3, 3], INK); const p = blob([q(-.56, .2), q(-.4, .46), q(0, .62), q(.4, .46), q(.56, .2), q(.28, .27), q(0, .2), q(-.28, .27)], .7); s.piece(p, '#4a4c68', .95, 1.4); round(s, q, p, -.56, .2, .56, .62, .6); for (const u of [-.28, 0, .28]) line(s, [q(u * .1, .61), q(u * .8, .44), q(u, .25)], [1, 1.5, 1], INK, .7); pole(s, [q(0, .6), q(0, .7)], [3, 2], INK) })
  // blankets for cold nights: striped wool from the plain, a mountain cape with eyes, checks, lozenges, and a plain one with a worked border
  const WOOL = [
    ['#c98a54', (s, q, p, band) => { band(-.12, '#7a2f34', 7); band(-.22, '#f0e2c4', 5); band(-.32, '#3f5a7a', 7); band(-.44, '#7a2f34', 5) }],
    ['#efe4cc', (s, q, p, band) => { for (const w of [-.06, -.2, -.34, -.47]) { band(w, '#2f2a30', 8); band(w - .035, '#b5402c', 3) } }],
    ['#8f3230', (s, q, p, band) => { for (const w of [-.1, -.28, -.46]) band(w, '#e6b04a', 3); for (let r = 0; r < 3; r++) for (let i = -3; i <= 3; i++) { const u = i * .1 + (r % 2 ? .05 : 0), w = -.02 - r * .18 + .05 * Math.abs(u); s.on(s.B.g, flat([q(u, w + .04), q(u + .035, w), q(u, w - .04), q(u - .035, w)]), r % 2 ? '#f0e2c4' : '#e6b04a', .8, p) } }],
    ['#4a6a8a', (s, q, p, band) => { for (const w of [-.04, -.17, -.3, -.43]) band(w, '#e9e2d0', 6); for (const u of [-.24, -.12, 0, .12, .24]) s.on(s.B.g, ribbon([q(u * .55, .22), q(u, 0), q(u * 1.12, -.56)], [4, 6, 6]), '#e9e2d0', .5, p) }],
    ['#6a7a52', (s, q, p, band) => { band(-.38, '#f0e2c4', 14); band(-.38, '#a8412c', 6); for (let i = -4; i <= 4; i++) s.on(s.B.g, ribbon([q(i * .075, -.46), q(i * .075 + .01, -.56)], [3, 2]), '#f0e2c4', .75, p) }]]
  WOOL.forEach(([wool, weave], n) => add('blanket' + n, -.42, -.64, .42, .32, (s, q) => { const p = blob([q(-.17, .2), q(0, .26), q(.17, .2), q(.3, -.02), q(.34, -.42), q(.12, -.56), q(-.12, -.56), q(-.34, -.42), q(-.3, -.02)], .7); s.piece(p, wool, .92, 1.4); weave(s, q, p, (a, c, k) => s.on(n > 1 ? s.B.g : s.B.c, ribbon([q(-.34, a + .02), q(0, a - .05), q(.34, a + .02)], [k, k, k]), c, n > 1 ? .7 : .8, p)); round(s, q, p, -.34, -.56, .34, .26, .7); both(s, ribbon([q(.03, .2), q(.0, -.1), q(.05, -.54)], [2, 6, 9]), .5, p) }))
  return cells
}
