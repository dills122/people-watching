// Paints the empty building once, in layers, with the concept's own brushes. Light, people, curtains and leaves are live.
import { W, H, ROOF, FL, F, EYE, CORNER, ROOMS, AGAIN, COLS, wingK, wy, sillOf, LAND } from './place.js'
import { artist, brushMasks, noise2, TS, INK, CREAM, BUTTER, HOT, PINK, TEAL, DEEP, PLUM, BRICK, WHITE, MUST, lerp, mixc } from './art.js'
import { rooms } from './rooms.js'

const S = 2, all = Object.values(ROOMS)
export default async function bake({ save, only }) {
  const A = artist(S), { flat, blob, oval, box, sides, col, tex, ln, rule, frame, slab, rr, pick, chance } = A
  const want = name => !only || only.split(',').includes(name)
  // Cuts a strip out of a full-size layer.
  const strip = (g, x, y, w, h) => { const c = document.createElement('canvas'); c.width = w * S; c.height = h * S; c.getContext('2d').drawImage(g.canvas, -x * S, -y * S); return c }

  if (want('brush')) { // the three brush masks, one to a colour channel: the live light uses the same strokes
    const c = document.createElement('canvas'); c.width = c.height = TS; const g = c.getContext('2d'), im = g.createImageData(TS, TS), m = brushMasks()
    for (let i = 0; i < TS * TS; i++) { im.data[i * 4] = m.streak[i]; im.data[i * 4 + 1] = m.scum[i]; im.data[i * 4 + 2] = m.fine[i]; im.data[i * 4 + 3] = 255 }
    g.putImageData(im, 0, 0); await save('brush.png', c)
  }

  if (want('city')) { // red: far blocks, green: near blocks, blue: a window's own number, for its bedtime
    const g = A.to(A.layer(), 41); g.fillStyle = '#000'; g.fillRect(0, 0, W, H)
    const far = (x, w, y, c, step = 0) => {
      const p = [[x, 172], [x, y + step * 2]]; if (step) p.push([x + w * .14, y + step * 2], [x + w * .14, y + step], [x + w * .3, y + step], [x + w * .3, y], [x + w * .7, y], [x + w * .7, y + step], [x + w * .86, y + step], [x + w * .86, y + step * 2]); p.push([x + w, y + step * 2], [x + w, 172])
      g.fillStyle = `rgb(${c ? '0,255' : '255,0'},0)`; g.fill(flat(p))
      const used = new Set(); for (let i = 0; i < w / 3; i++) { const a = Math.floor(rr(0, (w - 8) / 7)), b = Math.floor(rr(0, 9)); if (used.has(a + ',' + b)) continue; used.add(a + ',' + b); g.fillStyle = `rgb(${c ? '0,255' : '255,0'},${Math.floor(rr(40, 255))})`; g.fillRect(x + 4 + a * 7, y + step * 2 + 6 + b * 8, 2.6, 3.6) }
    }
    for (const [x, w, y, s] of [[30, 70, 66, 0], [90, 58, 44, 9], [300, 64, 60, 0], [560, 74, 36, 12], [640, 60, 74, 0], [830, 60, 62, 8], [1040, 70, 30, 14], [1290, 64, 50, 9], [1400, 80, 70, 0], [1500, 70, 40, 10]]) far(x, w, y, 0, s)
    g.fillStyle = 'rgb(255,0,0)'; g.fillRect(1074, 8, 2, 24); g.fillRect(596, 18, 2, 20)
    for (const [x, w, y] of [[0, 60, 92], [160, 90, 88], [380, 80, 96], [700, 90, 92], [900, 80, 100], [1120, 90, 90], [1330, 110, 96], [1460, 60, 88]]) far(x, w, y, 1)
    await save('city.png', strip(g, 0, 0, W, 172))
  }

  if (want('roof')) { // the hut at the top of the stairs, chimneys, aerials, the water tower, the pigeon loft
    A.to(A.layer(), 52)
    slab(86, 72, 92, 90, '#6d3a38'); tex(box(86, 72, 92, 90, 0), 'scum', '#94504a', .5); slab(80, 66, 104, 8, '#c79a7e'); slab(112, 94, 34, 60, BUTTER)
    for (const [x, w, h] of [[214, 30, 44], [1240, 34, 48]]) { slab(x, ROOF - h, w, h + 10, '#7a3b36'); slab(x - 3, ROOF - h - 5, w + 6, 6, '#c79a7e'); for (const k of [.3, .7]) { col(box(x + w * k - 4, ROOF - h - 14, 8, 10), '#a8563f'); frame(x + w * k - 4, ROOF - h - 14, 8, 10, 1) } }
    for (const [x, y, s] of [[268, 84, 1], [842, 74, -1], [1300, 70, 1]]) { rule(x, ROOF, x, y, 1.6); for (let i = 0; i < 5; i++) rule(x - s * (16 - i * 2.4), y + 4 + i * 1.4 + i * 3, x + s * (16 - i * 2.4), y + i * 3 + 1, 1.2) }
    const g = A.g, x = 476, w = 84, t = 40, b = 104; for (const k of [-34, -12, 12, 34]) ln([[x + k, b], [x + k * 1.12, ROOF + 8]], 3.4); rule(x - 36, b + 14, x + 34, ROOF, 1.5); rule(x + 36, b + 14, x - 34, ROOF, 1.5); slab(x - 46, b - 2, 92, 5, DEEP)
    const tk = flat([[x - w / 2 + 2, t], [x + w / 2 - 2, t], [x + w / 2, b], [x - w / 2, b]]); col(tk, '#b9703f'); tex(tk, 'streak', '#e2a45c', .9, 90, .8); g.save(); g.clip(tk); col(box(x - 50, t - 4, 34, 80), '#7a4038', .75); g.restore(); for (let i = 1; i < 9; i++) rule(x - w / 2 + i * w / 9, t, x - w / 2 + i * w / 9, b, .8, INK, .7); for (const y of [t + 12, t + 34, t + 54]) rule(x - w / 2, y, x + w / 2, y, 1.7); frame(x - w / 2 + 1, t, w - 2, b - t, 1.5)
    const cn = flat([[x - w / 2 - 6, t + 2], [x, t - 30], [x + w / 2 + 6, t + 2]]); col(cn, DEEP); tex(cn, 'streak', TEAL, .8, 20); ln([[x - w / 2 - 6, t + 2], [x, t - 30], [x + w / 2 + 6, t + 2]], 1.6)
    slab(1146, 84, 78, 66, '#5f8f88'); slab(1140, 78, 90, 8, DEEP); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) slab(1152 + i * 23, 92 + j * 24, 18, 18, PLUM)
    await save('roof.webp', strip(A.g, 0, 0, W, 172))
  }

  if (want('rooms')) {
    const art = rooms(A)
    for (const side of ['back', 'front', 'again']) { // again: the same rooms on the day after they were painted
      const out = A.layer(), wing = A.layer(), spare = side === 'again' && A.layer()
      for (const r of all) {
        if (spare && !AGAIN[r.id]) continue
        const d = art[r.id], g = r.wing ? wing : out; A.to(g, 700 + r.zone * 7 + (side === 'front' ? 3 : 0)); g.save()
        g.beginPath(); g.rect(r.x - 7, r.sill - 116, r.w + 14, r.h + 34); g.clip()
        if (r.wing) { g.translate(r.x, 0); g.scale(r.k, 1); g.translate(-r.x, 0) } // so that opening it out below keeps shapes true
        const X = u => r.x + u, Y = v => r.sill + v, w = r.inner, h = r.h
        if (side === 'back') { const q = box(r.x - 6, r.sill - 116, w + 12, h + 34, 0); g.fillStyle = d.wall; g.fill(q); if (d.tx !== 0) tex(q, d.tx || 'scum', mixc(d.wall, WHITE, .3), .5, 0, 1.2); d.paper?.(X, Y, w, h); d.back?.(X, Y, w, h) } else if (spare) { // the same dice for the furniture, so that nothing in the room moves
          const q = box(r.x - 6, r.sill - 116, w + 12, h + 34, 0); g.fillStyle = AGAIN[r.id]; g.fill(q); tex(q, d.tx || 'scum', mixc(AGAIN[r.id], WHITE, .3), .5, 0, 1.2)
          A.to(spare, 700 + r.zone * 7); const p = box(r.x - 6, r.sill - 116, w + 12, h + 34, 0); if (d.tx !== 0) tex(p, d.tx || 'scum', mixc(d.wall, WHITE, .3), .5, 0, 1.2); d.paper?.(X, Y, w, h); A.to(g); d.back?.(X, Y, w, h)
        } else d.front?.(X, Y, w, h)
        g.restore()
      }
      // The wing's rooms are painted flat, then opened out column by column to its perspective.
      for (let px = 1320 * S; px < W * S; px++) { const k = wingK(px / S); out.save(); out.setTransform(1, 0, 0, 1, 0, 0); out.drawImage(wing.canvas, px, 0, 1, H * S, px, EYE * S * (1 - k), 1, H * S * k); out.restore() }
      await save(side + '.webp', out.canvas)
    }
  }

  if (want('wall')) {
    const g = A.to(A.layer(), 63)
    const wall = box(-10, ROOF - 2, CORNER + 10, 720, 0); col(wall, BRICK); tex(wall, 'scum', '#8d463f', .7, 0, 1.4); tex(wall, 'streak', '#632c30', .6, 0, 1.5)
    const cl = noise2(5)
    for (let r = 0, y = ROOF + 14; y < 862; y += 7.1, r++) for (let x = (r & 1) * 8 - 6; x < CORNER - 8; x += 16) { const n = cl(x / 90, y / 46) + .4 * cl(x / 26 + 9, y / 18); if (n + rr(-.35, .35) < .28) continue; g.fillStyle = n > .5 ? pick(['#a35748', '#964c42', '#ad6350']) : pick(['#5f2a2e', '#6b3231', '#8f4840']); g.fill(box(x, y, rr(12.5, 14.5), 4.7, .5)) }
    slab(-10, ROOF - 8, CORNER + 14, 12, '#c79a7e', 1.6); tex(box(-10, ROOF - 8, CORNER + 14, 12, 0), 'streak', '#f0c49a', .6); for (let x = 4; x < CORNER; x += 26) slab(x, ROOF + 4, 11, 7, '#a8705c', .8)
    // the wing
    const p = flat([[CORNER, wy(CORNER, ROOF - 6)], [W + 10, wy(W + 10, ROOF - 6)], [W + 10, 910], [CORNER, 910]]); col(p, '#5c2f38'); tex(p, 'scum', '#70404a', .7, 0, 1.4); const cw = noise2(8)
    for (let r = 0; r < 108; r++) { const yb = ROOF + 10 + r * 7.1; for (let x = CORNER + 4 + (r & 1) * 5; x < W; x += 11) { const n = cw(x / 60, yb / 46); if (n + rr(-.3, .3) < .22) continue; g.fillStyle = pick(['#7d4a50', '#6b3a42', '#8a5355', '#4a2530']); g.fill(flat([[x, wy(x, yb)], [x + 9, wy(x + 9, yb)], [x + 9, wy(x + 9, yb + 4.6)], [x, wy(x, yb + 4.6)]])) } }
    ln([[CORNER, 130], [CORNER, 500], [CORNER, 900]], 2.6); const cp = flat([[CORNER - 2, wy(CORNER, ROOF - 10)], [W + 10, wy(W + 10, ROOF - 10)], [W + 10, wy(W + 10, ROOF + 3)], [CORNER - 2, wy(CORNER, ROOF + 3)]]); col(cp, '#9a6f66'); ln([[CORNER, wy(CORNER, ROOF - 10)], [W, wy(W, ROOF - 10)]], 1.8); ln([[CORNER, wy(CORNER, ROOF + 3)], [W, wy(W, ROOF + 3)]], 1.4)
    rule(CORNER - 14, 150, CORNER - 14, 850, 5, '#5a4a52'); rule(CORNER - 11, 150, CORNER - 11, 850, 1)
    // shadows the landings throw on the brick
    for (let r = 0; r < 4; r++) { g.save(); g.globalCompositeOperation = 'multiply'; col(box(LAND.x0 + 6, LAND.y(r) + 6, LAND.x1 - LAND.x0 + 4, 10), '#7a5a6a', .55); g.restore() }
    // openings: stone, frame and sill, and a real hole
    const hole = q => { g.save(); g.globalCompositeOperation = 'destination-out'; g.fill(q); g.restore() }
    const stones = { d1: '#e2b48c', d2: '#dcb08c', e3: '#a87a6c' }, frames = { a2: '#c9b48f', e3: '#d5c19b' }
    for (const o of all) {
      const { x, w, sill, h } = o, top = sill - h
      if (o.door) { slab(x - 10, top - 8, w + 20, 126, '#c79a7e', 1.4); hole(box(x, top, w, 119, .6)); frame(x, top, w, 118, 1.2); continue }
      if (o.wing) {
        const x0 = x, x1 = x + w, t = top, e = [[x0, wy(x0, t)], [x1, wy(x1, t)], [x1, wy(x1, sill)], [x0, wy(x0, sill)], [x0, wy(x0, t)]]
        col(flat([[x0 - 5, wy(x0, t - 12)], [x1 + 6, wy(x1, t - 12)], [x1 + 6, wy(x1, t - 2)], [x0 - 5, wy(x0, t - 2)]]), '#96695f'); hole(flat(e.slice(0, 4)))
        for (let i = 0; i < 4; i++) { rule(...e[i], ...e[i + 1], 3.4, '#cdb793'); rule(...e[i], ...e[i + 1], 1.3) }
        col(flat([[x0 - 9, wy(x0, sill + 1)], [x1 + 4, wy(x1, sill + 1)], [x1 + 4, wy(x1, sill + 10)], [x0 - 9, wy(x0, sill + 10)]]), '#b98a7c'); ln([[x0 - 9, wy(x0, sill + 1)], [x1 + 4, wy(x1, sill + 1)]], 1.3); ln([[x0 - 9, wy(x0, sill + 10)], [x1 + 4, wy(x1, sill + 10)]], 1)
        continue
      }
      slab(x - 9, top - 13, w + 18, 11, stones[o.id] || '#b98a74', 1); tex(box(x - 9, top - 13, w + 18, 11, 0), 'fine', '#dcb193', .6); col(box(x - 5, top - 4, w + 10, h + 8), '#d9c4a0')
      const fc = frames[o.id] || '#efe0c0'; hole(box(x, top, w, h, 1)); g.save(); g.lineWidth = 3; g.strokeStyle = fc; g.stroke(box(x, top, w, h, .4)); g.restore(); frame(x - 2, top - 2, w + 4, h + 4, 1.5)
      slab(x - 10, sill + 2, w + 20, 8, '#cfa388', 1.2); g.save(); g.globalCompositeOperation = 'multiply'; col(box(x - 8, sill + 11, w + 18, 5), '#7a4a55', .6); g.restore()
    }
    await save('wall.webp', g.canvas)
  }

  if (want('iron')) { // rails and platforms on the left, ladders on the right, 280 x 560 each
    const g = A.to(A.layer(), 74), L = LAND.x0, Rr = LAND.x1, iron = '#221c28', y0 = LAND.y(0)
    for (let r = 0; r < 4; r++) { const y = y0 + FL * r; slab(L, y, Rr - L, 5, iron, 0); for (let x = L + 2; x < Rr; x += 10.9) rule(x, y - 36, x, y + 1, 1.3, iron); rule(L - 2, y - 37, Rr + 2, y - 37, 2.8, iron); rule(L, y - 20, Rr, y - 20, 1.1, iron); rule(L, y - 38, L, y + 5, 2.6, iron); rule(Rr, y - 38, Rr, y + 5, 2.6, iron); rule(L + 8, y + 5, L - 0, y + 22, 2.4, iron); rule(Rr - 8, y + 5, Rr, y + 22, 2.4, iron) }
    const yb = y0 + FL * 3; rule(290, yb + 4, 290, yb + 74, 2, iron); rule(304, yb + 4, 304, yb + 74, 2, iron); for (let i = 1; i < 7; i++) rule(290, yb + 4 + i * 10.5, 304, yb + 4 + i * 10.5, 1.6, iron)
    const front = strip(g, 260, 230, 280, 560), g2 = A.to(A.layer(), 75)
    for (let r = 0; r < 3; r++) { const y = y0 + FL * r, x0 = r % 2 ? 386 : 416, x1 = r % 2 ? 418 : 384, y1 = y + FL; for (const k of [-7, 7]) rule(x0 + k, y, x1 + k, y1, 2.2, iron); for (let i = 1; i < 11; i++) { const t = i / 11; rule(lerp(x0, x1, t) - 8, lerp(y, y1, t), lerp(x0, x1, t) + 8, lerp(y, y1, t), 1.8, iron) } }
    const c = document.createElement('canvas'); c.width = 560 * S; c.height = 560 * S; const q = c.getContext('2d'); q.drawImage(front, 0, 0); q.drawImage(strip(g2, 260, 230, 280, 560), 280 * S, 0); void g2
    await save('iron.webp', c)
  }

  if (want('yard')) { // the paving (top strip) and the shed roof (bottom strip), 100 units each, from y 805
    A.to(A.layer(), 85)
    const p = flat([[-10, 822], [CORNER + 2, 822], [W + 10, wy(W + 10, 822) + 40], [W + 10, 910], [-10, 910]]); col(p, '#4c6a68'); tex(p, 'streak', '#6f8c80', .7, 0, 1.6); tex(p, 'scum', '#3a5358', .5, 0, 1.5); ln([[-10, 822], [600, 822], [CORNER, 822]], 1.8)
    for (let i = 0; i < 9; i++) ln([[560 + i * 92, 824], [530 + i * 104, 905]], 1, '#33484e'); ln([[540, 858], [1000, 856], [1400, 860]], 1, '#33484e')
    for (let i = 0; i < 3; i++) slab(410 - i * 5, 822 + i * 7, 108 + i * 10, 8, ['#c79a7e', '#b98a74', '#a87a68'][i], 1.1)
    const top = strip(A.g, 0, 805, W, 100); A.to(A.layer(), 86)
    const sr = flat([[-10, 812], [392, 836], [470, 910], [-10, 910]]); col(sr, '#2a3d49'); tex(sr, 'streak', '#3b525c', .7, 3, 1.6); ln([[-10, 812], [180, 823], [392, 836], [470, 908]], 2.2); for (let i = 0; i < 5; i++) ln([[70 + i * 72, 818 + i * 4], [80 + i * 88, 905]], 1, '#1a2a34')
    const c = document.createElement('canvas'); c.width = W * S; c.height = 200 * S; const q = c.getContext('2d'); q.drawImage(top, 0, 0); q.drawImage(strip(A.g, 0, 805, W, 100), 0, 100 * S)
    await save('yard.webp', c)
  }

  if (want('ours')) { // our own window: curtain, sill, a pot of geraniums
    const g = A.to(A.layer(), 96)
    const cu = blob([[-20, -20], [40, -20], [52, 200], [38, 430], [20, 560], [40, 720], [54, 910], [-20, 910]], .8); col(cu, '#223845'); tex(cu, 'streak', '#35566a', .7, 91, 1.4); for (const [a, b, c] of [[14, 20, 4], [30, 36, 16]]) ln([[a, -10], [b, 300], [c, 560], [b, 905]], 1.8); ln([[40, -20], [52, 200], [38, 430], [20, 560], [40, 720], [54, 910]], 2.6)
    slab(-10, 889, W + 20, 20, '#17242e', 0); rule(-10, 889, W + 10, 889, 2.4); tex(box(-10, 889, W + 20, 20, 0), 'streak', '#33485a', .7)
    // The pot itself, and in the empty air above it the same pot at five times of year (see OUR_POT in things.js): each is 200 to the
    // left of the last and 300 up, and the live painting shows the one that is due.
    const R = () => rr(0, 1), leaves = (x, y, n, wide, v0, v1, s0, s1, colours) => { for (let i = 0; i < n; i++) { const u = rr(-wide, wide + 2), v = rr(v0, v1), s = rr(s0, s1), p = []; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28; p.push([x + u + Math.cos(a) * s * (k % 2 ? 1 : .82), y + v + Math.sin(a) * s * .72 * (k % 2 ? 1 : .82)]) } const q = blob(p, .9); col(q, pick(colours)); if (i % 2) ln([[x + u, y + v], [x + u + s * .5, y + v - s * .3]], 1, '#1c332c') } }
    const stems = (x, y, n, wide, v0, v1, w, c) => { for (let i = 0; i < n; i++) { const u = rr(-wide, wide + 2), v = rr(v0, v1); ln([[x + u * .15, y - 40], [x + u * .6, y + v * .7], [x + u, y + v]], w, c) } }
    const heads = (x, y, list, colours, odd) => { for (const [u, v, k] of list) { for (let i = 0; i < k * 1.1; i++) { const a = rr(0, 6.28), r = Math.sqrt(R()) * k; col(oval(x + u + Math.cos(a) * r, y + v + Math.sin(a) * r * .8, rr(3.4, 5.4), rr(2.8, 4.4), a), i % 4 ? colours : pick(odd)) } for (let i = 0; i < 5; i++) ln([[x + u + rr(-k, k) * .6, y + v + rr(-k, k) * .5], [x + u + rr(-k, k) * .6, y + v + rr(-k, k) * .5]], 1) } }
    const pot = (x, y) => { const pt = flat([[x - 34, y - 46], [x + 34, y - 46], [x + 25, y + 4], [x - 25, y + 4]]); col(pt, '#b5583c'); tex(pt, 'streak', '#dc8a5c', .7, 88); g.save(); g.clip(pt); col(box(x + 6, y - 50, 40, 60), '#7a3432', .6); g.restore(); slab(x - 38, y - 52, 76, 11, '#c9683f', 1.8); ln([[x - 34, y - 41], [x - 25, y + 2]], 2); ln([[x + 34, y - 41], [x + 25, y + 2]], 2) }
    const GREEN = ['#3f6a4c', '#2f5548', '#5a8450', '#264539'], earth = (x, y) => col(blob([[x - 33, y - 48], [x - 14, y - 57], [x + 12, y - 55], [x + 33, y - 48]], .7), '#3a2a28')
    const year = [
      (x, y) => { stems(x, y, 11, 52, -104, -56, 2.2, '#2c4a3e'); leaves(x, y, 26, 56, -82, -38, 9, 15, GREEN); heads(x, y, [[-46, -100, 14], [-14, -120, 16], [22, -108, 15], [52, -92, 13], [4, -88, 11]], HOT, [PINK, '#b92c22']) }, // summer
      (x, y) => { earth(x, y); stems(x, y, 9, 32, -84, -58, 2, '#4a7a4e'); leaves(x, y, 19, 36, -80, -50, 7, 11, ['#6fa05a', '#5a8f56', '#86b062', '#4a7a4e']); heads(x, y, [[-16, -92, 7], [20, -86, 6]], HOT, [PINK, '#b92c22']) }, // May
      (x, y) => { earth(x, y); stems(x, y, 10, 44, -98, -56, 2, '#5a5a3e'); leaves(x, y, 17, 46, -76, -44, 8, 12, ['#a8893a', '#6a7a48', '#8a5a34', '#4a6648', '#c29a44']); heads(x, y, [[-30, -99, 9], [26, -104, 10]], '#b8574a', ['#8a4a40', '#c98a7a']) }, // October
      (x, y) => { earth(x, y); stems(x, y, 8, 26, -84, -62, 3, '#6a5446'); leaves(x, y, 4, 24, -68, -54, 5, 7, ['#8a6a48', '#73583f']) }, // cut back for the winter
      (x, y) => { earth(x, y); stems(x, y, 7, 26, -78, -60, 3, '#6a5446'); leaves(x, y, 11, 27, -76, -52, 4, 7, ['#86b062', '#9cbf6e', '#6fa05a']) } // the first green, in March
    ]
    pot(1520, 893); year.forEach((plant, k) => { plant(1520 - 200 * k, 593); pot(1520 - 200 * k, 593) })
    await save('ours.webp', g.canvas)
  }
}
