// The weather. forecast() is asked once a day, by story.js, and its answer is kept in the day's record; everything else here only
// reads that record, so that any moment can be worked out by itself. Hours are the clock's (25 is one in the morning).
import { HOUR, MINUTE } from '../../engine/living-timeline.js'
import { dice } from '../../jam/people.js'
const clamp = v => Math.min(1, Math.max(0, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v) }

// The chance of each on a day, month by month from January. Change these to make the painting wetter or drier.
//                 J    F    M    A    M    J    J    A    S    O    N    D
const CHANCE = {
  thunder:       [  0,   0,   0, .02, .06, .12, .17, .16, .08,   0,   0,   0], // hot, sudden, over in half an hour
  shower:        [  0, .02, .08, .20, .16, .11, .11, .11, .14, .12, .06, .01],
  rain:          [.05, .06, .12, .11, .09, .06, .05, .06, .11, .16, .18, .08], // half a day of it
  drizzle:       [.06, .06, .10, .07, .05, .03, .02, .02, .06, .12, .15, .08],
  snow:          [.22, .22, .08,   0,   0,   0,   0,   0,   0,   0, .03, .17]
}
const LONG = { thunder: [.45, .5], shower: [.2, .45], rain: [2.5, 3.5], drizzle: [2, 3], snow: [2.5, 5] }, HARD = { thunder: 1, shower: .62, rain: .5, drizzle: .26, snow: .6 }
export const STEADY = new Set(['rain', 'drizzle', 'snow'])

// was: how much snow was lying last night, in centimetres.
export function forecast({ month, yearDay, day, random, fair, was = 0 }) {
  const spells = [], temp = 11.5 + 12.5 * Math.sin((yearDay - 111) / 365 * 6.2832) + 7 * (random('how warm') - .5), hot = temp > 25.2
  if (!fair) for (const kind in CHANCE) if (random('weather', kind) < CHANCE[kind][month - 1] * (kind === 'thunder' ? hot ? 1.5 : .6 : 1) && !spells.length && (kind !== 'snow' || temp < 3.5)) {
    const late = random('when', kind), from = kind === 'thunder' ? 15.6 + 5.2 * late : kind === 'shower' ? late < .3 ? 8 + 20 * late : 14.5 + 9.4 * (late - .3) : 6 + 14 * late, long = LONG[kind][0] + LONG[kind][1] * random('how long', kind)
    spells.push({ kind, from, to: Math.min(from + long, 27.6), hard: HARD[kind] * (.85 + .3 * random('how hard', kind)) })
    if (kind === 'shower' && random('and again') < .4) { const f = from + long + .7 + 1.2 * random('again'); if (f < 23) spells.push({ kind, from: f, to: f + .15 + .25 * random('again for'), hard: .5 }) }
  }
  const sky = ['morning', 'afternoon', 'evening'].map((part, i) => random('sky over the yard', part) < [.24, .22, .16][i] ? .25 + .45 * random('how grey', part) : 0)
  const fell = spells.filter(s => s.kind === 'snow').reduce((n, s) => n + (s.to - s.from) * 2.2 * s.hard, 0), snow = Math.max(0, was + fell - (temp > 2 ? temp * 1.1 : .5)), wind = .5 + .5 * random('wind') + (spells.length ? .25 : 0)
  return { sky, spells, temp, hot, wind, snow: was < .4 ? 0 : was, after: snow < .4 ? 0 : snow }
}

