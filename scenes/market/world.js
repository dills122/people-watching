// Who is in the square, what stands there and what burns there, at any moment. No drawing here. Metres: x right, y away.
// story.js decides what a day brings, plan.js turns that into people with somewhere to be, and this reads the clock.
import { curve } from '../../jam/people.js'
import { chip, clamp, giveWay, lerp, smooth } from './life.js'
import { FARTABLES, FIRES, TABLES } from './nav.js'
import { FL, gnd, LP, MAN, SLIDE, STALLS } from './place.js'
import { BUILD, Day } from './plan.js'
import { days } from './story.js'
import { roll } from './wardrobe.js'
import { season, weatherAt } from './weather.js'

const DAY = 86400e3, plans = new Map(), hours = pts => curve(pts.map(([h, v]) => [h % 24, v]))
function planOf(rec, t0) { const key = rec.day + '/' + rec.key; let d = plans.get(key); if (!d) { if (plans.size > 4) plans.delete(plans.keys().next().value); plans.set(key, d = new Day(rec, t0)) } return d }
function plansAt(frame) { const t0 = frame.time - frame.local.ms, list = [planOf(frame.today, t0)]; if (frame.local.ms < 6e6 && frame.yesterday) list.push(planOf(frame.yesterday, t0 - DAY)); return list }

// ---- everyone on view
let last = { time: NaN }
export function cast(frame) {
  if (last.time === frame.time && last.key === frame.today.key) return last.list
  const list = []; for (const d of plansAt(frame)) d.who(frame.time, list)
  giveWay(list); last = { time: frame.time, key: frame.today.key, list }; return list
}

