// The diner's music: a soft piano that has all night, a round bass, and now and then a low horn for a line or two.
// Everything is written here in E flat and moved to other keys as it goes. A bar has four beats, and a beat lasts a second or a little more.
export const title = 'Stay as Long as You Like', lead = 'piano'
export const level = 1.04, room = { seconds: 2.5, dark: .72 }

// ---- What is played

// Chords: the bass, then four notes close together below middle C. Each is a step or less from its neighbours.
const CHORDS = {
  I: [39, 50, 53, 55, 58], I6: [39, 48, 53, 55, 58], Ig: [43, 51, 53, 55, 58], vi: [36, 51, 53, 55, 58], IV: [44, 51, 55, 58, 60],
  ii: [41, 51, 56, 58, 60], iii: [43, 50, 53, 58, 60], Vs: [34, 51, 53, 56, 60], V: [34, 50, 53, 56, 60], VII: [37, 51, 53, 56, 60]
}
// Tunes: four bars that ask and four that answer. [beat, pitch, beats, 1 for the notes that stay when it is played with half as many]. Under each, the chords that go with it, a bar apiece.
const D4 = 62, Eb = 63, F = 65, G = 67, Ab = 68, Bb = 70, C = 72, D = 74, E5 = 75, F5 = 77
const TUNES = {
  // Three steps up to a held note; again, a little higher; then the leap, and all the way down.
  refill: {
    ask: { notes: [[1, F, 1], [2, G, 1], [3, Bb, 1, 1], [4, G, 3, 1], [9, F, 1], [10, G, 1], [11, C, 1, 1], [12, Bb, 4, 1]], under: [['I', 'vi', 'IV', 'Vs'], ['vi', 'IV', 'ii', 'Vs']] },
    open: { notes: [[1, F, 1], [2, G, 1], [3, D, 1, 1], [4, C, 2, 1], [6, Bb, 2], [8, Ab, 2, 1], [10, G, 2], [12, F, 4, 1]], under: [['iii', 'IV', 'ii', 'Vs']] },
    shut: { notes: [[1, F, 1], [2, G, 1], [3, D, 1, 1], [4, C, 2, 1], [6, Bb, 2], [8, Ab, 1, 1], [9, G, 1], [10, F, 2], [12, Eb, 4, 1]], under: [['iii', 'IV', 'Vs', 'I6'], ['iii', 'IV', 'Vs', 'vi']] }
  },
  // Falling thirds, each pair a step below the last. The first answer turns and climbs; only the second goes all the way home.
  stairs: {
    ask: { notes: [[1, E5, 1, 1], [2, C, 2], [5, D, 1, 1], [6, Bb, 2], [9, C, 1, 1], [10, Ab, 1], [11, G, 1], [12, F, 4, 1]], under: [['IV', 'iii', 'ii', 'Vs']] },
    open: { notes: [[1, Bb, 1, 1], [2, G, 2], [5, Ab, 1, 1], [6, F, 2], [9, F, 1], [10, G, 1], [11, Ab, 1, 1], [12, Bb, 4, 1]], under: [['Ig', 'ii', 'Vs', 'I']] },
    shut: { notes: [[1, Bb, 1, 1], [2, G, 2], [5, Ab, 1, 1], [6, F, 2], [9, G, 1, 1], [10, F, 1], [11, D4, 1], [12, Eb, 4, 1]], under: [['Ig', 'ii', 'V', 'I6']] }
  },
  // Long notes that lean on short ones.
  window: {
    ask: { notes: [[0, C, 3, 1], [3, Bb, 1], [4, D, 3, 1], [7, C, 1], [8, Bb, 2, 1], [10, Ab, 2], [12, G, 4, 1]], under: [['IV', 'iii', 'ii', 'I'], ['vi', 'iii', 'ii', 'I']] },
    open: { notes: [[0, C, 3, 1], [3, Bb, 1], [4, F5, 3, 1], [7, D, 1], [8, C, 2, 1], [10, Bb, 2], [12, F, 4, 1]], under: [['IV', 'iii', 'ii', 'Vs']] },
    shut: { notes: [[0, C, 3, 1], [3, Bb, 1], [4, F5, 3, 1], [7, D, 1], [8, C, 2, 1], [10, Bb, 1], [11, F, 1], [12, G, 4, 1]], under: [['IV', 'iii', 'Vs', 'I6']] }
  },
  // The small hours: hardly anything.
  late: {
    ask: { notes: [[1, Bb, 3, 1], [4, C, 3, 1], [7, Ab, 1], [8, G, 4, 1], [13, F, 1], [14, Eb, 2, 1]], under: [['I', 'VII', 'IV', 'I6'], ['vi', 'ii', 'iii', 'vi']] },
    open: { notes: [[1, Bb, 3, 1], [4, C, 2], [6, E5, 2, 1], [8, D, 2, 1], [10, C, 2], [12, Bb, 4, 1]], under: [['Ig', 'IV', 'V', 'vi']] },
    shut: { notes: [[1, Bb, 3, 1], [4, C, 2], [6, E5, 2, 1], [8, D, 2, 1], [10, C, 2], [12, Bb, 4, 1]], under: [['Ig', 'IV', 'V', 'I']] }
  }
}
// The horn's own line, low, a long note and a short one.
const HORN = {
  ask: { notes: [[0, 60, 3], [3, 63, 1], [4, 62, 4], [8, 58, 3], [11, 62, 1], [12, 60, 4]], under: [['IV', 'iii', 'Ig', 'ii']] },
  shut: { notes: [[0, 60, 3], [3, 65, 1], [4, 63, 4], [8, 60, 2], [10, 58, 6]], under: [['IV', 'Ig', 'ii', 'Vs']] }
}
const KEYS = [-3, -2, 0, 2] // C, D flat, E flat and F
const ease = u => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v) }, rubs = (a, b) => [1, 13].includes(Math.abs(a - b))

