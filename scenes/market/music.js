// The square, for a lute with time on its hands. Ten small tunes in an old, bright mode (a major scale whose seventh note hangs
// a little low), each a question with several answers. A fifth breathes under them; now and then a recorder or a viol replies.
// Everything here is written for this painting. The tunes are written down in D and moved to whatever key the music has drifted to.
import { weatherAt } from './weather.js'

export const title = 'Nobody in a Hurry', lead = 'lute'
export const level = 1.24, room = { seconds: 2.5, dark: 0.62 }

// ---- the tunes. A note is one beat, or as many as it says after the star; - is a rest; / is where the chord changes.
// The first answer of each comes home, the others leave the door open.
const TUNES = [
  { name: 'linen', chords: 'D C', ask: 'F#4*1.5 G4*.5 A4 D5 / C5*1.5 B4*.5 G4*2',
    answers: ['G D: B4*1.5 A4*.5 G4 E4 / F#4 E4 D4*2', 'Am G: C5*1.5 B4*.5 A4 G4 / B4*3 -', 'Bm G: D5*1.5 B4*.5 A4 F#4 / G4 A4 B4*2'] },
  { name: 'long shadow', chords: 'D G', ask: 'D4 A4*2 F#4 / G4 A4 B4*2',
    answers: ['C D: C5 B4*.5 A4*.5 G4*2 / F#4 E4 D4*2', 'Em Am: B4*1.5 A4*.5 G4 F#4 / E4*3 -', 'C G: E5*1.5 D5*.5 C5*2 / B4 A4 G4*2'] },
  { name: 'goose girl', chords: 'Am D', ask: 'E4 G4 A4*2 / F#4*1.5 E4*.5 D4*2',
    answers: ['Em D: E4 F#4*.5 G4*.5 B4*2 / A4 F#4 D4*2', 'C G: E4 G4 C5*2 / B4*1.5 A4*.5 G4*2', 'G D: D4 E4 G4*2 / F#4*.5 G4*.5 A4*3'] },
  { name: 'threes', beats: 6, chords: 'D G', ask: 'F#4*2 A4 B4*2 A4 / G4*2 B4 D5*3',
    answers: ['C D: E5*2 D5 C5*2 G4 / A4*2 F#4 D4*3', 'Am G: C5*2 B4 A4*2 E4 / G4*5 -', 'Em D: B4*2 G4 E4*2 G4 / F#4*5 -'] },
  { name: 'slow water', chords: 'G D', ask: 'D5*2 B4 G4 / A4*3 -',
    answers: ['Am D: C5*2 A4 G4 / F#4 E4 D4*2', 'Am G: C5*2 A4 E4 / G4*3 -', 'Bm G: D5 E5 F#5*2 / E5 D5 B4*2'] },
  { name: 'threshold', chords: 'Em Am', ask: 'G4 B4 A4 E4 / C5*1.5 B4*.5 A4*2',
    answers: ['G D: B4 B4 A4 G4 / A4*1.5 F#4*.5 D4*2', 'C D: C5*1.5 B4*.5 G4 E4 / F#4*3 -', 'C G: E4 E4 G4 A4 / B4*3 -'] },
  { name: 'ivy', chords: 'D Am', ask: 'D4 E4 F#4 G4 / A4 C5 B4*.5 A4*1.5',
    answers: ['G D: B4 C5*.5 B4*.5 A4 G4 / F#4 E4 D4*2', 'C G: G4 A4 C5 D5 / B4*3 -', 'Em G: E5*1.5 D5*.5 B4 A4 / B4 A4 G4*2'] },
  { name: 'low door', chords: 'Bm G', ask: 'F#4*1.5 E4*.5 D4*2 / B3 D4 G4*2',
    answers: ['C D: E4*1.5 F#4*.5 G4*2 / F#4 E4 D4*2', 'Am G: E4 A4 G4 E4 / D4*3 -', 'Em D: G4*1.5 F#4*.5 E4 B3 / D4 E4 F#4*2'] },
  { name: 'lullaby', beats: 6, chords: 'D Em', ask: 'A4*3 G4 F#4*2 / G4*2 F#4 E4*3',
    answers: ['Am D: C5*3 B4 A4*2 / F#4*2 E4 D4*3', 'G C: B4*3 A4 G4*2 / A4*2 G4 E4*3', 'Bm G: D5*3 B4 F#4*2 / G4*2 A4 B4*3'] },
  { name: 'swallow', chords: 'G C', ask: 'B4*2 A4 D5 / C5 A4 G4*2',
    answers: ['Am D: E4 C5 B4 A4 / A4 F#4 D4*2', 'Em G: E4 G4*.5 A4*.5 B4*2 / A4 B4*3', 'Am D: E4 C5 B4 A4 / A4*1.5 G4*.5 F#4*2'] }
]
const STEP = { C: 0, D: 2, E: 4, 'F#': 6, G: 7, A: 9, B: 11 }, CHORD = { D: [2, 6, 9], C: [0, 4, 7], G: [7, 11, 2], Am: [9, 0, 4, 7], Em: [4, 7, 11, 2], Bm: [11, 2, 6, 9] }
const ROOT = { D: 2, C: 0, G: 7, Am: 9, Em: 4, Bm: 11 }
const line = text => { let at = 0; const notes = []; for (const word of text.split(/[\s/]+/)) { const [name, long = 1] = word.split('*'), beats = +long; if (name !== '-') notes.push({ at, beats, pitch: 12 * (+name.at(-1) + 1) + STEP[name.slice(0, -1)] }); at += beats } return { notes, beats: at } }
export const tunes = TUNES.map(({ name, beats = 4, chords, ask, answers }) => ({ name, beats, ask: { chords: chords.split(' '), ...line(ask) }, answers: answers.map(a => { const [c, t] = a.split(': '); return { chords: c.split(' '), ...line(t) } }) }))
const BETWEEN = [['Em', 'G'], ['C', 'G'], ['D', 'C'], ['Bm', 'G'], ['Am', 'D'], ['G', 'D']]
const KEYS = [-5, 0, 5, -2, 3] // A, D, G, C, F: neighbours share all their notes but one

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, mod = (a, b) => ((a % b) + b) % b
// How much light is in the music: most in the morning, least at three at night.
const LIGHT = [[0, 0.12], [3, 0], [5, 0.12], [8.5, 1], [15, 0.95], [19, 0.68], [22, 0.34], [24, 0.12]]
const lightAt = h => { const i = LIGHT.findIndex(([x]) => x > h), [a, u] = LIGHT[i - 1], [b, v] = LIGHT[i]; return lerp(u, v, (h - a) / (b - a)) }

