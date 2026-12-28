// The slow story. Runs once a day, in order: who has met, who has quarrelled, who is away, and what has changed in the place for good.
const start = () => ({ sailor: 0, sweet: 0, ship: 0, booth: 'warm', spell: 0, date: 1, abel: 0, till: 0, marks: { board: 0, photo: 0, stool: 0, coat: 0, tube: 0 } })
const LATE = ['oldman', 'nightman', 'nightman2', 'nurse', 'telephone', 'conductor', 'boothwoman', 'boothman', 'sailor', 'musician', 'policeman', 'lunchpail', 'smoker', 'coupleman']
const cold = yearDay => yearDay < 112 || yearDay > 284

function step(state, day, { random: r, local }) {
  const wd = local.weekday, away = [], m = state.marks
  // Jimmy, a stranger off a ship, and Maureen from the telephone exchange. Nothing happens unless they are both there.
  if (state.sailor === 0 && day > 5 && r('ashore') < .3) state.sailor = 1
  else if (state.sailor === 8) state.sailor = 9
  else if (state.sailor > 0 && state.sailor < 9) { const both = wd !== 0 && wd !== 6 && (wd === 5 || state.sailor > 3 || r('leave') < .3); if (both && r('talk') < .75) state.sweet++; state.sailor = state.sweet > 9 ? 4 : state.sweet > 3 ? 2 : 1; if (state.sailor === 4 && r('orders') < .035) { state.sailor = 8; /* his last night ashore: Dot will not take his money */ state.ship = 14 + Math.floor(r('voyage') * 20) } }
  else if (state.sailor === 9 && --state.ship <= 0) state.sailor = 4
  // Vera and Frank in the booth: warm, then cold, then one of them alone, then not
  if (--state.spell <= 0) { const x = r('spell'), was = state.booth; state.booth = was === 'warm' ? (x < .5 ? 'cold' : 'warm') : was === 'cold' ? (x < .45 ? 'apart' : 'warm') : x < .7 ? 'warm' : 'apart'; state.spell = 5 + Math.floor(r('how long') * 11) }
  // Arthur and Louise, who began by not knowing where to look. Each supper counts
  if ((wd === 2 || wd === 4 || wd === 6) && state.date > 0 && r('supper') < .8) state.date++
  // Mr. Abel is not strong. When he is ill his stool is left empty
  if (state.abel > 0) { state.abel--; away.push('oldman') } else if (r('cough') < .022) { state.abel = 4 + Math.floor(r('bed') * 6); away.push('oldman') }
  // Dot's money, and what she does with it
  state.till += 1 + (wd === 5 || wd === 6 ? 1 : 0) + r('takings'); if (!m.stool && state.till > 40 && r('mend') < .1) m.stool = day; if (!m.photo && day > 12 && r('photograph') < .07) m.photo = day; if (!m.coat && day > 3 && r('forgot') < .08) m.coat = day; if (state.till > 70 + 90 * m.board && r('prices') < .12) m.board++
  // the night ahead: most are quiet. Fridays and Saturdays, and now and then for no reason, everyone turns up
  const good = wd === 5 || wd === 6 || r('good') < .16, on = (id, p) => r('late', id) < p, late = new Set(), work = wd > 0
  if (good) LATE.forEach(id => { if (!(id === 'sailor' && state.sailor === 9) && !(id === 'oldman' && state.abel)) late.add(id) }); if (good && state.booth === 'apart' && wd !== 6 && wd !== 5) { late.delete('boothman'); late.delete('boothwoman') }
  if (!good) { if (on('oldman', .8) && !state.abel) late.add('oldman'); if (work && on('yard', .7)) { late.add('nightman'); late.add('nightman2') } if (on('break', .5)) { late.add('nurse'); late.add('telephone') } if (on('con', .55)) late.add('conductor'); if (on('horn', .5) && wd !== 1) late.add('musician'); if (on('beat', .7)) late.add('policeman'); if (wd !== 6) late.add('lunchpail'); if (on('ray', .5)) late.add('smoker') }
  const kind = state.sailor === 8 ? 'sailor' : r('on the house') < .3 ? ['nurse', 'sweeper', 'lunchpail', 'student', 'musician', 'postman', 'oldman'][Math.floor(r('whose') * 7)] : null
  const sill = good ? ['upstairswoman', 'upstairsman'] : on('sill', .5) ? ['upstairswoman'] : on('sill2', .5) ? ['upstairsman'] : [], dot = []
  if (!(wd === 1 && r('lie in') < .6)) dot.push([1.1 + 1.3 * r('dot up'), 6.2 + 1.6 * r('dot off')]); dot.push([12.7 + 1.4 * r('dot back'), good ? 24.62 : 20.4 + 1.9 * r('dot bed')])
  return { wd, cold: cold(local.yearDay), warm: local.yearDay > 130 && local.yearDay < 262, good, late: [...late], sill, dot, away, treat: kind, story: { sailor: state.sailor, booth: state.booth, date: state.date, sweet: state.sweet }, marks: { ...m } }
}
export const days = { revision: '2', initial: start, step, eve: { wd: 0, cold: true, good: false, late: ['oldman', 'lunchpail'], sill: [], dot: [[12.7, 21]], away: [], story: { sailor: 0, booth: 'warm', date: 0 }, marks: {} } }
