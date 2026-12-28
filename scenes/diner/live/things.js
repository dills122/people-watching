// Cups, crates, cars, trains and the door: solid things that are set down, carried or driven.
import { ART } from './thingkinds.js'
const head = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`
const where = `uniform highp sampler2D uSet; uniform int uStarts[128]; vec4 row(int k) { return texelFetch(uSet, ivec2(k, uStarts[PIECE] + gl_InstanceID), 0); } layout(location=0) in vec4 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec2 aU; vec3 put(vec4 p) { return vec3(dot(row(0), p), dot(row(1), p), dot(row(2), p)); }
`
export const thingCastV = head + where + `uniform mat4 uM; uniform float uPersp; void main() { vec4 c = uM * vec4(put(vec4(aP.xyz / 4000., 1.)), 1.); gl_Position = c; if (uPersp > .5) gl_Position.z = (1. - 2. * .1 / c.w) * c.w; }`
export const thingV = head + where + `uniform mat4 uM; out vec3 vP, vN, vR; out vec3 vC; out vec2 vU; flat out ivec2 vT; flat out vec4 vTint0, vTint1, vTag;
void main() { vTint0 = row(3); vTint1 = row(4); vTag = row(5); vec3 p = aP.xyz / 4000.; vP = p; vR = aN; vN = put(vec4(aN, 0.)); vC = aC.rgb; vU = aU; vT = ivec2(int(aP.w + .5), int(aC.a * 255. + .5)); gl_Position = uM * vec4(put(vec4(p, 1.)), 1.); }`
export const VAN = { bread: ['#c9b684', '#8a2f20'], greens: ['#2f5a48', '#c8a04a'] } // body, and the band below
export const thingF = head + `
uniform sampler2D uTile, uArt, uNoise; flat in vec4 vTint0, vTint1, vTag; // paint colours | id, sky seen, brush size, check
in vec3 vP, vN, vR; in vec3 vC; in vec2 vU; flat in ivec2 vT;
layout(location=0) out vec4 oColour; layout(location=1) out vec4 oFacing; layout(location=2) out vec4 oMark;
vec2 enoct(vec3 n) { n /= abs(n.x) + abs(n.y) + abs(n.z); return n.z >= 0. ? n.xy : (1. - abs(n.yx)) * vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.); }
float N1(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return texture(uNoise, (i + f + .5) / 256.).x; }
void main() {
  vec3 p = vP, c = vC * vC * (vC * .305 + .682) + .0125 * vC; int code = vT.y; float fine = .7;
  if (vT.x > 0 && vT.x < ${ART.CAR}) { c = texture(uArt, vec2((float((vT.x - 1) % 6) + clamp(vU.x, .004, .996)) / 6., (float((vT.x - 1) / 6) + clamp(1. - vU.y, .004, .996)) / 2.)).rgb; fine = .12; }
  if (vT.x == ${ART.CAR}) { // paint, glass and trim by where they fall on the body
    float s = abs(p.x), b = p.y, z = p.z; vec3 P1 = b > 1.4 ? vTint1.rgb : vTint0.rgb; bool done = false; c = P1; code = 29;
    if (b > 1. && b < 1.4) { bool front = z > .52, back = z < -.98, pill = !front && !back && (abs(z + .22) < .045 || z > .46 || z < -.92), post = (front || back) && s > .6; if (!pill && !post && b > 1.03 && b < 1.37) { c = vec3(.02, .03, .03); code = 6; done = true; fine = .4; } else if (pill || post) { c = vec3(.2); code = 6; done = true; } }
    if (!done && vTag.w > .5 && b > .74 && b < .84 && s > .6 && abs(z) < 2.2) { c = mod(floor(z * 10.) + floor((b - .74) * 20.), 2.) > .5 ? vec3(.75, .7, .55) : vec3(.02); fine = .3; }
    else if (!done && vTag.w < .5 && b > .70 && b < .735 && s > .6) { c = vec3(.2); code = 7; fine = .3; }
    else if (!done && s > .85 && b > .35 && b < 1. && (abs(z + .22) < .012 || abs(z - .78) < .012 || abs(z + 1.05) < .012)) { c = P1 * .3; fine = .3; } }
  if (vT.x == ${ART.TRAIN}) { float u = (p.z + 6.8) / 1.13, t = fract(u), i = floor(u); bool side = abs(p.x) > 1.2; code = 3; c = vec3(.09, .14, .1); if (side && p.y > .1 && p.y < .95 && t > .16 && t < .84 && abs(p.z) < 6.6) { fine = .3; float k = .8 + .2 * N1(vec2(i * 3. + vTag.w, 2.)); c = vec3(1., .735, .294) * k; code = 26; if (p.y < .42 && t > .3 && t < .62 && N1(vec2(i * 7. + vTag.w * 3., 5.)) > -.1) { c = vec3(.06, .05, .035); } } else if (side && abs(p.y + .2) < .05) c = vec3(.5, .42, .2); }
  if (vT.x == ${ART.VAN}) { c = p.y < .82 ? vTint1.rgb : vTint0.rgb; code = 29; if (p.z > 1.02 && p.y > 1.3 && p.y < 1.86 && abs(p.x) < .78) { c = vec3(.02, .03, .03); code = 6; } }
  if (vT.x == ${ART.BUS}) { // red below, cream above, and a row of lit windows with heads in them
    float s = abs(p.x), b = p.y, z = p.z, open = mod(vTag.w, 2.), n = floor(vTag.w * .5); bool side = s > 1.02, ends = abs(z) > 4.4; c = b < 1.36 ? vTint0.rgb : vTint1.rgb; code = 29; if (abs(b - 1.36) < .03 || abs(b - .72) < .015) { c = vec3(.03); fine = .3; }
    vec3 glow = vec3(.56, .36, .13); float u = (z + 4.3) / 1.02, t = fract(u), i = floor(u); bool door = p.x > 1.02 && z > 3.5 && z < 4.34 && b > .34 && b < 2.3;
    if (side && !ends && !door && b > 1.5 && b < 2.16 && t > .07 && t < .93 && z < 3.45) { fine = .3; code = 26; c = glow * (.8 + .2 * N1(vec2(i * 3. + n, 2.))); float h = N1(vec2(i * 7. + n * 3., 5. + sign(p.x))); if (h > -.25) { vec2 q = vec2((t - .5 + .2 * h) * 1.02, b - 1.72); if (length(q * vec2(1., .8)) < .13 || abs(q.x) < .22 - .3 * max(0., q.y + .12) && q.y < -.1) c = vec3(.07, .05, .04); } }
    if (door) { fine = .3; bool edge = abs(z - 3.92) < .03 || z < 3.55 || z > 4.29; if (open > .5) { c = glow * mix(.35, .75, smoothstep(.4, 1.8, b)); code = 26; } else if (edge) c = vec3(.05); else { c = b > .75 ? glow * .55 : vec3(.05, .04, .03); code = 26; } }
    if (z < -4.4 && b > 1.52 && b < 2.1 && s < .78 && s > .03) { fine = .3; c = glow * (.7 + .3 * smoothstep(1.5, 2.1, b)); code = 26; for (int k = 0; k < 3; k++) { vec2 q = vec2(p.x + .48 - .46 * float(k) - .1 * N1(vec2(n * 5., float(k))), b - 1.76 - .05 * N1(vec2(n * 3., float(k) + 9.))); if (N1(vec2(n * 7. + 3.1 * float(k), 2.)) > -.3 && (length(q * vec2(1., .8)) < .1 || abs(q.x) < .17 && q.y < -.1)) c = vec3(.06, .045, .035); } } if (z < -4.4 && b > .55 && b < 1.1 && s < .8 && fract(b * 11.) < .4) c = vec3(.02);
    if (z > 4.4 && b > 1.4 && b < 2.2 && s < 1. && s > .03) { c = vec3(.02, .03, .03); code = 6; } if (b > 2.62) c = vTint1.rgb * .8; }
  if (code == 30) c = vTint0.rgb * (1. + .1 * N1(p.xy * 40.));
  oColour = vec4(sqrt(clamp(c, 0., 1.)), float(code) / 255.);
  vec3 dx = dFdx(vP), dy = dFdy(vP), r = abs(vR); vec2 q, qx, qy; if (r.x > r.y * 1.1 && r.x > r.z * 1.1) { q = p.yz + 3.1; qx = dx.yz; qy = dy.yz; } else if (r.y > r.z * 1.1) { q = p.xz + 7.7; qx = dx.xz; qy = dy.xz; } else { q = p.yx; qx = dx.yx; qy = dy.yx; }
  float scale = vTag.z; vec4 st = texture(uTile, q / (.5 * scale)); vec2 d = (st.xy * 2. - 1.) * .08 * scale * fine; float det = qx.x * qy.y - qx.y * qy.x; vec2 off = abs(det) > 1e-9 ? vec2(d.x * qy.y - d.y * qy.x, qx.x * d.y - qx.y * d.x) / det : vec2(0.); float ol = length(off); off *= min(1., 35. / max(ol, 1e-3));
  if (vTint0.w > .5 && st.a > (vTint0.w - 1.) * 1.02) discard; // coming into a hand, or leaving it
  oFacing = vec4(enoct(normalize(vN)) * .5 + .5, vTag.y, st.a); oMark = vec4((off + 127.) / 254., st.b, vTag.x / 255.);
}`
// Newsprint, the paper seller's board and the taxi's lamp, lettered once at the start.
function artwork() {
  const c = new OffscreenCanvas(512 * 6, 1024), g = c.getContext('2d'), W = 512, H = 512, serif = '"Times New Roman",serif', sans = '"Futura","Gill Sans",sans-serif'
  g.fillStyle = '#e9e2cf'; g.fillRect(0, 0, W, H); g.fillStyle = '#2f2c28'; g.textAlign = 'center'; g.font = '700 62px ' + serif; g.fillText('THE EARLY EDITION', W / 2, 74, W - 50); g.fillRect(28, 92, W - 56, 5); g.font = '900 54px ' + serif; g.fillText('RAIN CLEARS BY DAWN', W / 2, 150, W - 60)
  g.globalAlpha = .55; for (let k = 0; k < 4; k++) for (let i = 0; i < 25; i++) if (!(k === 1 && i < 10)) g.fillRect(28 + k * 117, 178 + i * 13, 82 + (i * 17 + k * 11) % 23, 5); g.globalAlpha = .85; g.fillRect(145, 178, 104, 122); g.globalAlpha = .5; g.fillStyle = '#cfc7b2'; g.fillRect(172, 200, 48, 80); g.globalAlpha = 1
  g.fillStyle = '#e8dfc2'; g.fillRect(W, 0, W, H); g.save(); g.translate(W + W / 2, H / 2 + 14); g.scale(1, 2.2); g.fillStyle = '#7a1f14'; g.font = '800 118px ' + sans; g.textBaseline = 'middle'; g.fillText('PAPERS', 0, 0, W - 40); g.restore()
  g.fillStyle = '#fff0b8'; g.fillRect(W * 2, 0, W, H); g.save(); g.translate(W * 2.5, H / 2 + 20); g.scale(1, 2.3); g.fillStyle = '#3a1a08'; g.font = '800 170px ' + sans; g.textBaseline = 'middle'; g.fillText('TAXI', 0, 0, W - 40); g.restore()
  g.fillStyle = '#cdc39c'; g.fillRect(W * 3, 0, W, H); g.save(); g.translate(W * 3.5, H / 2); g.scale(1, 2.4); g.strokeStyle = '#24463c'; g.lineWidth = 12; g.strokeRect(W * 3 + 14, 20, W - 28, H - 40); g.fillStyle = '#24463c'; g.font = '700 84px ' + sans; g.textBaseline = 'middle'; g.fillText('CITY STREETS', 0, -34, W - 50); g.font = '700 58px ' + sans; g.fillText('No. 14', 0, 50); g.restore()
  g.fillStyle = '#f2ead2'; g.fillRect(W * 4, 0, W, H); g.save(); g.translate(W * 4.5, H / 2); g.scale(1, 1.4); g.textBaseline = 'middle'; g.fillStyle = '#a8321c'; g.font = '700 120px ' + sans; g.fillText('PEACH', 0, -100, W - 60); g.fillText('PIE', 0, 14, W - 60); g.fillStyle = '#24463c'; g.fillText('20', 0, 124); g.restore()
  g.fillStyle = '#b8a888'; g.fillRect(W * 5, 0, W, H); g.fillStyle = '#8a7a5c'; g.fillRect(W * 5, 330, W, 182); const who = (x, y, s, coat, hair) => { g.fillStyle = coat; g.beginPath(); g.ellipse(W * 5 + x, y + 150 * s, 95 * s, 130 * s, 0, 0, 7); g.fill(); g.fillStyle = '#d8c8a4'; g.beginPath(); g.ellipse(W * 5 + x, y - 10 * s, 44 * s, 56 * s, 0, 0, 7); g.fill(); g.fillStyle = hair; g.beginPath(); g.ellipse(W * 5 + x, y - 42 * s, 50 * s, 34 * s, 0, 0, 7); g.fill() }; who(170, 220, 1.15, '#4a4030', '#e8dcc0'); who(345, 200, 1.2, '#2a2620', '#1a1612'); g.fillStyle = '#e8dcc0'; g.fillRect(W * 5 + 292, 128, 108, 26)
  const sign = (k, words, paper, ink, tall, size) => { const x = W * ((k - 1) % 6), y = H * Math.floor((k - 1) / 6); g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.fillStyle = paper; g.fillRect(x, y, W, H); g.translate(x + W / 2, y + H / 2 + 14); g.scale(1, tall); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${size}px ` + sans; g.fillText(words, 0, 0, W - 44); g.restore() }
  sign(ART.FRESH, 'FRESH', VAN.bread[0], '#7a1f14', 2.2, 150); sign(ART.BREAD, 'BREAD', VAN.bread[0], '#7a1f14', 2.2, 150); sign(ART.FRUIT, 'FRUIT &', VAN.greens[0], '#f0e2b8', 2.2, 130); sign(ART.GREENS, 'GREENS', VAN.greens[0], '#f0e2b8', 2.2, 130); sign(ART.CROSSTOWN, 'CROSSTOWN', '#1a1c18', '#ffe9a8', 3.4, 80)
  return c.transferToImageBitmap()
}
const s2l = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, rgb = h => [1, 3, 5].map(i => s2l(parseInt(h.slice(i, i + 2), 16) / 255))
// A place to stand: x, y, z with a turn about the upright, then a tip forward and a lean.
export function rows({ x, y, z, yaw = 0, tip = 0, roll = 0, s = 1 }) { const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(tip), d = Math.sin(tip), e = Math.cos(roll), f = Math.sin(roll); return [(a * e + b * d * f) * s, (-a * f + b * d * e) * s, b * c * s, x, c * f * s, c * e * s, -d * s, y, (-b * e + a * d * f) * s, (b * f + a * d * e) * s, a * c * s, z] }

