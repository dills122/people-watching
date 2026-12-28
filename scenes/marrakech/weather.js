// The weather. A day's weather is decided once, before the day is planned, so that people can react to it. No drawing here.
import { stalls, TAILOR } from './place.js'
import { at, hourOf, HOUR, MINUTE, between, chain, cut, place, smooth, clamp, lerp } from './move.js'
const SEC = 1000, { cos, PI, hypot, max, min, floor } = Math

// ================================================================ what sort of day
const SALT = 'rain146' // which run of luck. This one brings the first rain to a Saturday evening in late October, and leaves a week or more between most of them
const RAIN = [.16, .16, .15, .12, .07, .02, .005, .01, .04, .11, .15, .16] // the chance of a downpour on a day of each month
// s: what carries over (the snow on the mountains). quiet: a day that has been promised fine weather.
export function forecast(s, random, local, quiet) {
  const yd = local.yearDay, chill = .5 + .5 * cos(2 * PI * (yd - 15) / 365), white = .5 + .5 * cos(2 * PI * (yd - 40) / 365), r = random('sky')
  let sky = quiet ? 'clear' : r < .62 ? 'clear' : r < .84 ? 'high cloud' : r < .94 ? 'dust' : 'cloud', rain = null
  s.dry++; if (!quiet && random(SALT) < RAIN[local.month - 1] * (s.dry > 8 ? 1.7 : s.dry > 4 ? 1.1 : .12)) {
    s.dry = 0
    const u = random('rain when'), v = random('rain at'), start = u < .55 ? lerp(17.4, 20.6, v) : u < .8 ? lerp(13.2, 17.4, v) : lerp(8, 13.2, v)
    rain = { from: Math.round((start - 4) * HOUR), to: Math.round((start - 4) * HOUR + (13 + 19 * random('rain long')) * MINUTE) }; sky = 'rain'
  }
  const cold = clamp((chill - .46) / .4) * (.8 + .4 * random('cold')), heat = clamp((.4 - chill) / .32) * (sky === 'clear' || sky === 'high cloud' ? 1 : .4)
  s.snow = clamp(s.snow - (chill > .6 ? .035 : .1) + (rain && chill > .4 ? .55 : 0))
  return {
    sky, rain, cold: min(1, cold), heat, snow: max(s.snow, .85 * smooth(.6, .95, white)), wet: rain && rain.from < at(16) ? 1 : 0,
    cloud: { clear: -.09, 'high cloud': .03, dust: .06, cloud: .26, rain: .08 }[sky] + .05 * random('cloud'), wind: sky === 'dust' ? .7 + .3 * random('wind') : .12 + .3 * random('wind') ** 2,
    gust: 11 + 8 * random('gust')
  }
}

// ================================================================ and what it is doing now
export function weatherAt(day, ms) {
  const h = hourOf(ms), w = { rain: 0, over: { cloud: .62, dust: .2, 'high cloud': .06 }[day.sky] ?? 0, wet: 0, puddles: 0, wind: day.wind, cloud: day.cloud, dust: 0, heat: day.heat * smooth(9.5, 13, h) * (1 - smooth(16.2, 18, h)), cold: day.cold * (.35 + .65 * max(smooth(17.5, 21, h), h < 9 ? 1 - smooth(7, 9, h) : 0)) }
  if (day.sky === 'dust') { const peak = 1 - smooth(1, 3.4, Math.abs(h - day.gust)); w.dust = .45 + .55 * peak; w.over = .12 + .42 * peak; w.wind = day.wind * (.6 + .4 * peak) }
  if (day.rain) { const { from: a, to: b } = day.rain
    w.rain = (.3 * smooth(a, a + 25 * SEC, ms) + .7 * smooth(a + 40 * SEC, a + 150 * SEC, ms)) * (1 - .75 * smooth(b - 3 * MINUTE, b - MINUTE, ms)) * (1 - smooth(b - MINUTE, b + 40 * SEC, ms))
    w.over = smooth(a - 55 * MINUTE, a - 5 * MINUTE, ms) * (1 - smooth(b + 4 * MINUTE, b + 40 * MINUTE, ms)); const dry = h > 9 && h < 16.5 ? 1 : 2
    w.wet = smooth(a, a + 4 * MINUTE, ms) * (1 - smooth(b + 25 * MINUTE, b + 80 * dry * MINUTE, ms)); w.puddles = smooth(a + 2 * MINUTE, a + 11 * MINUTE, ms) * (1 - smooth(b + 30 * MINUTE, b + 100 * dry * MINUTE, ms))
    w.wind = lerp(day.wind, .75, smooth(a - 9 * MINUTE, a - MINUTE, ms) * (1 - smooth(a + 3 * MINUTE, b, ms))); w.cloud = day.cloud + .34 * w.over }
  return w
}
// Passers-by hurry when it starts: their clock runs ahead of everyone's for a minute and a half, and is let back unnoticed in the small hours.
export function hurry(day, ms) {
  if (!day.rain) return 0
  const s = (ms - day.rain.from) / 1000 - 3, on = 2, long = 95, area = s <= 0 ? 0 : s < on ? s * s / (2 * on) : s < long ? s - on / 2 : s < long + on ? long - on / 2 + (s - long) - (s - long) ** 2 / (2 * on) : long
  return area * 1.35 * 1000 * (1 - smooth(at(22), at(3, 50), ms))
}
export const hurried = (day, ms) => day.rain && ms > day.rain.from + 4 * SEC && ms < day.rain.from + 99 * SEC
// whoever would have set out in the rain has thought better of it, but for a few with umbrellas
export const kept = (day, ms, from, look) => { if (!day.rain) return 0; const { from: a, to: b } = day.rain, t = ms - hurry(day, ms); return from > a + 8 * SEC && from < b + 50 * SEC ? look * 613 % 1 < .07 ? 2 : 1 : 0 }

