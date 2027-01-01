// The live painting. Each minute's empty hall is mixed from the baked paintings; people are drawn over it every frame.
import manifest from './manifest.json'
import { W, H, F, HW, END, WIN, BAYS, DOORS, SEEN, KIOSK, SCONCES, cam, winPts, hull, rng, clamp, lerp, smooth, TAU, PI } from './view.js'
import * as shaders from './shaders.js'
import { kit } from './gl.js'
import { build, place } from './figure.js'
import { light, lampAt } from './light.js'
import { flash } from './weather.js'
import { birds, boardRows, hall, station, wet } from './world.js'
import { terrier } from './wardrobe.js'
import { quiet, shaped } from './cat.js'
import { shopDoor } from './ways.js'

const KCUT = [576, 322, 204, 300], RAIL = 838, RAILTOP = 842, PEOPLETOP = 296, FLOORTOP = 436, SLICES = [7.5, 20.5, 33.5, 46.5, 59.5], LAYERS = 6, MOST = 40000, ROWS = 200
// How many corners a round shape gets, in shadows, reflections and bodies: every one is paid for again by everybody in the hall, and only the nearest are big enough to show them.
const CLOSE = 21, CORNERS = { far: [8, 7, 8], back: [11, 8, 12], front: [13, 9, 15], near: [16, 11, 20], cast: [16] }
export async function mount(canvas, signal, { asset }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' })
  if (!gl) throw new Error('This painting needs WebGL 2')
  const k = kit(gl), fetched = async name => { const r = await fetch(asset(name), { signal }); if (!r.ok) throw new Error(name + ' is missing'); return r }
  const picture = async (name, options) => createImageBitmap(await (await fetched(name)).blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none', ...options })
  const linked = Object.entries({ hall: ['FULL', 'HALLPAINT'], floor: ['FULL', 'FLOOR'], beam: ['BEAMV', 'BEAMF'], body: ['BODYV', 'BODYF'], gated: ['BODYV', 'GATEDF'], spot: ['SPOTV', 'SPOTF'], scene: ['FULL', 'SCENE'], piece: ['PIECEV', 'PIECEF'] }).map(([name, [v, f]]) => [name, k.finish(k.program(shaders[v], shaders[f]))])
  const NAMES = ['morning', 'evening', 'cloudy', 'mask-a', 'mask-b', 'mask-c', 'mask-d', 'kiosk', 'rail'], tex = {}
  const [marks, letters, ...bitmaps] = await Promise.all([fetched('letters.json').then(r => r.json()), picture('letters.webp'), ...NAMES.map(n => picture(n + '.webp'))])
  signal.throwIfAborted()
  NAMES.forEach((name, i) => { tex[name] = k.texture(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bitmaps[i]); gl.generateMipmap(gl.TEXTURE_2D); bitmaps[i].close() })
  const use = Object.fromEntries(linked.map(([name, ready]) => [name, ready()]))
  { const r = rng(9), d = new Uint8Array(512 * 512 * 2); for (let i = 0; i < d.length; i += 2) { d[i] = (r() + r()) * 127.5; d[i + 1] = r() * 255 } tex.grain = k.texture(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR, gl.REPEAT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 512, 512, 0, gl.RG, gl.UNSIGNED_BYTE, d) }
  const none = gl.createVertexArray(); k.keep('VertexArray', none)

  // ---- the departures board, set in type from the baked letters ----
  const board = new OffscreenCanvas(1500, 320), bg = board.getContext('2d'), ink = new OffscreenCanvas(1024, 1024), ig = ink.getContext('2d')
  tex.board = k.texture(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); let boardIs = ''
  function setBoard(rows) {
    const is = JSON.stringify(rows); if (is === boardIs) return false; boardIs = is
    const tinted = {}, type = c => { if (!tinted[c]) { const t = new OffscreenCanvas(1024, 1024), g = t.getContext('2d'); g.drawImage(letters, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = c; g.fillRect(0, 0, 1024, 1024); tinted[c] = t } return tinted[c] }
    const put = (key, x, y, c, right) => { const m = marks[key], X = right ? x - m[2] + 3 : x - 3; bg.drawImage(type(c), ...m, X, y - 32, m[2], 64); return X + m[2] - 3 }
    for (const [c, i] of [['#7a4f29', 0], ['#d8b06a', 8], ['#0a2028', 18]]) { bg.fillStyle = c; bg.fillRect(i, i, 1500 - 2 * i, 320 - 2 * i) }
    put('title', 750 - marks.title[2] / 2 + 3, 50, '#f2c878'); bg.fillStyle = '#f2c878'; bg.fillRect(40, 84, 1420, 4)
    rows.forEach((r, i) => { const x0 = 50 + Math.floor(i / 5) * 725, wide = rows.some(q => q.clock.length > 4) ? 136 : 120, y = 112 + i % 5 * 43, c = r.soon ? '#ff7a4a' : '#f8ecd0'; let x = x0; for (const ch of r.clock) x = put(ch, x, y, c) - 1; const e = put(r.to, x0 + wide, y, c); if (r.late) { const m = marks.LATE; bg.drawImage(type('#ff7a4a'), ...m, x0 + 546, y - 26, m[2] * 0.76, 64 * 0.76) } put(String(r.track), x0 + 660, y, c, true) })
    gl.bindTexture(gl.TEXTURE_2D, tex.board); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, board); gl.generateMipmap(gl.TEXTURE_2D); return true
  }

  // ---- what the brush is loaded with each frame ----
  const balls = new Float32Array(1024 * ROWS * 4), raw = new ArrayBuffer(MOST * 48), u32 = new Uint32Array(raw), f32 = new Float32Array(raw), u8 = new Uint8Array(raw); let nBalls = 0, nParts = 0, nSolid = MOST
  tex.balls = k.texture(gl.TEXTURE_2D, gl.NEAREST); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 1024, ROWS)
  const partBuffer = k.keep('Buffer', gl.createBuffer()), fan = k.keep('Buffer', gl.createBuffer()), bodyVAO = k.keep('VertexArray', gl.createVertexArray())
  gl.bindVertexArray(bodyVAO); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, fan); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(Array.from({ length: 22 }, (_, i) => [0, i + 1, i + 2]).flat()), gl.STATIC_DRAW)
  gl.bindBuffer(gl.ARRAY_BUFFER, partBuffer); gl.bufferData(gl.ARRAY_BUFFER, raw.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1) }
  const from = first => { const o = first * 24; gl.vertexAttribIPointer(0, 1, gl.UNSIGNED_INT, 24, o); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 24, o + 4); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, o + 8); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 24, o + 12); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, 24, o + 20) }
  const spotBuffer = k.keep('Buffer', gl.createBuffer()), spotVAO = k.keep('VertexArray', gl.createVertexArray()), spots = new Float32Array(8 * 900)
  gl.bindVertexArray(spotVAO); gl.bindBuffer(gl.ARRAY_BUFFER, spotBuffer); gl.bufferData(gl.ARRAY_BUFFER, spots.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1) }
  const beamBuffer = k.keep('Buffer', gl.createBuffer()), beamVAO = k.keep('VertexArray', gl.createVertexArray())
  gl.bindVertexArray(beamVAO); gl.bindBuffer(gl.ARRAY_BUFFER, beamBuffer); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  tex.beam = k.texture(gl.TEXTURE_2D_ARRAY); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, 1200, 675, LAYERS); const beamF = k.fbo()

  function part(start, count, r, g, b, kind, more, z, lamp, nor) {
    if (nParts >= MOST) return
    const i = nParts++ * 6, j = i * 4; u32[i] = start | count << 20; u8[j + 4] = r; u8[j + 5] = g; u8[j + 6] = b; u8[j + 7] = kind
    if (nor) { u8[j + 8] = nor[0] * 127.5 + 127.5; u8[j + 9] = nor[1] * 127.5 + 127.5; u8[j + 10] = nor[2] * 127.5 + 127.5 }
    f32[i + 3] = more; f32[i + 4] = z; u8[j + 20] = Math.min(255, lamp[0] * 230); u8[j + 21] = lamp[1] * 127 + 128; u8[j + 22] = lamp[2] ? 255 : 0; u8[j + 23] = lamp[3] ?? 0
  }
  // Shadows and reflections need only the large parts, kept in a list of their own at the far end of the same buffer.
  const again = () => { if (nSolid >= MOST * 2) return; const i = nSolid++ * 6, j = (nParts - 1) * 6; for (let k = 0; k < 6; k++) u32[i + k] = u32[j + k] }
  // one shape made on the spot, from [x, y, z, radius] balls
  function shape(list, color, kind, z, lamp = [1, 0, 1]) { const s = nBalls; for (const b of list) balls.set(b, nBalls++ * 4); part(s, list.length, ...color, kind, 0, z, lamp); again() }
  // The openings people pass through. Beyond one, only what shows inside it is painted.
  const GATES = new Float32Array(9 * 4); DOORS.forEach(([x, y, w, h], i) => { const a = cam([x - w / 2, y + h, END]), b = cam([x + w / 2, y, END]); GATES.set([a[0], a[1], b[0], b[1] + 1], (i + 1) * 4) }); for (const i of [0, 1, 2]) GATES.set([shopDoor(i) - 0.58, shopDoor(i) + 0.58, 0, 3.1], (i + 6) * 4)
  const bodies = new Map(); let turn = 0
  const outfits = new WeakMap(), outfit = p => { if (p.model) return p.model; if (p.cat) return shaped(p.cat); if (p.look.dog) return terrier[Math.round((Math.sin(p.e / 0.6 * TAU) * p.gait + 1) * (terrier.length - 1) / 2)]; let set = outfits.get(p.look); if (!set) outfits.set(p.look, set = {}); const far = p.y > 47, key = `${far} ${p.cL ?? ''} ${p.cR ?? ''}`; return set[key] ??= build(p.look, { cL: p.cL, cR: p.cR, far }) }
  function body(p, lit) {
    // lamp: how brightly the lamps shine on them, from which side, how far they are off the floor (their shadow and reflection shrink away: on the stairs, and in a doorway), and the door they are in
    const model = outfit(p); let b = bodies.get(p.id)
    if (!b || b.model !== model) bodies.set(p.id, b = { model, at: new Float32Array(model.balls * 4), far: new Float32Array(model.prims), order: Uint16Array.from({ length: model.prims }, (_, i) => i), lamp: [0, 0, 0, 0] })
    b.turn = turn
    place(model, p.x, p.up ?? 0, p.y, p.dir ?? 0, p.pose, b.at, b.order, b.far)
    const z0 = p.y, [I, side] = lampAt(p.x, p.y, lit); b.lamp[0] = I; b.lamp[1] = side; const up = p.up ?? 0; b.lamp[2] = up > 0.7 || p.gate ? 1 : p.look ? Math.min(0.98, Math.max(smooth(0.1, 0.7, up), p.x > 17 && z0 > 17 ? smooth(17.3, 18.4, p.x) : 0, smooth(68.3, 69.75, z0))) : 0; b.lamp[3] = p.gate ?? 0
    if (nBalls + model.balls > 1024 * ROWS) return
    const shows = b.lamp[2] < 1 && !p.within, base = nBalls, z = p.y, px = F / Math.max(z, 0.6), small = px < 27, { head, tint, kind, edge, fine, solid, prims, nor: N } = model, lamp = (Math.min(255, I * 230) | side * 127 + 128 << 8 | Math.round(b.lamp[2] * 255) << 16 | b.lamp[3] << 24) >>> 0; if (nParts + prims * 2 > MOST || nSolid + prims > MOST * 2) return;
    balls.set(b.at, base * 4); nBalls += model.balls
    if (z < 50) { const w = clamp(px * 0.03, 0.5, 1.4) / 2; const fade = w * smooth(50, 44, z), small = fade * smooth(30, 26, z); for (let i = 0; i < prims; i++) { const w = edge[i] >= 2 ? fade : edge[i] ? small : 0; if (w < 0.06) continue; const j = nParts++ * 6; u32[j] = head[i] + base; u32[j + 1] = 16777216; f32[j + 3] = w; f32[j + 4] = z; u32[j + 5] = lamp } }
    const cs = Math.cos(p.dir ?? 0), sn = Math.sin(p.dir ?? 0)
    for (let i = 0; i < prims; i++) {
      const q = b.order[i]; if (small && fine[q]) continue; const j = nParts++ * 6; u32[j] = head[q] + base; u32[j + 1] = tint[q]; f32[j + 3] = 0; f32[j + 4] = z; u32[j + 5] = lamp
      if (kind[q]) { const c = q * 3; u32[j + 2] = (N[c] * cs + N[c + 2] * sn) * 127.5 + 127.5 | (N[c + 1] * 127.5 + 127.5) << 8 | ((N[c + 2] * cs - N[c] * sn) * 127.5 + 127.5) << 16 }
      if (shows && solid[q]) { const o = nSolid++ * 6; u32[o] = u32[j]; u32[o + 1] = u32[j + 1]; u32[o + 2] = u32[j + 2]; u32[o + 3] = 0; u32[o + 4] = u32[j + 4]; u32[o + 5] = lamp }
    }
  }

  // ---- shafts of light: the outline of each window's light, from the glass to where it lands ----
  function setBeams(L) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, beamF); gl.viewport(0, 0, 1200, 675); gl.bindVertexArray(beamVAO); gl.bindBuffer(gl.ARRAY_BUFFER, beamBuffer); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR)
    const S = L.S, x0 = L.side * (HW - 0.4), gild = L.sunlit.map((v, i) => v / [0.984, 0.903, 0.73][i]), tone = (r, g, b) => [r / 255 * gild[0], g / 255 * gild[1], b / 255 * gild[2]].map(v => Math.min(1, v))
    // In the evening the sun is low and wide: the same shaft is laid down several times from a slightly different sun, so its edges melt.
    const evening = L.side < 0 ? 1 : 0, many = evening ? 7 : 1; let slip = [0, 0]
    const land = (z, y) => { const S = [L.S[0], L.S[1] + slip[1], L.S[2] + slip[0]]; let t = Math.min(y / Math.max(S[1], 0.02), 2 * HW / Math.abs(S[0])); if (S[2] < 0) t = Math.min(t, (END - z) / -S[2]); let u0 = 0, u1 = t; const zt = z - S[2] * t; if (z < 2.5 && zt < 2.5) return null; if (z < 2.5) u0 = (z - 2.5) / S[2]; if (zt < 2.5) u1 = (z - 2.5) / S[2]; return [u0, u1].map(u => cam([x0 - S[0] * u, y - S[1] * u, z - S[2] * u])) }
    const shafts = L.beam > 0.004 ? Array.from({ length: many }, (_, n) => BAYS.map(b => { slip = many > 1 ? [(n / (many - 1) - 0.5) * 0.15, Math.sin(n * 2.4) * 0.028] : [0, 0]
      const mid = land(b, 13); if (!mid) return null
      const t = 13 / Math.max(S[1], 0.02), slice = b - S[2] * Math.min(t, 2 * HW / Math.abs(S[0])) / 2, key = b < 8 ? 0.08 * smooth(0.05, -0.25, S[2]) : b < 20 ? 0.13 : b < 30 ? 0.18 : b < 40 ? 0.14 : 0.06, q = key * L.beam / many * lerp(1, b < 20 ? 0.3 : b < 30 ? 0.9 : 1.35, evening), near = lerp(0.88, 0.3, evening), both = pts => hull(pts.map(([z, y]) => land(z, y)).filter(Boolean).flat())
      const top = d => WIN.spring + Math.sqrt(Math.max(0, 16 - d * d)), polys = [[both(winPts(b)), 0.45, [...tone(255, 232, 184), q * near], [...tone(255, 208, 138), q * 0.56], [...tone(255, 196, 120), q * 0.16]]]
      for (const [d0, d1, v] of [[-3.8, -2.2, 0.5], [-1.8, -0.3, 0.8], [0.3, 1.8, 0.6], [2.2, 3.8, 0.35]]) polys.push([both([[b + d0, WIN.sill], [b + d1, WIN.sill], [b + d1, top(d1)], [b + d0, top(d0)]]), 0.7, [...tone(255, 244, 214), q * 0.62 * v * lerp(1, 0.3, evening)], [...tone(255, 226, 170), q * 0.16 * v], [...tone(255, 214, 150), 0]])
      return { slice, axis: [mid[0][0], mid[0][1], mid[1][0], mid[1][1]], polys }
    })).flat().filter(Boolean) : []
    for (let j = 0; j < LAYERS; j++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex.beam, 0, j); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT)
      const reach = j < 5 ? SLICES[j] + 0.5 : 1e9
      for (const s of shafts) if (Math.max(s.slice, 7) < reach) for (const [pts, mid, a, b, c] of s.polys) if (pts.length > 2) { use.beam({ uAxis: s.axis, uMid: mid, uStops: [...a, ...b, ...c] }); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts.flatMap(p => [p[0], p[1]])), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLE_FAN, 0, pts.length) }
    }
  }

  // Only the hall is painted at full size. Shadows, reflections and people have smaller sheets of their own, just tall enough for the
  // part of the picture they can be in; one last pass puts everything together on the canvas.
  let sheets = null, view = [0, 0, 1, H], pix = [W, H], out = [W, H], hallIs = '', hallAt = -9, calm = false, gone = false
  const quad = (target, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, w, h); gl.bindVertexArray(none) }, blend = (a, b) => { gl.enable(gl.BLEND); gl.blendFunc(a, b) }
  function band(y0, y1, s, samples) {
    const [x, y, per, h] = view, a = Math.max(y, y0), b = Math.min(y + h * per, y1), p = per / s, w = Math.max(2, Math.ceil(pix[0] * s)), t = Math.max(2, Math.ceil((b - a) / p)), sheet = k.sheet(w, t), ms = samples && k.sheet(w, t, { samples })
    return { w, h: t, f: ms ? ms.f : sheet.f, tex: sheet.tex, place: { uView: [x, a, p, t], uPix: [w, t] }, at: [x, a, w * p, t * p], owns: [...sheet.owns, ...(ms ? ms.owns : [])], done: () => { if (!ms) return; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sheet.f); gl.blitFramebuffer(0, 0, w, t, 0, 0, w, t, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]) } }
  }
  const start = (l, r, g, b, a) => { gl.bindFramebuffer(gl.FRAMEBUFFER, l.f); gl.viewport(0, 0, l.w, l.h); gl.clearColor(r, g, b, a); gl.clear(gl.COLOR_BUFFER_BIT) }
  return {
    resize({ widthCss, heightCss, dpr }, { renderScale = 1, motion } = {}) {
      calm = motion === 'reduced'
      canvas.width = Math.max(2, Math.round(widthCss * dpr)); canvas.height = Math.max(2, Math.round(heightCss * dpr)); out = [canvas.width, canvas.height]
      const s = renderScale * Math.min(1, Math.sqrt(9.3e6 / (out[0] * out[1]))), w = Math.max(2, Math.round(out[0] * s)), h = Math.max(2, Math.round(out[1] * s))
      // Fill the window. When it is wide, keep the floor; when it is tall, keep the clock and the people round it.
      const per = Math.min(W / w, H / h), vw = w * per, vh = h * per, x = clamp((vw < 560 ? 794 : 772) - vw / 2, 0, W - vw), y = (H - vh) * 0.72; view = [x, y, per, h]; pix = [w, h]; hallIs = ''
      if (sheets) for (const q of Object.values(sheets)) k.drop(q.owns)
      const fine = clamp(1.5 * per, 0.5, 1)   // people are drawn at the size the approved picture was
      sheets = { hall: k.sheet(w, h, { mips: true }), floor: k.sheet(w, h, { count: 2 }), next: k.sheet(w, h, { count: 2 }), glow: band(0, H, 0.25), shadow: band(FLOORTOP, RAILTOP, fine * 0.6, 4), mirror: band(FLOORTOP, RAILTOP, fine * 0.58), people: band(PEOPLETOP, RAILTOP, fine, 4) }
      for (const q of [sheets.floor, sheets.next]) { const f = k.fbo(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, q.texs[0], 0); q.rail = f; q.owns = [...q.owns, ['Framebuffer', f]] }
    },
    draw(frame) {
      if (gone || !sheets) return
      turn++
      const L = light(frame, manifest.latitude), now = station(frame), night = L.night, lit = { hall: L.hall, kiosk: now.kiosk, tickets: now.windows.reduce((a, b) => a + b, 0) / 9, shops: now.shops }, [w, h] = pix
      const common = { uView: view, uPix: pix, uSunDir: L.S, uSun: [L.through, L.end], uDay: L.daylight, uMist: L.air.mist, uTint: L.tint, uHaze: L.haze, uHigh: L.high, uRim: L.rim, uMix: [L.mixes.morning, L.mixes.evening, L.mixes.cloudy], uBeam: tex.beam, uLamps: [lit.hall, lit.kiosk, lit.tickets, L.lampsUp], uShopOn: now.shops, uGild: L.sunlit.map((v, i) => v / [0.984, 0.903, 0.73][i]) }

      // The empty hall changes slowly: mix it again every ten seconds, or when a lamp, a sign or a train does.
      // The sunlight on the floor would be seen to jump. So it is painted ten seconds ahead as well, and the one turns into the other.
      const reset = setBoard(boardRows(frame)), turnOf = Math.floor(frame.time / 10000), is = JSON.stringify([now.windows, now.shops, now.kiosk, now.trains]), step = frame.time / 10000 - turnOf
      const fresh = reset || is !== hallIs || turnOf !== hallAt
      if (fresh) {
        const ahead = !reset && is === hallIs && turnOf === hallAt + 1; hallIs = is; hallAt = turnOf; gl.disable(gl.BLEND); setBeams(L); gl.disable(gl.BLEND)
        quad(sheets.hall.f, w, h); use.hall({ ...common, uM: tex.morning, uE: tex.evening, uC: tex.cloudy, uA: tex['mask-a'], uB: tex['mask-b'], uK: tex['mask-c'], uD: tex['mask-d'], uBoard: tex.board, uSky: [...L.skies.l, ...L.skies.r, ...L.skies.e].flat(), uCity: L.city, uDusk: Math.max(L.dusk, L.air.rain * 0.9, L.air.snow * 0.5), uAwake: now.awake, uLying: L.air.lying, uTrain: now.trains, uWindows: now.windows }); gl.drawArrays(gl.TRIANGLES, 0, 3)
        gl.bindTexture(gl.TEXTURE_2D, sheets.hall.tex); gl.generateMipmap(gl.TEXTURE_2D)
        if (ahead) [sheets.floor, sheets.next] = [sheets.next, sheets.floor]
        for (const s of ahead ? [1] : [0, 1]) { const on = s ? sheets.next : sheets.floor, late = (turnOf + s) * 10 - frame.time / 1000, there = { ...frame, time: frame.time + late * 1000, local: { ...frame.local, ms: frame.local.ms + late * 1000, hour: frame.local.hour + late / 3600 } }, M = light(there, manifest.latitude)
        gl.disable(gl.BLEND); quad(on.f, w, h); use.floor({ ...common, uSunDir: M.S, uSun: [M.through, M.end], uGild: M.sunlit.map((v, i) => v / [0.984, 0.903, 0.73][i]), uHall: sheets.hall, uA: tex['mask-a'], uGleam: night, uDusk: L.dusk, uWet: wet(frame).slice(0, 4), uDamp: wet(frame)[4] }); gl.drawArrays(gl.TRIANGLES, 0, 3)
        gl.bindFramebuffer(gl.FRAMEBUFFER, on.rail); gl.colorMask(true, true, true, false); blend(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use.piece({ ...common, uTex: tex.rail, uBox: [0, RAIL, W, H - RAIL], uCell: [1, 1, 0, 0], uLamp: [lit.hall * 0.6, lit.hall * 0.25, 0, 0], uMix: [0, 0, 1], uZ: 99, uFlip: 0, uFade: 1 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.colorMask(true, true, true, true) }
      }

      // Load the brush: everyone and everything, from the back of the hall to the front.
      nBalls = nParts = 0; nSolid = MOST
      const crew = hall(frame), puss = calm ? { id: 'Dinah', ...quiet(), cat: quiet() } : crew.cat, all = [...crew.things, ...crew.people, ...(puss ? [puss] : [])], groups = { clerk: [], gated: [], desk: [], far: [], back: [], front: [] }
      for (const p of all) groups[p.gate ? 'gated' : p.within ?? ((p.deep ?? p.y) > 45 ? 'far' : (p.deep ?? p.y) > KIOSK[1] ? 'back' : 'front')].push(p)
      const order = p => p.gate > 5 ? 100 + p.x : (p.deep ?? p.y) + ((p.up ?? 0) > 0.7 ? 0.5 : 0) + (p.over ? -0.01 : 0), runs = {}
      for (const p of all) p.rank = order(p)
      const run = (name, fill) => { const a = nParts, b = nSolid; fill(); runs[name] = [a, nParts - a, b, nSolid - b] }
      for (const name of ['clerk', 'gated', 'far', 'back', 'desk']) run(name, () => { for (const p of groups[name].sort((a, b) => b.rank - a.rank)) body(p, lit) })
      const hands = cy => { const m = frame.local.hour * 60 % 720, [kx, kz] = KIOSK, dark = [11, 36, 44], lamp = [1, 0, 0]
        for (const a of [-PI / 2 + 0.5, PI + 0.5]) { const nx = Math.cos(a), nz = Math.sin(a), at = (q, l, o) => [kx + nx * o - nz * Math.sin(q) * l, cy + Math.cos(q) * l, kz + nz * o + nx * Math.sin(q) * l], hand = (q, l, r) => shape([[...at(q + PI, 0.08, 1.25), r], [...at(q, l, 1.25), r]], dark, 3, 31, lamp); hand(m / 720 * TAU, 0.5, 0.05); hand(m % 60 / 60 * TAU, 0.82, 0.032); shape([[...at(0, 0, 1.26), 0.075]], [220, 74, 40], 3, 31, lamp) } }
      run('hands', () => hands(5.25)); run('hands below', () => hands(6.82))   // the second pair show in the floor, where the painted clock is reflected
      run('birds', () => { for (const { at: [x, y, z], dir, wing } of birds(frame)) { const s = Math.sin(dir), c = Math.cos(dir), P = (u, v, w, r) => [x + (u * c + w * s) * 0.62, y + v * 0.62, z + (w * c - u * s) * 0.62, r], col = [76, 106, 102]; for (const k of [-1, 1]) shape([P(0, 0, 0.16, 0.02), P(0, 0, -0.14, 0.02), P(k * 0.3, wing * 0.2, 0.02, 0.015), P(k * 0.62, wing * 0.55, -0.12, 0.006)], col, 0, z, [0.3, 0, 1]); shape([P(0, 0, 0.3, 0.035), P(0, 0.02, 0, 0.075), P(0, 0, -0.34, 0.03)], col, 0, z, [0.3, 0, 1]) } })
      groups.front.sort((a, b) => b.rank - a.rank); run('front', () => { for (const p of groups.front) if (p.rank > CLOSE) body(p, lit) }); run('near', () => { for (const p of groups.front) if (p.rank <= CLOSE) body(p, lit) })
      run('cast', () => { for (const rings of [[[2.75, 0], [2.75, 3.1]], [[1.3, 4.1], [1.6, 6.5]]]) shape(rings.flatMap(([r, y]) => Array.from({ length: 12 }, (_, i) => [KIOSK[0] + Math.cos(i / 12 * TAU) * r, y, KIOSK[1] + Math.sin(i / 12 * TAU) * r, 0.02])), [0, 0, 0], 4, 31.5, [0, 0, 0]) })
      if (turn % 300 === 0) for (const [id, b] of bodies) if (b.turn < turn - 200) bodies.delete(id)
      gl.bindTexture(gl.TEXTURE_2D, tex.balls); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, Math.ceil(nBalls / 1024), gl.RGBA, gl.FLOAT, balls)
      gl.bindBuffer(gl.ARRAY_BUFFER, partBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, u8, 0, nParts * 24); gl.bufferSubData(gl.ARRAY_BUFFER, MOST * 24, u8, MOST * 24, (nSolid - MOST) * 24)
      let nSpots = 0; const spot = (x, y, rx, ry, r, g, b, a) => { if (nSpots < 900) spots.set([x, y, rx, ry, r, g, b, a], nSpots++ * 8) }
      const dabs = (layer, hard) => { if (!nSpots) return; gl.bindVertexArray(spotVAO); gl.bindBuffer(gl.ARRAY_BUFFER, spotBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, spots, 0, nSpots * 8); use.spot({ ...common, ...layer.place, uHard: hard }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nSpots); nSpots = 0 }
      if (fresh) { // the glow round lamps and bright windows lies over everybody, and only changes with the light
        const glow = (at, r, color, a) => { if (a > 0.003) { const q = cam(at); spot(q[0], q[1], r * q[3], r * q[3], ...color, a) } }
        if (L.through > 0) for (const b of SEEN) glow([L.side * HW, 12, b], 8, [1, 0.886 * common.uGild[1], 0.667 * common.uGild[2]], 0.13 * L.through)
        glow([KIOSK[0], 5.25, KIOSK[1]], 3.05, [1, 0.745, 0.43], lerp(0.5, 0.42, L.daylight) * now.kiosk)
        const a = L.lampsUp * Math.min(1, L.hall * 1.4)
        for (const z of SCONCES) for (const s of [-1, 1]) { glow([s * 17.7, 9.1, z], 1.3, [1, 0.87, 0.62], a * 0.75); glow([s * 17.7, 9.6, z], 5.5, [1, 0.66, 0.32], a * 0.3) }
        for (const s of [-1, 1]) glow([s * 10, 4.35, 59.7], 2.4, [1, 0.8, 0.5], a * 0.6)
        now.windows.forEach((on, i) => glow([-18.5, 2.4, 24.4 + i * 4.067], 3, [1, 0.62, 0.28], on * night * 0.2)); now.shops.forEach((on, i) => glow([18.5, 2, [52, 38.5, 25][i]], 5, [1, 0.62, 0.28], on * night * 0.24))
        start(sheets.glow, 0, 0, 0, 1); blend(gl.ONE, gl.ONE_MINUS_SRC_COLOR); dabs(sheets.glow, 0)
      }
      // Everything after this happens every frame. Sides: how many corners a rounded part gets.
      // At dusk lamplight shows on people well before it shows on the stone.
      const paint = (name, layer, values, sides = 20) => { const [first, n] = values?.uMode ? runs[name].slice(2) : runs[name]; if (!n) return; gl.bindVertexArray(bodyVAO); gl.bindBuffer(gl.ARRAY_BUFFER, partBuffer); from(first); use[name === 'clerk' || name === 'gated' ? 'gated' : 'body']({ ...common, uBalls: tex.balls, uGates: GATES, uClip: tex['mask-c'], uClipped: 0, uMode: 0, uDay: L.daylight * (1 - 0.72 * lit.hall ** 0.7), uSides: sides, ...layer.place, ...values }); gl.drawElementsInstanced(gl.TRIANGLES, 3 * (sides - 2), gl.UNSIGNED_BYTE, 0, n) }
      const kioskPiece = (layer, row, flip) => { blend(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(none); use.piece({ ...common, ...layer.place, uTex: tex.kiosk, uBox: flip ? [KCUT[0], 605, KCUT[2], KCUT[3]] : KCUT, uCell: [4, 2, row, row ? 0 : 1], uLamp: [lit.hall * 0.75, now.kiosk * 0.95, now.kiosk * 0.62, now.kiosk], uZ: 31.5, uFade: flip ? lerp(1, 0.3, L.daylight) : 1, uFlip: flip ? 1 : 0 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
      const sunny = L.through > 0.01 || L.end > 0.01 ? 1 : 0, { shadow, mirror, people } = sheets
      // shadows (red) and the dimness under feet (green)
      start(shadow, 0, 0, 0, 1); gl.disable(gl.BLEND); gl.colorMask(true, false, false, false); for (const name of ['far', 'back', 'front', 'near', 'cast']) paint(name, shadow, { uMode: 1, uCast: sunny }, CORNERS[name][0])
      for (const p of all) if (p.look && (p.up ?? 0) < 0.7 && !p.within && !p.gate) { const q = cam([p.x, 0, p.y]), r = 0.42 * q[3] * lerp(1, 1.5, night); spot(q[0], q[1], r, r * 0.3, 0, 1, 0, 1 - (bodies.get(p.id)?.lamp[2] ?? 0)) }
      if (puss && puss.up < 0.7) { const q = cam([puss.x, 0, puss.y]), r = 0.34 * q[3]; spot(q[0], q[1], r, r * 0.34, 0, 1, 0, 1 - puss.up / 0.7) }
      blend(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.colorMask(false, true, false, false); dabs(shadow, lerp(0.45, 1, L.daylight)); gl.colorMask(true, true, true, true); shadow.done()
      // reflections
      start(mirror, 0, 0, 0, 0); gl.disable(gl.BLEND); paint('far', mirror, { uMode: 2 }, CORNERS.far[1]); paint('back', mirror, { uMode: 2 }, CORNERS.back[1]); kioskPiece(mirror, 0, true); gl.disable(gl.BLEND); if (night > 0.3) paint('hands below', mirror, { uMode: 2 }, 10); for (const name of ['front', 'near']) paint(name, mirror, { uMode: 2 }, CORNERS[name][1])
      // everybody, from the back of the hall to the front. Unblended, so the graphics card only paints what will be seen; edges are smoothed by the sheet
      start(people, 0, 0, 0, 0); blend(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      paint('clerk', people, { uClipped: 1 }, 12); paint('gated', people, {}, 10); gl.disable(gl.BLEND); paint('far', people, {}, CORNERS.far[2]); paint('back', people, {}, CORNERS.back[2]); kioskPiece(people, 1); gl.disable(gl.BLEND); paint('desk', people); kioskPiece(people, 0); gl.disable(gl.BLEND); paint('hands', people); for (const name of ['front', 'near']) paint(name, people, {}, CORNERS[name][2]); people.done()
      // the hall, its floor, everyone in it, the glow of the lamps, and the print
      quad(null, ...out); gl.disable(gl.BLEND); use.scene({ ...common, uView: [view[0], view[1], view[2] * w / out[0], out[1]], uPix: out, uCast: sunny, uShade: sheets.floor.texs[0], uLit: sheets.floor.texs[1], uNext: sheets.next.texs[1], uStep: step, uShadow: shadow, uMirror: mirror, uPeople: people, uGlow: sheets.glow, uAtFloor: shadow.at, uAtPeople: people.at, uPanes: tex['mask-b'], uFlash: calm ? [0, 1] : flash(frame), uFall: [L.air.rain, L.air.snow, Math.max(L.air.rain, L.air.damp * 0.6), (frame.time / 1000 % 3600) * (calm ? 0.12 : 1)], uGrain: tex.grain }); gl.drawArrays(gl.TRIANGLES, 0, 3)
      if (runs.birds[1]) { gl.viewport(0, 0, ...out); blend(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); paint('birds', { place: { uView: [view[0], view[1], view[2] * w / out[0], out[1]], uPix: out } }) }
    },
    dispose() { if (gone) return; gone = true; letters.close(); bodies.clear(); k.free(); gl.getExtension('WEBGL_lose_context')?.loseContext(); canvas.width = canvas.height = 0 }
  }
}
