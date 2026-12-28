// The strangers. Trains bring them and take them away; in between they queue, ask, sit, read, meet and miss each other.
// A day is a list of scenes, each { from, to, make }. make() writes the trips of one scene, and only when somebody looks.
import { curve } from '../../jam/people.js'
import { Trip, abreast, mixed } from './motion.js'
import { child, kin, man, porter, soldier, trunk, woman } from './wardrobe.js'
import { KIOSK, PI, TAU, clamp, rng } from './view.js'
import { PLACES as P, CHESSTABLE, DANCE, MEET, OPEN, TALKERS, kept, standing } from './ways.js'
import { leaves, trains } from './timetable.js'

export const hourOf = s => (s / 3600 + 4) % 24, at = (h, m = 0) => ((h + m / 60 - 4 + 24) % 24) * 3600
const WINDOW = Array.from({ length: 9 }, (_, i) => 22.4 + (i + 0.5) * 36.6 / 9), LONG = [0, 1, 0, 1, 0, 1, 0, 1, 0]
const week = info => info.weekday > 0 && info.weekday < 6

// People stepping off and getting on, per train.
const OFF = curve([[4, 4], [5.5, 12], [6.5, 60], [7.2, 140], [7.8, 168], [8.7, 172], [9.4, 95], [10.2, 42], [12, 48], [15, 48], [16.4, 80], [17.5, 100], [18.6, 95], [19.6, 80], [21, 66], [22.3, 48], [23.3, 30], [0.3, 12], [2, 3]])
const ON = curve([[4, 6], [6, 30], [7.3, 72], [8.5, 80], [9.5, 45], [12, 50], [15, 56], [16.2, 110], [17, 190], [18.3, 200], [19.2, 125], [20, 100], [21, 84], [22.5, 62], [23.4, 42], [0.3, 16], [1.5, 4], [2.6, 3]])
const OFFREST = curve([[4, 3], [7, 24], [9, 85], [11, 125], [14, 105], [17, 135], [19, 150], [21, 100], [22.5, 65], [0.3, 16], [2, 3]]), ONREST = curve([[4, 4], [7, 45], [9, 130], [11, 120], [14, 100], [17, 130], [19, 120], [21, 100], [22.5, 80], [0.3, 20], [2, 3]])
const mood = (info, s) => { const h = hourOf(s); return h > 18.2 || h < 3 ? 'late' : week(info) ? 'day' : 'rest' }
const exit = r => { const q = r(); return q < 0.7 ? P.front : q < 0.86 ? P.left : P.right }

// Every place in the hall where somebody may stand for a while. They are all laid out together, so nobody ever has to stand where another
// already stands: first where people stop to talk (TALKERS) and where the regulars have their posts, then spots to wait, each with its own bit of floor.
const POSTS = [[1.6, 57.6], [3.5, 58.5], [6.8, 57.2], [7.3, 57.6], [-1.6, 27.3], [12.2, 47.5], [6, 38], [-0.8, 26.2], [13.4, 47.8], [-9.2, 30.4], [9.4, 26.6], [3.6, 47], [2, 21], [5.6, 20.6], [6.4, 20.7], [8.7, 18.5], [7.4, 27.4], [-8.6, 33.4], [10.9, 38.6], [-1, 25.4], [11.6, 40.6], [3, 33], [11.4, 27.4], [14.4, 42.4], [14.4, 45.8], [14.4, 46.6]]
const DESKSIDE = [-1.05, -1.75, -2.35, -0.4, 0.35, 2.9, -2.95], ASKED = DESKSIDE.map(an => [KIOSK[0] + Math.cos(an) * 5.6, KIOSK[1] + Math.sin(an) * 5.6])
const SPOTS = [[10.6, 27.6, 2.35], ...ASKED.map(q => [...q, 0.5]), ...TALKERS.map(q => [...q, 1.2]), ...OPEN.map(q => [...q, 1.1]), ...MEET.slice(1).map(q => [...q, 1.1]), [...CHESSTABLE, 1.7], ...POSTS.map(q => [...q, 0.55])], inLine = (x, z) => WINDOW.some((w, i) => x < (LONG[i] ? -7.9 : -12.6) && Math.abs(z - w + (LONG[i] ? 0.07 : -0.05) * (x + 17.35)) < 0.85)
const patch = (seed, x0, x1, z0, z1, n, gap = 1.04) => { const r = rng(seed), out = []; for (let i = 0; i < 5000 && out.length < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (SPOTS.every(q => Math.hypot(q[0] - x, q[1] - z) > gap / 2 + q[2]) && !(Math.abs(x - 2.4) < 0.6) && !inLine(x, z) && Math.hypot(x - KIOSK[0], z - KIOSK[1]) > 4.6) { SPOTS.push([x, z, gap / 2]); out.push([x, z]) } } return out }
const LOOKOUT = patch(6, -8, 8.4, 56.6, 59.2, 24, 0.96), FRONT = patch(7, 3.6, 12.8, 30, 39.6, 21, 1.35), MIDWAY = [[1, 10, 33, 39, 14], [-9, -3, 38, 47, 10], [-6, 6, 19.4, 25.2, 14], [4, 11, 22, 30, 12]].map(([a, b, c, d, n], i) => patch(20 + i, a, b, c, d, n, 1.1)), ALONE = patch(8, -11.5, 12.6, 20, 57, 30, 1.1)
const WAIT = [null, patch(1, -15, -8.6, 47, 64, 22), patch(2, -9.4, -2.6, 37.5, 57.5, 36), patch(3, -3.4, 3.8, 38, 57.5, 34), patch(4, 3.2, 10.2, 37.5, 57.5, 36), patch(5, 10, 13.4, 45, 64, 22)].map(w => w?.filter(q => q[1] < 58.6 || Math.abs(q[0]) > 10.7)), UNDER = patch(9, -9, 9.8, 41, 57.4, 46, 0.98)
standing.push(...SPOTS)
// more: whoever does not come alone needs the places right beside it too.
const free = (spots, taken, a, b, r, more) => { const k = Math.floor(r() * spots.length), clear = j => (taken[j] ??= []).every(q => q[1] < a - 2 || q[0] > b + 2); for (let i = 0; i < spots.length; i++) { const j = (k + i * 7) % spots.length; if (!clear(j)) continue; const by = more ? spots.map((q, n) => n).filter(n => n !== j && Math.hypot(spots[n][0] - spots[j][0], spots[n][1] - spots[j][1]) < 1.3) : []; if (!by.every(clear)) continue; for (const n of [j, ...by]) taken[n].push([a, b]); return spots[j] } return null }

