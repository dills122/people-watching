// Puts the painting together, live. The town is painted once in plain light; sun, shadow, lamps, weather and people are laid on here.
import { lightAt } from './light.js'
import { CAM, FL, FOUNTAIN, HZ, pr, solids, stallSolids } from './place.js'
import * as GLSL from './shaders.js'
import { cast, lamps, things, weather } from './world.js'

const UNIT = 22, MAXQ = 4096, STRIDE = 24 // floats per sprite: 16 + 8 whole numbers for colours
const SIDES = [18, 52, 90, -38, -90]
const pack = c => (parseInt(c.slice(1), 16)) >>> 0
// Which painted side shows someone heading `face` degrees (0 to our right, 90 towards us), and whether to mirror it.
export function sideOf(face) { let a = ((face % 360) + 540) % 360 - 180, flip = 1; if (Math.abs(a) > 90) { a = (a > 0 ? 180 : -180) - a; flip = -1 } let best = 0; for (let i = 1; i < 5; i++) if (Math.abs(SIDES[i] - a) < Math.abs(SIDES[best] - a)) best = i; return [best, flip] }

export async function mount(canvas, signal, { asset }) {
  const get = async name => { const r = await fetch(asset(name), { signal }); if (!r.ok) throw new Error('Missing ' + name); return r }
  const pic = async (name, premultiply) => createImageBitmap(await (await get(name)).blob(), { premultiplyAlpha: premultiply ? 'premultiply' : 'none', colorSpaceConversion: 'none' }), json = async name => (await get(name)).json()
  const [land, marks, p0, p1, p2, thing, finish, sky, landJ, peopleJ, thingsJ] = await Promise.all([pic('land.webp'), pic('marks.webp'), pic('people-0.webp'), pic('people-1.webp'), pic('people-2.webp'), pic('things.webp', true), pic('finish.webp'), pic('sky.webp'), json('land.json'), json('people.json'), json('things.json')])
  signal.throwIfAborted()
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' })
  if (!gl) throw new Error('This painting needs WebGL 2')
  gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear')
  const trash = { textures: [], buffers: [], programs: [], frames: [], arrays: [], renders: [] }
  // ---- small helpers
  const program = ([vs, fs], names) => {
    const p = gl.createProgram(); trash.programs.push(p)
    for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); p.shaders = [...(p.shaders ?? []), s]; gl.deleteShader(s) }
    names?.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p)
    return { p, at: {} }
  }
  const check = q => { if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(q.p.shaders.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(q.p)); const n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(q.p, i); q.at[u.name.replace('[0]', '')] = { l: gl.getUniformLocation(q.p, u.name), t: u.type, n: u.size } } }
  const texture = (o = {}) => { const t = gl.createTexture(); trash.textures.push(t); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.min ?? gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, o.mag ?? gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.wrap ?? gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.wrap ?? gl.CLAMP_TO_EDGE); return t }
  const image = (bmp, { mips, format = gl.RGBA8, wrap } = {}) => { const t = texture({ min: mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, wrap }); gl.texStorage2D(gl.TEXTURE_2D, mips ? mips : 1, format, bmp.width, bmp.height); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, format === gl.R8 ? gl.RED : format === gl.RGB8 ? gl.RGB : gl.RGBA, gl.UNSIGNED_BYTE, bmp); if (mips) gl.generateMipmap(gl.TEXTURE_2D); bmp.close(); return t }
  const target = (w, h, format, depth) => { const t = texture(); gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h); const f = gl.createFramebuffer(); trash.frames.push(f); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let r = null; if (depth) { r = gl.createRenderbuffer(); trash.renders.push(r); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r) } return { t, f, r, w, h } }
  const vao = (buffer, fields, stride, divisor, a = gl.createVertexArray(), at = 0) => { if (!trash.arrays.includes(a)) trash.arrays.push(a); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); fields.forEach(([n, whole], i) => { if (n > 0) { gl.enableVertexAttribArray(i); whole ? gl.vertexAttribIPointer(i, n, gl.UNSIGNED_INT, stride, at) : gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, at); if (divisor) gl.vertexAttribDivisor(i, 1) } at += Math.abs(n) * 4 }); return a }
  const store = (data, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); trash.buffers.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b }
  const P = { shape: program(GLSL.SHAPE, ['aP', 'aN']), depth: program(GLSL.DEPTH, ['aP']), reach: program(GLSL.REACH), pool: program(GLSL.POOL), cast: program(GLSL.CAST, ['aA', 'aR', 'aO', 'aF', 'aC', 'aD']), touch: program(GLSL.TOUCH, ['aA']), lie: program(GLSL.LIE), town: program(GLSL.TOWNS), sprite: program(GLSL.SPRITES, ['aA', 'aR', 'aO', 'aF', 'aC', 'aD']), soft: program(GLSL.SOFT, ['aA', 'aB', 'aC']), varnish: program(GLSL.VARNISH) }
  Object.values(P).forEach(check)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
  const T = { uLand: image(land, { mips: 3, format: gl.RGB8 }), uMarks: image(marks, { format: gl.RGB8 }), uP0: image(p0, { mips: 3, format: gl.RGB8 }), uP1: image(p1, { mips: 3, format: gl.RGB8 }), uP2: image(p2, { mips: 3, format: gl.RGB8 }), uThing: image(thing, { mips: 4 }), uFinish: image(finish, { mips: 2, format: gl.R8 }), uClouds: image(sky, { mips: 4, format: gl.RGB8, wrap: gl.REPEAT }) }
  const shape = target(1600, 900, gl.RGBA16F, true), reach = target(1600, 900, gl.R8), figures = target(1600, 900, gl.RG8), pool = target(800, 450, gl.RGBA16F), ground = target(1600, 900, gl.RGBA16F)
  T.uShape = shape.t; T.uReachT = reach.t; T.uCast = figures.t; T.uPool = pool.t; T.uGround = ground.t
  const S = 2048, shadowT = texture(); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, S, S); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); const shadowF = gl.createFramebuffer(); trash.frames.push(shadowF); gl.bindFramebuffer(gl.FRAMEBUFFER, shadowF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowT, 0); gl.drawBuffers([gl.NONE]); T.uShadow = shadowT
  const town = solids(), seenV = vao(store(town.seen), [[3], [3], [-1]], 28), castV = vao(store(town.casts), [[3], [-4]], 28), stallB = store(new Float32Array(1), gl.DYNAMIC_DRAW), stallV = vao(stallB, [[3], [-4]], 28), empty = gl.createVertexArray(); trash.arrays.push(empty)
  const sprites = new Float32Array(MAXQ * STRIDE), whole = new Uint32Array(sprites.buffer), spriteB = store(sprites.byteLength, gl.DYNAMIC_DRAW), SPRITE = [[4], [4], [4], [4], [4, 1], [4, 1]], spriteV = vao(spriteB, SPRITE, STRIDE * 4, 1), standV = vao(spriteB, SPRITE, STRIDE * 4, 1)
  const touches = new Float32Array(1200 * 4), touchB = store(touches.byteLength, gl.DYNAMIC_DRAW), touchV = vao(touchB, [[4]], 16, 1), softs = new Float32Array(1600 * 10), softB = store(softs.byteLength, gl.DYNAMIC_DRAW), softV = vao(softB, [[4], [4], [2]], 40, 1)
  // ---- every uniform the shaders share, by name
  const U = { uPeople: peopleJ.size, uThings: thingsJ.size, uLit: new Float32Array(48), uLamp: new Float32Array(160), uLampC: new Float32Array(160), uLamps: 0, uOwn: 0 }
  const use = q => { gl.useProgram(q.p); let unit = 0; for (const [name, { l, t, n }] of Object.entries(q.at)) { const v = U[name]
    if (t === gl.SAMPLER_2D || t === gl.SAMPLER_2D_SHADOW) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, T[name]); gl.uniform1i(l, unit++) }
    else if (t === gl.FLOAT) n > 1 ? gl.uniform1fv(l, v) : gl.uniform1f(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v); else if (t === gl.INT) gl.uniform1i(l, v); else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v) } }
  const into = f => { gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, f.w, f.h) }, plain = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  // The shape of the place never changes.
  U.uView = [1 / 800, -1 / 450, -1, 1]; U.uOwn = 1; into(shape); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); use(P.shape); gl.bindVertexArray(seenV); gl.drawArrays(gl.TRIANGLES, 0, town.seen.length / 7); U.uOwn = 0; into(ground); gl.disable(gl.DEPTH_TEST); use(P.lie); plain()
  let standAt = 0, scene = null, back = [1600, 900, 0, 0], calm = false, lit = '', stallKey = '', stallN = 0, W = 0, H = 0

  // ---- shadows of the houses, only when the sun has moved
  function sunlight(L, stalls, bare) {
    const key = L.dir.map(v => v.toFixed(3)).join() + stalls.join() + bare; if (key === lit) return; lit = key
    if (stalls.join() !== stallKey) { stallKey = stalls.join(); const d = stallSolids(stalls); stallN = d.length / 7; gl.bindBuffer(gl.ARRAY_BUFFER, stallB); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW) }
    const f = L.dir, r = norm(cross([0, 1, 0], f)), u = cross(f, r), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
    for (const x of [-32, 44]) for (const y of [0, 24]) for (const z of [16, 98]) [r, u, f].forEach((a, i) => { const v = a[0] * x + a[1] * y + a[2] * z; lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v) }); hi[2] += 60; lo[2] -= 10
    const s = [r, u, f].map((_, i) => 2 / (hi[i] - lo[i])); s[2] = -s[2]; const o = [r, u, f].map((_, i) => i < 2 ? -1 - lo[i] * s[i] : -1 - hi[2] * s[2])
    U.uSunM = new Float32Array([r[0] * s[0], u[0] * s[1], f[0] * s[2], 0, r[1] * s[0], u[1] * s[1], f[1] * s[2], 0, r[2] * s[0], u[2] * s[1], f[2] * s[2], 0, o[0], o[1], o[2], 1])
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowF); gl.viewport(0, 0, S, S); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); use(P.depth)
    gl.bindVertexArray(castV); gl.drawArrays(gl.TRIANGLES, 0, bare ? town.leafless : town.casts.length / 7); if (stallN) { gl.bindVertexArray(stallV); gl.drawArrays(gl.TRIANGLES, 0, stallN) } gl.disable(gl.POLYGON_OFFSET_FILL)
    into(reach); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); use(P.reach); plain()
  }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }

  // ---- sprites
  let n = 0, tn = 0, sn = 0
  const NONE = [0, 0, 0, 0, 0, 0]
  function quad(c, x, y, s, rot, Z, mode, flip, ground, wide, shade, cols = NONE) {
    if (n >= MAXQ) return; const i = n++ * STRIDE; sprites[i] = x; sprites[i + 1] = y; sprites[i + 2] = s; sprites[i + 3] = rot; sprites[i + 4] = c[0]; sprites[i + 5] = c[1]; sprites[i + 6] = c[2]; sprites[i + 7] = c[3]; sprites[i + 8] = c[4]; sprites[i + 9] = c[5]; sprites[i + 10] = Z; sprites[i + 11] = mode; sprites[i + 12] = flip; sprites[i + 13] = ground; sprites[i + 14] = wide; sprites[i + 15] = shade
    for (let k = 0; k < 6; k++) whole[i + 16 + k] = cols[k]
  }
  const touch = (x, y, rx, ry) => { if (tn < 1200) { const i = tn++ * 4; touches[i] = x; touches[i + 1] = y; touches[i + 2] = rx; touches[i + 3] = ry } }
  // hard: 0 is a glow added to what is there; from there up to 1 the edge gets crisper.
  const soft = (x, y, rx, ry, Z, c, a, hard = 0.3) => { if (sn < 1600) { const i = sn++ * 10; softs[i] = x; softs[i + 1] = y; softs[i + 2] = rx; softs[i + 3] = ry; softs[i + 4] = c[0]; softs[i + 5] = c[1]; softs[i + 6] = c[2]; softs[i + 7] = a; softs[i + 8] = Z; softs[i + 9] = hard } }
  const looks = new Map(), paint = look => { let c = looks.get(look); if (!c) looks.set(look, c = look.map(pack)); return c }
  function person(p) {
    const Z = p.y, m = FL / Z, k = p.size ?? 1, s = m * 0.25 / UNIT * k, [x, y0] = pr(p.x, 0, Z), up = p.up ?? 0, y = y0 - up * m, e = peopleJ.index[p.pose]; if (!e) throw new Error('No pose ' + p.pose)
    let [v, flip] = sideOf(p.face); if (e.v[v] < 0) v = [0, 0, 1, 0, 3][v]; if (e.v[v] < 0) v = 0
    const f = e.cyc ? Math.floor((((p.phase ?? 0) % 1) + 1) % 1 * e.n) : Math.round((p.phase ?? 0) * (e.n - 1)), c = peopleJ.cells[e.v[v] + f], w = p.wide ?? 1, U1 = UNIT * s
    const [hv, hf] = p.look !== undefined ? sideOf(p.look) : [v, flip], hk = p.head ?? 1, hx = x + c[6] * U1 * flip * w, hy = y + c[7] * U1, away = v > 2
    if (!p.nocast) touch(x, y, m * 0.42 * k, m * 0.42 * k * CAM / Z * 1.1)
    const props = (p.props ?? []), hang = q => { const g = peopleJ.index['prop.' + q.n + (q.n === 'cape' && away ? 'back' : '')]; if (!g) throw new Error('No prop ' + q.n); const spot = q.at === 'R' ? [c[9], c[10]] : q.at === 'L' ? [c[11], c[12]] : q.at === 'crown' ? [c[6], c[7] - 1.3 * hk] : q.at === 'neck' ? [c[6], c[7]] : [0, q.y ?? 0], px = x + (spot[0] + (q.dx ?? 0)) * U1 * flip * w, py = y + (spot[1] + (q.dy ?? 0)) * U1; quad(peopleJ.cells[g.v[0]], px, py, s * (q.k ?? 1), (q.rot ?? 0) * flip, Z, 1, flip, up + (y - py) / m, 1, 1, paint(q.c)) }
    const behind = q => q.side === 'mid' ? false : q.side === 'back' ? !away : away
    for (const q of props) if (behind(q)) hang(q)
    quad(c, x, y, s, 0, Z, 1, flip, up, w, 1, paint(p.cols))
    if (p.hat) { const h = peopleJ.index['head.' + p.hat]; if (!h) throw new Error('No head ' + p.hat); quad(peopleJ.cells[h.v[hv]], hx, hy, s * hk, (c[8] + (p.nod ?? 0)) * flip, Z, 1, hf, up + (y - hy) / m, 1, 1, paint(p.hcols)) }
    for (const q of props) if (!behind(q)) hang(q)
  }
  // Part of a painted piece: grown up from its foot (grow 0..1) or unrolled from the left (wipe 0..1).
  const part = (c, q) => { const g = q.grow ?? 1, w = q.wipe ?? 1; if (g >= 1 && w >= 1) return c; const h = c[3] * g, y = c[3] - h, W = c[2] * w; return c.length > 7 ? [c[0], c[1] + y, W, h, c[4], c[5] + y / 2, c[6], c[7]] : [c[0], c[1] + y, W, h, c[4], c[5] - y, c[6]] }
  const looseThing = (q) => { let c = thingsJ.things[q.n]; if (!c) throw new Error('No thing ' + q.n); if (q.tall !== undefined && c.length < 8) return sailThing(q, c); if (c.length > 7) return q.whole ? movedThing(q, c) : fixedThing(q); c = part(c, q); let x, y, s, Z; if (q.px !== undefined) { x = q.px; y = q.py; s = q.s; Z = q.Z } else { [x, y] = pr(q.x, q.up ?? 0, q.y); Z = q.y; s = FL / Z / 160 * (q.size ?? 1); if (q.shade !== 0) touch(x, pr(q.x, 0, q.y)[1], FL / Z * (q.foot ?? 0.7), FL / Z * (q.foot ?? 0.7) * CAM / Z * 0.9) } if (q.squat < 1) return quad(c, x, y, s * q.squat, q.rot ?? 0, Z, 0, 1, q.up ?? 0, 1 / q.squat, 1); quad(c, x, y, s, q.rot ?? 0, Z, q.fade < 1 ? 0.02 + 0.4 * Math.max(0, q.fade) : 0, q.flip ?? 1, q.up ?? 0, 1, q.shade ?? 1) }
  // Something painted for one spot, standing somewhere else for now.
  // A sail over a table is let down from its upper edge.
  const sailThing = (q, c) => { const [x, y] = pr(q.x, 0, q.y), s = FL / q.y / 160 * (q.size ?? 1), v = Math.max(0.02, q.tall); quad(c, x, y - c[5] * s * (1 - v), s * v, 0, q.y, 0, 1, 0, 1 / v, 1) }
  const movedThing = (q, c) => { const Z0 = FL * CAM / (c[7] - HZ), k = Z0 / q.y, [X, Y] = pr(q.x, q.up ?? 0, q.y), foot = q.mid ?? c[4] + c[2] / 4, m = FL / q.y; if (q.shade !== 0) touch(X, pr(q.x, 0, q.y)[1], m * (q.foot ?? 1), m * (q.foot ?? 1) * CAM / q.y * 0.7); quad([c[0], c[1], c[2], c[3], (foot - c[4]) * 2, (c[7] - c[5]) * 2], X, Y, 0.5 * k, q.rot ?? 0, q.y, 0, q.flip ?? 1, q.up ?? 0, 1, 1) }
  // tall: squeezed or drawn out from its upper edge, as an awning is.
  const fixedThing = q => { const c = part(thingsJ.things[q.n], q), y1 = c[7], flat = q.flat, Z = flat ? 80 : q.Z ?? FL * CAM / (y1 - HZ), m = FL / Z, v = q.tall ?? 1; quad([c[0], c[1], c[2], c[3], 0, 0], c[4] + (q.dx ?? 0), c[5] + (q.dy ?? 0), 0.5 * v, q.rot ?? 0, Z, (flat || q.lies ? 2 + (q.fade < 1 ? 0.4 * (1 - Math.max(0, q.fade)) : 0) : q.fade < 1 ? 0.02 + 0.4 * Math.max(0, q.fade) : 0), 1, flat || q.lies ? 0 : (y1 - c[5]) / m, 1 / v, q.shade ?? 0) }

  // Which step of an animal's walk to show follows from how far it has come, like everybody's.
  const step = (p, metres, k) => Math.floor((((p.walked ?? 0) / metres + (p.gait ?? 0)) % 1 + 1) % 1 * k)
  function creature(p) {
    const right = Math.cos(p.face * Math.PI / 180) >= 0 ? 1 : -1, still = p.trot === undefined ? p.still || !p.walking : !p.trot, b = p.beast, o = { x: p.x, y: p.y, flip: right, size: p.size ?? 1, foot: 0.4, up: p.up ?? 0 }, all = thingsJ.things
    if (b === 'cart') { // the far wheel, the cart, the near wheel; both turn by as much ground as they cover
      const flip = Math.cos(p.track * Math.PI / 180) > 0.1 ? -1 : 1, X = p.x + 0.3 * flip, c = all.cart, mid = c[4] + c[2] / 4, k = FL * CAM / (c[7] - HZ) / p.y, [px, py] = pr(X, 0, p.y), wheel = (x, y, r) => quad(all.spokes, px + (x - mid) * k * flip, py + (y - c[7]) * k, r * k / 80, -flip * (p.walked ?? 0) / (r / 21.97), p.y, 0, flip, (c[7] - y) * k * p.y / FL, 1, 1)
      wheel(1398.1, 390.2, 10.4); looseThing({ n: p.load && p.load !== 'sacks' ? 'cart.' + p.load : 'cart', whole: 1, mid, x: X, y: p.y, flip, foot: 1.5 }); return wheel(1436.5, 392.7, 13.4) }
    if (b === 'handcart') { looseThing({ ...o, n: b, flip: -right, foot: 0.8 }); const [px, py] = pr(p.x, 0, p.y), m = FL / p.y; return quad(all.spokes, px - right * 0.1 * m, py - 0.28 * m, m * 0.28 / 80, right * (p.walked ?? 0) / 0.28, p.y, 0, right, 0.28, 1, 1) }
    if (b === 'grind') { looseThing({ ...o, n: b, foot: 0.8 }); const [px, py] = pr(p.x, 0, p.y), m = FL / p.y; return quad(all.spokes, px + right * 0.42 * m, py - 0.2 * m, m * 0.2 / 80, right * (p.walked ?? 0) / 0.2, p.y - 0.005, 0, right, 0.2, 1, 1) }
    if (b === 'bier') return looseThing({ ...o, n: b, up: 1.34, foot: 0.9 })
    if (b.startsWith('horse')) return looseThing({ ...o, n: still && all[b + '.stand'] ? b + '.stand' : `${b}.${step(p, 1.13, 8)}`, foot: 1.1 })
    if (b.startsWith('dog')) return looseThing({ ...o, n: still ? b : `${b}.run.${step(p, 1.5, 4)}` })
    if (b === 'goose') return looseThing({ ...o, n: still ? (p.peck ? 'goose.down' : 'goose.up') : 'goose.walk.' + step(p, 0.29, 6), foot: 0.3 })
    if (b === 'cat') return looseThing({ ...o, n: still ? ((p.x * 7 | 0) % 2 ? 'puss.sit' : 'puss.wash') : 'puss.' + step(p, 0.33, 6), foot: 0.25 })
    const cow = b.startsWith('cow'); looseThing({ ...o, n: still ? b : b + '.' + (cow ? step(p, 0.99, 8) : step(p, 0.42, 6)), foot: cow ? 1 : 0.6 })
  }

  function air(frame, L, list) { // smoke, fire, glows, water: a pure function of the time
    const t = frame.time / 1000, ph = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }, wind = 0.2 + 1.3 * L.wind + 0.5 * Math.sin(t / 97) + 0.25 * Math.sin(t / 23), day = 1 - L.dark, smokeC = L.haze.map((v, i) => (v * 0.75 + 0.2 * day) * (0.55 + 0.45 * day))
    for (const [k, c] of list.chimneys.entries()) { const Z = c.Z, m = c.s; for (let i = 0; i < 12; i++) { const life = 26, a = ((t / life + i / 12 + ph(k, 5)) % 1), r = ph(Math.floor(t / life + i / 12 + ph(k, 5)) * 7 + i, k); soft(c.x + a * a * m * 5.4 * wind + Math.sin(a * 9 + r * 6) * m * 0.22 * a, c.y - (a * 5.2 - a * a * 1.6) * m, m * (0.14 + a * 0.95) * (0.8 + 0.5 * r), m * (0.12 + a * 0.55), Z, smokeC, c.k * 0.34 * Math.min(1, a * 9) * (1 - a) ** 1.3, 0.05) } }
    for (const f of list.fires) { const [x, y] = pr(f.x, f.h, f.y), m = FL / f.y * f.size, q = calm ? 0.5 : 1
      for (const [i, [dx, hi]] of [[-0.30, 0.62], [0.31, 0.58], [-0.15, 0.86], [0.17, 0.80], [0.01, 1.0]].entries()) { const sp = (3.6 + 2.2 * ph(i, f.seed)) * q, k = 0.80 + 0.13 * Math.sin(t * sp * 1.3 + i * 2.1 + f.seed) + 0.09 * Math.sin(t * sp * 2.23 + i), h = m * 0.44 * hi * k; soft(x + dx * m, y + m * 0.10 - h, m * 0.25, h, f.y - 0.06, [t * sp * 1.4 + i * 1.7 + f.seed, 0, 0], 1, -1) }
      for (let i = 0; i < 4 && !calm; i++) { const sp = 0.35 + 0.3 * ph(i, f.seed), n = t * sp + ph(i, 3 + f.seed), a = n % 1, b = ph(Math.floor(n), i); soft(x + (b - 0.5) * m * 0.6 + Math.sin(a * 7 + b * 6) * m * 0.16, y - m * (0.5 + a * 1.5), m * 0.022, m * 0.026, f.y - 0.05, [1, .62, .2], (1 - a) * Math.min(1, a * 5), 0.3) }
      if (f.smoke) for (let i = 0; i < 9; i++) { const a = ((t / 9 + i / 9) % 1), r = ph(Math.floor(t / 9 + i / 9), i + f.seed); soft(x + a * a * m * 3.4 * wind + (r - .5) * m * .4 * a, y - m * (0.7 + a * 5), m * (0.2 + a * 1.0), m * (0.2 + a * 0.7), f.y - 0.05, smokeC, 0.17 * (1 - a) * Math.min(1, a * 6), 0.05) } }
    if (list.sparks) { const g = list.sparks, [x, y] = pr(g.x, g.h, g.y), m = FL / g.y, n = calm ? 12 : 42; for (let i = 0; i < n; i++) { const v = t * (1.7 + 1.1 * ph(i, 21)) + ph(i, 22), a = v % 1, r = ph(Math.floor(v), i + 5), dir = 0.55 - 1.05 * r, far = (0.45 + 0.75 * ph(i, Math.floor(v))) * a; if (ph(Math.floor(v), i + 11) > g.k) continue; soft(x + Math.cos(dir) * far * m, y - (Math.sin(dir) * far - 0.75 * a * a) * m, m * (0.05 - 0.022 * a), m * (0.034 - 0.016 * a), g.y - 0.3, [1, .62 - .3 * a, .12], 1 - a ** 3, 0.55) } soft(x, y, m * 0.12, m * 0.10, g.y - 0.3, [1, .8, .35], 0.9 * g.k, 0.2) }
    for (const l of list.lamps) { const [x, y] = pr(l.x, l.h, l.y), m = FL / l.y, g = l.glow * L.dark; if (g > 0.02) { const fog = 1 + 0.9 * L.mist; soft(x, y, m * l.halo * fog, m * l.halo * fog, l.y - 0.1, l.c.map(v => v * 0.5), g * l.now * (0.55 + 0.12 * L.mist), 0); soft(x, y, m * l.halo * 0.2, m * l.halo * 0.2, l.y - 0.1, [1, .9, .62], g * 0.75, 0) } }
    if (list.jets) for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const a = (i / 26 + t * 1.15) % 1, [X, Z] = FOUNTAIN, [x, y] = pr(X + s * (0.28 + a * 0.68), 3.05 + 0.32 * a * 2 - 2.0 * a * a, Z), m = FL / Z; soft(x, y, m * 0.045 * (1 + a), m * 0.10, Z - 1.7, L.amb.map((v, j) => Math.min(1, (v + L.sun[j] * 0.8) * 0.96)), 0.5, 0.6) }
    if (L.rain > 0.02 && !calm) { const c = L.haze.map(v => v * 0.72 + 0.3 * day + 0.06), n = 620 * Math.min(1, L.rain * 1.2); for (let i = 0; i < n; i++) { const d = 0.35 + ph(i, 9), sp = 0.75 + d * 0.85, a = t * sp + ph(i, 2), k = Math.floor(a), x = ph(k % 9973, i) * 1760 - 60, y = (a - k) * 1020 - 70; soft(x - y * 0.09 * L.wind, y, 0.5 + 0.45 * d, 10 + 14 * d, 14.5, c, 0.2 + 0.34 * d, 0.1) } }
    // Snow comes down in no hurry, and the near flakes are bigger and quicker than the far ones.
    if (L.snowing > 0.02) { const c = L.amb.map((v, j) => Math.min(1, v * 0.9 + 0.26 + 0.18 * day + (1 - day) * [0.16, 0.12, 0.10][j])), n = (calm ? 160 : 640) * Math.min(1, L.snowing * 1.3); for (let i = 0; i < n; i++) { const d = 0.3 + ph(i, 9) ** 2.2, sp = (0.045 + 0.075 * d) * (calm ? 0.4 : 1), a = t * sp + ph(i, 2), k = Math.floor(a), y = (a - k) * 1000 - 50, x = (ph(k % 9973, i) * 2100 - 100 - y * (0.25 + 0.75 * wind) * 0.35 + 26 * d * Math.sin(t * (0.5 + 0.5 * ph(i, 4)) + i)); soft(x, y, 2.9 * d, 2.9 * d, 14.5, c, 0.88, 0.45) } }
    for (const [X, Z, h] of list.balls) { const [x, y] = pr(X, h, Z), m = FL / Z; soft(x, y, m * 0.08, m * 0.08, Z - 0.2, L.amb.map((v, j) => Math.min(1, v * 0.95 + L.sun[j] * 0.7)), 1, 0.7) }
    // Leaves let go of the tree one at a time, more of them in a gust.
    if (list.falling > 0.02) for (let i = 0; i < 26; i++) { const life = 7 + 5 * ph(i, 1), a = t / life + ph(i, 2), k = Math.floor(a) % 9973, f = a - Math.floor(a); if (ph(k, i) > list.falling * 0.75) continue; const x = 1500 + 90 * ph(k, i + 50) - f * (60 + 330 * wind * ph(k, i + 70)) + 16 * Math.sin(f * 17 + i), y = 480 + 80 * ph(k, i + 90) + f * f * 90 + f * 160, z = 24, flat = 0.35 + 0.65 * Math.abs(Math.sin(f * 23 + i)); soft(x, y, 3.0, 2.0 * flat, z, [[0.80, 0.60, 0.24], [0.70, 0.40, 0.17], [0.62, 0.48, 0.2]][i % 3].map((v, j) => v * (L.amb[j] + L.sun[j] * 0.6)), Math.min(1, f * 12) * Math.min(1, (1 - f) * 9), 0.75) }
  }
  return {
    resize({ widthCss, heightCss, dpr }, { renderScale = 1, motion } = {}) {
      calm = motion === 'reduced'; W = Math.max(1, Math.round(widthCss * dpr * renderScale)); H = Math.max(1, Math.round(heightCss * dpr * renderScale)); const most = Math.min(1, 4096 / Math.max(W, H)); W = Math.round(W * most); H = Math.round(H * most)
      if (canvas.width !== W) canvas.width = W; if (canvas.height !== H) canvas.height = H
      if (!scene || scene.w !== W || scene.h !== H) { if (scene) { gl.deleteTexture(scene.t); gl.deleteFramebuffer(scene.f); gl.deleteRenderbuffer(scene.r) } scene = target(W, H, gl.RGBA8, true); T.uScene = scene.t }
      const k = Math.max(W / 1600, H / 900), w = W / k, h = H / k, left = Math.min(1600 - w, Math.max(0, 905 - w / 2)), top = (900 - h) * 0.42; back = [w, h, left, top]
    },
    draw(frame) {
      if (!scene || signal.aborted) return
      const L = lightAt(frame.local, frame.time, weather(frame)); { const w = back[0], eve = Math.min(1, L.dark * 1.2); back[2] = Math.min(1600 - w, Math.max(0, 905 + 215 * eve * eve * (3 - 2 * eve) - w / 2)) } // a narrow window follows the crowd: fountain by day, fire and music by night
      const set = things(frame), people = cast(frame), lights = lamps(frame, L)
      Object.assign(U, { uSunDir: L.dir, uSun: L.sun, uAmb: L.amb, uBounce: L.bounce, uTop: L.top, uMid: L.mid, uLow: L.low, uCloudLit: L.lit, uCloudDim: L.dim, uHaze: L.haze, uGlow: L.glow, uGlowC: L.glowC, uGlowK: L.glowK, uStars: L.stars, uMoon: [...L.moon, L.moonK], uAge: L.age, uCover: L.cloud, uTime: (frame.time / 1000) % 86400000, uDark: L.dark, uMist: L.mist, uFace: L.face, uSide: L.side, uUp: L.up, uReach: L.reach, uBack: back, uFore: 0.44 * (0.45 + 0.55 * L.up), uWarm: 0.35 + 0.65 * L.up, uWet: L.wet, uSnow: L.snow, uRain: calm ? 0 : L.rain, uFog: L.fog })
      sunlight(L, set.stalls, set.bare)
      const flick = (s, k) => calm ? 1 : 1 + k * (0.55 * Math.sin(frame.time * 0.0071 + s * 9) + 0.45 * Math.sin(frame.time * 0.0173 + s * 23))
      const near = lights.filter(l => l.power > 0.01).slice(0, 40); U.uLamps = near.length; near.forEach((l, i) => { l.now = flick(l.seed, l.flicker ?? 0.09); U.uLamp.set([l.x, l.h, l.y, l.reach], i * 4); U.uLampC.set([...l.c.map(v => v * l.power * l.now), 0], i * 4) }); U.uLit.set(set.lit)
      // Lay out everything that stands about, far to near.
      n = tn = sn = 0
      for (const q of set.flat) fixedThing({ ...q, flat: 1 }); const flats = n, [cx, cy] = landJ.clock; quad(thingsJ.things.hand, cx, cy, 0.53, (frame.local.hour / 12) * Math.PI * 2, 80, 2, 1, 0, 1, 0); for (const q of set.things) if (q.lies) fixedThing(q); else if (q.flat3) { const [x, y] = pr(q.x, 0, q.y); quad(thingsJ.things[q.n], x, y, FL / q.y / 160, 0, 80, 2, 1, 0, 1, 0) } const decals = n; if (decals !== standAt) vao(spriteB, SPRITE, STRIDE * 4, 1, standV, (standAt = decals) * STRIDE * 4)
      const all = []; for (const q of set.things) { if (q.lies || q.flat3) continue; const c = thingsJ.things[q.n]; if (!c) throw new Error('No thing ' + q.n); all.push([q.Z ?? (c.length > 7 && !q.whole ? FL * CAM / (c[7] - HZ) : q.y), looseThing, q]) } for (const p of people) all.push([p.y - (p.fore ?? 0), p.beast ? creature : person, p]); all.sort((a, b) => b[0] - a[0]); for (const [, fn, q] of all) fn(q)
      air(frame, L, { ...set.air, falling: calm ? set.falling * 0.4 : set.falling, chimneys: [...landJ.chimneys.map(([x, y], i) => ({ x, y, Z: 82, s: 15.6, k: set.smoke[i] ?? 0 })), ...set.air.chimneys], lamps: near })
      gl.bindBuffer(gl.ARRAY_BUFFER, spriteB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sprites, 0, n * STRIDE); gl.bindBuffer(gl.ARRAY_BUFFER, touchB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, touches, 0, tn * 4); if (sn) { gl.bindBuffer(gl.ARRAY_BUFFER, softB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, softs, 0, sn * 10) }
      // Shadows people throw, then the pools of lamplight.
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); into(figures); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE)
      if (L.sun[0] + L.sun[2] > 0.02) { use(P.cast); gl.bindVertexArray(spriteV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n) } use(P.touch); gl.bindVertexArray(touchV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, tn); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND)
      into(pool); if (near.length) { use(P.pool); plain() } else gl.clear(gl.COLOR_BUFFER_BIT)
      // The picture itself.
      // Everything is cleared before the first stroke and the depths are dropped after the last, so that the card never has to put the picture down half way.
      into(scene); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.depthMask(false); U.uView = [2 / back[0], -2 / back[1], -1 - 2 * back[2] / back[0], 1 + 2 * back[3] / back[1]]; use(P.town); plain()
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.colorMask(false, false, false, false); use(P.shape); gl.bindVertexArray(seenV); gl.drawArrays(gl.TRIANGLES, 6, town.seen.length / 7 - 6); gl.colorMask(true, true, true, true); gl.depthMask(false)
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use(P.sprite); gl.bindVertexArray(spriteV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, decals); gl.depthMask(true); gl.bindVertexArray(standV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n - decals); gl.depthMask(false)
      if (sn) { use(P.soft); gl.bindVertexArray(softV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, sn) } gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT])
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); use(P.varnish); plain()
    },
    dispose() {
      if (scene) { gl.deleteTexture(scene.t); gl.deleteFramebuffer(scene.f); gl.deleteRenderbuffer(scene.r) } trash.textures.forEach(t => gl.deleteTexture(t)); trash.buffers.forEach(b => gl.deleteBuffer(b)); trash.frames.forEach(f => gl.deleteFramebuffer(f)); trash.renders.forEach(r => gl.deleteRenderbuffer(r)); trash.arrays.forEach(a => gl.deleteVertexArray(a)); trash.programs.forEach(p => gl.deleteProgram(p))
      looks.clear(); scene = null; canvas.width = canvas.height = 0
    }
  }
}
