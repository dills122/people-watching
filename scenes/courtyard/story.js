// What happens in the building besides ordinary days: the long stories, the visitors, the odd night. One step for each day,
// in order. What it leaves in `state` lasts; what it returns is that day's record.
import { HOUR } from '../../engine/living-timeline.js'
import { evening as tonight } from './evenings.js'
import { forecast, lying, path, STEADY } from './weather.js'

const at = h => Math.round((h - 4) * HOUR) // hours from midnight; 25 is one in the morning
export const FLATS = ['5A', '5B', '5C', '5D', '5E', '4A', '4B', '4C', '4D', '4E', '4F', '4G', '3A', '3B', '3C', '3D', '3E', '3F', '3G', '2A', '2B', '2C', '2D', '2E', '2F', '2G', '1A', '1B', '1C', '1D']
export const initial = () => ({
  practice: 0, prizes: 0, contest: 0,
  jr: { s: 0, since: 0, jar: 0 },            // James and Rosa: how far along, since when, and the day the flowers in the jar were cut
  bird: { gone: 0, back: 0, times: 0 },      // Abe's white hen
  canvas: { n: 0, from: 0, days: 4, sold: 0 },
  viktor: { family: 0, letter: 0 }, poole: { left: 0, next: 0 }, thesis: { pages: 180, done: 0 }, last: {}, paint: { d3: 0, f1: 0, d2: 0, e3: 0 }, eve: { rooms: {}, out: [], drawn: [] }, vigil: null, snow: 0, snowman: 0, slept: [], born: 0, path: 0, tone: '' // paint: how often a room has been done over. eve: how last night went. vigil: who was still up at four
})

// James (3B) and Rosa (3C) share a landing. Each stage has its own small scene, and only a scene moves them on.
const JR = ['strangers', 'a nod', 'the shirt', 'coffee', 'sitting out', 'flowers', 'dancing', 'cross', 'sorry', 'studying', 'promised', 'married']
const STAY = [4, 5, 5, 8, 9, 8, 10, 6, 3, 30, 60, 1e9] // the fewest days at each

