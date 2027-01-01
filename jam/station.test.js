import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './scene.js'
import { buildWorld } from './runtime.js'

const { manifest, default: definition } = await load('station'), { catAt, dayOf, quiet } = await import('../scenes/station/cat.js'), { hall } = await import('../scenes/station/world.js')
const epoch = Date.parse(manifest.epoch), DAY = 86400, far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.up - b.up)

test('the station cat strolls, and is only ever quick in a jump', () => {
  for (let day = 30; day < 36; day++) for (const s of dayOf(day).slice(1)) for (let t = s.t0 - 1; t < s.t1 + 1; t += 0.05) {
    const a = catAt(day, t), b = catAt(day, t + 0.05); if (!a || !b) { assert.ok(a === b || (a ?? b).inside, `she comes or goes in the open on day ${day} at ${t}`); continue }
    const speed = far(a, b) / 0.05; assert.ok(speed < (a.air || b.air ? 7 : 0.62), `${speed.toFixed(2)} metres a second on day ${day} at ${t.toFixed(1)}`)
  }
})

test('the station cat stays where she is between two outings, and overnight', () => {
  for (let day = 30; day < 50; day++) {
    const list = dayOf(day); for (let i = 1; i < list.length; i++) assert.ok(list[i].t0 >= list[i - 1].t1, 'she sets off before she has arrived')
    assert.equal(catAt(day, DAY - 1), null); assert.equal(catAt(day + 1, 0), null)
    let seen = 0; for (let t = 0; t < DAY; t += 60) if (catAt(day, t)) seen++
    assert.ok(seen / 1440 > 1 / 3, 'she can hardly ever be found')
  }
})

test('the station cat is the same at the same moment, however you arrive', () => {
  const played = buildWorld(manifest, definition), spots = [3.3, 9.05, 21.88].map(d => epoch + Math.floor(d * DAY) * 1000)
  for (let t = epoch; t < spots.at(-1); t += 47 * 3600_000) hall(played.at(t))
  for (const t of [...spots].reverse()) assert.deepEqual(hall(buildWorld(manifest, definition).at(t)).cat, hall(played.at(t)).cat)
  assert.deepEqual(quiet(), quiet())
})
