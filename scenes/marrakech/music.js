// Warm Stone: a low lute, a drone and a far-off flute, for an evening square after a hot day.
// Six notes only: D E F G A C. Everything leans on D, and D and A lie easily in every chord, so the drone never has to move.
export const title = 'Warm Stone', lead = 'lute'
export const level = 1.07, room = { seconds: 3.2, dark: .72 }

const { sin, cos, PI, exp, min, max, floor, abs } = Math
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u) }

// ================================================================ the tunes. [note, beats]; a note in brackets may be left out, and the one before it then lasts longer. '-' is a rest.
// Four bars of four slow beats. The first two bars ask; each tune has several answers, and the first of them is its own.
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9 }
const read = text => text.trim().split(/\s+/).filter(w => w !== '|').map(w => { const [, soft, name, octave, beats] = w.match(/^(\(?)([A-G-])(\d?):([\d.]+)\)?$/); return { pitch: name === '-' ? 0 : NAMES[name] + 12 * (+octave + 1), beats: +beats, soft: !!soft } })
const tune = (chords, ask, ...answers) => ({ chords: chords.split(' '), ask: read(ask), answers: answers.map(a => { const [notes, last] = a.split('/'); return { notes: read(notes), last: last?.trim() } }) })
const TUNES = [
  // Coming home: a sigh down from A, a leap of a fourth, and a walk back to D
  tune('Dm C F Dm', 'A4:2.5 (G4:.5) F4:1 | G4:1.5 E4:2.5', 'C4:1 F4:2 (E4:1) | D4:4', 'A4:1 F4:2 (E4:1) | D4:4', 'C4:1 F4:1.5 (G4:.5) F4:1 | A4:4'),
  // Along the wall: small steps round D, answered by the same leap a step higher
  tune('Dm Am G Dm', 'D4:1.5 (E4:.5) F4:1 (E4:1) | C4:4', 'D4:1 G4:2 F4:1 | (E4:1) D4:3', 'C4:1 D4:1 F4:2 | D4:4', 'D4:1 G4:2 F4:1 | A4:4'),
  // First lamps: the high, open one. It ends on A and waits
  tune('F C G Am', 'A4:1 C5:2 (A4:1) | G4:4', 'G4:1.5 (F4:.5) G4:2 | A4:4', 'F4:1.5 (E4:.5) D4:2 | E4:4', 'G4:1 (A4:1) C5:2 | A4:4'),
  // Late: low and nearly level, one wide leap up, and a slow way down again
  tune('Dm C F Dm', 'C4:1 D4:2 (C4:1) | A3:4', 'F4:1 E4:1 D4:1 (C4:1) | A3:4', 'F4:1 E4:1 C4:2 | D4:4', 'F4:3 E4:1 | D4:4'),
  // Strolling: up through the chord, and a slow turn on the way down
  tune('F Dm C Dm', 'C4:1 (D4:1) F4:2 | A4:4', 'G4:1.5 (A4:.5) G4:1 E4:1 | D4:4', 'G4:2 E4:2 | D4:4', 'G4:1 E4:2 (D4:1) | A3:4 / Am'),
]
// what the flute says when the lute leaves it room
const FLUTE = [
  tune('Dm F C Dm', 'D5:3 C5:1 | A4:3 -:1', 'G4:1.5 A4:.5 C5:2 | A4:3.4 -:.6', 'G4:4 | A4:3 -:1'),
  tune('F Dm Am Dm', 'C5:3 D5:1 | A4:3 -:1', 'A4:2 C5:2 | D5:3.4 -:.6', 'G4:2 C5:2 | A4:3.4 -:.6'),
  tune('Dm C F Dm', 'A4:3.6 -:.4 | G4:3 -:1', 'C5:3.6 -:.4 | A4:3.4 -:.6', 'A4:2 C5:2 | D5:3.4 -:.6'),
]
// root and fifth for the low string, and where the one inner voice above the drone may sit. C is in every chord, the other moves by a step
const CHORDS = { Dm: { low: [38, 45, 50], in: [53, 57] }, F: { low: [41, 48, 53], in: [53, 57] }, C: { low: [36, 43, 48], in: [52, 55] }, G: { low: [43, 50, 55], in: [55, 53] }, Am: { low: [45, 52, 57], in: [52, 55] } }

