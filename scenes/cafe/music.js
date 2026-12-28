// The Door Left Open: a slow waltz for the corner café, heard from inside. A soft piano, a mellow reed that now and then
// takes the tune, and a breath of air behind them. Nine tunes of eight bars, written out below over their chords; the rest
// is how they come back: another ending, other chords, fewer notes, another voice, another key, and room in between.
export const title = 'The Door Left Open', lead = 'piano'
export const level = 1.27, room = { seconds: 2.6, dark: .66 }

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

// ---- The tunes, in F. One bar of three beats between the lines: note:beats, _ is a rest, ! marks the notes that carry the tune when it is played bare.
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, pitch = s => { const [, n, b, o] = s.match(/^([A-G])(b?)(\d)$/); return 12 * (+o + 1) + STEP[n] - (b ? 1 : 0) }
const tune = text => text.split('|').flatMap((bar, i) => { let at = i * 3; return bar.trim().split(/\s+/).filter(Boolean).flatMap(t => { const [n, d] = t.replace('!', '').split(':'), from = at; at += +d; return n === '_' ? [] : [{ at: from, pitch: pitch(n), beats: +d, main: t.endsWith('!') }] }) })
const chord = text => text.split(' ').map(pitch), CHORDS = { // from the bass up, each two bars long
  F9: chord('F2 C3 G3 A3 E4'), F69: chord('F2 C3 G3 A3 D4'), FA: chord('A2 F3 C4 D4'), Gm9: chord('G2 D3 Bb3 D4 F4'), Dm9: chord('D2 A2 F3 A3 C4'), Bb9: chord('Bb2 F3 A3 C4 D4'), BbD: chord('D2 Bb2 F3 D4'),
  Csus: chord('C3 G3 Bb3 D4 F4'), CE: chord('E2 C3 G3 D4'), Am9: chord('A2 E3 G3 C4 E4'), Db9: chord('Db2 Ab2 F3 C4 Eb4'), Eb69: chord('Eb2 Bb2 G3 C4 F4'), Eb9: chord('Eb2 Bb2 G3 D4')
}
// body: the first six bars; under: chords that fit them; ends: two last bars, each with its chord; echo: what the piano answers when the reed has the tune.
const theme = (body, under, ends, echo = []) => ({ body: tune(body), under: under.map(u => u.split(' ')), ends: ends.map(([t, c]) => ({ notes: tune(t).map(n => ({ ...n, at: n.at + 18 })), chord: c })), echo: tune(echo.length ? echo : '') })
const THEMES = {
  A: theme('_:1 G4:1 A4:1 | C5:3! | Bb4:2! A4:1 | G4:3! | _:1 G4:1 A4:1! | F5:2! E5:1!', ['F9 Gm9 Dm9', 'Bb9 Csus FA'],
    [['C5:2 D5:1! | A4:3!', 'Bb9'], ['C5:2! G4:1! | A4:3!', 'F69'], ['C5:1! A4:2 | D5:3!', 'Dm9']], '| | | _:1 D5:1 F5:1 | | | | _:1 F5:1 D5:1'),
  B: theme('D5:2! C5:1 | A4:3! | C5:2! B4:1 | G4:3! | Bb4:1! D5:1 C5:1 | F5:3!', ['Bb9 Am9 Gm9', 'Gm9 CE BbD'],
    [['E5:2! C5:1 | D5:3!', 'F69'], ['D5:2! E5:1 | C5:3!', 'CE'], ['C5:2! D5:1 | E5:3!', 'Am9']], '| | | _:1 G5:1 E5:1 | | | | _:1 A5:1 G5:1'),
  C: theme('F4:2! E4:1 | A4:3! | G4:2! F4:1 | D5:3! | C5:1.5! Bb4:.5 A4:1 | G4:3!', ['Dm9 Bb9 Gm9', 'Bb9 Gm9 Csus'],
    [['A4:2! G4:1 | E4:3!', 'F9'], ['A4:2! G4:1 | C5:3!', 'F69'], ['A4:2 G4:1 | E4:3!', 'Dm9']], '| | | _:1 A5:1 F5:1 | | | | _:1 G5:1 A5:1'),
  D: theme('Eb5:2! F5:1 | C5:3! | Bb4:2! C5:1 | G4:3! | A4:2! C5:1 | E5:3!', ['Db9 Eb69 F9'],
    [['D5:2! C5:1 | A4:3!', 'Dm9'], ['D5:2! E5:1 | C5:3!', 'F69'], ['D5:2! C5:1 | A4:3!', 'Bb9']]),
  E: theme('C5:3! | A4:2! G4:1 | D5:3! | C5:2! A4:1 | Bb4:3! | G4:2! F4:1', ['F9 Bb9 Eb9', 'Dm9 Gm9 Eb9'],
    [['G4:3! | A4:3!', 'F69'], ['C5:2! G4:1 | A4:3!', 'Bb9']]),
  F: theme('E4:3! | F4:1 G4:1 C5:1! | Bb4:3! | A4:2! F4:1 | G4:3! | A4:1 Bb4:1! D5:1', ['FA Gm9 Eb9', 'Am9 Gm9 Eb9'],
    [['C5:3! | _:3', 'Bb9'], ['C5:3! | _:1 A4:2!', 'F69'], ['C5:2! Bb4:1 | G4:3!', 'Csus']], '| | _:1 F5:2 | | | | _:2 G5:1 | F5:2'),
  H: theme('A4:2! A4:1 | C5:2! A4:1 | G4:3! | _:3 | G4:2! G4:1 | Bb4:2! G4:1', ['Dm9 Bb9 Gm9', 'FA CE Eb9'],
    [['F4:2! E4:1 | A4:3!', 'F9'], ['F4:2! G4:1 | A4:3!', 'Bb9'], ['F4:2! G4:1 | D4:3!', 'Dm9']], '| | | D5:1 F5:2 | | | | _:1 E5:2'),
  J: theme('F5:3! | E5:2! C5:1 | D5:3! | C5:2! A4:1 | Bb4:2! C5:1 | D5:3!', ['Dm9 Bb9 Gm9', 'FA Bb9 Eb9'],
    [['C5:2! G4:1 | A4:3!', 'F69'], ['E5:2! D5:1 | C5:3!', 'Am9'], ['C5:1! G4:2 | A4:3!', 'Bb9']]),
  K: theme('C5:1! A4:2 | Bb4:3! | A4:1! F4:2 | G4:3! | F4:1! A4:2 | C5:3!', ['Gm9 Bb9 Dm9', 'Csus Gm9 FA'],
    [['Bb4:1! A4:2 | G4:3!', 'Csus'], ['D5:1! C5:2 | A4:3!', 'F69'], ['C5:1! G4:2 | A4:3!', 'Bb9']], '| | | _:1 D5:1 F5:1 | | | | _:1 F5:1 D5:1')
}
// Which tune follows which; r gives it to the reed, - is a breath. Then the keys, as steps from F.
const FORMS = ['A B - Cr A', 'F D - Kr E', 'E A - Br J', 'C B - Fr D', 'H A - Cr K', 'J E - Ar H', 'K H - Br F', 'D J - Hr C'].map(f => f.split(' ')), KEYS = [0, -3, 2, -5, -2], BREATHS = ['Gm9 Csus', 'Bb9 Am9', 'Db9 Eb69', 'Eb9 Csus'].map(f => f.split(' '))
// The left hand, over the six beats of a chord: [beat, which note of the chord]. No bar is marked harder than another.
// the piano's next first note, in F
const first = plan => THEMES[plan.find(p => p !== '-' && !p[1])?.[0]]?.body[0].pitch
const HANDS = { roll: [[0, 0], [.2, 2], [.45, 3], [2, 4]], ripple: [[0, 0], [1, 2], [2, 3], [4, 4]], rock: [[0, 0], [1, 3], [3, 2], [4, 4]], lean: [[0, 0], [.22, 2], [2, 3], [4, 4]] }

