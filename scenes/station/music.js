// Music for the station: a piano with felt between the hammers and the strings, and hushed strings that come and go like light through the tall windows.
// Six tunes. Each asks and answers, rests, comes back a little changed, and makes way for another. No beat to tap to, and all the time in the world.
export const title = 'Plenty of Time', lead = 'piano'
export const level = 1.46, room = { seconds: 4.2, dark: 0.72 }

const TAU = 2 * Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

// ---- the tunes ----
// Chords by their place in the key: the bass, then the notes above it, the one that matters most first. In half steps above the key note.
const CHORDS = {
  I: [0, [4, 11, 7, 2]], I6: [0, [4, 9, 7, 2]], ii: [2, [5, 0, 9]], II: [2, [6, 0, 4, 9]], iii: [4, [7, 2, 11]], IV: [5, [9, 4, 0, 7]], IV6: [5, [9, 2, 0, 7]],
  V: [7, [5, 0, 2, 9]], V6: [7, [11, 4, 2]], vi: [9, [0, 7, 4]]
}
// Four bars of four slow beats. A note: when it comes, how high above the key note, how long it is meant, and 1 if the tune can do without it. `end`: another way to finish.
const half = (chords, tune, end) => ({ chords: chords.split(' '), tune, end })
const THEMES = {
  time: [ // it leans down, looks up, and has not decided; then it has
    half('I vi IV ii', [[0, 4, 2], [2, 2, 1, 1], [3, 4, 1], [4, 11, 2.5], [6.5, 9, 1.5], [8, 4, 2], [10, 5, 1, 1], [11, 7, 1], [12, 5, 3.5]]),
    half('iii IV6 V I', [[0, 7, 2], [2, 9, 1, 1], [3, 7, 1], [4, 14, 2.5], [6.5, 12, 1.5], [8, 9, 2], [10, 7, 1, 1], [11, 5, 1], [12, 4, 3.8]], [[8, 9, 2], [10, 7, 1, 1], [11, 9, 1], [12, 7, 3.8]])],
  windows: [ // high and wide
    half('IV iii ii V', [[0, 16, 3], [3, 14, 1, 1], [4, 11, 3.5], [8, 12, 1], [9, 11, 1, 1], [10, 9, 2], [12, 14, 3.5]]),
    half('vi iii IV6 I', [[0, 16, 3], [3, 14, 1, 1], [4, 11, 3], [7, 12, 1, 1], [8, 14, 3], [11, 12, 1], [12, 7, 3.8]], [[8, 14, 3], [11, 12, 1], [12, 11, 3.8]])],
  bench: [ // low, for the late hours
    half('I6 IV V I', [[0, 0, 1], [1, 2, 1, 1], [2, 7, 2], [4, 9, 3.5], [8, 7, 2], [10, 2, 2], [12, 4, 3.5]]),
    half('I6 IV V I6', [[0, 0, 1], [1, 2, 1, 1], [2, 7, 2], [4, 12, 3], [7, 9, 1, 1], [8, 7, 3], [11, 5, 1, 1], [12, 4, 3.8]], [[8, 7, 2], [10, 5, 2], [12, 2, 3.8]])],
  clock: [
    half('ii V6 I vi', [[0, 5, 2], [2, 4, 1, 1], [3, 9, 1], [4, 11, 3], [7, 9, 1, 1], [8, 7, 2], [10, 2, 2], [12, 4, 3.5]]),
    half('ii V6 IV6 I', [[0, 5, 2], [2, 7, 1, 1], [3, 9, 1], [4, 11, 2], [6, 14, 2], [8, 12, 2], [10, 9, 2], [12, 7, 3.8]], [[8, 12, 2], [10, 9, 1], [11, 7, 1, 1], [12, 4, 3.8]])],
  lamps: [ // with one chord brighter than you expect, as they had them then
    half('I6 II V I', [[0, 7, 2.5], [2.5, 4, 1.5], [4, 6, 2.5], [6.5, 9, 1.5], [8, 7, 2], [10, 5, 2, 1], [12, 4, 3.5]]),
    half('I6 II V I', [[0, 7, 2], [2, 9, 1, 1], [3, 12, 1], [4, 14, 2.5], [6.5, 12, 1.5], [8, 9, 2], [10, 7, 1, 1], [11, 5, 1], [12, 7, 3.8]], [[8, 9, 2], [10, 5, 2], [12, 4, 3.8]])],
  morning: [
    half('I vi IV V', [[0, 4, 1], [1, 7, 1], [2, 14, 2], [4, 12, 3], [7, 11, 1, 1], [8, 9, 2], [10, 7, 2], [12, 9, 3.5]]),
    half('I IV6 iii I', [[0, 4, 1], [1, 7, 1], [2, 14, 2], [4, 12, 3], [7, 14, 1, 1], [8, 11, 3.5], [12, 7, 3.8]], [[8, 11, 3.5], [12, 9, 1, 1], [13, 7, 2.8]])]
}
const HOME = 63   // E flat. By day the music may move up through B flat to F, in the evening down through A flat to D flat: each only a step from the last.
const NEXT = { 0: [-5, -7], '-5': [0, 2], 2: [-5], '-7': [0, -2], '-2': [-7] }
const BREATHS = [['IV', 'V'], ['ii', 'V'], ['vi', 'IV', 'V'], ['IV', 'II', 'V'], ['vi', 'IV', 'ii', 'V']]