// Two inner notes for a chord, each moving as little as it can from the last ones and keeping out of the tune's way.
function inner(chord, shift, was, sung) {
  const tones = []; for (let p = 51; p <= 63; p++) if (CHORD[chord].includes(mod(p - shift, 12))) tones.push(p)
  const third = mod(ROOT[chord] + (chord.length > 1 ? 3 : 4) + shift, 12); let best = 1e9, out
  for (const a of tones) for (const b of tones) { if (b - a < 3 || b - a > 10) continue
    let cost = Math.abs(a - was[0]) + Math.abs(b - was[1]) + 0.12 * Math.abs(a + b - 113); if (a % 12 !== third && b % 12 !== third) cost += 2.5
    for (const s of sung) for (const p of [a, b]) { const gap = Math.abs(s.pitch - p); if (gap === 1 || gap === 13) cost += 5 * s.beats; if (gap === 0) cost += 0.8 }
    if (cost < best) { best = cost; out = [a, b] } }
  return out
}

export function phrase({ n, random, frame, hour, last }) {
  const r = (...key) => random('market tune', ...key, n), pick = (list, ...key) => list[Math.floor(r(...key) * list.length)], W = weatherAt(frame), damp = clamp(Math.max(W.rain, W.snowing)), light = clamp(lightAt(hour) * (1 - 0.35 * damp))
  const was = last?.keep ?? { key: [1, 1, 2, 0][Math.floor(r('first key') * 4)], inner: [54, 59], heard: [], stage: 'rest', since: 0, count: 0 }, notes = [], add = (voice, at, pitch, seconds, loud, more) => notes.push({ voice, at: Math.max(0, at), pitch, seconds, loud: clamp(loud, 0.02, 1), ...more })
  const beat = lerp(1.25, 1.1, light) * (0.98 + 0.05 * r('pace')), soft = lerp(0.92, 1, light), keep = { ...was, count: was.count + 1 }
  // What comes next: a tune, the same tune again coming home, or a while of nothing much.
  const again = was.stage === 'open' && r('again') < 0.72, rest = !again && r('rest') < (was.stage === 'rest' ? 0.5 - 0.6 * light : lerp(0.75, 0.42, light))
  if (rest || !last) { keep.stage = 'rest'; keep.since = was.since + 1 } else keep.since = was.since + 1
  if (rest && was.since > 9 && r('drift') < 0.6) { keep.since = 0; const way = was.key === 0 ? 1 : was.key === KEYS.length - 1 ? -1 : r('way') < (was.key > 1 ? 0.62 : 0.38) ? -1 : 1; keep.key = was.key + way }
  const key = KEYS[keep.key], moved = keep.key !== was.key, bars = [] // each: { chord, at, beats, sung }
  let tune, melody = [], length
  if (keep.stage === 'rest' && (rest || !last)) {
    const pair = moved ? ['G', 'D'] : pick(BETWEEN, 'between'), long = r('long') < 0.4 ? 5 : 4; pair.forEach((chord, i) => bars.push({ chord, at: i * long, beats: long })); length = pair.length * long + (light < 0.4 ? 1 : 0)
  } else {
    const fresh = tunes.map((_, i) => i).filter(i => !was.heard.includes(i)), first = Math.floor(r('tune') * fresh.length), order = again ? [was.tune] : [...fresh.slice(first), ...fresh.slice(0, first)]
    const home = again || r('home') < 0.3, which = home ? 0 : 1 + Math.floor(r('answer') * 2)
    // Who sings. The lute nearly always asks; the answer may come from somebody else.
    const cast = r('cast'), other = cast < 0.24 ? 'recorder' : cast < 0.40 ? 'viol' : null, asks = !again && r('asks') < 0.1 && other === 'recorder' ? 'recorder' : lead, says = asks === lead ? other ?? lead : lead
    // The octave that suits the hour, near the middle of the voice by day and lower at night, and no great leap from where the lute left off.
    // A tune that fits badly gives way to the next one.
    const aim = lerp(66, 70, light), fit = id => { const { ask, answers } = tunes[id], all = [...ask.notes, ...answers[which].notes].map(x => x.pitch + key), mean = all.reduce((a, b) => a + b) / all.length, top = Math.max(...all), from = (asks === lead ? ask : answers[which]).notes[0].pitch + key
      return [-12, 0, 12].map(up => { const leap = Math.abs(from + up - (was.sung ?? aim)); return { id, up, cost: Math.abs(mean + up - aim) + 12 * Math.max(0, top + up - 81) + 3 * Math.max(0, lerp(63, 65.5, light) - mean - up) + 3 * Math.max(0, leap - 9) + 30 * Math.max(0, leap - 12) } }).reduce((a, b) => b.cost < a.cost ? b : a) }
    const fits = order.map(fit), { id, up } = fits.find(f => f.cost < 12) ?? fits.reduce((a, b) => b.cost < a.cost ? b : a); tune = tunes[id]; const answer = tune.answers[which]; keep.tune = id; keep.stage = home ? 'home' : 'open'; if (!again) keep.heard = [...was.heard, id].slice(-6)
    const breath = r('breath') < 0.35 ? 2 : 0, middle = tune.ask.beats + breath, plain = r('plain') < lerp(0.8, again ? 0.5 : 0.35, light)
    const low = answer.notes.reduce((a, x) => a + x.pitch, 0) / answer.notes.length + key + up > 68 // too high for the viol, who then takes it an octave down
    const part = (list, from, voice) => { // passing notes can be left out: whoever came before them simply lasts longer
      const kept = []; for (const x of list) { if (plain && x.beats < 0.75 && kept.length) { kept.at(-1).beats += x.beats; continue } kept.push({ ...x }) }
      kept.forEach((x, i) => melody.push({ voice, at: from + x.at, beats: x.beats, pitch: x.pitch + key + up - (voice === 'viol' && low ? 12 : 0), end: i === kept.length - 1, arc: Math.sin(Math.PI * (i + 0.7) / (kept.length + 0.6)) })) }
    part(tune.ask.notes, 0, asks); part(answer.notes, middle, says)
    const tail = Math.round(lerp(5, 2.4, light) + r('tail') * 2); length = middle + answer.beats + tail
    tune.ask.chords.forEach((chord, i) => bars.push({ chord, at: i * tune.beats, beats: tune.beats + (i ? breath : 0) })); answer.chords.forEach((chord, i) => bars.push({ chord, at: middle + i * tune.beats, beats: tune.beats + (i ? tail : 0) }))
    // An afterthought: the last notes once more, an octave up and hardly there.
    if (tail > 2 && light > 0.3 && r('echo') < 0.34 && says !== 'recorder') { const end = answer.notes.slice(-3), first = end[0].at, from = middle + answer.beats + 0.5; if (end.at(-1).at - first <= tail - 1 && end.every(x => x.pitch + key + up + 12 <= 84)) end.forEach(x => { const p = x.pitch + key + up + 12; melody.push({ voice: 'far', at: from + (x.at - first) * 0.9, beats: Math.min(2, x.beats), pitch: p, end: x === end.at(-1), arc: 0, far: 1 }) }) }
  }
  keep.sung = melody.findLast(x => x.voice === lead)?.pitch ?? was.sung
  // Time gives a little at the end of a tune.
  const late = b => b * beat + (tune ? 0.035 * beat * Math.max(0, Math.min(b, length) - (length - 5)) ** 1.5 : 0), human = (i, w) => (r('hand', i, w) - 0.5) * 0.04
  melody.forEach((x, i) => {
    const next = melody[i + 1], at = late(x.at) + human(i, 1) + (x.at % tune.beats ? 0 : 0.05) // the bass a shade before the tune
    const hold = late(x.at + x.beats) - late(x.at), loud = (x.far ? 0.2 : 0.4 + 0.14 * x.arc + (x.beats >= 1.5 ? 0.03 : 0) - (x.end ? 0.05 : 0) + 0.05 * (r('touch', i) - 0.5)) * (i ? 1 : 0.86) * soft
    add(x.voice, at, x.pitch, x.voice === lead || x.far ? hold * (x.end ? 1.5 : 1.02) : hold * (next && next.voice === x.voice && !x.end ? 1.0 : 0.94), loud, x.end ? { end: 1 } : undefined)
  })
  // Under it all: the inner parts, the low courses of the lute, and the fifth.
  const second = tune && was.stage === 'open' && keep.stage === 'home', q = lerp(0.7, 1.7, light) * (tune ? 1 : 1.5); let hands = was.inner, held = []
  bars.forEach((bar, i) => {
    const at = late(bar.at), hold = late(bar.at + bar.beats) - at, sung = melody.filter(x => x.at < bar.at + bar.beats && x.at + x.beats > bar.at)
    hands = inner(bar.chord, key, hands, sung)
    for (const x of held) if (hands.some(p => Math.abs(p - x.pitch) === 1)) x.seconds -= 0.65 // one chord melts into the next, except where they would rub
    held = hands.map((p, k) => { const on = held.find(x => x.pitch === p); if (on && at + hold - on.at < 15) { on.seconds = at + hold + 0.6 - on.at; return on } add('viols', at + 0.05 * k, p, hold + 0.6, (0.36 + 0.06 * r('pad', i, k)) * soft); return notes.at(-1) }) // a note that both chords share is simply held
    let root = 40 + mod(ROOT[bar.chord] + key - 40, 12); add('courses', at + human(i, 2), root, Math.min(7, hold * 0.96), (tune && !i ? 0.33 : 0.4 + 0.05 * r('root', i)) * soft)
    // The hand moves where the tune stands still.
    const roof = Math.min(67, ...sung.map(x => x.pitch - 2)), able = []; for (let p = root + 7; p <= roof; p++) if (CHORD[bar.chord].includes(mod(p - key, 12)) && !sung.some(x => Math.abs(x.pitch - p) === 1 || Math.abs(x.pitch - p) === 13)) able.push(p)
    const spots = []; for (let b = 1; b < bar.beats - 0.5; b++) if (!melody.some(x => Math.abs(x.at - bar.at - b) < 0.3)) spots.push(b)
    let want = Math.floor(q + r('many', i)), j = Math.floor(r('from', i) * Math.max(1, able.length - want)); const steps = spots.filter((_, s) => r('spot', i, s) < want / Math.max(1, spots.length) + 0.15).slice(0, want + 1)
    if (able.length) for (const b of steps) { const p = able[Math.min(j, able.length - 1)]; add('courses', late(bar.at + b) + human(i * 9 + b, 3), p, Math.min(4.5, Math.max(1.2, (at + hold - late(bar.at + b)) * 0.98)), (0.24 + 0.07 * r('string', i, b)) * soft); j = j + 1 < able.length ? j + 1 : Math.max(0, j - 2) }
    // Coming home, a second string goes along a sixth or a third below on the long notes.
    if (second) for (const x of sung) if (x.voice === lead && x.beats >= 1 && x.at >= bar.at) { const p = [3, 4, 5, 8, 9].map(d => x.pitch - d).find(p => CHORD[bar.chord].includes(mod(p - key, 12)) && !hands.some(h => Math.abs(h - p) === 1)); if (p >= 52) add('courses', late(x.at) + 0.07 + human(x.at, 4), p, late(x.at + x.beats) - late(x.at), (x.at ? 0.27 : 0.2) * soft) }
  })
  keep.inner = hands
  const end = late(length), low = 36 + mod(2 + key - 36, 12), swells = Math.max(1, Math.round(end / 11)); for (let i = 0; i < swells; i++) if (r('drone', i) < 0.94) { const at = i * end / swells, hold = end / swells + 0.5; add('drone', at, low, hold, 0.42 * soft); add('drone', at + 0.4, low + 7, hold - 0.4, 0.32 * soft) }
  // Between tunes somebody may hold one long note, as if about to say something.
  if (!tune && !moved && r('long note') < 0.45) { const bar = bars.at(-1), p = [69, 71, 74, 66, 62, 64].map(p => p + key).filter(p => p >= 60 && p <= 74).find(p => CHORD[bar.chord].includes(mod(p - key, 12)) && !hands.some(h => Math.abs(h - p) === 1)); if (p) add(r('whose') < 0.5 ? 'recorder' : 'viol', late(bar.at + 1), p, (bar.beats - 1.2) * beat, 0.3 * soft) }
  notes.sort((a, b) => a.at - b.at); return { seconds: end, notes, keep, tune: tune?.name }
}

