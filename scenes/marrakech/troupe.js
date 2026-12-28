// A travelling troupe that comes to the square now and then and stays a week: rope walkers, with a drummer and a man who passes the hat.
// They wheel their masts in one morning, sleep in a striped tent, and pack up on the seventh night.
import { between, trail, longer, chain, took, smooth, at, HOUR, MINUTE, lerp } from './move.js'
const SEC = 1000, END = 24 * HOUR, { sin, max, min } = Math
export const MASTS = [[-18.9, 47.6], [-7.4, 50.2]], TOP = 9, HOUSE = { X: -12.8, Z: 49, r: 4.6 }, BOOTH = [-27.4, 73]
const DOOR = [BOOTH[0] + .1, BOOTH[1] - .35], PARK = [-22.7, 71.2], LONG = Math.hypot(MASTS[1][0] - MASTS[0][0], MASTS[1][1] - MASTS[0][1])

export function troupe({ k, R, job, ring, scale, visit, stay, set, thing, add, late, busyDay }) { // k: which day of their week it is
  const first = k === 1, last = k === 7, forever = 1e9, show = at(16, 50), over = at(21, last ? 24 : 36)
  job(first ? at(8, 50) : 0, () => {
    const up = i => first ? at(10, 8) + i * 21 * MINUTE : -forever, down = i => last ? at(21, 46) + i * 9 * MINUTE : forever
    MASTS.forEach(([x, y], i) => set({ name: 'mast', x, y, from: up(i), to: down(i), raise: 26 * SEC, stands: 1, lit: [at(17, 34) + late, over + (6 + 5 * i) * SEC] })); set({ name: 'booth', x: BOOTH[0], y: BOOTH[1], from: first ? at(9, 34) : -forever, to: last ? at(22, 6) : forever, raise: 26 * SEC, stands: 1 })
    MASTS.forEach(([x, y], i) => thing('hurricane', x + (i ? -1.1 : 1.1), y - .7, show, over + (3 + i) * SEC, { glow: [at(17, 28) + late, over + i * SEC] }))
    // their barrow, with everything they own on it
    const L = longer(between('W2', PARK, 0), 3, 0), O = longer(between(PARK, 'W2', 0), 0, 3), come = at(9, 12), gone = at(22, 16), long = took(L.length, .68), own = { kind: 'handcart', load: 'load', r: 1.05, team: 'troupe', seed: .5 }, stand = { at: PARK, face: [99, PARK[1]], from: 0 }
    add(chain('troupe cart', first ? come : 0, [...(first ? [{ line: L, pace: .68 }] : []), { ...stand, until: last ? gone : END }, ...(last ? [{ line: O, pace: .68 }] : [])], { ...own, emptied: first ? [come + long + 4 * MINUTE, come + long + 13 * MINUTE] : [-2, -1], filled: last ? [at(21, 58), at(22, 12)] : [END + 1, END + 2] }))
    // four of them. 0 the rope walker, 1 his daughter, 2 the drummer, 3 the man with the hat
    const HOME = [[MASTS[0][0] + 1.6, MASTS[0][1] - 1.1], [MASTS[1][0] - 1.5, MASTS[1][1] - 1.6], [HOUSE.X - 1.1, HOUSE.Z - 1.3], [HOUSE.X + 1.5, HOUSE.Z - 2]], REST = [[-3.3, -1.7], [-2.2, -2.3], [1.4, -2.2], [2.3, -1.4]].map(([x, y]) => [BOOTH[0] + x, BOOTH[1] + y])
    for (let i = 0; i < 4; i++) {
      const lag = i * 9 * SEC, turn = i < 2 ? { rope: i } : { act: i === 2 ? 'drum' : 'show', pose: i === 2 ? 'sit' : 'stand' }, act = (t0, t1) => ({ at: HOME[i], from: t0 + lag, until: t1 - lag * .4, face: [HOUSE.X, HOUSE.Z - 12], ...turn }), sit = (t0, t1) => ({ at: REST[i], from: t0 + lag, until: t1 + lag, pose: 'sit', act: i % 2 ? 'talk' : 'sip', talk: i % 2, face: [BOOTH[0] - .4, BOOTH[1] - 3.5] })
      const o = { key: 'troupe' + i, tent: 1, gate: DOOR, gate2: DOOR, open: [true, true], pace: .76 }, id = 'troupe' + i
      if (first) { // everyone walks in with the barrow, and there is work for all of them
        const T = trail(L, [1.5, 2.7, 3.3, 4.3][i], [0, .8, -.7, .4][i]), here = T.points.at(-1), haul = (p, t1, act = 'haul') => ({ at: p, until: t1 + lag * .5, act, face: [p[0] + (i % 2 ? -3 : 3), p[1] + .4] }), jobs = [haul([BOOTH[0] + [-1.9, .9, 1.9, -.9][i], BOOTH[1] - .9], at(9, 36)), ...(i === 1 ? [haul([-21.8, 70], at(10, 52), 'lay')] : MASTS.map(([x, y], n) => haul([x + [-1.2, 0, 1.2, .3][i], y - [.9, 0, .8, 1.5][i]], at(10, 10) + n * 21 * MINUTE)))], parts = [{ line: T, pace: .68, act: i ? undefined : 'push', carry: i === 1 ? 'basket' : i === 3 ? 'sack' : undefined }]; let p = here
        for (const s of [...jobs, sit(0, at(16, 34)), { ...act(0, over) }]) { delete s.from; parts.push({ line: between(p, s.at) }, s); p = s.at } parts.push({ line: between(p, DOOR) }); add(chain(id, come, parts, { ...o, open: [false, true], team: undefined, seed: R(id) })); continue }
      visit(id, [sit(at(8, 6), at(9, 14)), act(at(11, 1), at(11, 52)), sit(at(11, 56), at(12, 40))].map((s, n) => n ? { ...s, from: undefined } : s), o)
      if (last) { const T = trail(O, [1.5, 2.7, 3.3, 4.3][i], [0, .8, -.7, .4][i]), start = T.points[0], work = MASTS.map(([x, y], n) => ({ at: [x + [-1.2, .2, 1.2, .3][i], y - [.9, 1.4, .8, 1.5][i]], until: at(21, 47) + n * 9 * MINUTE + lag * .3, act: 'haul', face: [x, y] })), stops = [act(show, over), ...work, { at: [BOOTH[0] + [-1.9, .9, 1.9, -.9][i], BOOTH[1] - .9], until: at(22, 7) + lag * .3, act: 'haul', face: [BOOTH[0], BOOTH[1]] }], parts = [{ line: between(DOOR, HOME[i]) }]; let p = null
        for (const s of stops) { if (p) parts.push({ line: between(p, s.at) }); parts.push({ ...s, from: undefined }); p = s.at } parts.push({ line: between(p, start) }, { at: start, until: gone, face: PARK }, { line: T, pace: .68, act: i ? undefined : 'push', carry: i === 1 ? 'lantern' : i === 3 ? 'sack' : undefined }); add(chain(id, show + lag - took(between(DOOR, HOME[i]).length, .76), parts, { ...o, open: [true, false], seed: R(id) })) }
      else visit(id, [act(show, over)], o)
    }
  })
  ring('rope', HOUSE, [24, 28, 28], scale([[16.8, 0], [17.1, 16], [17.7, 44], [19, 72], [20.6, 62], [21.3, 20], [21.6, 0], [12, 0]], busyDay), at(16, 50), over - 2 * MINUTE, 1, [8, 34], .42, { gaze: 1 })
  if (!first) ring('rope day', HOUSE, [22, 24], scale([[10.9, 0], [11.1, 16], [11.4, 34], [11.75, 20], [11.9, 0], [16, 0], [6, 0]], busyDay), at(10, 58), at(11, 51), 0, [6, 24], .42, { gaze: 1 })
}