// How light it is outside, more or less: the music knows no more of the hour than that.
const DAY = [[0, 0.12], [2, 0], [4.5, 0.05], [7, 0.75], [9, 1], [15, 0.9], [18, 0.65], [20, 0.5], [22, 0.3], [24, 0.12]]
const lightAt = h => { const i = Math.max(0, DAY.findIndex(q => q[0] > h) - 1), [a, u] = DAY[i], [b, v] = DAY[i + 1]; return u + (v - u) * (h - a) / (b - a) }
const falling = frame => Math.max(0, ...(frame.today?.sky?.falls ?? []).map(f => { const s = frame.local.ms / 1000; return smooth(f.from - 60, f.from + 240, s) * smooth(f.to + 300, f.to, s) * (0.5 + 0.5 * f.hard) }))

const pick = (list, u) => { let sum = list.reduce((a, q) => a + q[1], 0) * u; for (const [v, w] of list) if ((sum -= w) < 0) return v; return list.at(-1)[0] }

// What comes next: a tune, whole, perhaps once more in another dress, and room between.
function plan(was, tail, light, wet, u) {
  const gone = was?.gone ?? [], weigh = name => ({ time: 2.4, windows: 0.3 + 2.1 * light, bench: 3 - 2 * light, clock: 2.1, lamps: 2.6 - 1.2 * light, morning: 0.2 + 2.4 * light })[name] * ([0, 0.1, 0.5][gone.indexOf(name)] ?? 1)
  let key = was?.key ?? 0; const stayed = was?.stayed ?? 0, moves = stayed >= 2 && u('move') < 0.55
  if (moves) key = pick(NEXT[key].map(k => [k, k === 0 ? 1.2 : (k === -5 || k === 2 ? light : 1.1 - light) + 0.05]), u('where'))
  // Not a tune that would begin more than an octave from where the last one ended.
  const near = name => tail === undefined || Math.abs(HOME + key + THEMES[name][0].tune[0][1] - tail) <= 12
  const theme = !was ? (light > 0.2 ? 'time' : 'bench') : pick(Object.keys(THEMES).map(name => [name, near(name) ? weigh(name) : 0]), u('theme'))
  const calm = clamp(1 - light + wet * 0.4), dress = (tag, not) => pick([['plain', not ? 0 : 3], ['thin', not === 'thin' ? 0 : 0.3 + 2 * calm], ['sixths', not === 'sixths' ? 0 : not ? 2 : 0.5], ['song', not ? 1.8 : 0]], u(tag))
  const breath = (tag, long) => ({ kind: 'breath', chords: BREATHS[Math.floor((long ? 2 : 0) + u(tag) * (long ? 3 : 2))] }), one = dress('dress'), two = dress('second', one), queue = []
  if (moves) queue.push({ kind: 'breath', chords: ['vi', 'ii', 'V'] }); else queue.push(was ? breath('open', true) : { kind: 'breath', chords: ['IV'] })
  queue.push({ kind: 'tune', half: 0, dress: one }, { kind: 'tune', half: 1, dress: one, end: false })
  if (u('again') < 0.72 - 0.3 * calm) queue.push(breath('between', false), { kind: 'tune', half: 0, dress: two }, { kind: 'tune', half: 1, dress: two, end: u('end') < 0.6 })
  return { theme, key, queue, gone: [theme, ...gone].slice(0, 3), stayed: moves ? 0 : stayed + 1 }
}