// How people walk: nobody is in a hurry who does not have to be. A little brisker in the rush, slower as the evening goes on, and everyone differently: one in
// seven is old, or tired, or has all the time in the world. idle: how many times they stop on the way across, more or less.
const AMBLE = curve([[4, 0.84], [6.5, 0.95], [7.5, 1.14], [8.9, 1.14], [9.8, 0.94], [12, 0.91], [16, 0.92], [16.9, 1.13], [18.4, 1.13], [19.4, 0.93], [21, 0.88], [22.5, 0.8], [0, 0.74], [3, 0.74]])
const amble = (r, s) => { const u = r(); const v = AMBLE(hourOf(s)) * (u < 0.15 ? 0.58 + u : 0.87 + (u - 0.15) * 0.33); return v < 0.95 ? v : 0.95 + (v - 0.95) * 0.4 }
const CASES = ['brief', 'case', 'brief', null, 'roll', null, 'rolled'], BAGS = ['handbag', 'handbag', 'handbag', 'case', null]
// One traveller, or a couple, or a family: the first of the list leads and the others keep them company.
export function party(id, r, info, s, o = {}) {
  const m = mood(info, s), q = r(), home = (m === 'rest' ? 0.16 : 0.05) + (info.feast ? 0.1 : 0), seed = mixed(id, info.day), fine = !week(info) || m === 'late' ? 0.2 : 0.09
  const he = () => { const u = r(); return u < 0.1 ? { cR: 'news' } : u < 0.16 ? { cL: 'case', cR: 'case' } : { cR: CASES[Math.floor(r() * CASES.length)] } }, she = () => ({ cR: BAGS[Math.floor(r() * BAGS.length)], cL: r() < (info.feast ? 0.3 : 0.14) ? ['hatbox', 'parcel', info.feast?.name === 'christmas' ? 'parcel' : 'flowers'][Math.floor(r() * 3)] : null })
  const v = amble(r, s), idle = 1 + mixed(id, info.day, 'idle') % 100 / 160, u = mixed(id, info.day, 'hands') % 100, hands = u < 14 ? 'behind' : u < 34 ? 'pocket' : null, old = v < AMBLE(hourOf(s)) * 0.7, aged = t => { if (old) { t.gait ??= 'old'; t.look = { ...t.look, c: { ...t.look.c, hair: u < 50 ? '#b9ad96' : '#d8d2c0' } } } if (t.cL === 'case' && t.cR === 'case') t.v *= 0.86; return t }
  if (q < home) { const fem = r() < 0.75, a = new Trip(id, fem ? woman(r, m) : man(r, m), { seed, idle, v: Math.min(v, 0.92) * 0.88, cR: fem ? 'handbag' : 'case', gait: 'hand', ...o }), out = [a, a.with(id + '/child', kin(child(r), a.look), { side: -0.52, back: 0.06, gait: 'handR', seed: seed + 1 })]; if (r() < 0.4) out.push(a.with(id + '/other', r() < 0.85 ? kin(fem ? man(r, m) : woman(r, m), a.look) : fem ? man(r, m) : woman(r, m), { side: 0.66, member: 2, cR: 'case', seed: seed + 2 })); return out }
  if (q < home + fine) { const a = new Trip(id, man(r, m), { seed, idle, v: Math.min(v, 0.98) * 0.9, ...o }), arm = r() < 0.5; return [a, a.with(id + '/her', woman(r, m), { side: arm ? 0.46 : 0.64, gait: arm ? 'arm' : null, cR: arm ? null : 'handbag', seed: seed + 1 })] }
  if (q < home + fine + 0.05) { const a = new Trip(id, man(r, m), { seed, idle, v: v * 0.95, ...he(), ...o }); return [a, a.with(id + '/friend', r() < 0.5 ? man(r, m) : woman(r, m), { side: 0.7, seed: seed + 1, cR: 'brief' })] }
  if (r() < 0.02) return [new Trip(id, soldier(r), { seed, idle, v, cL: 'kit', ...o })]
  return r() < 0.58 ? [aged(new Trip(id, man(r, m), { seed, idle, hands, v, ...he(), ...o }))] : [aged(new Trip(id, woman(r, m), { seed, idle, v: v * 0.96, ...she(), ...o }))]
}
// Whoever strolls is in view for longer, so fewer are sent across while the hall is full: some parties, picked by lot, stay at home. Everybody else comes just as
// they would have. Not the people held up by a late train, nor the ones round the band.
const SPARE = curve([[4, 0], [6.5, 0.06], [7.5, 0.19], [8.9, 0.19], [9.8, 0.12], [16, 0.13], [17, 0.28], [18.7, 0.28], [19.5, 0.2], [21, 0.13], [22.5, 0.06], [23.9, 0]])
const spared = (info, id, s) => mixed('stays at home', info.day, id) % 1000 < SPARE(hourOf(s)) * 1000, party1 = p => /^\S+ \S+ \d+/.exec(p.id)?.[0] ?? p.id
// Some do not even go straight there, but wander across by way of something else, and stand about for longer.
const roam = (a, r, to) => { a.idle = (a.idle ?? 0) + 0.7; return a.go(to, { via: [midway(r)] }) }
const midway = r => { let x, z, k = 0; do { const q = MIDWAY[Math.floor(r() * 4)]; [x, z] = q[Math.floor(r() * q.length)] } while (kept([x, z], 0.2) && k++ < 9); return [x + r() * 0.5 - 0.25, z + r() * 0.5 - 0.25] }, APART = [0, 1, 2, 3, 4].flatMap(k => MIDWAY.flatMap(q => q.filter((_, i) => i % 5 === k)))

