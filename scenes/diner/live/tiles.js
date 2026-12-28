// Which parts of the picture need painting again. The canvas is kept in small squares; a square is done over only when somebody or something in it has moved
// far enough to see, when a shadow or a reflection crosses it, or when its turn comes round, which it does several times a second.
// This only ever saves work. What happens in the picture is decided elsewhere, from the clock.
import { Dw, DO, DX, DZ, LAMPS } from './lamps.js'
const { min, max, abs, floor, ceil, hypot, cos, sin } = Math
export const SIDE = 32, TURN = 16 // pixels to a square; how many turns there are for squares where nothing happens. One is taken every other frame, when no lamp's shadows are drawn
const ORDER = [0, 9, 4, 13, 6, 15, 2, 11, 12, 5, 8, 1, 10, 3, 14, 7] // squares take their turns a block at a time, sixteen blocks to the picture, so that whoever stands still need not be drawn in between
const SEEN = .9, STIR = .03, MOST = 4096 // how far something may drift before it is painted again, in pixels of the full-size picture; and before its shadow is, in metres
const FULL = 1.5, on = (p, o, i) => { const z = max(.35, p[2] + 1.6); o[i] = 800 + p[0] * 1800 / z; o[i + 1] = 478 - (p[1] - 1.7) * 1800 / z; o[i + 2] = 1800 / z }
// a person as a handful of capsules: from joint to joint, and how thick (metres), with room for coats, brims and whatever is in the hand
const LIMBS = [[0, 1, .25], [2, 3, .28], [4, 5, .15], [5, 6, .19], [7, 8, .15], [8, 9, .19], [3, 10, .27], [3, 12, .27], [10, 11, .24], [12, 13, .24]], JOINTS = 14

