// Turns the day's record into where everybody is at every moment. The record (world.js) says what kind of day it is and
// what is going to happen; this fits it together: nobody in the same chair twice, time to walk between places, doors that
// open for people. Pure: the same record always gives the same day.
import { HOUR, MINUTE } from '../../engine/living-timeline.js'
import { dice } from '../../jam/people.js'
import { PEOPLE } from './people.js'
import { SPOTS, route, hidden, clash, partOf, DOORS } from './spots.js'
import { ROOMS } from './place.js'
import { PORTABLE } from './motion.js'
import { wetAt, lying } from './weather.js'
import { WEEKDAY, FREE, SUMMER, LATER, BIRTHDAY, ABOUT, BREAKS, FRONT, LOAD } from './days.js'

export const clock = text => { const [h, m = 0] = text.split(':').map(Number); return ((h + 20) % 24) * HOUR + m * MINUTE }
const home = id => 'in:' + (PEOPLE[id].flat ?? 'hall'), TURN = .5, SIT = 1.15, HOLD = 1.3, ACT = .5
export const PACE = id => PEOPLE[id].S < 60 ? .55 : PEOPLE[id].kid ? 1.35 : ['nonna', 'abe', 'morris', 'esther', 'pilar', 'post'].includes(id) ? .88 : 1.15

// "7:25 out | 7:50 c0.chair eat | - home"  ->  blocks, with everybody a few minutes early or late.
function blocks(id, text, random, cold) {
  const list = []; let last = 0
  text.split('|').forEach((part, i) => {
    const [when, where, doing] = part.trim().split(/\s+/), [time, joint] = when.split('~'); let place = where === 'home' ? home(id) : where === 'out' ? 'away' : where
    if (cold && !HARDY.has(id) && /^(yard|land|roof)/.test(where)) place = home(id)
    const at = time === '-' ? 24 * HOUR : clock(time), close = at > 12 * HOUR && at < 15.2 * HOUR || time.startsWith('20'), off = (random(...(joint ? ['together', joint] : [id, i])) - .5) * (joint ? 12 : close ? 10 : 26) * MINUTE
    const to = time === '-' ? 24 * HOUR : Math.min(24 * HOUR - MINUTE, Math.floor(Math.max(last + 2 * MINUTE, at + off)))
    list.push({ place, from: last, to, ...(doing && { doing }), ...(joint && { joint }) }); last = to
  })
  return list
}
const SETTLED = /snowpack|shovel|ash$|throw|hose|melon|splash|sleep|unfold|foldup|setdown|pickup|party|sway|offer|shy|chatter|hark|row|sulk|film|tub|towel|comb|scrub|roller|queen|sword|herald|ladder|skyward|lookdown|floorwatch|sitter|away|blow|jump|turnRope|toss|hum|clap|trumpet|lug/ // not to be called away from this for a moment
// Leaning out of a window is no better than being in the yard when it rains, or in January.
const LEANING = { 'b1.sill': 'b1.play', 'c1.sill': 'c1.stand', 'f1.sill': 'f1.tap', 'g1.sill': 'g1.sink', 'c3.sill': 'c3.floor' }, INDOORS = { trumpet: 'trumpetUp', listen: 'read2', chat: 'drink', chatback: 'wash1', plane: 'play' }, OPEN_AIR = /^(yard|land|roof)/, airy = place => OPEN_AIR.test(place) || !!LEANING[place]
const ERRANDS = ['irene', 'dee', 'sal', 'gus', 'walter', 'june', 'pilar', 'viktor', 'rosa', 'james', 'betty', 'artie', 'ray', 'hattie', 'lucia', 'kath', 'odessa', 'morris']
const HARDY = new Set(['stan', 'abe', 'post', 'milk', 'grocer', 'sills', 'grinder', 'player', 'watch'])
// Free days: up later, and the long working stretch becomes an errand and time at home.
function ease(text) {
  let first = true
  return text.split('|').flatMap(part => {
    const [when, where, ...rest] = part.trim().split(/\s+/); if (when === '-') return [part.trim()]
    const [h, m] = when.split('~')[0].split(':').map(Number), late = h >= 4 && h < 9 ? h + 1.5 : h, t = `${Math.floor(late)}:${String((m + late % 1 * 60) % 60 | 0).padStart(2, '0')}${when.includes('~') ? '~' + when.split('~')[1] : ''}`
    if (where === 'out' && h >= 14 && h < 19 && first) { first = false; return ['11:20 home', '13:30 out', `${t} home`] } return [[t, where, ...rest].join(' ')]
  }).join(' | ')
}
// Puts something into a day, over whatever was there.
export function insert(list, from, to, place, doing, more) {
  const out = []; let put = false
  for (const b of list) { if (b.to <= from || b.from >= to) { if (b.from >= to && !put) { out.push({ place, from, to, doing, sure: 1, ...more }); put = true } out.push(b); continue } if (b.from < from) out.push({ ...b, to: from }); if (!put) { out.push({ place, from, to, doing, sure: 1, ...more }); put = true } if (b.to > to) out.push({ ...b, from: to }) }
  if (!put) out.push({ place, from, to, doing, sure: 1, ...more }); return out
}

