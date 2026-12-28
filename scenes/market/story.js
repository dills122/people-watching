// The story, a day at a time. Yesterday matters: what is kept in `state` changes what can be seen. The record is what
// happens today, in hours (25 is one in the morning). Nothing here is drawn or walked; plan.js turns it into people.
import { LATITUDE } from './place.js'
import { coverAt, forecast, sky } from './weather.js'
const RAD = Math.PI / 180, between = (r, a, b) => a + (b - a) * r, r2 = v => Math.round(v * 1000) / 1000
export function daylight(yearDay) { const tilt = -23.44 * Math.cos(2 * Math.PI * (yearDay + 10) / 365.25) * RAD, lat = LATITUDE * RAD, w = Math.acos((Math.sin(-0.8 * RAD) - Math.sin(lat) * Math.sin(tilt)) / (Math.cos(lat) * Math.cos(tilt))) / RAD / 15; return [12 - w, 12 + w] }

// Sweethearts, one pair after another. Each has clothes you can pick out from the window.
export const PAIRS = [
  { he: 'Pieter', she: 'Lijsbet', his: { coat: 'blue', lower: 'grey', hat: 'bare', hair: 'fair', beard: false }, hers: { coat: 'rose', lower: 'slate', hat: 'braids', hair: 'red', linen: 'white' }, home: 'house5' },
  { he: 'Marten', she: 'Aleydis', his: { coat: 'green', lower: 'red', hat: 'cap', hatC: 'red', hair: 'brown', beard: false }, hers: { coat: 'yellow', lower: 'blue', hat: 'braids', hair: 'fair', linen: 'white' }, home: 'house4' },
  { he: 'Joost', she: 'Katelijne', his: { coat: 'red', lower: 'white', hat: 'felt', hatC: 'black', hair: 'black', beard: false }, hers: { coat: 'green', lower: 'red', hat: 'coif', hair: 'brown', linen: 'white' }, home: 'house1' }
]
const ALL = ['bread', 'cloth', 'fish', 'cheese', 'fruit', 'birds', 'greens', 'meat']

