// The live painting's machinery. It is given light, bodies and faces for one instant and paints them; it decides nothing.
import { graphics } from './gl.js'
import { programs as SOURCES, FRAME } from './glsl.js'
import { rng, noise2, clamp, min, max, sqrt, floor, s2l } from './maths.js'

export const ROWS = 512, COLS = 128, ROW = COLS * 4, UNIT = { uObj: 0, uStr: 1, uBr: 2, uNear: 3, uFar: 4, uLive: 5, uSpill: 6, uC: 7, uH: 8, uA: 9, uB: 10, uG: 11, uD: 12, uE: 13 }
export const fetchParts = async (url, signal, sizes) => { const r = await fetch(url, { signal }); if (!r.ok) throw new Error(url + ' ' + r.status); const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); let at = 0; return sizes.map(n => { const p = b.slice(at, at + n); at += n; return p }) }

export async function renderer(canvas, { asset, signal }) {
  const G = graphics(canvas), { gl } = G, check = G.programs(SOURCES, UNIT)
  const info = await (await fetch(asset('models.json'), { signal })).json(), [VB, IB, SB] = await fetchParts(asset('models.bin'), signal, [info.nv * 24, info.ni * 2, info.ns * 32])
  // indices were saved as differences, each model counting from zero
  const D = new Uint16Array(IB), I = new Uint32Array(info.ni); let last = 0; const list = Object.values(info.list); let mi = 0
  for (let k = 0; k < D.length; k++) { last = last + D[k] & 65535; while (mi < list.length - 1 && k >= list[mi + 1].i) mi++; I[k] = last + list[mi].v }
  const vao = G.keep('VertexArray', gl.createVertexArray()); gl.bindVertexArray(vao); G.buffer(gl.ARRAY_BUFFER, VB)
  const attr = (i, n, t, norm, off, int) => { gl.enableVertexAttribArray(i); int ? gl.vertexAttribIPointer(i, n, t, 24, off) : gl.vertexAttribPointer(i, n, t, norm, 24, off) }
  attr(0, 3, gl.SHORT, false, 0); attr(1, 2, gl.UNSIGNED_BYTE, true, 6); attr(2, 4, gl.BYTE, true, 8); attr(3, 4, gl.UNSIGNED_BYTE, false, 12, true); attr(4, 4, gl.UNSIGNED_BYTE, true, 16); attr(5, 4, gl.UNSIGNED_BYTE, true, 20)
  G.buffer(gl.ELEMENT_ARRAY_BUFFER, I)
  const none = G.keep('VertexArray', gl.createVertexArray())
  // faces: one record of 28 numbers for each touch of the small brush
  const FACE = 4096, fvao = G.keep('VertexArray', gl.createVertexArray()); gl.bindVertexArray(fvao); const fbuf = G.buffer(gl.ARRAY_BUFFER, FACE * 112, gl.DYNAMIC_DRAW); for (let i = 0; i < 7; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 112, i * 16); gl.vertexAttribDivisor(i, 1) }
  gl.bindVertexArray(null)
  const sh = Math.ceil(info.ns / 2048), su = new Uint32Array(4096 * sh * 4); su.set(new Uint32Array(SB)); const strokeTex = G.texture(4096, sh, gl.RGBA32UI, gl.RGBA_INTEGER, gl.UNSIGNED_INT, su)
  // the bristles of one loaded brush
  const TW = 512, TH = 64, bt = new Uint8Array(TW * TH), r = rng(91), n5 = noise2(5); for (let v = 0; v < TH; v++) { const b = r(); for (let u = 0; u < TW; u++) { const m = u / TW, f = u => .5 + .55 * (b - .5) + .5 * n5(u * .035 + 40, v * .85) + .25 * n5(u * .12, v * 1.7 + 90); bt[v * TW + u] = 255 * clamp(m > .85 ? f(u) * (1 - (m - .85) / .15) + f(u - TW) * (m - .85) / .15 : f(u)) } }
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); const bristle = G.texture(TW, TH, gl.R8, gl.RED, gl.UNSIGNED_BYTE, bt, { linear: true, repeat: true })
  // canvas weave, 128 units to a tile
  const wv = new Uint8Array(512 * 512), cells = new Float32Array(90 * 90); for (let i = 0; i < 8100; i++) cells[i] = r() * 2 - 1
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const X = x / 4, Y = y / 4, f = Math.PI * 2 / 128, u = x / 512 * 90, v = y / 512 * 90, i = floor(u), j = floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), c = (p, q) => cells[(p % 90) + (q % 90) * 90]; wv[y * 512 + x] = 127.5 + 127.5 * (Math.sin(X * f * 39 + Math.sin(Y * f * 10) * .4) * Math.sin(Y * f * 39) * .5 + .5 * ((c(i, j) * (1 - s) + c(i + 1, j) * s) * (1 - t) + (c(i, j + 1) * (1 - s) + c(i + 1, j + 1) * s) * t)) }
  const weave = G.texture(512, 512, gl.R8, gl.RED, gl.UNSIGNED_BYTE, wv, { linear: true, repeat: true })
  const table = new Float32Array(ROW * ROWS), objTex = G.texture(COLS, ROWS, gl.RGBA32F, gl.RGBA, gl.FLOAT, null)
  const NEAR = 2560, FARS = 1536, near = G.depthTex(NEAR, NEAR, { compare: true }), far = G.depthTex(FARS, FARS, { compare: true }), live = G.depthTex(2048, 2048, { compare: true }), spill = G.depthTex(1536, 768, { compare: true }), shut = G.depthTex(1024, 512, { compare: true })
  const T = { near: G.target([], near), far: G.target([], far), live: G.target([], live), spill: G.target([], spill), shut: G.target([], shut) }
  const ink = [gl.RGBA32F, gl.RGBA32F, gl.RGBA8].map(f => G.texture(512, 320, f, gl.RGBA, f === gl.RGBA8 ? gl.UNSIGNED_BYTE : gl.FLOAT, null)), inkT = G.target(ink), INK = 512 * 320
  // strokes lie one after another on the sheet, so one call draws them all: four corners each, two triangles
  const svao = G.keep('VertexArray', gl.createVertexArray()), six = new Uint32Array(INK * 6); for (let i = 0; i < INK; i++) for (let k = 0; k < 6; k++) six[i * 6 + k] = i * 4 + [0, 1, 2, 2, 1, 3][k]
  gl.bindVertexArray(svao); G.buffer(gl.ELEMENT_ARRAY_BUFFER, six); gl.bindVertexArray(null); let inked = 0
  for (const k of Object.keys(T)) { G.into(T[k]); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT) }
  const F = new Float32Array(FRAME * 4), ubo = G.buffer(gl.UNIFORM_BUFFER, FRAME * 16, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubo)
  const P = await check()
  let W = 0, H = 0, col, ht, dep, main, gc, gd, gt
  const R = {
    G, gl, P, F, T, info, table, none, vao, fvao, UNIT, near, far, live, spill, shut, bristle, ghost: null,
    size(w, h) {
      if (w === W && h === H) return; if (main) G.drop([col.t, ht.t, dep.t, main.f, gc.t, gd.t, gt.f]); W = w; H = h; const q = Math.min(.3, 720 / w), gw = Math.round(w * q), gh = Math.round(h * q); gc = G.texture(gw, gh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, { linear: true }); gd = G.depthTex(gw, gh); gt = G.target([gc], gd); R.ghost = gc; R.T.ghost = gt
      col = G.texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null); ht = G.texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null); dep = G.depthTex(w, h); main = G.target([col, ht], dep)
    },
    frameData() { gl.bindBuffer(gl.UNIFORM_BUFFER, ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, F) },
    rows(n) { G.bind(0, objTex); if (n) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, n, gl.RGBA, gl.FLOAT, table.subarray(0, ROW * n)) },
    ready() { G.bind(0, objTex); G.bind(1, strokeTex); G.bind(2, bristle); G.bind(3, near); G.bind(4, far); G.bind(5, live); G.bind(6, spill) },
    // which: a test on each body, so a pass can leave some out
    draw(prog, bodies, which, rough) {
      const { cnt, off } = G, n = bodies.length; gl.useProgram(prog.p); gl.bindVertexArray(vao)
      for (let i = 0; i < n; i++) { const b = bodies[i]; if (!which(b)) { cnt[i] = 0; continue } const m = rough === 2 && b.tiny || rough && b.lo || b.m; cnt[i] = m.ni; off[i] = m.i * 4 } G.bodies(prog, n)
    },
    // how many strokes each body gets on the sheet, and where they start; before rows()
    count(bodies, which) { let at = 0; for (let i = 0; i < bodies.length; i++) { const n = which(bodies[i]) ? min(bodies[i].n, INK - at) : 0; G.ins[i] = n; table[i * ROW + 90 * 4 + 1] = at; table[i * ROW + 90 * 4 + 2] = n; at += n } inked = at },
    ink(bodies) { G.into(inkT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(P.ink.p); gl.bindVertexArray(none); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bodies.length * 3) },
    brush() { if (!inked) return; G.bind(9, ink[0]); G.bind(10, ink[1]); G.bind(11, ink[2]); gl.useProgram(P.stroke.p); gl.bindVertexArray(svao); gl.drawElements(gl.TRIANGLES, inked * 6, gl.UNSIGNED_INT, 0) },
    faces(data, n) { if (!n) return; gl.useProgram(P.face.p); gl.bindVertexArray(fvao); gl.bindBuffer(gl.ARRAY_BUFFER, fbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, n * 28)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 14, n) },
    main: () => main, colour: () => col, height: () => ht,
    finish(w, h) { G.into(null, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); G.bind(7, col); G.bind(8, ht); G.bind(9, weave); gl.useProgram(P.finish.p); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3) },
    dispose() { G.dispose() }
  }
  return R
}
