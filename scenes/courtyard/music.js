// The music: a vibraphone with the windows open. Six short tunes, each an asking half (two bars) and a few answers (two bars),
// put together the way songs were then: a tune, the tune again, another one, the tune once more, and room in between.
export const title = 'Five Floors, Windows Open', lead = 'vibes'
export const level = .59, room = { seconds: 3, dark: .58 }

// ---------------------------------------------------------------- the tunes
// Written in F. A note is [beat, how many beats, pitch]; beats 0 to 4 are the first bar, 4 to 8 the second. `S` is a light, late
// off-beat. Every tune has the pairs of chords it can be asked over, and answers that hang in the air (half) or come home (close).
const S = .62, F4 = 65, G4 = 67, A4 = 69, Bb4 = 70, C5 = 72, D5 = 74, E5 = 76, F5 = 77
const TUNES = {
  floors: { // a leap of a fifth that comes down by steps
    ask: { over: [['I', 'vi'], ['vi', 'IV'], ['IV', 'ii']], notes: [[0, 1, A4], [1, 1 + S, E5], [2 + S, 1 - S, D5], [3, 1, C5], [4, 2.6, D5]] },
    half: [{ over: ['ii', 'Vs'], notes: [[0, 1, Bb4], [1, 1 + S, D5], [2 + S, 1 - S, C5], [3, 1, A4], [4, 3, G4]] }, { over: ['IV', 'iii'], notes: [[0, 1, D5], [1, 1 + S, F5], [2 + S, 1 - S, E5], [3, 1, D5], [4, 3, C5]] }],
    close: [{ over: ['Vs', 'I'], notes: [[0, 1 + S, D5], [1 + S, 1 - S, C5], [2, 1, Bb4], [3, 1, G4], [4, 3, A4]] }]
  },
  evening: { // up the stairs, a few of them in one stride, and down again
    ask: { over: [['IV', 'iii'], ['vi', 'I'], ['ii', 'V']], notes: [[1, 1, G4], [2, 1, A4], [3, 1, D5], [4, 2.6, E5]] },
    half: [{ over: ['ii', 'Vs'], notes: [[1, 1, D5], [2, 1, C5], [3, 1, A4], [4, 3, Bb4]] }],
    close: [{ over: ['Vs', 'I'], notes: [[1, 1, Bb4], [2, 1, A4], [3, 1, G4], [4, 3, F4]] }, { over: ['IV', 'I'], notes: [[1, 1, D5], [2, 2, C5], [4, 3, A4]] }]
  },
  skipping: { // the playful one
    ask: { over: [['I', 'IV'], ['vi', 'ii']], notes: [[0, S, C5], [S, 1 - S, A4], [1, 1.6, C5], [4, S, D5], [4 + S, 1 - S, C5], [5, 1, F5], [6, 1.6, D5]] },
    half: [{ over: ['ii', 'Vs'], notes: [[0, S, Bb4], [S, 1 - S, G4], [1, 1.6, Bb4], [4, S, C5], [4 + S, 1 - S, Bb4], [5, 1, D5], [6, 1.6, C5]] }],
    close: [{ over: ['Vs', 'I'], notes: [[0, S, Bb4], [S, 1 - S, G4], [1, 1.6, Bb4], [4, S, A4], [4 + S, 1 - S, G4], [5, 1, C5], [6, 1.6, A4]] }]
  },
  lamplight: { // the slow one
    ask: { over: [['vi', 'IV'], ['IV', 'I'], ['I', 'vi']], notes: [[0, 2, A4], [2, 1, G4], [3, 1, F4], [4, 3, A4]] },
    half: [{ over: ['ii', 'Vs'], notes: [[0, 2, Bb4], [2, 1, A4], [3, 1, G4], [4, 3, C5]] }],
    close: [{ over: ['IV', 'I'], notes: [[0, 2, D5], [2, 2, C5], [4, 3, A4]] }, { over: ['Vs', 'I'], notes: [[0, 2, C5], [2, 1, Bb4], [3, 1, G4], [4, 3, A4]] }]
  },
  washing: { // the same turn three times, a step lower each time
    ask: { over: [['ii', 'V']], notes: [[1, 1 + S, D5], [2 + S, 1 - S, E5], [3, 1, F5], [4, 1, E5], [5, 2, D5]] },
    half: [{ over: ['iii', 'vi'], notes: [[1, 1 + S, C5], [2 + S, 1 - S, D5], [3, 1, E5], [4, 1, D5], [5, 2, C5]] }],
    close: [{ over: ['Vs', 'I'], notes: [[1, 1 + S, Bb4], [2 + S, 1 - S, C5], [3, 1, D5], [4, 1, C5], [5, 2, A4]] }]
  },
  corner: { // a side step, as the light goes round the corner
    ask: { over: [['I', 'bVII']], notes: [[0, 1, A4], [1, 1, C5], [2, 1.6, A4], [4, 1, G4], [5, 1, Bb4], [6, 1.6, G4]] },
    half: [{ over: ['ii', 'Vs'], notes: [[0, 1, Bb4], [1, 1, D5], [2, 1.6, C5], [4, 3, G4]] }],
    close: [{ over: ['IV', 'I'], notes: [[0, 1, A4], [1, 1, C5], [2, 1, D5], [3, 1, C5], [4, 3, A4]] }]
  }
}
// ---------------------------------------------------------------- the chords
// The bass note, then the colours the piano may give it, all counted up from the key note.
const CHORDS = {
  I: [0, [4, 7, 11, 2], [4, 7, 9, 2]], ii: [2, [5, 9, 0, 4], [5, 9, 0, 7], [5, 9, 0]], iii: [4, [7, 11, 2, 4], [7, 11, 2]], IV: [5, [9, 0, 4, 7], [9, 0, 2, 7]],
  V: [7, [11, 5, 9, 4], [11, 5, 9, 2]], Vs: [7, [5, 9, 0, 2], [5, 9, 0, 7]], vi: [9, [0, 4, 7, 11], [0, 4, 7, 2]], bVII: [10, [2, 5, 9, 0], [2, 5, 7, 0]], iv: [5, [8, 0, 2]]
}
const REST = [['IV', 'iv'], ['I', 'bVII'], ['vi', 'Vs'], ['IV', 'I'], ['ii', 'I']]
const KEYS = { morning: [2, 0, 3], day: [0, 2, -2], evening: [0, -2, 3, -3], night: [-3, -2, 0] } // how far from F

