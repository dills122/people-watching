import pkg from '../package.json' with { type: 'json' }
import { createHistory, createWorld, DAY, HOUR } from 'ordinary-hours'
import { dice } from './people.js'

export const version = pkg.dependencies['ordinary-hours']

// The place shares the viewer's clock: at 8 in the evening for whoever is looking, it is 8 in the evening there.
// Everyone sees the same story. Someone further east is simply a few hours further into it.
export function worldTime({ epoch, utcOffset, speed = 1 }, now = Date.now(), viewerOffset = -new Date(now).getTimezoneOffset() / 60) {
  const origin = Date.parse(epoch)
  return origin + Math.floor((now + (viewerOffset - utcOffset) * HOUR - origin) * speed)
}

// The place's own clock. A story day runs from dayStart (04:00) to the next, so a late night belongs to one day.
// Weekdays are the visitor's real ones. Month, date and yearDay follow the place's calendar from manifest.calendarStart.
export function localTime({ epoch, utcOffset, dayStart, calendarStart }, time) {
  const origin = Date.parse(epoch), day = Math.floor((time - origin) / DAY), ms = time - origin - day * DAY
  const date = new Date(Date.parse(calendarStart + 'T00:00:00Z') + day * DAY)
  return {
    day, ms, hour: (ms / HOUR + dayStart) % 24,
    weekday: new Date(origin + day * DAY + utcOffset * HOUR).getUTCDay(), month: date.getUTCMonth() + 1, date: date.getUTCDate(),
    yearDay: Math.floor((date - Date.UTC(date.getUTCFullYear(), 0, 1)) / DAY)
  }
}

// The instant of a local clock time such as '18:30' on a story day.
export function instant(manifest, day, clock) {
  const [h, m = 0, s = 0] = clock.split(':').map(Number)
  const into = ((h - manifest.dayStart + 24) % 24) * HOUR + m * 60_000 + s * 1000
  return Date.parse(manifest.epoch) + day * DAY + into
}

// definition: everything createWorld takes (initial, rules, plan, signals), plus
// days: { revision, initial({ random }), step(state, day, { random, local }) } for the daily story.
// Every frame carries local, today and yesterday (the records your step returned).
export function buildWorld(manifest, definition) {
  const { id, seed, epoch, engine } = manifest
  if (engine !== version || !seed) throw new Error('Check the engine version and seed in manifest.json')
  const { days, ...timeline } = definition
  const world = createWorld({ ...timeline, seed, epoch: Date.parse(epoch) })
  const story = days && createHistory({
    key: 'living-paintings/' + id, seed, revision: days.revision ?? '1', keep: 40,
    initial: () => days.initial({ random: dice(seed + '/start') }),
    step: (state, day) => days.step(state, day, {
      random: dice(seed + '/day/' + day), local: localTime(manifest, Date.parse(epoch) + day * DAY)
    })
  })
  return {
    seed, events: world.events,
    at(time) {
      const local = localTime(manifest, time), today = story?.at(local.day)
      return { ...world.at(time), local, today, yesterday: story && local.day > 0 ? story.at(local.day - 1) : undefined }
    }
  }
}
