import test from 'node:test'
import assert from 'node:assert/strict'
import { moon, sun } from './sun.js'
import { instant, localTime, worldTime } from './runtime.js'
const close = (a, b, by) => assert.ok(Math.abs(a - b) < by, `${a} is not near ${b}`)

test('the sun is where it should be', () => {
  close(sun(79, 12, 51).elevation, 39, 1); close(sun(172, 12, 51).elevation, 62.4, .5); close(sun(355, 12, 51).elevation, 15.6, .5)
  close(sun(79, 6, 40).elevation, 0, 1); close(sun(79, 6, 40).azimuth, 90, 1.5); close(sun(172, 12, 40).azimuth, 180, .1)
  close(sun(172, 20.2, 51).elevation, 0, 1.5); assert.ok(sun(172, 0, 51).elevation < -10)
  close(moon(Date.UTC(2026, 11, 24, 1, 28)), .5, .03)
})
test('a late night belongs to one story day, and clocks and calendars agree', () => {
  const m = { epoch: '2026-11-01T10:00:00Z', utcOffset: -6, dayStart: 4, calendarStart: '1936-11-01' }
  const late = localTime(m, instant(m, 6, '01:30')), dawn = localTime(m, instant(m, 7, '04:00'))
  assert.equal(late.day, 6); assert.equal(late.weekday, 6); close(late.hour, 1.5, 1e-9)
  assert.equal(dawn.day, 7); assert.equal(dawn.weekday, 0); assert.equal(dawn.ms, 0); assert.deepEqual([dawn.month, dawn.date], [11, 8])
  assert.equal(new Date(instant(m, 0, '18:00')).toISOString(), '2026-11-02T00:00:00.000Z')
})
test('the place shares the viewer’s clock, wherever they are', () => {
  const now = Date.UTC(2026, 11, 29, 1, 15) // 20:15 on Monday 28 December in New York
  for (const utcOffset of [-6, 0, 5.5]) for (const viewer of [-5, 0, 9, 5.75]) {
    const m = { epoch: new Date(Date.UTC(2026, 10, 1, 4) - utcOffset * 3600000).toISOString(), utcOffset, dayStart: 4, calendarStart: '1936-11-01' }
    const there = localTime(m, worldTime(m, now, viewer)), wall = new Date(now + viewer * 3600000)
    close(there.hour, wall.getUTCHours() + wall.getUTCMinutes() / 60, 1e-9)
    if (there.hour >= 4) assert.equal(there.weekday, wall.getUTCDay())
  }
})