// What comes next: a tune asked and answered, a breath, the same again a little changed, and a rest; or a short one; or the horn, and the piano's reply. The last bar of a rest leads into the key that follows.
function verse(pick, late, thin, was) {
  const names = Object.keys(TUNES).filter(t => !was.tunes.includes(t)), weigh = names.map(t => t === 'late' ? .6 + 1.2 * late : 1), sum = weigh.reduce((a, b) => a + b, 0)
  let u = pick('tune') * sum, k = 0; while (k < names.length - 1 && (u -= weigh[k]) > 0) k++
  const tune = names[k], horn = was.sinceHorn > 1 && pick('horn') < .55, few = pick('few') < .12 + .5 * late + .3 * thin, ways = ['plain', 'pair', 'pair', 'few']
  const [, first] = TUNES[tune][horn ? 'shut' : 'ask'].notes.find(v => !few || v[3]), reach = v => Math.abs(first + v - (was.end ?? 68)) <= 12, near = KEYS.filter(v => v !== was.key && reach(v) && !(late > .6 && v > 0))
  const key = near.length && (pick('move') < .5 || !reach(was.key)) ? near[Math.floor(pick('key') * near.length)] : was.key
  const rest = { rest: 2 + (pick('rest') < .25 + .5 * late + .3 * thin ? 1 : 0), echo: pick('echo') < .5 }
  const list = horn ? [{ horn: 'ask' }, { horn: 'shut' }, { tune, part: 'shut', way: few ? 'few' : 'plain' }]
    : pick('short') < .25 + .35 * late ? [{ tune, part: 'ask', way: few ? 'few' : 'plain' }, { tune, part: 'shut', way: few ? 'few' : 'plain' }]
      : [{ tune, part: 'ask', way: few ? 'few' : 'plain' }, { tune, part: 'open', way: few ? 'few' : 'plain' }, { rest: 2, echo: pick('echo2') < .6 }, { tune, part: 'ask', way: few ? 'plain' : ways[Math.floor(pick('way') * 4)], other: true }, { tune, part: 'shut', way: few ? 'few' : ways[Math.floor(pick('way2') * 3)], horn: pick('under') < .45 }]
  return { list: [...list, rest].map(v => ({ ...v, key })), key, tunes: [tune, was.tunes[0]], sinceHorn: horn ? 0 : was.sinceHorn + 1 }
}

