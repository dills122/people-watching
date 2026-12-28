// The concept picture's people, drawn live. Same proportions, same hand, any pose.
// look: who they are (never changes in a day). pose: what they are doing now. Angles are degrees from hanging
// straight down, forward positive. x, y is where the feet stand, or the seat when pose.sit is set.
import { record, blobPoints, MODE, PLATE, SHADE } from './pen.js'
import { SK, INK, CREAM, BUTTER, MUST, HOT, PINK, TEAL, DEEP, PLUM, WHITE, clamp, lerp, mixc } from './art.js'
const D = Math.PI / 180, mixes = new Map()
const mix = (a, b, t) => { const k = a + b + t; let v = mixes.get(k); if (!v) mixes.set(k, v = mixc(a, b, t)); return v }
const mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
export const inkWidth = S => clamp(S / 92, .9, 1.7)

// Which way somebody faces is a number, for the body and for the head: 0 side on, toward d; 1 toward us and a little to d, as in the
// concept's front views; 1.5 straight at us; -1 and -1.5 the same from behind. d says left or right. Because the drawing at 1.5 is the
// same in a mirror, a turn from one side to the other can pass through it and nothing ever changes from one frame to the next.
export const yawOf = v => typeof v === 'number' ? v : v === 'f' ? 1 : v === 'b' ? -1 : 0
// ---------------------------------------------------------------- heads, recorded once for each face someone makes
const heads = new WeakMap(), H0 = 24
function head(look, o, yaw, S, HH) {
  let set = heads.get(look); if (!set) heads.set(look, set = new Map())
  const q = Math.round(yaw * 14) / 14, hat = o.hat === undefined ? '' : o.hat, key = q + (o.eyes || '') + (o.mouth || '') + hat + (o.hatc || '') + (o.hair || '') + (o.brow || '') + (o.glass ? 1 : 0)
  let g = set.get(key); if (!g) set.set(key, g = record(pen => drawHead(pen, o, q, inkWidth(S) * H0 / HH), 5))
  return g
}
// A shape and its own reflection, averaged: what it looks like from straight in front.
function mirrored(p, closed) {
  const n = p.length, off = c => p.reduce((s, a, i) => { const b = p[closed ? (c - i + n * 2) % n : n - 1 - i]; return s + Math.abs(a[0] + b[0]) + Math.abs(a[1] - b[1]) }, 0)
  let best = 0; if (closed) for (let c = 1; c < n; c++) if (off(c) < off(best) - 1e-9) best = c
  return p.map((a, i) => { const b = p[closed ? (best - i + n * 2) % n : n - 1 - i]; return [(a[0] - b[0]) / 2, (a[1] + b[1]) / 2] })
}
const FACE = { // the outline from the side and from the front, point for point
  s: [[-.12, .04], [.14, .02], [.31, -.02], [.335, -.13], [.37, -.2], [.33, -.26], [.5, -.33], [.36, -.52], [.35, -.72], [.2, -.95], [-.12, -.98], [-.36, -.7], [-.3, -.25]],
  f: [[-.1, .02], [.1, .04], [.2, -.03], [.27, -.1], [.305, -.18], [.328, -.26], [.345, -.36], [.345, -.51], [.34, -.66], [.16, -.96], [-.14, -.96], [-.34, -.66], [-.31, -.23]],
  front: [[-.1, .02], [.1, .04], [.27, -.1], [.345, -.36], [.34, -.66], [.16, -.96], [-.14, -.96], [-.34, -.66], [-.335, -.36], [-.27, -.1]],
  away: [[-.12, .02], [.1, .0], [.2, -.05], [.26, -.12], [.29, -.2], [.31, -.28], [.33, -.38], [.34, -.52], [.33, -.72], [.2, -.95], [-.12, -.98], [-.36, -.7], [-.3, -.25]],
  chin: [[-.335, -.45], [-.3, -.18], [-.1, .02], [.1, .04], [.2, -.03], [.27, -.1], [.305, -.2], [.33, -.3], [.345, -.4]]
}
function drawHead(pen, o, yaw, lw) {
  const HH = H0, far = Math.abs(yaw), turned = Math.min(1, far), F = yaw > 0 ? turned : 0, B = yaw < 0 ? turned : 0, m = Math.max(0, far - 1) * 2, side = yaw === 0, back = B === 1, L = (a, b) => lerp(a, b, F), both = (p, q, k) => p.map((a, i) => mid(a, q[i], k))
  const sk = o.sk || SK[0], sk2 = mixc(sk, '#8a3a3a', .28), hc = o.hc || '#3a2523', hs = o.hair || 'short', hD = mixc(hc, INK, .4), fx = L(-.04, -.24), fem = o.fem, even = (p, closed, to) => m ? both(p, to || mirrored(p, closed), m) : p
  const hq = (u, w) => [u * HH, w * HH], hb = (p, k = 1, c = hc, al, to) => pen.fill(blobPoints(even(p, true, to).map(a => hq(...a)), k, 4), c, al), hl = (p, w = lw, c = INK, to) => pen.ln(even(p, false, to).map(a => hq(...a)), w, c, 1, 4)
  const dot = (u, w, a, b, c, al) => pen.oval(u * HH, w * HH, a * HH, b * HH, c, 0, al), tuft = (p, w, c, s = lw) => pen.tube(p.map(a => hq(...a)), w.map(q => q * HH), c, s, 3, 6)
  // Hair behind the head: seen from straight in front it stands out on both sides, so its reflection comes out from behind the skull.
  const behind = (p, k = 1) => { const f = (p, k) => pen.fill(blobPoints(p.map(a => hq(...a)), k, 4), hc); if (m) f(p.map(a => [-a[0] * m, a[1]]), k); f(p, k) }, behindl = p => { if (m) pen.ln(p.map(a => hq(-a[0] * m, a[1])), lw, INK, 1, 4); pen.ln(p.map(a => hq(...a)), lw, INK, 1, 4) }
  if (hs === 'bouffant') { hb([[.2, -1.12], [-.2, -1.3], [-.56, -1.05], [-.62, -.6], [-.42, -.18], [-.1, -.1], [0, -.6]], 1, hc, 1, [[.34, -1.17], [0, -1.32], [-.34, -1.17], [-.56, -.62], [-.3, -.15], [.3, -.15], [.56, -.62]]); hl([[.2, -1.12], [-.2, -1.3], [-.56, -1.05], [-.62, -.6], [-.42, -.18]], lw, INK, [[.53, -.86], [.34, -1.2], [0, -1.32], [-.34, -1.2], [-.53, -.86]]) }
  if (hs === 'beehive') { hb([[.22, -1.05], [.12, -1.5], [-.2, -1.62], [-.52, -1.4], [-.56, -.8], [-.38, -.25], [0, -.4]], 1, hc, 1, [[.42, -.85], [.3, -1.42], [0, -1.62], [-.3, -1.42], [-.42, -.85], [-.3, -.35], [.3, -.35]]); hl([[.22, -1.05], [.12, -1.5], [-.2, -1.62], [-.52, -1.4], [-.56, -.8], [-.38, -.25]], lw, INK, [[.42, -.85], [.34, -1.35], [.1, -1.6], [-.1, -1.6], [-.34, -1.35], [-.42, -.85]]) }
  if (hs === 'flip' || hs === 'bob' || hs === 'long') { const y = hs === 'long' ? .5 : hs === 'bob' ? -.02 : .08, k = hs === 'flip' ? -.24 : 0; behind([[.1, -1.1], [-.35, -1.08], [-.56, -.7], [-.52, -.2], [-.56 + k, y], [-.36, y + .1], [.02, y], [.02, -.6]], .8); behindl([[-.35, -1.08], [-.56, -.7], [-.52, -.2], [-.56 + k, y], [-.36, y + .1]]); if (F) pen.fill(blobPoints([[.3, -.9], [.46, -.6], [.42, -.1], [.3, .02], [.2, -.4]].map(([u, w]) => hq(u - .2 * (1 - F), w)), .8, 4), hc) }
  if (hs === 'pony') { tuft([[L(-.3, -.3) * (1 - m), -.9], [-.68 * (1 - m), -.86], [-.8 * (1 - m), -.4], [-.72 * (1 - m), 0]], [.16, .3, .3, .05], hc); dot(-.36 * (1 - m), -.92, .08, .08, o.rib || HOT) }
  if (hs === 'braids') for (const i of [0, 1]) { const k = i ? lerp(lerp(.18, .36, turned), .39, m) : lerp(-.42, -.39, m); if (i && !turned) continue; tuft([[k, -.4], [k * 1.25, 0], [k * 1.2, .4]], [.16, .2, .1], hc, lw * .8); dot(k * 1.22, .32, .07, .07, o.rib || HOT) }
  if (hs === 'afro') { dot(-.06 * (1 - m), -.72, .52, .47, hc); hl([[.3, -1.05], [0, -1.2], [-.4, -1.08], [-.58, -.75], [-.5, -.4]]) }
  if (!back) {
    const gone = .3 * B, shows = B < .62, pf = F === 1 ? FACE.front : F ? both(FACE.s, FACE.f, F) : B ? both(FACE.s, FACE.away, B) : FACE.s, ear = !turned || ['bald', 'short', 'crew', 'slick'].includes(hs), eu = L(-.1, -.35) + gone * .5
    if (m && ear) { dot(lerp(.24, .35, m), -.4, .06, .09, sk2); pen.ln([hq(lerp(.27, .38, m), -.48), hq(lerp(.2, .31, m), -.46), hq(lerp(.22, .33, m), -.33)], lw * .7) }
    hb(pf, L(.62, .9), sk)
    if (F < 1) hb([[-.33, -.6], [-.12, -.5], [-.05, -.13], [.2, .0], [-.08, .03], [-.26, -.24]], 1, sk2, .55 * (1 - F))
    if (shows) { dot(lerp(L(.16, -.18), -.19, m) + gone * .4, -.22, .11 * (1 - B), .11, o.blush || HOT, .22); if (F) dot(lerp(L(.34, .2), .19, m), -.22, .09 * F, .09, HOT, .2) }
    hl(F === 1 ? [[-.335, -.45], [-.3, -.18], [-.1, .02], [.1, .04], [.27, -.1], [.345, -.4]] : F ? both(pf.slice(0, 9), FACE.chin, F) : pf.slice(0, 9), lw)
    const ey = -.47, two = clamp((F - .25) / .45), es = [[lerp(L(.22, -.02), -.12, m) + gone * .55, 1 - .6 * clamp(B / .6)]]; if (two) es.push([lerp(L(.35, .22), .12, m), two])
    if (shows) for (const [u, k] of es) { if (o.eyes === 'shut') pen.ln([hq(u - .07 * k, ey), hq(u, ey + .05), hq(u + .07 * k, ey)], lw * .9, INK, 1, 4); else dot(u, ey, .042 * k, .06, INK); pen.ln([hq(u - .1 * k, ey - .15 - (o.brow || 0)), hq(u, ey - .2), hq(u + .09 * k, ey - .16)], lw * .85, mixc(hc, INK, .4), 1, 4) }
    if (F > .3) { const k = clamp((F - .3) / .5), u = L(.36, 0); hl([[.12 + u * .8, -.46], [.19 + u * .7, -.29], [.09 + u, -.26]], lw * .85 * k, mixc(sk, INK, .6)) }
    const mc = fem ? '#c22a28' : mixc(sk, INK, .65)
    if (shows) {
      if (o.mouth === 'open') F < .5 ? hb([[.36 - .3 * F, -.2], [.24 - .3 * F, -.17], [.32 - .3 * F, -.07]], .5, '#7a1f24') : dot(L(.3, .1) * (1 - m), -.13, .07, .06, '#7a1f24'); else if (o.mouth === 'o') dot(L(.36, .1) * (1 - m), -.15, .04, .04, '#7a1f24'); else hl(both([[.2 + gone * .4, -.12], [.28 + gone * .2, -.13], [.35, -.17]], [[0, -.14], [.1, -.1], [.2, -.15]], F), lw * (fem ? 1.5 : 1), mc)
      if (o.tash) hl(both([[.2 + gone * .4, -.2], [.32 + gone * .1, -.24], [.4 - gone * .2, -.22]], [[-.03, -.19], [.1, -.24], [.22, -.19]], F), lw * 2.3, o.tash)
      if (o.beardc) hb(both([[-.05, -.35], [.12, -.2], [.34, -.12], [.32, .1], [0, .08]], [[-.32, -.3], [0, -.12], [.32, -.3], [.2, .1], [-.18, .1]], F), .8, o.beardc)
      if (o.glass) { const ls = [[lerp(L(.24, -.04), -.14, m) + gone * .5, 1 - .5 * clamp(B / .6)]]; if (two) ls.push([lerp(L(.36, .24), .14, m), two]); for (const [u, k] of ls) { dot(u, ey, .115 * k, .1, '#fffae6', .45); pen.ring(u * HH, ey * HH, .115 * HH * k, .1 * HH, lw * .9) } if (F < 1) hl([[L(.13, -.15) + gone * .5, ey], [L(-.12, -.35), ey - .02]], lw * .8); if (F > .5) hl([[.07, ey], [.13, ey]], lw * .8) }
    }
    if (ear || F < .4 && B < .4) { dot(eu, -.4, .06, .09, sk2); pen.ln([hq(eu - .03, -.48), hq(eu + .05 - .01 * F, -.46), hq(eu + .03 - .01 * F, -.33)], lw * .7, INK, 1, 4) }
  } else hb([[.3, -.7], [.1, -1.02], [-.25, -1], [-.38, -.6], [-.26, -.1], [.1, -.05], [.3, -.35]])
  const cap = [[.33, -.78], [.22, -1.05], [-.1, -1.13], [-.4, -.92], [-.45, -.55], [-.36, -.26], [fx - .08, -.3], [fx, -.62], [.14, -.8]]
  if (['short', 'bouffant', 'beehive', 'flip', 'bob', 'long', 'pony', 'braids', 'bun', 'pixie', 'curlers'].includes(hs) && !back) { hb(cap, .85, hc, 1, [[.38, -.55], [.32, -.98], [0, -1.14], [-.32, -.98], [-.38, -.55], [-.3, -.64], [-.2, -.78], [.2, -.78], [.3, -.64]]); hl([[.33, -.78], [.22, -1.05], [-.1, -1.13], [-.4, -.92], [-.45, -.55]], lw); if (m < 1) hl([[.05, -1.02], [-.15, -.95], [-.28, -.7]], lw * .7 * (1 - m), hD) }
  // Turning away: the hair comes round over the cheek until there is no face left.
  const cover = (from, to) => B < 1 ? both(from, to, B) : to
  if (B && hs !== 'bald') { hb(cover([[-.04, -.5], [.24, -.98], [-.02, -1.13], [-.36, -.96], [-.44, -.5], [-.32, -.16], [-.2, -.12], [-.08, -.3]], [[.36, -.5], [.3, -.95], [0, -1.12], [-.32, -.98], [-.42, -.5], [-.3, -.14], [0, -.06], [.28, -.14]])); if (back) hl([[.36, -.5], [.3, -.95], [0, -1.12], [-.32, -.98], [-.42, -.5]]); else hl(both([[.33, -.78], [.22, -1.05], [-.1, -1.13], [-.4, -.92], [-.45, -.55]], [[.36, -.5], [.3, -.95], [0, -1.12], [-.32, -.98], [-.42, -.5]], B)); if (back) hl([[.02, -1.04], [-.1, -.7], [-.06, -.3]], lw * .6, hD) }
  if (B && hs === 'bald') { hb(cover([[-.05, -.62], [.12, -.98], [-.04, -1.02], [-.28, -.94], [-.37, -.5], [-.28, -.2], [-.08, -.3]], [[.33, -.55], [.24, -.95], [0, -1.04], [-.26, -.95], [-.36, -.5], [-.26, -.1], [.24, -.1]]), 1, sk); hb(cover([[-.06, -.55], [-.1, -.64], [-.2, -.62], [-.34, -.66], [-.42, -.45], [-.32, -.2], [-.1, -.28]], [[.35, -.5], [.3, -.62], [0, -.5], [-.3, -.62], [-.38, -.45], [-.28, -.12], [.26, -.12]]), .8, hc) }
  if (hs === 'slick' && !back) { hb([[.4, -.82], [.36, -1.08], [0, -1.16], [-.4, -.95], [-.46, -.5], [-.34, -.26], [fx - .06, -.34], [fx, -.66], [.16, -.8]], .8, hc, 1, [[.39, -.55], [.34, -1.04], [0, -1.18], [-.34, -1.04], [-.39, -.55], [-.3, -.64], [-.2, -.8], [.2, -.8], [.3, -.64]]); hl([[.4, -.82], [.36, -1.08], [0, -1.16], [-.4, -.95], [-.46, -.5]]); hl([[.3, -.98], [-.05, -1.02], [-.3, -.8]], lw * .8, mixc(hc, CREAM, .3)) }
  if (hs === 'crew' && !back) { hb([[.34, -.78], [.32, -1.02], [-.28, -1.06], [-.42, -.75], [-.38, -.35], [fx - .06, -.38], [fx, -.7], [.2, -.82]], .4, hc, 1, [[.38, -.72], [.32, -1.05], [-.32, -1.05], [-.38, -.72], [-.37, -.5], [-.26, -.78], [.26, -.78], [.37, -.5]]); hl([[.34, -.78], [.32, -1.02], [-.28, -1.06], [-.42, -.75]]) }
  if (hs === 'bald' && !back) { if (!B) { const p = [[-.3, -.6], [-.4, -.66], [-.43, -.45], [-.36, -.26], [-.3, -.34]]; hb([[fx - .02, -.6], [-.38, -.72], [-.44, -.45], [-.32, -.22], [fx - .06, -.3]], .9, hc, 1, p); if (m) pen.fill(blobPoints(p.map(([u, w]) => hq(lerp(.34, -u, m), w)), .9, 4), hc) } hl([[.3, -.82], [.1, -1.0], [-.2, -.98], [-.38, -.72]]) }
  if (hs === 'afro' && !back) hb([[.36, -.78], [.2, -1.1], [-.2, -1.1], [-.4, -.6], [fx, -.45], [fx + .06, -.68], [.2, -.8]], .9, hc, 1, [[.38, -.62], [.24, -1.1], [-.24, -1.1], [-.38, -.62], [-.26, -.7], [0, -.78], [.26, -.7]])
  if (hs === 'bun') { const u = (o.topbun ? -.12 : -.46) * (1 - m), w = o.topbun ? -1.2 : -.86, r = .19 * (o.topbun || yaw < 0 ? 1 : 1 - m); if (r > .01) { dot(u, w, r, r, hc); pen.ring(u * HH, w * HH, r * HH, r * HH, lw * .9) } }
  if (hs === 'curlers') [[.2, -1.02, .3, -.94], [-.04, -1.12, .12, -1.1], [-.28, -1.02, -.12, -1.1], [-.42, -.78, -.3, -.94], [-.42, -.5, 0, -1.04]].forEach(([u, w, u1, w1]) => { u = lerp(u, u1, m); w = lerp(w, w1, m); dot(u, w, .12, .12, PINK); pen.ring(u * HH, w * HH, .12 * HH, .12 * HH, lw * .8) })
  if (hs === 'scarf') { const c = o.scarf || HOT; if (B) hb(cover([[.3, -.76], [.2, -1.06], [-.1, -1.16], [-.42, -.96], [-.5, -.45], [-.4, -.08], [-.12, .05], [-.02, -.3]], [[.4, -.5], [.32, -1], [0, -1.16], [-.34, -1.02], [-.46, -.5], [-.34, -.06], [0, .06], [.3, -.06]]), 1, c); if (!back) hb([[.36, -.74], [.22, -1.08], [-.12, -1.16], [-.46, -.88], [-.5, -.4], [-.4, -.08], [-.1, .06], [.1, .04], [fx + .04, -.3], [fx + .08, -.62], [.16, -.8]], .8, c, 1, [[.43, -.4], [.34, -1.02], [0, -1.17], [-.34, -1.02], [-.43, -.4], [-.36, -.06], [-.27, -.28], [-.2, -.76], [.2, -.76], [.27, -.28], [.36, -.06]]); hl([[.36, -.74], [.22, -1.08], [-.12, -1.16], [-.46, -.88], [-.5, -.4], [-.4, -.08]]); if (!B) hl([[.36, -.74], [.16, -.8], [fx + .08, -.62], [fx + .04, -.3], [.08, .02]], lw * .9, INK, [[.28, -.28], [.2, -.72], [0, -.82], [-.2, -.72], [-.28, -.28]]) }
  const c = o.hatc || HOT
  if (o.hat === 'party') { pen.fill(even([[-.24, -.96], [.2, -1], [-.06, -1.62]], true).map(a => hq(...a)), c); hl([[-.24, -.96], [-.15, -1.29], [-.06, -1.62], [.07, -1.31], [.2, -1]]); dot(-.06 * (1 - m), -1.62, .08, .08, BUTTER) }
  if (o.hat === 'cap') { hb([[.36, -.8], [.3, -1.04], [-.05, -1.2], [-.44, -1.02], [-.46, -.76]], .8, c); if (!back) hb([[.3, -.84], [.62 - .3 * B, -.78], [.6 - .3 * B, -.7], [.3, -.72]], .8, mixc(c, INK, .3)); hl(B ? [[-.46, -.76], [-.44, -1.02], [-.05, -1.2], [.3, -1.04], [.36, -.78]] : m ? [[-.46, -.76], [-.44, -1.02], [-.05, -1.2], [.3, -1.04], [.36, -.78]] : [[-.46, -.76], [-.44, -1.02], [-.05, -1.2], [.3, -1.04], [.62, -.78], [.58, -.7], [.3, -.74]]) }
  if (o.hat === 'crown') { const p = even([[-.32, -.86], [-.38, -1.3], [-.18, -1.08], [-.02, -1.38], [.14, -1.08], [.34, -1.3], [.3, -.86]], true).map(a => hq(...a)); pen.fill(p, MUST); pen.ln([...p, p[0]], lw, INK, 1, 1) }
  if (o.hat === 'fedora') { hb([[-.34, -.84], [-.32, -1.2], [-.02, -1.26], [.28, -1.22], [.3, -.84]], .5, c); hb([[-.62, -.78], [-.1, -.9], [.62, -.84], [.6, -.74], [0, -.76], [-.56, -.7]], .8, c); hl([[-.62, -.78], [-.34, -.86], [-.32, -1.2], [-.02, -1.26], [.28, -1.22], [.3, -.88], [.62, -.84]]); hl([[-.33, -.9], [0, -.94], [.3, -.92]], lw * 2.4, o.band || HOT) }
  if (o.hat === 'straw') { hb([[-.3, -.86], [-.28, -1.18], [.24, -1.2], [.28, -.86]], .4, MUST); hb([[-.66, -.8], [0, -.92], [.66, -.82], [0, -.74]], .9, MUST); hl([[-.66, -.8], [-.3, -.88], [-.28, -1.18], [.24, -1.2], [.28, -.88], [.66, -.82], [0, -.74], [-.66, -.8]]) }
  if (o.hat === 'nurse') { hb([[-.36, -.98], [-.4, -1.24], [.1, -1.3], [.24, -1.02]], .4, WHITE); hl([[-.36, -.98], [-.4, -1.24], [.1, -1.3], [.24, -1.02]]) }
}

