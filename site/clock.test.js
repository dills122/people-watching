import assert from 'node:assert/strict'
import test from 'node:test'
import { light, picture, short, words } from './clock.js'
import { find, scenes, slug } from './scenes.js'
test('the hour in words', () => {
  assert.equal(words(19.87), '7:52 in the evening'); assert.equal(words(0.1), '12:06 at night'); assert.equal(words(12), '12:00 in the afternoon'); assert.equal(words(4.5), '4:30 in the morning'); assert.equal(words(21), '9:00 at night')
  assert.equal(short(0), '12:00 am'); assert.equal(short(13.5), '1:30 pm'); assert.equal(short(23.999), '11:59 pm')
})
test('light follows the hour, and midnight is near two in the morning', () => {
  assert.deepEqual([3, 6, 12, 18, 23].map(light), ['night', 'dawn', 'day', 'dusk', 'night'])
  assert.deepEqual([0.5, 4, 7, 9.5, 23.9, 18.4].map(picture), ['0200', '0200', '0630', '0845', '2200', '1730'])
})
test('every moment has an address of its own', () => {
  const all = scenes.flatMap(s => [s.slug, ...[...s.days, ...s.times].map(([name]) => s.slug + '/' + slug(name))])
  assert.equal(new Set(all).size, all.length)
  for (const s of scenes) for (const [name, , day, clock] of s.days) assert.deepEqual(find(`#${s.slug}/${slug(name)}`).moment, { name, day, clock })
  assert.equal(find('#about'), null); assert.equal(find(''), null); assert.equal(find('#cafe').moment, null)
})