function trainsOf(info) {
  const all = trains(info.weekday).map(t => { const leave = leaves(t, info.late) * 60; return { ...t, due: t.min * 60, leave, here: leave - t.stay * 60, gate: leave - 8.5 * 60 } })
  // Trains that come in on each other's heels, or into a hall already full of people held up by a late one, are not quite so full.
  // Trains that call for people at the same time have spots of their own to send them to.
  all.forEach((T, k) => { const clash = all.filter(o => o.track === T.track && o.gate + 120 > T.due - 1620 && o.due - 1620 < T.gate + 120), third = (_, i) => i % 3 === k % 3; T.wait = clash.length > 1 ? WAIT[T.track].filter((_, i) => i % clash.length === clash.indexOf(T)) : WAIT[T.track]; T.front = FRONT.filter(third); T.lookout = LOOKOUT.filter(third) })
  for (const T of all) T.full = 1 / (1 + 0.3 * all.filter(o => o !== T && Math.abs(o.here - T.here) < 210).length) * (all.some(o => o !== T && o.leave - o.due > 600 && T.here > o.due - 400 && T.here < o.leave) ? 0.72 : 1)
  // Now and then everything would come at once. A rough count, minute by minute, of the people the trains bring and call for; where it is too many for the hall, all those trains are a little emptier.
  const minutes = new Float32Array(1600), each = (T, add) => { const n = coming(T, info); for (let m = Math.floor(T.here / 60); m * 60 < T.here + 160 + n * 0.75; m++) add(m, n * Math.min(1, 95 / (100 + n * 0.75))); const [on, more, held] = departing(T, info), room = held ? 105 : 55, far = FAR.test(T.to) ? 25 : 18
    const here = m => 1 - clamp(((T.due / 60 - m - 1.6) / far)) ** 0.74, gate = Math.floor(T.gate / 60)   // the share of them who have come into the hall by minute m
    for (let m = Math.max(0, Math.floor(T.due / 60 - 1.6 - far)); m <= T.due / 60 + 1; m++) add(m, m < gate ? Math.min(room, on * here(m)) : on * (here(m) - here(m - 1)) + (m < gate + 2 ? Math.min(room, on * here(gate)) * 0.7 : 0))
    for (let m = Math.floor(T.due / 60); more && m <= gate + 1; m++) add(m, Math.min(more, more * (m * 60 - T.due) / (T.gate - T.due + 1))) }
  for (const T of all) each(T, (m, n) => { minutes[m] += n })
  for (const T of all) { let k = 1; each(T, (m, n) => { if (n > 12) { const most = MOST(hourOf(m * 60)); k = Math.min(k, most / Math.max(most, minutes[m])) } }); T.thin = k }
  minutes.fill(0); for (const T of all) each(T, (m, n) => { minutes[m] += n }); all.crush = s => { const m = Math.floor(s / 60), most = MOST(hourOf(s)); return clamp((Math.max(minutes[m] ?? 0, minutes[m + 2] ?? 0) / most - 0.92) * 2.2, 0, 0.6) }   // how much of the rest of the hall's life gives way then
  return all }

// In the rush hours many cut it fine, and the stairs are full of people going both ways.
const FINE = curve([[4, 0], [6.8, 0.05], [7.6, 0.3], [8.2, 0.52], [8.5, 0.52], [8.9, 0.36], [9.6, 0.08], [16, 0.06], [17, 0.26], [18.3, 0.26], [19.2, 0.05], [23, 0]])
// How many get off a train, and how many get on it: those in good time, and those who gather while it is held up.
// At 8:18, the hour of the picture, two trains empty at once; the rest of the hall gives way so the stairs can be full.
const MOST = h => h > 8.22 && h < 8.36 ? 160 : h < 12 ? 194 : 156, FAR = /LAKELAND|HERON|WINTERMERE|MARLEN/
const SHORT = { '08:44': 0.55, '08:32': 0.8 }   // short trains
const coming = (T, info) => (week(info) ? OFF(hourOf(T.here)) * 1.1 * (SHORT[T.id] ?? 1) : OFFREST(hourOf(T.here)) * 1.5) * press(info) * T.full * (T.thin ?? 1)
const departing = (T, info) => { const held = Math.max(0, T.leave - T.due - 180), n = (week(info) ? ON(hourOf(T.due)) * (2.3 - 0.75 * FINE(hourOf(T.due))) : ONREST(hourOf(T.due)) * 2.3) * press(info) * (T.to === 'MAIL TRAIN' ? 0.6 : 1) * (T.leave - T.due > 600 && ON(hourOf(T.due)) > 70 ? 0.75 : 1) * (T.thin ?? 1); return [n, held ? Math.min(n * 0.4, n * held / 3000, Math.max(8, 70 - n * 0.25)) : 0, held] }
function arrivals(T, info) {
  const r = rng(mixed('off', info.day, T.min)), n = Math.round(coming(T, info) * (0.8 + r() * 0.4)), out = [], door = P[T.track], taken = {}, span = 60 + n * 0.75; let met = 0
  for (let i = 0; i < n;) {
    const s = T.here + 6 + span * r() ** 1.25 + (i ? 0 : 1), id = `off ${T.id} ${i}`, group = party(id, r, info, s), a = group[0]; i += group.length; a.at(door, s)
    const u = r()
    if (u < 0.055 && met < 6 && group.length === 1) { // somebody is waiting for this one
      const wait = Math.min(480, 40 + r() * 500), spot = free(T.lookout, taken, T.here - wait, s + 60, r)
      if (spot) { met++; const fem = !a.look.fem, m = mood(info, s), g = new Trip(id + ' met', fem ? woman(r, m) : man(r, m), { cR: null, cL: r() < 0.3 ? 'flowers' : null, v: 0.88 }), warm = r() < 0.6, near = [spot[0] + 0.12, spot[1] + 0.52]
        a.go(near); const come = a.t; g.at(exit(r)).go(spot, { by: T.here - wait }).stay('tiptoe', { until: come - 9, face: [door.x, 70] }).stay('wave', { until: come - 1.5, face: [door.x, 70] })
        const long = warm ? 5 + r() * 6 : 2.6; g.stay(warm ? 'hug' : 'shake', { until: come + long, face: near }); a.stay(warm ? 'hug' : 'shake', { lasts: long, face: spot }); const talk = 4 + r() * 14; g.stay('talk', { lasts: talk, face: near, key: 1 }); a.stay('talk', { lasts: talk, face: spot, key: 1 }); g.member = 1; g.group = a.group
        const to = exit(r); a.mate = g.mate = 1; a.go(to, { v: 0.8, from: near }); const l = a.legs.at(-1), sides = abreast(l.line, [near, spot]); l.side = sides[0]; g.go(to, { v: 0.8, along: l.line, side: sides[1], from: spot }); out.push(g, ...group); continue } }
    if (u < 0.24) roam(a, r, exit(r)); else a.go(u > 0.955 ? P[['cafe', 'cafe', 'books', 'flowers'][Math.floor(r() * 4)]] : exit(r)); out.push(...group)
  }
  return out.filter(p => open(info, p) && !spared(info, party1(p), T.here))
}
export const SHUT = { cafe: [5.6, 23.6], books: [6.6, 21.4], flowers: [7.6, 20.3] }
// When a shop is open. The flowers go in early on Sundays.
export const hoursOf = (name, sunday) => name === 'flowers' && sunday ? [SHUT.flowers[0], 17.8] : SHUT[name]
const open = (info, p) => { const last = p.here; return last?.kind !== 'shop' || inside(hourOf(p.legs.at(-1).t1), hoursOf(['flowers', 'books', 'cafe'][last.i], info.weekday === 0)) }, inside = (h, [a, b]) => h >= a && h < b