export function phrase({ n, random, frame, hour, last }) {
  const h = hour < 4 ? hour + 24 : hour, night = smooth(21.5, 25, h) + (1 - smooth(4.5, 7, h)), morning = smooth(6, 8, h) * (1 - smooth(10.5, 13, h)), ms = frame.local.ms
  const wet = Math.max(0, ...(frame.today?.sky?.showers ?? []).map(([a, b]) => smooth(a - 6e4, a + 12e4, ms) * (1 - smooth(b - 6e4, b + 12e4, ms)))), hush = clamp(night + .35 * wet)
  const full = 1 + .085 * Math.min(smooth(18, 20.5, h) + (1 - smooth(4.5, 7, h)), 1) // the later it is the fewer the notes, so each may be a little fuller
  const r = (...k) => random(...k, n), pick = (list, ...k) => list[Math.floor(r(...k) * list.length)], mind = { ...(last?.mind ?? { key: 0, plan: [], forms: [], top: 69, inner: 60, air: [53, 60], seen: {} }) }
  // a new round: other tunes, and a neighbouring key, lower late at night
  if (!mind.plan.length) {
    const near = KEYS.filter(k => k !== mind.key && Math.abs(k - mind.key) <= 5 && (k < 1 || r('up') > night)), within = i => near.filter(k => Math.abs(first(FORMS[i]) + k - mind.top) <= 12)
    const forms = FORMS.map((_, i) => i).filter(i => !mind.forms.includes(i)), easy = last ? forms.filter(i => within(i).length) : forms, form = pick(easy.length ? easy : forms, 'form'), reach = within(form)
    mind.plan = last ? ['-', ...FORMS[form]] : FORMS[form]; mind.forms = [...mind.forms, form].slice(-3); mind.key = last ? pick(reach.length ? reach : near, 'key') : night > .5 ? -3 : 0
  }
  const [now, ...plan] = mind.plan; mind.plan = plan
  const beat = 60 / (60 - 7 * hush + 1.5 * (r('pace') - .5)), notes = [], breath = now === '-', bars = breath ? 4 : 8, whole = bars * 3
  // time gives a little at the turn of a phrase and at its end
  const when = [0]; for (let i = 0; i < whole * 4 + 8; i++) { const b = i / 4; when.push(when[i] + beat / 4 * (1 + .03 * smooth(2, 0, b) + .05 * smooth(10, 12, b) * smooth(13.5, 12, b) + .09 * smooth(whole - 4, whole - .5, b))) }
  const clock = b => { const i = Math.floor(b * 4); return when[i] + (when[i + 1] - when[i]) * (b * 4 - i) }
  const rest = breath ? 0 : beat * (.5 * r('wait') + 2 * hush * r('wait more'))
  let count = 0; const add = (voice, at, p, beats, loud, late = 0) => { const k = count++, a = Math.max(0, clock(at) + late + .022 * (r('late', k) - .3)), z = clock(Math.min(whole, at + beats)) + (at + beats >= whole ? rest : 0); notes.push({ voice, at: +a.toFixed(3), pitch: p, seconds: +Math.max(.4, z - a).toFixed(3), loud: +clamp(loud * full * (.93 + .14 * r('loud', k)), .04, .9).toFixed(3) }) }

  // --- what is under the tune
  const t = THEMES[now[0]], reed = now[1] === 'r' && !(night > .6 && r('late reed') < .5), seen = mind.seen[now[0]] ?? {}, other = (len, was, ...k) => len < 2 ? 0 : was === undefined ? Math.floor(r(...k) * len) : (was + 1 + Math.floor(r(...k) * (len - 1))) % len
  const under = breath ? 0 : other(t.under.length, seen.under, 'under'), end = breath ? 0 : other(t.ends.length, seen.end, 'end'), chords = (breath ? pick(BREATHS, 'breath') : [...t.under[under], t.ends[end].chord]).map(c => CHORDS[c].map((p, i) => { const q = p + mind.key; return i === 0 && q < 36 ? q + 12 : q }).sort((a, b) => a - b))
  const hand = breath || r('hand') < .25 + .6 * hush ? 'roll' : pick(['ripple', 'rock', 'lean', 'ripple'], 'which hand'), inside = !breath && !reed && r('inside') < .5 - .35 * hush
  const held = mind.air.map(p => ({ p, at: 0 })), airy = (breath ? .36 : .24 + .1 * r('airy')) - .02 * hush // two long notes, each going to the nearest note of the next chord, or staying
  chords.forEach((c, i) => {
    const at = i * 6, style = hand !== 'roll' && i === chords.length - 1 ? 'ripple' : hand
    mind.air = held.map((v, j) => { const q = [...c.slice(1), c[1] + 12].filter(p => p >= 48 + 7 * j && p <= 59 + 6 * j && !c.some(z => Math.abs(p - z) === 1 || Math.abs(p - z) === 13) && !(j && Math.abs(p - held[0].p) < 3)).sort((a, b) => Math.abs(a - v.p) - Math.abs(b - v.p))[0] ?? v.p; if (q !== v.p || !i) { if (i) add('air', v.at, v.p, at - v.at - (Math.abs(q - v.p) === 1 ? .6 : 0), airy); v.p = q; v.at = at } return v.p })
    if (i === chords.length - 1) for (const v of held) add('air', v.at, v.p, whole - v.at, airy)
    const there = r('leave', i) < .8 ? HANDS[style].findIndex(([, k], j) => j && j < 3 && mind.air.includes(c[k])) : -1 // what the air already holds, the hand may leave out
    HANDS[style].forEach(([b, k], j) => { if (j !== there && (c[k] || b > 1)) add('hand', at + b, c[k] ?? c[1], 6 - b, ((k ? .27 : .28) - .03 * hush) * (b < 1 && !breath && [...t.body, ...t.ends[end].notes].some(x => x.at === at) ? .78 : 1)) })
    if (inside) { const q = c.slice(1).filter(p => p > 51).sort((a, b) => Math.abs(a - mind.inner) - Math.abs(b - mind.inner))[0]; mind.inner = q; add('reed', at + (i ? .6 : 1), q, i ? 5.4 : 5, .17) }
  })

  // --- the tune
  if (breath) { // a thought of the tune to come, or nothing
    const next = THEMES[plan[0]?.[0]]; if (next && plan[0][1] !== 'r' && r('thought') < .3 * (1 - hush)) { const p = chords[1].at(-1) + 12; if (Math.abs(p - mind.top) <= 9) { add('piano', 7, p, 5, .3); mind.top = p } }
  } else {
    const less = r('less') < (seen.how && seen.how !== 'all' ? .12 : .34) + .55 * hush, bare = less && !reed && 'AEF'.includes(now[0]) && r('bare') < .5, ask = less && !bare, how = bare ? 'bare' : ask ? 'ask' : 'all'
    let line = [...t.body.filter(x => !ask || x.at < 12), ...(ask && r('unanswered') < hush * .6 ? [] : t.ends[end].notes)].map(x => ({ ...x, pitch: x.pitch + mind.key })) // the question and the end, with room between; or late at night only the question
    if (bare) line = line.filter(x => x.main).map((x, i, l) => ({ ...x, beats: Math.min(4.5, (l[i + 1]?.at ?? 24) - x.at) }))
    else line = line.flatMap((x, i, l) => {
      const y = l[i + 1], c = chords[Math.floor(x.at / 6)], free = p => !c.some(q => Math.abs(p - q) === 1 || Math.abs(p - q) === 13)
      if (y && x.beats === 2 && y.beats === 1 && y.at === x.at + 2 && r('linger', i) < .2) { l[i + 1] = { ...y, at: y.at + .5, beats: .5 }; return [{ ...x, beats: 2.5 }] } // the little note comes late
      if (y && x.beats === 3 && y.at === x.at + 3 && Math.abs(y.pitch - x.pitch) >= 3 && Math.abs(y.pitch - x.pitch) <= 4 && r('by step', i) < .25) { const up = Math.sign(y.pitch - x.pitch), p = [x.pitch + 2 * up, x.pitch + up].find(p => [0, 2, 4, 5, 7, 9, 10].includes((p - mind.key - 5 + 120) % 12) && free(p)); if (p) return [{ ...x, beats: 2 }, { ...x, at: x.at + 2, beats: 1, pitch: p, main: false }] } // a third filled in
      return [x]
    })
    const above = line.map(x => x.at < 12 ? { ...x, pitch: x.pitch + 12 } : x), high = !reed && less && r('high') < .35 + .3 * morning && above.every(x => x.pitch <= 86) && above.every((x, i) => Math.abs(x.pitch - (i ? above[i - 1].pitch : mind.top)) <= 12); if (high) line = above // asked up high, answered at home
    const peak = Math.max(...line.map(x => x.pitch)), voice = reed ? 'reed' : 'piano'
    line.forEach((x, i) => add(voice, x.at, x.pitch, x.beats + (reed ? .06 : .25), (reed ? .38 : .47) + .012 * (x.pitch - peak) + (x.main ? .02 : -.04) - (x.at % 6 ? 0 : .03) - .07 * hush + .03 * morning - (high && x.at < 12 ? .08 : 0) - .15 * (i ? smooth(2, 6, x.at - line[i - 1].at) : 0), reed ? 0 : .012)) // the longer the rest before it, the softer it comes in
    if (!reed) mind.top = line.at(-1).pitch
    else if (r('echo') < .8 - .6 * hush) { const e = t.echo.map(x => ({ ...x, pitch: x.pitch + mind.key })), to = (first(plan) ?? 99) + mind.key; if (e.length && e.every(x => x.pitch - to <= 12) && Math.abs(e[0].pitch - mind.top) <= 12) { for (const x of e) if (!chords[Math.floor(x.at / 6)].some(q => Math.abs(x.pitch - q) === 13)) { add('piano', x.at, x.pitch, x.beats + 1, .3 - .04 * hush); mind.top = x.pitch } } }
    mind.seen = { ...mind.seen, [now[0]]: { under, end, how } }
  }
  notes.sort((a, b) => a.at - b.at)
  return { seconds: +(clock(whole) + rest).toFixed(3), notes, mind }
}

