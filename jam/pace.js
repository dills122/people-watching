// How fast people really go, and how many are on the move.   npm run pace -- <id> [day]
// Every visible walker is timed over one second, each minute of the hour, at hours when people come to look.
import { DAY } from '../engine/living-timeline.js'
import { buildWorld } from './runtime.js'
import { load } from './scene.js'
const { manifest, default: definition, cast } = await load(process.argv[2]), M = manifest.unitsPerMetre, world = buildWorld(manifest, definition), day = +(process.argv[3] ?? 60)
const at = (list, q) => list.length ? list[Math.min(list.length - 1, Math.floor(list.length * q))] : 0, f = n => n.toFixed(2)
console.log('hour   seen  walking   slow 10%  middle  fast 10%  (metres a second)   over 1.2   over 1.5   stop within a minute')
for (const hour of [8.5, 11, 13, 16, 18, 19.5, 21, 23]) {
  const speeds = []; let seen = 0, frames = 0, stopped = 0, followed = 0
  for (let m = 0; m < 30; m++) {
    const t = Date.parse(manifest.epoch) + day * DAY + (hour - manifest.dayStart) * 3600_000 + m * 60_000, a = cast(world.at(t)), b = new Map(cast(world.at(t + 1000)).map(p => [p.id, p])); frames++
    for (const p of a) { seen++; const q = b.get(p.id); if (!q) continue; const v = Math.hypot(q.x - p.x, q.y - p.y) / M; if (v > .12) speeds.push(v) }
    if (m % 5 === 0) { // follow this minute's walkers: does anybody ever stand still?
      const going = new Map(a.filter(p => { const q = b.get(p.id); return q && Math.hypot(q.x - p.x, q.y - p.y) / M > .12 }).map(p => [p.id, false])); let was = b
      for (let s = 3; s <= 60; s += 2) { const now = new Map(cast(world.at(t + s * 1000)).map(p => [p.id, p])); for (const id of going.keys()) { const p = was.get(id), q = now.get(id); if (p && q && Math.hypot(q.x - p.x, q.y - p.y) / M < .06) going.set(id, true) } was = now }
      followed += going.size; stopped += [...going.values()].filter(Boolean).length }
  }
  speeds.sort((a, b) => a - b)
  const over = v => Math.round(speeds.filter(s => s > v).length / Math.max(1, speeds.length) * 100) + '%'
  console.log(`${String(hour).padEnd(5)} ${(seen / frames).toFixed(0).padStart(5)} ${(Math.round(speeds.length / Math.max(1, seen) * 100) + '%').padStart(8)} ${f(at(speeds, .1)).padStart(9)} ${f(at(speeds, .5)).padStart(8)} ${f(at(speeds, .9)).padStart(9)} ${over(1.2).padStart(29)} ${over(1.5).padStart(10)} ${(followed ? Math.round(stopped / followed * 100) + '%' : '-').padStart(12)}`)
}
