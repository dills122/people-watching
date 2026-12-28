// What carries over from one day to the next: five long stories, moved on by chance and by how the evening went.
// Nothing here runs to a calendar. A dusty night empties the square, an empty square sets the lad back, and so on.
import { sun } from '../../jam/sun.js'
import { HOUR, lerp, clamp } from './move.js'

export const start = () => ({
  // two men who tell stories. `sway` is who the crowd has been going to: up is the newcomer, down is the old man
  tell: { stage: 'far', sway: 0, days: 0, who: 0, boy: 0, gift: .1 },
  // the orange seller and the woman who sells bread
  love: { stage: 0, days: 0, cross: 0 },
  // a lad with a brazier and a pan, who means to have a tent of his own
  lad: { size: 0, purse: 2, who: 0, days: 0 },
  // the old water seller, and the nephew who carries for him
  water: { strength: 9, days: 0, away: 0, stage: 'old' },
  // two cooks with neighbouring stalls
  feud: { heat: 0, days: 0, gone: 0, by: 0 },
  // what stays on the ground: { x, y, kind, day, seed }
  marks: [], dog: 0, snow: 0, dry: 0,
  // the rope walkers: how much of their week is left, and how long since they were last here
  troupe: { left: 0, since: 0 }
})

export function step(s, day, random, { local, sky }) {
  const r = k => random('tale', k), fine = sky === 'clear' || sky === 'high cloud', weekday = local.weekday, big = weekday === 0 || weekday === 4 || weekday === 6, crowd = (fine ? 1 : sky === 'rain' ? .85 : .55) * (big ? 1.2 : weekday === 5 ? .8 : 1), now = {}
  s.marks = s.marks.filter(m => day - m.day < 40)
  const stain = (x, y, kind) => s.marks.push({ x: Math.round((x + r('sx') * 1.6 - .8) * 100) / 100, y: Math.round((y + r('sy') * 1.6 - .8) * 100) / 100, kind, day, seed: Math.round(r('ss') * 1000) / 1000 })

  { // ---- the two storytellers
    const a = s.tell, old = .74 + .28 * r('old') - a.sway * .05 + a.boy * .17, young = a.stage === 'away' ? 0 : .4 + .48 * r('young') + a.gift + a.sway * .05 + (a.stage === 'near' ? .16 : 0); a.days++
    now.tell = { stage: a.stage, who: a.who, boy: a.boy, old: Math.round((a.stage === 'friends' ? 1.12 : old) * crowd * 100) / 100, young: Math.round(young * crowd * 100) / 100 }
    if (a.stage === 'far' || a.stage === 'near') {
      a.sway = Math.round(clamp(a.sway * .93 + (young > old ? 1.5 : young > old - .2 ? .5 : -.95), -5, 5) * 10) / 10 + 0
      if (a.stage === 'far' && a.sway >= 2.5) { a.stage = 'near'; a.days = 0 } // he has the crowd, so he sets up under the old man's nose
      else if (a.stage === 'near' && a.sway >= 4 && !a.boy) { a.boy = 1; a.sway -= 2 } // the old man takes on a lute player to win them back
      else if (a.sway <= -4) { a.stage = 'away'; a.days = 0 } // nobody listens, and he tries another town
      else if (a.stage === 'near' && a.days > 6 && r('peace') < (Math.abs(a.sway) < 2.5 ? .13 : a.sway > 4 ? .06 : 0)) { a.stage = 'friends'; a.days = 0 } // neither can win, or the old man knows he is beaten and asks him in
    } else if (a.stage === 'friends' && a.days > 4 && r('part') < .14) { a.stage = r('part how') < .5 ? 'far' : 'away'; a.sway = -1; a.days = 0; if (a.stage === 'away') a.who++ }
    else if (a.stage === 'away' && a.boy && r('boy home') < .1) a.boy = 0
    else if (a.stage === 'away' && a.days > 3 && r('return') < .2) { a.stage = 'far'; a.sway = 0; a.days = 0; if (r('new man') < .5) { a.who++; a.gift = Math.round(r('gift') * 20) / 100 } else a.gift = Math.min(.2, a.gift + .04) } // he comes back better at it, or another man tries his luck
  }
  { // ---- oranges and bread. 0 strangers, 1 he sends an orange, 2 he comes himself, 3 she sits nearer, 4 an aunt sits between them, 5 the wedding, 6 the week after, 7 one stall. How far into that they are, in days, is `wed`: a cloth for the cart, lunch together, a week with her mother, an aunt to help, a child
    const a = s.love; a.days++; now.love = { stage: a.stage, cross: a.cross > 0, baby: a.stage === 7 && a.days > 288, days: a.days, wed: a.stage === 7 ? a.days : 0 }
    if (a.cross > 0) { a.cross--; if (!a.cross && r('mend') < .3) a.stage = Math.max(1, a.stage - 1) }
    else if (a.stage < 5 && a.stage > 1 && r('words') < .06) a.cross = 2 + Math.floor(r('how cross') * 5)
    else if (a.stage < 4 && fine && a.days > 2 && r('love') < [.3, .2, .2, .14][a.stage]) { a.stage++; a.days = 0 }
    else if (a.stage === 4 && a.days > 9 && fine && big && r('wed') < .3) { a.stage = 5; a.days = 0 }
    else if (a.stage === 5) { a.stage = 6; a.days = 0 } else if (a.stage === 6 && a.days > 4) { a.stage = 7; a.days = 0 }
  }
  { // ---- the lad. A good evening fills his purse, a bad one empties it, and he is as big as his purse
    const a = s.lad; a.days++; now.lad = { size: a.size, who: a.who, out: sky === 'dust' && r('stay home') < .6 }
    a.purse = Math.round((a.purse + (now.lad.out ? -.8 : lerp(-.9, 1.7, r('takings')) * crowd)) * 10) / 10 + 0
    const need = [6, 11, 18, 27][a.size]; if (need && a.purse > need) { a.size++; a.days = 0 } else if (a.size && a.purse < [0, 3, 7, 12, 18][a.size]) { a.size--; a.days = 0 } else if (a.purse < 0) a.purse = 0
    if (a.size && r('burn') < .03) stain(-9.3, 27.4, 'scorch')
    if (a.size === 4 && a.days > 24 && r('moves up') < .1) { a.size = 0; a.purse = 2; a.who++; a.days = 0 } // he goes in with the big stalls, and another lad takes the corner
  }
  { // ---- the water sellers. The old man tires; the boy who came to help takes the bells
    const a = s.water; a.days++; if (a.away > 0) a.away--; now.water = { stage: a.stage, ill: a.away > 0, out: a.stage === 'old' ? a.away === 0 : true }
    if (a.stage === 'old') { a.strength = Math.round((a.strength - .3 * r('tires')) * 10) / 10 + 0; if (a.strength < 4 && r('ill') < .3) { a.stage = 'both'; a.away = 3 + Math.floor(r('days ill') * 5); a.days = 0 } }
    else if (a.stage === 'both') { if (!a.away && r('ill again') < .09) { a.away = 2 + Math.floor(r('days ill') * 6); a.strength -= 1 } if (a.strength < 1 && !a.away) { a.stage = 'young'; a.days = 0 } }
    else if (a.days > 150 && r('new boy') < .02) { a.stage = 'old'; a.strength = 9; a.days = 0 }
  }
  { // ---- two cooks who cannot leave each other alone
    const a = s.feud; a.days++; if (a.gone > 0) { a.gone--; now.feud = { heat: 0, gone: a.by, peace: false }; if (!a.gone) a.heat = 0 } else {
      now.feud = { heat: a.heat, gone: -1, peace: false }
      if (a.heat >= 4) { if (r('peace2') < .55) { now.feud.peace = true; a.heat = 0 } else { a.gone = 3 + Math.floor(r('how long') * 5); a.by = r('who goes') < .5 ? 0 : 1 } } else if (r('feud') < (a.heat ? .3 : .12) * (crowd < .7 ? 1.5 : 1)) a.heat++; else if (a.heat && r('cools') < .16) a.heat--
    }
  }
  { const a = s.troupe; now.troupe = a.left ? 8 - a.left : 0; if (a.left) { a.left--; a.since = 0 } else if (++a.since > 38 && fine && s.love.stage !== 5 && r('troupe') < .08) a.left = 7 }
  s.dog = clamp(s.dog + (r('dog') < .5 ? 1 : 0), 0, 40); now.dog = s.dog // the yellow dog comes to trust the watchman
  // ---- a day's one-off chances
  now.spill = fine && r('spill') < .3 ? Math.round((17.9 + 3 * r('spill at')) * 100) / 100 : 0 // the hour an orange pyramid lets go
  now.balk = Math.floor(r('balk') * 40) // which of the day's donkeys will not move
  if (r('indigo') < .05) stain(-13.6, 46.4, 'dye'); if (r('oil') < .05) stain(6.5 + 6 * r('oil x'), 42 + 8 * r('oil y'), 'oil')
  now.marks = s.marks.map(m => ({ ...m, age: day - m.day }))
  return now
}
// How much later than in late October the sun goes down, in milliseconds. Lamps wait for it.
export function lateness(yearDay) { let h = 16; while (h < 21 && sun(yearDay, h, 31.6).elevation > -.8) h += 1 / 30; return (h - 17.6) * HOUR }
