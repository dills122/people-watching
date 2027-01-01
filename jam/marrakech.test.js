import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './scene.js'
import { buildWorld } from './runtime.js'

const { manifest, default: definition } = await load('marrakech'), { cat, catAt, dayOf, stillAt } = await import('../scenes/marrakech/cat.js')
const epoch = Date.parse(manifest.epoch), DAY = 86400, fresh = () => buildWorld(manifest, definition), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

test('the cat of the square strolls, and only hurries out of the rain', () => {
  const world = fresh(); let wet = 0
  for (const d of [30, 31, 52, 60, 62, 78, 107, 165]) {
    const day = world.at(epoch + d * DAY * 1000 + 1000).today; if (day.rain) wet++
    for (const s of dayOf(day).slice(1)) for (let t = s.t0 - 1; t < s.t1 + 1; t += 0.05) { const speed = far(catAt(day, t), catAt(day, t + 0.05)) / 0.05; assert.ok(speed < (s.k === 'under' ? 1.6 : 0.62), `${speed.toFixed(2)} metres a second on day ${d} at ${t.toFixed(1)}`) }
  }
  assert.ok(wet, 'none of these days has any rain')
})

test('the cat of the square goes from one pose to the next without a break, and sleeps through the end of the day', () => {
  const world = fresh(), same = (a, b) => a[0] === b[0] && a[1] === b[1]
  for (const d of [30, 62, 107]) {
    const day = world.at(epoch + d * DAY * 1000 + 1000).today, next = world.at(epoch + (d + 1) * DAY * 1000 + 1000).today; let was = catAt(day, 0)
    for (let t = 0.05; t < DAY; t += 0.05) { const q = catAt(day, t); if (!same(was.a, q.a) || !same(was.b, q.b)) { const left = was.k > 0.5 ? was.b : was.a, now = q.k > 0.5 ? q.b : q.a; assert.ok(same(left, now) || same(was.b, q.a), `${left} turns into ${now} on day ${d} at ${t.toFixed(2)}`) } else assert.ok(Math.abs(q.k - was.k) < 0.15); was = q }
    const last = catAt(day, DAY - 1), first = catAt(next, 0); assert.ok(far(last, first) === 0 && same(last.b, first.b), 'she moves at four in the morning')
  }
})

test('the cat of the square is the same at the same moment, however you arrive', () => {
  const played = fresh(), spots = [3.3, 9.05, 21.514, 21.9, 33.5].map(d => epoch + Math.floor(d * DAY) * 1000)
  for (let t = epoch; t < spots.at(-1); t += 11 * 3600_000) cat(played.at(t))
  for (const t of [...spots].reverse()) { const a = fresh().at(t), b = played.at(t); assert.deepEqual(cat(a), cat(b)); assert.deepEqual(stillAt(a.today, 50000), stillAt(b.today, 50000)) }
})