// The piano's hand: of all the ways to lay the chord, the one that moves least, stays under the tune and rubs against nothing.
function hand(name, key, before, tune) {
  let best = null, least = Infinity
  for (const colours of CHORDS[name].slice(1)) {
    const lay = (i, held) => {
      if (i === colours.length) {
        const v = [...held].sort((a, b) => a - b); let cost = Math.abs(v.reduce((a, b) => a + b) / v.length - 58) * .6
        for (let k = 1; k < v.length; k++) { const gap = v[k] - v[k - 1]; if (gap < 2) cost += 60; else if (gap > 9) cost += 6 }
        if (v[1] - v[0] < 3) cost += 8; if (v.at(-1) - v[0] > 17) cost += 10
        for (let a = 0; a < v.length; a++) for (let b = a + 1; b < v.length; b++) if (v[b] - v[a] === 13) cost += 60
        for (const t of tune) for (const p of v) { const gap = Math.abs(t.pitch - p); if (gap === 1 || gap === 13) cost += 14 * Math.min(1.5, t.beats); else if (gap === 0) cost += 3; if (p > t.pitch - 3) cost += 4 }
        if (before) cost += v.reduce((a, p) => a + Math.min(...before.map(q => Math.abs(p - q))), 0) / v.length * 4 + (v.length < 4 ? 2 : 0)
        if (cost < least) { least = cost; best = v } return
      }
      for (let p = 50 + ((key + 65 + colours[i] - 50) % 12 + 12) % 12; p <= 66; p += 12) lay(i + 1, [...held, p])
    }
    lay(0, [])
  }
  return best
}
const low = (name, key) => 36 + ((CHORDS[name][0] + key + 65 - 36) % 12 + 12) % 12

// ---------------------------------------------------------------- the hour and the weather, by degrees
const bump = (h, points) => { for (let i = 1; i < points.length; i++) if (h <= points[i][0]) { const [a, x] = points[i - 1], [b, y] = points[i]; return x + (y - x) * (h - a) / (b - a) } return points.at(-1)[1] }
const wake = h => bump(h, [[0, .3], [2, .12], [4.5, .12], [7, .6], [10, .8], [15, .75], [18, .95], [20.5, 1], [22.5, .65], [24, .3]]) // 0: hardly anybody up. 1: supper time
const when = h => h < 5.5 || h >= 22.5 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'day' : 'evening'
const falling = f => (f.today?.spells ?? []).some(s => f.local.ms > s.from && f.local.ms < s.to) ? 1 : 0

