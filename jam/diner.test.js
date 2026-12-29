import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './scene.js'
import { buildWorld } from './runtime.js'

test('the diner can open and rewind to the first frame of its story', async () => {
  const { manifest, default: definition, cast } = await load('diner')
  const world = buildWorld(manifest, definition)
  const epoch = Date.parse(manifest.epoch)
  const positions = offset => cast(world.at(epoch + offset)).map(({ id, x, y }) => {
    assert.ok(Number.isFinite(x) && Number.isFinite(y))
    return { id, x, y }
  })
  const opening = positions(0)
  assert.ok(opening.length)
  positions(399)
  positions(400)
  positions(86400000)
  assert.deepEqual(positions(0), opening)
})