// Sitting on one's own suitcase: set down behind, and sat on till it is time.
function suitcase(a, r, from, until) { const [x, z] = a.here, dir = PI + (r() - 0.5) * 1.7, act = r(); if (from > a.t + 2) a.stay('wait', { until: from, dir }); a.stay('sit', { until, x: x - Math.sin(dir) * 0.3, z: z - Math.cos(dir) * 0.3, dir, low: 0.5, how: act < 0.3 ? 0 : act < 0.55 ? 2 : 3, under: true, down: 'case', ...(act < 0.3 ? { cL: 'news' } : {}) }) }
function departures(T, info) {
  const r = rng(mixed('on', info.day, T.min)), [about, late, held] = departing(T, info), n = Math.round(about * (0.8 + r() * 0.4)), more = Math.round(late), out = [], door = P[T.track], taken = {}, front = {}, below = {}, far = FAR.test(T.to), fine = week(info) && !far ? FINE(hourOf(T.due)) : 0
  // When a train is held up, nobody can go down to it. They gather under the board and look at it, and more keep coming.
  for (let i = 0; i < n + more;) {
    const lead = i >= n ? -r() * Math.max(0, T.gate - 90 - T.due) : r() < fine ? 60 * (0.3 + 2.9 * r()) : 60 * (1.6 + (far ? 25 : 18) * r() ** 1.35), id = `on ${T.id} ${i}`, there = T.due - lead, group = party(id, r, info, there), a = group[0]; i += group.length; if (there < 90) continue
    const rush = lead < 42; if (rush) { for (const p of group) p.gait = p.gait === 'old' ? null : p.gait; a.v = Math.max(a.v, 1.3 + r() * 0.2); a.idle = 0 } else if (group.length === 1 && a.cR !== 'handbag' && a.cR !== 'case' && r() < 0.25) a.cR = 'case'
    a.at(r() < 0.94 ? exit(r) : P[['cafe', 'books', 'cafe', 'flowers'][Math.floor(r() * 4)]]); if (a.here.kind === 'shop' && !inside(hourOf(there), hoursOf(['flowers', 'books', 'cafe'][a.here.i], info.weekday === 0))) a.here = P.front
    const boards = T.gate + 5 + 110 * r() ** 1.6
    if (there < T.gate - 45) { const under = held && r() < 0.35 + held / 1800 ? free(UNDER, below, there - 5, boards + 5, r, group.length > 1) : null, spot = under ?? free(...(group.length < 3 && r() < 0.22 ? [T.front, front] : [T.wait, taken]), there - 5, boards + 5, r, group.length > 1); if (!spot) continue
      const q = r(); a.go(spot, { by: there }); let t = there; if (!held && a.cR === 'case' && group.length === 1 && boards - there > 90 && r() < 0.6) { t = boards - 20 - r() * 30; suitcase(a, r, there + 4 + r() * 20, t) } const book = q < 0.16 && group.length === 1
      while (t < boards - 60) { const long = Math.min(boards - t, 40 + r() * 110), cross = held && t > T.due - 150 && r() < (under ? 0.72 : 0.4); a.stay(cross ? (r() < 0.8 ? 'board' : 'clock') : book ? 'read' : group.length > 1 ? (r() < 0.7 ? 'talk' : 'board') : r() < 0.42 ? 'board' : r() < 0.2 ? 'clock' : 'wait', { lasts: long, ...(book && !cross ? { shared: false, cL: 'news', cR: null, dir: PI + r() * 2 - 1 } : { face: cross || r() < 0.5 ? [0, 68] : [spot[0] + r() * 4 - 2, spot[1] + r() * 4 - 1] }), of: Math.min(2, group.length) }); t += long }
      a.go(door) }
    else { a.go(door, { by: Math.min(there + 20, T.leave - 6), ...(a.here.kind !== 'shop' && r() < 0.3 && lead > 160 ? { via: [midway(r)] } : {}) }) }
    if (group.length === 1 && a.look.fem && r() < 0.06 && !a.legs.some(l => l.under)) { group.push(a.with(id + '/porter', porter(r), { side: 0.3, back: 1.5, cL: 'case', cR: 'big', member: 1 })) }
    out.push(...group)
  }
  // the ones who run, and the one who runs too late
  const busy = Math.min(2, n / 45); for (let i = 0; i < Math.floor(busy * r() * 1.3 + 0.25); i++) { const id = `run ${T.id} ${i}`, m = mood(info, T.leave), a = new Trip(id, r() < 0.7 ? man(r, m, { hat: r() < 0.5 ? null : 'fedora' }) : woman(r, m), { cR: r() < 0.7 ? 'brief' : 'case', v: 3.3 + r() * 1.1 }); a.at(exit(r)).go(door, { by: T.leave - 2 - r() * 14 }); out.push(a) }
  if (n > 8 && r() < 0.3) { const m = mood(info, T.leave), a = new Trip(`missed ${T.id}`, r() < 0.6 ? man(r, m) : woman(r, m), { cR: 'case', v: 3.4 }), top = [door.x + r() - 0.5, door.high ? 68.9 : 66.5]
    a.at(exit(r)).go(top, { by: T.leave + 3 + r() * 9, v: 3.4 }).stay('puff', { lasts: 6 + r() * 4, dir: 0 }).stay('wait', { lasts: 6 + r() * 6, dir: 0.4 }); const seat = [-2 + r() * 8, 47 + r() * 6]; a.go(seat, { v: 0.7 }).stay('board', { lasts: 12 + r() * 25, face: [0, 68] }).go(r() < 0.5 ? P.front : P.cafe, { v: 0.75 }); out.push(a) }
  return out.filter(p => open(info, p) && (held || !p.id.startsWith('on ') || !spared(info, party1(p), T.due)))
}