// ================================================================ what a downpour does to everyone's plans
const NOT_BACK = /^(ball|kite|bread$|going|back|to school|to dinner|after dinner|home|runner|browse|buy|sweeper)/, ALONE = / man$/
// whose things are whose: these people put their own away when it starts, and set them out again themselves
const OWNER = /^(seller|bread row|breadwoman|snakes|player|band1$|lad$|teaman|soupman|barber|storyteller|rival|healer|board|troupe)/, BY_HAND = { hurricane: 3, mat: 4, board: 4, loaves: 5, teaset: 5, bench: 6, parasol: 4, snakebaskets: 8, soup: 9 }, handling = p => BY_HAND[p.name] ?? 21
export function downpour({ day, R, jobs, job, slots, SLOT, props, stall, enter, visit, thing, near }) {
  const { from: r0, to: r1 } = day.rain, first = floor(r0 / SLOT)
  job(r0, () => {
    // everybody's plans have to be known first, so whatever has not been worked out yet is worked out now
    jobs.finish(r1 + 20 * MINUTE)
    const cloths = props.filter(p => p.name === 'awning' && p.from < r0 && p.to > r1), roofs = stall.filter(s => stalls[s.n].tent && s.when.canvas + 20 * SEC < r0 && s.when.uncanvas > r1).map(s => stalls[s.n])
    const covered = ([x, y]) => cloths.some(c => Math.abs(x - c.x) < 2.1 && Math.abs(y - c.y) < 1.45) || roofs.some(s => Math.abs(x - s.X) < 2.1 && y > s.Z - 1.6 && y < s.Z + 1.4) || Math.abs(x - TAILOR.X) < 2.7 && Math.abs(y - TAILOR.Z) < 1.4
    const spots = [...roofs.filter(s => s.Z < 100).flatMap(s => [-1.5, -.5, .5, 1.5].map(u => [s.X + u, s.Z - 1.62 - .12 * (u > 0 ? 1 : 0)])), ...cloths.flatMap(c => [-1.5, 1.5].map(u => [c.x + u, c.y - .95]))].map(p => ({ p, taken: false }))
    const seen = new Set(), list = []; for (let k = first; k <= floor((r1 + MINUTE) / SLOT); k++) for (const v of slots[k]) if (!seen.has(v)) { seen.add(v); if (v.to > r0 + 4 * SEC && v.from < r1 + MINUTE) list.push(v) } list.sort((a, b) => a.n - b.n)
    // Who runs where is settled in one go. The running itself is worked out a few people at a time.
    // while the ground is wet nobody but the players, who have their mats, cares to sit on it
    const later = new Set(); for (let k = floor(r1 / SLOT); k <= floor((r1 + 75 * MINUTE) / SLOT); k++) for (const v of slots[k]) if (v.from > r1 + MINUTE && v.from < r1 + 75 * MINUTE && dryShod(v)) later.add(v); for (const v of later) for (const l of v.legs) if (l.pose === 'sit' && !covered(l.at)) l.pose = 'stand'
    const things = props.filter(p => !(p.flat || p.name === 'awning' || p.name === 'trough' || p.stands || p.to < r0 + 40 * SEC || p.from > r1 + 5 * MINUTE || covered([p.x, p.y]))), kits = new Map(), free = pair()
    const todo = [], waits = []; for (const v of list) { const plan = decide(v); if (!kits.has(v)) { if (plan) todo.push([v, plan]) } else if (plan && plan.stay == null) byHand(v, plan) }
    hold()
    for (let m = 0; m < 14; m++) job(r0, () => { for (let i = m; i < todo.length; i += 14) swap(todo[i][0], carryOut(todo[i][0], todo[i][1])) })
    pack()

    // Each thing belongs to whoever of these people is nearest to it, as long as he is there when it is. What is brought after the rain is over comes with its owner anyway.
    function pair() {
      const left = [], people = list.filter(v => OWNER.test(v.id) && !v.id.includes(':') || /^draughts0:/.test(v.id))
      for (const p of things) { let best = 1.95, who = null, stop = null; for (const v of people) for (const l of v.legs) { if (l.walk || (p.name === 'board') !== v.id.startsWith('draughts') || l.t1 < max(p.from, r0) || l.t0 > max(p.from, r0) + 90 * SEC) continue; const d = hypot(l.at[0] - p.x, l.at[1] - p.y); if (d < best) { best = d; who = v; stop = l } } if (!who) { if (p.from <= r1) left.push(p); continue } if (!kits.has(who)) kits.set(who, { stop, own: [] }); kits.get(who).own.push(p) }
      for (const k of kits.values()) k.own.sort((a, b) => (a.opens ? 1 : 0) - (b.opens ? 1 : 0) || handling(b) - handling(a)); return left
    }
    // He packs the last thing first, and sets out the first thing first. The things follow his hands.
    function byHand(v, plan) {
      const k = kits.get(v), sum = k.own.reduce((n, p) => n + handling(p), 0); plan.kit = { at: k.stop.at, face: [k.own[0].x, k.own[0].y], packs: (3.2 + .55 * sum) * SEC, sets: (2.5 + sum) * SEC }; plan.spot = undefined; if (plan.again === false) plan.again = !/^going/.test(v.id); plan.back = r1 + (1 + 4.5 * R('rain', v.team ?? v.id, 'soon')) * MINUTE + 1500 * R('rain', v.id, 'lag')
      const pieces = carryOut(v, plan), legs = pieces.flatMap(w => w.legs), away = legs.find(l => l.kit === 1), out = legs.find(l => l.kit === 2); swap(v, pieces)
      if (away) { let t = away.t0 + 1.2 * SEC; for (const p of [...k.own].reverse()) { const d = .55 * handling(p) * SEC; if (p.from > r0) continue; const to = p.to; p.after = { to, glow: p.glow, pack: p.pack }; t += d; p.to = t; p.pack = min(d, p.pack || d); if (p.glow) p.glow = [p.glow[0], min(p.glow[1], t - d)] } }
      let t = out ? out.t0 + 1.6 * SEC : 0
      for (const p of k.own) { const was = p.after ?? p, d = handling(p) * SEC; if (out && was.to > t + 9 * MINUTE) { const q = { ...p, n: p.n + .5, from: t, to: was.to, pack: was.pack, grow: p.opens || p.grow === 0 ? p.grow : d * .92, glow: was.glow && [max(was.glow[0], t + d + 2 * SEC), was.glow[1]] }; delete q.after; props.push(q); t += d } if (!p.after && p.from > r0) p.from = p.to = -1; delete p.after }
      waits.push({ own: k.own.map(p => [p.x, p.y]), ready: out ? out.t1 : r1 + 6 * MINUTE })
    }
    // Nobody comes back to look at bare ground: customers wait until the things are out.
    function hold() {
      const last = max(r1, ...waits.map(w => w.ready)), known = new Map(todo.map(t => [t[0], t[1]])), more = new Set(); for (let k = floor(r1 / SLOT); k <= floor(last / SLOT); k++) for (const v of slots[k]) more.add(v)
      const near_ = v => { let t = 0; if (!OWNER.test(v.id) || v.id.includes(':')) for (const l of v.legs) if (!l.walk) for (const w of waits) if (l.t0 < w.ready && w.own.some(([x, y]) => hypot(x - l.at[0], y - l.at[1]) < 2.1)) t = max(t, w.ready); return t }
      for (const v of new Set([...known.keys(), ...more])) { if (v.team || v.kind || v.wet || v.cook != null) continue; const ready = near_(v); if (!ready) continue; const back = ready + (.4 + 5 * R('rain', v.id, 'look')) * MINUTE, plan = known.get(v); if (plan) plan.back = max(plan.back ?? 0, back); else if (v.from > r1) todo.push([v, { gone: 1, again: true, back }]) }
    }

    function dryShod(v) { return !v.key && !v.kind && v.cook == null && !/^(seller|bread row)/.test(v.id) }
    function decide(v) {
      if (v.cook != null || v.wet || v.run || v.kind && v.kind !== 'dog' || ALONE.test(v.id) || /^stall/.test(v.team ?? '') || v.team === 'porter' && !(v.id === 'porter' && v.legs[1].t0 < r0 - MINUTE && v.legs[1].t1 > r1 + 9 * MINUTE)) return v.from > r0 && /^(cycle|barrow |donkey )/.test(v.id) && R('rain', v.team ?? v.id) < .7 ? { gone: 1 } : null
      const who = v.team ?? v.id, last = v.legs.at(-1), goods = v.legs.length > 1 && last.walk && last.carry && last.carry !== 'lantern' && v.team == null || /^(band|player|snakes)/.test(v.id)
      const notice = r0 + (goods ? 3 + 9 * R('rain', who, 'see') : 5 + 42 * R('rain', who, 'see') ** 1.6) * SEC + 1500 * R('rain', v.id, 'lag')
      if (v.to < notice + 6 * SEC) return null
      const again = !NOT_BACK.test(v.id) && (v.key || v.kind === 'dog' || R('rain', who, 'again') < .62), back = r1 + (v.key ? 1.2 + 2.6 * R('rain', who, 'back') : 2.5 + 11 * R('rain', who, 'back')) * MINUTE + 1500 * R('rain', v.id, 'lag')
      if (v.from > r0 + 2 * SEC) return { gone: 1, again, back }
      const p = place(v, notice), i = v.legs.indexOf(p.leg), g = p.leg
      if (g.walk && i === v.legs.length - 1 && p.toGo < 9) return null
      if (!g.walk && covered(g.at)) return g.t1 > r1 + 40 * SEC ? null : { stay: i, back }
      let spot = null; if (!goods && v.kind !== 'dog') { let best = 15; for (const s of spots) { if (s.taken) continue; const d = hypot(s.p[0] - p.x, s.p[1] - p.y); if (d < best) { best = d; spot = s } } if (spot) spot.taken = true }
      return { notice, p, i, goods: goods && !g.walk, again, back, spot: spot?.p }
    }
    function carryOut(v, c) {
      const { id, from, to, legs, n, kept, keptFrom, keptTo, open, ...o } = v; if (v.tent) o.open = open; const out = [], own = k => R('rain', id, k), again = l => l.walk ? { ...l } : { ...l, until: l.t1, from: undefined }, dry = l => l.pose === 'sit' && dryShod(v) && !covered(l.at) ? { ...again(l), pose: 'stand' } : again(l), tag = (w, k) => { if (w) { w.n = n + k; out.push(w) } }
      if (c.stay != null) { tag(chain(id, from, legs.map((l, i) => i < c.stay ? again(l) : i === c.stay ? { ...again(l), until: r1 + (.6 + 3 * own('stay')) * MINUTE } : again(l)), o), 0); return out }
      const slow = v.who === 'woman' || o.kind, pace = slow ? lerp(1.9, 2.4, own('pace')) : lerp(2.4, 3.4, own('pace')), run = pace > 2.15 ? 1 : undefined, walk = v.pace ?? 1.2
      let gate = near([0, 40])[0], parts, spot = c.spot, end = 0
      if (!c.gone) { const { p, i } = c, g = p.leg, pos = [p.x, p.y]; parts = legs.slice(0, i).map(again); const list = near(pos); gate = list[pos[1] < 46 && own('gate') < .5 ? 0 : floor(own('gate') * 2.6)]
        if (g.walk) { const d = p.walked - g.base; if (d > .4) parts.push({ ...g, line: cut(g.line, 0, d) }) } else parts.push({ ...again(g), until: max(g.t0 + 2500, c.notice) }); const bag = g.walk ? g.carry : legs[i + 1]?.carry ?? legs.at(-1).carry
        let here = pos; if (c.kit) { if (hypot(pos[0] - c.kit.at[0], pos[1] - c.kit.at[1]) > .5) { parts.push({ line: between(pos, c.kit.at), pace, run }); here = c.kit.at } parts.push({ at: here, for: c.kit.packs, act: 'lay', face: c.kit.face, kit: 1 }) } else if (c.goods) parts.push({ at: pos, for: (15 + 13 * own('pack')) * SEC, act: 'lay', face: g.face })
        const off = between(here, spot ?? gate), step = off.length < 6; parts.push({ line: off, pace: step ? walk : pace, run: step ? undefined : run, carry: bag }); if (spot) parts.push({ at: spot, until: r1 + (.5 + 4.5 * own('stay')) * MINUTE, act: own('chat') < .4 ? 'talk' : 'watch', talk: 1, face: [spot[0] + 3 * (own('look') - .5), spot[1] - 7], pose: 'stand' }) }
      // the first thing of theirs that is still worth coming back for
      let j = -1; if (c.again) j = legs.findIndex(l => !l.walk && l.t1 > max(c.back, l.t0) + 4 * MINUTE)
      if (j >= 0) { const stop = legs[j], rest = legs.slice(j + 1).map(dry)
        if (spot) { const L = between(spot, stop.at); parts.at(-1).until = max(stop.t0 - (L.length / walk + 1) * SEC, parts.at(-1).until); parts.push({ line: L, pace: walk }, dry(stop), ...rest) }
        else { const L = between(gate, stop.at, .4 * (own('side') - .5)), long = (L.length / walk + .7) * SEC, w = chain(id, max(c.back, stop.t0 - long), [{ line: L, pace: walk, carry: legs[0].walk ? legs[0].carry : undefined }, ...(c.kit ? [{ at: stop.at, for: c.kit.sets, act: 'lay', face: c.kit.face, kit: 2 }] : []), dry(stop), ...rest], o); tag(w, .5) } }
      else if (spot) parts.push({ line: between(spot, near(spot)[floor(own('gate2') * 4)]), pace: walk })
      if (parts) tag(chain(id, from, parts, o), 0); return out
    }
    function swap(v, pieces) {
      for (let k = first; k <= min(288, floor(v.to / SLOT)); k++) { const i = slots[k].indexOf(v); if (i >= 0) slots[k].splice(i, 1) }
      for (const w of pieces) if (w.to <= 24 * HOUR) enter(w, w.n, first)
    }
    // things on the ground are bundled up, and set out again afterwards
    function pack() {
      const extra = []
      for (const p of free) {
        const h = R('rain', p.name, p.x, p.y), off = r0 + (20 + 14 * h) * SEC, on = r1 + (4.5 + 3 * h) * MINUTE, later = p.to > on + 9 * MINUTE
        if (later) extra.push({ ...p, n: p.n + .5, from: max(p.from, on), grow: max(p.grow, 8 * SEC), glow: p.glow && [max(p.glow[0], on + 25 * SEC), p.glow[1]] })
        if (p.from > r0) p.from = p.to = -1; else { p.to = off; p.pack = max(8 * SEC, min(p.pack, 14 * SEC)); if (p.glow) p.glow = [p.glow[0], min(p.glow[1], r0 + 9 * SEC)] } }
      props.push(...extra); for (const g of props.games ?? []) if (g.to > r0 && g.from < r1 + 20 * MINUTE) g.to = g.from > r0 ? g.from - 1 : r0 + 4 * SEC
      if (props.kite) { if (props.kite[0] > r0 - 2 * MINUTE && props.kite[0] < r1 + 5 * MINUTE) props.kite = null; else if (props.kite[0] < r0 && props.kite[1] > r0) props.kite = [props.kite[0], r0 + 42 * SEC] }
    }
  })
  // ---- the few who are glad of it, and the men with brooms afterwards
  job(r0, () => { const far = hourOf(r0) > 6.5 && hourOf(r0) < 21, t = r0 + (2.2 + R('splash')) * MINUTE, long = min(r1 - t - 20 * SEC, (4 + 4 * R('splash long')) * MINUTE)
    if (far && long > MINUTE) for (let i = 0; i < 4; i++) { const p = [[-2.7, 27.2], [-1.2, 26.3], [.1, 27.6], [-1.5, 28.6]][i]; visit('splash' + i, [{ at: p, from: t + i * 2300, until: t + long + i * 1100, act: i === 3 ? 'clap' : 'dance', face: [-1.4, 27.5] }], { who: i === 2 ? 'girl' : 'boy', wet: 1, run: 1, gate: i % 2 ? 'S2' : 'S1', gate2: i % 2 ? 'S1' : 'S3', pace: 2.5, seed: R('splash', i) }) }
    ;[[[-6.2, 29.4], [-1.6, 31.2]], [[3.4, 30.2], [-9.4, 35]]].forEach((s, i) => visit('after the rain' + i, s.map((p, k) => ({ at: p, ...(k ? {} : { from: r1 + (1.4 + i) * MINUTE }), for: (4 + 3 * R('mop', i, k)) * MINUTE, act: 'sweep', face: [p[0] + (i ? -5 : 5), p[1] - 2] })), { key: 'sweeper', wet: 1, carry: 'broom', pace: 1.1, gate: i ? 'E1' : 'W1', gate2: i ? 'E1' : 'W1' }))
  })
}