export function planDay(now) {
  const random = dice(now.dice), people = {}, taken = {}
  const shut = (now.closed || []), free = (place, from, to, id, only) => !shut.some(s => place.startsWith(s.room + '.') && s.from < to && s.to > from) && !(taken[partOf(place)] || []).some(t => t.id !== id && (!only || t.fixed) && t.from < to + 70e3 && t.to > from - 20e3 && clash(t.place, place)), take = (b, id) => { if (!hidden(b.place)) (taken[partOf(b.place)] ||= []).push({ id, place: b.place, from: b.from, to: b.to, fixed: b.fixed }) }
  for (const id in PEOPLE) {
    if (now.gone.includes(id)) continue; const base = WEEKDAY[id] ?? LATER[id], kid = PEOPLE[id].kid
    const text = now.birthday && BIRTHDAY[id] || (now.free ? FREE[id] ?? (base && ease(base)) : now.summer && kid ? SUMMER[id] ?? FREE[id] ?? base : base); if (text) { people[id] = blocks(id, text, random, now.cold); if (now.birthday && BIRTHDAY[id]) for (const b of people[id]) if (/party/.test(b.doing) || b.place === 'e3.mid' || b.place === 'e3.head') b.sure = b.close = 1 }
  }
  for (const e of now.events) { const id = e.who; if (!people[id]) { if (now.gone.includes(id)) continue; people[id] = [{ place: e.base || (PEOPLE[id].guest ? 'away' : home(id)), from: 0, to: 24 * HOUR }] } people[id] = insert(people[id], e.from, e.to, e.place, e.doing, { ...(e.load && { load: e.load }), ...(e.after && { after: e.after }), ...(e.close && { close: 1 }), ...(e.fixed && { fixed: 1 }), ...(e.keep && { keep: 1 }), ...(e.rain && { rain: 1 }), ...(e.joint && { joint: e.joint }) }) }
  // Nobody goes all the way home for two minutes between one thing and the next.
  for (const id in people) people[id] = people[id].filter((b, i, list) => { const was = list[i - 1], next = list[i + 1]; if (b.sure || !was?.sure || !next || b.to - b.from > 5 * MINUTE) return true; if (was.fixed) { if (next.fixed || next.joint) return true; next.from = b.from } else was.to = b.to; return false })
  // Children come in when it gets dark, except in the summer. (Films and plays in the yard are another matter.)
  if (now.nightfall) for (const id in people) if (LOAD[id]?.[0] === 'satchel') for (const b of [...people[id]]) if (/^yard/.test(b.place) && !b.fixed && b.to > now.nightfall) people[id] = insert(people[id], Math.max(b.from, now.nightfall + (10 * random('called in', id) - 5) * MINUTE), b.to, home(id), undefined, { sure: 0 })
  // Nobody skips where the van wants to stand.
  for (const m of now.marks) if (m.name === 'van') for (const id in people) for (const b of [...people[id]]) if (/^yard\.(rope|jump|sweep2)/.test(b.place) && !b.fixed && b.from < m.to + MINUTE && b.to > m.from - MINUTE) people[id] = insert(people[id], Math.max(b.from, m.from - MINUTE), Math.min(b.to, m.to + MINUTE), home(id), undefined, { sure: 0 })
  // And the pigeons go to roost: he shuts them up and comes down.
  if (now.nightfall) for (const b of [...people.abe || []]) if (/^roof/.test(b.place) && !b.sure && b.to > now.nightfall + 12 * MINUTE) { const down = Math.max(b.from, now.nightfall) + (9 + 6 * random('shuts them up', b.from)) * MINUTE; if (b.to - down > 5 * MINUTE) people.abe = insert(people.abe, down, b.to, home('abe'), undefined, { sure: 0 }) }
  // When Nora cannot come out, somebody else is called down to jump.
  if (!now.birthday) {
    const at = place => Object.values(people).flatMap(list => list.filter(b => b.place === place).map(b => [b.from, b.to])), one = at('yard.rope1'), two = at('yard.rope2'), clear = (id, from, to) => people[id]?.every(b => b.to <= from || b.from >= to || !b.sure && !b.close && !b.fixed && !b.joint && b.place !== 'out')
    for (const [a, b] of one) for (const [c, d] of two) {
      let from = Math.max(a, c); const end = Math.min(b, d), busy = at('yard.jump').filter(q => q[1] > from && q[0] < end).sort((p, q) => p[0] - q[0])
      for (const [x, y] of [...busy, [end, end]]) {
        const start = Math.floor(from + (.6 + 1.6 * random('called down', from)) * MINUTE), stop = Math.floor(x - (x === end ? 0 : 70e3)); from = Math.max(from, y); if (stop - start < 6 * MINUTE) continue
        const who = ['peggy', 'dolly', 'susie', 'gina'].map(id => [random('jumps', id), id]).sort((p, q) => p[0] - q[0]).map(q => q[1]).find(id => clear(id, start - 2 * MINUTE, stop + 2 * MINUTE)); if (who) people[who] = insert(people[who], start, stop, 'yard.jump', undefined, { joint: 'rope' })
      }
    }
  }
  // Rain. Whoever is out runs in, or shuts the window, and goes out again when it has stopped.
  const dry = h => !wetAt(now, (h - 4) * HOUR, 5 * MINUTE, 9 * MINUTE)
  const inside = (id, b, from, to) => { const at = LEANING[b.place], was = b.doing ?? SPOTS[b.place].act; people[id] = insert(people[id], Math.floor(from), Math.floor(to), at || home(id), at ? INDOORS[was] || was : undefined, { dash: at ? 0 : 1, ...(b.fixed && { fixed: 1 }) }) }
  for (const id in people) {
    if (now.cold) for (const b of [...people[id]]) if (LEANING[b.place]) inside(id, b, b.from, b.to)
    for (const s of now.spells) for (const b of [...people[id]]) if (airy(b.place) && !b.rain && b.from < s.to && b.to > s.from && !(s.hard < .4 && HARDY.has(id) && id !== 'stan') && !(PEOPLE[id].guest && !b.fixed && b.to - b.from < 12 * MINUTE)) { const from = Math.max(b.from, s.from + (9 + 34 * random('runs in', id, s.from)) * 1000), to = Math.min(b.to, s.to + (3 + 9 * random('comes out', id, s.from)) * MINUTE); if (to - from > 1000) inside(id, b, from, to) }
  }
  // Whatever the weather, somebody is out of milk: every quarter of an hour or so one of them goes off down the alley under an umbrella, and comes back.
  for (const s of now.spells) if (s.kind !== 'snow' && s.hard > .3) for (let k = 0, t = s.from + 4 * MINUTE; t < s.to - 9 * MINUTE; k++) {
    const from = Math.floor(t + 5 * MINUTE * random('out of milk', s.from, k)), to = Math.floor(Math.min(from + (6 + 6 * random('and back', s.from, k)) * MINUTE, s.to - 2 * MINUTE)), h = from / HOUR + 4; t = from + 12 * MINUTE; if (h < 8 || h > 22.3 || now.birthday) continue
    const can = ERRANDS.filter(id => people[id]?.some(b => !b.sure && !b.close && !b.fixed && !b.joint && !b.keep && !OPEN_AIR.test(b.place) && !/^(out|away|street)$/.test(b.place) && !/sleep|tub|cook/.test(b.doing || '') && b.from < from - 3 * MINUTE && b.to > to + 4 * MINUTE)), id = can[Math.floor(random('who goes', s.from, k) * can.length)]
    if (id) people[id] = insert(people[id], from, to, 'away', undefined, { after: 'groceries' })
  }
  // Nobody sweeps snow: he puts ash down on the path, and goes in again.
  for (const b of [...people.stan || []]) if (/^yard\.(sweep|pail)/.test(b.place) && !b.doing && lying(now, b.from) > .8) { b.doing = 'ash'; b.sure = 1; if (b.to - b.from > 16 * MINUTE) people.stan = insert(people.stan, b.from + 14 * MINUTE, b.to, 'b4.bench') }
  // What is settled first keeps its place; the rest find another chair, or stay in the back rooms.
  const order = []; for (const id in people) for (const b of people[id]) if (!hidden(b.place)) order.push([b.fixed ? -1 : b.sure ? 0 : b.joint ? 1 : /sleep/.test(b.doing || SPOTS[b.place].act) ? 2 : 3, b, id])
  order.sort((a, b) => a[0] - b[0])
  for (const [rank, b, id] of order) {
    if (rank === 3 && b.to - b.from < 90 * MINUTE && random(id, b.from, 'elsewhere') < .06) { b.place = home(id); delete b.doing; continue }
    if (!b.close && !b.fixed && !free(b.place, b.from, b.to, id, b.joint)) { const spot = SPOTS[b.place], room = spot.room, other = room && !b.joint && Object.values(SPOTS).find(s => s.room === room && s.layer === 'room' && s.act !== 'sleep' && (!b.keep || s.seat === null) && !/fit|kneel|mid|set|wait|stool|teach/.test(s.name) && free(s.name, b.from, b.to, id)); if (other) { b.place = other.name; if (!b.keep) b.doing = other.seat === null ? other.act : spot.seat === null || !b.doing ? other.act : b.doing } else { b.place = home(id); delete b.doing; continue } }
    take(b, id)
  }
  // The rest of a day at home: this and that, in whichever room is free.
  const lines = washday(now, people, random, free, take)
  for (const id of Object.keys(people).sort((a, b) => random('first', a) - random('first', b))) {
    const list = people[id], wants = ABOUT[id]; if (!wants) continue; const out = []; let lastPlace = '', n = 0
    list.forEach((b, i) => {
      const asleep = i === 0 || i === list.length - 1 || i === 1 && list[0].sure || i < 3 && b.to < 3 * HOUR; if (b.place !== home(id) || asleep || b.sure) { out.push(b); lastPlace = b.place; return }
      let at = b.from; const quiet = now.birthday && b.from < 16.2 * HOUR && b.to > 14.95 * HOUR // on the picture's own evening the rooms are as they were painted
      while (b.to - at > 5 * MINUTE) {
        const h = (at / HOUR + 4) % 24, r = random(id, 'about', n++), hush = quiet && at < 16.05 * HOUR && at > 14.5 * HOUR; let to = Math.min(b.to, at + (6 + 26 * random(id, 'how long', n)) * MINUTE); if (b.to - to < 4 * MINUTE) to = b.to
        if (quiet && at <= 14.5 * HOUR && to > 15.05 * HOUR) to = 15 * HOUR
        if (hush) { to = Math.min(b.to, 16.05 * HOUR); out.push({ ...b, from: at, to }); at = to; continue }
        const pick = r < (now.birthday ? .1 : .06) ? null : wants.map((w, k) => [random(id, n, k), w]).sort((a, c) => a[0] - c[0]).map(q => q[1]).find(w => { const [what, hours] = w.split('@'), place = what.split(' ')[0]; if (hours) { const [x, y] = hours.split('-').map(Number); if (h < x || h >= y) return false } if (OPEN_AIR.test(place) && (now.cold || h < 7 || h > (now.hot ? 23.4 : 21.3) || !dry(h)) || LEANING[place] && (now.cold || !dry(h))) return false; return place !== lastPlace && free(place, at, to, id) })
        const [place, doing] = pick ? pick.split('@')[0].split(' ') : [home(id)]; if (!pick) to = Math.min(b.to, at + (3 + 5 * random(id, 'back room', n)) * MINUTE); else if (airy(place)) for (const s of now.spells) if (s.from > at && s.from < to) to = Math.floor(s.from + (9 + 34 * random('runs in', id, s.from)) * 1000); const q = { place, from: at, to, ...(doing && { doing }) }; out.push(q); if (pick) take(q, id); lastPlace = place; at = to
      }
      if (b.to > at) out.length && hidden(out.at(-1).place) ? out.at(-1).to = b.to : out.push({ ...b, from: at })
    })
    people[id] = out
  }
  // Then the interruptions. The two dancers stop together, to change the record.
  for (const id in people) {
    let n = 0; const all = people[id]
    for (const b of all) {
      const list = BREAKS[b.place], who = b.joint === 'dance' ? 'dance' : id; if (!list || b.to - b.from < 7 * MINUTE || b.close || SETTLED.test(b.doing || '')) continue
      const pause = (at, k) => { const h = at / HOUR; return (h > 13 && h < 19 ? 6 + 13 * random(who, 'pause', b.joint || b.from, k) : 11 + 17 * random(who, 'pause', b.from, k)) * MINUTE }
      for (let at = b.from + pause(b.from, 0) * .7, k = 1; at < b.to - 2.5 * MINUTE; k++) {
        const to = at + (22 + 48 * random(who, 'how long', b.from, k)) * 1000, [place, doing] = list[Math.floor(random(id, 'break', b.from, k) * list.length)].split(' '), real = place === 'home' ? home(id) : place, h = at / HOUR
        const still = now.birthday && h > 15.45 && h < 15.52 || airy(real) && (now.cold || !dry(h + 4)) || OPEN_AIR.test(real) && !OPEN_AIR.test(b.place) && h > 18
        if (!still && (hidden(real) || free(real, at, to, id))) { people[id] = insert(people[id], Math.floor(at), Math.floor(to), real, doing); take({ place: real, from: at, to }, id) }
        at = to + pause(to, k)
      }
    }
  }
  const small = fillGaps(now, people, random, free, take, dry)
  const legs = new Map(), doors = {}; for (const id in people) legs.set(id, walks(id, people[id], random, now, doors))
  for (const k in doors) doors[k].sort((a, b) => a.from - b.from)
  together(legs)
  return { legs, doors, lines, tables: tables(legs), kit: kit(legs), small }
}

