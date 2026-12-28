// Dot's Diner, live. The empty place comes from assets/ as colour, shape and matter; light, people and brushwork are done here, every frame.
import * as S from './live/glsl.js'
import { hours, matter } from './live/hours.js'
import { lamps, LAMPS, sunViews, Dw } from './live/lamps.js'
import { noiseTable, bristles, strokes } from './live/seeds.js'
import { folkV, folkF, folkCastV } from './live/folkglsl.js'
import { troupe } from './live/folk.js'
import { cupboard, thingV, thingF, thingCastV } from './live/things.js'
import { scene } from './live/players.js'
import { airs } from './live/weather.js'
import { tiler, PANE } from './live/tiles.js'
import { cast as whoIsHere, jukebox } from './world.js'

const SUN = 2048, LAMP = 1024
// The picture is painted at 2400 x 1350. If frames keep arriving late it steps down to the next of these, and stays there: pixels per unit of the 1600 x 900 picture.
const SIZES = [1.5, 1.25, 1], LATE = 24, WATCH = 3000 // a frame is late after so many ms; how long to watch before judging

const EPOCH = Date.parse('2026-11-01T09:00:00Z')
// Which part shows in a window of another shape, by its width and height in units of the 1600 x 900 picture. Sliding, never jumping, as the window changes.
// Narrow: Dot at her register, the counter and the steps, under the whole of DOT'S. A little wider: all of the sign. Wide: the whole sign while there is room for it, then the counter and the pavement.
const slide = (v, a, b, from, to) => from + (to - from) * Math.min(1, Math.max(0, (v - a) / (b - a)))
function framing(w, h) {
  const middle = w > 760 ? slide(w, 760, 1200, 900, 800) : w > 600 ? slide(w, 600, 760, 765, 900) : slide(w, 415, 600, 658, 765), top = h > 655 ? 15 : slide(h, 655, 520, 15, 250)
  return [Math.min(1600 - w, Math.max(0, middle - w / 2)), Math.min(900 - h, top)]
}
// How far falling snow has been carried sideways: a slow sway with the wind's own wandering in it, always between the same bounds.
const drift = s => .5 * Math.sin(s * .21) + .32 * Math.sin(s * .083 + 1) + .22 * Math.sin(s * .47 + 2)