export function phrase({ n, random, frame, hour, last }) {
  const pick = (...k) => random(...k, n), some = (...k) => pick(...k) * 2 - 1, { rain = 0, snow = 0 } = frame.signals ?? {}
  const late = hour >= 12 ? ease((hour - 19.5) / 5) : ease((8 - hour) / 3.5), thin = Math.max(rain, .8 * snow), beat = 1.03 + .13 * late + .04 * thin, soft = 1 - .04 * thin
  let now = last?.now ?? { key: late > .6 ? -2 : 0, tunes: [], sinceHorn: 1, end: 68 }, todo = last?.todo ?? []; const fresh = !todo.length
  if (fresh) { now = verse(pick, late, thin, now); todo = now.list }
  const [part, ...later] = todo, key = part.key, notes = [], bars = part.rest ?? 4
  // Time: it leans forward and back within each four bars, and slows a little into the last one.
  const T = b => beat * (b - .04 * bars * Math.sin(Math.PI * b / bars / 2) + .018 * Math.max(0, b - bars * 4 + 4) ** 2), long = (a, b) => T(a + b) - T(a), put = (voice, at, pitch, seconds, loud, more) => notes.push({ voice, at: Math.max(0, at), pitch, seconds, loud: Math.min(1, loud * soft), ...more })
  const score = part.horn && !part.tune ? HORN[part.horn] : part.tune && TUNES[part.tune][part.part], calls = score ? score.under[part.other ? score.under.length - 1 : Math.floor(pick('under') * score.under.length)] : null
  const ahead = later.length ? null : verse((...k) => random(...k, n + 1), late, thin, { ...now, end: last?.end ?? now.end })
  const chords = Array.from({ length: bars }, (_, i) => { const to = ahead && i === bars - 1 ? ahead.key : key; return (part.rest ? CHORDS[i === bars - 1 ? 'Vs' : i ? (pick('turn') < .5 ? 'VII' : 'ii') : 'IV'] : CHORDS[calls[i]]).map(p => p + to) })

  // The tune
  let line = (score?.notes ?? []).map(([at, pitch, beats, bone]) => ({ at, pitch: pitch + key, beats, bone })); if (part.way === 'few') { line = line.filter(v => v.bone); line.forEach((v, i) => { v.beats = Math.min(4, (line[i + 1]?.at ?? 16) - v.at) }) }
  if (part.rest && part.echo && last?.tail) line = last.tail.map((p, i) => ({ at: 1 + i, pitch: p, beats: i === last.tail.length - 1 ? 2 : 1 })).filter(v => !chords[Math.floor(v.at / 4)].some(c => rubs(c, v.pitch))) // the end of the last line once more, from further away
  const top = Math.max(...line.map(v => v.pitch)), sung = part.horn && !part.tune
  line.forEach(({ at, pitch, beats, bone }, i) => {
    const swell = 1 - .035 * (top - pitch) + .05 * some('loud', i), s = long(at, beats)
    if (sung) return put('horn', T(at) + .03 + .03 * pick('when', i), pitch, s + .06, .5 * swell)
    const when = T(at) + .025 + .03 * pick('when', i), loud = ((part.rest ? .32 : at % 4 ? .49 : .45) - .04 * late) * swell
    put('piano', when, pitch, s * .99, loud)
    if (part.way === 'pair' && bone && i) { const own = chords[Math.floor(at / 4)], under = [8, 9, 4, 3, 5, 7].map(d => pitch - d).find(p => own.some(c => (c - p) % 12 === 0) && !own.some(c => rubs(c, p)) && p > 58 + key); if (under) put('keys', when + .02, under, s * .97, loud * .62) } // a second voice joins it after the first note, a sixth or a third below
  })

  // The hands under it, and the bass
  const touch = sung ? 'rolled' : pick('touch') < .22 * (1 - late) * (1 - thin) ? 'open' : pick('touch') < .68 ? 'split' : 'rolled'
  chords.forEach(([low, ...hand], i) => {
    const at = T(i * 4), s = long(i * 4, 4), less = late > .5 && pick('less', i) < .5 || sung ? hand.slice(1) : hand, lands = line.some(v => v.at === i * 4) // where the tune comes down on the bar line, the hand gives way: softer, and rolled in behind it
    const slow = .035 + .04 * pick('roll', i) + .06 * late + (lands ? .03 : 0)
    const held = !line.some(v => v.at > i * 4 + 1 && v.at < i * 4 + 4) // the hands stir while the tune holds still, and keep still while it moves
    less.forEach((p, k) => { // a chord goes down together, or in two halves, or a note at a time; its second half is there before the tune comes in
      const wait = touch === 'open' && held ? k * .75 : touch !== 'rolled' && k > Math.max(0, less.length - 3) ? (line.some(v => v.at === i * 4 + 1) ? .5 : held ? 1.5 : 1) : 0, from = i * 4 + wait, late_ = k * slow + .008 * pick('hand', i, k)
      put('keys', T(from) + late_, p, long(from, 4 - wait) - k * slow + .16, .27 + .03 * some('press', i, k) - (wait ? .04 : lands ? .06 : 0)) })
    if (touch === 'rolled' && !sung && held && pick('again', i) < .9 - .1 * late - .15 * thin) less.slice(-2).forEach((p, k) => put('keys', T(i * 4 + 2) + .03 + .03 * k, p, long(i * 4 + 2, 2) + .1, .2 - .03 * k))
    put('bass', at + .03 + .08 * late, low < 33 ? low + 12 : low, s * .96, (sung ? .36 : .46) + .04 * some('low', i))
  })
  // The horn holds one note under the end of a tune, where two chords share it.
  if (part.horn && part.tune) for (const i of [0, 2]) { const p = chords[i].slice(1).filter(c => chords[i + 1].slice(1).includes(c) && c > 54 + key && !line.some(v => v.at >= i * 4 && v.at < i * 4 + 8 && rubs(v.pitch, c))).at(-1); if (p) put('horn', T(i * 4 + .5), p, long(i * 4 + .5, 6.5), .24) }

  notes.sort((a, b) => a.at - b.at)
  const mine = sung ? [] : line
  return { seconds: T(bars * 4), notes, theme: part.tune ?? (sung ? 'horn' : 'rest'), todo: later.length ? later : ahead.list, now: later.length ? now : ahead, tail: part.rest ? null : mine.slice(-3).map(v => v.pitch), end: mine.at(-1)?.pitch ?? last?.end }
}