export function phrase({ n, random, frame, hour, last }) {
  const awake = wake(hour) * (1 - .22 * falling(frame)), pick = (list, ...k) => list[Math.min(list.length - 1, Math.floor(list.length * random(...k, n)))]
  // Where we are: a song is a list of parts. When it runs out, the next one is made up, in another key, on another tune.
  let { song, at, key, hands, wait = [] } = last ?? {}
  if (!song || at >= song.length) {
    const up = awake > .35, names = Object.keys(TUNES).filter(t => up || !['skipping', 'corner'].includes(t)) // the playful ones are for when people are up
    const fresh = names.filter(t => !wait.slice(up ? -4 : -2).includes(t)), one = last ? pick(fresh, 'tune') : 'floors', two = pick(names.filter(t => t !== one && !wait.slice(up ? -2 : -1).includes(t)), 'other tune')
    if (key === undefined) key = last ? 0 : pick(KEYS[when(hour)].slice(0, 2), 'first key')
    wait = [...wait, one, two].slice(-4); at = 0
    const over = Math.floor(3 * random('chords', n)), rest = { rest: 1 }
    song = [{ tune: one, end: 'half', over }, { tune: one, end: 'close', over: over + (random('new chords', n) < .5 ? 1 : 0), again: 1 }, rest, { tune: two, end: 'half', over }, { tune: one, end: 'close', over: over + 1, again: 2 }, { rest: 1, leave: 1 }]
    // late at night there is more room in it: one part, then two, are left to the piano
    if (random('fewer', n) > awake * 1.5) song.splice(3, 1, rest); if (random('fewer still', n) > awake * 2.6) song.splice(1, 1)
    if (!last) song = [{ rest: 1, first: 1 }, ...song]
  }
  const part = song[at], beat = 1.14 + .16 * (1 - awake) + .03 * random('pace', n), notes = [], soft = .89 + .11 * awake
  const human = (k, by) => by * (random('hand', n, k) - .5)
  let bars, tune = []

  if (part.rest) {
    if (part.leave) { const next = pick(KEYS[when(hour)].filter(k => k !== key), 'key'); key = next; bars = ['ii', 'Vs'] } else bars = part.first ? ['IV', 'Vs'] : awake < .35 ? [...pick(REST, 'rest'), 'vi'] : pick(REST, 'rest')
  } else {
    const t = TUNES[part.tune], ask = t.ask, answer = pick(t[part.end], 'answer'), sing = random('who asks', n), reply = random('who answers', n)
    bars = [...ask.over[part.over % ask.over.length], ...answer.over]; if (part.end === 'close') bars.push(part.again === 2 ? 'vi' : pick(['IV', 'vi', 'bVII'], 'after')) // home, and a bar to look out of the window
    const thin = part.again === 2 ? random('thin', n) < .55 : random('thin', n) > .35 + awake * .75
    const say = (list, from, voice, k0) => list.forEach(([b, beats, pitch], i) => {
      if (thin && beats < .5) return // the passing notes are left out
      const more = thin && list[i + 1]?.[1] < .5 ? list[i + 1][1] : 0
      tune.push({ b: from + b, beats: beats + more, pitch: pitch + key, voice, end: i === list.length - 1, k: k0 + i })
    })
    say(ask.notes, 0, part.again === 1 && sing < .4 ? 'song' : 'vibes', 0)
    say(answer.notes, 8, tune[0].voice === 'vibes' && part.end === 'half' && reply < .3 ? 'song' : 'vibes', 20)
    // sometimes a long note turns once, up a step and back
    const long = tune.filter(x => x.end && x.beats >= 2.6), turn = long.length && random('turn', n) < (part.again ? .45 : .15) ? long[Math.floor(long.length * random('which', n))] : null
    if (turn) { const scale = [0, 2, 4, 5, 7, 9, 11], up = [1, 2].map(s => turn.pitch + s).find(p => scale.includes(((p - 65 - key) % 12 + 12) % 12)); if (up) { const rest = turn.beats - 1.62; turn.beats = 1.62; tune.push({ b: turn.b + 1.62, beats: .38, pitch: up, voice: turn.voice, k: 40 }, { b: turn.b + 2, beats: rest - .1, pitch: turn.pitch, voice: turn.voice, end: true, k: 41, less: .8 }) } }
    tune.sort((a, b) => a.b - b.b)
  }
  // ---- the piano, the bass and the air under them
  const span = bars.length * 4, time = b => b * beat + .03
  bars.forEach((name, i) => {
    const from = i * 4, to = from + 4, over = tune.filter(x => x.b < to && x.b + x.beats > from + .3)
    hands = hand(name, key, hands, over); const quiet = i ? 1 : .88
    hands.forEach((pitch, k) => notes.push({ voice: 'keys', at: time(from) + .04 * k + .012 * random('roll', n, i, k), pitch, seconds: (to - from) * beat + .1 - .04 * k, loud: (.33 + .035 * k + human(100 + i * 9 + k, .07)) * soft * quiet }))
    const root = low(name, key); notes.push({ voice: 'bass', at: time(from) + .012 * random('bass', n, i), pitch: root, seconds: Math.min(to - from, 3.6) * beat * .92, loud: (.42 + human(200 + i, .06)) * soft })
    const guide = [hands[0], hands.at(-2)]; for (const p of guide) notes.push({ voice: 'air', at: time(from), pitch: p, seconds: (to - from) * beat - .1, loud: .4 * soft })
    // a second, lighter touch with two fingers where the tune is holding still
    const busy = b => tune.some(x => Math.abs(x.b - b) < .45), late = from + 2 + S; if (random('touch', n, i) < .1 + .3 * awake && !busy(late)) hands.slice(-2).forEach((pitch, k) => notes.push({ voice: 'keys', at: time(late) + .015 * k, pitch, seconds: (to - late) * beat - .15, loud: (.2 + human(300 + i, .05)) * soft }))
  })
  // ---- the tune: it comes in softly, louder as it rises, softer as it leaves, never quite on the dot
  const top = Math.max(...tune.map(x => x.pitch), 0), bottom = Math.min(...tune.map(x => x.pitch), 99)
  tune.forEach((x, i) => {
    const next = tune[i + 1], rise = (x.pitch - bottom) / Math.max(1, top - bottom), at = Math.max(.01, time(x.b) + human(x.k, .03) + (x.end ? .05 : 0)), gap = next ? time(next.b) - at : 99
    const seconds = Math.min(x.beats * beat * (x.end ? 1.12 : 1.02), gap + .08), loud = (.42 + .1 * rise + human(x.k + 50, .05)) * soft * (x.beats < .5 ? .78 : x.k % 20 === 0 ? .8 : 1) * (x.less ?? 1) * (part.again === 2 ? .92 : 1)
    notes.push({ voice: x.voice, at, pitch: x.pitch, seconds, loud })
    if (x.end && x.beats > 1.5 && random('under', n, x.k) < .3) { const p = hands && [...CHORDS[bars[Math.floor(x.b / 4)]][1]].map(c => { let q = x.pitch - (((x.pitch - 65 - key - c) % 12 + 12) % 12); if (x.pitch - q < 3) q -= 12; return q }).filter(q => x.pitch - q >= 3 && x.pitch - q <= 9).sort((a, b) => b - a)[0]; if (p) notes.push({ voice: 'under', at: at + .03, pitch: p, seconds: seconds * .95, loud: loud * .5 }) }
  })
  return { seconds: span * beat, notes: notes.map(x => ({ ...x, loud: Math.max(.02, Math.min(1, x.loud)) })), song, at: at + 1, key, hands, wait, bars, theme: part.tune ?? 'rest' }
}

