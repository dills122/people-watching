// What the time of year brings to the corner, and the days worth waiting for. Everything here can be moved or taken out on its own.
// A block adds people with the tools of world.js, and things that stand about for a while (`set`) with their size over time.
// `y` is the day of the year, counted from nought: 0 is the first of January, 194 the fourteenth of July, 357 Christmas Eve.
import { HOUR, MINUTE } from '../../engine/living-timeline.js'
import { at } from './service.js'
const SEC = 1000
export const TRADE = [5.35, 9.29], HEAP = [5.35, 8.2] // the kerb-side trader's place, and where the leaves are swept to
export const cold = y => y > 318 || y < 72, chestnuts = y => y >= 282 || y < 62, ices = y => y >= 150 && y < 242, balloons = y => y >= 84 && y < 150 || y >= 242 && y < 282, leafy = y => y >= 270 && y < 336, christmas = y => y >= 342 || y < 6

// How much snow lies at a given moment, and when (if ever) today's children build their snowman. The story keeps count with these too.
export const lies = (sky, ms) => { let s = sky.snow * (1 - (1 - sky.keeps) * Math.min(1, Math.max(0, (ms - 6.5 * HOUR) / (6.5 * HOUR)))); for (const [a, b, k] of sky.falls) s += .95 * k * Math.min(1, Math.max(0, (ms - a) / (b - a))); return Math.min(1, s) }
export const building = (sky, weekday) => (weekday === 0 || weekday === 4 ? [10.3, 14] : [11.72, 16.62]).find(v => lies(sky, (v - 4) * HOUR) >= .42) || 0, melted = (size, keeps) => { const s = size * keeps ** .6; return s < .4 ? 0 : s }

