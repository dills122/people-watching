// Every pose the townspeople can take, and the sheets they are saved on.
import { figure, head, HATS, painter, UNIT, VIEWS } from './figures.js'
import { lerp, S, sheet, smooth } from './kit.js'
import { props } from './props.js'
import { dutyOf, passing, strideOf } from '../gait.js'
const TAU = Math.PI * 2, { sin, cos, PI } = Math, mod = x => ((x % 1) + 1) % 1
// One foot at phase p: planted and carried straight back for most of the cycle, then lifted through.
function foot(p, stride, duty, lift, roll) {
  const A = duty * stride / 2, up = 0.34 * roll; p = mod(p)
  if (p < duty) { const t = p / duty; return { x: lerp(A, -A, t), y: -up * smooth(0.72, 1, t), pitch: t < 0.14 ? -0.3 * roll * (1 - t / 0.14) : 0.62 * roll * smooth(0.7, 1, t) } }
  const t = (p - duty) / (1 - duty), e = t * t * (3 - 2 * t); return { x: lerp(-A, A, lerp(t, e, 0.6)), y: -up * (1 - smooth(0, 0.6, t)) - lift * sin(PI * t), pitch: lerp(0.62, -0.3, smooth(0, 0.8, t)) * roll }
}
// A stroll: feet hardly leave the ground, the back is upright, the arms hang and swing a little, and the weight goes over from
// one foot to the other. `slow` is the same with short steps and a bent back. `brisk` is somebody who is late.
const WALKS = { walk: { swing: 0.5, lean: 0.015, lift: 0.13, roll: 0.62, bob: 0.04, sway: 0.085, hip: -3.22 }, slow: { swing: 0.28, lean: 0.075, lift: 0.08, roll: 0.42, bob: 0.03, sway: 0.1, hip: -3.2 }, brisk: { swing: 1, lean: 0.09, lift: 0.3, roll: 1, bob: 0.07, sway: 0.02, hip: -3.27 } }
function walk(body, f, o = {}, pose = 'walk') {
  const { swing, lean, lift, roll, bob, sway, hip, up = 0 } = { ...(WALKS[pose] ?? WALKS.walk), ...o }, stride = strideOf(pose, body), duty = dutyOf(pose), r = foot(f, stride, duty, lift, roll), l = foot(f + 0.5, stride, duty, lift, roll), c = cos(f * TAU), z = body === 'M' ? 0.26 : 0.3, over = cos((f - passing(pose)) * TAU)
  return { hip: [0, hip + bob * cos(2 * f * TAU) + up, sway * over], lean, twist: 0.16 * c * swing, fR: [r.x, r.y, z], fL: [l.x, l.y, -z], pR: r.pitch, pL: l.pitch, sway: -0.1 * sin(f * TAU) * (0.4 + 0.6 * swing), side: 0.45 * sway * over,
    R: [-0.95 * c * swing + 0.15, -3.0 - 0.3 * Math.max(0, -c) * swing, 0.82], L: [0.95 * c * swing + 0.15, -3.0 - 0.3 * Math.max(0, c) * swing, -0.82] }
}
const run = (body, f) => { const w = walk(body, f, { swing: 1, lift: 0.95, lean: 0.24, up: -0.1, roll: 1, bob: 0.07, sway: 0.02, hip: -3.27 }, 'run'), c = cos(f * TAU); return { ...w, hip: [0, -3.12 + 0.16 * cos(2 * f * TAU), 0], R: [-1.1 * c + 0.2, -3.7 - 0.5 * Math.abs(c), 0.72], L: [1.1 * c + 0.2, -3.7 - 0.5 * Math.abs(c), -0.72] } }
const stand = (o = {}) => ({ fR: [-0.12, 0, 0.36], fL: [0.2, 0, -0.32], ...o })
const mixv = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), ease = t => t * t * (3 - 2 * t)
// Poses with several frames run from rest to the end of the gesture; live, they are played forwards and back.
const seq = (a, b) => t => { const e = ease(t), o = { hip: [0, -3.22, 0], ...a }; for (const k in b) o[k] = Array.isArray(b[k]) ? mixv(o[k], b[k], e) : lerp(o[k] ?? 0, b[k], e); return o }
const rest = { ...stand(), R: [0.35, -3.05, 0.6], L: [0.4, -3.1, -0.6], lean: 0.02 }
// Sitting down: a foot forward, then the other, and the weight let down behind them. Kneeling: one knee, then the other.
const sitting = t => { const a = smooth(0, 0.45, t), b = smooth(0.25, 0.7, t), h = smooth(0.35, 1, t); return { hip: [-0.2 * h, lerp(-3.22, -1.98, h), 0], lean: 0.02 + 0.34 * sin(PI * h), fR: [lerp(-0.12, 1.4, a), -0.4 * sin(PI * a), 0.33], fL: [lerp(0.2, 1.25, b), -0.35 * sin(PI * b), -0.31], R: mixv([0.35, -3.05, 0.6], [0.9, -2.75, 0.4], h), L: mixv([0.4, -3.1, -0.6], [1.0, -2.7, -0.4], h) } }
const kneeling = t => { const a = smooth(0, 0.6, t), b = smooth(0.35, 1, t), h = smooth(0.08, 1, t); return { hip: [-0.2 * h, lerp(-3.22, -1.9, h), 0], lean: 0.02 + 0.3 * sin(PI * h), fR: [lerp(-0.12, -1.35, a), 0, 0.33], fL: [lerp(0.2, -1.3, b), 0, -0.31], pR: 1.1 * a, pL: 1.1 * b, R: mixv([0.35, -3.05, 0.6], [0.75, -3.1, 0.12], h), L: mixv([0.4, -3.1, -0.6], [0.75, -3.1, -0.12], h) } }
const SIT = { sit: 1, hip: [-0.2, -1.95, 0], fR: [1.4, 0, 0.3], fL: [1.25, 0, -0.3], lean: 0.04 }
const ALL = [0, 1, 2, 3, 4], FRONT = [0, 1, 2], SIDE = [0, 1, 3], N = n => n
// name: [bodies, frames, sides, pose(t 0..1 or cycle phase), cycles?]
export const POSES = {
  walk: ['MWGH', 12, ALL, (t, b) => walk(b, t), 1],
  slow: ['MWGH', 8, ALL, (t, b) => walk(b, t, {}, 'slow'), 1],
  brisk: ['MW', 10, SIDE, (t, b) => walk(b, t, {}, 'brisk'), 1],
  carry: ['MW', 12, SIDE, (t, b) => ({ ...walk(b, t, { swing: 0.1, lean: 0.0 }, 'carry'), R: [0.95, -3.7, 0.42], L: [0.95, -3.65, -0.42] }), 1],                       // something held in front
  arm: ['MWG', 12, SIDE, (t, b) => { const w = walk(b, t); return { ...w, R: [0.55, -3.55, 0.66] } }, 1],                                            // a basket on the near arm
  over: ['MW', 12, SIDE, (t, b) => ({ ...walk(b, t, { lean: 0.2, swing: 0.1 }, 'over'), R: [0.35, -5.35, 0.5], L: [0.55, -5.0, -0.25] }), 1],                // a sack over the shoulder
  top: ['W', 8, SIDE, (t, b) => { const w = walk(b, t, { lean: 0.0, bob: 0.025 }, 'top'); return { ...w, R: [0.25, -7.0, 0.55], poleR: [-0.2, 0, 1] } }, 1],            // a tray or jug on the head
  yoke: ['MW', 8, SIDE, (t, b) => ({ ...walk(b, t, { swing: 0.1, lean: 0.12 }, 'yoke'), R: [0.25, -4.9, 1.3], L: [0.25, -4.9, -1.3] }), 1],
  lead: ['MWG', 12, SIDE, (t, b) => { const w = walk(b, t); return { ...w, R: [0.75, -3.3, 0.95], twist: 0 } }, 1],                                   // a staff, a rope, a child's hand
  hold: ['MGH', 8, SIDE, (t, b) => ({ ...walk(b, t, { swing: 0.1, lean: 0 }), R: [0.75, -4.0, 0.3], L: [0.7, -3.4, -0.3] }), 1],                      // a candle or a pole upright before them
  push: ['M', 8, SIDE, (t, b) => ({ ...walk(b, t, { lean: 0.42, swing: 0.05, lift: 0.2 }, 'push'), R: [1.55, -3.6, 0.42], L: [1.55, -3.6, -0.42] }), 1],
  run: ['MW', 8, SIDE, (t, b) => run(b, t), 1],
  dance: ['MW', 8, SIDE, (t, b) => { const a = t * TAU, k = Math.max(0, sin(a)), j = Math.max(0, -sin(a)); return { hip: [0, -3.22 - 0.16 * Math.abs(sin(a)), 0], lean: -0.05, side: 0.08 * sin(a), fR: [0.15 + 0.7 * k, -0.75 * k, 0.36], fL: [0.05 + 0.7 * j, -0.75 * j, -0.36], pR: 0.35 * k, pL: 0.35 * j, R: [0.9, -5.6 + 0.2 * cos(a), 0.8], L: [-0.3, -3.6, -0.95], poleL: [-1, 0, -1], sway: 0.2 * sin(a) } }, 1],
  stand: ['MWGH', 1, ALL, () => rest],
  easy: ['MWG', 1, ALL, () => ({ ...stand({ fR: [0.1, 0, 0.42], fL: [-0.1, 0, -0.3] }), R: [0.0, -3.05, 0.8], L: [0.3, -3.35, -0.45], side: 0.04, sway: 0.08 })],
  hips: ['MW', 1, ALL, () => ({ ...stand({ fR: [0.1, 0, 0.5], fL: [-0.05, 0, -0.45] }), R: [0.1, -3.55, 0.72], L: [0.1, -3.55, -0.72], poleR: [-0.5, -0.1, 1], poleL: [-0.5, -0.1, -1] })],
  folded: ['MWG', 1, ALL, () => ({ ...stand(), R: [0.62, -3.75, -0.1], L: [0.62, -3.6, 0.1] })],
  talk: ['MWG', 4, ALL, seq(rest, { R: [1.2, -4.55, 0.75], L: [0.5, -3.4, -0.5], lean: 0.06, twist: -0.12 })],
  point: ['MWG', 4, SIDE.concat(2), seq(rest, { R: [2.05, -4.95, 0.55], lean: 0.05, twist: -0.2 })],
  both: ['MWG', 4, SIDE.concat(2), seq(rest, { R: [1.0, -4.3, 1.15], L: [1.0, -4.3, -1.15], lean: 0.02 })],                                                    // both hands thrown out
  show: ['MWG', 4, FRONT, seq({ ...rest, R: [0.8, -3.7, 0.5] }, { R: [1.15, -6.0, 0.6] })],                                                       // holding something up
  reach: ['MW', 4, ALL, seq({ ...rest, R: [0.7, -3.5, 0.45] }, { R: [1.75, -3.75, 0.35], lean: 0.2, twist: -0.15 })],
  carried: ['MW', 1, ALL, () => ({ ...stand(), R: [0.95, -3.7, 0.42], L: [0.95, -3.65, -0.42] })],                                                 // standing with something in both arms
  basket: ['WG', 1, ALL, () => ({ ...stand(), R: [0.5, -3.5, 0.66], L: [0.55, -3.3, -0.4] })],
  topped: ['W', 1, ALL, () => ({ ...stand(), R: [0.25, -7.0, 0.55], L: [0.1, -3.5, -0.85], poleR: [-0.2, 0, 1], poleL: [-0.5, -0.1, -1] })],
  staff: ['MG', 1, ALL, () => ({ ...stand(), R: [0.75, -4.1, 0.75], L: [0.2, -3.0, -0.75] })],
  bend: ['MW', 4, SIDE, seq(rest, { hip: [-0.5, -3.05, 0], lean: 1.0, R: [1.6, -1.9, 0.35], L: [1.55, -1.95, -0.3], nod: 0.2 })],
  stoop: ['MW', 4, SIDE, seq({ ...rest, R: [0.9, -3.4, 0.4], L: [0.9, -3.4, -0.35] }, { hip: [-0.3, -3.15, 0], lean: 0.5, R: [1.5, -2.8, 0.35], L: [1.45, -2.8, -0.35], nod: 0.12 })],
  chop: ['M', 4, FRONT, seq({ ...stand(), R: [1.15, -3.55, 0.35], L: [0.85, -3.5, -0.4], lean: 0.12 }, { R: [0.95, -5.75, 1.75], L: [0.85, -3.5, -0.4], lean: 0 })],
  sweep: ['MW', 4, SIDE.concat(2), seq({ ...stand(), lean: 0.24, R: [0.9, -3.3, 0.5], L: [0.7, -4.2, 0.0] }, { R: [1.3, -3.2, -0.2], L: [0.9, -4.3, -0.4], twist: 0.2 })],
  sit: ['MWG', 1, SIDE.concat(2), () => ({ ...SIT, R: [0.9, -2.75, 0.4], L: [1.0, -2.7, -0.4] })],
  down: ['MWG', 5, SIDE.concat(2), sitting],
  knee: ['MWG', 4, SIDE, kneeling],
  sip: ['MWG', 4, SIDE.concat(2), seq({ ...SIT, R: [1.05, -2.95, 0.4], L: [1.0, -2.7, -0.4] }, { R: [0.62, -4.55, 0.35], nod: -0.12 })],
  drink: ['M', 4, SIDE, seq({ ...rest, R: [0.85, -3.8, 0.5] }, { R: [0.6, -5.75, 0.35], nod: -0.18, lean: -0.05 })],
  kneel: ['MWG', 1, SIDE, () => ({ hip: [-0.2, -1.9, 0], lean: 0.05, fR: [-1.35, 0, 0.3], fL: [-1.3, 0, -0.3], R: [0.75, -3.1, 0.12], L: [0.75, -3.1, -0.12], pR: 1.1, pL: 1.1 })],
  pipe: ['M', 3, FRONT, t => ({ ...stand({ fL: [0.5, 0, -0.32] }), R: [0.95, -3.3, 0.35], L: [0.95, -3.75 - 0.1 * t, -0.25], side: 0.05 * sin(t * PI), lean: 0.02 })],
  fiddle: ['M', 4, FRONT, t => ({ ...stand({ fL: [0.45, 0, -0.32] }), L: [1.55, -5.05, -0.35], R: [lerp(0.75, 1.35, t), lerp(-4.5, -4.2, t), lerp(0.3, 0.85, t)], nod: 0.12, lean: 0.03 })],
  drum: ['M', 4, FRONT, seq({ ...stand(), R: [0.95, -3.45, 0.55], L: [0.95, -3.6, -0.4] }, { R: [0.9, -4.3, 0.75] })],
  brawl: ['M', 4, SIDE, seq({ ...stand({ fR: [-1.1, 0, 0.35], fL: [0.75, 0, -0.3] }), lean: 0.26, R: [1.7, -4.9, 0.4], L: [1.9, -5.3, -0.3] }, { hip: [-0.15, -3.1, 0], lean: 0.12, R: [1.0, -5.4, 0.75], twist: 0.35 })],
  reel: ['M', 4, SIDE, seq({ ...stand({ fR: [-1.2, 0, 0.35], fL: [0.55, 0, -0.3] }), lean: -0.16, R: [-1.2, -6.4, 0.6], L: [1.5, -4.6, -0.3] }, { lean: -0.05, R: [-0.6, -6.7, 0.6] })],
  shoulder: ['M', 1, SIDE, () => ({ hip: [-0.4, -2.95, 0], lean: 0.6, fR: [-1.4, 0, 0.3], fL: [0.35, 0, -0.3], R: [1.75, -3.85, 0.4], L: [1.8, -4.2, -0.35] })],
  stilts: ['M', 4, ALL, t => { const k = sin(t * TAU) * 0.5; return { hip: [0, -5.1, 0], fR: [k, -1.95 - 0.2 * Math.max(0, cos(t * TAU)), 0.36], fL: [-k, -1.95 - 0.2 * Math.max(0, -cos(t * TAU)), -0.36], R: [0.35 + k * 0.4, -5.3, 0.62], L: [0.35 - k * 0.4, -5.3, -0.62] } }, 1],
  frogdown: ['M', 1, SIDE, () => ({ hip: [-0.5, -2.95, 0], lean: 1.25, fR: [-0.75, 0, 0.32], fL: [0.1, 0, -0.32], R: [0.95, -1.75, 0.35], L: [1.05, -1.8, -0.3], nod: 0.5 })],
  frogup: ['M', 1, SIDE, () => ({ hip: [0.2, -3.1, 0], lean: 0.55, fR: [-0.7, -1.25, 1.0], fL: [0.9, -1.0, -0.9], pR: 0.5, pL: -0.3, R: [1.15, -2.7, 0.35], L: [1.2, -2.7, -0.3] })],
  grope: ['MW', 3, ALL, t => ({ ...stand({ fR: [-0.5, 0, 0.35], fL: [0.55, 0, -0.32] }), R: [1.5, -4.4 - 0.2 * sin(t * PI), 0.7], L: [1.6, -4.5 + 0.2 * sin(t * PI), -0.6], lean: 0.08 })],
  ring: ['MW', 5, ALL, (t, b) => ({ ...walk(b, t, { swing: 0, lift: 0.24 }), R: [0.3, -3.8, 1.75], L: [0.3, -3.8, -1.75] }), 1],
  sneak: ['M', 1, SIDE, () => ({ ...stand({ fR: [-0.75, 0, 0.34], fL: [0.65, 0, -0.3] }), lean: 0.3, R: [1.7, -3.3, 0.35], L: [1.65, -3.55, -0.2], nod: 0.05 })],
  whip: ['M', 4, SIDE.concat(2), seq({ ...stand(), R: [0.2, -5.6, 0.8], L: [1.3, -4.3, -0.4] }, { R: [1.3, -5.3, 0.6], lean: 0.08 })],
  babe: ['W', 1, ALL, () => ({ ...stand(), R: [0.75, -3.7, 0.05], L: [0.72, -3.95, -0.3] })]
}
const LOOKS = { M: { build: 1 }, W: { tuck: 1, build: 0.98 }, G: { build: 1.05 }, H: { build: 1 } }
// Who gets rolled sleeves or an apron in the shape itself.
const VARIANT = { reach: { apron: 1, roll: 1 }, stoop: { apron: 1, roll: 1 }, chop: { apron: 1, roll: 1 }, sweep: { roll: 1 }, over: { roll: 1 }, yoke: { roll: 1 }, push: { roll: 1 }, top: { roll: 1 }, topped: { roll: 1 }, bend: { roll: 1 }, brawl: { apron: 1 }, reel: { apron: 1 }, hips: { apron: 1, roll: 1 }, carried: { apron: 1, roll: 1 }, shoulder: { roll: 1 } }