// The washing. Each line belongs to whoever has the window at the end of it: out in the morning, in at night, and in quickly if it
// rains and somebody is at home to see. If nobody is, it stays out and gets wet.
const PEGS = [[['gloria', 'e2.line'], ['gus', 'g2.line']], [['irene', 'f0.line'], ['carol', 'f0.line'], ['peggy', 'f0.line'], ['frank', 'f0.line']], [['sal', 'e1.line']], [['carmen', 'a1.line'], ['angel', 'a1.line']]]
function washday(now, people, random, free, take) {
  const mid = b => b && !b.fixed && !b.close && !b.joint && !/sleep/.test(b.doing || SPOTS[b.place]?.act || '')
  const send = (i, at, long, out, must) => { // finds somebody to do it, at about that time
    for (const force of must ? [0, 1] : [0]) for (const [who, place] of PEGS[i]) { const list = people[who], b = list?.find(q => q.from <= at && q.to > at + long); if (!mid(b) || !force && !(b.place === home(who) || SPOTS[b.place]?.room && ROOMS[SPOTS[b.place].room].flat === PEOPLE[who].flat) || force && b.place === 'away' || !free(place, at, at + long + 9e3, who)) continue
      const from = Math.floor(at), to = Math.floor(at + long + 9e3); people[who] = insert(list, from, to, place, 'reel', { fixed: 1, close: 1 }); take({ place, from, to, fixed: 1 }, who); return { from: from + 7e3, to: to - 3e3, out, end: place[0] === 'g' ? 1 : 0 } }
  }
  return PEGS.map((_, i) => {
    const list = [], rain = now.spells.filter(s => s.kind !== 'snow'), soon = t => rain.some(s => s.from < t + HOUR && s.to > t - 20 * MINUTE); if (now.snow || i && !now.birthday && random('no washing', i) < .14) return list
    let t = (4.1 + .55 * i + .9 * random('hangs it out', i)) * HOUR, up; for (let n = 0; n < 16 && !up && t < 11 * HOUR; n++, t += 25 * MINUTE) if (!soon(t)) up = send(i, t, (100 + 60 * random('pegs', i)) * 1000, 1)
    if (!up) { if (now.birthday) list.push({ from: 0, to: 1, out: 1, end: 0 }); else return list } else list.push(up)
    const storm = rain.find(s => s.from > (up?.to || 0) && s.from < 17 * HOUR && s.hard > .2); if (storm) { const r = send(i, storm.from + (4 + 26 * random('sees it', i)) * 1000, 52e3 + 22e3 * random('hurry', i), 0); if (r) { list.push(r); return list } }
    let e = (16.55 + 1.3 * random('takes it in', i)) * HOUR, down; for (let n = 0; n < 12 && !down && e < 23 * HOUR; n++, e += 14 * MINUTE) down = send(i, e, (80 + 50 * random('unpegs', i)) * 1000, 0, n > 5); if (down) list.push(down); return list
  })
}
// Some things take two. While the other one is out of the room, or not down yet, they find something that takes one.
const NEEDS = { lead: [['follow'], 'step'], follow: [['lead'], 'drink'], toss1: [['toss2'], 'gaze'], toss2: [['toss1'], 'gaze'], turnRope: [['turnRope2'], 'gaze'], turnRope2: [['turnRope'], 'gaze'], jump: [['turnRope', 'turnRope2'], 'gaze'], fold: [['fold2'], 'fold1'], fold2: [['fold'], 'fold1'] }
function together(legs) {
  const act = s => s.doing ?? SPOTS[s.place]?.act, times = {}; for (const list of legs.values()) for (const s of list) if (s.kind === 'stay' && NEEDS[act(s)]) (times[act(s)] ||= []).push([s.from, s.to])
  for (const list of legs.values()) for (let i = list.length - 1; i >= 0; i--) {
    const s = list[i], need = s.kind === 'stay' && NEEDS[act(s)]; if (!need) continue
    let on = [[s.from, s.to]]; for (const n of need[0]) on = on.flatMap(([a, b]) => (times[n] || []).map(([c, d]) => [Math.max(a, c), Math.min(b, d)]).filter(([a, b]) => b > a)).sort((a, b) => a[0] - b[0])
    const joined = []; for (const [a, b] of on) { const w = joined.at(-1); if (w && a - w[1] < 6000) w[1] = Math.max(w[1], b); else joined.push([a, b]) }
    const real = joined.filter(([a, b]) => b - a > 15e3).map(([a, b]) => [a - s.from < 6000 ? s.from : a, s.to - b < 6000 ? s.to : b]), parts = []; let t = s.from
    for (const [a, b] of real) { if (a > t) parts.push([t, a, need[1]]); parts.push([a, b, act(s)]); t = b } if (t < s.to) parts.push([t, s.to, need[1]])
    if (parts.length === 1 && parts[0][2] === act(s)) continue
    list.splice(i, 1, ...parts.map(([from, to, doing], k) => ({ ...s, from, to, doing, sameIn: k ? true : s.sameIn, same: k < parts.length - 1 ? true : s.same, carryIn: k ? undefined : s.carryIn, carryOut: k < parts.length - 1 ? undefined : s.carryOut })))
  }
}
// What is on the tables: laid thing by thing as the first one sits down, cleared the same way when the last one has gone.
const TABLES = [['meal', /^(e0\.[we]|d2\.|e3\.eat|e4\.table)/, /^(supper|eat|toast)/], ['cards', /^(e0\.[we]|d2\.)/, /^cards/], ['quilt', /^d2\./, /^sew/], ['dominoes', /^d4\./, /^cards2/]]
function tables(legs) {
  const all = {}; for (const list of legs.values()) for (const s of list) if (s.kind === 'stay' && s.to - s.from > 45e3) { const act = s.doing ?? SPOTS[s.place]?.act ?? '', t = TABLES.find(([, where, what]) => where.test(s.place) && what.test(act)); if (t) (all[s.place.slice(0, 2)] ||= []).push({ kind: t[0], from: s.from + (t[0] === 'dominoes' ? 2300 : 0), to: Math.min(s.to - (t[0] === 'dominoes' ? 4600 : 0), 48 * HOUR) }) }
  for (const id in all) { // each sort of sitting runs on over short gaps; where two overlap the later waits until the table has been cleared
    const out = [], ends = {}; for (const e of all[id].sort((a, b) => a.from - b.from)) { const w = ends[e.kind]; if (w && e.from < w.to + 12 * MINUTE) w.to = Math.max(w.to, e.to); else out.push(ends[e.kind] = { ...e }) }
    out.sort((a, b) => a.from - b.from); for (let i = 1; i < out.length; i++) out[i].from = Math.max(out[i].from, out[i - 1].to + 6000); all[id] = out.filter(e => e.to - e.from > 20e3)
  }
  return all
}
// The card table in the yard: when the board is opened and folded, and when each crate is put down and picked up.
function kit(legs) {
  const out = {}; for (const list of legs.values()) for (const s of list) if (s.kind === 'stay') { const what = { 'yard.t0': 'table', 'yard.t9': 'right', 'yard.t8': 'left' }[s.place]; if (what && /unfold|setdown/.test(s.doing)) (out[what] ||= []).push({ from: s.from + 2200, to: 1e12 }); else if (what && out[what]) out[what].at(-1).to = s.to - 2200 }
  return out
}
export function kitAt(list, ms, long) { for (const e of list || []) if (ms >= e.from && ms < e.to) return Math.round(clamp(Math.min((ms - e.from) / long, (e.to - ms) / long)) * 40) / 40; return 0 }
export function tableAt(list, ms) { for (const e of list || []) if (ms >= e.from - 1500 && ms < e.to + 4000) return { kind: e.kind, k: Math.ceil(clamp(Math.min((ms - e.from + 1500) / 5500, (e.to + 4000 - ms) / 5500)) * 8) / 8 }; return null }
export function lineAt(list, ms) { let k = 0, end = 0; for (const e of list) { if (ms < e.from) break; const q = clamp((ms - e.from) / (e.to - e.from)), n = 11, s = (Math.floor(q * n) + ease_(clamp((q * n % 1) / .62))) / n; end = e.end; k = e.out ? Math.min(1, s) : 1 - Math.min(1, s) } return { k: Math.round(k * 400) / 400, end } }
const ease_ = v => v * v * (3 - 2 * v)
// How long the wall may go without anything new beginning, in seconds, by the hour of the clock. Where chance has left a longer
// gap than this, somebody who was sitting or standing still gets up for something. Change these to make the house busier or calmer.
const LULL = h => h >= 17 && h < 23 ? 18 : h >= 7 && h < 17 ? 34 : h >= 6 && h < 7 || h >= 23 && h < 24 ? 55 : 140
// In the small hours there may be nobody up to do anything. Then somebody comes out for a glass of water (each of them once a night), or
// the landing cat crosses the yard, a chimney steams, or a curtain moves. small: the ones without people in them, for the drawing.
const NIGHT = ['sal e1.stand drink', 'dee f1.tap drink', 'betty g1.sink drink', 'loretta f2.sink drink', 'walter f2.sink drink', 'kath b1.stand drink', 'esther e0.stand drink', 'morris e0.win gaze', 'lucia d2.win gaze', 'paul d2.win drink', 'helen e3.win gaze', 'pilar e4.stand drink', 'gloria e2.pace drink', 'ned a3.stand drink', 'viktor h3.win gaze', 'finch d3.win gaze', 'odessa c0.stand drink', 'mae a2.stand drink', 'rosa c2.stand drink', 'james b2.stand drink', 'june c3.stand drink', 'hattie b3.stand drink', 'gus h2.stand drink', 'irene g0.sink drink', 'ray d1.win gaze', 'abe h4.stand drink', 'carmen a1.r baby', 'viktor s3.win gaze', 'gloria s2.win gaze', 'paul s1.win lookdown', 'artie s3.win lookdown', 'ned s1.win gaze'].map(q => q.split(' '))
export const SMALL = { cat: 38e3, steam: 34e3, curtain: 17e3 }, STIR = ['f0', 'd0', 'e1', 'f2', 'c3', 'b2', 'e4', 'd1', 'e0', 'c2']
function fillGaps(now, people, random, free, take, dry) {
  const legs = Object.entries(people).map(([id, list]) => [id, walks(id, list, random, now, {})]), starts = [], recent = {}
  for (const [, list] of legs) for (const l of list) if (l.kind === 'walk') { const k = l.way.parts.findIndex(p => p.layer); if (k >= 0) starts.push(l.from + l.times[k] * 1000) }
  starts.sort((a, b) => a - b); const put = t => { let lo = 0, hi = starts.length; while (lo < hi) { const m = lo + hi >> 1; if (starts[m] <= t) lo = m + 1; else hi = m } starts.splice(lo, 0, t) }
  const seated = legs.map(([id, list]) => [id, list.filter(l => l.kind === 'stay' && !hidden(l.place) && BREAKS[l.place] && !l.close && l.joint !== 'dance' && !SETTLED.test(l.doing ?? SPOTS[l.place].act ?? ''))]), at = {}
  let small = [], been = new Set(); let prev = 0, n = 0, last = '', cats = 0
  for (let i = 0; prev < 24 * HOUR - 2 * MINUTE;) {
    const next = starts[i] ?? 24 * HOUR, lim = LULL(prev / HOUR + 4) * 1000; if (next - prev < lim * 1.3) { prev = next; i++; continue }
    let t = prev + lim * (.7 + .5 * random('lull', n++)), done = false
    for (; t < next - 4000 && !done; t += 3500) {
      const h = t / HOUR, painted = long => now.birthday && t < 15.5045 * HOUR && t + long + 6000 > 15.4955 * HOUR // half past seven is kept as it was painted, for half a minute
      const can = []; for (const [id, stays] of seated) { let k = at[id] || 0; while (k < stays.length && stays[k].to < t + 58e3) k++; at[id] = Math.min(at[id] ?? k, k); const l = stays[k]; if (l && l.from < t - 32e3 && (recent[id] ?? -1e9) < t - 13e4) can.push([id, l]) }
      can.sort((a, b) => (recent[a[0]] ?? -4e6) - (recent[b[0]] ?? -4e6) + 9e5 * (random('who', n, a[0]) - random('who', n, b[0])))
      for (const [id, l] of can) {
        const list = BREAKS[l.place], long = (17 + 24 * random('for', n)) * 1000, o = Math.floor(random('what', n) * list.length)
        for (let k = 0; k < list.length && !done; k++) { const [place, doing] = list[(o + k) % list.length].split(' '), real = place === 'home' ? home(id) : place, out = OPEN_AIR.test(real); if (painted(long) || airy(real) && (now.cold || !dry(h + 4)) || out && !OPEN_AIR.test(l.place) && h > 18 || !hidden(real) && !free(real, t, t + long + 12e3, id)) continue
          const a = Math.floor(t), b = Math.floor(t + long); people[id] = insert(people[id], a, b, real, doing); if (!hidden(real)) take({ place: real, from: a, to: b }, id); recent[id] = b; put(a); put(b + 2500); done = true }
        if (done) break
      }
      if (done) { prev = t; i = starts.findIndex(s => s > t); if (i < 0) i = starts.length; break }
    }
    const at4 = prev / HOUR + 4; t = Math.floor(prev + lim * (.7 + .5 * random('small', n)))
    if (!done && (at4 > 23.8 || at4 < 6) && t < next - 4000) {
      const k = random('what small thing', n), kinds = (k < .52 ? ['up', 'cat', 'steam', 'curtain'] : k < .7 ? ['cat', 'up', 'curtain', 'steam'] : k < .85 ? ['steam', 'up', 'curtain'] : ['curtain', 'up', 'steam']).filter(q => q !== last && (q !== 'cat' || dry(t / HOUR + 4)))
      if (t > 24 * HOUR - 45e3) break
      for (const kind of [...kinds, 'steam']) {
        if (kind !== 'up') { small.push({ kind, at: t, k: kind === 'cat' ? cats++ : Math.floor(random('which', n) * 1000) }); last = kind; done = true; break }
        const long = Math.floor((55 + 75 * random('for', n)) * 1000), can = NIGHT.filter(([id, place]) => people[id] && !been.has(id) && SPOTS[place] && t + long < 24 * HOUR - 4 * MINUTE && people[id].some(b => b.place === home(id) && b.from < t - 9 * MINUTE && b.to > t + long + 4 * MINUTE) && t / HOUR + 4 > (now.bed[PEOPLE[id].flat] ?? 23) + .3 - (t < 3 * HOUR ? 24 : 0) && free(place, t - MINUTE, t + long + MINUTE, id)), q = can[Math.floor(random('who', n) * can.length)]; if (!q) continue
        const [id, place, doing] = q; people[id] = insert(people[id], t, t + long, place, doing); take({ place, from: t, to: t + long }, id); been.add(id); put(t); put(t + long + 2500); last = 'up'; done = true; break
      }
      if (last !== 'up') put(t); prev = t; i = starts.findIndex(s => s > t); if (i < 0) i = starts.length; continue
    }
    if (!done) { prev = next; i++ }
  }
  return small
}
// Stays and the walks between them.
const viewOf = s => s.kind === 'ladder' ? 'b' : s.kind === 'under' ? (s.q[1] > s.p[1] ? 'b' : 'f') : s.kind === 'door' ? (s.b.endsWith('.door') || s.b === 'hut' ? 'f' : 'b') : s.kind === 'window' ? (s.b.startsWith('out') ? 'f' : 'b') : Math.abs(s.q[0] - s.p[0]) > .3 * s.d ? Math.sign(s.q[0] - s.p[0]) : s.q[1] > s.p[1] ? 'f' : 'b'
function walks(id, list, random, now, doors) {
  const pace = PACE(id), flat = PEOPLE[id].flat, out = []; let t = 0, was = null
  const real = p => p === 'away' && (FRONT.has(id) || now.cold && random(id, 'which way') < .3) ? 'street' : p
  // Things that would be over before they got there are not begun; the same thing twice is one thing.
  const plan = []; for (const b of list) { const place = real(b.place), prev = plan.at(-1); if (prev && prev.place === place && prev.doing === b.doing) prev.to = b.to; else plan.push({ ...b, place }) }
  for (let i = 0; i < plan.length; i++) {
    const b = plan[i], last = i === plan.length - 1
    if (was && was.place !== b.place) {
      const way = route(was.place, b.place, flat), away = /^(street|away)$/, load = b.load ?? was.after ?? (away.test(b.place) || away.test(was.place) ? LOAD[id]?.[away.test(b.place) ? 0 : 1] : undefined), act = b.doing ?? SPOTS[b.place]?.act, from = t, times = [0], dash = b.dash && now.spells.some(s => t > s.from - 1000 && t < s.to) || b.rain ? 1 : 0
      for (const s of way.parts) times.push(times.at(-1) + (s.kind === 'door' ? 1.5 : s.kind === 'window' ? 2.6 : s.d / (pace * s.pace * (dash && !s.kind && s.layer ? 2.1 : 1))))
      const total = times.at(-1) + .6, end = from + Math.ceil(total * 1000)
      if (!last && end > b.to - 25e3 && !b.joint && !b.sure) continue // too late to bother
      const wasAct = was.doing ?? SPOTS[was.place]?.act, carrying = b.carry ?? (act && PORTABLE[act] && hidden(was.place) && !NOT_FROM_BACK.has(act) ? act : wasAct && PORTABLE[wasAct] && hidden(b.place) && !NOT_FROM_BACK.has(wasAct) && !away.test(b.place) ? wasAct : undefined)
      const views = way.parts.map(viewOf); way.parts.forEach((s, k) => { const x = from + times[k] * 1000 + 300, y = from + times[k + 1] * 1000 + 300; if (s.kind === 'door') (doors[s.a.startsWith('h') && !ROOMS[s.a.slice(0, 2)] || s.b === 'hut' ? 'hut' : s.a.slice(0, 2)] ||= []).push({ from: x, to: y, in: views[k] === 'f' }); if (s.kind === 'ladder' && (s.a === 'drop' || s.b === 'drop')) (doors.drop ||= []).push({ from: x, to: y }); if (s.kind === 'steps') (doors.back ||= []).push({ from: x, to: y }) })
      { const on = way.parts.map((s, k) => s.room?.[0] === 's' ? k : -1).filter(k => k >= 0); if (on.length) (doors.stairs ||= []).push({ from: from + times[on[0]] * 1000, to: from + times[on.at(-1) + 1] * 1000 }) }
      const leg = { kind: 'walk', from, to: end, way, times, total, views, id, ...(dash && { dash }), ...(load && { load }), ...(carrying && { carrying }) }; out.push(leg); t = end
      if (out.length > 1) { const s = out.at(-2); s.outView = views[0]; s.carryOut = carrying && carrying === wasAct }
      b.inView = views.at(-1); b.carryIn = carrying && carrying === act
    } else if (was) { out.at(-1).same = true; b.sameIn = true }
    const seat = SPOTS[b.place]?.seat != null, least = hidden(b.place) ? 1000 : ((TURN + ACT + HOLD + (seat ? SIT : 0)) * 2 + 3) * 1000
    const leg = { ...b, kind: 'stay', from: i ? t : -HOUR, to: last ? Infinity : Math.max(t + least, b.to) }; if (!last && !hidden(b.place)) leg.to = Math.max(leg.to, t + least); out.push(leg); t = leg.to; was = b
    was = { place: b.place, doing: b.doing, after: b.after }
  }
  return out
}
const NOT_FROM_BACK = new Set(['sew', 'mend', 'cards', 'cardsE', 'supper', 'eat', 'write', 'proof', 'homeworkT', 'tins', 'dry'])