// ================================================================ what comes next
export function phrase({ n, random, frame, hour, last }) {
  const luck = (...k) => random(n, ...k), h = hour < 4 ? hour + 24 : hour
  const late = clamp(h < 12 ? 1 - smooth(4.2, 7, h) : smooth(20.5, 24.5, h)), dawn = smooth(5, 6.5, h) * (1 - smooth(9.5, 12, h)), noon = smooth(11.5, 13, h) * (1 - smooth(15, 16.5, h))
  const ms = frame.local.ms, r = frame.today?.rain, rain = r ? smooth(r.from, r.from + 60000, ms) * (1 - smooth(r.to, r.to + 240000, ms)) : 0
  const few = clamp(max(late, .45 * noon, .7 * rain)), beat = lerp(1.06, 1.22, few) - .03 * dawn
  // A tune is said, often said again a little changed, and then there is room: a couple of quiet bars, or the flute.
  const was = last?.kind ?? 'start', said = last?.said ?? 0, q = luck('next'); let kind
  if (was === 'start') kind = 'tune'
  else if (was === 'tune') kind = said < 2 && q < lerp(.42, .2, few) ? 'tune' : q > .76 ? 'flute' : q > lerp(.62, .2, few) || said > 1 ? 'quiet' : 'tune'
  else if (was === 'flute') kind = q < .3 + .4 * few ? 'quiet' : 'tune'
  else kind = q < .4 * few && last.rests < 2 ? 'quiet' : q > .88 && last.before !== 'flute' ? 'flute' : 'tune'
  const again = kind === 'tune' && was === 'tune' && said < 2 && q < lerp(.42, .2, few)
  const notes = [], play = (voice, at, pitch, seconds, loud, more) => { const by = voice === 'drone' ? 0 : (luck('time', voice, at, pitch) - .3) * .035; notes.push({ voice, at: max(0, at * beat + by), pitch, seconds, loud: clamp(loud * (1 + .16 * (luck('touch', voice, at, pitch) - .5)), .05, 1), ...more }) }

  // ---- which tune: the first one is home and comes back most; never the same as last time unless it is being said again
  let theme = last?.theme ?? -1, answer = last?.answer ?? 0, chords, bars = 4
  if (kind === 'tune') {
    if (!again) { const like = [3, 2, lerp(1.6, .15, late) + dawn, lerp(.8, 3.4, late), lerp(1.8, .7, late)].map((w, i) => i === last?.theme ? 0 : i === last?.older ? w * .4 : w); if (was === 'start') like.fill(0, 1), like[0] = 1; let pick = luck('tune') * like.reduce((a, b) => a + b, 0); theme = 0; while (theme < like.length - 1 && (pick -= like[theme]) > 0) theme++; answer = luck('answer') < .6 ? 0 : 1 + floor(luck('which') * (TUNES[theme].answers.length - 1)) }
    else answer = (answer + 1 + floor(luck('which') * (TUNES[theme].answers.length - 1))) % TUNES[theme].answers.length
    const t = TUNES[theme], a = t.answers[answer], thin = luck('thin') < lerp(again ? .4 : .22, .7, few)
    chords = [...t.chords]; if (a.last) chords[3] = a.last
    const line = []; for (const x of [...t.ask, ...a.notes]) if (x.soft && thin && line.length) line.at(-1).beats += x.beats; else line.push({ ...x })
    let b = 0; line.forEach((x, i) => { const long = min(x.beats, 3.4), end = i === line.length - 1; play('lute', b, x.pitch, long * beat * (end ? 1 : .98), lerp(.5, .45, few) + .012 * (x.pitch - 64) + (x.beats >= 1.5 ? .04 : -.05) - (end ? .06 : 0) - (!i || line[i - 1].beats > 3 ? .07 : 0)); b += x.beats })
    // now and then the flute has the last word: one long note as the tune comes to rest
    if (luck('word') < lerp(.24, .12, few) - .1 * dawn) play('flute', 13, chords[3] === 'Am' ? 72 : luck('word2') < .5 ? 74 : 69, 4 * beat, .34)
  } else if (kind === 'flute') {
    const i = floor(luck('air') * FLUTE.length), t = FLUTE[last?.air === i ? (i + 1) % FLUTE.length : i], a = t.answers[floor(luck('air2') * t.answers.length)]
    chords = [...t.chords]; let b = 0; for (const x of [...t.ask, ...a.notes]) { if (x.pitch) play('flute', b + .08, x.pitch, x.beats * beat * .97, lerp(.46, .36, few) - (x.beats < 1 ? .08 : 0)); b += x.beats }
  } else { bars = 2; chords = luck('rest') < .5 ? ['Dm', 'Dm'] : luck('rest2') < .5 ? ['F', 'Dm'] : ['G', 'Dm'] }

  // ---- under it: the drone all the way through, one inner voice that moves as little as it can, and the low string
  // the last bar waits a little, and never quite as long as the time before
  const wait = lerp(.2, 1.6, luck('wait')) * lerp(1, 1.5, few), all = (bars * 4 + wait) * beat, soft = lerp(.42, .46, few); let inner = last?.inner ?? 53
  play('drone', 0, 50, all + 2.6, soft); play('drone', 0, 57, all + 2.6, soft * lerp(.5, .85, luck('open')))
  if (luck('high') < .75 - .3 * few) play('drone', 0, 60, all + .6, soft * .5)
  const line = chords.map((name, i) => { const near = [...CHORDS[name].in].sort((a, b) => abs(a - inner) - abs(b - inner)); return inner = near[abs(near[1] - inner) < 4 && luck('inner', i) < .25 ? 1 : 0] })
  for (let i = 0, k; i < bars; i = k) { k = i + 1; while (k < bars && line[k] === line[i]) k++; play('drone', i * 4, line[i], ((k - i) * 4 + (k === bars ? wait : 0)) * beat, soft * .8) }
  for (let i = 0; i < bars; i++) {
    const c = CHORDS[chords[i]]
    // the low string gives the only pulse there is
    play('low', i * 4, c.low[0], 3.8 * beat, lerp(.46, .42, few))
    if (luck('fifth', i) < lerp(.72, .3, few)) play('low', i * 4 + (luck('when', i) < .65 ? 2 : 2.5), c.low[luck('up', i) < .6 ? 1 : 2], 1.5 * beat, lerp(.3, .24, few))
    if (kind !== 'tune' && luck('third', i) < lerp(.6, .3, few)) play('low', i * 4 + 3, c.low[2], .95 * beat, .22)
  }
  notes.sort((a, b) => a.at - b.at)
  return { seconds: all, notes, theme, kind, answer, inner, said: kind === 'tune' ? again ? said + 1 : 1 : said, older: kind === 'tune' && !again ? last?.theme : last?.older, rests: kind === 'quiet' ? (last?.rests ?? 0) + 1 : 0, before: was, air: kind === 'flute' ? floor(luck('air') * FLUTE.length) : last?.air }
}