// ---------------------------------------------------------------- the instruments
// Struck things are worked out once, a sample every six semitones, and played back a little faster or slower: each partial
// [times the note, how strong, how long it rings] dies at its own pace, the high ones first.
const LONG = 9, METAL = [[1, .6, 2.7], [1.0011, .4, 2.3], [3.99, .17, .6], [9.9, .024, .07]], REED = [[1, .5, 6], [1.0008, .36, 5], [2, .3, 2.6], [3, .16, 1.4], [4, .07, .8], [5, .025, .5], [7.03, .035, .12]]
const FELT = [[1, .5, 6], [1.0008, .36, 5], [2, .26, 2.4], [3, .1, 1.2], [4, .025, .7]] // the same piano under the tune, with the lid down
function strike(ac, hz, partials, fans = 0) {
  const rate = ac.sampleRate, n = Math.floor(rate * LONG), buffer = ac.createBuffer(1, n, rate), data = buffer.getChannelData(0), scale = Math.min(1.25, (330 / hz) ** .4)
  for (const [times, strong, rings] of partials) {
    const w = 2 * Math.PI * hz * times / rate, fall = Math.exp(-1 / (rate * rings * scale)), last = Math.min(n, Math.floor(rate * rings * scale * 9)); if (hz * times > 7000) continue
    const c = 2 * Math.cos(w) * fall, d = -fall * fall; let a = 0, b = strong * Math.sin(w) * fall // a dying sine, two multiplications a sample
    for (let i = 1; i < last; i++) { data[i] += b; const next = c * b + d * a; a = b; b = next }
  }
  if (fans) for (let i = 0; i < n; i++) { const t = i / rate; data[i] *= 1 + fans * Math.min(1, t / 1.3) * Math.sin(21.4 * t) } // the fans that turn slowly under the bars
  for (let i = 0, end = rate * 3; i < end; i++) data[n - 1 - i] *= i / end
  return buffer
}
const set = (ac, pitches, partials, fans) => pitches.map(pitch => { const hz = 440 * 2 ** ((pitch - 69) / 12); return { hz, buffer: strike(ac, hz, partials, fans) } })
const wave = (ac, strengths) => ac.createPeriodicWave(new Float32Array(strengths.length + 1), Float32Array.from([0, ...strengths]), { disableNormalization: true })
export const prepare = ac => ({ metal: set(ac, [56, 62, 68, 74, 80], METAL, .1), reed: set(ac, [65, 71, 77], REED), felt: set(ac, [53, 59, 65], FELT), round: wave(ac, [.46, .26, .07]), breath: wave(ac, [1, .16, .1, .03]) })
function struck(ac, out, list, { when, hz, seconds, peak, rise, damp, bright }) {
  const near = list.reduce((a, b) => Math.abs(Math.log(b.hz / hz)) < Math.abs(Math.log(a.hz / hz)) ? b : a), s = ac.createBufferSource(), g = ac.createGain(), end = when + Math.max(rise * 3, seconds)
  s.buffer = near.buffer; s.playbackRate.value = hz / near.hz; if (bright) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = bright; s.connect(f).connect(g) } else s.connect(g)
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak, when + rise); g.gain.setValueAtTime(peak, end); g.gain.setTargetAtTime(0, end, damp)
  g.connect(out); s.start(when); s.stop(end + damp * 8)
}
// Aluminium bars and soft mallets.
const vibes = ({ ac, to, kit, when, hz, seconds, loud }) => struck(ac, to, kit.metal, { when, hz, seconds, peak: loud * .6, rise: .009, damp: .3, bright: 1100 + 3200 * loud })
// An electric piano, touched gently: the harder, the brighter. Under the tune it only breathes in.
const piano = ({ ac, to, kit, when, hz, seconds, loud }) => struck(ac, to, kit.reed, { when, hz, seconds, peak: loud * .6, rise: .014, damp: .26, bright: 600 + 2800 * loud })
const chords = ({ ac, to, kit, when, hz, seconds, loud }) => struck(ac, to, kit.felt, { when, hz, seconds, peak: loud * .6, rise: .09, damp: .5 })
function bass({ ac, to, kit, when, hz, seconds, loud }) {
  const o = ac.createOscillator(), g = ac.createGain(), end = when + seconds; o.setPeriodicWave(kit.round); o.frequency.value = hz
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(loud, when + .09); g.gain.setTargetAtTime(0, when + .09, 4); g.gain.setTargetAtTime(0, end, .28); o.connect(g).connect(to); o.start(when); o.stop(end + 2.2)
}
// Something held under it all, so soft that it is only missed when it stops.
function air({ ac, to, kit, when, hz, seconds, loud }) {
  const o = ac.createOscillator(), g = ac.createGain(), end = when + seconds; o.setPeriodicWave(kit.breath); o.frequency.value = hz; o.detune.setValueAtTime(-4, when); o.detune.linearRampToValueAtTime(4, end)
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(loud * .15, when + Math.min(1.7, seconds * .4)); g.gain.setValueAtTime(loud * .15, end); g.gain.setTargetAtTime(0, end, .7); o.connect(g).connect(to); o.start(when); o.stop(end + 5)
}
export const voices = {
  vibes: { pan: .16, room: .42, level: .96, play: vibes }, under: { pan: .22, room: .5, level: .8, play: vibes },
  song: { pan: -.18, room: .4, level: .86, play: piano }, keys: { pan: -.12, room: .34, level: .46, play: chords },
  bass: { pan: 0, room: .08, level: .55, play: bass }, air: { pan: .05, room: .5, level: 1.4, play: air }
}