// ---------------------------------------------------------------- the whole figure
const modes = { upright: MODE.upright, level: MODE.level, dots: MODE.dots, check: MODE.check }
export function figure(pen, x, y, S, look, pose) {
  const o = pose ? { ...look, ...pose } : look
  const d = o.d || 1, yaw = o.yaw ?? yawOf(o.v), turned = Math.min(1, Math.abs(yaw)), even = Math.max(0, Math.abs(yaw) - 1) * 2, s = turned < .5, gone = yaw < -.35, lean = (o.lean || 0) * (1 - even) * D, cl = Math.cos(lean), sl = Math.sin(lean), sk = o.sk || SK[0], sk2 = mix(sk, '#8a3a3a', .28), lw = o.lw || inkWidth(S), fem = o.fem
  const pX = o.hip ? o.hip[0] : x, pY = o.hip ? o.hip[1] : o.sit ? y : y - .515 * S + (o.drop || 0) * S
  const tq = (u, w) => [pX + d * (u * cl - w * sl) * S, pY + (u * sl + w * cl) * S], go = (j, a, l) => [j[0] + d * Math.sin(a * D) * l * S, j[1] + Math.cos(a * D) * l * S]
  const top = o.top || CREAM, bot = o.bot || DEEP, slv = o.slv ?? .5, topD = mix(top, INK, .22), hands = { ...o.at }, z = q => q * S
  pen.seed(o.seed || 1)
  const alike = Math.round(even * 8) / 8, farSkin = alike ? mix(sk2, sk, alike) : sk2
  const arm = (key, a, far, again) => {
    if (!a) return
    const sh = tq(key === 'f' ? lerp(.02, .09, turned) : lerp(-.012, -.092, turned), -.262), e = go(sh, a[0], .165), w = go(e, a[1], .145), ha = a[2] ?? a[1], h = go(w, ha, .034), c = far ? alike ? mix(topD, top, alike) : topD : top, skin = far ? farSkin : sk
    pen.tube([sh, mid(sh, e, .55), e, mid(e, w, .45), w], [z(.05), z(.044), z(.038), z(.034), z(.025)], again && slv > .7 ? c : skin, lw, 3, 3)
    pen.tube([mid(e, w, .94), h, go(h, ha, .012)], [z(.026), z(.04), z(.02)], skin, lw * .8)
    if (!o.fist) { const t = mid(w, h, .3); pen.ln([t, go(t, ha + 55, .028)], lw * 1.2, skin) }
    if (slv > .7) { const cuff = mid(e, w, slv >= 1 ? .93 : .3), r = mid(sh, tq(0, -.28), .25); slv >= 1 ? pen.tube([r, mid(sh, e, .5), e, mid(e, w, .5), cuff], [z(.066), z(.062), z(.054), z(.046), z(.04)], c, lw, 3, 3) : pen.tube([r, mid(sh, e, .5), e, cuff], [z(.066), z(.062), z(.056), z(.052)], c, lw, 3, 3) }
    else if (slv > 0) { const k = mid(sh, e, slv); pen.tube([mid(sh, tq(0, -.28), .25), mid(sh, e, slv * .5), k], [z(.066), z(.066), z(.064)], c, lw, 3, 3); pen.rule(k[0] - .03 * S, k[1], k[0] + .03 * S, k[1], lw * .7) }
    hands[key] = h
  }
  const leg = (a, far) => {
    if (!a) return
    const hp = tq((far ? 1 : -1) * lerp(.012, .036, turned), .005), k = go(hp, a[0], .25), an = go(k, a[1], .24), fa = lerp(a[2] ?? lerp(84, 60, turned), 0, even), dim = .3 * (1 - alike), toe = go(an, fa, .062)
    if (o.legs !== 'bare' && o.skirt === undefined) pen.tube([hp, mid(hp, k, .5), k, mid(k, an, .5), an], [z(.092), z(.084), z(.068), z(.058), z(.05)], far && dim ? mix(bot, INK, dim) : bot, lw, 3, 3)
    else { pen.tube([hp, mid(hp, k, .6), k, mid(k, an, .35), an], [z(.07), z(.062), z(.044), z(.046), z(.024)], far ? farSkin : sk, lw, 3, 3); if (o.sock) pen.tube([mid(k, an, .72), an], [z(.032), z(.03)], o.sock, lw * .8) }
    const n = pen.line([go(an, fa - 180, .016), an, toe], [z(.03), z(.042), z(.022)]); pen.strip(n, pen.colour(o.shoe || INK), pen.meta(0, 0, PLATE), pen.sx, pen.sy); if (o.shoe) pen.edges(n, lw, 2)
  }
  const cloth = (pat, uv, flags = 0) => pat ? { mode: modes[pat[0]], c2: pat[1], param: Math.round((pat[2] || .05) * 1000), uv, flags } : { uv, flags }
  // Things in the hand. Square on to us they are held in the middle, so that they pass from one side to the other as somebody turns.
  // o.grow: how far out of the bag, or off the table, it has come.
  const dp = d * (1 - even), tp = even ? (u, w) => [pX + dp * (u * cl - w * sl) * S, pY + (u * sl + w * cl) * S] : tq, gp = even ? (j, a, l) => [j[0] + dp * Math.sin(a * D) * l * S, j[1] + Math.cos(a * D) * l * S] : go
  const thing = (draw, at, ...rest) => {
    let h = hands; if (even) { h = { ...hands, d: (hands.d ?? d) * (1 - even) }; if (h.n && h.f && Math.abs(h.n[1] - h.f[1]) < .1 * S) { const c = mid(h.n, h.f, .5); h.n = mid(h.n, c, even); h.f = mid(h.f, c, even) } }
    const n0 = pen.n; at === 1 ? draw(pen, tp, h, ...rest) : draw(pen, h, ...rest)
    if (o.grow < 1) { const c = h.n || h.f; if (c) for (let i = n0; i < pen.n; i++) { pen.f[i * 7] = c[0] + (pen.f[i * 7] - c[0]) * o.grow; pen.f[i * 7 + 1] = c[1] + (pen.f[i * 7 + 1] - c[1]) * o.grow } }
  }
  if (o.under) thing(o.under, 1, gp, S)
  if (o.armF && !o.farOver) arm('f', o.armF, true)
  if (!o.noLegs) { leg(o.legF === undefined ? [6, 2] : o.legF, true); leg(o.legN === undefined ? [-5, -4] : o.legN, false) } else { if (o.legF) leg(o.legF, true); if (o.legN) leg(o.legN, false) }
  if (o.skirt !== undefined) {
    const L = o.skirt, f = o.flare ?? .13, sw = o.swing || 0, c = o.botc || bot
    const up = [tq(-.062, -.06), tq(.062, -.06), [pX + d * (f * .72 + sw * .5) * S, pY + L * .5 * S], [pX + d * (f + sw) * S, pY + L * S], [pX + d * (sw + .02) * S, pY + (L + .022) * S], [pX + d * (-f + sw) * S, pY + (L - .004) * S], [pX + d * (-f * .72 + sw * .5) * S, pY + L * .5 * S]], sk = o.sitK ?? (o.sit ? 1 : 0)
    let p = up
    if (sk > 0) { const at = [tq(-.075, -.05), tq(.06, -.05), go(tq(.03, -.03), 78, .2), go(tq(.01, 0), 81, .24), go(go(tq(0, 0), 82, .24), 10, .05), go(go(tq(0, .02), 86, .17), 0, .07), tq(-.09, .05)]; p = sk >= 1 ? at.filter((_, i) => i !== 3) : up.map((q, i) => mid(q, at[i], sk)) } // the hem comes up over the knees as someone sits
    pen.blob(p, c, .55, 1, o.pat ? cloth(o.pat, (X, Y) => [(X - pX) / S, (Y - pY) / S]) : undefined); pen.ln([...p.slice(1), p[0]], lw)
    if (sk < .5) for (const t of [-.4, .15, .55]) pen.ln([[pX + d * t * .07 * S, pY], [pX + d * (t * f * .95 + sw * .8) * S, pY + L * .86 * S]], lw * .75, mix(c, INK, .55))
  }
  if (o.coat && o.skirt === undefined) { // a coat over trousers: it hangs to the middle of the thigh
    const w = o.swing || 0, k = o.sitK ?? 0, p = [tq(-.075, -.03), tq(.07, -.03), [pX + d * (.098 + w + .05 * k) * S, pY + (.17 - .07 * k) * S], [pX + d * (-.1 + w) * S, pY + (.17 - .05 * k) * S]]; pen.blob(p, top, .3, 1, { uv: (X, Y) => [(X - pX) * d / S, (Y - pY) / S], flags: turned ? 0 : SHADE }); pen.ln([p[1], p[2], p[3], p[0]], lw)
  }
  const belly = o.belly || 0, bust = fem && !o.kid ? .022 : 0
  if (!o.noBody) {
    const from = [[-.03, -.305], [.032, -.3], [.066 + bust, -.215], [.052 + belly * .7 + bust * .3, -.13], [.056 + belly, -.05], [.058 + belly * .4, .02], [-.066, .025], [-.058, -.1], [-.078, -.2], [-.066, -.27]], to = turned && [[-.034, -.305], [.034, -.305], [.1, -.28], [.102, -.21], [.074 + belly, -.1], [.082 + belly, .02], [-.082 - belly, .02], [-.074 - belly, -.1], [-.102, -.21], [-.1, -.28]], body = turned ? from.map((a, i) => mid(a, to[i], turned)) : from
    const plain = !o.topPat, slide = plain ? .13 * turned : 0, bp = body.map(a => tq(a[0], a[1])), uv = (X, Y) => { const a = (X - pX) * d / S, b = (Y - pY) / S; return [a * cl + b * sl + slide, b * cl - a * sl] } // the shaded back slides out of sight as they turn
    pen.blob(bp, top, .75, 1, cloth(o.topPat, uv, (plain ? turned < 1 : s) ? SHADE : 0)); pen.ln(s ? bp.slice(1, 6) : bp.slice(2, 6), lw); pen.ln([...bp.slice(6), bp[0]], lw)
    if (o.belt) pen.ln([tq(-.075, -.01), tq(.07, -.01)], S * .022, o.belt)
    if (o.susp) for (const u of turned ? [-.05 * turned, lerp(.068, .05, turned)] : [0]) pen.ln([tq(u * .8, -.3), tq(u * 1.05, 0)], S * .016, o.susp)
    const F = yaw > 0 ? turned : 0; if (o.vneck && !gone) { const e = tq(lerp(.05, .004, F), -.23); pen.fill([tq(-.022, -.305), tq(.03, -.305), e], o.vneck === 1 ? sk : o.vneck); pen.ln([tq(-.022, -.3), e, tq(.032, -.3)], lw * .8) }
    if (o.tie && !gone) pen.fill(F ? [[.02, -.29], [.04, -.28], [.055, -.13], [.045, -.12], [.035, -.12]].map((a, i) => tq(...mid(a, [[-.008, -.29], [.01, -.29], [.016, -.13], [0, -.11], [-.014, -.13]][i], F))) : [tq(.02, -.29), tq(.04, -.28), tq(.055, -.13), tq(.035, -.12)], o.tie)
  }
  if (o.apron && gone) { pen.ln([tq(-.085, -.02), tq(.085, -.02)], S * .02, o.apron); pen.ln([tq(-.01, -.02), tq(-.03, .1)], S * .014, o.apron); pen.ln([tq(.01, -.02), tq(.035, .09)], S * .014, o.apron) } else if (o.apron) { // it goes up over the lap as they sit
    const F = yaw > 0 ? turned : 0, off = yaw < 0 ? -yaw / .35 : 0, sk = o.sitK ?? (o.sit ? 1 : 0), low = (u, w, su, sw) => { const p = [pX + d * u * S, pY + w * S]; return sk ? mid(p, tq(su, sw), sk) : p }, at = u => lerp(u, .076 + bust, off)
    const q = [mid(tq(at(.02), -.2), tq(-.055, -.22), F), mid(tq(.075 + bust, -.2), tq(.055, -.22), F), mid(tq(.075 + belly, -.03), tq(.085, -.05), F), low(lerp(.11, .1, F), .2, .06, -.02), low(lerp(at(.02), -.1, F), .2, at(0), -.02), mid(tq(at(.02), -.03), tq(-.085, -.05), F)]
    pen.blob(F ? q : q.slice(0, 5), o.apron, .5); if (sk < 1) pen.ln([mid(tq(at(.02), -.2), tq(-.055, -.2), F), low(lerp(at(.02), -.1, F), .2, at(0), -.02)], lw * .8 * (1 - sk) * (1 - even)) }
  if (o.expect && !gone) { // expecting, and showing
    const e = o.expect, c = o.apron || top, q = (s ? [[.02, -.2], [.07 + .03 * e, -.17], [.068 + .085 * e, -.095], [.062 + .078 * e, -.01], [.055 + .02 * e, .05], [.01, .045]] : [[-.058, -.17], [0, -.19], [.058, -.17], [.062 + .034 * e, -.07], [.05 + .012 * e, .03], [0, .05 + .012 * e], [-.05 - .012 * e, .03], [-.062 - .034 * e, -.07]]).map(a => tq(...a))
    pen.blob(q, c, .85); pen.ln(s ? q.slice(1, 5) : q.slice(3), lw); if (!s) pen.ln([tq(.04, -.02), tq(.02, .02), tq(-.015, .03)], lw * .7, mix(c, INK, .35))
  }
  if (o.mid) thing(o.mid, 0, tp, gp, S)
  const face = o.face ?? (o.f ? yawOf(o.f) : yaw), dh = o.faceD || d, still = 1 - Math.max(0, Math.abs(face) - 1) * 2, ht = ((o.tilt || 0) * D + lean * .35) * still, nk = tq(.004 * still, -.295), HH = (o.hr || .176) * S * (o.big || 1), ch = Math.cos(ht), sh = Math.sin(ht), nx = nk[0] + dh * (sh * .02 + .006 * still) * S, ny = nk[1] - .03 * S
  const hq = (u, w) => [nx + dh * (u * ch - w * sh) * HH, ny + (u * sh + w * ch) * HH]
  pen.strip(pen.line([tq(0, -.27), nk, hq(-.06 * still, -.2)], [z(.06), z(.045), z(.042)]), pen.colour(sk2), pen.meta(0, 0, PLATE), pen.sx, pen.sy)
  const r = HH / H0; pen.stamp(head(look, o, face, S, HH), dh * ch * r, sh * r, -dh * sh * r, ch * r, nx, ny)
  if (o.muffler) { const q = (gone ? [[-.055, -.285], [0, -.275], [.055, -.285]] : [[-.055, -.29], [.012, -.268], [.056, -.288]]).map(a => tq(...a)); pen.ln(q, S * .044, o.muffler); if (!gone) pen.ln([tq(.035, -.275), tq(.05, -.21), tq(.047, -.15)], S * .03, o.muffler) }
  if (o.over0) thing(o.over0, 1, gp, hq, S)
  if (o.armF && o.farOver) arm('f', o.armF, false)
  else if (o.armF && even) { const n0 = pen.n; arm('f', o.armF, true, true); pen.fade(n0, even) } // the far arm comes round to the front as they turn past us
  arm('n', o.armN, false)
  if (o.sunk) o.sunk.draw(pen, { ...hands, n: o.sunk.at }, tq, hq, go, S)
  if (o.prop) thing(o.prop, 0, tp, hq, gp, S)
  return hands
}