// Over the rope and back along the ground, each from his own mast, one after the other. Everything follows from how long they have stood there.
const TURN = 160
export function onTheRope(e, i, since, left) {
  const s = since / 1000 + i * TURN / 2, c = s % TURN; e.act = 'clap'; e.high = 0; if (c > 84) e.eased = smooth(84, 84.9, c) * smooth(TURN, TURN - .9, c); if (since / 1000 < c || left / 1000 < TURN - c || c > 84) return
  const [A, B] = i ? [MASTS[1], MASTS[0]] : MASTS, home = [e.x, e.y], foot = [A[0], A[1] - .3], dir = [(B[0] - A[0]) / LONG, (B[1] - A[1]) / LONG], go = (p, q, u) => { e.x = lerp(p[0], q[0], u); e.y = lerp(p[1], q[1], u) }, walk = (p, q, u, moving) => { go(p, q, u); const n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; e.dx = (q[0] - p[0]) / n; e.dy = (q[1] - p[1]) / n; e.walking = moving; e.walked = u * n; e.act = null; e.pace = .62; e.stride = 0 }, steps = (a, b) => { e.stride = smooth(a, a + 1.2, c) * smooth(b, b - 1.2, c) }, act = (name, a, b) => { e.act = name; e.eased = smooth(a, a + .9, c) * smooth(b, b - .9, c) }, up = h => { e.up = h; e.high = h / TOP }
  if (c < 3) { walk(home, foot, smooth(0, 3, c), true); steps(0, 3); return }
  if (c < 17) { go(foot, A, smooth(12, 14, c)); up(TOP * smooth(3, 14.4, c)); if (c < 14.4) act('climb', 3, 14.4); else { act('reach', 14.4, 60); e.carry = 'balance'; e.fades = smooth(14.6, 15.8, c); e.sway = smooth(15.5, 18, c) } e.dx = dir[0]; e.dy = dir[1]; return }
  if (c < 56) { const u = .5 * smooth(17, 32, c) + .5 * smooth(39, 53, c), mid = c > 32 && c < 39; walk(A, B, u, u > 0 && u < 1 && !mid); if (e.walking) steps(...(c < 36 ? [17, 32] : [39, 53])); act('reach', 0, 56); e.fades = smooth(56, 54.8, c); up(TOP - .7 * u * (1 - u)); e.sway = smooth(56, 53.5, c); e.wobble = smooth(31.5, 33.5, c) * smooth(39.5, 37.5, c); e.carry = 'balance'; e.along = i ? 1 - u : u; e.cheer = Math.max(0, 1 - Math.abs(c - 54) / 5); return }
  if (c < 66) { go(B, [B[0], B[1] - .3], smooth(56, 58, c)); up(TOP * (1 - smooth(56, 65.5, c))); act('climb', 56, 66); e.dx = dir[0]; e.dy = dir[1]; e.cheer = Math.max(0, 1 - Math.abs(c - 54) / 5); return }
  walk([B[0], B[1] - .3], home, smooth(66, 84, c), c < 84); steps(66, 84)
}
// Everyone round the rope watches whoever is up there: heads go back, faces follow him across, children point, and there is clapping when he is over.
// lately: where the two of them are, and where they were a moment ago, step by step.
export function lookUp(people, lately) {
  const seen = lately.map(up => { let w = 0, x = 0, y = 0, high = 0; for (const p of up) { const k = smooth(.04, .5, p.high ?? 0); w += k; x += p.x * k; y += p.y * k; high = Math.max(high, k) } return w ? [x / w, y / w, high] : null }), now = seen[0], high = now ? now[2] : 0, cheer = Math.max(0, ...lately[0].map(p => p.cheer ?? 0))
  for (const p of people) { if (!p.gaze || p.walking) continue; p.high_ = high * smooth(0, 1500, p.gaze); if (!now) continue
    p.looks = headed(p, seen); p.looking = p.high_
    const c = p.seed * 613 % 1, joy = c < .84 ? smooth(.12 + .5 * c, .3 + .5 * c, cheer) : 0, point = c > .8 ? smooth(.75, 1, high) : 0, hush = smooth(.35, .6, high)
    if (joy) { p.act = c < .36 ? 'cheer' : 'clap'; p.eased = joy } else if (point) { p.act = 'pointup'; p.eased = point } else if (p.act) { p.act = hush === 1 ? null : p.act; p.eased = 1 - hush } p.talk = p.act === 'talk' }
}
// how far each of them has to turn his head, now and at each step before, to keep his eyes on it
export const headed = (p, seen) => { const a = Math.atan2(p.dy, p.dx); return seen.map(q => { if (!q) return 0; const d = Math.atan2(q[1] - p.y, q[0] - p.x) - a; return 1.25 * Math.tanh(Math.atan2(Math.sin(d), Math.cos(d)) / 1.25) }) }