// Lights that the season adds to the lamps: place, reach, colour, softness, and when.
export function seasons({ tale, sky, y, weekday, R, j, dry, OUT, lanes, go, visit, pass, crew, up, dusk }) {
  const set = [], smoke = [], glows = [], sunday = weekday === 0, free = sunday || weekday === 4, { pave, evap, across, back } = lanes, put = (n, x, z, o = {}) => { const p = { n, x, z, ...o }; set.push(p); return p }, h = v => at(4) + (v - 4) * HOUR

  // --- mornings: what is brought to the back door, and the windows washed
  if (weekday === 1 || weekday === 5) go('laundress', OUT.L, [['inn', h(8.55) + j('linen', 7), h(8.68) + j('linen', 7), '', { carrying: 'linen' }]], undefined, .78)
  if (!sunday) go(cold(y) || y > 280 || y < 100 ? 'coalman' : 'iceman', OUT.R, [['inn', h(9.13) + j('sack', 6), h(9.27) + j('sack', 6), '', { carrying: y > 280 || y < 100 ? 'sack' : 'crate' }]], undefined, .74)
  if (weekday === 2 || weekday === 5) { const a = h(8.2) + j('wash', 5); if (dry(a, a + 40 * MINUTE) && !sky.falls.length) go('washer', OUT.R, [['win0', a, a + 9 * MINUTE, 'wash'], ['win1', a + 9.2 * MINUTE, a + 17 * MINUTE, 'wash'], ['win2', a + 17.8 * MINUTE, a + 30 * MINUTE, 'wash']], undefined, .8, { bucket: 1 }) }
  // children with a hoop, on the days there is no school
  if (dry(h(14.2), h(14.4))) pass('hoop1', free ? across : back, h(free ? 14.2 : 16.86) + j('hoop', 4), 1.6, { hoop: 1, off: .4 }); if (free && dry(h(15.5), h(15.7))) pass('hoop2', back, h(15.52) + j('hoop2', 5), 1.7, { hoop: 1, off: -.3 })

  // --- the place by the plane tree. Chestnuts from the second week of October to the end of February; ices in summer; balloons on free days between.
  const trade = (id, thing, a, b, buyers, held) => { go(id, OUT.E, [['roast', a, b, id === 'baptiste' ? 'roast' : 'offer', { pace: .66 }]], undefined, .66, { trolley: thing }); let t = a + (12 + 20 * R(id, 'first')) * MINUTE; for (let i = 0; t < b - 9 * MINUTE; i++) { const kid = R(id, 'kid', i) < buyers; if (dry(t, t + 2 * MINUTE)) go(held + i + (kid ? 'c' : ''), R(id, 'from', i) < .5 ? OUT.R : OUT.W, [[kid ? 'roastkid' : 'roastbuy', t, t + (55 + 80 * R(id, 'stay', i)) * SEC, 'buy']], R(id, 'to', i) < .5 ? OUT.R : OUT.W, kid ? 1.05 : .68 + .2 * R(id, 'walks', i), { treat: held }); t += (16 + 34 * R(id, 'gap', i)) * MINUTE } return [a, b] }
  if (chestnuts(y) && !(sunday && R('rests') < .4)) { const [a, b] = trade('baptiste', 'brazier', h(10.9) + j('roast', 7), h(19.6) + j('roast2', 10), .35, 'cone'); smoke.push({ at: [TRADE[0], .98, TRADE[1]], from: a + 40 * SEC, to: b }); glows.push([TRADE[0] - .1, 1.25, TRADE[1] - .15, 3.2, .8, .3, .08, 1.2, a + 60 * SEC, b]) }
  else if (ices(y)) trade('gigi', 'icecart', h(11.3) + j('ice', 6), h(19.1) + j('ice2', 10), .7, 'ice')
  else if (balloons(y) && free && dry(h(13.7), h(18))) {
    trade('anselme', 'balloons', h(13.6) + j('air', 5), h(18.3) + j('air2', 8), .85, 'balloon')
    if (R('lets go') < .4) { const t = h(15.09 + 2 * R('when it goes')); if (dry(t)) { go('unlucky', OUT.W, [['oops', t - 4 * SEC, t + 26 * SEC, 'look up']], OUT.W, .82, { treat: 'balloon', loses: t }); } }
  }
  if (tale.easel === 0 && y > 70 && y < 300 && R('visitor') < .1 && dry(h(11), h(11.3))) go('tourist', OUT.E, [['easel', h(11.02) + j('photo', 9), h(11.1) + j('photo', 9), 'photograph']], OUT.W, .74, { camera: 1 })

  // --- autumn: the plane trees come down leaf by leaf, and Rene has his work cut out
  if (leafy(y) && !sunday) {
    const round = t => { const list = ['sw4', 'sw3', 'sw2', 'sw1'].map((s, i) => [s, t + i * 5.4 * MINUTE + 9 * SEC, t + (i + 1) * 5.4 * MINUTE, 'sweep', { pace: .6, turned: 1 }]); go('rene', OUT.W, [...list, ['heap', t + 21.8 * MINUTE, t + 27 * MINUTE, 'sweep', { pace: .6 }]], OUT.R, .75, { broom: 1 }); return t + 21.8 * MINUTE }
    const s = []; if (tale.heap) { const e = round(at(5, 24)); s.push([0, .8], [e, .8], [e + 5 * MINUTE, 0]) }
    const m = round(h(8.63)); s.push([m, 0], [m + 5 * MINUTE, .62]); if (dry(h(14.1), h(14.6))) { const n = round(h(14.12)); s.push([n, .62], [n + 5 * MINUTE, 1]) } s.push([h(21), s.at(-1)[1]], [h(27.9), .8])
    const heap = put('leafpile', ...HEAP, { size: s, flat: 1 }); if (R('leaps') < .3 && dry(h(16.6), h(16.8))) { const t = h(16.63) + j('leap', 3); go('leaper', OUT.R, [['heapside', t - 6 * SEC, t, 'wind up'], ['leap', t + 900, t + 9 * SEC, 'jump', { pace: 2.0 }]], OUT.W, 1.25, { quick: 1 }); heap.jumped = t + 1500 }
    set.swept = [h(8.63), h(8.99)]
  }
  // the wild geese go over, very high, on a few afternoons in October and November
  if (y > 283 && y < 322 && R('geese') < .22) { const t = h(15.6 + 1.6 * R('geese at')); if (dry(t)) set.geese = t }
  // a hat blows down the street with its owner after it
  if (sky.wind > .8 && !sky.falls.length) for (const [k, v] of [[0, 9.45], [1, 13.3], [2, 15.72], [3, 18.1]]) { const t = h(v + .5 * R('hat', k)); if (R('hat off', k) < .55 && dry(t - MINUTE, t + MINUTE)) go('chaser' + k, OUT.E, [['caught', t, t + 6500, 'pick up', { pace: 2.3 }]], OUT.W, .85, { hat: 1 }) }

  // --- winter
  if (cold(y)) for (const [i, [x, z]] of [[3.2, 10.65]] /* the one place on the terrace that nobody's way crosses */.entries()) { put('brasero', x, z, { yaw: i }); smoke.push({ at: [x, .82, z], from: 3 * HOUR, to: 21 * HOUR, faint: 1 }) }
  if (christmas(y)) {
    put('garland', 0, 0, { y: 0, high: 1 }); put('fir', -.72, 12.1, { y: 4.52, s: .6, high: 1 }); put('wreath', -1.92, 12.36, { y: 2.32, yaw: Math.PI, high: 1 })
    if (y >= 347 && y < 358) for (let i = 0; i < 6; i++) if (R('fir', i) < .8 && !(y === 357 && i === 4)) pass('fir' + i, i % 2 ? pave : evap, h([9.2, 11.4, 14.4, 15.9, 17.5, 18.6][i] + .8 * R('fir at', i)), .74, { firtree: 1, off: .2, stops: [{ at: .42, for: 13, do: 'wait' }] })
    if (y >= 355 && y < 358) { const a = h(19.62) + j('carols', 2), b = a + 27 * MINUTE; for (let i = 0; i < 5; i++) go('carol' + i, OUT.L, [['carol' + i, a + i * 1300, b + i * 1100, 'sing']], i % 2 ? OUT.L : OUT.W, .8, { group: 'carols', lantern: i === 2 ? 1 : 0 }); for (let i = 0; i < 3; i++) go('hearer' + i + '.c', R('c from', i) < .5 ? OUT.W : OUT.R, [['front' + i, a + (3 + 5 * R('c at', i)) * MINUTE, b - 2 * MINUTE + i * 30 * SEC, R('c do', i) < .5 ? 'hear' : 'clap']], OUT.R, .76) }
    if (y === 357) { const a = h(17.6), b = h(17.8); go('noel', OUT.R, [['xm', a, b, 'offer flowers']], OUT.L, .72, { sack: 1 }); for (let i = 0; i < 5; i++) go('follower' + i, i % 2 ? OUT.L : OUT.R, [['xk' + i, a + (9 + 16 * i) * SEC, b - (70 - 13 * i) * SEC, i % 2 ? 'look up' : 'jump']], i % 3 ? OUT.R : OUT.L, 1.15); crew('mass', pave, h(23.3), 9, .74); crew('massback', evap, h(25.15), 7, .76, { stops: [{ at: [1.2, 8.1], for: 24, do: 'talk', see: 'us' }] }) }
    if (y === 364) { for (let i = 0; i < 8; i++) go('toast' + i, i % 2 ? OUT.R : OUT.L, [['ny' + i, h(23.72) + i * 25 * SEC + j('ny' + i, 1), h(24.32) + i * 20 * SEC, 'toast']], i % 3 ? OUT.R : OUT.L, .82); set.toast = h(24) }
  }
  // Snow. The first children out of school build a man of it by the kerb, and he stands there until he melts.
  if (tale.man) put('snowman', ...HEAP, { yaw: 2.9, size: [[0, tale.man], [7 * HOUR, tale.man], [13 * HOUR, melted(tale.man, sky.keeps)]] })
  else if (building(sky, weekday)) { const a = h(building(sky, weekday)) + j('snow', 3), n = 26 * MINUTE; ['sn0', 'sn1', 'sn2'].forEach((s, i) => go('snowkid' + i, i % 2 ? OUT.R : OUT.W, [[s, a + i * 40 * SEC, a + n + i * 9 * SEC, 'pack']], i % 2 ? OUT.W : OUT.R, 1.15)); put('snowman', ...HEAP, { yaw: 2.9, size: [[a + 90 * SEC, 0], [a + n - 20 * SEC, 1]] }) }

  // --- the year's feasts
  if (y === 59) { const a = h(15.55) - 14 * SEC; pass('nino', pave, a, .8, { accordion: 1, plays: 1 }); crew('mask', pave, a + 3100, 14, .8); crew('mask2', evap, h(17.3), 8, .84); set.confetti = [[a - 5 * SEC, a + 4 * MINUTE], [h(17.29), h(17.36)]] } // Shrove Tuesday
  if (y === 120) for (const [i, s] of ['mugA', 'mugB'].entries()) visit('muguet' + i, OUT.W, [[s, h(8.4), h(12.6), 'offer flowers'], [s, h(14), h(18.6), 'offer flowers']], undefined, .85, { sprig: 1 }) // lily of the valley on the first of May
  const dance = (k, a, b, o = {}) => { for (const s of ['a', 'b']) go('dance' + k + s, o.from || (k % 2 ? OUT.R : OUT.L), [['dn' + k + s, a, b, s === 'a' ? 'waltz' : 'waltz2', { spins: Math.max(1, Math.round((b - a) / 5200)) }]], o.to || (k % 2 ? OUT.L : OUT.R), .78, { group: 'dance' + k }) }
  if (y >= 193 && y < 196) { put('lampions', 0, 0, { y: 0, high: 1 }); glows.push([-.4, 3.1, 7.4, 9, 1.0, .5, .24, 5, 0, h(28)]) }
  if (y === 194) { for (let k = 0; k < 5; k++) for (let i = 0; i < 4; i++) { const a = h(20.75 + i * .95 + .22 * k + .1 * R('ball', k, i)); dance(k, a, a + (20 + 14 * R('ball for', k, i)) * MINUTE) } set.fireworks = [h(23), h(23.4)] }
  else if (tale.music && !cold(y)) { const [a, b] = tale.music; for (let i = 0; i < 3; i++) if (R('dances', i) < .75) { const t = a + (b - a) * (.2 + .27 * i) + j('dance' + i, 3); if (Math.abs(t - h(21.34)) > 4 * MINUTE) dance(3, t, t + (2.2 + 2.6 * R('dance for', i)) * MINUTE) } }
  if (y > 214 && y < 226 || R('star night') < .16) set.stars = y > 214 && y < 226 ? 9 : 1.6 // falling stars: about how many an hour

  // --- two people who find each other over the pram, and two who had only letters
  const { stage, first } = tale.beat || { stage: 0 }; if (stage === 1 && !sunday) visit('officer', OUT.L, [['beat', h(10.85), h(11.3), 'watch']], undefined, .72)
  if (stage > 1 && !sunday && dry(h(10.9), h(11.3))) { const a = h(10.97) + j('pram', 4); go('officer', OUT.L, [['beat', a - 4 * MINUTE, a + (stage > 2 ? 9 : 5) * MINUTE, 'chat']], undefined, .72); go('nurse', OUT.L, [['pramstop', a, a + (stage > 2 ? 8 : 4) * MINUTE, 'chat']], OUT.R, .68, { pram: 1 }) }
  if (stage > 2 && sunday && dry(h(15.2), h(15.5))) { const a = h(15.3) + j('sunday walk', 6), stops = [{ at: [-3.4, 8.8], for: 26, do: 'talk', see: 'us' }, { at: [1.9, 7.9], for: 22, do: 'birds', see: [1.5, 6.3] }]; pass('constant', pave, a, .62, { off: .3, group: 'walk', deep: .1, stops }); pass('blanche', pave, a, .62, { off: -.28, group: 'walk', deep: .1, near: 1, stops }) }
  if (tale.reply) go('postman', OUT.L, [['s4f', h(8.93), h(8.93) + 9 * SEC, 'letter']], OUT.R, 1.05)
  return { set, smoke, glows }
}