// ---- reading it. `now` is the day's record and ms is since four in the morning.
const spell = (now, ms) => now.spells.find(s => ms >= s.from && ms < s.to)
export const wetAt = (now, ms, before = 0, after = 0) => now.spells.some(s => ms > s.from - before && ms < s.to + after)
// How far open an umbrella is that somebody is walking along under.
export const brollies = (now, ms) => now.spells.reduce((k, s) => Math.max(k, Math.min(1, (ms - s.from) / 900, (s.to + 20e3 - ms) / 900)), 0)
// How hard it is coming down. It begins with a few drops and goes off in a drizzle.
export function falling(now, ms) { const s = spell(now, ms); return s ? { kind: s.kind, k: s.hard * smooth(0, s.kind === 'thunder' ? 50e3 : 150e3, ms - s.from) * smooth(0, 200e3, s.to - ms) } : null }
// How grey it is: three looks at the sky a day, slow changes between them, and the cloud that comes with rain.
export function cloudAt(frame, ms = frame.local.ms) {
  const now = frame.today, h = ms / HOUR, s = now.sky, y = frame.yesterday?.sky[2] ?? 0, k = (a, b, from, to) => a + (b - a) * smooth(from, to, h)
  let cloud = h < 6 ? k(y, s[0], 0, 5) : h < 12 ? k(s[0], s[1], 7, 11) : k(s[1], s[2], 12.5, 15), storm = 0
  for (const w of now.spells) { const quick = w.kind === 'thunder' || w.kind === 'shower', a = smooth(w.from - (quick ? 26 : 90) * MINUTE, w.from, ms) * (1 - smooth(w.to - (quick ? 6 : 20) * MINUTE, w.to + (quick ? 24 : 70) * MINUTE, ms)); cloud = Math.max(cloud, a * (w.kind === 'shower' ? .85 : 1)); if (w.kind === 'thunder') storm = Math.max(storm, a) }
  return { cloud, storm }
}
// How wet the ground is, and the glass in front of us. Both dry off slowly.
export function wetness(now, ms) { let ground = 0, glass = 0; for (const w of now.spells) { if (w.kind === 'snow' || ms < w.from) continue; const up = smooth(20e3, 260e3, ms - w.from); ground = Math.max(ground, up * (.55 + .45 * Math.min(1, w.hard * 1.5)) * (1 - smooth(8 * MINUTE, (now.temp > 18 ? 80 : 170) * MINUTE, ms - w.to))); glass = Math.max(glass, smooth(5e3, 150e3, ms - w.from) * Math.min(1, .35 + w.hard) * (1 - smooth(2 * MINUTE, 26 * MINUTE, ms - w.to))) } return { ground, glass } }
// How deep the snow is, now, in centimetres: what lay at four, what has come down since, less what has melted.
export const lying = (now, ms) => { let n = now.snow || 0; for (const s of now.spells) if (s.kind === 'snow') n += Math.max(0, Math.min(ms, s.to) - s.from) / HOUR * 2.2 * s.hard; return n ? Math.max(0, n - (now.temp > 2 ? now.temp * 1.1 : .5) * ms / 864e5) : 0 }
// The path that Stan digs through the snow, at one moment of a day. clean: how clear it is (new snow fills it in again, three
// centimetres to the lot); front: how far along he has got, while he is at it. `start` is how clean it was at four in the morning.
export function path(start, spells, digs, ms) {
  let clean = start
  for (const e of [...spells.filter(s => s.kind === 'snow'), ...digs].sort((p, q) => p.from - q.from)) { if (ms <= e.from) break; if (e.kind) clean = Math.max(0, clean - (Math.min(ms, e.to) - e.from) / HOUR * 2.2 * e.hard / 3); else if (ms < e.to) return { clean, front: (ms - e.from) / (e.to - e.from) }; else clean = 1 }
  return { clean, front: 0 }
}
// Lightning, 0 to 1: at most two soft flickers at a time, and a long wait between.
export function flash(now, ms) {
  const s = spell(now, ms); if (s?.kind !== 'thunder') return 0; const every = 62e3, n = Math.floor((ms - s.from) / every), r = dice(now.dice + ' bolt ' + n), t = ms - s.from - n * every - (6 + 44 * r('at')) * 1000
  if (t < 0 || t > 900 || s.to - ms < 200e3) return 0; const far = .45 + .55 * r('how near'); return far * (t < 110 ? 1 : t < 230 ? .25 : t < 330 ? .8 : .8 * (1 - (t - 330) / 570))
}
