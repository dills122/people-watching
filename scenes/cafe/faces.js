// Faces, drawn last with a small brush. Every touch sits on the head and moves with it; mood, gaze and blinking move the touches.
import { sub, dot, norm, mixv, l2s, clamp, max, min, abs } from './maths.js'
const tone = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)
import { toWorld, dirWorld } from './actors.js'

const INK = [.12, .07, .1], WHITE = [.97, .95, .9]
export function faces(info, dyes) {
  const data = new Float32Array(4096 * 28); let n = 0
  return {
    data, get n() { return n }, clear() { n = 0 },
    // a single drawn line through three points, for a lead or a cigarette: width in metres
    line(a, m, z, w, colour) { if (n >= 4095) return; const o = n++ * 28, c = tone(colour), e = norm(sub([0, 2.3, 0], m)); data.fill(0, o, o + 28); data.set([...a, w, ...m, 0, ...z, .95, e[0], e[1] + .5, e[2], 1, .5, .5, .5, 0, 1, 1, 1, 0, ...c, 0], o) },
    // mood: smile, brow, open, shut, gaze [x, y]
    add(b, mood = {}) {
      const f = b.face; if (!f || n > 4000) return; const { J } = b, HS = f.HS, [HX, HU, HF] = J.FH, c = toWorld(b, J.H), N = dirWorld(b, HF), X = dirWorld(b, HX), Y = dirWorld(b, HU), size = HS * b.S, P = q => { const x = q[0] * size, y = q[1] * size, z = q[2] * size; return [c[0] + X[0] * x + Y[0] * y + N[0] * z, c[1] + X[1] * x + Y[1] * y + N[1] * z, c[2] + X[2] * x + Y[2] * y + N[2] * z] }
      const e = norm(sub([0, 2.3, 0], c)), front = dot(N, e), turn = dot(X, e), k = HS * b.S, s = 960 / c[2] * k; if (front < -.12 || s < 26) return
      const dye = b.dye || dyes[b.id], skin = [dye[0], dye[1], dye[2]], hair = [l2s(dye[4]), l2s(dye[5]), l2s(dye[6])], moc = [l2s(dye[72]), l2s(dye[73]), l2s(dye[74])], small = s < 88, wide = small ? 1.35 : 1.12
      const { smile = 0, brow = 0, open = 0, shut = 0, gaze = [0, 0] } = mood, shift = (q, x, y, z = 0) => [q[0] + x, q[1] + y, q[2] + z]
      const put = (a, m, z, w, taper, alpha, mix, ml, ad) => { if (n >= 4095) return; const o = n++ * 28; data[o] = a[0]; data[o + 1] = a[1]; data[o + 2] = a[2]; data[o + 3] = w * k * wide; data[o + 4] = m[0]; data[o + 5] = m[1]; data[o + 6] = m[2]; data[o + 7] = taper; data[o + 8] = z[0]; data[o + 9] = z[1]; data[o + 10] = z[2]; data[o + 11] = alpha; for (let i = 0; i < 3; i++) { data[o + 12 + i] = N[i] * .8 + e[i] * .35; data[o + 16 + i] = skin[i]; data[o + 20 + i] = ml[i]; data[o + 24 + i] = ad[i] } data[o + 15] = mix; data[o + 19] = data[o + 23] = data[o + 27] = 0 }
      const three = (l, w, t, a, mix, ml, ad) => { const p = l.map(P), j = p.length; put(p[0], j === 2 ? mixv(p[0], p[1], .5) : j === 4 ? mixv(p[1], p[2], .5) : p[j >> 1], p[j - 1], w, t, a, mix, ml, ad) }
      const grey = v => [v, v, v], ink = [.35, grey(.16), INK], soft = v => [.35 * v, grey(1 - .84 * v), INK], near = turn >= 0 ? 0 : 1
      f.eyes.forEach((y, i) => {
        const sd = i ? -1 : 1, vis = front + sd * turn * .75; if (vis < .28) return
        const lid = shut * .0098, line = y.line.map((q, j) => shift(q, 0, -(j === 1 || j === 2 ? lid : lid * .5) - max(0, smile) * .0004)), low = y.low
        three([mixv(y.line[0], low[0], .5), mixv(y.line[1], low[1], .5), mixv(y.line[3], low[2], .5)], .02, .3, .5, ...soft(.3))
        three([shift(y.cheek, -.008, 0), y.cheek, shift(y.cheek, .008, 0)], .032, .2, f.fem ? .34 : .2, .4, [1, .72, .66], [.86, .38, .3])
        if (!small && shut < .6) three([y.line[0], [y.iris[0], .003, y.iris[2]], y.line[3]], .0125 * (1 - shut * .8), .55, .9, .55, grey(1.08), WHITE)
        if (shut < .75) { const g = shift(y.iris, gaze[0] * .0085, gaze[1] * .005 - lid * .35); three([shift(g, -.0022, 0), g, shift(g, .0022, 0)], (small ? .013 : .0118) * (1 - shut * .5), 0, .97, ...ink) }
        three(line, .0066, .35, .95, ...ink); if (!small) three(low, .003, .4, .6, ...soft(.45))
        const br = y.brow.map((q, j) => shift(q, 0, brow > 0 ? [.004, .007, .004][j] * brow : [.009, .003, 0][j] * brow)); three(br, f.fem ? .0062 : .0096, .4, .92, .72, grey(.2), hair)
        if (f.old && !small) { three(y.bag, .0034, .5, .55, ...soft(.42)); three(y.fold, .0048, .5, .6, ...soft(.4)) } else if (smile > .4 && !small) three(y.fold, .0036, .5, .35 * smile, ...soft(.32))
      })
      three(f.side[turn >= 0 ? 1 : 0], .009, .5, .5, ...soft(.26)); if (!small) three(f.bridge, .0065, .4, .55, .42, grey(1), [1, .95, .84]); three(f.under, .0066, .5, .8, ...soft(.5))
      const mth = f.mouth.map((q, i) => { const t = [-1, -.45, 0, .45, 1][i]; return shift(q, q[0] * .22 * max(0, smile), .0095 * smile * (t * t - .35)) }), lip = f.fem ? [.6, [.95, .5, .5], [.72, .2, .2]] : [.12, [.9, .6, .58], [.5, .2, .18]]
      if (open > .1) { three([mth[0], shift(mth[2], 0, -.004 * open), mth[4]], .009 + .02 * open, .6, .94, .6, grey(.18), [.3, .05, .06]) } else three([mth[0], mth[2], mth[4]], f.fem ? .0064 : .006, .4, .92, .3, [.3, .16, .17], INK)
      if (f.fem) three(f.upper.map(q => shift(q, 0, .004 * smile * .3)), .0072, .6, .8, ...lip); three(f.lower.map(q => shift(q, 0, -.012 * open - .002 * smile)), f.fem ? .0092 : .0068, .6, f.fem ? .85 : .5, ...lip)
      if (f.mous) f.eyes.forEach((y, i) => { if (front + (i ? -1 : 1) * turn * .75 < .1) return; three(y.mous.map((q, j) => shift(q, 0, [0, .001, .004][j] * smile)), .0162, .45, .95, .88, grey(.25), moc) })
      if (f.glasses) f.eyes.forEach((y, i) => { if (front + (i ? -1 : 1) * turn * .75 < .3) return; const o = [y.iris[0], .003, y.iris[2] + .008], r = .022; for (let j = 0; j < 4; j++) { const p = a => [o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r * .9, o[2]], a = j * Math.PI / 2; three([p(a), p(a + .785), p(a + 1.571)], .0042, 0, .85, ...ink) } })
    }
  }
}