// ================================================================ the instruments
// A lute string is really two, side by side and never quite in tune: one sounds out quickly, the other sings on. Each is a stack of partials, the high ones gone first.
const STRINGS = [36, 41, 46, 51, 56, 61, 66, 71]
export function prepare(ac) {
  const rate = ac.sampleRate, kit = { strings: [] }; let s = 0x2f6e2b1
  const hiss = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s / 2147483648 }
  for (const pitch of STRINGS) {
    const f = 440 * 2 ** ((pitch - 69) / 12), long = lerp(1.9, 1.15, (pitch - 36) / 36), buffer = ac.createBuffer(1, Math.ceil(rate * 5), rate), d = buffer.getChannelData(0)
    for (const [cents, tau, share] of [[-2.2, .45, .42], [2, 1, .58]]) for (let k = 1; k < 13; k++) {
      const w = 2 * PI * f * k * (1 + .00005 * k * k) * 2 ** (cents / 1200) / rate; if (w > .5) break
      const own = long * tau / (1 + .2 * (k - 1) ** 1.25), amp = share * abs(sin(k * PI * .23)) / k ** .75 * exp(-k * f / 1500), g = exp(-1 / (own * rate)), a1 = 2 * g * cos(w), a2 = g * g, end = min(d.length, Math.ceil(own * 7.5 * rate))
      let y1 = 0, y2 = -sin(w) / g; for (let i = 0; i < end; i++) { const y = a1 * y1 - a2 * y2; y2 = y1; y1 = y; d[i] += amp * y }
    }
    // the soft knock of the finger on the wooden belly
    let a = 0, b = 0; for (let i = 0; i < rate * .09; i++) { a += (hiss() - a) * .035; b += (a - b) * .035; d[i] += b * 1.1 * exp(-i / rate / .018) * min(1, i / rate / .004) }
    const fade = rate * .4; for (let i = 0; i < fade; i++) d[d.length - 1 - i] *= i / fade
    let top = 0; for (let i = 0; i < d.length; i++) top = max(top, abs(d[i])); for (let i = 0; i < d.length; i++) d[i] *= .7 / top
    kit.strings.push({ f, buffer })
  }
  const breath = kit.breath = ac.createBuffer(1, rate * 2, rate), d = breath.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = hiss()
  const reed = [0, .6, .25, .12, .06, .03, .012], own = { disableNormalization: true }; kit.reed = ac.createPeriodicWave(new Float32Array(7), Float32Array.from(reed), own); kit.shadow = ac.createPeriodicWave(new Float32Array(7), Float32Array.from(reed, v => v * .28), own); kit.pipe = ac.createPeriodicWave(new Float32Array(5), Float32Array.of(0, 1, .2, .09, .02))
  return kit
}

