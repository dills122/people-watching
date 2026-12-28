// The stories that run on from day to day. Each morning tells() looks at how yesterday ended, lets a few things happen, and says
// what that means for today: who sits with whom, who has gone, what stands on the flower cart. State is plain numbers and words.
import { MINUTE } from '../../engine/living-timeline.js'
import { at } from './service.js'
export const begin = () => ({ snow: 0, man: 0, heap: 0, beat: { warm: 0, stage: 0 }, post: { sent: 0, heard: 0, here: 0 }, love: { stage: 0, warm: 0, cross: 0, days: 0 }, feud: { run: 0, cross: 0 }, stall: { money: 12, size: 0 }, room: { who: 'lodger', letters: 0, saved: 0, empty: 0, suit: 0 }, cat: { trust: 0, stage: 0 }, easel: { left: 0, rest: 9 }, book: { pages: 40, done: 0 } })

export function tells(state, R, { weekday, yearDay }, sky) {
  const { love, feud, stall, room, cat, easel, book } = state, sunday = weekday === 0, wetTea = sky.showers.some(([a, b]) => b > at(15, 30) && a < at(17)), wetDay = sky.showers.some(([a]) => a > at(9) && a < at(19)), today = {}, bookings = [], news = []
  const book1 = (id, table, a, z, kind, members, o) => bookings.push({ id, table, a, z, kind, members, ...o }), who = (id, seat, doing, o) => ({ id, seat, doing, ...o })
  // Lea, who trims hats, and Gaston, who keeps books. Warmth grows on the days they meet; cross words cost them days apart.
  const meet = love.cross ? 0 : R('meet') < .94
  if (love.cross) { love.cross--; if (!love.cross) { love.warm += .02; news.push('made up') } }
  else if (meet) { love.warm += .022 + .02 * R('warm') + (wetTea ? .03 : 0); if (love.stage > 1 && love.days > 4 && R('words') < .05) { love.cross = 1 + Math.floor(3 * R('how long')); love.warm -= .08; love.days = 0; news.push('quarrel') } }
  love.days++; const next = [.2, .5, 2.42, 3.0, 3.75][love.stage]; if (next && love.warm > next && !love.cross && (love.stage !== 4 || weekday === 6)) { love.stage++; love.days = 0; news.push('love ' + love.stage) }
  const st = love.stage, apart = love.cross > 0; today.love = { stage: st, apart, wed: st === 5 && love.days === 0, news: love.days === 0 }
  const L = [at(16, 12), at(18, 35)]
  if (apart) { book1('lea', 't1', L[0], L[1] - 30 * MINUTE, 'coffee', [who('lea', 't1a', 'moping', { from: 'farL' })]); today.waiting = R('sorry') < .7 } // she sits alone; he may stand at the lamp with flowers
  else if (st === 0) { book1('lea', 't1', L[0], L[1], 'coffee', [who('lea', 't1a', 'read2', { from: 'farL' })]) }
  else if (meet) book1('lea', 't1', L[0], L[1] + (st > 2 ? 25 : 0) * MINUTE, st > 3 && news.length ? 'wine' : 'wine', [who('lea', 't1a', st > 2 ? 'hands' : 'listen', { from: 'farL' }), who('gaston', 't1b', st > 2 ? 'hands2' : 'charm', { from: st > 2 ? 'farL' : 'farR', to: 'farL', after: st > 2 ? 0 : -6 * MINUTE })], { flowers: st > 2 })
  if (st > 2 && !apart && (weekday === 6 || weekday === 3)) book1('dinner for two', 't1', at(20, 10), at(22, 25), 'meal', [who('lea', 't1a', 'hands', { from: 'farL' }), who('gaston', 't1b', 'hands2', { from: 'farL' })], { flowers: 1 })
  // Marcel and Augustin play dominoes. Four defeats running and the loser takes his glass elsewhere.
  const win = R('win') < .5 ? 1 : -1; if (feud.cross) { feud.cross++; if (R('peace') < .1 + .07 * feud.cross || wetTea && feud.cross > 2) { feud.cross = 0; feud.run = 0; news.push('dominoes: peace') } } else { feud.run = Math.sign(feud.run) === win ? feud.run + win : win; if (Math.abs(feud.run) >= 5) { feud.cross = 1; news.push('dominoes: quarrel') } }
  today.feud = feud.cross
  if (feud.cross) { book1('marcel', 't4', at(14, 35), at(19, 5), 'anis', [who('marcel', 't4a', 'moping', { from: 'farL' })], { j: 8 }); book1('augustin', 'i2', at(14, 40), at(18, 50), 'beer', [who('augustin', 'i2b', 'moping', { from: 'farR' })], { j: 8 }) }
  else { if (R('morning game') < .7) book1('morning game', 't4', at(10, 5), at(11, 52), 'dominoes', [who('marcel', 't4a', 'domino', { from: 'farL' }), who('augustin', 't4b', 'ponder', { from: 'farR', after: -5 * MINUTE })]); book1('game', 't4', at(14, 35), at(19, 8), 'dominoes', [who('marcel', 't4a', 'domino', { from: 'farL' }), who('augustin', 't4b', 'ponder', { from: 'farR', after: -5 * MINUTE })], { brave: 1 }) } // rain or no rain, they finish the game
  // Flora's barrow. A dry day sells more; money buys buckets, then a parasol, then somebody to help.
  const was = stall.size; stall.money += (wetDay ? 1.1 : 2.6) * (sunday ? 1.5 : 1) * (.7 + .6 * R('sales')) - 1.05; stall.size = stall.money > 88 ? 4 : stall.money > 70 ? 3 : stall.money > 58 ? 2 : 1; today.stall = stall.size; if (was !== stall.size) news.push('flowers ' + stall.size)
  // The lodger over the cafe waits for letters from a brother abroad, saves his fare, and one morning is gone. Then the room is let again.
  today.room = room.who; if (room.who) { today.letter = R('post') < .17; if (room.who === 'lodger') { if (today.letter) room.letters++; room.saved += .6 + R('saved'); if (room.letters > 6 && room.saved > 71 && !sunday) { today.leaves = 1; room.who = ''; room.empty = 5 + Math.floor(5 * R('empty')); news.push('the lodger leaves') } } } else if (--room.empty <= 0 && !sunday) { room.who = 'irene'; today.arrives = 1; today.room = 'irene'; news.push('a new lodger') }
  // A stray cat is fed at closing time, and by and by belongs to the house.
  cat.trust += .012 + .012 * R('fed'); cat.stage = cat.trust > 1.35 ? 2 : cat.trust > .5 ? 1 : 0; today.cat = cat.stage
  // Now and then a painter sets up at the kerb for a week of mornings.
  if (easel.left) { if (!wetDay) easel.left--; if (!easel.left) easel.rest = 12 + Math.floor(20 * R('rest')) } else if (--easel.rest <= 0 && yearDay > 80 && yearDay < 320 && sky.cover < .4) { easel.left = 7; news.push('a painter') } today.easel = easel.left > 0 && !sky.showers.some(([a, b]) => b > at(9) && a < at(12)) ? 8 - easel.left : 0
  // The writer's pages. When the last is written his friends stand him dinner, and he stays away a few days.
  if (book.done) { book.done--; if (!book.done) book.pages = 0 } else { book.pages += 2 + 5 * R('pages'); if (book.pages > 330) { book.done = 5; news.push('the book is finished') } } today.book = Math.round(book.pages); today.feast = book.done === 5; const writes = !book.done && R('writes') < .95
  // The policeman on the corner and the nurse with the pram: she goes by twice a day, and a day comes when she stops.
  const { beat, post } = state; if (!sunday) beat.warm += .018 + .02 * R('beat'); beat.stage = beat.warm > 2.7 ? 3 : beat.warm > 1.5 ? 2 : beat.warm > .7 ? 1 : 0; today.beat = { stage: beat.stage }
  // Solange writes a letter every morning and posts it at the tobacconist's. Now and then one comes back. After enough of them, so does he.
  { const here_ = !sunday && R('writes home') < .93; if (post.here) post.here++; else if (here_) { post.sent++; if (post.sent > 6 && R('answer') < .075) { post.heard++; today.reply = 1; news.push('a letter for Solange') } if (post.heard > 6 && !today.reply && R('train') < .2) { post.here = 1; news.push('Jules comes back') } }
    if (post.here ? R('they sleep late') < .88 : here_) book1('solange', 't4', at(8, 12), at(9, 27), 'breakfast', [who('solange', 't4a', post.here > 1 ? (post.here < 14 ? 'hands' : 'listen') : 'write', { from: 'farL', to: post.here ? 'farR' : 'farL', then: post.here ? undefined : ['post', 7000, 'letter'] }), ...(post.here ? [who('jules', 't4b', post.here > 1 ? (post.here < 14 ? 'hands2' : 'charm') : 'hands2', { from: post.here > 1 ? 'farL' : 'farR', to: 'farR', after: post.here > 1 ? 0 : 31 * MINUTE, arrives: post.here === 1 })] : [])], { flowers: post.here > 0 && post.here < 14 }) }
  // --- the rest of the regulars' tables
  if (R('captain') < .86) book1('captain', 't3', at(9, 3), at(10, 52), 'coffee', [who('captain', 't3b', 'read', { from: 'farR' })])
  if (!sunday && R('milliners') < .9) book1('milliners', 't3', at(12, 4), at(12, 55), 'tea', [who('mimi', 't3a', 'charm', { from: 'farL' }), who('zaza', 't3b', 'listen', { from: 'farL' })])
  if (!sunday && R('student') < .75 && !today.arrives) book1('student', 't1', at(13, 46), at(15, 34), 'single', [who('student', 't1b', 'write', { from: 'farR' })])
  const here = (k, p) => R('here', k) < p
  if (here('reader am', .8)) book1('reader am', 't2', at(7, 42), at(9, 4), 'breakfast', [who('reader', 't2a', 'read', { from: 'farR' })]); book1('reader', 't2', at(15, 8), at(18, 18), 'reading', [who('reader', 't2a', 'read', { from: 'farR' })])
  if (here('rose', .96)) book1('rose', 't3', at(16, 22), at(18, 24), 'coffee', [who('rose', 't3a', 'smoke', { from: 'farR' }), ...(here('violette', .93) ? [who('violette', 't3b', 'lean', { from: 'farR' })] : [])])
  if (writes) { book1('writer am', 't5', at(9, 32), at(12, 0), 'single', [who('writer', 't5a', 'write', { from: 'farR' })]); book1('writer', 't5', at(15, 20), at(20, 35), 'single', [who('writer', 't5a', 'write', { from: 'farR' })]) }
  if (today.feast) book1('feast', 't2', at(20, 0), at(23, 20), 'meal', [who('writer', 't2a', 'charm', { from: 'farR' }), who('poet', 't2b', 'charm', { from: 'farR' }), who('irene2', 't2c', 'listen', { from: 'farR', late: 9 * MINUTE })])
  if (here('beau', sunday ? .97 : .9)) book1('beau', 't6', at(16, 30), at(18, 58), 'wine', [who('beau', 't6a', 'charm', { from: 'farR' }), who('belle', 't6b', 'lean', { from: 'farR' })])
  // evenings
  if (!sunday && here('doctor', .85)) book1('doctor', 'i2', at(19, 25), at(20, 45), 'meal', [who('doctor', 'i2a', 'read2', { from: 'farL' })])
  if ([2, 4, 6].includes(weekday)) book1('sisters', 't3', at(19, 40), at(21, 18), 'meal', [who('odette', 't3a', 'charm', { from: 'farL' }), who('paule', 't3b', 'listen', { from: 'farL' })])
  if (weekday !== 1 && here('cards', .8)) book1('cards', 'i1', at(20, 25), at(23, 25), 'beer', [who('postman', 'i1a', 'cards', { from: 'farL' }), who('emile', 'i1b', 'cards', { from: 'farR' })])
  if (weekday !== 1 && here('actress', .75)) book1('after the play', 't2', at(23, 28), at(0, 34), 'supper', [who('suzanne', 't2b', 'charm', { from: 'farR' }), who('admirer', 't2a', 'lean', { from: 'farR' })])
  if (here('last', .85)) book1('the last guest', 't5', at(23, 5), at(0, 56), 'cognac', [who('lastman', 't5a', 'doze', { from: 'farL' })])
  if (sunday) book1('sunday family', 't1', at(12, 5), at(13, 50), 'meal', [who('father', 't1b', 'charm', { from: 'farL' }), who('mama', 't1a', 'lean', { from: 'farL' })])
  if (today.room === 'irene' && !today.arrives && !sunday && here('irene', .8)) book1('irene', 't1', at(8, 40), at(9, 35), 'breakfast', [who('irene', 't1a', 'read2', { from: 'farR' })])
  today.music = yearDay === 194 ? [at(20, 5), at(0, 50)] : [0, 4, 5, 6].includes(weekday) && !sky.showers.some(([a, b]) => b > at(19) && a < at(22)) && here('music', .9) ? sunday ? [at(19, 55), at(21, 40)] : [at(20, 20), at(22, 15)] : 0
  today.bookings = bookings; today.news = news; return today
}
