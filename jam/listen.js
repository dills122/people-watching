// Nobody here can hear, so this writes the music down, records it and measures it.
//   npm run listen -- <id> 18:30 [day] [seconds]   -> runs/<id>/music-1830.m4a (to play) and music-1830.png (to look at)
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { open } from './chrome.js'
import { chance } from './music.js'
import { buildWorld, instant } from './runtime.js'
import { load } from './scene.js'

const [id, clock = '19:00', dayText = '60', lengthText = '90'] = process.argv.slice(2), day = +dayText, seconds = +lengthText, RATE = 48000
const { manifest, folder, default: definition } = await load(id), file = join(folder, 'music.js'), music = await import(pathToFileURL(file))
const world = buildWorld(manifest, definition), out = resolve(import.meta.dirname, '../runs', id); mkdirSync(out, { recursive: true })
let wrong = 0
const say = (ok, text) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${text}`); if (!ok) { wrong++; process.exitCode = 1 } }

// ---- The score, as notes
function score(clock, day, seconds) {
  const from = instant(manifest, day, clock), random = chance(manifest.seed, world.at(from)), phrases = []; let at = 0, last
  for (let n = 0; at < seconds; n++) { const frame = world.at(from + Math.floor(at * 1000)); last = music.phrase({ n, random, frame, hour: frame.local.hour, last }); phrases.push({ at, seconds: last.seconds, notes: last.notes }); at += last.seconds; assert.ok(last.seconds > 0 && n < 5000, 'A phrase must last') }
  return phrases
}
const flat = phrases => phrases.flatMap(p => p.notes.map(x => ({ ...x, when: p.at + x.at }))).sort((a, b) => a.when - b.when)
const mine = score(clock, day, seconds), notes = flat(mine).filter(x => x.when < seconds)
assert.deepEqual(score(clock, day, seconds), mine, 'The same minute must bring the same music'); say(true, 'the same minute brings the same music')
const names = Object.keys(music.voices), hours = ['06:00', '09:00', '13:00', '17:00', '20:00', '23:00', '02:00'], day20 = hours.map(h => score(h, day, 1200))
const bad = [...day20.flat(), ...mine].flatMap(p => [p.seconds >= 3 && p.seconds <= 45 ? '' : `a phrase of ${p.seconds} s`, ...p.notes.map(x => names.includes(x.voice) && x.at >= 0 && x.at < p.seconds && x.seconds > 0 && x.seconds < 40 && x.pitch >= 24 && x.pitch <= 100 && x.loud > 0 && x.loud <= 1 ? '' : JSON.stringify(x))]).filter(Boolean)
say(!bad.length, `every note makes sense over seven hours of the day${bad.length ? ': ' + bad.slice(0, 3).join(' ') : ''}`)
const rub = list => { let bad = 0, all = 0; for (let i = 0; i < list.length; i++) { all += list[i].seconds; for (let j = i + 1; j < list.length && list[j].when < list[i].when + list[i].seconds; j++) { const both = Math.min(list[i].when + list[i].seconds, list[j].when + list[j].seconds) - list[j].when, gap = Math.abs(list[i].pitch - list[j].pitch); if (both > .3 && (gap === 1 || gap === 13)) bad += both } } return 100 * bad / Math.max(1, all) }
const lead = list => list.filter(x => x.voice === music.lead), steps = list => list.slice(1).map((x, i) => Math.abs(x.pitch - list[i].pitch))
const shape = p => { const l = p.notes.filter(x => x.voice === music.lead); return l.map((x, i) => i ? `${x.pitch - l[i - 1].pitch}@${(x.at - l[i - 1].at).toFixed(1)}` : 'x').join(' ') }
console.log('\nhour    notes a minute   melody notes a minute   melody pitch   steps of a tone or less   biggest leap   semitone clashes   tunes in 20 min')
hours.forEach((h, i) => {
  const list = flat(day20[i]), l = lead(list), s = steps(l), tunes = day20[i].map(shape).filter(t => t !== ''), mid = l.map(x => x.pitch).sort((a, b) => a - b)
  console.log(`${h} ${(list.length / 20).toFixed(0).padStart(13)} ${(l.length / 20).toFixed(0).padStart(21)} ${`${mid[0] ?? '-'} to ${mid.at(-1) ?? '-'}`.padStart(18)} ${(Math.round(100 * s.filter(x => x <= 2).length / Math.max(1, s.length)) + '%').padStart(21)} ${String(Math.max(0, ...s)).padStart(20)} ${(rub(list).toFixed(1) + '%').padStart(17)} ${`${new Set(tunes).size} different of ${tunes.length}`.padStart(24)}`)
})
console.log()

// ---- The recording
const bundle = (await build({ stdin: { resolveDir: folder, contents: `
  import * as music from ${JSON.stringify(file)}
  import { orchestra } from ${JSON.stringify(resolve(import.meta.dirname, 'music.js'))}
  window.record = async (notes, seconds) => {
    const ac = new OfflineAudioContext(2, ${RATE} * seconds, ${RATE}), a = performance.now(), band = orchestra(ac, music, ac.destination), ready = performance.now() - a
    for (const n of notes) band.note(n)
    const b = performance.now(), sound = await ac.startRendering(), spent = performance.now() - b, pcm = new Int16Array(sound.length * 2)
    window.floats = [0, 1].map(c => sound.getChannelData(c)); let over = 0, wrong = 0
    for (let i = 0; i < sound.length; i++) for (let c = 0; c < 2; c++) { const v = floats[c][i]; if (!Number.isFinite(v)) wrong++; pcm[i * 2 + c] = Math.max(-1, Math.min(1, v || 0)) * 32767 }
    window.bytes = new Uint8Array(pcm.buffer); return { ready, spent, wrong, size: bytes.length }
  }
  window.part = (from, to) => { let s = ''; for (let i = from; i < to; i += 32768) s += String.fromCharCode(...bytes.subarray(i, Math.min(to, i + 32768))); return btoa(s) }` }, format: 'iife', write: false, bundle: true })).outputFiles[0].text
const page = await open('about:blank', { width: 1600, height: 1000, ready: 'true' })
let pcm, made
try {
  await page.run(bundle + ';0'); made = await page.run(`record(${JSON.stringify(notes)}, ${seconds})`)
  const parts = []; for (let i = 0; i < made.size; i += 3 << 20) parts.push(Buffer.from(await page.run(`part(${i}, ${Math.min(made.size, i + (3 << 20))})`), 'base64')); pcm = Buffer.concat(parts)
  if (page.problems.size) say(false, [...page.problems].join('\n'))

  // ---- Measuring it
  const all = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2), N = all.length / 2, side = c => Float64Array.from({ length: N }, (_, i) => all[i * 2 + c] / 32767), ears = [side(0), side(1)], db = x => 10 * Math.log10(Math.max(1e-12, x))
  const filter = (x, b, a) => { const y = new Float64Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = x[i]; y2 = y1; y[i] = y1 = v } return y }
  const heard = ears.map(x => filter(filter(x, [1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, .73248077421585]), [1, -2, 1], [-1.99004745483398, .99007225036621])) // as loud as people hear it
  const block = RATE * .4, hop = RATE * .1, moments = []
  for (let i = 0; i + block <= N; i += hop) { let p = 0; for (const h of heard) for (let k = i; k < i + block; k += 2) p += h[k] ** 2; moments.push(p / (block / 2)) }
  const mean = l => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), lufs = p => db(p) - .691, gate = mean(moments.filter(p => lufs(p) > -70)), loud = lufs(mean(moments.filter(p => lufs(p) > -70 && p > gate / 10)))
  const peak = db(Math.max(...ears.map(x => x.reduce((m, v) => Math.max(m, v * v), 0)))), top = Math.max(...moments.map(lufs)); let quiet = 0, run = 0; for (const p of moments.slice(0, -10)) { run = lufs(p) < loud - 24 ? run + .1 : 0; quiet = Math.max(quiet, run) }
  let jump = 0, jumpAt = 0; for (let i = 20; i < moments.length; i++) { const before = Math.max(lufs(mean(moments.slice(i - 20, i - 4))), loud - 12), up = lufs(moments[i]) - before; if (up > jump) { jump = up; jumpAt = i / 10 } }
  // Spectrum, 4096 samples at a time.
  const F = 4096, cos = Float64Array.from({ length: F / 2 }, (_, i) => Math.cos(2 * Math.PI * i / F)), sin = Float64Array.from({ length: F / 2 }, (_, i) => -Math.sin(2 * Math.PI * i / F)), columns = [], sum = new Float64Array(F / 2)
  const fft = re => { const im = new Float64Array(F); for (let i = 1, j = 0; i < F; i++) { let b = F >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) [re[i], re[j]] = [re[j], re[i]] } for (let s = 2; s <= F; s <<= 1) for (let i = 0; i < F; i += s) for (let k = 0, h = s >> 1, t = F / s; k < h; k++) { const a = i + k, b = a + h, c = cos[k * t], d = sin[k * t], x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y } return re.subarray(0, F / 2).map((r, i) => r * r + im[i] * im[i]) }
  const every = Math.floor(N / 780); for (let i = 0; i + F <= N; i += every) { const p = fft(Float64Array.from({ length: F }, (_, k) => (ears[0][i + k] + ears[1][i + k]) / 2 * (.5 - .5 * Math.cos(2 * Math.PI * k / F)))); p.forEach((v, k) => { sum[k] += v }); columns.push(p) }
  const total = sum.reduce((a, b) => a + b, 0), band = (lo, hi) => 100 * sum.reduce((a, v, k) => { const f = k * RATE / F; return f >= lo && f < hi ? a + v : a }, 0) / total
  // A click is a step: far more bend in one millisecond than in the ones around it.
  const clicks = [], ms = 48; for (const x of ears) { const bend = []; for (let i = 0; i + ms <= N - 3; i += ms) { let m = 0; for (let k = i; k < i + ms; k++) m = Math.max(m, Math.abs(x[k + 3] - 3 * x[k + 2] + 3 * x[k + 1] - x[k])); bend.push(m) } for (let i = 30; i < bend.length - 30; i++) { const near = [...bend.slice(i - 30, i - 2), ...bend.slice(i + 3, i + 31)].sort((a, b) => a - b)[50]; if (bend[i] > .004 && bend[i] > near * 6) clicks.push((i / 1000).toFixed(2)) } }
  const balance = db(mean([...ears[0].filter((_, i) => i % 7 === 0)].map(v => v * v))) - db(mean([...ears[1].filter((_, i) => i % 7 === 0)].map(v => v * v)))
  say(!made.wrong, 'the sound is sound'); say(loud > -24.5 && loud < -21.5, `as loud as the others: ${loud.toFixed(1)} LUFS (aim -23, from -24.5 to -21.5). Set it with level`)
  say(peak <= -6, `never near the ceiling: peak ${peak.toFixed(1)} dB (at most -6)`); say(top <= loud + 7, `no loud spells: the loudest moment is ${(top - loud).toFixed(1)} above the whole (at most 7)`)
  say(jump <= 9, `nothing startles: the biggest swell is ${jump.toFixed(1)} dB, ${jumpAt.toFixed(1)} s in (at most 9)`); say(quiet <= 6, `it doesn't die: the longest near-silence is ${quiet.toFixed(1)} s (at most 6)`)
  say(band(3000, 24000) <= 2, `nothing harsh: ${band(3000, 24000).toFixed(2)}% above 3 kHz (at most 2)`); say(band(0, 45) <= 4, `no rumble: ${band(0, 45).toFixed(1)}% below 45 Hz (at most 4)`)
  say(!clicks.length, `no clicks${clicks.length ? `: ${clicks.length}, at ${[...new Set(clicks)].slice(0, 8).join(', ')} s` : ''}`); say(Math.abs(balance) <= 3, `both ears: ${Math.abs(balance).toFixed(1)} dB apart (at most 3)`)
  const speed = seconds * 1000 / made.spent; say(speed >= 10 && made.ready < 400, `light to play: ${speed.toFixed(0)} times faster than it sounds (at least 10, echo included), ready in ${made.ready.toFixed(0)} ms (at most 400)`)
  console.log(`     where the sound is: ${[[0, 120], [120, 300], [300, 800], [800, 2000], [2000, 24000]].map(([a, b]) => `${a}-${b} Hz ${band(a, b).toFixed(0)}%`).join(', ')}`)

  // ---- A picture of it
  const rows = 200, picture = columns.map(p => Array.from({ length: rows }, (_, r) => { const a = 40 * 400 ** (r / rows), b = 40 * 400 ** ((r + 1) / rows), i = Math.floor(a * F / RATE), j = Math.max(i + 1, Math.ceil(b * F / RATE)); let m = 0; for (let k = i; k < j; k++) m = Math.max(m, p[k]); return Math.round(Math.max(0, Math.min(255, (db(m) + 45) * 3.2))) }))
  await page.run(`(() => { document.body.style.margin = 0; const c = document.createElement('canvas'); c.width = 1600; c.height = 1000; document.body.replaceChildren(c); const g = c.getContext('2d'), X = t => 20 + t / ${seconds} * 1560
    g.fillStyle = '#10131c'; g.fillRect(0, 0, 1600, 1000); g.font = '15px sans-serif'
    const notes = ${JSON.stringify(notes)}, names = ${JSON.stringify(names)}, Y = p => 560 - (p - 28) / 68 * 520, colour = v => v === ${JSON.stringify(music.lead)} ? '#ffd166' : 'hsl(' + (190 + names.indexOf(v) * 47) % 360 + ' 60% 62%)'
    for (let p = 36; p < 97; p += 12) { g.fillStyle = '#ffffff14'; g.fillRect(20, Y(p), 1560, 1); g.fillStyle = '#ffffff70'; g.fillText('C' + (p / 12 - 1), 2, Y(p) - 3) }
    for (const at of ${JSON.stringify(mine.map(p => p.at))}) { g.fillStyle = '#ffffff20'; g.fillRect(X(at), 30, 1, 540) }
    for (const n of notes) { g.globalAlpha = .25 + .75 * n.loud; g.fillStyle = colour(n.voice); g.fillRect(X(n.when), Y(n.pitch) - 3, Math.max(3, n.seconds / ${seconds} * 1560 - 1), 6) } g.globalAlpha = 1
    names.forEach((n, i) => { g.fillStyle = colour(n); g.fillText(n + (n === ${JSON.stringify(music.lead)} ? ' (melody)' : ''), 30 + i * 170, 22) })
    const s = ${JSON.stringify(picture)}; s.forEach((col, i) => col.forEach((v, r) => { g.fillStyle = 'rgb(' + v + ',' + Math.round(v * v / 255 * .8) + ',' + Math.round(90 * (1 - v / 255) * v / 90) + ')'; g.fillRect(20 + i * 1560 / s.length, 860 - r * 1.35, 1560 / s.length + 1, 2) }))
    g.fillStyle = '#ffffff70'; for (const f of [100, 1000, 10000]) g.fillText(f + ' Hz', 24, 860 - Math.log(f / 40) / Math.log(400) * 270)
    const l = ${JSON.stringify(moments.map(p => +lufs(p).toFixed(1)))}; g.strokeStyle = '#9fd8cb'; g.beginPath(); l.forEach((v, i) => g.lineTo(X(i / 10), 985 - Math.max(0, v + 60) * 2.2)); g.stroke(); g.fillText('loudness', 24, 885); return 1 })()`)
  const stem = join(out, 'music-' + clock.replace(':', '')); await page.shot(stem + '.png')
  const head = Buffer.alloc(44); head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40)
  writeFileSync(stem + '.wav', Buffer.concat([head, pcm])); execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '160000', stem + '.wav', stem + '.m4a']); rmSync(stem + '.wav')
  console.log(`${wrong ? wrong + ' to put right' : 'All good'}. Wrote ${stem}.m4a and .png`)
} finally { await page.close() }