export async function mount(canvas, signal, { asset }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: false })
  if (!gl) throw new Error('This painting needs WebGL 2')
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('This painting needs half-float colour')
  gl.getExtension('OES_texture_float_linear')
  const get = name => fetch(asset(name), { signal }).then(r => { if (!r.ok) throw new Error('Missing ' + name); return r })
  const picture = async name => createImageBitmap(await (await get(name)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  const unpacked = async name => new Uint8Array(await new Response((await get(name)).body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
  const wanted = Promise.all([...['main-colour', 'main-facing', 'grain', 'wet-colour', 'wet-facing'].map(n => picture(n + '.webp')), ...['main-depth', 'wet-depth', 'shape', 'folk', 'things'].map(n => unpacked(n + '.bin')), ...['kinds', 'folk', 'things'].map(n => get(n + '.json').then(r => r.json()))])

  // ---- small GL helpers; everything made is remembered so dispose() can let it go
  const made = { tex: [], fbo: [], prog: [], shader: [], buf: [], vao: [] }
  const release = () => {
    for (const [list, kind] of [[made.tex, 'Texture'], [made.fbo, 'Framebuffer'], [made.prog, 'Program'], [made.shader, 'Shader'], [made.buf, 'Buffer'], [made.vao, 'VertexArray']]) { for (const o of list) gl['delete' + kind](o); list.length = 0 }
    gl.getExtension('WEBGL_lose_context')?.loseContext(); canvas.width = canvas.height = 0
  }
  const texture = (w, h, internal, format, type, data = null, filter = gl.NEAREST, wrap = gl.CLAMP_TO_EDGE, layers = 0) => {
    const t = gl.createTexture(), k = layers ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D; made.tex.push(t); gl.bindTexture(k, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    if (layers) gl.texStorage3D(k, 1, internal, w, h, layers); else if (data instanceof ImageBitmap) gl.texImage2D(k, 0, internal, format, type, data); else gl.texImage2D(k, 0, internal, w, h, 0, format, type, data)
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(k, p, filter); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(k, p, wrap); t.kind = k; return t
  }
  const drop = t => { gl.deleteTexture(t); made.tex.splice(made.tex.indexOf(t), 1) }
  const target = (colours, depth, layer) => {
    const f = gl.createFramebuffer(); made.fbo.push(f); gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    colours.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0))
    if (depth) layer === undefined ? gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0) : gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, depth, 0, layer)
    gl.drawBuffers(colours.length ? colours.map((_, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE]); return f
  }
  const program = (v, f) => {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([k, src]) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s })
    gl.linkProgram(p); made.prog.push(p); made.shader.push(...sh); let where; const late = {} // late: what is only known at the moment of drawing
    const ready = () => { if (where) return; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(sh.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(p)); sh.forEach(s => gl.deleteShader(s)); where = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i); const name = u.name.replace('[0]', ''), at = gl.getUniformLocation(p, u.name); if (!at) continue; (name === 'uStarts' || name === 'uPiece' ? late : where)[name] = [at, u.type] } }
    const set = u => { ready(); gl.useProgram(p); let unit = 0; for (const [k, [at, type]] of Object.entries(where)) { const v = u[k]; if (v === undefined) throw new Error('No value for ' + k)
      switch (type) {
        case gl.FLOAT: v.length === undefined ? gl.uniform1f(at, v) : gl.uniform1fv(at, v); break
        case gl.FLOAT_VEC2: gl.uniform2fv(at, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(at, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(at, v); break
        case gl.INT: gl.uniform1i(at, v); break; case gl.INT_VEC2: gl.uniform2iv(at, v); break; case gl.INT_VEC3: gl.uniform3iv(at, v); break; case gl.INT_VEC4: gl.uniform4iv(at, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(at, false, v); break
        default: gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(v.kind, v); gl.uniform1i(at, unit++) } } }
    return { p, set, at: k => (late[k] ?? where[k])?.[0], ready }
  }
  const empty = gl.createVertexArray(); made.vao.push(empty)
  // Many pieces of one set in a single call, where the browser can; one after another where it cannot. spans: [first index, how many, first copy, copies]
  const multi = gl.getExtension('WEBGL_multi_draw'), pieces = src => src.replace('\n', multi ? '\n#extension GL_ANGLE_multi_draw : require\n#define PIECE gl_DrawID\n' : '\nuniform int uPiece;\n#define PIECE uPiece\n')
  const together = (prog, set, spans) => {
    gl.bindVertexArray(set); gl.uniform1iv(prog.at('uStarts'), spans.map(s => s[2]))
    if (multi) multi.multiDrawElementsInstancedWEBGL(gl.TRIANGLES, spans.map(s => s[1]), 0, gl.UNSIGNED_INT, spans.map(s => s[0] * 4), 0, spans.map(s => s[3]), 0, spans.length)
    else spans.forEach(([at, count, , many], i) => { gl.uniform1i(prog.at('uPiece'), i); gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, at * 4, many) })
    gl.bindVertexArray(null) }
  const squares = (prog, u, fbo, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); prog.set({ ...u, uSize: [w, h] }); T.draw() }
  const screen = (prog, u, fbo, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); prog.set(u); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  const P = { floor: program(S.quad, S.floorDepth), stroke: program(S.strokeV, S.strokeF), still: program(S.quad, S.lightF('still')), light: program(S.tileV, S.lightF('live')), wet: program(S.quad, S.lightF('wet')), wetStill: program(S.quad, S.lightF('wet still')), shade: program(S.quad, S.shadeF), calm: program(S.quad, S.calmF), seen: program(S.quad, S.skySeenF), caps: program(S.quad, S.capsF), glow: program(S.quad, S.glowF), steam: program(S.steamV, S.steamF), water: program(S.steamV, S.waterF), paint: program(S.tileV, S.paintF), show: program(S.quad, S.showF), ground: program(S.quad, S.groundF), streak: program(S.quad, S.streakF), ease: program(S.quad, S.easeF), rain: program(S.rainV, S.rainF), snow: program(S.snowV, S.snowfallF), shrink: program(S.quad, S.shrinkF), cast: program(S.castV, S.castF), folk: program(pieces(folkV), folkF), folkCast: program(pieces(folkCastV), S.castF), thing: program(pieces(thingV), thingF), thingCast: program(pieces(thingCastV), S.castF), clean: program(S.tileV, S.cleanF) }

  const [mainC, mainF, grain, wetC, wetF, mainD, wetD, shape, folkBytes, thingBytes, kinds, folkBook, thingBook] = await wanted.catch(e => { release(); throw e }); if (signal.aborted) { release(); signal.throwIfAborted() }
  // ---- the empty place
  const deep = (bytes, w, h) => { // undo bake.js: each depth was stored as its miss from a straight line
    const n = w * h, lo = bytes.subarray(n, 2 * n), out = new Uint16Array(n)
    for (let y = 0, q = 0; y < h; y++) { let a = y ? out[q - w] : 0, b = 0; for (let x = 0; x < w; x++, q++) { const r = bytes[q] << 8 | lo[q], d = (r >>> 1) ^ -(r & 1), v = ((x > 1 ? 2 * a - b : a) + d) & 65535; b = a; a = v; out[q] = v } }
    return { inv: out, code: bytes.subarray(2 * n, 3 * n) }
  }
  const flatOf = (c, f, d, w, h) => { const { inv, code } = deep(d, w, h); const o = { uColour: texture(w, h, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, c), uFacing: texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, f), uInv: texture(w, h, gl.R16UI, gl.RED_INTEGER, gl.UNSIGNED_SHORT, inv), uCode: texture(w, h, gl.R8UI, gl.RED_INTEGER, gl.UNSIGNED_BYTE, code) }; c.close(); f.close(); return o }
  // which parts are road and pavement, at a sixteenth of the detail, in units of the 1600 x 900 picture
  const paved = new Uint8Array(600 * 338); for (let y = 0; y < 338; y++) for (let x = 0; x < 600; x++) { const c = mainD[2 * 2400 * 1350 + Math.min(1349, y * 4 + 1) * 2400 + x * 4 + 1]; paved[y * 600 + x] = c === 10 || c === 11 ? 1 : 0 }
  const isGround = (x, y) => x >= 0 && y >= 0 && x < 1600 && y < 900 && paved[Math.floor(y * .375) * 600 + Math.floor(x * .375)] === 1
  let RES = SIZES[0], FULL = [2400, 1350], main = flatOf(mainC, mainF, mainD, ...FULL), wet = flatOf(wetC, wetF, wetD, FULL[0] >> 1, FULL[1] >> 1); const first = { main, wet }
  const smaller = (from, by, w, h) => { const o = { uColour: texture(w, h, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE), uFacing: texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE), uInv: texture(w, h, gl.R16UI, gl.RED_INTEGER, gl.UNSIGNED_SHORT), uCode: texture(w, h, gl.R8UI, gl.RED_INTEGER, gl.UNSIGNED_BYTE) }, f = target([o.uColour, o.uFacing, o.uInv, o.uCode]); screen(P.shrink, { ...from, uBy: by }, f, w, h); gl.deleteFramebuffer(f); made.fbo.splice(made.fbo.indexOf(f), 1); return o }
  let step = 0
  function resizePicture(k) { // everything drawn from now on is SIZES[k] to the unit
    if (step) for (const s of [main, wet]) for (const t of [s.uColour, s.uFacing, s.uInv, s.uCode]) drop(t)
    step = k; RES = SIZES[k]; FULL = [1600 * RES, 900 * RES]; const by = SIZES[0] / RES; ({ main, wet } = k ? { main: smaller(first.main, by, ...FULL), wet: smaller(first.wet, by, FULL[0] >> 1, FULL[1] >> 1) } : first) }
  // Has the machine been keeping up? Two bad spells running and the picture gets smaller, once; again only if that helped. It never grows back, so it can never flicker.
  const pace = { last: 0, from: 0, gaps: [], bad: 0, was: 0, stuck: false }
  function keepUp() {
    const now = performance.now(), gap = now - pace.last; pace.last = now; if (gap > 400 || gap < 4 || pace.stuck || step === SIZES.length - 1) { pace.gaps = []; pace.bad = 0; pace.from = now; return }
    pace.gaps.push(gap); if (now - pace.from < WATCH) return
    const g = pace.gaps.sort((a, b) => a - b), middle = g[g.length >> 1], late = g[Math.floor(g.length * .4)] > LATE; pace.gaps = []; pace.from = now; pace.bad = late ? pace.bad + 1 : 0
    if (pace.bad < 2) return
    if (pace.was && middle > pace.was * .88) { pace.stuck = true; return } // a smaller picture did not help, so it is not the picture's fault
    pace.was = middle; pace.bad = 0; resizePicture(step + 1); layout(...window_); pace.last = performance.now() }
  let window_ = null
  const uGrain = texture(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, grain); grain.close()
  const uNoise = texture(256, 256, gl.RG16F, gl.RG, gl.FLOAT, noiseTable(), gl.LINEAR, gl.REPEAT), uBristle = texture(512, 64, gl.R8, gl.RED, gl.UNSIGNED_BYTE, bristles(), gl.LINEAR, gl.REPEAT)
  const kindData = new Uint8Array(256 * 4); kinds.forEach(([size, fine], i) => kindData.set([size * 127, fine * 255, 0, 255], i * 4)); const uKinds = texture(256, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, kindData)
  const matterData = new Float32Array(128 * 2 * 4), uMatter = texture(128, 4, gl.RGBA16F, gl.RGBA, gl.FLOAT, null), goneData = new Float32Array(128 * 2 * 4) // what things are made of; and below that, how far each person has walked since the sun's shadows were drawn, near and far
  const solid = (() => { const [n, m] = new Uint32Array(shape.buffer, 0, 2), at = 8 + (n * 3 + (n * 3 & 1)) * 2, v = gl.createVertexArray(), b = gl.createBuffer(), i = gl.createBuffer(); made.vao.push(v); made.buf.push(b, i); gl.bindVertexArray(v)
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, shape.subarray(8, 8 + n * 6), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 6, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, shape.subarray(at, at + m * 4), gl.STATIC_DRAW); gl.bindVertexArray(null); return { v, m } })()

  const T = tiler(gl, made, texture), air_ = airs(gl, made, program), folk = troupe(gl, made, folkBytes, folkBook, together), kit = cupboard(gl, made, thingBytes, thingBook, texture, together), uTile = texture(512, 512, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, strokes(), gl.NEAREST, gl.REPEAT)

  // ---- shadow maps: the empty place is drawn when a light moves, the people over it every frame
  const shadows = (size, layers) => { const t = texture(size, size, gl.DEPTH_COMPONENT24, 0, 0, null, gl.LINEAR, gl.CLAMP_TO_EDGE, layers * 2); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); const f = Array.from({ length: layers * 2 }, (_, i) => target([], t, i)); return { t, still: f.slice(0, layers), live: f.slice(layers) } }
  const sunMaps = shadows(SUN, 2), lampMaps = shadows(LAMP, LAMPS.maps.length)
  const cast = (fbo, size, uM, uPersp) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, size, size); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.clear(gl.DEPTH_BUFFER_BIT); P.cast.set({ uM, uPersp }); gl.bindVertexArray(solid.v); gl.drawElements(gl.TRIANGLES, solid.m, gl.UNSIGNED_INT, 0); gl.disable(gl.DEPTH_TEST) }
  const over = (fbo, size, uM, uPersp, by, near) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, size, size); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.clear(gl.DEPTH_BUFFER_BIT); folk.draw(P.folkCast, { uM, uPersp }, near, by === 'sun', 2); kit.draw(P.thingCast, { uM, uPersp }, by); gl.disable(gl.DEPTH_TEST) }
  const eye = (b, my) => { const w = b.a, h = b.b, r = b.uRes, A = 2 * 1800 * r / w, Bx = 2 * (800 * r - b.uOff[0]) / w - 1, C = -2 * 1800 * r / h, D = 2 * (478 * r - b.uOff[1]) / h - 1; return new Float32Array([A, 0, 0, 0, 0, C * my, 0, 0, Bx, D, 1, 1, Bx * 1.6, -C * 1.7 + D * 1.6, 1.6 - 1, 1.6]) }
  LAMPS.maps.forEach((m, i) => cast(lampMaps.still[i], LAMP, m.matrix, 1))

  let gone = false, R = null, motion = 'full', sunWas = null, lastAt = -Infinity, beat = 0, smoke = []; const stood = [new Map(), new Map()] // where everyone was when the sun's shadows were last drawn, near and far
  // ---- everything that depends on the size of the window
  function layout(cssW, cssH, dpr) {
    window_ = [cssW, cssH, dpr]
    let w = Math.max(1, Math.round(cssW * dpr)), h = Math.max(1, Math.round(cssH * dpr))
    const k = Math.max(w / 1600, h / 900), uw = Math.min(1600, w / k), uh = Math.min(900, h / k), [ux, uy] = framing(uw, uh)
    const off = [ux, uy].map(v => Math.round(v * RES / 2) * 2), size = [uw, uh].map((v, i) => Math.min(FULL[i] - off[i], Math.ceil(v * RES)))
    if (w >= size[0] && h >= size[1]) [w, h] = size // a window bigger than the painting: the browser scales it up, which costs nothing
    if (canvas.width !== w) canvas.width = w; if (canvas.height !== h) canvas.height = h
    if (R && R.w === w && R.h === h && R.step === step) return
    if (R) { for (const t of R.tex) drop(t); for (const f of R.fbo) { gl.deleteFramebuffer(f); made.fbo.splice(made.fbo.indexOf(f), 1) } }
    const t0 = made.tex.length, f0 = made.fbo.length
    const buffers = ([a, b], offset, res) => { const uDepth = texture(a, b, gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT), still = texture(a, b, gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT), uManColour = texture(a, b, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE), uManFacing = texture(a, b, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE), uManMark = texture(a, b, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE), uLit = texture(a, b, gl.R11F_G11F_B10F, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV, null, gl.LINEAR)
      return { a, b, uOff: offset, uRes: res, uDepth, uFloor: still, uManColour, uManFacing, uManMark, uLit, people: target([uManColour, uManFacing, uManMark], uDepth), still: target([], still), lit: target([uLit]) } }
    const A = buffers(size, off, RES), B = buffers(size.map(v => v >> 1), off.map(v => v >> 1), RES / 2)
    const hs = size.map(v => v >> 1), qs = size.map(v => v >> 2), shadeA = texture(...qs, gl.R8, gl.RED, gl.UNSIGNED_BYTE), shadeB = texture(...qs, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, null, gl.LINEAR), shadeStill = texture(...qs, gl.R8, gl.RED, gl.UNSIGNED_BYTE, null, gl.LINEAR), kept = texture(...size, gl.R11F_G11F_B10F, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV), none = texture(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)), seen = texture(...hs, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), g1 = texture(...qs, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR), g2 = texture(...qs, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR), halo = texture(...qs, gl.R11F_G11F_B10F, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV, null, gl.LINEAR), uCaps = texture(...FULL, gl.RG16F, gl.RG, gl.HALF_FLOAT), uStroke = texture(...size, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE), pic = texture(...size, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR)
    const ground = texture(...size, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), wetFrom = B.uOff.map(v => v * 1.5 / RES), long = [Math.ceil(B.a * 1.5 / RES), Math.max(1, Math.ceil(902 - wetFrom[1]))], [streak, fresh] = [0, 1].map(() => texture(...long, gl.R11F_G11F_B10F, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV, null, gl.LINEAR))
    const keptWet = texture(B.a, B.b, gl.R11F_G11F_B10F, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV); R = { keptWet, fKeptWet: target([keptWet]), none, step, w, h, size, off, A, B, ground, streak, fresh, long, wetFrom, fGround: target([ground]), fStreak: target([streak]), fFresh: target([fresh]), hs, qs, shadeA, shadeB, shadeStill, kept, fKept: target([kept]), fShadeStill: target([shadeStill]), seen, g1, g2, halo, fHalo: target([halo]), uCaps, uStroke, pic, fCaps: target([uCaps]), fShadeA: target([shadeA]), fShadeB: target([shadeB]), fSeen: target([seen]), fG1: target([g1]), fG2: target([g2]), fStroke: target([uStroke]), fPic: target([pic]) }
    R.tex = made.tex.slice(t0); R.fbo = made.fbo.slice(f0)
    // depth of the empty place
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.ALWAYS); for (const [b, s] of [[A, main], [B, wet]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, b.still); gl.clear(gl.DEPTH_BUFFER_BIT); screen(P.floor, { uInv: s.uInv, uOff: b.uOff }, b.still, b.a, b.b) } gl.disable(gl.DEPTH_TEST)
    screen(P.ground, { uFacing: main.uFacing, uCode: main.uCode, uFloor: A.uFloor, uNoise, uOff: off, uRes: RES }, R.fGround, ...size)
    // its brushwork: broad strokes first, then smaller ones only where there is something to say
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.fStroke); gl.viewport(0, 0, ...size); gl.clearColor(.5, .5, .5, .5); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindVertexArray(empty)
    for (const [i, [wide, long, gap, jit, need, by, err]] of [[40, 130, 20, .5, 0, 0, 0], [22, 76, 10.5, .4, 0, 1, 0], [12, 40, 6.6, .3, 0, 1, .05], [6.4, 22, 3.9, .22, .1, 0, .07], [3.6, 12, 2.4, .15, .15, 0, .1], [2.4, 7, 1.8, .1, .8, 0, .14]].entries()) {
      const uK = RES / SIZES[0], g = [Math.ceil(2400 / gap), Math.ceil(1350 / gap)]; P.stroke.set({ uK, uFull: FULL, ...main, uGrain, uKinds, uBristle, uOff: off, uRes: RES, uSize: size, uGrid: g, uBrush: [wide * uK, long * uK, gap * uK, jit], uRule: [need, by, err, i + 1], uSeed: i + 3 }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 14, g[0] * g[1])
    }
    // how much sky every corner sees: forty-eight looks from round the dome
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.fSeen); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const n = 48, dirs = Array.from({ length: n }, (_, i) => { const y = (i + .5) / n * .97 + .03, a = i * 2.39996, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r] }), all = dirs.reduce((s, d) => s + d[1], 0)
    for (const d of dirs) { const m = sunViews(d); for (let i = 0; i < 2; i++) cast(sunMaps.still[i], SUN, m.slice(i * 16, i * 16 + 16), 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); screen(P.seen, { ...main, uOff: off, uRes: RES, uSunMap: sunMaps.t, uSunM: m, uSun: d, uShareK: 1 / all }, R.fSeen, ...hs); gl.disable(gl.BLEND) }
    screen(P.caps, { ...main, uSkySeen: seen, uOff: off, uRes: RES }, R.fCaps, ...FULL)
    screen(P.shade, { uDepth: A.uFloor, uFloor: A.uFloor, uManFacing: none, uManMark: none, uOff: off, uRes: RES, uFacing: main.uFacing }, R.fShadeA, ...qs); screen(P.calm, { uShade: shadeA, uShadeStill: none }, R.fShadeStill, ...qs); screen(P.calm, { uShade: shadeA, uShadeStill: shadeStill }, R.fShadeB, ...qs)
    const row = y => Math.max(0, Math.min(qs[1], Math.round((y * RES - off[1]) / 4))); R.street = [0, row(290), qs[0], row(840) - row(290)] // people only ever change the shade in this band; above and below it stays as it is
    sunWas = null; keptFor = null; wetFor = false; lastAt = -Infinity; T.fit(size, off, RES, isGround)
  }

  // The empty place under the present light. It is kept between frames and redrawn a band at a time as the hour moves, or all at once when the light jumps.
  const BANDS = 16; let keptFor = null, band = 0, wetFor = false
  function keep(air, now, turn) { // turn: whether a band may be redrawn in this frame. Says whether everything was.
    const all = !keptFor || now.length !== keptFor.length || now.some((v, i) => Math.abs(v - keptFor[i]) > .02 * (Math.abs(keptFor[i]) + .1)); if (!all && (!turn || keptFor.settled >= BANDS && now.every((v, i) => v === keptFor[i]))) return false
    const [w, h] = R.size, y0 = all ? 0 : Math.floor(band * h / BANDS), y1 = all ? h : Math.floor((band + 1) * h / BANDS)
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, w, y1 - y0); screen(P.still, { ...main, ...air, uShade: R.shadeStill, uFloor: R.A.uFloor, uOff: R.A.uOff, uRes: RES }, R.fKept, w, h); gl.disable(gl.SCISSOR_TEST)
    if (air.uWet > .02) mirrored(air, all ? null : band)
    const same = keptFor && now.every((v, i) => v === keptFor[i]); band = all ? 0 : (band + 1) % BANDS; const settled = all ? BANDS : same ? keptFor.settled + 1 : 1; keptFor = now; keptFor.settled = settled; return all
  }

  // The same for the empty place upside down in the wet road. Only the people and things in it are lit afresh each time the reflection is drawn.
  function mirrored(air, band) { const { B } = R, top = Math.min(B.b - 2, Math.max(0, Math.floor(455 * RES / 1.5) - B.uOff[1])), h = B.b - top; if (!wetFor) band = null; wetFor = true
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, band === null ? top : top + Math.floor(band * h / BANDS), B.a, band === null ? h : Math.floor((band + 1) * h / BANDS) - Math.floor(band * h / BANDS)); screen(P.wetStill, { ...wet, ...air, uOff: B.uOff, uRes: B.uRes, uDepth: B.uFloor, uFloor: B.uFloor, uManColour: R.none, uManFacing: R.none, uManMark: R.none }, R.fKeptWet, B.a, B.b); gl.disable(gl.SCISSOR_TEST) }

  // What is drawn only every few frames gives way to the next drawing bit by bit. part: how much of what is left to go.
  function ease(from, to, size, top, part) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, top, size[0], size[1] - top); if (part < 1) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, part); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA) } screen(P.ease, { uFresh: from }, to, ...size); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST) }

  function draw(frame) {
    if (!R || signal.aborted) return
    keepUp()
    // While the picture runs, the small jobs take turns, and light and paint go only where something has changed. After any jump in time everything is done afresh.
    const running = frame.time > lastAt && frame.time - lastAt < 100, turn = (n, k) => !running || beat % n === k; lastAt = frame.time; beat = running ? beat + 1 : 0; if (!running) T.all()
    const { local } = frame, sky = frame.signals ?? {}, uWash = [sky.wash ? sky.wash.x : 999, sky.wash?.before ?? 0, motion === 'reduced' ? 0 : sky.rain ?? 0, local.ms / 1000 % 3600], gray = sky.gray ?? 0, H = hours(local, { gray, power: motion === 'reduced' ? sky.power?.calm : sky.power?.on, juke: jukebox(frame) }), wetness = sky.wet ?? 0, { A, B } = R; H.calm = motion === 'reduced'
    matter(matterData, H, local); gl.bindTexture(gl.TEXTURE_2D, uMatter); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, 2, gl.RGBA, gl.FLOAT, matterData)
    const uSunM = sunViews(H.dir), show = scene(frame, H, whoIsHere(frame)), L = lamps(H, show.small), raining = motion === 'reduced' ? 0 : sky.rain ?? 0, sunny = H.sunC[0] > .001; folk.dress(show.people); const things = show.things(show.people) // hands first, then what is in them
    T.people(show.people, wetness > .02 && turn(3, 0)); const rush = T.things(things.map(t => ({ t, box: kit.boxOf(t.thing) })), sunny ? H.dir : null); T.road(wetness > .02, turn(3, 0)); if (sky.wash) T.all()
    if (sunny && (!sunWas || Math.hypot(...H.dir.map((v, i) => v - sunWas[i])) > .0004)) { sunWas = H.dir; for (let i = 0; i < 2; i++) cast(sunMaps.still[i], SUN, uSunM.slice(i * 16, i * 16 + 16), 0) }
    const cold = Math.max(0, Math.min(1, (9 - (sky.warmth ?? 15)) / 14)), snowing = motion === 'reduced' ? 0 : sky.snow ?? 0, lie = Math.round((sky.lies ?? 0) * 200) / 200, blow = sky.wind ? -sky.wind.way * sky.wind.now : 0, secs = (frame.time - EPOCH) / 1000
    const air = { uSnow: lie, uCaps: R.uCaps, uMist: Math.round((cold * .75 + .25 * (sky.glass ?? 0)) * (1 - .6 * H.day) * 100) / 100, uFlurry: sky.snow ?? 0, uWash, uNoise, uMatter, ...L, uLampMap: lampMaps.t, uSunMap: sunMaps.t, uSunM, uSun: H.dir, uSunC: H.sunC, uSkyTop: H.top, uSkyLow: H.low, uGroundUp: [...H.ground, 0], uNight: [H.night, H.rake, 0, 0], uInside: H.inside + show.glim, uDay: H.day, uWet: wetness, uGlassK: 1, uFog: H.fog, uHaze: H.haze, uShade: R.shadeB, uSkySeen: R.seen }
    const jumped = keep(air, [...H.dir, ...H.sunC, ...H.top, ...H.low, ...H.ground, ...H.fog, H.day, H.night, H.inside + show.glim, H.haze, ...H.level, ...matterData.subarray((128 + 64) * 4), ...show.small.flatMap(l => [...l.c, l.moves ?? 0]), lie * 3, air.uMist], turn(6, 4)); if (jumped) T.all()
    // whatever moves in the air
    const heat = motion === 'reduced' ? 0 : Math.max(0, Math.min(1, ((sky.warmth ?? 0) - 24) / 8)) * H.day * (1 - gray)
    air_.puffs(secs, H, sky, show.people, show.cab); if (turn(3, 2)) { for (const q of smoke) T.ball(...q); smoke = []; air_.each((x, y, z, r) => { smoke.push([x, y, z, r]); T.ball(x, y, z, r) }); if (motion !== 'reduced') T.ball(-2.95, .77, 7.5, .8) }
    if (raining > .02 && turn(3, 0)) T.grounds(); if ((sky.glass ?? 0) > .02 && turn(3, 1)) T.box(...PANE); if (heat > .01 && turn(3, 1)) T.box(0, 340, 640, 640)
    // whose shadows are drawn again in this frame: the lamps together, those most out of date, and the sun's by turns
    const nearSun = sunny && (rush || turn(2, 1)), farSun = sunny && (rush || turn(6, 2)), lit = running && turn(2, 0) ? T.lamps() : []; if (nearSun) T.cast(LAMPS.maps.length, H.dir, true)
    T.seal(beat); T.choose(show.people, things); kit.lay(things)
    if (nearSun) over(sunMaps.live[0], SUN, uSunM.slice(0, 16), 0, 'sun'); if (farSun) over(sunMaps.live[1], SUN, uSunM.slice(16, 32), 0, 'sun')
    LAMPS.maps.forEach((m, i) => { if (!running || lit.includes(i)) over(lampMaps.live[i], LAMP, m.matrix, 1, i < 3 ? 'room' : 'lamp', r => Math.hypot(show.people[r].x - m.at[0], show.people[r].z - m.at[2]) < 4.6 && show.people[r].y < 5) })
    if (sunny) stood.forEach((was, m) => { const now = !running || (m ? farSun : nearSun); if (now) was.clear(); show.people.forEach(({ id, frame: q, joints: j }, i) => { if (i > 126) return; const at = [q.x, q.y + j.pel[1] * q.s, q.z], w = was.get(id), o = (m * 128 + i + 1) * 4; if (now) was.set(id, at); for (let k = 0; k < 3; k++) goneData[o + k] = now || !w ? 0 : at[k] - w[k] }) })
    if (sunny) gl.bindTexture(gl.TEXTURE_2D, uMatter), gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 2, 128, 2, gl.RGBA, gl.FLOAT, goneData)
    // The people and things, over the empty place's own depth, so that whoever is behind it is never painted.
    const people = b => { gl.enable(gl.DEPTH_TEST); if (b === A) { gl.depthFunc(gl.ALWAYS); squares(P.clean, { uFloor: A.uFloor }, A.people, A.a, A.b) }
      else { gl.bindFramebuffer(gl.FRAMEBUFFER, b.people); gl.viewport(0, 0, b.a, b.b); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, b.still); gl.blitFramebuffer(0, 0, b.a, b.b, 0, 0, b.a, b.b, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, b.a - 6, b.b) } // the reflection's last column is spread over the whole right end of the road, so nobody may walk through it
      gl.depthFunc(gl.LESS); const u = { uM: eye(b, b === B ? -.36 : 1), uNoise, uTile }; gl.enable(gl.CULL_FACE); gl.frontFace(b === B ? gl.CW : gl.CCW); folk.draw(P.folk, u, r => b === B ? show.people[r].wet && !show.people[r].off : !show.people[r].idle, true, b === B ? 2 : 0); gl.disable(gl.CULL_FACE); kit.draw(P.thing, u, b === B ? 'wet' : 'seen'); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST) }
    const view = b => ({ uOff: b.uOff, uRes: b.uRes, uDepth: b.uDepth, uFloor: b.uFloor, uManColour: b.uManColour, uManFacing: b.uManFacing, uManMark: b.uManMark })
    const high = Math.min(R.long[1] - 2, Math.max(0, Math.floor(455 - R.wetFrom[1]))) // only the lowest third of the reflection is ever read
    if (wetness <= .02) wetFor = false; else if (!wetFor) mirrored(air, null)
    if (wetness > .02 && turn(3, 0)) { people(B); const top = Math.min(B.b - 2, Math.max(0, Math.floor(455 * RES / 1.5) - B.uOff[1])); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, top, B.a, B.b - top); screen(P.wet, { ...wet, ...air, ...view(B), uStill: R.keptWet }, B.lit, B.a, B.b); gl.scissor(0, high, R.long[0], R.long[1] - high); screen(P.streak, { uWetLit: B.uLit, uCode: main.uCode, uWetBox: [...B.uOff, B.a, B.b], uWetFrom: R.wetFrom, uFullRes: RES }, R.fFresh, ...R.long); gl.disable(gl.SCISSOR_TEST) }
    if (wetness > .02) ease(R.fresh, R.fStreak, R.long, high, running ? 1 / (3 - beat % 3) : 1) // over three frames: a third of the way, half of what is left, and all of it
    people(A)
    if (turn(6, 1)) { gl.enable(gl.SCISSOR_TEST); gl.scissor(...R.street); screen(P.shade, { ...view(A), uFacing: main.uFacing }, R.fShadeA, ...R.qs); screen(P.calm, { uShade: R.shadeA, uShadeStill: R.shadeStill }, R.fShadeB, ...R.qs); gl.disable(gl.SCISSOR_TEST) }
    squares(P.light, { ...main, ...air, ...view(A), uStill: R.kept, uGround: R.ground, uStreak: R.streak, uWetFrom: R.wetFrom }, A.lit, A.a, A.b)
    if (motion !== 'reduced') { const z = 7.5 + 1.6, puff = .75 + .25 * Math.sin(local.ms / 7300) * Math.sin(local.ms / 3100); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindFramebuffer(gl.FRAMEBUFFER, A.lit); gl.viewport(0, 0, A.a, A.b)
      P.steam.set({ uDue: T.uDue, uNoise, uOff: A.uOff, uRes: RES, uSize: R.size, uAt: [-2.95, .02, 7.5], uTall: 1.5, uBroad: .8, uDepth: A.uDepth, uAir: [local.ms / 1000, puff * (.8 - .45 * H.day) * (1 + .5 * cold), .1 + .6 * blow, 1 - .5 / z], uTint: [.5, .47, .36].map((v, i) => v * H.inside * H.night + H.low[i] * H.day * .9 + H.sunC[i] * .12) }); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND) }
    { const box = { uDue: T.uDue, uOff: A.uOff, uRes: RES, uSize: R.size, uDepth: A.uDepth, uNoise, uFlip: 1 }; gl.bindFramebuffer(gl.FRAMEBUFFER, A.lit); gl.viewport(0, 0, A.a, A.b); air_.drawPuffs(box) }
    if (sky.wash) { const tall = 1.0, at = Dw(sky.wash.x - 1.3, .0, 3.3), z = at[2] + 1.6; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindFramebuffer(gl.FRAMEBUFFER, A.lit); gl.viewport(0, 0, A.a, A.b)
      P.water.set({ uDue: T.uDue, uNoise, uOff: A.uOff, uRes: RES, uSize: R.size, uAt: at, uTall: tall, uBroad: 2.6 / tall, uDepth: A.uDepth, uAir: [local.ms / 1000 % 3600, 0, 0, 1 - .5 / z], uTint: [.6, .6, .47] }); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND) }
    if (turn(6, 4) || jumped) { const lit = { uColour: main.uColour, uCode: main.uCode, uMatter, uManColour: A.uManColour, uManMark: A.uManMark, uOff: A.uOff }; screen(P.glow, { ...lit, uLit: A.uLit, uStep: [0, 0], uFirst: 1 }, R.fG1, ...R.qs); for (const s of [.75, 1.8].map(v => v * RES / SIZES[0])) { screen(P.glow, { ...lit, uLit: R.g1, uStep: [s, 0], uFirst: 0 }, R.fG2, ...R.qs); screen(P.glow, { ...lit, uLit: R.g2, uStep: [0, s], uFirst: 0 }, R.fG1, ...R.qs) } }
    ease(R.g1, R.fHalo, R.qs, 0, !running || jumped ? 1 : 1 / (6 - (beat + 2) % 6)) // the halo round a lamp grows and goes over the six frames, when somebody walks across it
    const uGrade = [1.35, .26 - .1 * H.day, .32, H.night], uAirs = [snowing, -.1 - .55 * blow, drift(secs), heat]
    squares(P.paint, { uTile, uWash, uGlassWet: sky.glass ?? 0, uDepth: A.uDepth, uWet: wetness, uCode: main.uCode, uNoise, uLit: A.uLit, uStroke: R.uStroke, uManMark: A.uManMark, uManFacing: A.uManFacing, uManColour: A.uManColour, uGlow: R.halo, uOff: A.uOff, uRes: RES, uGrade, uCaps: R.uCaps, uSnow: lie, uAirs }, R.fPic, ...R.size)
    const front = { uPic: R.pic, uScale: [1 / R.w, 1 / R.h], uDepth: A.uDepth, uGlow: R.halo, uOff: A.uOff, uRes: RES, uSize: R.size, uWash, uAirs, uGrade }; screen(P.show, front, null, R.w, R.h)
    for (const [prog, grid, on] of [[P.rain, S.DROPS, uWash[2] > .01], [P.snow, S.FLAKES, snowing > .01]]) if (on) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); prog.set(front); gl.bindVertexArray(empty); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, grid.reduce((n, g) => n + g[0] * g[1], 0)); gl.disable(gl.BLEND) }
    air_.leaves(secs, H, sky, motion === 'reduced'); air_.drawLeaves({ uDepth: A.uDepth, uNoise, uOff: A.uOff, uRes: RES, uSize: R.size, uFlip: -1, uFit: [R.size[0] / R.w, R.size[1] / R.h], uGrade })
  }
  return {
    resize({ widthCss, heightCss, dpr }, o = {}) { if (gone) return; motion = o.motion ?? 'full'; layout(widthCss, heightCss, dpr) },
    draw, get size() { return R && R.size },
    dispose() { if (gone) return; gone = true; R = null; main = wet = first.main = first.wet = null; release() }
  }
}