// ---- ticket windows: a real queue, one customer after another through the day ----
export const HOURS = [[5.4, 23.2], [5, 25], [5.8, 22.6], [4, 28], [6.2, 20.6], [6.4, 21.9], [6.6, 21.8], [6.9, 20.2], [7, 20]], CLOSED = [5, 8]
export const windowOpen = (i, h, info) => { const [a, b] = HOURS[i], q = h < 4 ? h + 24 : h; return q >= a && q < b && (week(info) || !CLOSED.includes(i)) }
const WANT = curve([[4, 0.12], [5.5, 0.4], [6.6, 0.85], [7.4, 1.25], [8.8, 1.2], [9.6, 0.75], [12, 0.85], [15, 0.8], [16.6, 1.15], [18.4, 1.15], [19.5, 0.9], [21, 0.72], [22.5, 0.5], [23.5, 0.35], [1, 0.12]])
function windows(info, i) { // who comes when, how long each takes: a day's list of numbers
  const r = rng(mixed('window', info.day, i)), [a, b] = HOURS[i], out = []; if (!windowOpen(i, a + 0.01 > 24 ? a - 24 : a + 0.01, info)) return out
  let t = (a - 4) * 3600 + 130 + r() * 100, k = 0; const end = Math.min((b - 4) * 3600 - 420, 86400 - 600), done = []
  while (t < end) { const serve = 26 + r() * 36, line = done.filter(q => q > t).length, most = (LONG[i] ? 9 : 4) * Math.min(1, 0.35 + WANT(hourOf(t)) * 0.6)
    if (line < most) { const start = Math.max(t + 1.5, (done.at(-1) ?? 0) + 3.2), over = start + serve; k++; if (!spared(info, `ticket ${i}/${k}`, t)) { out.push({ k: k - 1, t, over, start, ahead: done.filter(q => q > t - 5) }); done.push(over); if (done.length > 14) done.shift() } }
    t += -Math.log(1 - r() * 0.98) * 44 / (WANT(hourOf(t)) * (LONG[i] ? 1.25 : 0.7)) }
  return out
}
const SPACING = 0.98, place = (i, n, k) => [-17.35 + n * SPACING + (n ? Math.sin(n * 2.1 + i) * 0.08 : 0), WINDOW[i] + (LONG[i] ? -0.07 : 0.05) * n + Math.sin(n * 0.8 + i * 2) * 0.16]
function customer(info, i, q, all) {
  const r = rng(mixed('customer', info.day, i, q.k)), id = `ticket ${i + 1}/${q.k}`, group = party(id, r, info, q.t).slice(0, 1), a = group[0]; let n = q.ahead.length
  a.gait = null; a.at(exit(r)).go(place(i, n), { by: q.t }); const look = r() < 0.14 ? { shared: false, cL: 'news' } : {}, paper = look.cL && a.cL == null
  for (const over of q.ahead) { const step = over + 0.8 + (n - 1) * 0.55 + r() * 0.5; if (step > a.t + 0.6) a.stay(paper ? 'read' : 'queue', { until: step, dir: step - a.t < 1.9 && a.legs.at(-1).walk ? a.legs.at(-1).line.D.at(-1) : -PI / 2 + (r() - 0.5) * 0.4, ...(paper ? look : {}) }); n--; const to = place(i, n); if (Math.hypot(to[0] - a.here[0], to[1] - a.here[1]) > 0.1) a.go(to, { v: 0.6, ...(paper ? look : {}) }) }
  a.stay('serve', { until: Math.max(q.over, a.t + 8), dir: -PI / 2 }); const back = a.here
  // with the ticket in hand: to the train if its gate is open, otherwise to wait, or home
  const next = all.find(T => T.gate < a.t + 25 && T.leave > a.t + 75), via = [[back[0] + 1.2 + r(), back[1] + (r() < 0.5 ? -1 : 1) * (1.3 + r() * 0.4)]]
  if (next && r() < 0.6) a.go(P[next.track], { via }); else if (r() < 0.4) { const T = all.find(T => T.gate >= a.t + 25), open = APART.filter(q => !kept(q, 0.2)), spot = open[(i * 5 + q.k % 5) % open.length] ?? APART[0]; a.go(spot, { via }).stay(r() < 0.6 ? 'board' : 'clock', { lasts: 8 + r() * 30, face: r() < 0.7 ? [0, 68] : KIOSK }); if (T && T.gate - a.t < 200) a.legs.at(-1).t1 = a.t = Math.max(a.t, T.gate + r() * 60); a.go(T && T.gate - a.t < 1 ? P[T.track] : exit(r)) } else a.go(r() < 0.1 && inside(hourOf(a.t + 60), SHUT.cafe) ? P.cafe : exit(r), { via })
  return group
}

// ---- spots with a life of their own: the information desk, the benches, places where people stop to talk ----
// Fills one spot through the day: gap, somebody, gap, somebody. want: how often it is taken, 0 to 1, by the hour.
function* turns(r, from, to, want, stay, least = 14) { let t = from + r() * 200; while (t < to) { const w = clamp(want(hourOf(t)), 0.004, 0.97), long = stay(r, hourOf(t)); if (r() < 0.5 + w / 2) { yield [t, t + long]; t += long } t += least + -Math.log(1 - r() * 0.97) * long * (1 - w) / w } }
const ASK = curve([[4, 0.02], [5.5, 0.12], [7, 0.6], [8.5, 0.85], [10, 0.6], [13, 0.62], [17, 0.88], [18.5, 0.85], [20.5, 0.62], [22, 0.45], [23.5, 0.2], [0.7, 0.05]])
const SIT = curve([[4, 0.12], [5.5, 0.2], [7, 0.5], [8.3, 0.75], [12, 0.75], [16, 0.75], [18, 0.85], [20.5, 0.8], [22.4, 0.62], [23.6, 0.42], [1, 0.25], [3, 0.2]])
// floor that regulars use at set times: x, z, from, until, how wide
const KEEP = [[-0.2, 22.6, at(8, 12), at(8, 22), 2.6], [2, 25.6, at(8, 6), at(8, 26), 2.4], [5.6, 20.6, at(6, 50), at(9, 30), 2.2], [5.6, 20.6, at(16, 30), at(19, 50), 2.2], [10.8, 23.6, at(7, 50), at(8, 40), 2.8], [-7, 22.4, at(8, 14), at(8, 21), 3], [-11.4, 21.6, at(6, 40), at(11, 10), 1.6], [-11.4, 21.6, at(15, 40), at(20, 50), 1.6], [5, 26.6, at(7, 50), at(8, 35), 2.4], [8.6, 18.6, at(8, 0), at(8, 32), 2], [7.4, 25.6, at(18, 20), at(20, 50), 3.4, true]]
// Evenings when the porters fetch their brass and play with Anton: Sundays, and holidays.
export const DANCING = [at(18, 26), at(20, 42)], music = info => info.weekday === 0 || !!info.feast && (info.feast.n === 0 || info.feast.name === 'christmas' && info.feast.n >= -6 && info.feast.n < 0)
// Holidays fill the trains, and send more families.
const PRESS = { easter: { '-3': 1.25, '-2': 1.32, '-1': 1.3, 0: 1.4, 1: 1.3 }, fourth: { '-1': 1.3, 0: 1.2, 1: 1.2 }, thanks: { '-1': 1.45, 0: 0.85, 1: 1.1, 2: 1.15, 3: 1.3 } }, press = ({ feast: f }) => !f ? 1 : f.name === 'christmas' ? (f.n >= -5 && f.n < 0 ? 1.38 : f.n === 0 ? 0.6 : f.n < 0 ? 1.1 : 1.15) : PRESS[f.name][f.n] ?? 1
const TALK = curve([[4, 0.01], [6, 0.06], [7.2, 0.4], [8.5, 0.62], [10, 0.45], [12.5, 0.6], [15, 0.5], [17, 0.68], [18.5, 0.75], [20.5, 0.68], [22, 0.48], [23.3, 0.24], [0.6, 0.06], [1.5, 0.01]])
const REST = w => h => Math.min(0.97, w(h) * (h > 6 && h < 9 ? 0.7 : 1.08))

