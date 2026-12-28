// Keeps the bodies on the graphics card and puts each person together: clothes, head, hair, hat, hands and shoes.
import { bones, joints, BONE, BONES } from './rig.js'
import { SLOT, SLOTS } from './dress.js'
const ROW = BONES * 3 + SLOTS + 6, MOST = 96
const s2l = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, shade = new Map(), rgb = h => { if (Array.isArray(h)) return h; let c = shade.get(h); if (!c) shade.set(h, c = [1, 3, 5].map(i => s2l(parseInt(h.slice(i, i + 2), 16) / 255))); return c }
const FRONT = { open: 1, shirt: 2, neck: 3, double: 4, plain: 5 }

export function troupe(gl, made, bytes, book, together) {
  // undo the packing in make/folk.js
  const { points: n, index: m, list } = book, out = new Uint8Array(n * 24), S = new Uint16Array(out.buffer); let at = 0
  for (let c = 0; c < 4; c++) { let was = 0; for (let i = 0, a = at, b = at + n; i < n; i++) { const r = bytes[a + i] << 8 | bytes[b + i]; was = was + ((r >>> 1) ^ -(r & 1)) & 65535; S[i * 12 + c] = was } at += 2 * n }
  for (let c = 8; c < 24; c++) { let was = 0; for (let i = 0; i < n; i++) { was = was + bytes[at + i] & 255; out[i * 24 + c] = was } at += n }
  const idx = new Uint32Array(m); { let was = 0; for (let i = 0; i < m; i++) { const r = bytes[at + i] << 8 | bytes[at + m + i]; was = was + ((r >>> 1) ^ -(r & 1)) & 65535; idx[i] = was } }
  const vb = gl.createBuffer(), ib = gl.createBuffer(); made.buf.push(vb, ib); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW)
  // every index counts from the first point of all, so that everybody can be drawn in one go
  const parts = {}, rail = gl.createVertexArray(); made.vao.push(rail); for (const p of list) { parts[p.name] = { levels: [[p.i, p.c], p.far, p.dim], fem: p.fem, b: p.b }; for (const [from, count] of parts[p.name].levels) for (let i = from; i < from + count; i++) idx[i] += p.v }
  gl.bindVertexArray(rail); gl.bindBuffer(gl.ARRAY_BUFFER, vb)
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 24, 8); gl.enableVertexAttribArray(2); gl.vertexAttribIPointer(2, 4, gl.UNSIGNED_BYTE, 24, 12); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.enableVertexAttribArray(4); gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, 24, 20)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW)
  gl.bindVertexArray(null)
  const data = new Float32Array(ROW * MOST * 4), tex = gl.createTexture(); made.tex.push(tex); tex.kind = gl.TEXTURE_2D; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, ROW, MOST); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
  const LINES = 16, names = new Uint8Array(MOST * 12 * 2), roll = gl.createTexture(); let line = 0; made.tex.push(roll); roll.kind = gl.TEXTURE_2D; gl.bindTexture(gl.TEXTURE_2D, roll); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG8UI, MOST * 12, LINES); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST)
  let calls = [], count = 0; const far = new Uint8Array(MOST)

  // person: { look, pose, x, y, z, yaw, open }. look comes from people.js in this folder.
  function dress(people) {
    calls = []; count = Math.min(MOST, people.length); const near = [...Array(count).keys()].sort((a, b) => people[a].z - people[b].z)
    for (const r of near) { // nearest first, so nobody is painted twice
      const q = people[r], L = q.look; far[r] = q.z > 7 ? 1 : 0; const body = parts[L.body], d = { fem: L.fem ? 1 : 0, b: body.b || 1, hs: L.big }, base = r * ROW * 4, M = { x: q.x, y: q.y, z: q.z, yaw: q.yaw, s: (L.h || (L.fem ? 1.64 : 1.76)) / 1.75 }
      const j = q.joints = joints(q.pose, d); q.frame = M; bones(data, base, j, d, M)
      const c = L.c, col = (s, v, w = 0) => { const o = base + (BONES * 3 + s) * 4, k = rgb(v); data[o] = k[0]; data[o + 1] = k[1]; data[o + 2] = k[2]; data[o + 3] = w }, skin = rgb(c.skin), top = rgb(c.top)
      col(SLOT.SKIN, skin); col(SLOT.HAIR, c.hair || '#3a271b'); col(SLOT.TOP, top, L.seam === 0 ? 0 : .5); col(SLOT.LEG, c.leg || c.top); col(SLOT.SHIRT, c.shirt || '#e9e2d0'); col(SLOT.TIE, c.tie || '#222222', c.tie ? 1 : 0); col(SLOT.SHOE, c.shoe || '#241a16'); col(SLOT.HAT, c.hat || '#2c2a2e'); col(SLOT.BAND, c.band || '#17151a'); col(SLOT.COLLAR, c.collar || top.map(v => v * .82)); col(SLOT.SCARF, c.scarf || '#a83a22'); col(SLOT.APRON, c.apron || '#efe9da'); col(SLOT.BUTTON, c.button || '#1a1512', c.button ? 1 : 0)
      col(SLOT.LIP, c.lip || (L.fem ? '#a82a24' : skin.map((v, i) => v * [.74, .5, .48][i]))); const palm = skin.map((v, i) => v * [.94, .87, .83][i]), glove = q.gloved && rgb(c.glove); col(SLOT.HAND, glove ? palm.map((v, i) => v + (glove[i] - v) * q.gloved) : palm); col(SLOT.STOCKING, c.stocking || skin.map((v, i) => v * [.92, .86, .82][i])); col(SLOT.SKIRT, c.skirt || top); col(SLOT.BELT, c.belt || '#15120f'); col(SLOT.SLEEVE, c.sleeve || top, c.sleeve ? 1 : 0); col(SLOT.WHISKER, c.whisker || c.hair || '#3a271b')
      const f = q.face || {}, st = base + (BONES * 3 + SLOTS) * 4
      data.set([q.coat === undefined ? 0 : 1 + q.coat, q.open ?? .7, 0, L.fem ? 1 : 0, FRONT[L.front] || 5, L.deep || .3, L.pattern || 0, L.legpattern || 0, f.smile || 0, f.brow || 0, f.open || 0, f.shut || 0, f.gx || 0, f.gy || 0, L.old || 0, L.glasses || 0, L.mous || 0, L.beard || 0, 0, L.blush || 0, q.scale || 1, L.braces || 0, L.tiestripe || 0, L.badge || 0], st)
      const add = (name, bone, kind) => { const p = parts[name]; if (!p) throw new Error('No such garment: ' + name); calls.push([p, r, bone, kind]) }
      if (q.coat !== undefined) { add(L.body, 0, 0); if (L.hat && !q.bare) add('hat-' + L.hat, BONE.head, 1); if (L.muffler) add(L.fem ? 'muffler-w' : 'muffler', 0, 0); continue } // a coat on its way on or off goes over whoever wears it
      add(L.body, 0, 0); add(L.fem ? 'neck-w' : 'neck-m', 0, 0); if (L.muffler) add(L.fem ? 'muffler-w' : 'muffler', 0, 0); add(L.head || (L.fem ? 'head-w' : 'head-m'), BONE.head, 0); if (L.hair !== 'none') add('hair-' + (L.hair || (L.fem ? 'wave' : 'short')), BONE.head, 0); if (L.hat && !q.bare) add('hat-' + L.hat, BONE.head, 1)
      add((q.pose.L || 'hand') + '-L', BONE.haL, 0); add((q.pose.R || 'hand') + '-R', BONE.haR, 0); const shoe = L.fem ? 'shoe-w' : 'shoe'; add(shoe, BONE.ftL, 2); add(shoe, BONE.ftR, 2)
    }
    if (count) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ROW, count, gl.RGBA, gl.FLOAT, data) }
  }
  // which: a test for the people this view can see. hats: false leaves brims out of lamp shadows, so no face is lost under one.
  // level: 0 whole, 1 for people far off, 2 for shadows and reflections.
  function draw(prog, u, which, hats = true, level = 0) {
    if (!count) return
    // the same garment on several people is one piece of work, and all the garments go to the card together
    const racks = new Map(); let n = 0
    for (const [p, r, bone, kind] of calls) { if (which && !which(r) || kind === 1 && !hats) continue; const at = p.levels[Math.max(level, far[r])]; let rack = racks.get(at); if (!rack) racks.set(at, rack = []); rack.push(r, bone); n++ }
    if (!n) return; let i = 0; const spans = []; for (const [at, rack] of racks) { spans.push([at[0], at[1], i, rack.length / 2]); for (let k = 0; k < rack.length; k += 2) { names[i * 2] = rack[k]; names[i * 2 + 1] = rack[k + 1]; i++ } }
    gl.bindTexture(gl.TEXTURE_2D, roll); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, line, n, 1, gl.RG_INTEGER, gl.UNSIGNED_BYTE, names)
    prog.set({ ...u, uFolk: tex, uRoll: roll, uLine: line }); together(prog, rail, spans); line = (line + 1) % LINES
  }
  return { dress, draw, parts }
}