// ---- What it is played on

const PARTIALS = 14, ROOTS = Array.from({ length: 13 }, (_, i) => 43 + i * 4), hertz = p => 440 * 2 ** ((p - 69) / 12)

// Piano strings under a soft felt hammer: each partial is struck once and dies in two stages, quickly and then slowly, the high ones first.
export function prepare(ac) {
  const rate = ac.sampleRate, strings = ROOTS.map(p => {
    const f = hertz(p), slow = 4 * (261 / f) ** .4, n = Math.ceil(rate * Math.min(6.4, slow * 2.6)), sum = new Float64Array(n)
    for (let k = 1; k <= PARTIALS; k++) {
      const fk = k * f * Math.sqrt(1 + .00035 * k * k); if (fk > 4200) break
      const a = Math.exp(-.62 * (k - 1) * (f / 261) ** .25) * (.35 + .65 * Math.abs(Math.sin(Math.PI * k * .13)) / .4)
      for (const [part, off, tau] of [[.3, 1, slow * .3], [.7, 1.0005, slow]]) { // two strings, hardly out of tune
        const t = tau / (1 + .3 * (k - 1)), r = Math.exp(-1 / (t * rate)), w = 2 * Math.PI * fk * off / rate, c1 = 2 * r * Math.cos(w), c2 = r * r, end = Math.min(n, Math.ceil(t * rate * 7))
        let y1 = 0, y0 = a * part * r * Math.sin(w); for (let i = 1; i < end; i++) { sum[i] += y0; const y = c1 * y0 - c2 * y1; y1 = y0; y0 = y }
      }
    }
    let power = 0; const m = Math.floor(rate * .4); for (let i = 0; i < m; i++) power += sum[i] ** 2
    const buffer = ac.createBuffer(1, n, rate), data = buffer.getChannelData(0), g = .2 / Math.sqrt(power / m), out = rate * .9
    for (let i = 0; i < n; i++) data[i] = sum[i] * g * (1 - Math.exp(-i / (rate * .005))) * Math.min(1, (n - 1 - i) / out)
    return { buffer, f }
  })
  const air = ac.createBuffer(1, rate * 2, rate), a = air.getChannelData(0); let s = 0x3c6ef35f; for (let i = 0; i < a.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; a[i] = s / 2147483648 }
  const wave = l => ac.createPeriodicWave(new Float32Array(l.length + 1), Float32Array.from([0, ...l]))
  return { strings, air, bass: wave([1, .5, .2, .08, .03]), brass: wave([1, .66, .44, .24, .13, .07, .035, .015]) }
}