export function packer(width) { // simple shelves, tallest first, and smaller things in whatever room is left at the end of one
  const cells = []
  return { cells, add(c) { cells.push(c); return cells.length - 1 }, pack() { const shelves = []; let y = 0; for (const c of [...cells].sort((a, b) => b.h - a.h)) { let s = shelves.find(s => s.x + c.w + 2 <= width); if (!s) { shelves.push(s = { x: 0, y }); y += c.h + 2 } c.x = s.x; c.y = s.y; s.x += c.w + 2 } return y - 2 } }
}
export function paintPeople(only) {
  const P = painter(), pack = packer(4096), index = {}
  const grab = extra => { // cut out what was painted, on all three plans
    const d = P.g.map(g => g.getImageData(0, 0, P.w, P.h)); let x0 = P.w, y0 = P.h, x1 = 0, y1 = 0
    for (let y = 0, i = 3; y < P.h; y++) for (let x = 0; x < P.w; x++, i += 4) if (d[2].data[i] > 6) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    x0 -= 1; y0 -= 1; const w = x1 - x0 + 2, h = y1 - y0 + 2, cuts = P.g.map(g => { const c = sheet(w, h); c.drawImage(g.canvas, -x0, -y0); return c.canvas })
    return pack.add({ w, h, ox: P.px - x0, oy: P.py - y0, cuts, extra })
  }
  const r2 = v => Math.round(v * 100) / 100
  for (const [name, [bodies, n, views, pose, cyc]] of Object.entries(POSES)) for (const b of bodies) {
    const k = !cyc || b === 'M' || name === 'run' || name === 'dance' ? n : name === 'walk' ? 10 : n === 12 ? 8 : n > 6 ? 6 : n, e = index[b + '.' + name] = { n: k, cyc: cyc ? 1 : 0, v: [] }
    for (const v of ALL) { if (!views.includes(v)) { e.v.push(-1); continue }
      e.v.push(pack.cells.length)
      for (let i = 0; i < k; i++) { P.begin(); const o = figure(P, b, pose(cyc ? i / k : k > 1 ? i / (k - 1) : 0, b), v, { ...LOOKS[b], ...VARIANT[name] }); grab([...o.head, ...o.R, ...o.L].map(r2)) } }
  }
  for (const hat of HATS) for (const beard of ['tonsure', 'kerchief', 'huik', 'braids', 'bride', 'veil'].includes(hat) ? [0] : [0, 1]) for (const old of [0, 1]) { if (old && ['bride', 'braids'].includes(hat)) continue
    const e = index['head.' + hat + (beard ? '.beard' : '') + (old ? '.old' : '')] = { n: 1, v: [] }; for (const v of ALL) { P.begin(UNIT * 1.24); head(P, hat, v, { beard, old, fem: ['kerchief', 'huik', 'braids', 'bride', 'veil'].includes(hat) }); e.v.push(grab([])) } }
  { const e = index['head.blindfold'] = { n: 1, v: [] }; for (const v of ALL) { P.begin(UNIT * 1.24); head(P, 'coif', v, { blind: 1 }); e.v.push(grab([])) } }
  for (const [name, fn] of Object.entries(props)) { P.begin(); fn(P); index['prop.' + name] = { n: 1, v: [grab([])] } }
  const height = Math.ceil(pack.pack() / 4) * 4, out = [0, 1, 2].map(() => { const g = sheet(4096, height); g.fillStyle = '#000'; g.fillRect(0, 0, 4096, height); return g })
  for (const c of pack.cells) c.cuts.forEach((q, i) => out[i].drawImage(q, c.x, c.y))
  // Fewer steps of tone than the eye can see: a third of the size on disk.
  out.forEach((g, k) => { const im = g.getImageData(0, 0, 4096, height), d = im.data; for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) { const step = k === 2 && c ? 12 : 17; d[i + c] = Math.min(255, Math.round(d[i + c] / step) * step) } g.putImageData(im, 0, 0) })
  return { sheets: out.map(g => g.canvas), index, size: [4096, height], cells: pack.cells.map(c => [c.x, c.y, c.w, c.h, c.ox, c.oy, ...c.extra]) }
}