// Three string parts for a chord: every part moves as little as it can, keeps clear of the tune, and nobody rubs against anybody.
function voicing(tones, tonic, was, heard) {
  const can = []; for (let p = 49; p <= 66; p++) { const i = tones.indexOf(((p - tonic) % 12 + 12) % 12); if (i >= 0) can.push([p, i]) }
  let best = null, least = 1e9
  for (let a = 0; a < can.length; a++) for (let b = a + 1; b < can.length; b++) for (let c = b + 1; c < can.length; c++) {
    const v = [can[a], can[b], can[c]], p = v.map(q => q[0]), i = v.map(q => q[1]); if (new Set(i).size < 3) continue
    let cost = (i.includes(0) ? 0 : 7) + (i.includes(1) ? 0 : 2) + (p[1] - p[0] < 3 ? 4 : 0) + (p[2] - p[1] < 3 ? 4 : 0) + Math.abs(p[1] - 59) * 0.25 + (p[2] - p[0] > 14 ? 2 : 0)
    if (was) for (let k = 0; k < 3; k++) cost += Math.abs(p[k] - was[k]) * 1.1
    for (const q of heard) for (const x of p) { const gap = Math.abs(q.pitch - x); if (gap === 1 || gap === 13) cost += 9 * q.for; else if (x >= q.pitch && q.tune) cost += 4 }
    if (cost < least) { least = cost; best = p }
  }
  return best
}

