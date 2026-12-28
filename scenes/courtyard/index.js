// The courtyard, drawn. world.js says who is where; this puts them on the wall.
import { cast, house } from './world.js'
import { cloudAt, falling, wetness, flash, lying as snowNow } from './weather.js'
import { PEOPLE } from './people.js'
import { SPOTS, DOORS } from './spots.js'
import { poseOf, LYING, LAY, lying, box } from './motion.js'
import { ROOMS, ZONE, PERSON, W, H, ROOF, FL, F, LAND, CORNER, WING } from './place.js'
import { INK, CREAM, MUST, HOT, PINK, clamp, lerp, smooth } from './art.js'
import { Pen } from './pen.js'
import { figure } from './figure.js'
import { LIVE, FAST, BRISK } from './acts.js'
import { lightAt, yardSun } from './light.js'
import { stage } from './gl.js'
import * as T from './things.js'

const LAYERS = ['roof', 'back', 'front', 'again', 'wall', 'iron', 'yard', 'ours'], rooms = Object.values(ROOMS), mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))
// Where each room's front layer has any paint, in picture units.
function painted(bitmap) {
  const w = 800, h = 450, g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }), out = {}; g.drawImage(bitmap, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data
  for (const r of rooms) { const [x0, y0, x1, y1] = opening(r), b = [1e9, 1e9, -1, -1]; for (let y = Math.floor(y0 / 2); y < Math.min(h, y1 / 2); y++) for (let x = Math.floor(x0 / 2); x < Math.min(w, x1 / 2); x++) if (d[(y * w + x) * 4 + 3] > 0) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y) } out[r.id] = b[2] < 0 ? null : [Math.max(x0, b[0] * 2 - 3), Math.max(y0, b[1] * 2 - 3), Math.min(x1, b[2] * 2 + 5), Math.min(y1, b[3] * 2 + 5)] }
  return out
}
// The box round one window, a little generous: the wall covers the rest.
function opening(r) {
  if (!r.wing) return [r.x - 5, r.sill - r.h - 5, r.x + r.w + 5, r.sill + 16]
  const a = r.at(-3, -r.h - 4), b = r.at(r.inner + 3, -r.h - 4), c = r.at(r.inner + 3, 14), d = r.at(-3, 14); return [a[0], Math.min(a[1], b[1]), b[0], Math.max(c[1], d[1])]
}
const OURS = 5000 // from here on things are on our own side of the glass, and stay dry
const LATITUDE = 40.7, SHADOW = 116, VEIL = 204, DRESS = 52 // VEIL: added to a room's zone, whoever moves behind its drawn curtains.   SHADOW: whoever moves behind a drawn, lit shade.  DRESS: curtains and shades of an unlit room are seen by the light outside