// ---- the instruments
// A string, plucked once with the soft part of a finger. It goes round and round a loop as long as one swing of the string, and every
// time the high part of it wears off a little more. Played back faster or slower for the notes in between.
function string(ac, pitch) {
  const sr = ac.sampleRate, N = Math.round(sr / (440 * 2 ** ((pitch - 69) / 12))), f = sr / N, seconds = clamp(8 - pitch / 17, 3, 5.6), n = Math.ceil(sr * seconds), buffer = ac.createBuffer(1, n, sr), y = buffer.getChannelData(0)
  for (let h = 1; h * f < 4200; h++) { const a = Math.sin(h * Math.PI * 0.21) / h ** 1.15 * Math.exp(-h * f / 2400), turn = h * h * 0.37; for (let i = 0; i < N; i++) y[i] += a * Math.sin(2 * Math.PI * h * i / N + turn) }
  const wear = 110 / f * (48000 / sr) ** -2, d = Math.max(1, Math.ceil(Math.sqrt(wear))), b = Math.min(1, wear / (d * d)), g = 10 ** (-3 / (f * lerp(10, 6.5, clamp((pitch - 38) / 44)))), side = g * b / 2, mid = g * (1 - b)
  for (let i = N; i < n; i++) y[i] = mid * y[i - N] + side * (y[Math.max(0, i - N - d)] + y[i - N + d]); let power = 0; const early = Math.round(sr * 0.5); for (let i = 0; i < early; i++) power += y[i] * y[i]; const top = 5.2 * Math.sqrt(power / early), out = Math.round(sr * 0.3); for (let i = 0; i < n; i++) y[i] *= 0.7 / top * Math.min(1, i / 240, (n - i) / out)
  // A lute has its strings in pairs: the second is a hair late and a hair sharp.
  const late = Math.round(sr * 0.007), one = y.slice(); for (let i = late; i < n; i++) { const at = (i - late) * 1.002, k = Math.floor(at); if (k + 1 < n) y[i] += 0.6 * lerp(one[k], one[k + 1], at - k) }
  return { buffer, f }
}
const wave = (ac, parts) => ac.createPeriodicWave(new Float32Array(parts.length + 1), Float32Array.from([0, ...parts]))
export function prepare(ac) {
  const strings = []; for (let p = 38; p <= 86; p += 4) strings.push({ p, ...string(ac, p) })
  return { strings, recorder: wave(ac, [1, 0.10, 0.17, 0.025, 0.035, 0.01]), viol: wave(ac, Array.from({ length: 14 }, (_, i) => (i % 3 === 1 ? 0.7 : 1) / (i + 1) ** 1.35)), reed: wave(ac, [1, 0.62, 0.4, 0.2, 0.12, 0.06]) }
}
function pluck({ ac, to, kit, when, hz, pitch, seconds, loud }, bright) {
  const s = kit.strings.reduce((a, b) => Math.abs(b.p - pitch) < Math.abs(a.p - pitch) ? b : a), src = ac.createBufferSource(), tone = ac.createBiquadFilter(), env = ac.createGain(), fade = 0.3, end = when + Math.max(0.3, seconds)
  tone.type = 'lowpass'; tone.Q.value = 0.2; tone.frequency.value = Math.min(4200, (750 + bright * loud) * (hz / 330) ** 0.35); src.buffer = s.buffer; src.playbackRate.value = hz / s.f
  env.gain.setValueAtTime(0, when); env.gain.linearRampToValueAtTime(loud, when + 0.012); env.gain.setValueAtTime(loud, end); env.gain.setTargetAtTime(0, end, fade); src.connect(tone).connect(env).connect(to); src.start(when); src.stop(end + fade * 6.5)
}
// Anything bowed or blown: comes in gently, swells a little, and only then begins to waver.
function sing({ ac, to, when, hz, seconds, loud }, { wave, pair = [[0, 1]], attack, release, cutoff, sway = 0, rate = 4.6, swell = 0.12 }) {
  const env = ac.createGain(), tone = ac.createBiquadFilter(), rise = Math.min(attack, seconds * 0.45), end = when + seconds, stop = end + release * 7, sources = []
  tone.type = 'lowpass'; tone.Q.value = 0.3; tone.frequency.setValueAtTime(cutoff * 0.7, when); tone.frequency.linearRampToValueAtTime(cutoff * 1.02, when + rise * 1.5)
  env.gain.setValueAtTime(0, when); env.gain.linearRampToValueAtTime(loud * (1 - swell), when + rise); env.gain.linearRampToValueAtTime(loud, when + Math.max(rise * 1.01, seconds * 0.6)); env.gain.linearRampToValueAtTime(loud * (1 - swell), end); env.gain.setTargetAtTime(0, end, release)
  let lean; if (sway && seconds > 0.9) { const o = ac.createOscillator(); lean = ac.createGain(); o.frequency.value = rate; lean.gain.setValueAtTime(0, when); lean.gain.setValueAtTime(0, when + 0.45); lean.gain.linearRampToValueAtTime(sway, when + Math.min(seconds, 1.7)); o.connect(lean); sources.push(o) }
  for (const [cents, a] of pair) { const o = ac.createOscillator(), g = ac.createGain(); o.setPeriodicWave(wave); o.frequency.value = hz; o.detune.value = cents; lean?.connect(o.detune); g.gain.value = a; o.connect(g).connect(tone); sources.push(o) }
  tone.connect(env).connect(to); for (const o of sources) { o.start(when); o.stop(stop) }
}
export const voices = {
  lute: { pan: 0.08, room: 0.34, level: 0.8, play: x => pluck(x, 4600) },
  far: { pan: 0.3, room: 0.7, level: 0.9, play: x => pluck(x, 1400) }, // the lute again, touched so lightly that it seems to come from the next street
  courses: { pan: -0.16, room: 0.3, level: 0.6, play: x => pluck(x, 1500) },
  recorder: { pan: 0.26, room: 0.5, level: 0.17, play: x => sing(x, { wave: x.kit.recorder, attack: 0.13, release: 0.11, cutoff: 1900, sway: 7 }) },
  viol: { pan: -0.24, room: 0.45, level: 0.23, play: x => sing(x, { wave: x.kit.viol, pair: [[-1, 0.72], [4, 0.28]], attack: 0.3, release: 0.2, cutoff: 950, sway: 6, rate: 4.9, swell: 0.2 }) },
  viols: { pan: -0.05, room: 0.5, level: 0.14, play: x => sing(x, { wave: x.kit.viol, pair: [[-1.5, 0.7], [4.5, 0.3]], attack: 1.7, release: 0.55, cutoff: 620, swell: 0.25 }) },
  drone: { pan: 0.02, room: 0.3, level: 0.16, play: x => sing(x, { wave: x.kit.reed, pair: [[-0.5, 0.75], [2.5, 0.25]], attack: 2.8, release: 0.7, cutoff: 360, swell: 0.3 }) }
}