function asking(info, i, [a, b], k) { const r = rng(mixed('ask', info.day, i, k)), an = DESKSIDE[i], id = `asking ${i}/${k}`, g = party(id, r, info, a).slice(0, 1), p = g[0], spot = [KIOSK[0] + Math.cos(an) * 3.3, KIOSK[1] + Math.sin(an) * 3.3]; p.gait = null; p.at(exit(r)).go(spot, { by: a }).stay('desk', { until: b, face: KIOSK }); if (r() < 0.5 && i !== 6) p.go(ASKED[i]).stay('board', { lasts: 6 + r() * 14, face: [0, 68] }); p.go(exit(r)); return g }
export const SEATS = [31.5, 44.5, 57].flatMap(z => [0, 1, 2, 3, 4, 5].map(i => [15.12, z - 2.1 + i * 0.84]))
function sitter(info, i, [a, b], k) { const r = rng(mixed('sit', info.day, i, k)), [x, z] = SEATS[i], id = `bench ${i}/${k}`, p = party(id, r, info, a).slice(0, 1)[0], h = hourOf(a), night = h > 23.5 || h < 5.5, how = night ? 1 : r() < 0.35 ? 0 : 2 + Math.floor(r() * 3), over = Math.min(b, a + 5400); p.gait = null; p.at(r() < 0.8 ? exit(r) : P[1 + Math.floor(r() * 5)]).go([14.35, z], { by: a }).stay('sit', { until: over, x, z, dir: -PI / 2, how, shared: false, cL: how === 0 ? 'news' : null, cR: null }); p.go(r() < 0.5 ? P[1 + Math.floor(r() * 5)] : exit(r)); return [p] }
function talkers(info, i, [a, b], k) {
  const r = rng(mixed('talk', info.day, i, k)), [cx, cz] = TALKERS[i], n = r() < 0.55 ? 2 : r() < 0.75 ? 3 : 4, m = mood(info, a), out = [], turnBy = r() * TAU, R = n > 2 ? 0.66 : 0.47, group = `talk ${i}/${k}`, to = exit(r), together = r() < 0.55, up = r() < 0.4; let line, sides; const spots = Array.from({ length: n }, (_, j) => { const an = turnBy + j / n * TAU; return [cx + Math.sin(an) * R, cz + Math.cos(an) * R] })
  for (let j = 0; j < n; j++) { const spot = spots[j], p = new Trip(`${group}/${j}`, r() < 0.52 ? man(r, m) : woman(r, m), { member: j, group, v: amble(r, a), idle: 0.7, cR: r() < 0.5 ? ['handbag', 'brief', 'case', 'rolled'][Math.floor(r() * 4)] : null }); if (!p.look.fem && p.cR === 'handbag') p.cR = 'brief'
    const come = a + (j ? 4 + r() * 40 * (j - 0.5) : 0), leave = b + (together ? 0 : r() * 30 - 12); p.at(up && j ? P[1 + Math.floor(r() * 5)] : exit(r)).go(spot, { by: come }); if (!j) p.stay('look', { until: Math.min(b - 20, a + 5), face: [cx, cz] })
    p.stay('talk', { until: Math.max(p.t + 5, leave), face: [cx, cz], of: n, key: k }); if (r() < 0.35) p.stay('shake', { lasts: 2.2, face: [cx, cz] })
    if (together && n < 4) { p.v = 0.78; p.mate = 1; if (!j) { p.go(to); line = p.legs.at(-1); sides = abreast(line.line, spots); line.side = sides[0]; line.from = spot } else { const gone = Math.max(p.t, line.t0); if (gone > p.t) p.legs.at(-1).t1 = p.t = gone; p.go(to, { along: line.line, side: sides[j], from: spot }) } } else p.go(exit(r)); out.push(p) }
  return out
}

// Somebody waiting for somebody. Usually they come. Sometimes nobody does.
const HOPE = curve([[4, 0.02], [5.5, 0.12], [7, 0.45], [8.5, 0.6], [10, 0.4], [12.5, 0.55], [15, 0.45], [17, 0.75], [18.5, 0.85], [20.5, 0.82], [22, 0.6], [23.3, 0.3], [0.6, 0.06], [1.5, 0.01]])
function waiting(info, i, [a, b], k) {
  const r = rng(mixed('alone', info.day, i, k)), id = `alone ${i}/${k}`, m = mood(info, a), spot = ALONE[i], fem = r() < 0.5, p = new Trip(id, fem ? woman(r, m) : man(r, m), { cR: fem ? 'handbag' : [null, 'brief', 'case', 'rolled'][Math.floor(r() * 4)], cL: r() < 0.09 ? 'flowers' : null, v: amble(r, a), idle: 0.6 }), book = r() < 0.18
  p.at(exit(r)).go(spot, { by: a }); if (p.cR === 'case' && b - a > 90 && r() < 0.6) suitcase(p, r, a + 5 + r() * 20, b - 9 - r() * 20); while (p.t < b - 12) { const u = r(); p.stay(book && u < 0.7 ? 'read' : u < 0.3 ? 'board' : u < 0.45 ? 'clock' : u < 0.55 ? 'watch' : u < 0.7 ? 'look' : 'wait', { until: Math.min(b - 3.4, p.t + (u < 0.55 ? 6 : 18) + r() * 40), face: u < 0.3 ? [0, 68] : u < 0.45 ? KIOSK : [spot[0] + r() * 6 - 3, spot[1] + r() * 6 - 4], ...(book && u < 0.7 ? { cL: 'news' } : {}) }) }
  if (r() < 0.62) { const q = new Trip(id + ' friend', r() < 0.7 !== fem ? woman(r, m) : man(r, m), { v: 0.92, group: id, member: 1 }), whence = r() < 0.45 ? P[1 + Math.floor(r() * 5)] : exit(r), an = Math.atan2((whence.x ?? (whence === P.left ? -17 : whence === P.right ? 17 : spot[0])) - spot[0], (whence.z ?? 13) - spot[1]) + (r() - 0.5) * 1.2, near = [spot[0] + Math.sin(an) * 0.52, spot[1] + Math.cos(an) * 0.52], warm = r() < 0.5; q.at(whence).go(near, { by: b }); p.stay('wave', { until: Math.max(p.t + 1.5, b - 0.5), face: near }); const over = p.t + (warm ? 4 + r() * 4 : 2.4), talk = 5 + r() * 40, to = r() < 0.18 && inside(hourOf(over + 100), SHUT.cafe) ? P.cafe : exit(r)
    p.stay(warm ? 'hug' : 'shake', { until: over, face: near }).stay('talk', { lasts: talk, face: near, key: 1 }); q.stay(warm ? 'hug' : 'shake', { until: over, face: spot }).stay('talk', { lasts: talk, face: spot, key: 1 }); p.v = q.v = 0.8; p.mate = q.mate = 1; p.go(to, { from: spot }); const l = p.legs.at(-1), sides = abreast(l.line, [spot, near]); l.side = sides[0]; q.go(to, { along: l.line, side: sides[1], from: near }); return [p, q] }
  if (r() < 0.4) p.stay('watch', { lasts: 5, dir: PI }).go(exit(r), { v: 0.62 }); else p.go(r() < 0.5 ? P[1 + Math.floor(r() * 5)] : exit(r)); return [p]
}