function pluck({ ac, to, kit, when, hz, seconds, loud }, dull) {
  let best = kit.strings[0]; for (const q of kit.strings) if (abs(Math.log(q.f / hz)) < abs(Math.log(best.f / hz))) best = q
  const source = ac.createBufferSource(), tone = ac.createBiquadFilter(), gain = ac.createGain(), open = (520 + 2100 * loud) * dull + hz * .8
  source.buffer = best.buffer; source.playbackRate.value = hz / best.f; tone.type = 'lowpass'; tone.Q.value = .3; tone.frequency.automationRate = 'k-rate'; tone.frequency.setValueAtTime(open, when); tone.frequency.setTargetAtTime(open * .45 + hz * .5, when + .02, .5)
  gain.gain.setValueAtTime(0, when); gain.gain.linearRampToValueAtTime(loud, when + .01); gain.gain.setTargetAtTime(0, when + max(.05, seconds), .3)
  source.connect(tone).connect(gain).connect(to); source.start(when); source.stop(when + seconds + 2.2)
}

export const voices = {
  lute: { pan: .06, room: .36, level: .66, play: note => pluck(note, 1) },
  low: { pan: -.12, room: .22, level: .54, play: note => pluck(note, .55) },
  // hardly more than warm air: a reed and its fainter shadow a hair apart, opening and closing slowly
  drone: { pan: 0, room: .3, level: .32, play({ ac, to, kit, when, hz, seconds, loud }) {
    const tone = ac.createBiquadFilter(), gain = ac.createGain(), rise = min(2.4, seconds * .45); tone.type = 'lowpass'; tone.Q.value = .2; tone.frequency.automationRate = 'k-rate'; tone.frequency.setValueAtTime(260 + hz, when); tone.frequency.linearRampToValueAtTime(420 + hz * 1.5, when + seconds * .5); tone.frequency.linearRampToValueAtTime(260 + hz, when + seconds)
    gain.gain.setValueAtTime(0, when); gain.gain.linearRampToValueAtTime(loud * .5, when + rise); gain.gain.setValueAtTime(loud * .5, when + max(rise, seconds - .2)); gain.gain.setTargetAtTime(0, when + max(rise, seconds - .2) + .01, .7)
    for (const [wave, cents] of [[kit.reed, -1], [kit.shadow, 5]]) { const o = ac.createOscillator(); o.setPeriodicWave(wave); o.frequency.value = hz; o.detune.value = cents; o.connect(tone); o.start(when); o.stop(when + seconds + 4.2) } tone.connect(gain).connect(to)
  } },
  // far away over the roofs: mostly breath and one clear partial, with a slow shake that comes late
  flute: { pan: -.3, room: .85, level: .22, play({ ac, to, kit, when, hz, seconds, loud }) {
    const o = ac.createOscillator(), air = ac.createBufferSource(), near = ac.createBiquadFilter(), hush = ac.createGain(), tone = ac.createBiquadFilter(), gain = ac.createGain(), shake = ac.createOscillator(), wide = ac.createGain(), rise = min(.45, seconds * .4), end = when + seconds
    o.setPeriodicWave(kit.pipe); o.frequency.value = hz; o.detune.setValueAtTime(-22, when); o.detune.setTargetAtTime(0, when, .11); shake.frequency.value = 4.3; wide.gain.setValueAtTime(0, when); wide.gain.setValueAtTime(0, when + min(1, seconds * .5)); wide.gain.linearRampToValueAtTime(9, when + min(2.4, seconds)); shake.connect(wide).connect(o.detune)
    air.buffer = kit.breath; air.loop = true; near.type = 'bandpass'; near.frequency.value = hz * 1.01; near.Q.value = 7; hush.gain.value = .5; tone.type = 'lowpass'; tone.frequency.value = 1500; tone.Q.value = .2
    gain.gain.setValueAtTime(0, when); gain.gain.linearRampToValueAtTime(loud * .8, when + rise); gain.gain.linearRampToValueAtTime(loud, when + seconds * .6); gain.gain.linearRampToValueAtTime(loud * .7, end); gain.gain.setTargetAtTime(0, end + .001, .22)
    o.connect(tone); air.connect(near).connect(hush).connect(tone); tone.connect(gain).connect(to); for (const x of [o, air, shake]) { x.start(when); x.stop(end + 1.6) }
  } }
}