export function step(state, day, { random, local }) {
  const wd = local.weekday, m = local.month, free = wd === 0 || wd === 6, cold = m > 10 || m < 4, warm = m > 5 && m < 10, summer = m === 7 || m === 8 || m === 6 && local.date > 27, birthday = m === 6 && local.date === 21 ? 'susie' : null
  const air = forecast({ month: m, yearDay: local.yearDay, day, random, fair: birthday || m === 7 && local.date === 4, was: state.snow || 0 }), sky = air.sky; state.snow = air.after
  const wet = (from, to, steady) => air.spells.some(s => s.from < to && s.to > from && (!steady || STEADY.has(s.kind))), PARTS = [[6, 12], [12, 17], [17, 23]], fine = i => !cold && !wet(...PARTS[i], true)
  const tone = birthday ? 'usual' : ['usual', 'gold', 'rose', 'clear', 'mauve'].filter(k => k !== state.tone)[Math.floor(random('what sort of sunset') * 4)]; state.tone = tone // no two evenings running go down the same colour
  let busy = null; const events = [], gone = [], notes = [], add = (who, from, to, place, doing, more) => busy?.some(e => e.who === who && e.from < at(to) && e.to > at(from)) || events.push({ who, from: at(from), to: at(to), place, ...(doing && { doing }), ...more })
  const some = (key, p) => random(key) < p, about = (h, key, by = .5) => h + (random('when', key) - .5) * by, pick = (key, list) => list[Math.floor(random('which', key) * list.length)], due = (key, every) => { const last = state.last[key] ?? -Math.floor(random('first', key) * every); if (day - last < every * .6 || random(key) > 2 / every) return false; state.last[key] = day; return true }
  // The picture's own evening is kept as it was painted from seven to eight.
  const clear = (from, to) => !birthday || to < 18.9 || from > 20.1

  // ------------------------------------------------------------ James and Rosa
  const jr = state.jr, evening = free ? about(20.6, 'jr', .5) : birthday || some('late', .4) ? about(22.2, 'jr', .2) : about(18.45, 'jr', .2), meets = fine(2) && (jr.s < 3 ? some('meet', .75) : jr.s === 7 ? some('meet', .7) : some('meet', .85)), long = [.2, .25, .3, .45, .6, .5, .6, .3, .5, .7, .7, .8][jr.s]
  if (meets) {
    const a = evening, b = evening + long, J = (place, doing, more) => add('james', a, b, place, doing, more), Ro = (place, doing, more, late = .04) => add('rosa', a + late, b + .03, place, doing, more)
    if (jr.s === 0) { J('land2.l', 'gaze'); if (some('both', .5)) Ro('land2.r', 'gaze', {}, .1) }
    else if (jr.s === 1) { J('land2.l', 'shy'); Ro('land2.r', 'hello', {}, .08) }
    else if (jr.s === 2) { J('land2.mid', 'chatter', { load: 'wash' }); Ro('c2.fit', 'hark') }
    else if (jr.s === 3) { J('land2.arm', 'coffee'); Ro('land2.r', 'coffee') }
    else if (jr.s === 4) { J('land2.steps', 'chatter'); Ro('land2.mid', 'hark') }
    else if (jr.s === 5) { J('land2.arm', 'offer', { close: 1 }); Ro('land2.mid', 'shy', { close: 1 }, .02); jr.jar = day }
    else if (jr.s === 6) { J('land2.arm', 'sway', { close: 1 }); Ro('land2.mid', 'sway', { close: 1 }, .01) }
    else if (jr.s === 7) { J('land2.l', 'sulk'); add('rosa', a, b, 'c2.sew', 'sew') }
    else if (jr.s === 8) { J('land2.arm', 'offer', { close: 1 }); Ro('land2.mid', 'sulk', { close: 1 }); jr.jar = day }
    else if (jr.s === 9) { J('land2.steps', 'read2'); Ro('land2.mid', 'hark') }
    else { const dancing = some('dance', .4); J('land2.arm', dancing ? 'sway' : 'coffee', { close: 1 }); Ro('land2.mid', dancing ? 'sway' : 'coffee', { close: 1 }, .01) }
    if (jr.s > 4 && jr.s !== 7 && day - jr.jar > 6) jr.jar = day
    notes.push('james and rosa: ' + JR[jr.s])
    if (day - jr.since >= STAY[jr.s] * (.8 + .6 * random('patience')) && jr.s < 10 && some('further', .5)) { jr.s++; jr.since = day }
  }
  if (jr.s === 10 && day - jr.since > 60 && wd === 6 && fine(1) && warm) { jr.s = 11; jr.since = day; notes.push('wedding'); for (const [who, place, doing] of [['james', 'yard.stage2', 'near'], ['rosa', 'yard.stage3', 'near'], ['clay', 'yard.grind', 'trumpet'], ['dee', 'yard.film5', 'hello'], ['dot', 'yard.tree', 'hello'], ['mae', 'yard.play', 'hello'], ['hattie', 'yard.film2', 'hello'], ['morris', 'yard.film1', 'near'], ['ray', 'yard.rope2', 'step'], ['dolly', 'yard.step2', 'hello']]) add(who, 15 + random('w', who) * .2, 17.4, place, doing, { close: 1 }) }

  // ------------------------------------------------------------ the dance contest
  if (some('they practise', .85)) state.practice++
  if (wd === 6 && day - state.contest > 26 && state.practice > 14) {
    state.contest = day; notes.push('contest'); for (const id of ['ray', 'lena']) add(id, 18.7, 23.6, 'away', undefined, { load: 'case' })
    const won = some('they win', .12 + .06 * Math.min(8, day / 28) + .1 * state.prizes); if (won) { state.prizes++; notes.push('prize') }
    add('ray', 23.62, 24.4, 'd1.l', won ? 'step' : 'drink'); add('lena', 23.62, 24.4, 'd1.lena', won ? 'step' : 'sulk')
  }
  if (!state.viktor.family) gone.push('milena', 'pavel'); if (!state.poole.next) gone.push('nell'); if (state.poole.left) gone.push('poole')
  // ------------------------------------------------------------ what sort of evening it is (evenings.js). Nothing after this pulls anybody away from it.
  // ------------------------------------------------------------ Alice and Ned
  if (!state.born && day > 203 && some('her time has come', .2)) { state.born = day; notes.push('Alice and Ned go out in a hurry'); add('ned', 19.5, 19.58, 'a3.cook', 'pack'); add('alice', 19.6, 28, 'away', undefined, { load: 'case' }); add('ned', 19.6, 28, 'away'); add('dot', 19.6, 19.95, 'c4.door', 'pleading'); add('carmen', 19.65, 19.95, 'a1.r', 'hark') }
  const old = state.born ? day - state.born : 0; if (old > 0 && old < 5) { gone.push('alice'); add('ned', 18.3, 20.7, 'away', undefined, { load: 'bag' }) }
  if (old === 5) { add('alice', 4, 11.1, 'away', undefined, { after: 'case' }); add('ned', 9.8, 11.1, 'away'); add('ned', 11.15, 11.9, 'a3.dry', 'hello'); add('alice', 11.15, 11.9, 'a3.stand', 'baby'); add('carmen', 11.4, 11.8, 'a3.l', 'near'); notes.push('they are home, all three') }
  if (old > 5 && old < 200) for (const [k, h, long] of [['early', 5.6, .5], ['morning', 9.9, .6], ['afternoon', 16.4, .5], ['evening', 19.1, .6], ['late', 22.8, .4], ['small hours', 26.2, .6]]) if (some('up with the baby ' + k, .72)) { const f = h + .5 * random('wakes up', k); random('whose turn', k) < .3 && h > 17 ? add('ned', f, f + long, 'a3.stand', 'baby2', { keep: 1 }) : add('alice', f, f + long, 'a3.stand', 'baby', { keep: 1 }) }
  const eve = tonight(state, { random, some, day, wd, month: m, date: local.date, cold, warm, birthday, state, gone, contest: state.contest === day, dry: !wet(18.2, 23.2), wet, dusk: [0, 0, 0, 0, 0, 20, 20.95, 20.85, 20.35, 19.6, 18.6, 0, 0][m], next: Object.keys(state.paint).sort((a, b) => state.paint[a] - state.paint[b])[0], held: events.map(e => ({ who: e.who, place: e.place, from: e.from / HOUR + 4, to: e.to / HOUR + 4 })) }, add)
  busy = events.filter(e => e.fixed); if (eve.main) notes.push('tonight: ' + eve.main); { const p = eve.marks.find(q => q.name === 'painting'); if (p) state.paint[p.room]++ }
  // ------------------------------------------------------------ Abe's white hen
  const b = state.bird; let missing = b.gone > 0
  if (!missing && day - b.back > 9 && fine(1) && some('hawk', .06)) { b.gone = day; b.times++; missing = true; notes.push('the white hen is late') }
  else if (missing && day - b.gone > 1 && (some('she finds the way', .16) || day - b.gone > 24)) { b.gone = 0; b.back = day; notes.push('the white hen is back'); add('abe', 18.3, 19.1, 'roof.loft', 'hello'); if (clear(18.4, 19)) add('morris', 18.45, 19, 'roof.pal', 'hark') }
  if (missing && b.gone && !cold && clear(18.35, 18.8)) { add('abe', 18.35, 18.85, 'roof.pal', 'gaze'); if (some('Morris keeps him company', .5)) add('morris', 18.42, 18.8, 'roof.loft', 'hark') }
  // ------------------------------------------------------------ Vera's pictures
  const v = state.canvas; if (day === 47) Object.assign(v, { n: 8, from: day, days: 14 }) // the concept's own (CONCEPT in pictures.js), done in time for the picture's week
  else if (day - v.from >= v.days) { v.n++; v.from = day; v.days = 7 + Math.floor(random('a new canvas') * 14); if (v.n > 3 && some('sold', .3)) { v.sold++; notes.push('Vera sells one') } }
  // ------------------------------------------------------------ Viktor's letters, and who they were to
  const k = state.viktor; if (!free && some('a letter for Viktor', k.family ? .03 : .16)) { k.letter = day; add('viktor', 17.15, 17.25, 'c4.mail', 'post'); add('viktor', 17.4, 17.95, 'h3.win', 'read2') }
  if (!k.family && day > 74 && !free && some('papers', .035)) { k.family = day; notes.push('Milena and Pavel arrive'); gone.splice(0, gone.length, ...gone.filter(id => id !== 'milena' && id !== 'pavel')); add('viktor', 15.4, 16.2, 'away'); for (const id of ['milena', 'pavel']) { add(id, 4, 16.18, 'away', undefined, { after: 'case' }); add(id, 16.35, 17.3, id === 'milena' ? 'h3.cook' : 'g3.stand', id === 'milena' ? 'near' : 'gaze') } add('viktor', 16.3, 17.3, 'h3.win', 'near'); add('dot', 16.1, 16.4, 'c4.door', 'hello') }
  // The furniture van: Big Sid and Lon, a list of things, and which room they go up to (or down from).
  const vans = []
  const furniture = (h, spots, things, out) => {
    const end = h + .03 + Math.ceil(things.length / 2) * .108; vans.push({ name: 'van', from: h, to: end + .045 }); let k = 0
    for (const [i, who] of ['sid', 'lon'].entries()) {
      let u = h + .008 + i * .004; add(who, 4, u, 'away'); add(who, u, u + .03, i ? 'yard.van2' : 'yard.van1', 'lug'); u += .035
      for (let j = i; j < things.length; j += 2) { const w = .036 + .01 * random('heavy', j), up = spots[k++ % spots.length]; if (out) { add(who, u, u + w, up, 'lug', { keep: 1 }); add(who, u + w + .002, u + w + .045, i ? 'yard.van2' : 'yard.van1', 'lug', { load: things[j] }) } else { add(who, u, u + w, up, 'lug', { load: things[j], keep: 1 }); add(who, u + w + .002, u + w + .045, i ? 'yard.van2' : 'yard.van1', 'lug') } u += .108 }
      add(who, end + i * .003, end + .024 + i * .004, 'yard.van' + (2 - i), 'near')
    }
    for (const [who, place, doing] of [['bobby', 'c3.sill', 'lookdown'], ['dolly', 'land3.l', 'gaze'], ['nora', 'yard.wall', 'gaze'], ['dee', 'f1.sill', 'lookdown'], ['morris', 'e0.win', 'lookdown'], ['dot', 'yard.chat2', 'near']]) if (some('watches the van ' + who, .7) && (!/^(yard|land)/.test(place) || fine(h < 12 ? 0 : 1))) add(who, h + .03 + .05 * random('van', who), h + .25 + .15 * random('van to', who), place, doing)
  }
  // ------------------------------------------------------------ Mr. Poole retires; his room is let
  const q = state.poole; if (!q.left && day > 72 && wd === 6 && sky[0] < .6 && some('retires', .35)) { q.left = day; notes.push('Poole moves out'); furniture(9.9, ['f3.stand', 'f3.desk'], ['carton', 'lampstand', 'carton', 'seat', 'carton', 'rug', 'drawers', 'carton'], true); add('poole', 9.7, 10.5, 'f3.pack'); add('poole', 10.52, 10.8, 'yard.chat1', 'near', { after: 'case' }); add('poole', 10.82, 28, 'away'); add('dot', 10.5, 10.82, 'yard.chat2', 'near'); add('stan', 10.1, 11.2, 'yard.pail', 'hark') }
  if (q.left && !q.next && day > q.left + 1 && some('Stan paints it', .4)) { add('stan', 9.6, 11.4, 'f3.stand', 'roller'); q.painted = day }
  if (q.left && !q.next && day > q.left + 8 && wd === 6 && some('let', .4)) { q.next = day; notes.push('Nell moves in'); gone.splice(0, gone.length, ...gone.filter(id => id !== 'nell')); add('nell', 4, 10.01, 'away', undefined, { after: 'case' }); furniture(9.95, ['f3.stand', 'f3.desk'], ['drawers', 'carton', 'seat', 'rug', 'lampstand', 'carton', 'carton', 'carton'], false); add('nell', 10.02, 10.2, 'yard.chat1', 'hello'); add('nell', 10.22, 13, 'f3.pack'); add('curtis', 10.7, 11, 'away', undefined, { after: 'crate' }); add('curtis', 11.1, 11.3, 'f3.stand', 'hello') }
  if (!cold && !birthday && day > 58 && sky[free ? 0 : 1] < .6 && wd !== 0 && due('the van', 15)) {
    const [who, what, spots, at_, things] = pick('delivery', [['betty', 'Betty’s new armchair', ['h1.look', 'h1.stand'], 'h1.type', ['drawers', 'lampstand', 'seat', 'rug']], ['vera', 'chairs for Vera’s sitters', ['d0.wash', 'd0.floor'], 'd0.look', ['seat', 'rug', 'seat', 'carton']], ['helen', 'the Marshes’ new table', ['e3.stand', 'e3.win'], 'e3.l', ['seat', 'seat', 'carton', 'seat']], ['ned', 'things for a nursery', ['a3.stand', 'a3.l'], 'a3.dry', ['drawers', 'carton', 'lampstand', 'carton']]]), h = free ? 10.6 : about(17.5, 'the van', .3)
    furniture(h, spots, things); add(who, h, h + .5, at_, 'hello'); notes.push('the van brings ' + what)
  }
  // ------------------------------------------------------------ Artie's thesis
  if (!state.thesis.done) { state.thesis.pages += Math.max(0, Math.floor(random('pages') * 3.4 - .6)); if (state.thesis.pages > 330) { state.thesis.done = day; notes.push('the thesis is finished'); add('artie', 20.2, 21.6, 'roof.edge', 'hello'); add('vera', 20.3, 21.4, 'roof.line', 'hello') } }

  // ------------------------------------------------------------ people whose work brings them
  { const h = about(5.15, 'milk', .3); add('milk', h, h + .06, 'yard.door', 'bins', { load: 'crate' }) }
  if (wd !== 0) { const h = about(10.6, 'post', .8); add('post', h, h + .1, 'c4.mail', 'post', { load: 'mail', after: 'mail' }); if (fine(0)) { add('post', h + .125, h + .26, 'yard.chat2', 'chatter', { after: 'mail' }); add('dot', h + .08, h + .3, 'yard.chat1', 'chatter') } }
  const boy = (key, h) => { const [place, who, spot, doing] = pick(key, [['e0.win', 'esther', 'e0.stand', 'dust'], ['f2.sink', 'loretta', 'f2.stove', 'cook'], ['e4.r', 'pilar', 'e4.stand', 'hark'], ['g1.sink', 'betty', 'g1.eat', 'chatter'], ['a4.win', 'dot', 'a4.stand', 'chatter'], ['a2.set', 'mae', 'a2.row', 'chatter'], ['f1.tap', 'dee', 'f1.eat', 'chatter']]); add('grocer', h, h + .07, place, 'hello', { load: 'groceries' }); add(who, h - .1, h + .2, spot, doing) }
  if (wd !== 0) { boy('first boy', about(11.4, 'boy', .5)); if (some('second boy', .6)) boy('second', about(16.3, 'boy 2', .7)) }
  if (!free && due('the repairman', 6)) { const [place, who, spot, room] = pick('to mend', [['a2.set', 'mae', 'a2.row', 'the television'], ['e4.r', 'pilar', 'e4.stand', 'the wireless'], ['h2.fry', 'gus', 'h2.table', 'the stove'], ['c1.disc', 'clay', 'c1.stand', 'the gramophone'], ['d3.wait', 'finch', 'd3.stand', 'the piano']]), h = place[0] === 'h' ? 15 : place === 'c1.disc' ? 14.2 : about(10.2, 'mend', 1); add('fixer', h, h + .9, place, 'mend', { load: 'tools', after: 'tools' }); add(who, h - .05, h + .5, spot, 'hark'); notes.push('mending ' + room) }
  if (!free && !cold && fine(0) && due('the window washer', 9)) { let h = 8.9; for (const r of [3, 2, 1, 0]) { add('sills', h, h + .5, `land${r}.wash`, 'squeegee', { load: 'bucket' }); h += .54 } add('sills', h, 11.6, 'land0.r', 'coffee', { after: 'bucket' }); notes.push('window washing') }
  if (!cold && !free && fine(1) && due('the knife grinder', 11)) { add('grinder', 14, 15.1, 'yard.grind', 'grind', { load: 'tools', after: 'tools' }); add('lucia', 14.15, 14.5, 'yard.pail', 'hark', { load: 'groceries' }); add('dot', 14.3, 14.75, 'yard.play', 'chatter'); notes.push('the knife grinder') }
  const music = !cold && fine(free ? 1 : 2) && due('the accordion', 7)
  if (music) { const h = free ? 15.5 : 17.7, to = birthday ? 18.6 : h + .95; add('player', h, to, 'yard.sing', 'accordion', { load: 'squeeze', after: 'squeeze' }); for (const [who, place, doing] of [['dolly', 'yard.watch', 'hark'], ['gina', 'yard.ball1', 'hark'], ['pilar', 'yard.crate', 'hark'], ['odessa', 'land0.rail', 'hark'], ['betty', 'g1.sill', 'gaze'], ['dee', 'f1.sill', 'gaze'], ['morris', 'yard.tree', 'hark']]) if (some('hears ' + who, .6)) { const w = h + .06 + .2 * random('comes', who); add(who, w, to - .1 * random('goes', who), place, doing) } if (free || clear(18.9, 19.3)) add('clay', to + .15, to + .6, 'c1.sill', 'trumpet'); notes.push('an accordion in the yard') }
  // Afternoons on the roof, and talk across the yard.
  if (warm && fine(1)) { if (some('Lena suns', .5) && !free) add('lena', 12.6, 14.1, 'roof.sun'); if (some('Gloria suns', .4)) add('gloria', about(12.9, 'g', .4), 14.4, 'roof.sun2'); if (free && some('Carol suns', .7)) add('carol', 13.2, 15.1, 'roof.sun') }
  if (fine(1) && !music) { const h = about(13.8, 'talk', .8), [a, b] = pick('talkers', [['dot', 'pilar'], ['hattie', 'dot'], ['pilar', 'esther'], ['lucia', 'dot'], ['mae', 'hattie']]); add(a, h, h + .4, 'yard.chat1', 'chatter'); add(b, h + .05, h + .42, 'yard.chat2', 'chatter') }
  if (fine(0) && some('washing goes out', .8)) { const h = about(9.4, 'hang', .4); add('hattie', h, h + .4, 'roof.wash', 'hangup', { load: 'wash' }) }
  if (fine(1) && some('washing comes in', .7)) add('ruthie', 17.25, 17.6, 'roof.wash', 'hangup', { after: 'wash' })

  // On the stairs: Stan sweeps them down from the top on Wednesdays, and now and then somebody stops at a landing window.
  if (wd === 3) [0, 1, 2, 3].forEach(r => add('stan', 10.2 + r * .16, 10.34 + r * .16, `s${r}.win`, 'sweep', { load: 'broom' }))
  for (const [i, h] of [8.4, 13.2, 16.4, 17.9, 20.4, 22.1].entries()) if (some('stops on the stairs ' + i, .5) && clear(h, h + .2)) { const [who, r] = pick('on the stairs ' + i, [['bobby', 2], ['nora', 1], ['gloria', 2], ['paul', 2], ['marco', 1], ['vera', 0], ['angel', 0], ['julian', 1], ['anita', 3], ['ruthie', 2], ['denny', 0], ['lucia', 1]]), a = about(h, 'stairs ' + i, .4); add(who, a, a + .03 + .05 * random('stands', i), `s${r}.win`, i % 2 ? 'lookdown' : 'gaze') }

  // ------------------------------------------------------------ evenings: neighbours in and out
  let n = 0; const small = [
    ['Teddy climbs down to Dolly', fine(2) && !birthday, () => { add('teddy', 18.72, 19.3, 'land3.sit', 'gaze'); add('dolly', 18.7, 19.4, 'land3.l', 'bubbles') }],
    ['Denny climbs up to Clay’s landing', fine(2), () => add('denny', 18.62, 18.88, 'land1.r', 'hark')],
    ['shirts for Paul', !free, () => add('sal', 18.3, 18.42, 'd2.win', 'hello', { load: 'wash' })],
    ['soup for the Lindauers', true, () => { const h = clear(18.95, 19.2) ? 18.95 : 18.55; add('dee', h, h + .15, 'e0.stand', 'chatter', { load: 'groceries' }) }],
    ['Ángel looks in', clear(19.05, 19.4), () => { add('angel', 19.05, 19.4, 'a1.r', 'near', { after: 'purse' }); add('carmen', 19.05, 19.45, 'a1.walk', 'baby') }],
    ['Helen comes up for sugar', true, () => add('helen', 18.45, 18.6, 'f2.sink', 'chatter')],
    ['Betty calls on Dee', clear(20.9, 21.3), () => { add('betty', 20.9, 21.4, 'f1.tap', 'chatter'); add('dee', 20.88, 21.42, 'f1.eat', 'chatter') }],
    ['Paul goes up for air', fine(2), () => add('paul', 21, 21.5, 'roof.edge', 'gaze')],
    ['Walter on the roof', fine(2), () => add('walter', 21.1, 21.7, 'roof.line', 'gaze')],
    ['Stan mends a tap', !birthday, () => { add('stan', 18.8, 19.3, 'a3.l', 'mend', { load: 'tools', after: 'tools' }); add('alice', 18.8, 19.3, 'a3.stand', 'hark') }],
    ['on the steps', fine(2) && warm, () => { const [a, b] = pick('steps', [['stan', 'dot'], ['sal', 'gus'], ['kath', 'dee'], ['harold', 'sal'], ['hattie', 'june']]), h = birthday ? 20.2 : about(19.9, 'steps', .5); add(a, h, h + 1.1, 'yard.step1', 'chatter'); add(b, h + .08, h + 1, 'yard.step2', 'hark') }],
    ['a late game of catch', fine(2) && warm, () => { const h = birthday ? 20.12 : 20; add('denny', h, h + .75, 'yard.ball1', 'toss1'); add('julian', h + .02, h + .72, 'yard.ball2', 'toss2') }],
    ['Curtis walks Anita home', true, () => { add('anita', 21.45, 21.6, 'yard.chat2', 'chatter'); add('curtis', 21.45, 21.62, 'yard.chat1', 'near') }]
  ]
  for (const [name, ok, go] of small) if (ok && some(name, .38) && n < 4) { n++; go(); notes.push(name) }

  // ------------------------------------------------------------ hot days: the hose, the melon, and beds carried out onto the iron
  const hot = air.hot && !cold && !birthday, hoses = []
  if (hot && !wet(15, 19) && some('Stan gets the hose out', .55)) {
    const h = free ? about(15.4, 'hose', .6) : about(17.35, 'hose', .5), t = h + .42; hoses.push({ name: 'hose', from: h + .01, to: t }); add('stan', h - .02, t, 'yard.hose', 'hose'); notes.push('the hose')
    for (const [who, place] of [['nora', 'yard.stage2'], ['teddy', 'yard.stage1'], ['marco', 'yard.stage3'], ['yvette', 'yard.stage4']]) add(who, h + .02 + .05 * random('wet', who), t - .03 * random('dry', who), place, 'splash', { keep: 1 }); add('dot', h + .05, t, 'c4.door', 'hello'); add('gina', h + .06, t, 'yard.wall', 'gaze')
  }
  if (hot && !wet(18, 22) && some('a melon', .4)) { const h = about(19.6, 'melon', .7); for (const [who, place] of [['gus', 'yard.melon1'], ['sal', 'yard.melon2'], ['pilar', 'yard.step2'], ['denise', 'yard.step1']]) add(who, h + .06 * random('slice', who), h + .55 + .2 * random('pips', who), place, 'melon', { keep: 1, ...(/melon/.test(place) && { load: 'box', after: 'box' }) }); notes.push('a melon') }
  const slept = state.slept || []; state.slept = []; for (const [who, place] of slept) add(who, 4, 5.7 + .8 * random('wakes', who), place, 'sleepout', { keep: 1, after: 'rug' })
  if (hot && !wet(21, 28)) for (const [who, place] of [['denny', 'land1.bed'], ['ruthie', 'land3.bed'], ['walter', 'roof.bed1'], ['curtis', 'roof.bed2']]) if (some('sleeps out ' + who, .62)) { add(who, 22.7 + .7 * random('beds down', who), 28, place, 'sleepout', { keep: 1, load: 'rug' }); state.slept.push([who, place]) }

  // ------------------------------------------------------------ leaves: in the fall Stan is out with the broom while the sun is still on the tree
  if (local.yearDay > 262 && local.yearDay < 330 && wd !== 0 && !wet(15.6, 17.3)) add('stan', 16.2, 17.15, 'yard.leaves', 'sweep')
  // ------------------------------------------------------------ snow: Stan digs from the door to the alley, before nine, and again at five if more has come down
  const cleared = state.path, falls = { snow: air.snow, temp: air.temp, spells: air.spells.map(s => ({ ...s, from: at(s.from), to: at(s.to) })) }, digs = []
  for (const [a, b] of [[8.2, 9.1], [17.2, 18.1]]) if (lying(falls, at(a)) > .8 && !wet(a - .1, b + .1) && path(cleared, falls.spells, digs, at(a)).clean < .6) { digs.push({ from: at(a), to: at(b) }); for (let i = 0; i < 10; i++) add('stan', a + (b - a) * i / 10, a + (b - a) * (i + 1) / 10, 'yard.dig' + i, 'shovel', { load: 'shovel', after: 'shovel', close: 1 }) }
  state.path = air.after ? path(cleared, falls.spells, digs, at(28)).clean : 0
  // ------------------------------------------------------------ deep snow: a snowman, who stays until the weather takes him
  const men = []; if (state.snowman && air.snow < 1.4) state.snowman = 0
  if (state.snowman) men.push({ name: 'snowman', from: 0, to: 24, k: 1 })
  if (!state.snowman && air.snow > 3 && !wet(13, 18) && some('a snowman', .85)) {
    const h = free ? about(13.6, 'snowman', .8) : about(15.75, 'snowman', .3); men.push({ name: 'snowman', from: h + .05, to: 28, k: 0, done: at(h + .75) }); state.snowman = 1; notes.push('a snowman')
    for (const [who, place, doing] of [['teddy', 'yard.snow1', 'snowpack'], ['nora', 'yard.snow2', 'snowpack'], ['marco', 'yard.stage3', 'throw'], ['yvette', 'yard.stage4', 'throw']]) add(who, h + .04 * random('mittens', who), h + .8 + .12 * random('cold feet', who), place, doing, { keep: 1 }); add('dot', h + .7, h + .85, 'c4.door', 'hello')
  }

  // ------------------------------------------------------------ rain: faces at the windows, and the children who go out into it on purpose
  for (const [i, s] of air.spells.entries()) if (s.hard > .4 && s.from > 6.5 && s.from < 23) {
    for (const [who, place] of [['bobby', 'c3.floor'], ['gloria', 'e2.pace'], ['lucia', 'd2.win'], ['finch', 'd3.win'], ['morris', 'e0.win'], ['artie', 'a0.lean'], ['alice', 'a3.stand'], ['helen', 'e3.win'], ['mae', 'a2.stand'], ['ray', 'd1.win'], ['vera', 'd0.look'], ['viktor', 'h3.win'], ['irene', 'h0.stand'], ['peggy', 'f0.win'], ['dot', 'a4.win'], ['susie', 'e3.win']]) if (some('looks at the rain ' + i + who, .5)) { const f = s.from + .012 + .06 * random('looks', i, who); add(who, f, f + .05 + .16 * random('looks for', i, who), place, 'gaze') }
    if (s.kind === 'shower' && air.temp > 19 && s.from > 8 && s.from < 20.2 && some('into the rain', .7)) { for (const [who, place] of [['nora', 'yard.stage2'], ['teddy', 'yard.stage1'], ['yvette', 'yard.stage3'], ['marco', 'yard.stage4']]) if (some('goes out ' + who, .8)) { const f = s.from + .05 + .03 * random('runs out', who); add(who, f, Math.min(s.to, f + .3), place, 'splash', { rain: 1, keep: 1 }) } add('dot', s.from + .1, s.from + .22, 'c4.door', 'pleading'); notes.push('out in the rain') }
    notes.push(s.kind + ' at ' + s.from.toFixed(1))
  }

  // ------------------------------------------------------------ the lights go out
  let dark = null; if (!birthday && due('a power cut', 34)) { const h = about(20.7, 'the fuse', .6); dark = [at(h), at(h + .7 + .5 * random('how long'))]; notes.push('a power cut'); if (!cold) for (const [who, place, doing] of [['kath', 'land1.r', 'chatter'], ['odessa', 'land0.rail', 'gaze'], ['june', 'land3.r', 'chatter'], ['hattie', 'land3.l', 'chatter'], ['dee', 'f1.sill', 'chat'], ['betty', 'g1.sill', 'chatback'], ['sal', 'yard.chat1', 'chatter'], ['stan', 'yard.chat2', 'chatter'], ['harold', 'yard.play', 'gaze']]) add(who, h + .012 + .07 * random('out', who), h + .6, place, doing)
    for (const [who, place, doing] of [...notes.some(n => /contest/.test(n)) ? [] : [['ray', 'd1.win', 'gaze']], ['mae', 'a2.stand', 'chatter'], ['finch', 'd3.win', 'gaze'], ['vera', 'd0.look', 'stand']]) { const from = h + .004 + .02 * random('stop', who); add(who, from, who === 'ray' ? h + .62 : from + .12 + .2 * random('still', who), place, doing) } }

  // ------------------------------------------------------------ the small hours: three people who cannot sleep, one after another
  const up = [
    [['vera', 'd0.easel', 'paint'], ['gloria', 'e2.read', 'read'], ['mae', 'a2.r', 'watch'], ['viktor', 'h3.win', 'smoke'], ['loretta', 'f2.sink', 'dust'], ['kath', 'b1.stand', 'fold1']],
    [['morris', 'e0.w', 'read'], ['betty', 'g1.eat', 'drink'], ['lucia', 'd2.sit', 'knit'], ['rosa', 'c2.sew', 'sew'], ['sal', 'e1.stand', 'drink'], ['helen', 'e3.eatL', 'read']],
    [['nonna', 'd2.nonna', 'knit'], ['walter', 'f2.eat', 'drink'], ['teddy', 'b1.sill', 'gaze'], ['pilar', 'e4.stand', 'drink'], ['finch', 'd3.stand', 'drink'], ['dee', 'f1.eat', 'drink'], ['clay', 'c1.bed', 'read']]
  ]
  // The last of them is still up when the day turns over at four, and the next day finds them there.
  let vigil = null
  up.forEach((list, i) => { const [who, place, doing] = pick('awake ' + i, list), h = [24.6, 25.5, 26.65][i] + .2 * random('from', i); if (i === 2) vigil = [who, place, doing]; add(who, h, i === 2 ? 28 : i ? 26.65 + .2 * random('for', i) : h + .5 + .4 * random('for', i), place, doing) })
  if (state.vigil) add(state.vigil[0], 4, 4.5 + .4 * random('gives up'), state.vigil[1], state.vigil[2])
  // and somebody is always up before the light
  const [e1, e2] = [[['artie', 'a0.desk', 'type'], ['carmen', 'a1.r', 'baby'], ['odessa', 'c0.stand', 'drink'], ['esther', 'e0.e', 'knit']], [['stan', 'a4.chair', 'read'], ['loretta', 'f2.stove', 'cook'], ['lucia', 'd2.stand', 'fold1'], ['betty', 'h1.look', 'drink']]].map((list, i) => pick('early ' + i, list.filter(e => e[0] !== state.vigil?.[0])))
  add(e1[0], 4.01 + .08 * random('early'), 5.25 + .3 * random('early to'), e1[1], e1[2]); add(e2[0], 4.7 + .3 * random('early two'), 5.9 + .3 * random('early two to'), e2[1], e2[2])
  state.vigil = vigil
  if (some('Odd noise in the yard', .16)) { add('stan', 26.3, 26.42, 'yard.bins', 'gaze'); notes.push('Stan goes to look') }
  if (some('Junior wakes', .3)) add('loretta', 25.3, 25.7, 'f2.sink', 'baby')

  const bed = Object.fromEntries(FLATS.map(f => [f, Math.round((22.3 + 1.7 * random('lights out', f)) * 100) / 100]))
  const ms = q => ({ ...q, from: at(q.from), to: at(q.to) })
  return {
    tonight: { main: eve.main, rooms: eve.rooms, out: eve.out }, marks: [...eve.marks, ...vans, ...hoses, ...men].map(ms), closed: eve.closed.map(ms), drawn: Object.fromEntries(Object.entries(eve.drawnFrom).map(([id, h]) => [id, at(h)])), paint: { ...state.paint, f3: q.painted ? 1 : 0 },
    dice: 'day ' + Math.floor(random('the whole day') * 2 ** 31), free, cold, summer, birthday, sky, tone, spells: air.spells.map(ms), temp: air.temp, hot: air.hot, wind: air.wind, snow: air.snow, path: cleared, digs, nightfall: summer || m === 6 ? 0 : at(18.35 + (m > 3 && m < 11 ? 1 : 0) + 1.5 * Math.cos((local.yearDay - 172) / 58.1)), events, gone, notes, bed, dark, wash: wd,
    jr: jr.s, jar: jr.jar ? day - jr.jar : -1, prizes: state.prizes, white: !(b.gone > 0), canvas: v.n, wet: Math.min(1, (day - v.from + 1) / v.days), sold: v.sold, family: k.family > 0, let: q.next ? 2 : q.left && day > q.left ? 1 : 0, expecting: state.born ? 0 : Math.min(1, Math.max(0, (day - 20) / 190)), pages: state.thesis.done ? 150 + Math.min(180, (day - state.thesis.done) * .9) : state.thesis.pages, finished: state.thesis.done > 0
  }
}