const clamp = v => Math.min(1, Math.max(0, v))
// Where someone is in their day. For a stay: how far they have turned, sat down, picked up what they need. For a walk: which
// stretch, which way they face, how fast.
export function whereNow(legs, ms) {
  let lo = 0, hi = legs.length - 1; while (lo < hi) { const m = lo + hi + 1 >> 1; if (legs[m].from <= ms) lo = m; else hi = m - 1 }
  const leg = legs[lo]; if (!leg || ms >= leg.to) return null
  if (leg.kind === 'stay') {
    const spot = SPOTS[leg.place], s = (ms - leg.from) / 1000, r = (leg.to - ms) / 1000, act = leg.doing ?? spot?.act, port = !!PORTABLE[act], base = { stay: leg, place: leg.place, doing: act, since: ms - leg.from, left: leg.to - ms }
    if (!spot) return base
    const seat = spot.seat != null, a0 = leg.sameIn || lo === 0 ? -9 : TURN * .7, a1 = a0 < 0 ? 0 : a0 + (seat ? SIT : .1), b0 = leg.same || leg.to === Infinity ? -9 : TURN * .7, b1 = b0 < 0 ? 0 : b0 + (seat ? SIT * .95 : .1), reachIn = port && !leg.carryIn && lo > 0, reachOut = port && !leg.carryOut && leg.to !== Infinity, early = s < r
    const turn = Math.min(a0 < 0 ? 1 : clamp(s / TURN), b0 < 0 ? 1 : clamp(r / TURN)), sit = Math.min(a0 < 0 ? 1 : clamp((s - a0) / SIT), b0 < 0 ? 1 : clamp((r - b0) / (SIT * .95))), slow = act === 'sleep' ? 3 : 1
    const into = lo === 0 ? 1 : clamp((s - a1) / ((reachIn ? HOLD : ACT) * slow)), outof = leg.to === Infinity ? 1 : clamp((r - b1) / ((reachOut ? HOLD : ACT) * slow))
    return { ...base, turn, sit, hold: Math.min(into, outof), act: Math.min(into, outof), reach: early ? reachIn : reachOut, view0: early ? leg.inView : leg.outView, still: turn === 1 && sit === 1 && into === 1 && outof === 1 }
  }
  const e = (ms - leg.from) / 1000, T = leg.total, R = .6, k = e < R ? e * e / (2 * R) : e > T - R ? T - R - (T - e) ** 2 / (2 * R) : e - R / 2, u = Math.max(0, k * leg.times.at(-1) / (T - R))
  let i = 0; while (i < leg.way.parts.length - 1 && leg.times[i + 1] <= u) i++
  const s = leg.way.parts[i], f = clamp((u - leg.times[i]) / (leg.times[i + 1] - leg.times[i] || 1)), W = .25; let was = leg.views[i], view = was, turn = 1
  const before = u - leg.times[i], after = leg.times[i + 1] - u
  if (before < W && i && leg.views[i - 1] !== view) { was = leg.views[i - 1]; turn = .5 + before / W / 2 } else if (after < W && i < leg.way.parts.length - 1 && leg.views[i + 1] !== view) { view = leg.views[i + 1]; turn = .5 - after / W / 2 }
  return { walking: true, leg, part: s, f, view, was, turn, pace: Math.min(1, e / R, (T - e) / R), walked: s.start + f * s.d, toward: leg.way.parts.at(-1).b, since: ms - leg.from, left: leg.to - ms }
}
export const lately = (events, ms, before, after) => !!events?.some(e => ms > e.from - before && ms < e.to + after)
// How far a door stands open: it swings ahead of whoever is coming, and shuts behind them.
const ramp = (ms, from, to) => clamp((ms - from) / (to - from))
export function openness(events, ms, kind) {
  let k = 0; if (!events) return 0; let lo = 0, hi = events.length; while (lo < hi) { const m = lo + hi >> 1; if (events[m].from < ms - 9000) lo = m + 1; else hi = m }
  for (let i = lo; i < events.length && events[i].from < ms + 4000; i++) { const e = events[i]; k = Math.max(k, kind === 'back' ? ramp(ms, e.from - 1500, e.from - 800) * (1 - ramp(ms, e.to + 900, e.to + 1700)) : e.in ? ramp(ms, e.from, e.from + 480) * (1 - ramp(ms, e.to + 350, e.to + 950)) : ramp(ms, e.from - 380, e.from + 100) * (1 - ramp(ms, e.to - 560, e.to - 60))) }
  return k
}
