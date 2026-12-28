// One thread of jam/check.js: follows everybody through part of a day.
import { parentPort, workerData } from 'node:worker_threads'
import { DAY } from '../engine/living-timeline.js'
import { buildWorld, localTime } from './runtime.js'
import { load } from './scene.js'
const { id: sceneId, day, from, to } = workerData, { manifest, default: definition, cast } = await load(sceneId)
const unit = manifest.unitsPerMetre ?? 1, STEP = 2000, far = (manifest.topSpeed ?? 4) * unit * STEP / 1000 + 0.05 * unit
const world = buildWorld(manifest, definition), start = Date.parse(manifest.epoch) + day * DAY, hours = [], faults = []
let last, close = 0, seen = 0

// Close look: thirty frames a second for half a minute at busy hours. Finds the small hops a two-second look steps over.
const hops = []; let watched = 0
if (workerData.close) for (const at of workerData.close) {
  const frame = 1000 / 30, reach = ((manifest.topSpeed ?? 4) * frame / 1000 + 0.12) * unit; let before
  for (let ms = at; ms < at + 30_000; ms += frame) {
    const now = new Map(cast(world.at(start + Math.floor(ms))).map(p => [p.id, p])); watched += now.size * frame / 1000
    if (before) for (const [id, p] of now) {
      const q = before.get(id), d = q && Math.hypot(p.x - q.x, p.y - q.y)
      if (d > reach) { const h = localTime(manifest, start + ms).hour; hops.push(`${Math.floor(h)}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}:${String(Math.floor(h * 3600 % 60)).padStart(2, '0')} ${id} hops ${(d / unit).toFixed(2)} m`) }
    }
    before = now
  }
}
for (let ms = from; ms <= to && faults.length < 200; ms += STEP) {
  const list = cast(world.at(start + ms)), now = new Map(list.map(p => [p.id, p])), hour = localTime(manifest, start + ms).hour
  const fault = text => faults.push(`${Math.floor(hour)}:${String(Math.floor(hour % 1 * 60)).padStart(2, '0')} ${text}`)
  if (last) {
    for (const [id, p] of now) {
      const q = last.get(id), d = q && Math.hypot(p.x - q.x, p.y - q.y)
      if (!q) { if (!p.edge) fault(`${id} appears in the open`) } else if (d > far) fault(`${id} jumps ${(d / unit).toFixed(1)} m`)
    }
    for (const [id, q] of last) if (!now.has(id) && !q.edge) fault(`${id} vanishes in the open`)
  }
  if (ms % 3600_000 === 0 && ms < to) hours.push(list.length)
  if (ms % 600_000 === 0) { seen += list.length; close += list.filter(p => list.some(q => q !== p && Math.hypot(p.x - q.x, p.y - q.y) < 0.25 * unit)).length }
  last = now
}
parentPort.postMessage({ hours, faults, close, seen, hops, watched })