// ---- The instruments
// The piano is made once: felt hammers, two strings to a note a hair apart, every partial with its own dying away.
const RATE = 24000, FIRST = 34, GAP = 5, LAST = 94
function strings(ac, p, dull = 1900) {
  const f = 440 * 2 ** ((p - 69) / 12), n = Math.floor(RATE * clamp(8.5 - (p - 36) * .07, 4.5, 8.5)), b = ac.createBuffer(1, n, RATE), d = b.getChannelData(0), life = 4.6 * 2 ** (-(p - 48) / 22)
  for (let k = 1; k <= 9; k++) {
    const g = f * k * Math.sqrt(1 + .00035 * k * k); if (g > dull * 2.2) break
    const a = k ** -1.25 * Math.exp(-.22 * (k - 1)) * (k === 7 ? .3 : 1) / (1 + (g / dull) ** 2)
    for (const [cents, part, slow] of [[-.7, .55, .7], [.8, .45, 1.9]]) { // one string dies early, the other sings on
      const w = 2 * Math.PI * g * 2 ** (cents / 1200) / RATE, q = Math.exp(-1 / (RATE * life * slow / (1 + .42 * (k - 1)))), c = 2 * q * Math.cos(w), qq = q * q; let y1 = 0, y2 = -a * part * Math.sin(w) / q
      for (let i = 0; i < n; i++) { d[i] += y1; const y = c * y1 - qq * y2; y2 = y1; y1 = y }
    }
  }
  const rise = RATE * .014, fall = RATE * .8; for (let i = 0; i < rise; i++) d[i] *= .5 - .5 * Math.cos(Math.PI * i / rise); for (let i = 0; i < fall; i++) d[n - 1 - i] *= smooth(0, fall, i)
  let m = 0; for (let i = 0; i < RATE * .3; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= .5 / m
  return b
}
export function prepare(ac) {
  const keys = [], low = []; for (let p = FIRST; p <= LAST; p += GAP) { keys.push(p < 54 ? null : strings(ac, p)); if (p < 72) low.push(strings(ac, p, 700)) } // the left hand has softer hammers
  const pair = list => [1, .3].map(k => ac.createPeriodicWave(new Float32Array(list.length + 1), new Float32Array([0, ...list.map(v => v * k)]), { disableNormalization: true })) // a strong one and a faint one beside it: a shimmer, not a wobble
  return { keys, low, reed: pair([1, .16, .34, .07, .13, .03, .05, .01, .02]), air: pair([.95, .22, .06, .02]) }
}
function piano({ ac, to, kit, when, pitch, seconds, loud }, keys = kit.keys) {
  const i = clamp(Math.round((pitch - FIRST) / GAP), keys.findIndex(Boolean), keys.length - 1), s = ac.createBufferSource(), soft = keys === kit.keys && ac.createBiquadFilter(), g = ac.createGain(), f = 440 * 2 ** ((pitch - 69) / 12), end = when + seconds
  s.buffer = keys[i]; s.playbackRate.value = 2 ** ((pitch - FIRST - GAP * i) / 12); if (soft) { soft.type = 'lowpass'; soft.Q.value = .4; soft.frequency.value = f * 1.5 + 450 + 2400 * loud }
  g.gain.setValueAtTime(loud ** 1.25 * 2 ** (-Math.max(0, pitch - 69) / 30), when); g.gain.setTargetAtTime(0, end, keys === kit.low ? .5 : .32); (soft ? s.connect(soft) : s).connect(g).connect(to); s.start(when); s.stop(end + 3)
}
// The reed: between a clarinet and a small accordion, two tongues a few cents apart, the vibrato late and slight.
function reed({ ac, to, kit, when, hz, seconds, loud }) {
  const g = ac.createGain(), soft = ac.createBiquadFilter(), shake = ac.createOscillator(), depth = ac.createGain(), end = when + seconds, peak = loud ** 1.2, stop = end + 1.5, rise = Math.min(.3, seconds * .3)
  soft.type = 'lowpass'; soft.Q.value = .3; soft.frequency.setValueAtTime(hz * 1.2 + 260, when); soft.frequency.linearRampToValueAtTime(hz * 1.4 + 420 + 900 * loud, when + rise * 1.6)
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak * .82, when + rise); g.gain.linearRampToValueAtTime(peak, when + Math.max(rise + .05, seconds * .55)); g.gain.linearRampToValueAtTime(peak * .8, end); g.gain.setTargetAtTime(0, end, .16)
  shake.frequency.value = 4.7; depth.gain.setValueAtTime(0, when); depth.gain.setValueAtTime(0, when + Math.min(.7, seconds * .5)); depth.gain.linearRampToValueAtTime(5, when + Math.max(1.4, seconds * .8)); shake.connect(depth)
  for (const i of [0, 1]) { const o = ac.createOscillator(); o.setPeriodicWave(kit.reed[i]); o.frequency.value = hz; o.detune.value = i * 6; depth.connect(o.detune); o.connect(soft); o.start(when); o.stop(stop) }
  soft.connect(g).connect(to); shake.start(when); shake.stop(stop)
}
// The air of the room: a chord's outline, arriving after the piano and leaving after it.
function air({ ac, to, kit, when, hz, seconds, loud }) {
  const g = ac.createGain(), end = when + seconds
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(loud, when + Math.min(1.8, seconds * .6)); g.gain.setTargetAtTime(0, end + .4, .7)
  for (const i of [0, 1]) { const o = ac.createOscillator(); o.setPeriodicWave(kit.air[i]); o.frequency.value = hz; o.detune.value = i * 7; o.connect(g); o.start(when); o.stop(end + 4.8) }
  g.connect(to)
}
export const voices = {
  piano: { pan: .1, room: .42, level: .88, play: piano },
  hand: { pan: -.14, room: .38, level: .68, play: note => piano(note, note.kit.low) },
  reed: { pan: .28, room: .55, level: .22, play: reed },
  air: { pan: -.2, room: .6, level: .12, play: air }
}