const node = (ac, type, set) => { const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = set[0]; f.Q.value = set[1]; return f }
function strike({ ac, to, kit, when, hz, seconds, loud }) {
  const near = kit.strings.reduce((a, b) => Math.abs(Math.log(b.f / hz)) < Math.abs(Math.log(a.f / hz)) ? b : a), src = ac.createBufferSource(), g = ac.createGain(), felt = node(ac, 'lowpass', [350 + hz * 1.1 + 1900 * loud * loud, .3]), end = when + seconds
  src.buffer = near.buffer; src.playbackRate.value = hz / near.f; g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(loud, when + .012); g.gain.setTargetAtTime(0, end, .17)
  src.connect(felt).connect(g).connect(to); src.start(when); src.stop(end + 1.05)
}
export const voices = {
  piano: { pan: .1, room: .42, level: .95, play: strike },
  keys: { pan: -.14, room: .3, level: .8, play: strike },
  bass: { pan: 0, room: .08, level: .16, play({ ac, to, kit, when, hz, seconds, loud }) {
    const o = ac.createOscillator(), g = ac.createGain(), f = node(ac, 'lowpass', [420, .3]), end = when + seconds; o.setPeriodicWave(kit.bass); o.frequency.value = hz
    f.frequency.setValueAtTime(300 + 500 * loud, when); f.frequency.setTargetAtTime(240, when + .04, .35)
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(loud, when + .06); g.gain.setTargetAtTime(loud * .7, when + .1, 1.8); g.gain.setTargetAtTime(0, end, .16)
    o.connect(f).connect(g).connect(to); o.start(when); o.stop(end + 1)
  } },
  horn: { pan: .26, room: .55, level: .27, play({ ac, to, kit, when, hz, seconds, loud }) {
    const g = ac.createGain(), f = node(ac, 'lowpass', [hz * 1.2, .4]), end = when + seconds, sway = ac.createOscillator(), depth = ac.createGain(), air = ac.createBufferSource(), mouth = node(ac, 'bandpass', [hz * 2.6, .9]), breath = ac.createGain(), stop = end + 1.3
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(loud * .75, when + Math.min(.3, seconds * .35)); g.gain.linearRampToValueAtTime(loud, when + seconds * .45); g.gain.linearRampToValueAtTime(loud * .7, end); g.gain.setTargetAtTime(0, end, .17)
    f.frequency.setValueAtTime(hz * 1.2, when); f.frequency.linearRampToValueAtTime(hz * (1.7 + 1.8 * loud), when + seconds * .45); f.frequency.linearRampToValueAtTime(hz * 1.4, end)
    sway.frequency.value = 4.5; depth.gain.setValueAtTime(0, when); if (seconds > 1.6) { depth.gain.setValueAtTime(0, when + .8); depth.gain.linearRampToValueAtTime(5, when + Math.min(seconds, 2.2)) } sway.connect(depth); sway.start(when); sway.stop(stop)
    for (const [cents, much] of [[0, .8], [3, .25]]) { const o = ac.createOscillator(), m = ac.createGain(); m.gain.value = much; o.setPeriodicWave(kit.brass); o.frequency.value = hz; o.detune.value = cents; depth.connect(o.detune); o.connect(m).connect(f); o.start(when); o.stop(stop) }
    air.buffer = kit.air; air.loop = true; breath.gain.value = .05; air.connect(mouth).connect(breath).connect(g); air.start(when); air.stop(stop); f.connect(g).connect(to)
  } }
}