export const days = {
  revision: '3',
  initial: () => ({
    love: { pair: 0, warmth: 4, stage: 0, sulk: 0, since: 0, banns: 0 }, wreaths: [],
    feud: { anger: 3, friends: 0, fights: 0, hurt: null, until: 0 },
    trade: { coins: 0, stage: 0 }, thief: { loot: 0, away: 0, honest: false, caught: 0 },
    wood: 7, geese: 9, guest: null, guests: 0, fiddler: 0, wheel: 0, scorch: 0, sky: sky(), man: 0
  }),
  step(state, day, { random, local }) {
    const wd = local.weekday, sat = wd === 6, sun = wd === 0, wed = wd === 3, feast = wd === 5 || sat || sun, [rise, set] = daylight(local.yearDay), rec = { day, wd, yearDay: local.yearDay, month: local.month, rise: r2(rise), set: r2(set), gate: [r2(rise - 0.35), r2(set + 0.45)] }
    const W = rec.weather = forecast(state.sky, { yearDay: local.yearDay, month: local.month, rise, set, sat, sun }, random), raining = (h, l = 0) => W.spells.some(([a, b, , s]) => !s && a < h + l && b > h - 0.05)
    // Snow is for children: a slide on the ice, and a snowman who lasts as long as the snow does.
    const deep = coverAt(W, 14); rec.slide = deep > 0.1 && W.temp < 0.6; rec.man = null; if (state.man === 0 && deep > 0.34 && !W.spells.some(([a, b]) => a < 16 && b > 14)) { rec.man = { built: r2(sun ? 14.4 : 14.9 + 0.5 * random('snowman')) }; state.man = 1 } else if (state.man === 1) { if (deep < 0.1 || W.temp > 4.5) { state.man = 2; rec.man = { fallen: 1 } } else rec.man = { stands: 1 } } else if (state.man >= 2) { rec.man = { fallen: 1 }; if (++state.man > 4) state.man = 0 }
    // ---- stalls: when each stands ready and when it starts to pack
    const jig = (k, w = 0.2) => (random(k) - 0.5) * 2 * w, stall = (n, a, b) => [r2(a + jig('open ' + n)), r2(b + jig('shut ' + n, 0.3))], stalls = {}
    if (sat) for (const n of ALL) stalls[n] = [stall(n, { bread: 5.9, meat: 6.1, fish: 6.3 }[n] ?? 6.7, { meat: 14.4, fish: 13.8, birds: 14.4, greens: 14.9, cloth: 15.3, cheese: 15.1, bread: 21.7, fruit: 21.6 }[n])]
    else if (wed) for (const n of ['bread', 'meat', 'fish', 'greens', 'cheese', 'cloth']) stalls[n] = [stall(n, { bread: 6.1, cloth: 7.2 }[n] ?? 6.8, { bread: 14.6, meat: 13.4, fish: 12.8, cloth: 14.3 }[n] ?? 14.1)]
    else if (!sun) for (const n of ['bread', 'meat', 'fish', 'greens', 'cheese']) stalls[n] = [stall(n, { bread: 6.4 }[n] ?? 7.0, { bread: 13.2, meat: 12.5, fish: 12.0, greens: 12.9 }[n] ?? 12.7)]
    // Neeltje began with one basket. Every good day brings the next step nearer.
    const T = state.trade, takings = (sat ? 5 : wed ? 2.4 : 1.2) * between(random('takings'), 0.5, 1.4); T.coins += takings
    const spill = !sun && random('fruit goes over') < 0.09; if (spill) T.coins -= 6
    T.stage = Math.max(T.stage, T.coins > 210 ? 4 : T.coins > 120 ? 3 : T.coins > 55 ? 2 : T.coins > 22 ? 1 : 0)
    if (sat && T.stage < 2) delete stalls.fruit
    if (!sat && !sun && T.stage >= 3) stalls.fruit = [stall('fruit', 6.9, 12.8)]
    if (!sat && T.stage >= 2) (stalls.fruit ??= []).push([r2(16.9 + jig('pears')), r2((feast ? 21.6 : 21) + jig('pears in'))])
    if (feast && !sat) (stalls.bread ??= []).push([r2(16.8 + jig('pies')), r2(21.7 + jig('pies in'))])
    // On a wet evening nobody goes home hungry: Mayken comes back with buns.
    if (W.spells.some(([a, b, k, s]) => !s && k > 0.2 && b > 16.5 && a < 22.4) && !stalls.bread?.some(([, b]) => b > 19)) (stalls.bread ??= []).push([r2(17.0 + jig('buns')), r2(21.4 + jig('buns in'))])
    rec.stalls = stalls; rec.trade = T.stage; rec.fruitSpill = spill && stalls.fruit ? r2(stalls.fruit[0][0] + 1 + 3 * random('spill at')) : 0
    // ---- sweethearts
    const L = state.love; L.since++
    const quarrel = L.stage < 4 && L.warmth > 10 && random('quarrel') < 0.05; if (quarrel) { L.sulk = 2 + Math.floor(random('sulk') * 3); L.warmth = Math.max(6, L.warmth - 7) }
    const meet = L.stage < 4 ? L.sulk <= 0 && random('they meet') < 0.55 + L.warmth * 0.005 : true; if (L.sulk > 0) L.sulk--
    if (meet) L.warmth += between(random('warmth'), 0.8, 2.3)
    if (L.stage < 4) L.stage = L.warmth > 72 ? 3 : L.warmth > 34 ? 2 : L.warmth > 14 ? 1 : 0
    if (L.stage === 3 && !L.banns) L.banns = day; let own = false
    if (L.stage === 3 && sat && day - L.banns >= 21) { own = true; L.stage = 4; L.since = 0; state.wreaths.push([L.pair, day]) }
    if (L.stage === 4 && L.since > 100 && L.pair < PAIRS.length - 1) Object.assign(L, { pair: L.pair + 1, warmth: 2, stage: 0, sulk: 0, since: 0, banns: 0 })
    rec.love = { pair: L.pair, stage: own ? 3 : L.stage, meet: meet ? r2(18.45 + random('meet at') * 0.9) : 0, late: random('he is late') < 0.25 ? r2(random('how late') * 0.3) : 0, mins: Math.round(5 + Math.min(45, L.warmth * 0.7)), quarrel, baby: L.stage === 4 && L.since > 280 }
    rec.wreaths = state.wreaths.filter(([, d]) => day - d < 60).map(([p]) => p)
    rec.wedding = sat && (own || random('a wedding') < 0.62) ? { at: r2(9.492 + jig('bells', 0.004)), own, k: day } : null
    // ---- two men with something to settle
    const F = state.feud; F.anger = Math.max(0, F.anger - 0.12); if (F.until && day > F.until) { F.until = 0; F.hurt = null }
    if (F.friends > 0) { F.friends--; if (!F.friends) F.anger = 4 } else if (random('a slight') < 0.36) F.anger += between(random('how bad'), 0.8, 2.6)
    if (sat && !F.friends) F.anger += 1.8 // both want the same corner on market day
    let fight = 0; if (!F.friends && F.anger > 4.4 && (sat || random('they cross') < 0.12)) { fight = sat ? 9.475 : wd === 0 ? 0 : 19.4 + random('fight at') * 1.6; if (fight) { F.anger *= 0.45; F.fights++; F.hurt = random('who loses') < 0.5 ? 'Cornelis' : 'Wouter'; F.until = day + 6; if (F.fights >= 4 && random('they make it up') < 0.25) { F.friends = 9 + Math.floor(random('for how long') * 14); F.fights = 0; F.anger = 0 } } }
    rec.feud = { anger: r2(F.anger), friends: F.friends > 0 && !fight, fight: r2(fight), hurt: fight ? null : F.hurt, breaks: F.friends > 0 && fight > 0 }
    rec.scuffle = sat && !fight && random('two others') < 0.85 ? 9.475 : 0 // market day finds somebody else to quarrel
    // ---- the thief
    const S = state.thief; if (S.away > 0 && !--S.away) S.honest = random('mends his ways') < 0.5; else if (S.honest && random('temptation') < 0.06) S.honest = false
    const tries = !S.honest && S.away <= 0 && (sat || random('tries his luck') < 0.3), caught = tries && random('caught') < 0.08 + 0.05 * S.loot; if (tries && !caught) S.loot += random('takes a purse') < 0.6 ? 1 : 0; if (caught) { S.loot = 0; S.away = 24 + Math.floor(random('how long') * 20); S.caught++ }
    rec.thief = { about: S.away <= 0 || caught, honest: S.honest, tries, caught, at: r2(sat ? 9.503 : 8.6 + 2.5 * random('at what hour')) }
    // ---- strangers, one of whom stayed for good
    const G = state.guest; rec.guest = null
    if (G && day <= G.until) rec.guest = { ...G, left: G.until - day, night: day - G.since }
    else if (random('a stranger') < 0.16) { state.guest = { n: ++state.guests, kind: ['pilgrim', 'soldier', 'pedlar', 'scholar', 'friar'][Math.floor(random('what stranger') * 5)], since: day, until: day + 2 + Math.floor(random('stays') * 8), at: r2(between(random('when'), 14, 17)) }; rec.guest = { ...state.guest, left: state.guest.until - day, night: 0 } }
    if (!state.fiddler && day > 10 && random('a man with a fiddle') < 0.12) state.fiddler = day
    rec.fiddler = state.fiddler ? day - state.fiddler : -1
    // ---- wood, geese, the cart
    state.wood -= (local.month >= 10 || local.month <= 3 ? 0.42 : 0.2); const load = !sun && state.wood < 2.5 && random('wood comes') < 0.5; if (load) state.wood += 6
    rec.wood = r2(Math.max(0.6, state.wood - (load ? 6 : 0))); rec.load = load ? r2(8 + random('load') * 3) : 0
    if (local.month >= 9 && local.month <= 12 && state.geese > 2 && random('one goose fewer') < 0.07) state.geese--; if (local.month === 5 && state.geese < 9) state.geese++
    rec.geese = state.geese; rec.goose = random('the goose gets away') < 0.4 ? r2(8.7 + 2 * random('goose at')) : 0
    const jam = sat ? random('the cart sticks') < 0.7 : !sun && random('the cart sticks') < 0.12; if (jam && random('the wheel goes') < 0.3 && day - state.wheel > 40) state.wheel = day + 1
    rec.jam = jam ? [r2(sat ? 9.05 + 0.25 * random('from') : 7.3 + random('from')), r2(sat ? 9.62 + 0.4 * random('to') : 8.6 + random('to') * 0.4)] : null; rec.wheel = state.wheel > 0 && day - state.wheel < 24 && day >= state.wheel
    rec.cart = sun ? null : { in: jam ? rec.jam[0] - 0.03 : r2((sat ? 6.6 : 7.2) + random('cart in') * 0.5), out: r2(Math.min(set - 0.2, 16.1 + random('cart out') * 0.7)) }
    // ---- the rest of the day
    rec.guild = sat ? r2(9.5) : local.date === 11 ? r2(17.6) : 0; rec.quack = sat && random('the quack comes') < 0.9 ? [8.4, r2(12.2 + random('quack till'))] : null
    rec.old = { joris: random('Joris has a cough') > 0.06, lijne: random('Lijne has a cough') > 0.08 }
    rec.sausage = !sun ? r2(sat ? 9.4998 : 7.8 + random('sausage') * 3.6) : 0; rec.dog = random('the dog wins') < 0.7
    state.scorch = Math.min(1, state.scorch + 0.02); rec.scorch = r2(state.scorch)
    // Slaughter time, a burial, spring flowers, and what a gust can do to an awning.
    rec.hog = !sun && (local.month === 11 || (local.month === 12 && local.date < 14)) && random('a pig is killed') < 0.42; rec.posies = !sun && (local.month === 5 || (local.month === 4 && local.date > 4))
    rec.burial = !sat && !sun && random('somebody has died') < (local.month >= 11 || local.month <= 3 ? 0.07 : 0.035) ? r2(random('when they bury') < 0.6 ? 10.1 + 0.5 * random('burial at') : 14.6 + 0.4 * random('burial at')) : 0
    { const names = Object.keys(stalls).filter(n => stalls[n][0][0] < 10 && n !== 'bread'); rec.gust = names.length && W.wind > 0.5 && random('an awning goes') < 0.5 ? { n: names[Math.floor(random('whose') * names.length)], at: r2(sat ? 10 + 2.4 * random('gust at') : 8.6 + 2.2 * random('gust at')) } : null
      const shower = rec.gust && W.spells.find(([a, b, , s]) => !s && rec.gust.at > a - 0.15 && rec.gust.at < b + 0.1); if (shower) rec.gust.at = r2(shower[1] + 0.12); if (rec.gust && rec.gust.at > stalls[rec.gust.n][0][1] - 0.6) rec.gust = null } // the wind has its way when the rain is over
    rec.feast = feast; rec.late = r2(23.5 + random('last home') * 1.8); rec.key = Math.floor(random('key') * 1e9)
    return rec
  }
}