// At the top of the stairs, beside the doors: waiting for the gate to open, or for somebody to come through it.
const LANDING = [[-8.7, 69.1], [-3.35, 69.2], [-2.65, 68.9], [2.6, 69.1], [3.3, 68.85], [8.75, 69.15], [-8.2, 68.75], [9.2, 68.7]], TOP = curve([[4, 0], [6.4, 0.15], [7.4, 0.6], [8, 0.96], [8.5, 0.96], [9.1, 0.6], [10, 0.25], [12.5, 0.35], [15, 0.25], [16.8, 0.6], [18.2, 0.7], [19.4, 0.4], [21, 0.3], [22.6, 0.15], [23.8, 0]])
function above(info, i, [a, b], k) {
  const r = rng(mixed('landing', info.day, i, k)), m = mood(info, a), [x, z] = LANDING[i], fem = r() < 0.45, p = new Trip(`landing ${i}/${k}`, fem ? woman(r, m) : man(r, m), { cR: fem ? 'handbag' : ['brief', 'case', 'rolled', null][Math.floor(r() * 4)], v: amble(r, a) }), foot = () => [x * 0.75 + r() * 2 - 1, 59.2 - r()], door = Math.abs(x) < 9 && r() < 0.4 ? P[x < -3 ? 2 : x < 3 ? 3 : 4] : null
  p.at(exit(r)).go([x, z], { by: a, via: [foot()] }); while (p.t < b - 8) { const u = r(); p.stay(u < 0.25 ? 'watch' : u < 0.5 ? 'look' : u < 0.62 ? 'read' : 'wait', { until: Math.min(b, p.t + 8 + r() * 40), dir: r() < 0.6 ? PI + (r() - 0.5) * 1.8 : (x < 0 ? 1 : -1) * PI * 0.5 + (r() - 0.5) * 0.8, ...(u >= 0.5 && u < 0.62 ? { cL: 'news' } : {}) }) }
  if (door) p.go(door); else p.go(exit(r), { via: [foot()] }); return [p]
}

// Deep snow, and no more trains tonight: families and strangers settle down on their luggage and sleep till the first train.
const TRUNKS = [trunk(0.95, 0.42, 0.55, '#7a4f29'), trunk(0.8, 0.44, 0.5, '#143f48'), trunk(0.9, 0.4, 0.5, '#b98a55'), trunk(0.75, 0.42, 0.5, '#5c3a20')], CAMP = [...WAIT[1].filter((_, i) => i % 2), ...WAIT[5].filter((_, i) => i % 2), ...FRONT.filter((_, i) => i % 2), ...ALONE.filter((_, i) => i % 3 === 1), ...WAIT[3].filter((_, i) => i % 5 === 1)]
function stranded(info, i) {
  const r = rng(mixed('snowed in', info.day, i)), [x, z] = CAMP[i], a = at(22, 20) + r() * 6400, b = 86400 + at(5, 5) + r() * 2400, id = `snowed in ${i}`, look = r() < 0.5 ? man(r, 'day') : woman(r, 'day'), p = new Trip(id, look, { cR: 'case', v: 0.72 }), out = [p], dir = PI + (r() - 0.5) * 1.6
  p.at(r() < 0.5 ? exit(r) : P[1 + Math.floor(r() * 5)]).go([x, z - 0.1], { by: a }).stay('board', { lasts: 10 + r() * 30, face: [0, 68] }).stay('sit', { until: a + 900 + r() * 3600, x, z, dir, how: 2, cR: null }).stay('sit', { until: b, x, z, dir, how: 1, cR: null }).stay('look', { lasts: 5 + r() * 14, dir }); p.go(P[1 + Math.floor(r() * 5)], { cR: 'case' })
  const sleeper = p.legs.findIndex(l => l.act === 'sit')
  if (r() < 0.6) { const own = [x + 0.62 * Math.cos(dir), z - 0.62 * Math.sin(dir)], q = new Trip(id + '/child', kin(child(r), look), { group: id, member: 1, v: 0.75 }); q.at(p.legs[0].line.Z[0] < 20 ? P.front : P[2]).go([own[0], own[1] - 0.1], { by: a + 1 }).stay('look', { until: a + 45, face: [0, 68] }).stay('sit', { until: b - 4, x: own[0], z: own[1], dir: dir - 0.2, how: 1, low: 0.4 }).stay('look', { until: p.legs.at(-1).t0, dir }).go(p.here); out.push(q) }
  out.things = out.map((q, k) => { const l = q.legs.find(l => l.act === 'sit'); return { id: `${id} trunk ${k}`, model: TRUNKS[(i + k * 2) % 4], x: l.x, y: l.z + 0.02, dir: l.dir + PI / 2, up: 0, deep: l.z + 0.25, from: q.legs[0].t0, to: q.legs.at(-1).t1, in: { trip: q, t0: l.t0 - 2, t1: l.t0 - 0.3, ahead: 0.3, side: 0.3, up: 0.1 }, out: { trip: q, t0: q.legs.at(-1).t0, t1: q.legs.at(-1).t0 + 1.7, ahead: 0.3, side: 0.3, up: 0.3 } } }); return out
}

