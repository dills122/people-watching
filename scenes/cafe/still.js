// The unmoving place, repainted stroke by stroke as the light changes. The strokes never move; only their colours do.
// Light is worked out for moments a few seconds apart. The page always shows a blend of the two moments around now,
// and paints the next one a little at a time, so what you see depends on the clock alone.
import { placePrograms } from './glsl-place.js'
import { fetchParts, UNIT } from './render.js'
import { N1, N2, noise2, rng, max, min, ceil, floor } from './maths.js'
export const STEP = 8000, SLICES = 48
const U = { uNz: 14, uSt: 15, uStudy: 7, uG: 8, uOwn: 9, uGlow: 10, uAo: 11, uMirror: 12, uWhat: 13, uLit: 1, uK0: 8, uK1: 9, uAnchor: 10, uRidge: 11, uR1: 12, uR2: 13, uGhost: 14, uTouch: 15, uShut: 0, uVeil: 0, uLeaf: 8 }

export async function stillLife(R, { asset, signal }) {
  const { G, gl } = R, check = G.programs(placePrograms, { ...UNIT, ...U, uBr: 2, uNear: 3, uFar: 4, uLive: 5, uSpill: 6 })
  const json = async n => (await fetch(asset(n), { signal })).json(), picture = async n => createImageBitmap(await (await fetch(asset(n), { signal })).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  const [shape, brush] = await Promise.all([json('place.json'), json('strokes.json')])
  const [[P, N, D, Lf], [S], [w0], [w1], own, glow, shade, mown, mglow] = await Promise.all([fetchParts(asset('place.bin'), signal, [shape.nv * 12, shape.nv * 4, shape.ni * 4, shape.leaves * 32]), fetchParts(asset('strokes.bin'), signal, [brush.count * 16]), fetchParts(asset('place-what.bin'), signal, [2400 * 1350 * 4]), fetchParts(asset('mirror-what.bin'), signal, [1200 * 675 * 4]), ...['place-own', 'place-glow', 'place-shade', 'mirror-own', 'mirror-glow'].map(n => picture(n + '.webp'))])
  const I = new Uint32Array(D); for (let i = 1; i < I.length; i++) I[i] = I[i - 1] + I[i] >>> 0
  const va = G.keep('VertexArray', gl.createVertexArray()); gl.bindVertexArray(va); G.buffer(gl.ARRAY_BUFFER, P); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); G.buffer(gl.ARRAY_BUFFER, N); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 0, 0); G.buffer(gl.ELEMENT_ARRAY_BUFFER, I)
  const vl = G.keep('VertexArray', gl.createVertexArray()); gl.bindVertexArray(vl); G.buffer(gl.ARRAY_BUFFER, Lf); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1) }
  const vt = G.keep('VertexArray', gl.createVertexArray()); gl.bindVertexArray(vt); const tb = G.buffer(gl.ARRAY_BUFFER, 256 * 32, gl.DYNAMIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1) }
  gl.bindVertexArray(null); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  const img = b => { const t = G.texture(b.width, b.height, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, b); t.w = b.width; t.h = b.height; b.close(); return t }, what = (b, w, h) => G.texture(w, h, gl.RGBA8UI, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, new Uint8Array(b))
  const X = { own: img(own), glow: img(glow), shade: img(shade), mown: img(mown), mglow: img(mglow), what: what(w0, 2400, 1350), mwhat: what(w1, 1200, 675) }
  gl.bindTexture(gl.TEXTURE_2D, X.shade.t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
  const nz = new Float32Array(65536 * 2); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { nz[(y * 256 + x) * 2] = N1(x, y); nz[(y * 256 + x) * 2 + 1] = N2(x, y) } const noise = G.texture(256, 256, gl.RG32F, gl.RG, gl.FLOAT, nz)
  const sh = ceil(brush.count / 2048), sd = new Uint32Array(2048 * sh * 4); sd.set(new Uint32Array(S)); const st = G.texture(2048, sh, gl.RGBA32UI, gl.RGBA_INTEGER, gl.UNSIGNED_INT, sd)
  const solid = (w, h) => { const c = G.texture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null), d = G.depthTex(w, h); return { c, t: G.target([c], d) } }, g0 = solid(2400, 1350), g1 = solid(1200, 675)
  const study = G.texture(2400, 1350, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, { linear: true, mips: 7 }), r1 = G.texture(2400, 1350, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, { linear: true }), r2 = G.texture(2400, 1350, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, { linear: true }), mir = G.texture(1200, 675, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null)
  const tStudy = G.target([study, r1, r2]), m1 = G.texture(1200, 675, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null), m2 = G.texture(1200, 675, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null), tMir = G.target([mir, m1, m2])
  const lit = G.texture(256, 1, gl.R32F, gl.RED, gl.FLOAT, null), touch = G.texture(800, 450, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, { linear: true }), tTouch = G.target([touch]), veil = G.texture(640, 360, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, { linear: true }), tVeil = G.target([veil])
  // the leaves as a table, and a list of the ones still on the tree, which is made again only when more have fallen
  const LH = ceil(shape.leaves / 512), ld = new Float32Array(1024 * LH * 4); ld.set(new Float32Array(Lf)); const leafTex = G.texture(1024, LH, gl.RGBA32F, gl.RGBA, gl.FLOAT, ld)
  const vq = G.keep('VertexArray', gl.createVertexArray()); gl.bindVertexArray(vq); G.buffer(gl.ELEMENT_ARRAY_BUFFER, shape.leaves * 24, gl.DYNAMIC_DRAW); gl.bindVertexArray(null); let hanging = -1, shown = 0
  function hang(x) { const top = Math.ceil(x * 50) / 50; gl.bindVertexArray(vq); if (top === hanging) return; hanging = top; const l = new Uint32Array(shape.leaves * 6); shown = 0; for (let i = 0; i < shape.leaves; i++) if (ld[i * 8 + 7] % 1 < top) for (const k of [0, 1, 2, 2, 1, 3]) l[shown++] = i * 4 + k; gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, l.subarray(0, shown)) }
  const p = await check(), white = [1, 1, 1, 1]
  let scale = 0, keys = [], held = [-1, -1, -1], job = null, anchor, ridge, tAnchor, tRidge, hue = null, spillDone = false
  const bindBase = () => { G.bind(2, R.bristle); G.bind(3, R.near); G.bind(4, R.far); G.bind(5, R.live); G.bind(6, R.spill) }
  const full = prog => { gl.useProgram(prog.p); gl.bindVertexArray(R.none); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  const strokes = (prog, from, n) => { gl.useProgram(prog.p); gl.uniform1i(prog.u.uFrom, from); if (prog.u.uPx) gl.uniform2f(prog.u.uPx, scale, 0); gl.bindVertexArray(R.none); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 14, n) }
  const over = () => { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA) }
  const casters = (prog, which) => { gl.useProgram(prog.p); gl.uniform1i(prog.u.uWhich, which); gl.bindVertexArray(va); gl.drawElements(gl.TRIANGLES, shape.ni, gl.UNSIGNED_INT, 0) }
  function shapeOnce() { // needs a frame buffer of numbers only for nothing: the eye never moves
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true)
    for (const [t, m] of [[g0.t, 1], [g1.t, -1]]) { G.into(t); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); gl.clearBufferfv(gl.DEPTH, 0, [1]); gl.useProgram(p.solid.p); gl.uniform1f(p.solid.u.uMir, m); gl.bindVertexArray(va); gl.drawElements(gl.TRIANGLES, shape.ni, gl.UNSIGNED_INT, 0) }
  }
  // One moment of light: shadows, reflections, the lit study. Then its strokes, in slices.
  function light(l) {
    R.F.set(l.F); R.frameData(); bindBase(); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2)
    if (l.sun) for (const [t, w] of [[R.T.near, 0], [R.T.far, 1]]) { G.into(t); gl.clear(gl.DEPTH_BUFFER_BIT); casters(p.cast, w); gl.useProgram(p.castLeaf.p); gl.uniform1i(p.castLeaf.u.uWhich, w); gl.bindVertexArray(vl); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shape.leaves) }
    if (!spillDone) { G.into(R.T.spill); gl.clear(gl.DEPTH_BUFFER_BIT); casters(p.cast, 2); spillDone = true }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.DEPTH_TEST); bindBase()
    G.bind(1, lit); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 1, gl.RED, gl.FLOAT, l.lit)
    G.bind(14, noise); G.bind(11, X.shade); const go = (t, g, a, b, c, m) => { G.into(t); G.bind(8, g); G.bind(9, a); G.bind(10, b); G.bind(13, c); gl.useProgram(p.study.p); gl.uniform1i(p.study.u.uM, m); full(p.study) }
    G.bind(12, X.mown); go(tMir, g1.c, X.mown, X.mglow, X.mwhat, 1); G.bind(12, mir); go(tStudy, g0.c, X.own, X.glow, X.what, 0); G.bind(7, study); gl.generateMipmap(gl.TEXTURE_2D)
  }
  function slice(k, i, n) { // strokes i of n into key texture k
    const a = floor(brush.count * i / n), b = floor(brush.count * (i + 1) / n); G.into(keys[k].t); if (!i) gl.clearBufferfv(gl.COLOR, 0, [.62, .47, .33, 1]); gl.disable(gl.DEPTH_TEST); over(); G.bind(2, R.bristle); G.bind(7, study); G.bind(15, st); strokes(p.paint, a, b - a); gl.disable(gl.BLEND)
  }
  return {
    p, shape, noise,
    size(s) {
      if (s === scale) return; scale = s; const w = Math.round(1600 * s), h = Math.round(900 * s)
      if (keys.length) G.drop([...keys.flatMap(k => [k.c.t, k.t.f]), anchor.t, ridge.t, tAnchor.f, tRidge.f])
      keys = [0, 1, 2].map(() => { const c = G.texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, { linear: true }); return { c, t: G.target([c]) } }); held = [-1, -1, -1]; job = null
      anchor = G.texture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null); tAnchor = G.target([anchor]); ridge = G.texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, { linear: true }); tRidge = G.target([ridge])
      shapeOnce(); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); G.bind(2, R.bristle); G.bind(15, st)
      G.into(tAnchor); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 2]); strokes(p.anchor, 0, brush.count); G.into(tRidge); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 1]); over(); strokes(p.ridge, 0, brush.count); gl.disable(gl.BLEND)
    },
    // Have moments k and k + 1 ready, and be working on k + 2.
    keep(k, lightAt) {
      const ready = n => held.indexOf(n), free = () => held.findIndex(v => v !== k && v !== k + 1)
      for (const n of [k, k + 1]) if (ready(n) < 0) { if (job && job.n === n) { while (job.i < SLICES) slice(job.s, job.i++, SLICES); held[job.s] = n; job = null } else { job = null; const s = free(); light(lightAt(n)); slice(s, 0, 1); held[s] = n } }
      if (ready(k + 2) >= 0) return
      if (!job || job.n !== k + 2) { const s = free(); held[s] = -1; job = { n: k + 2, s, i: -1 }; return }
      if (job.i < 0) { light(lightAt(k + 2)); job.i = 0 } else { slice(job.s, job.i, SLICES); if (++job.i === SLICES) { held[job.s] = k + 2; job = null } }
    },
    // Soft dark under feet, chair legs and wheels: x, y, z, half width, half depth, turn, strength, 0
    touches(data, n) { G.into(tTouch); gl.clearBufferfv(gl.COLOR, 0, white); if (!n) return; gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.useProgram(p.touch.p); gl.bindVertexArray(vt); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, n * 8)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND) },
    // What the people keep the sun and the lamplight from; before back()
    veil(shut) { G.into(tVeil); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); G.bind(0, shut); G.bind(5, R.live); G.bind(8, g0.c); full(p.veil) },
    back(k, mix, ghost) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.ALWAYS); gl.depthMask(true); gl.disable(gl.BLEND); G.bind(8, keys[held.indexOf(k)].c); G.bind(9, keys[held.indexOf(k + 1)].c); G.bind(10, anchor); G.bind(11, ridge); G.bind(12, r1); G.bind(13, r2); G.bind(14, ghost); G.bind(15, touch); G.bind(7, study); G.bind(0, veil); gl.useProgram(p.back.p); gl.uniform1f(p.back.u.uMix, mix); full(p.back); gl.depthFunc(gl.LEQUAL) },
    leaves(colours) { hang(R.F[280]); if (!shown) return; gl.useProgram(p.leaf.p); G.bind(8, leafTex); gl.uniform3fv(p.leaf.u.uHue, colours); gl.uniform2f(p.leaf.u.uPx, scale, 0); gl.drawElements(gl.TRIANGLES, shown, gl.UNSIGNED_INT, 0) }
  }
}