export function phrase({ n, random, frame, hour, last }) {
  const light = lightAt(hour), wet = falling(frame), u = (...tag) => random(n, ...tag), calm = clamp(1 - light + wet * 0.4)
  const s = last?.s?.queue.length ? last.s : plan(last?.s, last?.tail, light, wet, (...t) => u('plan', ...t)), [now, ...queue] = s.queue
  const beat = (last?.beat ?? 1.08 + 0.24 * calm) * 0.6 + (1.08 + 0.24 * calm) * 0.4, tonic = HOME + s.key, notes = []
  // So few notes add up to less sound: in the small hours each one is a little fuller, so that it is not lost altogether.
  const fuller = 1 + 0.1 * smooth(0.36, 0.18, light), sway = (tag, by) => (u('sway', tag) - 0.5) * by, add = (voice, at, pitch, beats, loud, more) => notes.push({ voice, at: Math.max(0, at * beat), pitch, seconds: beats * beat, loud: clamp(loud * fuller, 0.03, 0.9), ...more })
  const part = now.kind === 'tune' ? THEMES[s.theme][now.half] : null, chords = (part?.chords ?? now.chords).slice(), heard = []
  // Sometimes the last chord is held a bar longer.
  const linger = u('linger') < (part ? 0.3 + 0.3 * calm : 0.9 * calm - 0.2) ? 1 : 0; for (let i = 0; i < linger; i++) chords.push(chords.at(-1))
  const bars = chords.length

  // ---- the tune
  if (part) {
    const from = now.end && part.end ? part.end[0][0] : 99; let tune = [...part.tune.filter(q => q[0] < from), ...(from < 99 ? part.end : [])].map(q => q.slice())
    if (now.dress === 'thin' || calm > 0.6) tune = tune.filter((q, i) => { if (!q[3] || (now.dress !== 'thin' && u('leave', i) > calm - 0.5)) return true; const before = tune[i - 1]; if (before) before[2] += q[2]; return false })
    // When the strings have it, it lies where violins are sweetest, above everyone else.
    const top = Math.max(...tune.map(q => q[1])), voice = now.dress === 'song' ? 'song' : 'piano', up = now.dress === 'song' && tonic + top > 78 ? -12 : 0
    tune.forEach(([at, step, beats, light1], i) => {
      const pitch = tonic + step + up, final = i === tune.length - 1, height = 1 - (top - step) / 14
      // After a long note has died away the next one starts from where it had got to, not from the top.
      const after = i && tune[i - 1][2] >= 3 ? 0.84 : 1, both = now.dress === 'sixths' ? 0.9 : 1
      const loud = after * both * (0.41 + 0.1 * height - (light1 ? 0.06 : 0) - (final ? 0.05 : 0) - (now.half ? 0.02 : 0) - (at ? 0 : 0.05) + sway('l' + i, 0.06)) * (1 - 0.16 * calm)
      const when = at + (at ? 0.03 : 0.05) + sway('t' + i, 0.05), long = voice === 'song' ? beats + 0.1 : beats + (final ? linger * 2 : 0.15)
      add(voice, when, pitch, Math.min(long, bars * 4 - at), loud); heard.push({ from: at, to: at + beats, pitch, tune: true })
      // the same tune in sixths, as they liked it then: a softer note under the long ones
      if (now.dress === 'sixths' && beats >= 2) { const tones = CHORDS[chords[Math.min(bars - 1, Math.floor(at / 4))]][1], under = [9, 8, 4, 3, 5, 7].map(d => pitch - d).find(p => tones.includes(((p - tonic) % 12 + 12) % 12)); if (under) { add('under', when + 0.03, under, beats, loud * 0.6); heard.push({ from: at, to: at + beats, pitch: under }) } }
    })
    // While the strings have the tune the piano only answers, once.
    if (now.dress === 'song' && now.half) { const [at, step] = tune.at(-1); add('piano', at + 1.55, tonic + step, 2, 0.27); heard.push({ from: at + 1.5, to: at + 3.5, pitch: tonic + step }) }
  }

  // ---- the left hand: the ground, and now and then a note or two above it
  let low = last?.low ?? 44, hand = last?.hand ?? 55; const quiet = now.dress === 'song' ? 0.8 : 1
  chords.forEach((name, b) => {
    const [root, tones] = CHORDS[name], held = b > 0 && chords[b - 1] === name; if (held) return
    const p = [-36, -24, -12].map(o => tonic + root + o).filter(p => p >= 37 && p <= 50).sort((x, y) => Math.abs(x - low) - Math.abs(y - low))[0]; low = p
    const long = (chords[b + 1] === name ? 7.6 : 3.9); add('under', b * 4 + 0.02 + sway('b' + b, 0.04), p, long, (0.26 - (b ? 0 : 0.04) - 0.03 * calm + sway('bl' + b, 0.04)) * (1 - 0.2 * calm) * quiet)
    const v = u('hand', b), above = v < 0.34 + 0.3 * calm ? [] : v < 0.74 ? [2] : v < 0.87 ? [1.5] : [1, 2.5], can = []
    for (let q = p + 7; q <= 62; q++) if (tones.includes(((q - tonic) % 12 + 12) % 12) && q >= 50) can.push(q)
    above.forEach((at, i) => { const free = can.filter(q => !(i && q === hand) && !heard.some(h => h.from < b * 4 + 4 && h.to > b * 4 + at && [0, 1, 13].includes(Math.abs(h.pitch - q)))).sort((x, y) => Math.abs(x - hand - i * 3) - Math.abs(y - hand - i * 3)), q = free[!i && u('tone', b) < 0.3 ? 1 : 0] ?? free[0]; if (q === undefined) return; hand = q; add('under', b * 4 + at + sway('a' + b + i, 0.06), q, 3.8 - at, (0.2 + sway('al' + b + i, 0.04)) * (1 - 0.2 * calm) * quiet); heard.push({ from: b * 4 + at, to: b * 4 + 3.8, pitch: q }) })
  })

  // ---- the strings: they step back while the tune speaks and come up under its last long note
  const come = u('come'), there = b => now.kind === 'breath' ? 1 : now.dress === 'song' ? 0.42 : b >= 3 ? 0.85 : now.half ? (come < 0.6 ? 0.25 + 0.2 * b : 0.5) : come < 0.55 ? [0.7, 0.4, 0.25][b] : come < 0.8 ? 0.45 : 0.25, stay = b => Math.min(1, there(b) + (now.kind === 'breath' ? 0 : 0.28 * calm))
  let v = last?.v, open = [null, null, null]
  chords.forEach((name, b) => {
    const much = stay(b), over = heard.filter(q => q.from < b * 4 + 4 && q.to > b * 4).map(q => ({ ...q, for: Math.min(q.to, b * 4 + 4) - Math.max(q.from, b * 4) }))
    if (!(b > 0 && chords[b - 1] === name)) v = voicing(CHORDS[name][1], tonic, v, over)
    v.forEach((p, k) => { // whoever keeps the same note does not start again. When they step back, two of them stay
      if (much < 0.33 && k === 2) { open[k] = null; return }
      if (open[k]?.pitch === p) { open[k].seconds += 4 * beat; return }
      add('strings', b * 4 + (b ? 0.12 * k : 0.05 + 0.1 * k), p, 4 - 0.12 * k, (0.36 + 0.16 * much + (now.kind === 'breath' ? 0.05 * Math.sin(b / bars * Math.PI) : 0) - k * 0.03) * much ** 0.35 * (1 - 0.18 * calm)); open[k] = notes.at(-1) })
  })
  return { seconds: bars * 4 * beat, notes: notes.sort((a, b) => a.at - b.at), theme: s.theme, dress: now.dress ?? now.kind, half: now.half, chords, beat, low, hand, v, tail: notes.filter(q => q.voice === 'piano').at(-1)?.pitch ?? last?.tail, s: { ...s, queue } }
}

