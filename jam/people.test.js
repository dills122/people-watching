import test from 'node:test'
import assert from 'node:assert/strict'
import { crowd, curve, dice, path, schedule, spread, streets, whereIs } from './people.js'

const map = streets({ home: [0, 0], corner: [10, 0], well: [10, 10], bench: [40, 10] },
  [['home', 'corner'], ['corner', 'well'], ['well', 'bench']])
const MIN = 60_000

test('draws are stable, separate and even', () => {
  const a = dice('x'), b = dice('x')
  assert.equal(a('mira', 3), b('mira', 3))
  assert.notEqual(a('mira', 3), a('mira', 4)); assert.notEqual(a('mira'), dice('y')('mira'))
  const bins = new Array(10).fill(0)
  for (let i = 0; i < 20000; i++) bins[Math.floor(a(i, 'n') * 10)]++
  for (const n of bins) assert.ok(n > 1800 && n < 2200, String(bins))
})

test('routes take the shortest way and report direction', () => {
  assert.equal(map.route('home', 'well').length, 20)
  assert.deepEqual(map.route('home', 'well').at(15), { x: 10, y: 5 })
  assert.deepEqual(map.route('home', 'well').facing(15), { dx: 0, dy: 1 })
  assert.throws(() => streets({ a: [0, 0], b: [1, 1] }, []).route('a', 'b'), /No way/)
})

test('a regular never jumps, never exceeds walking pace and gets everywhere', () => {
  const legs = schedule([{ place: 'home', until: 5 * MIN }, { place: 'well', until: 6 * MIN, doing: 'draw water' },
    { place: 'bench', until: 6.1 * MIN }, { place: 'home' }], { map, speed: 1.4 })
  assert.deepEqual(legs.filter(l => l.kind === 'stay').map(l => l.place), ['home', 'well', 'bench', 'home'])
  let last = whereIs(legs, 0, map)
  for (let t = 40; t < 12 * MIN; t += 40) {
    const now = whereIs(legs, t, map)
    assert.ok(Math.hypot(now.x - last.x, now.y - last.y) <= 1.4 * 1.03 * .04 + 1e-9, `jump at ${t}`)
    last = now
  }
  assert.equal(last.place, 'home')
})

const lane = path([[0, 0], [60, 0], [60, 30]])
const make = rate => crowd({ seed: 's', routes: [{ line: lane, name: 'lane' }], rate })

test('a crowd is the same from any starting moment, keeps moving smoothly and enters and leaves at the ends', () => {
  const busy = make(() => 30), base = 1.8e12
  const watched = make(() => 30)
  for (let t = base - 20 * MIN; t < base; t += 1000) watched.at(t)
  assert.deepEqual(watched.at(base), busy.at(base))
  let last = new Map(busy.at(base).map(p => [p.id, p]))
  for (let t = base + 100; t < base + 5 * MIN; t += 100) {
    const now = new Map(busy.at(t).map(p => [p.id, p]))
    for (const [id, p] of now) {
      if (last.has(id)) assert.ok(Math.hypot(p.x - last.get(id).x, p.y - last.get(id).y) < 0.5, 'jump')
      else assert.ok(p.walked < 0.2, 'appeared midway')
    }
    for (const [id, p] of last) if (!now.has(id)) assert.ok(p.toGo < 0.2, 'vanished midway')
    last = now
  }
})

test('the crowd follows its rate', () => {
  const day = curve([[4, 0], [8, 60], [12, 10], [18, 60], [23, 0]]), c = make(t => day(t / 3600000))
  const count = h => c.at(h * 3600000).length
  assert.ok(count(8) > 40 && count(8) < 90, String(count(8)))
  assert.ok(count(12) < count(8) / 3); assert.ok(count(2) <= 1)
})

test('people ease apart smoothly and fixed ones stay put', () => {
  const two = d => spread([{ x: 0, y: 0, fixed: true }, { x: d, y: 0 }], 1)
  assert.equal(two(.2)[0].x, 0); assert.ok(two(.2)[1].x > .5); assert.equal(two(1.5)[1].x, 1.5)
  let last = two(1.2)[1].x
  for (let d = 1.19; d > .05; d -= .01) { const x = two(d)[1].x; assert.ok(Math.abs(x - last) < .04); last = x }
})

test('people who meet head on, overtake or pass a bystander step aside smoothly and keep apart', () => {
  const cases = {
    'head on': t => [{ id: 'a', x: -3 + 1.4 * t, y: 0, dx: 1, dy: 0 }, { id: 'b', x: 3 - 1.4 * t, y: 0, dx: -1, dy: 0 }],
    'nearly head on': t => [{ id: 'a', x: -3 + 1.4 * t, y: 0.01, dx: 1, dy: 0 }, { id: 'b', x: 3 - 1.4 * t, y: -0.01, dx: -1, dy: 0 }],
    overtaking: t => [{ id: 'a', x: -3 + 1.8 * t, y: 0, dx: 1, dy: 0 }, { id: 'b', x: -1 + 1 * t, y: 0, dx: 1, dy: 0 }],
    crossing: t => [{ id: 'a', x: -3 + 1.4 * t, y: 0, dx: 1, dy: 0 }, { id: 'b', x: 0, y: -3 + 1.4 * t, dx: 0, dy: 1 }],
    bystander: t => [{ id: 'a', x: -3 + 1.4 * t, y: 0, dx: 1, dy: 0 }, { id: 'b', x: 0, y: 0, dx: 0, dy: 0, fixed: true }]
  }
  for (const [name, at] of Object.entries(cases)) {
    let last, nearest = Infinity
    for (let i = 0; i < 150; i++) {
      const now = spread(at(i / 30), 0.9)
      nearest = Math.min(nearest, Math.hypot(now[0].x - now[1].x, now[0].y - now[1].y))
      if (last) now.forEach((p, n) => assert.ok(Math.hypot(p.x - last[n].x, p.y - last[n].y) < 0.2, `${name}: a hop at frame ${i}`))
      last = now
    }
    assert.ok(nearest > 0.35, `${name}: only ${nearest.toFixed(2)} apart`)
  }
})