// ---- shops, and people who only came to look ----
const TRADE = curve([[5, 0.2], [6.5, 1.6], [8, 4.2], [9.5, 2.6], [12.3, 4.6], [14, 2.8], [17, 4], [19, 4.4], [21, 3.2], [22.5, 2], [23.7, 0.8], [1, 0]]), DRIFT = curve([[4, 0.1], [5.5, 0.6], [7, 6], [8.4, 11], [9.6, 7], [11, 6], [12.5, 9], [15, 7], [17, 11], [19, 11], [20.5, 9], [22, 5.5], [23.3, 2.6], [0.5, 0.8], [1.5, 0.15]])
function shoppers(info, k, crush) { const r = rng(mixed('shops', info.day, k)), out = [], n = TRADE(hourOf(k * 300)) * 3 * (0.7 + r() * 0.6) * (week(info) ? 1 : 1.25) * (1 - crush)
  for (let i = 0; i < n; i++) { const s = k * 300 + r() * 300, name = ['cafe', 'cafe', 'books', 'flowers', 'cafe'][Math.floor(r() * 5)]; const hours = hoursOf(name, info.weekday === 0); if (!inside(hourOf(s) - 0.02, hours) || !inside(hourOf(s) + 0.06, hours)) continue; const g = party(`shop ${k}/${i}`, r, info, s), a = g[0]; if (r() < 0.5) a.at(exit(r), s).go(P[name]); else { if (name === 'flowers' && g.length === 1) a.cL = 'flowers'; if (name === 'books' && g.length === 1) a.cR = 'parcel'; a.at(P[name], s).go(r() < 0.35 ? P[1 + Math.floor(r() * 5)] : exit(r)) } out.push(...g) } return out }
// Passers-by who stop at the edge of the dance floor. Every other place is taken in turn, so there is always room to stand.
const watch = (a, r, n) => { const q = -2.5 - n * 0.385 + r() * 0.12, R = 3.45 + (n % 3) * 0.3; a.go([DANCE[0] + Math.sin(q) * R, DANCE[1] + Math.cos(q) * R]).stay(r() < 0.7 ? 'queue' : 'look', { lasts: 12 + r() * 45, face: DANCE }) }
function drifters(info, k, crush) { const r = rng(mixed('drift', info.day, k)), out = [], n = DRIFT(hourOf(k * 300)) * 5.4 * (0.7 + r() * 0.6) * (week(info) ? 1 : 1.1) * (1 - crush), band = music(info) && k * 300 > DANCING[0] + 900 && k * 300 < DANCING[1] - 1200; let seen = 0
  for (let i = 0; i < n; i++) { const s = k * 300 + r() * 300, g = party(`by ${k}/${i}`, r, info, s), a = g[0], away = !band && spared(info, `by ${k}/${i}`, s); a.at(exit(r), s); if (band && seen < 6 && r() < 0.3) watch(a, r, seen++ * 2 + k % 2); const to = r() < 0.3 ? P[1 + Math.floor(r() * 5)] : exit(r); if (a.legs.length === 0 && g.length === 1 && r() < 0.05) { const from = a.here; a.go(midway(r)).stay('pat', { lasts: 3.6, dir: a.legs[0].line.D.at(-1) }).stay('wait', { lasts: 2 + r() * 3, dir: a.legs[0].line.D.at(-1) }).go(from === P.front ? from : exit(r)) } else if (a.legs.length === 0 && r() < 0.5) roam(a, r, to); else { if (to === a.here) continue; a.go(to) } if (!away) out.push(...g) } return out }

// Seats that belong to somebody: Mr. Osei and Mr. Blum, Grace, Abel, Rose. Seat, from, until, on which days.
const EARLY = at(18, 12), LATE = at(20, 58)
const HELD = [[3, at(17, 50), at(22, 0), [1, 2, 3, 4, 5, 6]], [11, at(17, 25), at(18, 32), [1, 2, 3, 4, 5]], [10, at(18, 50), at(21, 20), [5]], [6, at(19, 0), at(19, 55), [3]]]
// The day's scenes. Everything is listed at once, cheaply; people are only made for the minutes somebody watches.
export function crowdOf(info) {
  const list = [], all = trainsOf(info), add = (from, to, make) => list.push({ from, to, make })
  for (const T of all) { add(T.here - 560, T.here + 420 + 260, () => arrivals(T, info)); add(T.due - 30 * 60, T.leave + 200, () => departures(T, info)) }
  for (let i = 0; i < 9; i++) for (const q of windows(info, i)) add(q.t - 170, q.over + 600, () => customer(info, i, q, all))
  const chain = (tag, n, want, stay, make, before, after, least) => { for (let i = 0; i < n; i++) { let k = 0; for (const s of turns(rng(mixed(tag, info.day, i)), tag === 'seat' ? 5700 : 140, 86400 - 900, want, stay, least)) { const id = k++; if ((mixed(tag, info.day, i, id, 'crush') % 100) / 100 < all.crush(s[0]) || tag !== 'seat' && spared(info, `${tag} ${i}/${id}`, s[0])) continue; if (tag === 'seat' && i < 6 && music(info) && s[1] > EARLY && s[0] < LATE) continue; if (tag === 'seat' && HELD.some(q => q[0] === i && s[1] > q[1] - 60 && s[0] < q[2] + 60 && q[3].includes(info.weekday))) continue; if ((tag === 'chat' || tag === 'alone') && KEEP.some(q => (!q[5] || music(info)) && q[2] < s[1] && q[3] > s[0] && Math.hypot((tag === 'chat' ? TALKERS : ALONE)[i][0] - q[0], (tag === 'chat' ? TALKERS : ALONE)[i][1] - q[1]) < q[4])) continue; add(s[0] - before, s[1] + after, () => make(info, i, s, id)) } } }
  const rest = !week(info), tone = w => rest ? REST(w) : w
  chain('desk', 7, tone(ASK), r => 16 + r() * 60, asking, 160, 230, 10)
  chain('seat', 18, tone(SIT), (r, h) => h > 23.6 || h < 5.5 ? 2400 + r() * 3000 : 160 + r() ** 2 * 1500, sitter, 180, 180, 30)
  // The band stands right in front of the first bench. Those who sit there came early, and stay to the end.
  if (music(info)) for (const i of [0, 1, 2, 4, 5]) { const s = [EARLY + 40 + mixed('early', info.day, i) % 420, LATE - 60 - mixed('till the end', info.day, i) % 500]; add(s[0] - 180, s[1] + 180, () => sitter(info, i, s, 'band')) }
  chain('chat', TALKERS.length, tone(TALK), r => 45 + r() * 260, talkers, 180, 280, 40)
  chain('alone', ALONE.length, tone(HOPE), r => 60 + r() ** 1.5 * 560, waiting, 180, 300, 80)
  chain('landing', LANDING.length, tone(TOP), r => 50 + r() ** 1.5 * 260, above, 180, 180, 40)
  if (info.sky?.heavy) for (let i = 0; i < CAMP.length; i++) add(at(22, 0), 86400 + 7200, () => stranded(info, i))
  for (let k = 0; k < 287; k++) { add(k * 300, k * 300 + 520, () => shoppers(info, k, all.crush(k * 300 + 150))); add(k * 300, k * 300 + 640, () => drifters(info, k, all.crush(k * 300 + 150))) }
  return list
}
export { TALKERS, trainsOf }