// ---- the instruments ----
const RATE = 24000
const noise = seed => { let s = seed | 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296 } }
function transform(re, im) { // from a spectrum to a sound
  const N = re.length, cos = new Float64Array(N / 2), sin = new Float64Array(N / 2); for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(TAU * i / N); sin[i] = Math.sin(TAU * i / N) }
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t } }
  for (let size = 2; size <= N; size <<= 1) { const h = size >> 1, step = N / size; for (let k = 0; k < h; k++) { const c = cos[k * step], d = sin[k * step]; for (let a = k; a < N; a += size) { const b = a + h, x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y } } }
}
// Many players on one note: every overtone is not a line but a small cloud, a little wider the higher it lies. It goes round without a seam. Left and right are different players.
function section(ac, pitch, { cents, bright, tilt, wide, seed }) {
  const N = 1 << 16, re = new Float64Array(N), im = new Float64Array(N), r = noise(seed), f0 = 440 * 2 ** ((pitch - 69) / 12), bin = RATE / N
  for (let n = 1; n * f0 < 4200; n++) {
    const f = n * f0, spread = Math.max(bin * 0.6, f * (2 ** (cents / 1200) - 1)), loud = n ** -tilt * Math.exp(-f / bright) / Math.sqrt(spread)
    for (let k = Math.floor((f - 3 * spread) / bin); k <= (f + 3 * spread) / bin; k++) { if (k < 1) continue
      const a = loud * Math.exp(-(((k * bin - f) / spread) ** 2)), p = r() * TAU, q = wide ? r() * TAU : p, ax = a * Math.cos(p), ay = a * Math.sin(p), bx = a * Math.cos(q), by = a * Math.sin(q); re[k] += ax - by; im[k] += ay + bx; re[N - k] += ax + by; im[N - k] += bx - ay }
  }
  transform(re, im); let sum = 0; for (let i = 0; i < N; i++) sum += re[i] * re[i]; const g = 0.1 / Math.sqrt(sum / N), buffer = ac.createBuffer(2, N, RATE); [re, im].forEach((x, c) => { const d = buffer.getChannelData(c); for (let i = 0; i < N; i++) d[i] = x[i] * g }); return buffer
}
// One struck string, heard through felt. Each overtone dies twice: quickly at first, then slowly, a hair out of tune with itself.
function struck(ac, pitch) {
  const f0 = 440 * 2 ** ((pitch - 69) / 12), life = 3.7 * (262 / f0) ** 0.42, N = Math.ceil(RATE * Math.min(9, life * 3)), buffer = ac.createBuffer(1, N, RATE), d = buffer.getChannelData(0), stiff = 0.00022 * 2 ** ((pitch - 60) / 14)
  for (let n = 1; n <= 18; n++) {
    const f = n * f0 * Math.sqrt(1 + stiff * n * n); if (f > 3400) break
    const loud = Math.exp(-(f - f0) / 780) * Math.abs(Math.sin(Math.PI * n * 0.13)) / Math.sin(Math.PI * 0.13) / n ** 0.55, dies = life / (1 + 0.42 * (n - 1))
    for (const [a, t, by] of [[0.55, dies * 0.28, 1], [0.45, dies, 1.0005]]) { const w = TAU * f * by / RATE, q = Math.exp(-1 / (t * RATE)), c = 2 * q * Math.cos(w), e = q * q; let y1 = 0, y = loud * a * Math.sin(w) * q; for (let i = 1; i < N; i++) { d[i] += y; const next = c * y - e * y1; y1 = y; y = next; if ((i & 8191) === 0 && Math.abs(y) + Math.abs(y1) < 1e-7) break } }
  }
  let sum = 0; const M = Math.floor(RATE * 0.35); for (let i = 0; i < M; i++) sum += d[i] * d[i]; const g = 0.2 / Math.sqrt(sum / M); for (let i = 0; i < N; i++) d[i] *= g * Math.min(1, (N - i) / 6000)
  return buffer
}
export function prepare(ac) {
  return { piano: [38, 44, 50, 56, 62, 68, 74, 80].map(p => [p, struck(ac, p)]), strings: [54, 62].map(p => [p, section(ac, p, { cents: 26, bright: 900, tilt: 0.95, wide: true, seed: 7331 * p })]), song: [58, 65, 73].map(p => [p, section(ac, p, { cents: 7, bright: 760, tilt: 0.8, wide: false, seed: 9173 * p })]) }
}
const nearest = (set, pitch) => set.reduce((a, b) => Math.abs(b[0] - pitch) < Math.abs(a[0] - pitch) ? b : a)