export async function mount(canvas, signal, { asset }) {
  const get = async (name, premultiplyAlpha) => createImageBitmap(await (await fetch(asset(name), { signal })).blob(), { premultiplyAlpha, colorSpaceConversion: 'none' })
  const wanted = Promise.all([get('brush.png', 'none'), get('city.png', 'none'), ...LAYERS.map(n => get(n + '.webp', 'premultiply'))])
  const S = stage(canvas), [brush, city, ...art] = await wanted; if (signal.aborted) { S.dispose(); throw signal.reason }
  S.brush = S.load(brush, true, true); S.city = S.load(city, false, true)
  const painting = painted(art[LAYERS.indexOf('front')]), img = Object.fromEntries(LAYERS.map((n, i) => [n, S.load(art[i])])), pen = new Pen(90000)
  let calm = false
  // Full-size layers are mostly holes or air. Only the parts with paint on them are drawn: this is what keeps the graphics card quick.
  const part = (x0, y0, x1, y1) => pen.image(x0, y0, x1 - x0, y1 - y0, x0 / W, y0 / H, x1 / W, y1 / H)
  const bricks = [[], []] // the wall and the wing, cut round their windows
  { const top = 118, foot = 832, tile = (out, x, x1, holes) => { let y = out === bricks[1] ? 0 : top; for (const [a, b] of holes) { out.push([x, y, x1, a]); y = b } out.push([x, y, x1, out === bricks[1] ? H : foot]) }
    let x = 0; for (const c of [0, 1, 2, 3, 4, 5, 8]) { const col = rooms.filter(r => r.c === c), l = Math.max(...col.map(r => r.x)) + 5, q = Math.min(...col.map(r => r.x + r.w)) - 5; tile(bricks[0], x, l, []); tile(bricks[0], l, q, col.map(r => [r.sill - r.h + 5, r.sill - 5])); x = q } tile(bricks[0], x, CORNER, [])
    x = CORNER; for (let c = 6; c < 8; c++) { const col = rooms.filter(r => r.c === c), l = col[0].x + 5, q = col[0].x + col[0].w - 5; tile(bricks[1], x, l, []); tile(bricks[1], l, q, col.map(r => [Math.max(r.at(0, -r.h)[1], r.at(r.inner, -r.h)[1]) + 5, Math.min(r.at(0, 0)[1], r.at(r.inner, 0)[1]) - 5])); x = q } tile(bricks[1], x, W, []) }

  const iron = (x0, y0, x1, y1, half) => pen.image(x0, y0, x1 - x0, y1 - y0, half + (x0 - 260) / 560, (y0 - 230) / 560, half + (x1 - 260) / 560, (y1 - 230) / 560)

  // ---------------------------------------------------------------- light, one row per zone
  const zone = (i, mul, kind = 0, add = [0, 0, 0], sun = 1, pool, pm, k = 0) => { const z = S.zoneData, r = n => (n * 256 + i) * 4; z.set([...mul, kind], r(0)); z.set([...add, sun], r(1)); z.set(pool || [0, 0, 1, 1], r(2)); z.set([...(pm || [1, 1, 1]), k], r(3)) }
  function lights(L, homes, t) {
    const P = L.pal, one = [1, 1, 1], glow = 1 - smooth(0, 14, L.el), last = smooth(8, 24, L.el), soft = lerp(.25, 1, last) // the last sun is a few warm strokes, not a floodlight
    zone(ZONE.wall, P.out, 1, P.add, lerp(.6, 1, last)); zone(ZONE.roof, P.out, 2, P.add, soft); zone(ZONE.yard, P.out, 3, P.add); zone(ZONE.wing, P.out, 4, P.add); zone(ZONE.plain, one); zone(ZONE.front, P.out, 6, P.add, soft)
    { const s = mix3(P.out, [.64, .71, .88], .62 * L.dark); zone(ZONE.snow, s, 6, P.add, soft); zone(ZONE.snowRoof, s, 2, P.add, soft); zone(ZONE.snowYard, s, 3, P.add); zone(ZONE.snowWing, s, 4, P.add) } // snow keeps what light there is
    zone(ZONE.ours, mix3([.42, .46, .62], one, smooth(-9, 9, L.el)).map(v => v * (1 + .18 * smooth(15, 50, L.el))), 0)
    for (const r of rooms) {
      const h = homes[r.id], [lx, ly] = T.lampOf(r), k = r.k, pool = [lx, ly + 10, 74 * k + r.w * .12, 74 * k]
      let base, body, pm, on = 0, add = [0, 0, 0]
      const w = h.lamp ? h.warm : 0, dark = [P.room, mix3(P.room, one, .16 + .1 * (1 - L.dark))]
      if (h.lamp && !h.soft) { base = mix3(one, [.80, .73, .68], L.dark); body = mix3(one, [.95, .91, .86], L.dark); pm = [1.12, 1.05, .93]; on = L.dark * w }
      else if (h.soft) { base = mix3(one, [.58, .50, .50], L.dark); body = mix3(one, [.76, .68, .64], L.dark); pm = [1.02, .84, .66]; on = L.dark * w }
      else { [base, body] = dark; add = P.radd }
      if (h.lamp && w < 1) { base = mix3(dark[0], base, w); body = mix3(dark[1], body, w); add = P.radd.map(v => v * (1 - w)) }
      if (h.tv && L.el < 13 && w < 1) { const f = calm ? .5 : .5 + .5 * Math.sin(t * 2.1) * Math.sin(t * .73); base = mix3(mix3([.34, .44, .54], [.42, .54, .62], f), base, w); body = mix3(mix3([.60, .74, .80], [.74, .88, .92], f), body, w); add = P.radd.map(v => v * (1 - w)) }
      if (h.film) { base = [.2, .23, .3]; body = base; add = [0, 0, 0] }
      if (h.candles) { const f = calm ? 0 : .02 * Math.sin(t * 7.1) + .015 * Math.sin(t * 11.3); base = [.36 + f, .29, .40]; body = [1 + f, .82, .66]; add = [0, 0, 0] }
      zone(r.zone, base, 5, add, 0, pool, pm, on); zone(r.zone + PERSON, body, 5, add, 0, pool, pm && mix3(pm, one, .4), on * .6)
    }
    zone(SHADOW, [.06, .05, .04], 0, [.74, .57, .31], 0); zone(DRESS, mix3(P.out, P.room, .22), 6, P.add, soft)
    return glow
  }

  // ---------------------------------------------------------------- one person
  const round = new Map(), rounder = k => { const n = Math.round(k * 12); if (!round.has(n)) round.set(n, { ...PEOPLE.alice, expect: n / 12 }); return round.get(n) } // Alice, as the year goes on
  // Below twelve degrees or so nobody crosses the yard without a coat; when it freezes they have something round their necks as well.
  const coats = new Map(), COATS = ['#6b5a48', '#3d4c5a', '#74403c', '#4d5c46', '#84623c', '#443e58', '#55616a'], WOOL = [HOT, MUST, '#6fb3b0', CREAM, PINK]
  const coated = (who, temp) => { const key = who.id + (temp < 5); if (!coats.has(key)) { const c = COATS[who.seed % COATS.length], long = who.skirt !== undefined; coats.set(key, { ...who, coat: 1, top: c, topPat: undefined, slv: 1, vneck: undefined, tie: undefined, susp: undefined, apron: undefined, belt: who.fem ? '#2a222c' : undefined, ...(long && { skirt: Math.max(who.skirt, .27), flare: Math.min(who.flare ?? .13, .15), botc: c, pat: undefined }), ...(temp < 5 && { muffler: WOOL[who.seed % WOOL.length] }) }) } return coats.get(key) }
  let now = null
  // How somebody holds themselves, to the nearest third of a degree. It is worked out for every frame, but they are only drawn again when
  // it has changed: smooth while they move, and free while they are still.
  const GRID = { lean: 3, tilt: 3, dx: 8, dy: 8, drop: 400, swing: 300, d: 1, yaw: 40, face: 28, faceD: 1, grow: 30, sitK: 200, sit: 1 }, LIMBS = ['armN', 'armF', 'legN', 'legF']
  function still(pose) {
    let key = (pose.eyes || '') + '|' + (pose.mouth || '') + '|' + (pose.noLegs || 0) + (pose.prop ? 1 : 0) + (pose.over0 ? 1 : 0) + (pose.under ? 1 : 0)
    for (const n in GRID) { const v = pose[n]; if (v === undefined || v === null) continue; const q = Math.round(v * GRID[n]); pose[n] = q / GRID[n]; key += ',' + q }
    for (const n of LIMBS) { const a = pose[n]; if (a) { const o = []; for (let i = 0; i < a.length; i++) { const v = a[i]; if (v === undefined) { o.push(v); continue } const q = Math.round(v * 2.5); o.push(q / 2.5); key += ' ' + q } pose[n] = o } key += ';' }
    if (pose.sunk) key += Math.round(pose.sunk.at[1] * 4)
    if (pose.hip) { const a = Math.round(pose.hip[0] * 8), b = Math.round(pose.hip[1] * 8); pose.hip = [a / 8, b / 8]; key += a + ' ' + b }
    return key
  }
  const dressed = p => { const plain = p.id === 'alice' && now.expecting > .3 ? rounder(now.expecting) : PEOPLE[p.id]; return now.temp < 12.5 && (p.layer === 'yard' || p.layer === 'roof' || p.room === 'c4' || p.room?.[0] === 's') ? coated(plain, now.temp) : plain }
  function figureOf(p, who, pose, light) {
    const r = p.room && ROOMS[p.room], over = p.layer === 'over' && p.room !== 'c1' && p.room !== 'c4'; pen.zone = light
    const y = p.py + (pose.hip ? 0 : (pose.dy || 0) * p.k), x = p.px + (pose.hip ? 0 : (pose.dx || 0)), at = { x: pose.hip ? pose.hip[0] : x, y: pose.hip && pose.sit ? pose.hip[1] : p.py, y0: p.py, sill: r ? r.sill : p.py, d: pose.d ?? p.d, zone: light, place: p.place }
    return figure(pen, x, y, who.S * p.k, who, { d: p.d, ...pose, ...(over && pose.noLegs && { skirt: undefined, legs: undefined }), at })
  }
  // ---------------------------------------------------------------- what is in the picture, back to front
  // Everything is a thing with a stamp. While its stamp stays the same, the triangles on the card are used again; when it
  // changes, the thing is drawn afresh and the places it was and is now are painted again. Nothing else is touched.
  const kept = new Map(), hands = {}, lit = new Map(); let things = [], stale = [], pass = 0, order = false, last = null
  function put(at, key, stamp, paint, image = null, clip = null) {
    let k = kept.get(key); if (!k) { kept.set(key, k = { key, at, box: null, b: null, image }); order = true }
    k.seen = pass; if (k.at !== at) { k.at = at; order = true; if (k.box) stale.push(k.box) }
    if (k.stamp === stamp) return
    k.stamp = stamp; pen.clear().seed(key.length * 13 + key.charCodeAt(key.length - 1)); paint(); let box = pen.m ? pen.box() : null
    if (box && clip) { box = [Math.max(box[0], clip[0]), Math.max(box[1], clip[1]), Math.min(box[2], clip[2]), Math.min(box[3], clip[3])]; if (box[0] >= box[2] || box[1] >= box[3]) box = null }
    if (k.box) stale.push(k.box); if (box) { k.b = S.thing(pen, k.b); k.ours = at >= OURS; stale.push(box) } k.box = box
  }
  // Rectangles that overlap or nearly touch are cheaper painted as one.
  function gather(list) {
    const area = r => (r[2] - r[0]) * (r[3] - r[1]) + 900, out = []
    for (let r of list) { for (let i = 0; i < out.length; i++) { const q = out[i], u = [Math.min(r[0], q[0]), Math.min(r[1], q[1]), Math.max(r[2], q[2]), Math.max(r[3], q[3])]; if (area(u) < (area(r) + area(q)) * 1.04) { out.splice(i, 1); r = u; i = -1 } } out.push(r) }
    return out
  }
  const TILES = 60 // the slow work of the sun: every part is painted again at least this many twentieths of a second apart

  function draw(frame) {
    const l = frame.local, t = l.day * 86400 + l.ms / 1000, L = lightAt(frame, LATITUDE, cloudAt(frame)), rain = falling(frame.today, l.ms), wet = wetness(frame.today, l.ms), hosed = frame.today.marks.reduce((k, m) => m.name === 'hose' ? Math.max(k, .5 * clamp((l.ms - m.from) / 1.5e5) * clamp((m.to + 27e5 - l.ms) / 16e5)) : k, 0), all = cast(frame), homes = house(frame, all)
    now = frame.today
    const step = last === null ? 1e9 : frame.time - last, whole = step < 0 || step > 150; last = frame.time; pass++; stale = []
    // Time as an animator counts it, in steps of `ms`. `by` keeps people from all moving on the same frame.
    const tick = (ms, by = 0) => (Math.floor((l.ms + by) / ms) * ms - by) / 1000 + l.day * 86400
    const glow = lights(L, homes, tick(100)), on = layer => all.filter(p => p.layer === layer), wind = calm ? .35 : .55 + .35 * Math.sin(t * .061) * Math.sin(t * .023 + 1), warm = Math.round(L.dark * 100) / 100
    for (const r of rooms) { const z = S.zoneData, was = lit.get(r.id), i = [r.zone, r.zone + PERSON, r.zone + 768]; let off = 0; const sum = [...z.subarray(r.zone * 4, r.zone * 4 + 3), ...z.subarray((r.zone + PERSON) * 4, (r.zone + PERSON) * 4 + 3), z[(r.zone + 768) * 4 + 3]]; if (was) for (let k = 0; k < 7; k++) off = Math.max(off, Math.abs(was[k] - sum[k])); if (!was || off > .006) { lit.set(r.id, sum); stale.push(opening(r)) } }
    const people = (layer, at, zone, clip) => { for (const p of layer) person(at(p), p, zone(p), clip?.(p)) }
    const person = (at, p, zone, clip, tag = '', much = 1) => {
      const live = LIVE[p.walking ? p.carrying : p.doing], who = dressed(p), pose = poseOf(p, who, calm ? tick(200) : FAST[p.doing] ? tick(FAST[p.doing]) : p.walking || BRISK.has(p.doing) ? t : tick(50, who.seed % 3 * 17), p.px, p.py), beat = live ? tick(calm ? 200 : live) : 0
      put(at, p.id + tag, `${still(pose)} ${pose.hip ? '' : Math.round(p.px * 8) + ' ' + Math.round(p.py * 8)} ${p.place} ${p.doing} ${zone} ${beat} ${who.muffler ? 2 : who.coat ? 1 : 0} ${p.brolly ? p.brolly.toFixed(2) : ''} ${much} ${p.layer === 'over' && homes[p.room] ? homes[p.room].warm : ''}`, () => { const n = pen.n; hands[p.id] = figureOf(p, who, pose, zone); if (much < 1) pen.fade(n, much) }, null, clip)
    }
    // the sky is the bare ground; then the roof, and whoever is up there
    put(1000, 'roof', 0, () => { pen.zone = ZONE.roof; pen.image(0, 0, W, 172, 0, 0, 1, 1) }, img.roof)
    const up = on('roof'), open = up.some(p => p.kind !== 'door') ? 1 : homes.hut
    const lamp = warm > .05 && open && !homes.cut ? warm : 0
    put(1010, 'hut', `${open > 0} ${lamp}`, () => { if (open) { pen.zone = lamp ? ZONE.plain : ZONE.roof; pen.rect(112, 95, 36, 38, lamp ? '#f7d27a' : '#4a3a48', lamp ? .9 * lamp : 1) } })
    put(1039, 'hut door', open, () => { const w = lerp(36, 9, open); pen.zone = ZONE.roof; pen.rect(112, 94, w, 39, '#2f5a5c'); pen.rule(112 + w, 94, 112 + w, 133, 1.1) })
    const fed = all.some(p => p.doing === 'pigeons'), flying = L.el > 0 && all.some(p => p.place === 'roof.feed'), sky = calm ? tick(100) : t
    if (flying) for (let i = 0; i < T.BIRDS; i++) put(1020 + i, 'bird' + i, sky, () => { pen.zone = ZONE.roof; T.bird(pen, sky, i, i ? undefined : now.white ? '#fbf6ea' : '#8d9aa6') })
    put(1030, 'perch', `${tick(calm ? 150 : 50)} ${fed} ${L.el > -5}`, () => { pen.zone = ZONE.roof; T.perched(pen, tick(calm ? 150 : 50), L, fed, now.white && !flying) })
    people(up, p => p.kind === 'door' ? 1035 : 1040 + p.px / 100, () => ZONE.roof, p => p.kind === 'door' ? [112, 93, 148, 134] : null)
    const show = now.marks.find(m => m.name === 'fireworks' && l.ms >= m.from && l.ms < m.to); if (show) put(990, 'fireworks', calm ? tick(100) : t, () => { pen.zone = ZONE.plain; T.fireworks(pen, (l.ms - show.from) / 1000, calm) })
    if (all.some(p => p.doing === 'kite' && p.act > .8) && hands.marco?.n) { const k = calm ? tick(200) : t; put(1038, 'kite', k, () => { pen.zone = ZONE.roof; T.kite(pen, hands.marco.n, k) }) }
    put(1090, 'crate', 0, () => { pen.zone = ZONE.roof; pen.slab(690, ROOF - 4, 34, 24, MUST) })
    // rooms: what is behind, who is in them, what stands in front. A floor at a time from the top, so that each
    // floor covers any foot that hangs down out of the one above.
    for (const r of rooms) {
      const h = homes[r.id], base = 2000 + r.r * 100, box = opening(r), busy = h.candles || h.tv || h.film, slow = busy ? tick(calm ? 400 : 100) : 0, who = h.here.map(p => p.place + p.doing + Math.round(T.near(p) * 10)).join()
      const coat = h.coat ?? 1, now_ = coat < 1 ? (h.paint + 1) % 2 : h.paint % 2; put(base, r.id + ' back' + now_, 0, () => { pen.zone = r.zone; part(...box) }, now_ ? img.again : img.back)
      if (coat > 0 && coat < 1) put(base + 1, r.id + ' coat', Math.round(coat * 60), () => { pen.zone = r.zone; const n = 9, dy = (box[3] - box[1]) / n; for (let i = 0; i < n; i++) part(box[0], box[1] + i * dy, box[0] + (box[2] - box[0]) * clamp(coat + .07 * Math.sin(i * 2.6 + r.zone)), box[1] + (i + 1) * dy) }, h.paint % 2 ? img.again : img.back)
      const alive = busy ? slow : r.id === 'a1' ? tick(150) : 0
      put(base + 10, r.id + ' behind', `${alive} ${h.lamp && Math.round(h.warm * 8)} ${h.tv} ${h.candles} ${h.sheets} ${who} ${L.el < 13} ${l.day}`, () => { pen.zone = r.zone; pen.seed(r.zone); T.behind(pen, r, h, alive || t, { ...L, now }); if (h.lamp && L.el < 13) { const n = pen.n; T.cone(pen, r); if (h.warm < 1) pen.fade(n, h.warm) } }, null, box)
      if (DOORS[r.id]) { put(base + 14, r.id + ' doorway', h.door > 0, () => { pen.zone = r.zone; T.doorway(pen, r, DOORS[r.id], h.door) }, null, box); put(base + 17, r.id + ' leaf', h.door, () => { pen.zone = r.zone; T.leaf(pen, r, DOORS[r.id], h.door) }, null, box) }
      people(h.here.filter(q => q.layer === 'room'), p => base + 20 + p.z, () => r.zone + PERSON, () => box)
      { const next = homes[(r.id[0] === 'b' ? 'c' : r.id[0] === 'c' ? 'b' : '') + r.id[1]]; if (next) for (const p of next.here) if (p.walking && p.layer === 'room' && Math.abs(p.px - 400) < 44) person(base + 20 + p.z, p, r.zone + PERSON, box, ' next') } // half through the wall between two windows
      if (r.stairs) for (const [n, tag] of [[r.r - 1, ' up'], [r.r + 1, ' down']]) for (const p of homes['s' + n]?.here || []) if (p.py > box[1] && p.py - PEOPLE[p.id].S < box[3]) person(base + 21.5, p, r.zone + PERSON, box, tag) // on the stairs: head in one window and feet in the next, behind the sloping ceiling
      for (const [room, kind, place, doing] of LYING) if (room === r.id) { const used = h.here.some(p => p.doing === doing && p.hold > .5 && Math.abs(SPOTS[p.place]?.u - LAY[place][0]) < 60 || p.carrying === doing); put(base + 41, r.id + ' ' + kind, used, () => { if (used) return; pen.zone = r.zone + PERSON; T.lie(pen, kind, r, LAY[place], lying) }, null, box) }
      if (painting[r.id]) put(base + 40, r.id + ' front', 0, () => { pen.zone = r.zone; part(...painting[r.id]) }, img.front)
      const lively = busy ? slow : T.STIR[r.id]?.(h) ? tick(r.id === 'd4' ? 50 : 100) : 0
      put(base + 50, r.id + ' table', `${lively} ${h.candles} ${h.sheets} ${who} ${h.laid?.kind} ${h.laid?.k}`, () => { pen.zone = r.zone + PERSON; pen.seed(r.zone * 3); T.before(pen, r, h, lively || t) }, null, box)
      const by = h.tv || h.candles ? 1 : h.lamp ? h.warm : 0 // the light on the curtains: from outside, or from the lamp behind them
      put(base + 60, r.id + ' dress', `${by} ${h.drawn} ${h.shade} ${h.blinds} ${h.door}`, () => { const dress = zone => { pen.zone = zone; pen.seed(r.zone * 3); if (r.id === 'c4') T.door(pen, r, h.door); else T.dressing(pen, r, h) }; if (by < 1) dress(DRESS); if (by) { const n = pen.n; dress(r.zone); if (by < 1) pen.fade(n, by) } }, null, r.id === 'c4' ? null : box)
      const dimmer = k => Math.round(clamp(k) * 12) / 12
      if (r.id === 'b3' && h.lamp && h.shade > 90) for (const p of h.here) person(base + 70, p, SHADOW, box, ' shadow', dimmer((h.shade - 90) / 14))
      else if (h.shut) { zone(r.zone + VEIL, [.05, .04, .05], 0, T.curtain(r.id).map((v, i) => v * [.5, .43, .42][i]), 0); for (const p of h.here) if (p.layer === 'room') person(base + 70, p, r.zone + VEIL, box, ' shadow', dimmer((h.drawn - .84) / .16)) } // people moving behind drawn curtains
      if (h.lamp || h.candles) { const al = Math.round(42 * (.35 + .65 * glow) * (h.candles ? .6 : 1) * (1 - .5 * h.drawn) * (h.lamp ? h.warm : 1)) / 100; put(3010, r.id + ' spill', al, () => { pen.zone = ZONE.plain; pen.seed(r.zone * 5); T.spill(pen, r, al) }) }
    }
    // the wall, with holes where the windows are
    bricks.forEach((list, i) => list.forEach((b, j) => put(3000, 'brick' + i + ' ' + j, 0, () => { pen.zone = i ? ZONE.wing : ZONE.wall; part(...b) }, img.wall)))
    put(3020, 'ladders', 0, () => { pen.zone = ZONE.front; iron(370, 262, 432, 690, .5) }, img.iron)
    // people at the sills, with the sill in front of them; and whoever is on the way out over one, half in and half out
    for (const p of all) if (p.out) person(3100, { ...p, layer: 'over' }, lean(p, L, homes), null, ' out', Math.round(p.out * 24) / 24)
    for (const p of on('over')) { const door = p.room === 'c1' || p.room === 'c4', r = ROOMS[p.room]; person(3100, p, door || !homes[p.room].lamp ? lean(p, L, homes) : r.zone + PERSON); if (!door) put(3110, r.id + ' sill', 0, () => { pen.zone = r.wing ? ZONE.wing : ZONE.wall; T.sill(pen, r) }) }
    // the fire escape
    const y0 = LAND.y(0)
    const bloom = l.yearDay > 118 && l.yearDay < 305 // geraniums do not care for frost: stalks in winter, and the boxes come in
    put(3200, 'pots', bloom, () => { pen.zone = ZONE.front; for (const [x, s, k] of [[392, 1.1, 0], [414, .9, HOT], [440, 1.15, 0], [468, 1, PINK], [494, 1.2, 0], [518, .95, MUST]]) !bloom ? T.leaves(pen, x, y0, s * .8, '#7d7452') : k ? T.blooms(pen, x, y0, s * 1.15, k) : T.leaves(pen, x, y0, s * 1.15) })
    if (bloom) put(3201, 'boxes', 0, () => { pen.zone = ZONE.front; const r = ROOMS.f1, w = ROOMS.h1; T.blooms(pen, r.x + 24, r.sill + 2, 1.1, HOT); T.leaves(pen, ...w.at(24, 1), 1.4); T.blooms(pen, ...w.at(50, 1), 1.3, PINK) })
    const rainOn = !!rain; // Both cats know about rain. The landing cat goes in at Odessa's window and watches from there; the other is off along the shed.
    const inn = now.spells.reduce((k, s) => s.hard < .3 || l.ms < s.from || l.ms > s.to + 5e5 ? k : Math.max(k, Math.min((l.ms - s.from - 9000) / 1300, (s.to + 5e5 - l.ms) / 1300)), 0), dry_ = inn <= 0, catT = tick(50)
    if (l.hour > 5.6 && l.hour < 22.4) { if (dry_) put(3210, 'cat 1', tick(100, 30), () => { pen.zone = ZONE.front; T.cat(pen.seed(4), 366, y0 - 9, 25, -1, INK, tick(100, 30), 3) }); else if (inn < 1) put(3210, 'cat 1 runs', catT, () => { pen.zone = ZONE.front; T.catRun(pen, 366 - 24 * inn, y0 - 1 - 14 * inn, 17, rainOn ? -1 : 1, INK, catT) }); else put(2046, 'cat 1 in', tick(100, 30), () => { pen.zone = ROOMS.b0.zone; T.cat(pen.seed(4), 342, ROOMS.b0.sill + 1, 24, 1, INK, tick(100, 30), 3) }) }
    if (now.jar >= 0 && l.yearDay > 100 && l.yearDay < 310) put(3203, 'jar', now.jar, () => { pen.zone = ZONE.front; T.blooms(pen, 393, LAND.y(2), 1.2, now.jar > 4 ? '#a8744e' : now.jar % 2 ? PINK : HOT) }) // what James brought her
    if (now.family && bloom) put(3204, 'Milena’s box', 0, () => { pen.zone = ZONE.front; const r = ROOMS.h3; T.blooms(pen, ...r.at(18, 1), 1.3, MUST); T.blooms(pen, ...r.at(34, 1), 1.2, HOT); T.leaves(pen, ...r.at(52, 1), 1.2) })
    people(on('land'), p => 3300 + p.py / 100, p => lean(p, L, homes))
    for (let r = 0; r < 4; r++) put(3400, 'rail' + r, 0, () => { pen.zone = ZONE.front; iron(260, LAND.y(r) - 42, 540, LAND.y(r) + 26, 0) }, img.iron)
    if (homes.drop > 0) put(3289, 'drop ladder', homes.drop, () => { pen.zone = ZONE.front; const y = LAND.y(3) + 74 - 88 * (1 - homes.drop), c = '#221c28'; for (const x of [292, 302]) pen.rule(x, Math.max(y, LAND.y(3) + 6), x, y + 88, 1.9, c); for (let i = 0; i < 9; i++) { const q = y + i * 10.5 + 4; if (q > LAND.y(3) + 6) pen.rule(292, q, 302, q, 1.6, c) } })
    put(3290, 'last ladder', 0, () => { pen.zone = ZONE.front; iron(282, LAND.y(3) + 26, 312, LAND.y(3) + 82, 0) }, img.iron)
    T.LINES.forEach((_, i) => { const { k, end } = homes.lines[i], moving = k > 0 && k < 1, q = moving && !calm ? tick(50) : tick(calm ? 200 : 66, i * 17), n = now.birthday ? 0 : now.wash === 1 ? 0 : 1 + (l.day * 5 + i * 3) % 7; put(3500, 'line' + i, k ? `${q} ${k} ${n}` : 'bare', () => { pen.zone = ZONE.front; T.washing(pen, T.hung(i, n), k, q, rain ? wind * 1.5 : wind, end) }) })
    // Snow that has settled, in every place a hand could wipe it off.
    const deep = Math.round(snowNow(now, l.ms) * 4) / 4, cap = Math.min(1, deep / 7)
    if (deep > 0) {
      put(1005, 'snow roof', deep, () => { pen.zone = ZONE.snowRoof; T.snowRoof(pen, cap) })
      put(3112, 'snow sills', deep, () => { for (const r of rooms) { pen.zone = r.wing ? ZONE.snowWing : ZONE.snow; T.snowSill(pen, r, cap) } })
      put(3111, 'snow top', deep, () => { pen.zone = ZONE.snow; T.snowTop(pen, cap) }); put(4911, 'snow shed', deep, () => { pen.zone = ZONE.snowYard; T.snowShed(pen, cap) })
      put(3402, 'snow iron', deep, () => { pen.zone = ZONE.snow; T.snowIron(pen, cap) })
      const open = homes.dug.clean > .5 || homes.dug.front > 0; put(4001, 'snow yard', `${deep} ${open}`, () => { pen.zone = ZONE.snowYard; T.snowYard(pen, cap, open) }); if (homes.dug.clean || homes.dug.front) put(4001.5, 'dug', `${homes.dug.clean} ${homes.dug.front} ${deep}`, () => T.dug(pen, homes.dug, cap))
      put(4899.4, 'snow tree', deep, () => { pen.zone = ZONE.snow; T.snowTree(pen, cap) })
    }
    { const m = now.marks.find(m => m.name === 'snowman' && l.ms >= m.from && l.ms < m.to); if (m) { const k = m.k ? 1 : Math.round(clamp((l.ms - m.from) / (m.done - m.from)) * 60) / 60, melt = 1 - clamp((deep - 1) / 3); if (k > 0) put(4861.5, 'snowman', k + ' ' + Math.round(melt * 10), () => { pen.zone = ZONE.snow; T.snowman(pen, k, melt) }) } }
    T.festive(l, L).forEach(([at, key, stamp, paint]) => put(at, key, stamp === 'dusk' ? L.el < 10 : stamp, () => { pen.zone = ZONE.front; paint(pen) }))
    // the yard
    put(4000, 'yard', 0, () => { pen.zone = ZONE.yard; pen.image(0, 805, W, 100, 0, 0, 1, .5) }, img.yard)
    const pool = Math.round((.4 + .6 * glow) * 50) / 50, damp = Math.round(Math.max(wet.ground, hosed) * 25) / 25
    if (damp) { // the paving darkens, puddles stand, and lit windows lie in them
      put(4002, 'wet', damp, () => { pen.zone = ZONE.plain; pen.fill([[0, 823], [600, 823], [1292, 823], [1420, 862], [1600, 905], [1600, 905], [0, 905]], '#1c2c36', .3 * damp) })
      const c = L.pal.up.map((v, i) => Math.round(255 * lerp(v, L.pal.low[i], .5))), hue = '#' + c.map(v => (v >> 3 << 3).toString(16).padStart(2, '0')).join(''); put(4003, 'puddles', damp + hue, () => { pen.zone = ZONE.plain; T.puddles(pen, damp, hue) })
      const lit_ = ['d4', 'e4', 'f4'].filter(id => homes[id].lamp), al = Math.round(.5 * damp * L.dark * 20) / 20; if (al) put(4004, 'shine', al + lit_.map(id => id + homes[id].warm).join(), () => { pen.zone = ZONE.plain; for (const id of lit_) T.shine(pen, ROOMS[id].x, ROOMS[id].x + ROOMS[id].w, al * homes[id].warm) })
      if (rain && rain.kind !== 'snow' && !calm) put(4012, 'rings', tick(200), () => { pen.zone = ZONE.plain; T.rings(pen, tick(200), rain.k) })
    }
    if (homes.d4.film) { const k = tick(calm ? 400 : 100), f = Math.round((calm ? .5 : .5 + .5 * Math.sin(k * 1.9) * Math.sin(k * .71)) * 10) / 10; put(4010, 'pool f', f, () => { pen.zone = ZONE.plain; pen.fill([[566, 824], [804, 824], [880, 872], [500, 872]], '#8fa9b8', .3 + .16 * f) }) }
    if (homes.d4.lamp) put(4010, 'pool d', pool * homes.d4.warm, () => { pen.zone = ZONE.plain; pen.fill([[596, 824], [790, 824], [836, 862], [570, 862]], '#c9a25e', .55 * pool * homes.d4.warm) })
    const ajar = homes.c4.door; if (homes.c4.lamp && ajar) put(4010, 'pool c', `${pool * homes.c4.warm} ${ajar}`, () => { const x = lerp(500, 430, ajar); pen.zone = ZONE.plain; pen.fill([[x, 834], [500, 834], [560, 880], [lerp(540, 410, ajar), 880]], '#c9a25e', .5 * pool * homes.c4.warm * Math.min(1, ajar * 3)) })
    const yard = on('yard'), at = n => yard.find(p => p.place === 'yard.' + n)
    { const k = homes.kit, sat = at('t1')?.hold > .5 && at('t2')?.hold > .5; for (const [side, x] of [['left', 870], ['right', 938]]) if (k[side]) put(4860, side + ' crate', k[side], () => { pen.zone = ZONE.front; const n = pen.n; box(pen, x, lerp(850, 870, k[side])); if (k[side] < .25) pen.fade(n, k[side] * 4) })
      if (k.table) put(4869.5, 'card table', `${k.table} ${sat}`, () => { pen.zone = ZONE.front; const n = pen.n; T.cardTable(pen, 904, 872, k.table, sat); if (k.table < .2) pen.fade(n, k.table * 5) }) }
    put(4020, 'tree shade', 0, () => { pen.zone = ZONE.yard; pen.fill(oval(1038, 888, 36, 6), '#2c4450', .5) })
    for (const p of yard) put(4021, p.id + ' shade', `${p.px} ${p.py}`, () => { pen.zone = ZONE.yard; pen.fill(oval(p.px + 6, p.py + 1, 28 * p.k, 5), '#2c4450', .5) })
    put(4860, 'can 1', 0, () => { pen.zone = ZONE.front; T.ashcan(pen, 596, 860, 0) }); put(4866, 'can 2', 0, () => { pen.zone = ZONE.front; T.ashcan(pen, 630, 866, -.16) })
    const spot = (i, x, y) => { zone(ZONE.body + 100 + i, ...sunlit(x, y, L, homes)); return ZONE.body + 100 + i }
    { const z = spot(0, 1034, 886); put(4886, 'trunk', 0, () => { pen.zone = z; T.trunk(pen) }) }
    people(yard, p => 4000 + p.py, p => { const i = ZONE.body + index[p.id]; zone(i, ...sunlit(p.px, p.py, L, homes)); return i })
    const [a, b] = ['rope1', 'rope2'].map(at); if (a && b) { const z = spot(1, 1206, 884); put(4884.5, 'rope', t, () => { pen.zone = z; if (hands[a.id]?.n && hands[b.id]?.n) T.rope(pen, hands[a.id].n, hands[b.id].n, t, ...[Math.min(a.come, b.come), Math.min(...[a, b].map(p => /^turnRope/.test(p.doing) ? p.act : 0))].map(k => k * k * (3 - 2 * k))) }) }
    const [c, d] = ['ball1', 'ball2'].map(at); if (c && d) { const z = spot(2, 835, 878); put(4878.5, 'ball', t, () => { pen.zone = z; if (hands[c.id]?.f && hands[d.id]?.f) T.ball(pen, hands[c.id].f, hands[d.id].f, t) }) }
    // The tree of heaven: out in May, turning from the middle of September, bare by the end of November.
    const green = Math.round(clamp(l.yearDay < 200 ? (l.yearDay - 105) / 35 : (330 - l.yearDay) / 45) * 20) / 20, turn = Math.round(clamp((l.yearDay - 246) / 46) * 20) / 20
    { const gust = Math.floor(l.ms / (calm ? 200 : 50)); T.BOUGHS.forEach((_, i) => { const key = 'bough ' + i; put(4900 + i, key, green + ' ' + turn, () => T.bough(pen, i, green, turn)); const k = kept.get(key); if (k.box && k.gust !== gust && (gust + i) % 2 === 0) { k.gust = gust; stale.push([k.box[0] - 9, k.box[1] - 9, k.box[2] + 9, k.box[3] + 9]) } }) }
    const fall_ = clamp((l.yearDay - 254) / 26) * clamp((336 - l.yearDay) / 24); if (fall_ > 0) {
      const lie = Math.round(fall_ * 90 * (1 - .75 * homes.swept)); put(4006, 'litter', lie, () => { pen.zone = ZONE.front; T.litter(pen, lie) })
      for (let i = 0; i < 5; i++) { const every = (9 + 5 * i) / (.3 + fall_) / (.5 + now.wind), n = Math.floor(t / every + i * .37), q = (t / every + i * .37 - n) * every / 6.5; if (q < 1 && !calm) put(4898.5, 'leaf' + i, t, () => { pen.zone = ZONE.front; T.falling(pen, n * 5 + i, q, wind) }) }
    }
    put(4910, 'shed', 0, () => { pen.zone = ZONE.yard; pen.image(0, 805, 480, 100, 0, .5, .3, 1) }, img.yard)
    const stuck = now.marks.find(m => m.name === 'cat' && l.ms >= m.from && l.ms < m.to), up2 = stuck ? Math.ceil(clamp(Math.min(l.ms - stuck.from, stuck.to - l.ms) / 2000) * 20) / 20 : 0
    if (up2) put(4899, 'cat up', `${tick(100, 70)} ${up2}`, () => { pen.zone = ZONE.front; const n = pen.n; T.cat(pen.seed(2), 1034, 668, 22, 1, '#e8c9a0', tick(100, 70), 1); if (up2 < 1) pen.fade(n, up2) })
    if (dry_) put(4920, 'cat 2', tick(100, 70), () => { pen.zone = ZONE.plain; T.cat(pen.seed(2), 368, 838, 30, 1, INK, tick(100, 70), 1) })
    if (inn > 0 && inn < 4) put(4920, 'cat 2 runs', catT, () => { pen.zone = ZONE.plain; T.catRun(pen, 360 - 100 * inn, 838 - 6 * inn, 19, rainOn ? -1 : 1, INK, catT) })
    for (const s of homes.small) {
      if (s.kind === 'cat') { // in from the alley, a sit by the ashcans, and off behind the shed
        const back = s.k % 2, x0 = back ? 420 : 1340, x1 = back ? 1340 : 420, stop = 664, a = Math.abs(stop - x0) / 74, b = Math.abs(x1 - stop) / 74, wait = 38 - a - b, d = back ? 1 : -1, sits = s.t > a && s.t < a + wait, x = s.t < a ? x0 + d * 74 * s.t : stop + d * 74 * (s.t - a - wait), y = 856 + 8 * Math.sin(x / 190)
        put(4000 + y, sits ? 'night cat' : 'night cat runs', sits ? tick(100, 11) : catT, () => { pen.zone = ZONE.front; const c = '#e8c9a0'; sits ? T.cat(pen.seed(4), stop, 864, 24, d, c, tick(100, 11), 3) : T.catRun(pen, x, y, 17, d, c, catT * .7) })
      }
      if (s.kind === 'steam') { const [x, y] = s.k % 2 ? [1251, 80] : [222, 86]; put(880, 'steam', tick(66), () => { pen.zone = ZONE.roof; T.chimney(pen, x, y, s.t, 34, now.wind) }) }
    }
    const van = now.marks.find(m => m.name === 'van' && l.ms >= m.from && l.ms < m.to)
    if (van) { const a = (l.ms - van.from) / 1000, b = (van.to - l.ms) / 1000, q = smooth(0, 11, Math.min(a, b)), down = smooth(14, 17, Math.min(a, b)), x = 1328 + 330 * (1 - q), z = spot(3, 1400, 897); put(4899.2, 'van', q < 1 || down > 0 && down < 1 ? t : 0, () => { pen.zone = z; T.van(pen, x, down, t, q > 0 && q < 1) }) }
    const hose = yard.find(p => p.doing === 'hose' && p.hold !== undefined); if (hose?.act > .8 && hands.stan?.n) { put(4884.3, 'water', calm ? tick(200) : t, () => { pen.zone = ZONE.front; T.jet(pen, hands.stan.n, calm ? tick(200) : t) }); }
    if (hose) put(4030, 'hosepipe', T.near(hose), () => { pen.zone = ZONE.front; const n = pen.n; pen.ln([[530, 846], [560, 868], [620, 880], [676, 892], [716, 884]], 3, '#4d7a52'); pen.fade(n, T.near(hose)) })
    const up_ = yard.find(p => p.doing === 'upladder' && !p.walking); if (up_) put(4884.2, 'ladder', T.near(up_), () => { pen.zone = ZONE.front; const n = pen.n; for (const k of [-9, 9]) pen.rule(1058 + k, 886, 1046 + k, 690, 2.6, '#c98a4a'); for (let i = 1; i < 15; i++) pen.rule(1050 - i * .8 + 0, 886 - i * 13, 1067 - i * .8, 886 - i * 13, 1.8, '#c98a4a'); pen.fade(n, T.near(up_)) })
    // our own window
    ;[[0, 0, 64, 886], [0, 886, W, H]].forEach((b, i) => put(OURS, 'ours' + i, 0, () => { pen.zone = ZONE.ours; part(...b) }, img.ours))
    { const k = T.OUR_POT(l.yearDay); put(OURS + 1, 'our pot', k, () => { pen.zone = ZONE.ours; pen.image(1452, 756, 140, 130, (1452 - 200 * k) / W, 456 / H, (1592 - 200 * k) / W, 586 / H) }, img.ours) }
    if (deep > 0) put(OURS + 2, 'snow ours', deep, () => { pen.zone = ZONE.ours; T.snowOurs(pen, cap) })

    for (const [key, k] of kept) if (k.seen !== pass) { if (k.box) stale.push(k.box); if (k.b) S.drop(k.b); kept.delete(key); order = true }
    if (order) { things = [...kept.values()].sort((a, b) => a.at - b.at || (a.key < b.key ? -1 : 1)); order = false }
    if (whole) stale = [[0, 0, W, H]]
    else for (let i = Math.floor((l.ms - step) / 50) + 1; i <= Math.floor(l.ms / 50); i++) { const n = i * 7 % TILES; stale.push([n % 10 * 160, Math.floor(n / 10) * 150, (n % 10 + 1) * 160, Math.floor(n / 10 + 1) * 150]) }
    const h = l.hour, town = h < 4 ? .1 : h < 7 ? .1 + .12 * smooth(4.5, 6.5, h) : L.el > 13 ? 0 : h < 12 ? .16 : lerp(.5, .14, smooth(21.5, 25, h))
    S.render(things.filter(k => k.box), gather(stale), L, { town: town * lerp(.3, 1, smooth(9, -4, L.el)) * smooth(18, 10, L.el), drift: (l.ms / 1000 * .11) % 5120, band: 0, time: (calm ? tick(200) : tick(50)) % 628.3185307, wind: wind * (1 + .6 * now.wind * (rain ? 1 : 0)), fall: rain && !calm ? rain.k : 0, snow: rain?.kind === 'snow' ? 1 : 0, glass: wet.glass, flash: calm ? 0 : flash(now, l.ms), clock: l.ms / 1000, tick: rain && !calm ? 50 : wet.glass ? 100 : 0 })
  }
  // People out of doors each get their own light: how much sun reaches where they stand, and the glow of the nearest door.
  const index = Object.fromEntries(Object.keys(PEOPLE).map((id, i) => [id, i]))
  const sunlit = (x, y, L, homes) => { const P = L.pal, near = Math.max(homes.d4.warm, homes.c4.warm) * Math.max(0, 1 - Math.abs(x - 640) / 420), lift = L.night * (.10 + .32 * near); return [mix3(P.out, [1, .86, .66], lift), 7, P.add, yardSun(L, x, Math.max(0, (y - 822) * 6)) / (L.sun.on || 1)] }
  const oval = (x, y, a, b) => { const o = []; for (let i = 0; i < 18; i++) o.push([x + Math.cos(i / 18 * 6.2832) * a, y + Math.sin(i / 18 * 6.2832) * b]); return o }
  const lean = (p, L, homes) => { const lamp = p.room ? homes[p.room].warm : Math.max(...['b', 'c'].map(c => homes[c + Math.round((p.py - LAND.y(0)) / FL)]?.warm || 0)), i = ZONE.body + index[p.id], P = L.pal; zone(i, mix3(mix3(P.out, [1, .86, .66], L.night * .14), mix3([1, 1, 1], [.92, .82, .74], L.dark), lamp), 6, P.add.map(v => v * (1 - lamp)), lerp(.2, 1, smooth(8, 24, L.el))); return i }

  return {
    resize({ widthCss, heightCss, dpr }, { renderScale = 1, motion } = {}) {
      calm = motion === 'reduced'; let k = dpr * renderScale; k *= Math.min(1, Math.sqrt(6.5e6 / (widthCss * heightCss * k * k)))
      const w = Math.max(2, Math.round(widthCss * k)), h = Math.max(2, Math.round(heightCss * k)), scale = Math.max(w / W, h / H), vw = w / scale, vh = h / scale
      canvas.width = w; canvas.height = h; last = null
      // Narrow windows look at the liveliest stretch of the wall, from the trumpet to the piano.
      const middle = lerp(603, 800, smooth(500, 1500, vw)); S.resize(w, h, scale, clamp(middle - vw / 2, 0, W - vw), (H - vh) * lerp(.54, .45, smooth(450, 700, vh))) // and very wide ones at three whole floors
    },
    draw,
    dispose() { S.dispose() }
  }
}
