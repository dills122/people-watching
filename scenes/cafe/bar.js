// The barman's day. He is wherever something has to go over the counter: he clears a waiter's tray and loads it again,
// stands a drink before whoever comes to the zinc, and takes the empty glass back. Everything goes through his hand.
import { SPOTS } from './ground.js'
import { walkTime } from './legs.js'
import { at } from './service.js'
const S = 1000, MINUTE = 60 * S
export const TRAY = { hatch1: [SPOTS.hatch1.x + .38, 14.99], hatch2: [SPOTS.hatch2.x + .36, 14.99] }, BEHIND = { hatch1: 'serve1', hatch2: 'serve2', barA: 'zA', barB: 'zB', barC: 'zC', barD: 'zD', barE: 'zE' }
// What they drink standing up depends on the hour.
const pours = (h, r) => h < 10.6 ? ['cup', ...(r < .7 ? ['croissant'] : [])] : h < 15 ? [r < .4 ? 'wine' : r < .75 ? 'glassA' : 'cup'] : h < 18 ? [r < .3 ? 'cup' : r < .7 ? 'glassA' : 'glassP'] : [r < .35 ? 'wine' : r < .6 ? 'glassA' : r < .85 ? 'glassP' : 'snifter']
export function bar(desk, drinkers, R) {
  // desk: spells at the hatches, already fixed, [from, to, hatch, acts]; drinkers: [{ id, place, a, b }]
  const spells = desk.map(([a, b, h, acts]) => ({ a, b, place: BEHIND[h], acts: acts.map(q => ({ ...q, hatch: h })) })), counter = [], reach = (p, q) => p === q ? 0 : walkTime(p, q, 1) + 1000
  const fit = (place, ready, dur) => { spells.sort((x, y) => x.a - y.a); let s = ready; for (let i = 0; i <= spells.length; i++) { const l = spells[i - 1], n = spells[i]; if (l) s = Math.max(s, l.b + reach(l.place, place)); if (!n || s + dur + reach(place, n.place) <= n.a) return s } return s }
  // Whoever stays long drinks more than one.
  const rounds = drinkers.flatMap(d => { const n = Math.max(1, Math.round((d.b - d.a) / (38 * MINUTE))); return Array.from({ length: n }, (_, i) => ({ ...d, a: d.a + (d.b - d.a) * i / n + (i ? 9 * S : 0), b: i < n - 1 ? d.a + (d.b - d.a) * (i + 1) / n - 4 * S : d.b })) })
  for (const d of rounds.sort((x, y) => x.a - y.a)) {
    const r = R('drink', d.id, d.place, Math.round(d.a / MINUTE)), p = SPOTS[d.place], things = pours(d.a / 36e5 + 4, r), x = p.x + Math.sin(p.yaw) * .42 - Math.cos(p.yaw) * .1, one = 1500
    const s = fit(BEHIND[d.place], d.a + 1800 + 2500 * r, things.length * one + 900), mine = things.map((n, i) => ({ n, x: x + .19 * i, z: 15.02 - .02 * i, from: s + (i + 1) * one, to: 1e12, who: d.id })); if (s > d.b - 90 * S) continue
    counter.push(...mine); spells.push({ a: s, b: s + things.length * one + 900, place: BEHIND[d.place], acts: mine.map(i => ({ n: i.n, x: i.x, z: i.z, at: i.from, up: 1 })) })
    const q = fit(BEHIND[d.place], d.b + 2600, things.length * 1100 + 900); mine.forEach((i, k) => { i.to = q + 500 + k * 1100 }); spells.push({ a: q, b: q + things.length * 1100 + 900, place: BEHIND[d.place], acts: mine.map(i => ({ n: i.n === 'croissant' ? 'saucer' : i.n, x: i.x, z: i.z, at: i.to, up: 0 })) })
  }
  spells.sort((x, y) => x.a - y.a); const stays = [{ place: 'yard', until: at(5, 28) }], acts = []; let here = 'zinc', t = at(5, 28) + walkTime('yard', 'zinc', 1), k = 0
  for (const s of spells) { // back to his own corner with a cloth when there is time for it, and otherwise he stays where he is
    acts.push(...s.acts); const home = s.a - t > reach(here, 'zinc') + reach('zinc', s.place) + 9 * S, from = home ? 'zinc' : here, idle = R('idle', k++) < .3 ? 'pour' : 'polish'
    if (home && here !== 'zinc') stays.push({ place: here, until: t + 1500 }); stays.push({ place: from, until: Math.max(t, s.a - walkTime(from, s.place, 1)), doing: from === 'zinc' ? idle : 'mind the bar' }, { place: s.place, until: s.b, doing: 'hand over' }); here = s.place; t = s.b
  }
  if (here !== 'zinc') stays.push({ place: here, until: t + 1500 }); stays.push({ place: 'zinc', until: at(1, 24), doing: 'polish' }, { place: 'yard' })
  return { crew: { stays, pace: 1, load: [], acts: acts.sort((x, y) => x.at - y.at) }, counter }
}