function felt({ ac, to, kit, when, hz, pitch, seconds, loud }) {
  const [base, buffer] = nearest(kit.piano, pitch), rate = 2 ** ((pitch - base) / 12), s = ac.createBufferSource(), soft = ac.createBiquadFilter(), g = ac.createGain(), leave = when + Math.max(0.25, seconds)
  s.buffer = buffer; s.playbackRate.value = rate; soft.type = 'lowpass'; soft.Q.value = 0.2; soft.frequency.value = 420 + 1500 * loud + hz * 0.9
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(loud ** 1.25, when + 0.012 + 0.012 * (1 - loud)); g.gain.setValueAtTime(loud ** 1.25, leave); g.gain.setTargetAtTime(0, leave, 0.34)
  s.connect(soft).connect(g).connect(to); s.start(when); s.stop(Math.min(leave + 2.3, when + buffer.duration / rate + 0.05))
}
function bowed(set, { come, go, dark, open, shake }) {
  return ({ ac, to, kit, when, hz, pitch, seconds, loud }) => {
    const [base, buffer] = nearest(kit[set], pitch), rate = 2 ** ((pitch - base) / 12), s = ac.createBufferSource(), soft = ac.createBiquadFilter(), g = ac.createGain(), arrive = Math.min(come, seconds * 0.45), leave = when + seconds, end = leave + go * 6.5
    s.buffer = buffer; s.loop = true; s.playbackRate.value = rate; soft.type = 'lowpass'; soft.Q.value = 0.3; soft.frequency.automationRate = 'k-rate'
    soft.frequency.setValueAtTime(dark, when); soft.frequency.linearRampToValueAtTime(dark + open * loud + hz * 0.5, when + arrive * 1.6); soft.frequency.setTargetAtTime(dark, leave, go)
    g.gain.setValueAtTime(0, when); g.gain.setTargetAtTime(loud, when, arrive / 2.4); g.gain.setTargetAtTime(0, leave, go)
    if (shake) { const v = ac.createOscillator(), d = ac.createGain(); v.frequency.value = 4.7 + (pitch % 5) * 0.09; d.gain.setValueAtTime(0, when); d.gain.setValueAtTime(0, when + 0.5); d.gain.linearRampToValueAtTime(shake, when + 1.6); v.connect(d).connect(s.detune); v.start(when); v.stop(end) }
    s.connect(soft).connect(g).connect(to); s.start(when, (when * 0.37 + pitch * 0.19) % buffer.duration); s.stop(end)
  }
}
export const voices = {
  piano: { pan: 0.08, room: 0.42, level: 1, play: felt },
  under: { pan: -0.14, room: 0.36, level: 1.12, play: felt },
  strings: { pan: 0, room: 0.6, level: 0.3, play: bowed('strings', { come: 2.4, go: 1.1, dark: 380, open: 1000, shake: 0 }) },
  song: { pan: 0.12, room: 0.55, level: 0.42, play: bowed('song', { come: 0.45, go: 0.28, dark: 420, open: 1100, shake: 9 }) }
}