export function tiler(gl, made, texture) {
  const uDue = texture(76, 44, gl.R8, gl.RED, gl.UNSIGNED_BYTE), mask = new Uint8Array(76 * 44) // the squares being painted, for smoke and steam: they are laid over the light, and must not be laid twice over a square that has kept its old light
  const list = new Uint16Array(MOST * 4), buf = gl.createBuffer(), vao = gl.createVertexArray(); made.buf.push(buf); made.vao.push(vao)
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, list.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, false, 8, 0); gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(null)
  let owed = [], fading = [] // squares of the road: where something has moved since the reflection was last drawn, and where it is being eased over from the drawing before
  let W = 1, H = 1, gx = 1, gy = 1, off = [0, 0], res = FULL, due = new Uint8Array(1), ground = due, turnOf = due, whole = true, whole_ = true, n = 0, share = 1
  const folk = new Map(), kit = new Map(), trails = Array.from({ length: LAMPS.maps.length + 1 }, () => ({ left: [], stir: 0, idle: 0 }))

  // size and offset in pixels, r pixels to the unit; isGround(x, y) in units of the 1600 x 900 picture
  function fit(size, offset, r, isGround) {
    [W, H] = size; off = offset; res = r; gx = ceil(W / SIDE); gy = ceil(H / SIDE); due = new Uint8Array(gx * gy); ground = new Uint8Array(gx * gy); turnOf = new Uint8Array(gx * gy); whole = true
    for (let y = 0, i = 0; y < gy; y++) for (let x = 0; x < gx; x++, i++) { turnOf[i] = ORDER[min(3, floor(y * 4 / gy)) * 4 + min(3, floor(x * 4 / gx))]; for (let k = 0; k < 16 && !ground[i]; k++) if (isGround((off[0] + (x + (k & 3) / 4 + .1) * SIDE) / res, (off[1] + (y + (k >> 2) / 4 + .1) * SIDE) / res)) ground[i] = 1 }
  }
  const all = () => { whole = true }
  function box(x0, y0, x1, y1, wet) { // in units of the picture
    const a = max(0, floor((x0 * res - off[0] - 1) / SIDE)), b = min(gx - 1, floor((x1 * res - off[0] + 1) / SIDE)), c = max(0, floor((y0 * res - off[1] - 1) / SIDE)), d = min(gy - 1, floor((y1 * res - off[1] + 1) / SIDE))
    for (let y = c; y <= d; y++) for (let x = a, i = y * gx + a; x <= b; x++, i++) if (!wet || ground[i]) due[i] = 1 }
  const boxes = (l, wet) => { for (let i = 0; i < l.length; i += 4) box(l[i], l[i + 1], l[i + 2], l[i + 3], wet) }
  const ball = (x, y, z, r) => { const k = 1800 / max(.35, z + 1.6), a = 800 + x * k, b = 478 - (y - 1.7) * k; box(a - r * k, b - r * k, a + r * k, b + r * k) }
  // a long one is cut into lengths, so that a slanting shadow does not claim everything beside it
  const capsule = (s, a, b, r, out, floor_ = 1e9) => { const i = a * 3, j = b * 3, n = min(8, ceil(max(abs(s[i] - s[j]), abs(s[i + 1] - s[j + 1])) / 45)) || 1
    for (let k = 0; k < n; k++) { const u = k / n, v = (k + 1) / n, x0 = s[i] + (s[j] - s[i]) * u, x1 = s[i] + (s[j] - s[i]) * v, y0 = s[i + 1] + (s[j + 1] - s[i + 1]) * u, y1 = s[i + 1] + (s[j + 1] - s[i + 1]) * v, p = r * (s[i + 2] + (s[j + 2] - s[i + 2]) * u), q = r * (s[i + 2] + (s[j + 2] - s[i + 2]) * v), y = min(y0 - p, y1 - q); if (y > floor_) continue; out.push(min(x0 - p, x1 - q), y, max(x0 + p, x1 + q), min(floor_, max(y0 + p, y1 + q))) } }

  // where a point's shadow lands: on the ground, or on the diner's front if that comes first. From inside, only through the glass. No lamp reaches further than FAR metres.
  const FAR = 8, LONG = 8.7 // LONG: the diner, from its near corner to the end of the steps
  function lands(p, from, sun, inside, o) {
    const dx = sun ? -from[0] : p[0] - from[0], dy = sun ? -from[1] : p[1] - from[1], dz = sun ? -from[2] : p[2] - from[2]; if (dy > -1e-3) return false; let t = min(30, max(0, (p[1] - .1) / -dy)); if (!sun) t = min(t, max(0, FAR / max(.01, hypot(dx, dz)) - 1))
    const rx = p[0] - DO[0], rz = p[2] - DO[2], deep = rx * DZ[0] + rz * DZ[2], into = dx * DZ[0] + dz * DZ[2], w = -deep / (abs(into) < 1e-4 ? 1e-4 : into), along = (rx + dx * w) * DX[0] + (rz + dz * w) * DX[2], front = along > -.6 && along < LONG
    if (inside) { if (into < 1e-4 || !front) return false; const y = p[1] + dy * w; if (y < 1.5 || y > 3.15) return false } else if (into < -1e-4 && front && w > 0 && w < t && p[1] + dy * w < 3.6) t = w
    o[0] = p[0] + dx * t; o[1] = p[1] + dy * t; o[2] = p[2] + dz * t; return o[2] > -.9 }
  // whether the shadow of p falls on somebody who stands at c, and about where
  function across(p, c, from, sun, wide) { const dx = sun ? -from[0] : p[0] - from[0], dy = sun ? -from[1] : p[1] - from[1], dz = sun ? -from[2] : p[2] - from[2], t = ((c[0] - p[0]) * dx + (c[2] - p[2]) * dz) / max(1e-4, dx * dx + dz * dz); if (t < 0) return false
    hit[0] = p[0] + dx * t; hit[1] = p[1] + dy * t; hit[2] = p[2] + dz * t; return hypot(hit[0] - c[0], hit[2] - c[2]) < wide && hit[1] > -.3 && hit[1] < 2.2 }
  const hit = [0, 0, 0], marks = new Float32Array(6)
  const gap = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

  // People: as painted, with their joints. Each limb is kept account of by itself, so that a hand that stirs a cup does not bring the whole body and its shadows with it.
  // e.limb: where each limb was when it was last painted, and the boxes it filled. e.shade: the same for its shadow under each lamp.
  function people(list, wet) {
    for (const e of folk.values()) e.here = false
    for (const q of list) {
      const j = q.joints, M = q.frame, a = cos(M.yaw) * M.s, b = sin(M.yaw) * M.s, w = v => [M.x + a * v[0] + b * v[2], M.y + v[1] * M.s, M.z - b * v[0] + a * v[2]]
      const world = [w(j.H), w([j.H[0] + .13 * j.FH[2][0], j.H[1] + .13 * j.FH[2][1], j.H[2] + .13 * j.FH[2][2]]), w(j.nb), w(j.pel), w(j.SL), w(j.armL.e), w(j.armL.t), w(j.SR), w(j.armR.e), w(j.armR.t), w(j.legL.e), w(j.legL.t), w(j.legR.e), w(j.legR.t)], s = new Float32Array(JOINTS * 3); let x0 = 1e9, x1 = -1e9; for (let i = 0; i < JOINTS; i++) { on(world[i], s, i * 3); x0 = min(x0, s[i * 3] - .5 * s[i * 3 + 2]); x1 = max(x1, s[i * 3] + .5 * s[i * 3 + 2]) }
      const f = q.face || {}, near = q.z < 15 ? 1 : 0, mood = [(f.shut || 0) * near * 3, (f.open || 0) * near * 2, (f.gx || 0) * near * 3, (f.smile || 0) * near * 2, (f.brow || 0) * near * 2], dress = `${q.look.body}${q.pose.L}${q.pose.R}${q.bare}`
      let e = folk.get(q.id); if (!e) folk.set(q.id, e = { limb: LIMBS.map(() => ({ s: null, b: [] })), shade: trails.map(() => LIMBS.map(() => ({ a: null, b: null, on: [] }))) })
      const anew = dress !== e.dress || q.look !== e.look || q.coat !== undefined, look = anew || mood.some((v, i) => abs(v - e.mood[i]) > .34); e.dress = dress; e.look = q.look; if (look) e.mood = mood
      q.wet = !q.indoors || (q.dx ?? 0) > 6.3 || (M.x - DO[0]) * DZ[0] + (M.z - DO[2]) * DZ[2] > -1.75 // the wet road shows nobody further in than the seats by the window
      q.off = x1 * res < off[0] || x0 * res > off[0] + W; e.world = world; e.inside = q.indoors; e.off = q.off; e.here = true // off: out of the picture altogether
      const sill = q.indoors && (q.dx ?? 9) < 6.3 ? 520 : 1e9; let any = false; e.was = []
      LIMBS.forEach(([a, b, r], k) => { const L = e.limb[k], i = a * 3, j = b * 3
        if (anew || !L.s || look && !k || max(hypot(s[i] - L.s[0], s[i + 1] - L.s[1]), hypot(s[j] - L.s[2], s[j + 1] - L.s[3])) * FULL >= SEEN) { any = true; boxes(L.b); L.b = []; capsule(s, a, b, r * (q.look.b || 1) * M.s, L.b, sill); boxes(L.b); L.s = [s[i], s[i + 1], s[j], s[j + 1]] }
        for (const v of L.b) e.was.push(v) })
      LAMPS.maps.forEach((m, i) => { if (hypot(q.x - m.at[0], q.z - m.at[2]) > 4.6 || q.y > 5) return; const l = e.shade[i]; for (let k = 0; k < LIMBS.length; k++) trails[i].stir = max(trails[i].stir, l[k].a ? max(gap(l[k].a, world[LIMBS[k][0]]), gap(l[k].b, world[LIMBS[k][1]])) : 1) })
      // upside down in the wet road, whenever that is drawn and he has moved enough to show in a streak: where streakF in glsl.js puts each part, pulled out into a streak. The road's lowest rows all show the reflection's last one.
      if (wet && any && !e.owed) { e.owed = !e.upAt; for (let i = 0; i < JOINTS * 3 && !e.owed; i += 3) if (abs(s[i] - e.upAt[i]) > 2.5 || abs(s[i + 1] - e.upAt[i + 1]) > 6) e.owed = true } if (wet && e.owed) { const up = []; e.upAt = s; for (const [a, b] of [[0, 3], [3, 11], [3, 13], [2, 6], [2, 9]]) { const A = world[a], B = world[b], o = marks; on([A[0], -.36 * A[1], A[2]], o, 0); on([B[0], -.36 * B[1], B[2]], o, 3); const k = .22 * o[2] + 9, high = .75 * max(o[1], o[4]) + .09 * o[2] + 3, low = .75 * min(o[1], o[4]) - .04 * o[2] - 3; if (low > 690) continue; up.push(.75 * min(o[0], o[3]) - k, (low + 112) / 1.235 - 10, .75 * max(o[0], o[3]) + k, high > 670 ? 905 : (high - 112) / .765 + 10) } owed.push(...(e.up || []), ...up); e.up = up; e.owed = false }
    }
    for (const [id, e] of folk) if (!e.here) { boxes(e.was); if (e.up) owed.push(...e.up); folk.delete(id); trails.forEach((t, i) => { for (const l of e.shade[i]) if (l.on.length) { t.left.push(...l.on); t.stir = 1 } }) }
  }
  // the lamps whose shadows would look different by now
  function lamps() { trails.forEach(t => { t.idle++ }); const l = LAMPS.maps.map((_, i) => i).filter(i => trails[i].stir + (trails[i].idle > 45 ? STIR : 0) > STIR); for (const i of l) cast(i, LAMPS.maps[i].at, false); return l }
  // Its shadows have been drawn again: so is the ground they fall on, and where they fell before, with some room for the brush strokes round the edge.
  function cast(i, from, sun) { const t = trails[i]; boxes(t.left); t.left = []; t.stir = 0; t.idle = 0
    const stand = []; for (const e of folk.values()) if (e.here && !e.inside && !e.off) stand.push(e)
    const sheets = []; for (const [k, e] of kit) if (k.startsWith('news') && !e.off && e.seat) sheets.push([[e.at[3], e.at[7], e.at[11]], e.seat]) // a newspaper held out in front catches a shadow before whoever holds it does
    for (const e of folk.values()) { const near = sun || hypot(e.world[3][0] - from[0], e.world[3][2] - from[2]) < 4.8, l = e.shade[i], on_ = near && !e.inside ? stand.filter(o => o !== e && across(e.world[3], o.world[3], from, sun, 1.1)) : [], held = on_.length ? sheets.filter(([p]) => across(e.world[3], p, from, sun, .9)) : []
      LIMBS.forEach(([a, b, r], k) => { const L = l[k], A = e.world[a], B = e.world[b]; if (!near) { if (L.a) { boxes(L.on); L.on = []; L.a = null } return } if (L.a && max(gap(L.a, A), gap(L.b, B)) <= (on_.length ? STIR / 5 : STIR)) return
        boxes(L.on); L.on = []; L.a = A; L.b = B; for (const o of on_) if (across(A, o.world[3], from, sun, .5) && on(hit, marks, 0) === undefined && across(B, o.world[3], from, sun, .7)) { on(hit, marks, 3); capsule(marks, 0, 1, r + .1, L.on) } for (const [p, box] of held) if (across(A, p, from, sun, .45) || across(B, p, from, sun, .45)) L.on.push(...box); if (L.on.length) boxes(L.on); if (!lands(A, from, sun, e.inside, hit)) return; on(hit, marks, 0); if (!lands(B, from, sun, e.inside, hit)) return; on(hit, marks, 3); capsule(marks, 0, 1, r + (sun ? .28 : .14), L.on); boxes(L.on) }) } }

  // things: as laid out, each with the box it fits in. Big ones on the move take their shadows with them.
  function things(list, sun) {
    const count = new Map(); let rush = false; for (const e of kit.values()) e.here = false
    for (const { t, box: B } of list) { t.off = false; const k = count.get(t.thing) || 0; count.set(t.thing, k + 1); const key = t.thing + k, m = t.at; let e = kit.get(key), far = 0; if (e) { e.here = true; for (let i = 0; i < 12; i++) far = max(far, abs(m[i] - e.at[i])); if (far < 1e-5 && t.veil === undefined && e.veil === undefined) { t.off = e.off; t.wet = e.wet; t.seat = e.seat; continue } }
      const s = new Float32Array(24), c = [], long = max(B[3] - B[0], B[4] - B[1], B[5] - B[2]) > 1.4; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
      for (let i = 0; i < 8; i++) { const x = B[i & 1 ? 3 : 0], y = B[i & 2 ? 4 : 1], z = B[i & 4 ? 5 : 2], p = [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]]; c.push(p); on(p, s, i * 3); x0 = min(x0, s[i * 3]); x1 = max(x1, s[i * 3]); y0 = min(y0, s[i * 3 + 1]); y1 = max(y1, s[i * 3 + 1]) }
      const big = long && c.some(p => p[1] < 1.2) // stands on the ground: not a train overhead
      t.off = x1 * res < off[0] - 8 || x0 * res > off[0] + W + 8; if (e) e.off = t.off
      let deep = 1e9, high = -1e9; for (const p of c) { deep = min(deep, p[2]); high = max(high, p[1]) } t.seat = [x0, y0, x1, y1]; const din = (m[3] - DO[0]) * DZ[0] + (m[11] - DO[2]) * DZ[2], dax = (m[3] - DO[0]) * DX[0] + (m[11] - DO[2]) * DX[2]; t.wet = !t.off && (din > -1.75 || dax < 0 || dax > 6.3) && 478 + (1.7 + .36 * high) * 1800 / max(.35, deep + 1.6) > 600 // whether the wet road could show it
      if (e) { e.wet = t.wet; e.seat = t.seat }
      if (e) { let moved = 0; for (let i = 0; i < 24; i += 3) moved = max(moved, hypot(s[i] - e.s[i], s[i + 1] - e.s[i + 1])); if (moved * FULL < SEEN && t.veil === undefined && e.veil === undefined) continue; boxes(e.was) } else kit.set(key, e = { here: true })
      if (long) { rush = true; if (big && hypot(m[3] - LAMPS.maps[3].at[0], m[11] - LAMPS.maps[3].at[2]) < 9) trails[3].stir = 1 }
      const now = []; if (x1 - x0 < 200) now.push(x0, y0, x1, y1); else { const ax = B[3] - B[0] > B[5] - B[2] ? 0 : 2, N = 6; for (let k = 0; k < N; k++) { let a = 1e9, b = 1e9, d = -1e9, g = -1e9; for (let i = 0; i < 8; i++) { const v = [B[i & 1 ? 3 : 0], B[i & 2 ? 4 : 1], B[i & 4 ? 5 : 2]], u = i >> ax & 1; v[ax] = B[ax] + (B[ax + 3] - B[ax]) * (k + u) / N; on([m[0] * v[0] + m[1] * v[1] + m[2] * v[2] + m[3], m[4] * v[0] + m[5] * v[1] + m[6] * v[2] + m[7], m[8] * v[0] + m[9] * v[1] + m[10] * v[2] + m[11]], marks, 0); a = min(a, marks[0]); d = max(d, marks[0]); b = min(b, marks[1]); g = max(g, marks[1]) } now.push(a, b, d, g) } }
      if (long) for (const from of [sun, big && LAMPS.maps[3].at]) { if (!from) continue; let a = 1e9, b = 1e9, d = -1e9, f = -1e9, any = false; for (const p of c) if (lands(p, from, from === sun, false, hit)) { on(hit, marks, 0); any = true; a = min(a, marks[0]); d = max(d, marks[0]); b = min(b, marks[1]); f = max(f, marks[1]) } if (any) now.push(...big ? [min(a, x0), min(b, y0), max(d, x1), max(f, y1)] : [a - 20, b - 150, d + 20, f + 20]) } // a train's shadow falls on the street, and climbs whatever stands there
      const road_ = big ? [.75 * x0 - 12, .75 * y1 - 10, .75 * x1 + 12, 905] : []; owed.push(...(e.road || []), ...road_); e.road = road_ // and its reflection
      boxes(now); e.was = now; e.s = s; e.veil = t.veil; e.at = m; e.off = t.off; e.wet = t.wet; e.seat = t.seat }
    for (const [k, e] of kit) if (!e.here) { boxes(e.was); owed.push(...(e.road || [])); kit.delete(k) }
    return rush // whether something big is on the move: its shadow must not lag behind it
  }

  // The wet road, once people and things have been gone through. Whatever moved in the reflection just drawn is painted in this frame and the two after it, while the drawing before gives way to it.
  function road(wet, drawn) { if (!wet) { owed = []; fading = []; return } if (drawn) { fading = owed; owed = [] } boxes(fading, true) }

  // Everything marked goes into runs of squares; the rest take turns. beat: the frame's number.
  function seal(beat) {
    n = 0; const put = (x, y, w, h) => { list[n * 4] = x; list[n * 4 + 1] = y; list[n * 4 + 2] = w; list[n * 4 + 3] = h; n++ }; let some = 0
    if (!whole) { for (let i = 0; i < due.length; i++) { if (beat & 1 && turnOf[i] === (beat >> 1) % TURN) due[i] = 1; some += due[i] } if (some > due.length * .85) whole = true }
    if (whole) mask.fill(255); else for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) mask[y * 76 + x] = due[y * gx + x] * 255
    gl.bindTexture(gl.TEXTURE_2D, uDue); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 76, 44, gl.RED, gl.UNSIGNED_BYTE, mask)
    if (whole) { put(0, 0, W, H); share = 1 } else { share = some / due.length; for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) if (due[y * gx + x]) { const a = x; while (x + 1 < gx && due[y * gx + x + 1]) x++; if (n < MOST) put(a * SIDE, y * SIDE, (x + 1 - a) * SIDE, SIDE) } }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, list, 0, n * 4); due.fill(0); whole_ = whole; whole = false
  }
  // whether anybody within these boxes has to be drawn, with a square to spare all round for whatever sticks out. Asked after seal().
  const wanted = l => { if (whole_) return true; for (let i = 0; i < l.length; i += 4) { const a = max(0, floor((l[i] * res - off[0]) / SIDE) - 1), b = min(gx - 1, floor((l[i + 2] * res - off[0]) / SIDE) + 1), c = max(0, floor((l[i + 1] * res - off[1]) / SIDE) - 1), d = min(gy - 1, floor((l[i + 3] * res - off[1]) / SIDE) + 1); for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) if (mask[y * 76 + x]) return true } return false }
  const choose = (people, things) => { for (const q of people) q.idle = q.off || !wanted(folk.get(q.id).was); for (const t of things) t.idle = t.off || !wanted(t.seat) }
  const draw = () => { gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null) }
  const grounds = () => { for (let i = 0; i < due.length; i++) if (ground[i]) due[i] = 1 }
  return { uDue, choose, fit, all, box, ball, people, things, road, lamps, cast, seal, draw, grounds, get share() { return share } }
}
// The diner's window, in units of the picture: rain runs down it.
export const PANE = (() => { const o = [0, 0, 0], l = []; for (const x of [.74, 6.68]) for (const y of [1.5, 3.1]) { on(Dw(x, y, 0), o, 0); l.push([o[0], o[1]]) } return [min(...l.map(p => p[0])), min(...l.map(p => p[1])), max(...l.map(p => p[0])), max(...l.map(p => p[1]))] })()