// ---- what stands about
export function stallState(rec, n, h) { // [how far it is built, how full the table is, which stock]
  for (const [a, b] of rec.stalls[n] ?? []) { if (h < a - BUILD || h > b + BUILD) continue; const up = h < a ? (h - a + BUILD) / BUILD : h > b ? 1 - (h - b) / BUILD : 1, f = (h - a) / (b - a); return { up, f, h, a, b } } return null
}
const ware = (s, f) => clamp(s.a > 15 ? 3 + 4.6 * f ** 1.2 : 7.7 * f ** 1.5, 0, 7.99)
const row = id => { const [x, z] = LP((id - 0.8) / 6); return [x, z] }, SHOPS = ['1', '2', '3', '4', '5', '6', '7', '9', '11']
export function things(frame) {
  cast(frame) // so that what people drop, carry and put down is known
  const { hour, day } = frame.local, h = hour < 4 ? hour + 24 : hour, time = frame.time, t = time / 1000, rec = frame.today, list = [], put = (n, x, y, o = {}) => list.push({ n, x, y, ...o }), [plan, ...before] = plansAt(frame), stalls = [], W = weather(frame), gust = 0.35 + W.wind * (1 + 0.8 * Math.max(0, Math.sin(t / 7.3)) * Math.max(0, Math.sin(t / 19)))
  for (const n of Object.keys(STALLS)) { const s = stallState(rec, n, h); if (!s) continue; const part = (a, b) => smooth((s.up - a) / (b - a))
    // Back poles, boards one after another, front poles, then the cloth: lifted up folded, pulled forward, and never quite still.
    const back = part(0, 0.07), boards = part(0.05, 0.3), front = part(0.27, 0.34), lift = part(0.34, 0.4), out = part(0.4, 0.62), X = STALLS[n].x
    if (back > 0) list.push({ n: n + '.back', grow: back }); if (boards > 0) list.push({ n: n + '.table', wipe: Math.ceil(boards * 7 - 0.02) / 7 }); if (out > 0.02) stalls.push([n, Math.round(out * 8) / 8])
    // What lies on the table: set out a few at a time, and gone the same way as it is sold.
    const sold = s.h < s.a ? 8 - (8 - ware(s, 0)) * part(0.62, 1) : s.h > s.b ? 8 - (8 - ware(s, 1)) * part(0.72, 1) : ware(s, s.f); { const i = Math.floor(sold), u = sold - i, less = s.h > s.a && s.h < s.b ? smooth(u * (s.b - s.a) * 3600 / 8 / 40) : u; if (i < 7) list.push({ n: `${n}.goods.${i + 1}` }); if (i < 8 && less < 1) list.push({ n: `${n}.goods.${i}`, wipe: 1 - less }) }
    if (front > 0) list.push({ n: n + '.poles', grow: front }); const blow = gust * (0.045 * Math.sin(t * 1.9 + X) + 0.034 * Math.sin(t * 3.7 + X * 2))
    // Rain: an extra breadth of cloth comes forward over the customers, on two more poles. A gust: down it comes.
    const flap = W.flap * out, S = STALLS[n], m = FL / S.at[1], G = rec.gust?.n === n ? (h - rec.gust.at) * 3600 : -1, blown = G > 0 && G < 190, again = blown ? smooth((G - 172) / 15) : 1, down = blown ? clamp((G - 0.25) / 0.85) ** 2 * (1 - again) : 0
    if (blown) { list.splice(list.findLastIndex(q => q.n === n + '.poles'), 1); for (const i of [0, 1]) { const u = clamp((G - 0.16 * i) / (0.95 + 0.2 * i)), land = G - 1.15 - 0.36 * i; list.push({ n: 'pole', x: S.at[0] + (i ? S.w - 0.05 : 0.05), y: S.at[1] - 0.03, shade: 0, rot: (1.5 * u ** 2.4 - (land > 0 && land < 0.5 ? 0.16 * Math.sin(land * 6.28) : 0)) * (1 - again) }) } }
    if (flap > 0.5) list.push({ n: n + '.poles', dy: 12.2 * FL / (S.at[1] - 1.15) - 12.2 * FL / S.at[1], grow: smooth(flap * 2 - 1) * 0.94, Z: S.at[1] - 1.15 })
    // In a gust it bellies out, drops, and hangs down over everything from the back poles.
    const drop = blown ? 0.3 * Math.sin(3.1416 * clamp(G / 0.7)) * (1 - again) + 1.18 * down + (G > 1.1 && G < 6 ? 0.12 * Math.sin((G - 1.1) * 5.5) * Math.exp(1.1 - G) : 0) : 0
    if (lift > 0) list.push({ n: n + '.sheet', tall: lerp(0.13, 1, out) + blow * out * (1 + 1.4 * down) + 0.66 * flap + drop, dy: (1 - lift) * 34, ...(flap > 0.05 ? { Z: S.at[1] - 1.1 } : {}) }); const hung = part(0.62, 0.72); if (hung > 0 && (n === 'bread' || n === 'cloth' || n === 'fish' || n === 'meat')) list.push({ n: n + '.hang', dy: n === 'fish' ? 0 : drop * m * 1.2, wipe: Math.ceil(hung * 6 - 0.02) / 6 }) }
  const year = season(rec.yearDay), snowy = W.snow > 0.18, cover = smooth((W.snow - 0.18) / 0.16); list.push({ n: 'fountain', shade: 0 }, { n: year.tree, shade: 0 }, { n: 'bench', x: 17.6, y: 28.6, size: 0.9, foot: 1 }, { n: 'roof' }, { n: 'platform' }); if (year.leaves && W.snow < 0.35) list.push({ n: year.leaves, lies: 1, fade: (0.35 - W.snow) / 0.13 })
  if (snowy) { list.push({ n: 'fountain.snow', shade: 0, fade: cover }, { n: 'roof.snow', fade: cover }); if (year.tree === 'tree.bare' || year.tree === 'tree.fall.3') list.push({ n: 'tree.snow', shade: 0, fade: cover }) }
  if (rec.slide) put('slide', SLIDE[0], SLIDE[1], { flat3: 1 }); if (rec.man) { const a = rec.man.built; if (!a || h > a) { const s = rec.man.fallen ? 3 : !a || h > a + 0.42 ? 2 : h > a + 0.2 ? 1 : 0, u = !a || s > 2 ? 1 : (h - a - [0, 0.2, 0.42][s]) / 0.1; put('snowman.' + s, MAN[0], MAN[1], { foot: 0.5, size: 1.1, grow: lerp([0.05, 0.5, 0.7][s] ?? 1, 1, smooth(u)) }) } }
  for (const p of [plan, ...before]) for (const w of p.items) { if (w.from && (time < w.from || time > w.to)) continue; const at = p.place(w, time); if (!at) continue; if (w.fixed) list.push({ n: w.n, shade: 1, ...at }); else { if (w.n === 'post') at.up *= 0.44; list.push({ n: w.n, ...w.o, ...at }) } if (w.n === 'sail') { list.pop(); const { cloth, size = 1 } = w.o, deep = size > 1 ? 2.6 : 2.1; if (at.up > 0) { put('sail.roll.' + cloth, at.x, at.y, { up: at.up + 0.6, size: 1 + 0.35 * (size - 1), shade: 0, fade: at.up / 0.25 }); continue } const u = smooth((time - w.on) / 9000) * smooth((w.off - time) / 7000); put('sail.back', at.x * (at.y + deep) / at.y, at.y + deep, { size, grow: smooth(u * 2.5), foot: 0.2 }); put('sail.poles', at.x, at.y, { size, grow: smooth(u * 2.5), foot: 0.2 }); if (u > 0.4) put('sail.' + cloth, at.x, at.y - 0.01, { size, tall: smooth((u - 0.4) / 0.6) * (1 + 0.6 * gust * (0.03 * Math.sin(t * 2.1 + at.x) + 0.02 * Math.sin(t * 4.3 + at.y))), shade: 0 }) }
    if (w.n === 'trestle' && h > 15) put('lantern', at.x - 0.86, at.y - 0.01, { up: at.up + 0.95, size: 1.1, shade: 0 }); if (w.n === 'table') put('lantern', at.x + 0.15, at.y - 0.02, { up: at.up + 0.78, size: 0.75, shade: 0 }) }
  { const at = plan.cards && plan.place(plan.cards, time); if (at) put('lantern', at.x, at.y - 0.02, { up: at.up + 0.74, size: 0.9, shade: 0 }) }
  // Wood for the winter, a broken wheel against the wall, a wreath where there was a wedding, and where the fires have been.
  put('woodpile', -14.9, 45.3, { foot: 0.8, size: 0.62 + 0.075 * Math.min(8, rec.wood + (rec.load ? 6 * clamp((h - rec.load) / 0.3) : 0)) }); if (rec.wheel) put('wheel', 24.4, 76.4, { foot: 0.4 }); for (const p of rec.wreaths) { const [x, y] = row([5, 4, 1][p]); put('wreath', x + 0.12, y - 0.15, { up: 2.62, shade: 0 }) } list.push({ n: 'scorch', flat3: 1, x: FIRES.big[0], y: FIRES.big[1], k: 0.35 + 0.5 * rec.scorch })
  put('ladder', -20.95, 58.7, { foot: 0.2, flip: -1 })
  // The dog has them in his mouth, or is about to.
  if (plan.snatch && time > plan.snatch.from) { const p = plan.snatch.trip.at(time); if (p) { const f = p.track / 57.2958; put('sausages', p.x + Math.cos(f) * 0.62, p.y - Math.sin(f) * 0.62 - 0.02, { up: 0.42, shade: 0, size: 0.62, rot: 0.12 * Math.sin(p.walked * 5) }) } }
  // Far things: a mill on each hill, a ship on the river, rooks, doves and the cat on our roof.
  const wind = 0.24; list.push({ n: 'mill', px: 1262, py: 139, s: 17 / 125, Z: 396, rot: (t * wind) % 6.2832, shade: 0 }, { n: 'mill', px: 1586, py: 128, s: 14 / 125, Z: 396, rot: (t * wind * 1.1 + 1) % 6.2832, shade: 0 }); { const u = ((t / 5200) % 1); list.push({ n: 'ship', px: 1262 - u * 60, py: 146 + u * 3, s: 0.11, Z: 396, shade: 0, fade: Math.min(u, 1 - u) * 30 }) }
  const light = clamp((hour - rec.rise + 0.3) / 0.5) * clamp((rec.set + 0.4 - hour) / 0.5); for (let i = 0; i < 17 * light; i++) { const a = t * (0.05 + 0.012 * roll('rk' + i)) + i * 0.7, X = 1280 + Math.sin(a) * (120 + 60 * roll('ra' + i)) + Math.sin(a * 2.7 + i) * 22, Y = 52 + Math.cos(a * 1.3 + i) * 26 + roll('rb' + i) * 18; list.push({ n: 'rook.' + (Math.sin(t * 5 + i * 2) > 0 ? 0 : 1), px: X, py: Y, s: 0.12 + 0.08 * roll('rs' + i), Z: 395, shade: 0, fade: 17 * light - i }) }
  const then = s => ((h + (s - t) / 3600 - 4) % 24 + 24) % 24 + 4; doves(t, list, s => { const q = then(s); return q > rec.rise && q < rec.set + 0.1 }); ourCat(t, list, then, rec)
  // Shutters go down one by one in the morning and up again in the evening.
  const flat = []; SHOPS.forEach((s, i) => { const open = rec.wd === 0 ? (s === '2' ? 14.1 : 99) : 6.75 + 0.7 * roll('opens' + s + day), shut = s === '2' ? 23.1 : 17.6 + 0.9 * roll('shuts' + s + day), u = clamp((h - open) / 0.006) * clamp((shut - h) / 0.006); if (u > 0) flat.push({ n: 'shop.' + s, grow: smooth(u) }) })
  { const u = 1 - clamp((h - rec.gate[0]) / 0.008) * clamp((rec.gate[1] - h) / 0.008); if (u > 0) flat.push({ n: 'gate.shut', wipe: smooth(u) }) }
  // Which rooms have a light in them.
  const lit = new Array(48).fill(0); for (let i = 1; i < 44; i++) lit[i] = HOME(hour + (roll(`home${i}/${day}`) - 0.5) * 1.4) * (0.65 + 0.8 * roll(`rooms${i}`))
  const ale = h >= 16.5 && h < 24.3 ? lerp(0.95, 0.3, smooth((h - 22.9) / 0.5)) : 0.1; lit[2] = Math.max(lit[2], ale); lit[10] = Math.max(lit[10], ale * 0.8); lit[3] = Math.max(lit[3], h >= 26 || h < 7 ? 0.5 : 0)
  lit[12] = rec.feast ? smooth((h - 17.3) / 0.3) * smooth((22.6 - h) / 0.3) : 0.35 * smooth((h - 17) / 0.3) * smooth((19.7 - h) / 0.3); lit[13] = 0.45; lit[14] = (h >= 17 && h < 18.4) || (h >= 5.6 && h < 7) || (rec.wd === 0 && h >= 8 && h < 11) ? 0.9 : 0.12
  return { things: list, flat, stalls, lit, smoke: [0.7, 0.5, 0.8].map((v, i) => v * Math.min(1.2, SMOKE(hour + i * 0.4) + (W.temp < 3 ? 0.35 : 0))), bare: year.tree === 'tree.bare', falling: W.snow < 0.3 ? year.falling * light * (0.3 + W.wind) : 0, air: { balls: (plan.balls ?? []).flatMap(b => { const q = (time - b.from) / b.ms, i = Math.floor(q), u = (q - i - 0.63) / 0.26; if (i < 0 || i >= b.n || u < 0 || u > 1) return []; const [p, r] = i % 2 ? [b.b, b.a] : [b.a, b.b], e = chip(b.c, 60 + i) * 0.5; return [[lerp(p[0], r[0], u * (0.93 + e * 0.2)), lerp(p[1], r[1], u) - 0.1, 1.25 - 0.25 * u + 1.5 * u * (1 - u)]] }), fires: flames(frame, plan).map(f => f.air), sparks: plan.sparks?.(time), jets: true, chimneys: [] } }
}
const HOME = hours([[4, 0.03], [5.2, 0.16], [6.4, 0.42], [7.6, 0.2], [9, 0.04], [15.5, 0.06], [17, 0.4], [18.5, 0.62], [20.3, 0.55], [21.4, 0.3], [22.4, 0.11], [23.5, 0.035], [26, 0.02]]), SMOKE = hours([[4, 0.4], [6, 1], [9, 0.7], [11, 1], [14, 0.5], [17.5, 1], [21, 0.7], [23.99, 0.25], [26, 0.2]])
// Doves on our own roof: they sit, and now and then all go up at once and come round again.
function doves(t, list, day) { // at dusk they go off to wherever doves sleep, and at sunrise they are back
  const P = 71, n = Math.floor(t / P), f = t % P, here = day(n * P), next = day((n + 1) * P), fly = here && next && roll('doves' + n) < 0.6 ? clamp((f - 30) / 9) : 0, up = fly > 0 && fly < 1; if (!here && !next || !next && f > 38 || !here && f < 30) return
  if (here !== next && f >= 30) { let all = true; for (const [i, X, Y] of [[0, 354, 811], [1, 372, 813], [2, 398, 817], [3, 414, 812], [4, 436, 816]]) { const u = clamp((f - 30 - i * 0.35) / 6), e = here ? u : 1 - u; if (e > 0 && e < 1) list.push({ n: 'dove.up', px: X + (here ? 1 : -1) * (400 + i * 24) * e ** 1.3, py: Y - 900 * e ** 1.15, s: 0.42 * (1 - 0.45 * e), Z: 18.2, flip: 1, rot: (here ? -0.35 : 0.2) + 0.22 * Math.sin(t * 11 + i), shade: 0 }); else if (!e) list.push({ n: 'dove', px: X, py: Y, s: 0.42, Z: 18.2, flip: 1, shade: 0 }) } return }
  for (const [i, X, Y, flip] of [[0, 354, 811, -1], [1, 372, 813, 1], [2, 398, 817, -1], [3, 414, 812, 1], [4, 436, 816, 1]]) { const u = clamp((fly * 1.25 - i * 0.05) / 1.0); if (up && u > 0 && u < 1) { const a = u * 6.2832; list.push({ n: 'dove.up', px: X + Math.sin(a) * (190 + i * 18) + 60 * (1 - Math.cos(a)), py: Y - (1 - Math.cos(a)) * (150 + i * 12), s: 0.42 * (1 - 0.32 * Math.sin(u * 3.1416)), Z: 18.2, flip: Math.cos(a) > 0 ? 1 : -1, rot: 0.22 * Math.sin(t * 11 + i), shade: 0 }) } else { // a step along the ridge, or round to face the other way
      const a = t / 3.7 + i, b = t / 7.3 + i * 0.4, n = Math.floor(a), m = Math.floor(b), u = smooth((a - n) * 3.7 / 0.5), v = smooth((b - m) * 7.3 / 0.45), at = q => 3 * Math.sin(q * 2.4), way = q => (roll('d' + i + q) < 0.5 ? flip : -flip); list.push({ n: 'dove', px: X + lerp(at(n - 1), at(n), u), py: Y - 1.2 * Math.sin(u * Math.PI), s: 0.42, Z: 18.2, aside: lerp(way(m - 1), way(m), v), shade: 0 }) } }
}
// The black cat on our roof has its places along the ridge, and moves on when it feels like it. By day it keeps to the chimney end, away from the doves.
function ourCat(t, list, then, rec) {
  const P = 1380, spot = n => { const q = then(n * P), r = roll('cat' + n); if (q > 8.8 && q < 10) return [232, 'cat', 1]; const X = q > rec.rise - 0.6 && q < rec.set + 0.6 ? [166, 200, 232, 262, 296] : [166, 232, 300, 356, 402, 440]; return [X[Math.floor(r * X.length)], ['cat', 'soot.sit', 'soot.wash', 'soot.sit'][Math.floor(roll('cat does' + n) * 4)], roll('cat looks' + n) < 0.6 ? 1 : -1] }
  const n = Math.floor(t / P), s = t - n * P, [A] = spot(n - 1), [B, does, flip] = spot(n), way = Math.sign(B - A), walks = 44 * s < Math.abs(B - A), X = walks ? A + way * 44 * s : B, o = { px: X, py: 797 + (X - 232) * 0.188, Z: 18.2, shade: 0 }
  list.push(walks ? { ...o, n: 'soot.' + Math.floor(44 * s / 71.4 / 0.35 % 1 * 6), s: 0.47, flip: way, rot: 0.186 } : { ...o, n: does, s: does === 'cat' ? 0.42 : 0.47, flip, rot: does === 'cat' && flip < 0 ? 0.36 : 0 })
}
// Every open fire: what burns, and the light it gives.
function flames(frame, plan) {
  const h = frame.local.hour < 4 ? frame.local.hour + 24 : frame.local.hour, out = [], add = (x, y, hh, size, seed, k, lamp, smoke) => { if (k > 0.02) out.push({ air: { x, y, h: hh, size: size * (0.45 + 0.55 * k), seed, smoke }, lamp: { x, y, k, seed, ...lamp } }) }, rests = w => w && plan.place(w, frame.time)?.up === 0 ? smooth((frame.time - w.on) / 60e3) * smooth(((w.off ?? 1e18) - 1000 - frame.time) / 40e3) : 0, low = lerp(1, 0.55, smooth((h - 23) / 0.6))
  add(...FIRES.tavern, 0.88, 0.85, 2, rests(plan.braziers[0]) * low, { h: 1.18, reach: 8.5, power: 1.15, halo: 2.4 }); add(...FIRES.dance, 0.88, 0.85, 3, rests(plan.braziers[1]) * low, { h: 1.18, reach: 8.5, power: 1.15, halo: 2.4 }); add(...FIRES.coals, 0.98, 0.55, 1, rests(plan.coals), { h: 1.2, reach: 6.5, power: 0.95, halo: 1.8 }, 1)
  { const k = h < 8 ? smooth((frame.today.rise + 0.4 - h) / 0.4) * 0.6 : smooth((h - frame.today.set + 1.1) / 0.1) * low; add(...FIRES.gate, 0.88, 0.9, 4, k, { h: 1.18, reach: 10, power: 1.1, halo: 2.6 }) }
  { const k = smooth((h - 16.83) / 0.12) * (0.25 + 0.75 * smooth((23.2 - h) / 0.9)) * smooth((24.4 - h) / 0.5); add(...FIRES.big, 0.12, 1.35, 5, k * (1 - 0.72 * weather(frame).rain), { h: 0.7, reach: 11, power: 1.25, halo: 3.4 }, 1) }
  return out
}
const MOST = 40
export function lamps(frame, L) {
  const { hour, day } = frame.local, h = hour < 4 ? hour + 24 : hour, rec = frame.today, time = frame.time, out = [], k = L.dark, warm = [1.40, 0.93, 0.50]; if (k < 0.01) return out
  const on = (x, y, hh, reach, power, o = {}) => out.push({ x, y, h: hh, reach, power: power * k, c: warm, glow: clamp(power / 0.5), halo: 0.9, seed: 1 + ((x * 7.3 + y * 3.1) % 29 + 29) % 29, ...o }), late = lerp(1, 0.6, smooth((h - 23.6) / 0.6)), plan = plansAt(frame)[0], night = h > 23.9 || h < 5.6
  for (const { lamp: f } of flames(frame, plan)) on(f.x, f.y, f.h, f.reach, f.power * f.k, { flicker: 0.16, halo: f.halo, seed: f.seed, glow: f.k })
  const still = w => { const p = plan.place(w, time); return p && p.up === 0 ? smooth((time - w.on) / 5000) * smooth((w.off - 300 - time) / 2500) : 0 }
  for (const { x, y, item } of [...plan.tables, ...plan.far]) { const s = still(item); if (s) on(x + 0.15, y, 1.25, 4, 0.82 * s, { halo: 0.8 }) }
  { const s = still(plan.cards); if (s) on(7.05, 26.0, 1.15, 3.4, 0.8 * s, { halo: 0.7 }) } if (h > 17.3 && h < 20.85) on(11.45, 24.7, 1.35, 5.2, 1.0 * smooth((h - 17.3) / 0.01) * smooth((20.85 - h) / 0.01), { halo: 0.8 })
  for (const w of plan.poles) { const s = still(w); if (s) on(w.x + 0.38 * w.o.post, w.y, 2.15, 6.8, 0.95 * s * late, { halo: 1.0 }) }
  for (const n of Object.keys(STALLS)) { const s = stallState(rec, n, h); if (s && s.up > 0.7) { const { at: [x, y], w, d } = STALLS[n]; on(x + w * 0.47, y + d * 0.35, 2.45, 4.8, 1.0 * smooth((s.up - 0.7) / 0.3), { halo: 0.7 }) } }
  { const [x, z] = row(2); on(x + 0.7, z + 0.4, 2.7, 7, 1.1 * smooth((h - 16.4) / 0.2) * smooth((24.4 - h) / 0.2), { halo: 1.3 }) } { const [x, z] = row(3); on(x + 0.7, z + 0.3, 2.3, 8, h > 12 ? 1.2 * smooth((h - 26.3) / 0.1) : 1.2 * smooth((7.5 - h) / 0.3), { halo: 1.3 }) }
  if (h > 16.7 || h < 8) { on(-4.75, 83, 3.1, 8, 0.95 * late, { flicker: 0.13, halo: 1.6 }); on(1.45, 83, 3.1, 8, 0.95 * late, { flicker: 0.13, halo: 1.6 }); on(30.2, 65.2, 3.4, 8, 0.95 * late, { flicker: 0.13, halo: 1.6 }) } on(12.6, 83, 2.7, 6, 0.95 * smooth((h - 16.6) / 0.2) * smooth((24 - h) / 0.3), { halo: 1.3 })
  let fixed = out.filter(l => l.power > 0.005).sort((a, b) => b.power - a.power).slice(0, 34); const carried = cast(frame).filter(p => p.lamp).map(p => { const f = p.face / 57.2958, jan = p.id === 'Jan the watchman', side = 0.3 * clamp(2.5 * (p.ring === undefined ? Math.cos(f) : Math.cos(p.ring * 0.7854)), -1, 1); return { x: p.x + side, y: p.y - 0.25, h: 0.85, reach: jan ? 4.4 : 3.4, power: (jan ? 1.0 : 0.72) * k, c: warm, glow: 1, halo: jan ? 1.1 : 0.7, seed: roll(p.id) * 29, id: p.id, near: p.edge ? p.open ?? 1 : 1 } }).sort((a, b) => b.power - a.power || (a.id < b.id ? -1 : 1))
  // There is only so much light to go round. If there are too many lanterns, the last ones dim little by little as others come nearer.
  let room = MOST - fixed.length - 1; for (const l of carried) { l.power *= l.near * clamp(room); l.glow = l.near; room -= l.near }
  return [...fixed, ...carried]
}
let sky = { time: NaN }
export function weather(frame) { if (sky.time !== frame.time || sky.key !== frame.today.key) sky = { time: frame.time, key: frame.today.key, now: weatherAt(frame) }; return sky.now }

export default { days }
