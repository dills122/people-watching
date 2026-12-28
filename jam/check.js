// The rules a computer can check.   npm run check -- <id>
// world.js must export cast(frame): everyone who can be seen, as { id, x, y, edge }, in the units of manifest.unitsPerMetre.
// `edge` is true where appearing or vanishing is natural: at a door, a corner, the frame's edge, or behind something.
// The check looks every two seconds, so mark the last 4 metres before such a place.
import assert from 'node:assert/strict'
import { Worker } from 'node:worker_threads'
import { DAY } from '../engine/living-timeline.js'
import { buildWorld } from './runtime.js'
import { load } from './scene.js'
const { manifest, default: definition, cast } = await load(process.argv[2])
assert.equal(typeof cast, 'function', 'world.js must export cast(frame)')
const fresh = () => buildWorld(manifest, definition), epoch = Date.parse(manifest.epoch)
const people = (world, t) => { const list = cast(world.at(t)); assert.equal(new Set(list.map(p => p.id)).size, list.length, 'two people share an id'); return list }

// 1. The same instant is the same however you arrive.
const played = fresh(), spots = [3.21, 9.9, 9.95, 24.5, 41.03].map(d => epoch + Math.floor(d * DAY))
for (let t = epoch; t <= spots.at(-1); t += 7 * 3600_000) played.at(t)
for (const t of [...spots].reverse()) {
  const cold = fresh(), frame = cold.at(t)
  assert.deepEqual(played.at(t), frame, 'Playing and jumping disagree'); assert.deepEqual(people(played, t), people(cold, t), 'The cast differs after a jump')
}
console.log('PASS the same instant is always the same')

// 2. Nobody teleports, over one whole weekday and one whole Sunday, two seconds at a time. Four threads share the work.
const days = [30]
for (let d = 31, w = fresh(); d < 38; d++) if (w.at(epoch + d * DAY + 1000).local.weekday === 0) days.push(d)
const parts = days.flatMap(day => [0, 1].map(half => ({ id: manifest.id, day, from: half * DAY / 2, to: (half + 1) * DAY / 2, close: (half ? [17.5, 18.5, 19.5, 21] : [8.3, 9.5, 12.5, 15.25]).map(h => (h - manifest.dayStart) * 3600_000) })))
const found = await Promise.all(parts.map(workerData => new Promise((ok, no) => new Worker(new URL('./walkcheck.js', import.meta.url), { workerData }).once('message', ok).once('error', no))))
for (const day of days) console.log(`People each hour from ${manifest.dayStart}:00, day ${day}: ${found.filter((_, i) => parts[i].day === day).flatMap(f => f.hours).join(' ')}`)
const sum = key => found.reduce((n, f) => n + f[key], 0), faults = found.flatMap(f => f.faults)
console.log(`People standing inside someone else: ${(100 * sum('close') / Math.max(1, sum('seen'))).toFixed(1)}%`)
if (faults.length) { console.log(`FAIL ${faults.length} jumps:`); for (const f of faults.slice(0, 12)) console.log('  ' + f); process.exitCode = 1 } else console.log('PASS nobody teleports')
const hops = found.flatMap(f => f.hops), minutes = sum('watched') / 60
if (hops.length) { console.log(`FAIL ${hops.length} small hops between frames, ${(hops.length / minutes).toFixed(2)} per person per minute:`); for (const h of hops.filter((_, i) => i % Math.ceil(hops.length / 10) === 0)) console.log('  ' + h); process.exitCode = 1 } else console.log('PASS nobody hops between frames')

// 3. Days differ.
const w = fresh(), stories = new Set()
for (let d = 20; d < 27; d++) stories.add(JSON.stringify(people(w, epoch + d * DAY + 14 * 3600_000).map(p => [p.id, Math.round(p.x), Math.round(p.y)])))
assert.equal(stories.size, 7, 'Two days have exactly the same people at the same places at 18:00'); console.log('PASS seven days, seven different evenings')