export function cupboard(gl, made, bytes, book, texture, together) {
  const { points: n, index: m, list } = book, vb = gl.createBuffer(), ib = gl.createBuffer(), parts = {}; made.buf.push(vb, ib); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, bytes.subarray(0, n * 20), gl.STATIC_DRAW)
  // every index counts from the first point of all, so that everything can be drawn in one go
  const near = new Uint16Array(bytes.slice(n * 20, n * 20 + m * 2).buffer), far = [], shelf = gl.createVertexArray(); made.vao.push(shelf); for (const p of list) for (let i = p.i; i < p.i + p.c; i++) far[i] = near[i] + p.v
  // a plainer one of anything intricate, for lamp shadows and for the wet road: points that share a hand's breadth become one
  const whole = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), hand = v => Math.floor(v / 320) + 512
  for (const p of list) { const q = parts[p.name] = { c: p.c, i: p.i, plain: [p.i, p.c] }; if (p.c < 6000) continue; const rep = new Map(), to = v => { const o = v * 20, k = hand(whole.getInt16(o, true)) * 1048576 + hand(whole.getInt16(o + 2, true)) * 1024 + hand(whole.getInt16(o + 4, true)); let r = rep.get(k); if (r === undefined) rep.set(k, r = v); return r }
    const from = far.length; for (let i = p.i; i < p.i + p.c; i += 3) { const a = to(far[i]), b = to(far[i + 1]), c = to(far[i + 2]); if (a !== b && b !== c && a !== c) far.push(a, b, c) } q.plain = [from, far.length - from] }
  gl.bindVertexArray(shelf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 20, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 12); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.UNSIGNED_BYTE, true, 20, 16); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(far), gl.STATIC_DRAW); gl.bindVertexArray(null)
  const pic = artwork(), uArt = texture(0, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, pic, gl.LINEAR); pic.close()
  // Everything lying about, sorted so that all the cups are drawn at once, then all the plates.
  const MOST = 256, WIDE = 6, data = new Float32Array(MOST * WIDE * 4), uSet = gl.createTexture(); made.tex.push(uSet); uSet.kind = gl.TEXTURE_2D; gl.bindTexture(gl.TEXTURE_2D, uSet); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, WIDE, MOST); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
  let groups = []; const boxes = new Map()
  // the box a thing fits in, in its own measure: least x, y, z, then greatest
  const boxOf = name => { let b = boxes.get(name); if (!b) { const p = parts[name]; boxes.set(name, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let i = 0; i < p.c; i++) { const v = far[p.i + i]; for (let k = 0; k < 3; k++) { const x = whole.getInt16(v * 20 + k * 2, true) / 4000; b[k] = Math.min(b[k], x); b[k + 3] = Math.max(b[k + 3], x) } } } return b }
  return {
    parts, boxOf,
    // each: { thing, at: rows, id, open, brush, paint: [hex, hex], check, shy, idle, wet }. shy: too small or too deep inside to matter to the street lamps' shadows; idle and wet: see tiles.js
    lay(all) {
      const kinds = new Map(); groups = []; for (const t of all) { const p = parts[t.thing]; if (!p) throw new Error('No such thing: ' + t.thing); const shy = !!t.shy || t.at[11] > 11, k = t.thing + shy; let g = kinds.get(k); if (!g) kinds.set(k, g = { p, shy, list: [], wet: [0, 0], seen: [0, 0] }); g.list.push(t) }
      // in each kind: first what only the wet road shows, then what both it and the picture show, then what only the picture shows, then the rest
      const rank = t => t.idle ? t.wet ? 0 : 3 : t.wet ? 1 : 2; for (const g of kinds.values()) { g.list.sort((a, b) => rank(a) - rank(b)); const n = [0, 0, 0, 0]; for (const t of g.list) n[rank(t)]++; g.wet = [0, n[0] + n[1]]; g.seen = [n[0], n[1] + n[2]] }
      let n = 0; for (const g of kinds.values()) { g.from = n; for (const t of g.list) { if (n >= MOST) break; const o = n++ * WIDE * 4, a = t.paint ? rgb(t.paint[0]) : [0, 0, 0], b = t.paint ? rgb(t.paint[1] ?? t.paint[0]) : [0, 0, 0]; data.set(t.at, o); data.set(a, o + 12); data[o + 15] = t.veil === undefined ? 0 : 1 + t.veil; data.set(b, o + 16); data.set([t.id ?? 238, t.open ?? .7, t.brush ?? .6, t.check || 0], o + 20) } g.many = n - g.from; if (g.many) groups.push(g) }
      if (n) { gl.bindTexture(gl.TEXTURE_2D, uSet); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, WIDE, n, gl.RGBA, gl.FLOAT, data) }
    },
    // which: 'seen' for whatever has to be painted again, 'wet' for whatever the wet road shows, 'lamp' for whatever throws a shadow by lamplight, 'room' for the same by the lamps indoors, which leaves out cars, 'sun' for everything
    draw(prog, u, which) {
      const spans = []; for (const g of groups) { const [first, many] = which === 'seen' ? g.seen : which === 'wet' ? g.wet : which === 'lamp' && g.shy || which === 'room' && (g.shy || g.p.c > 6000) ? [0, 0] : [0, g.many]; const [i, c] = which === 'wet' || which === 'lamp' || which === 'room' ? g.p.plain : [g.p.i, g.p.c]; if (many) spans.push([i, c, g.from + first, many]) }
      if (spans.length) { prog.set({ ...u, uArt, uSet }); together(prog, shelf, spans) }
    }
  }
}
