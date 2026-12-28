# Living Timeline

A small JavaScript engine that answers **“What is happening in this world right now?”** It returns ordinary data. Each piece supplies its own rules, vocabulary and way of drawing the result.

For example, at 22:00 UTC on January 4, the garden named Flint has eight moths visiting its first bloom. The bloom began 30 hours after a shower ended. Arriving at that moment or watching from the beginning produces the same answer.

## Start a jam entry

**[Download the jam kit](https://github.com/dills122/living-timeline/releases/download/v0.3.0-alpha.3/living-timeline-jam-kit-v0.3.0-alpha.3.zip)** · [Prerelease](https://github.com/dills122/living-timeline/releases/tag/v0.3.0-alpha.3) · [MIT license](LICENSE)

Unzip the kit, open `index.html` and edit `world.js`. The observatory starter displays live data. Replace `draw(frame)` with your own rendering code. The classic script exposes `LivingTimeline` without a bundler or a network connection. For reliable return visits, serve your piece from a stable origin. File URLs can behave differently across browsers.

For a project with a package manager, install the pinned GitHub asset.

```sh
npm install https://github.com/dills122/living-timeline/releases/download/v0.3.0-alpha.3/living-timeline-0.3.0-alpha.3.tgz
```

Import from `'living-timeline'` in a bundled project, or from `'./living-timeline.js'` alongside the browser module on a web server. The source examples below use relative imports from the repository. There are no runtime dependencies.

**Already in the jam?** Entries pinned to alpha.1 or alpha.2 can stay there. Alpha.3 adds an optional daily history for host simulations. It preserves alpha.2 world checkpoints, the synchronous API, seed keys, timing, event IDs and random draws. To upgrade, keep your seed, epoch, day length and rules. Swap just the browser script or package and keep your own `world.js`.

## Try the source

From this folder, use Node 20.11+ with no install step.

```sh
npm run demo
node examples/inspect.js garden Flint now
node examples/inspect.js relay South 2026-01-01T00:34:00Z
npm test
```

Copy `src/` into a project and import `src/index.js` as an ES module. It uses standard JavaScript and `structuredClone`. TypeScript declarations are included. The demo command is the only part of the examples that uses Node APIs.

## Choose how a visitor returns

| Experience | How to choose the seed |
| --- | --- |
| A different world every time the piece starts | Omit `seed` from `createWorld`. Read `world.seed` to replay it later. |
| One world shared by everyone | Pass the same string, such as `seed: 'Flint'`. |
| Same world on reload in this tab | Use `await openSeed('jam/garden/v1', 'session')`. |
| Same world on later visits in this browser | Use `await openSeed('jam/garden/v1')`. Persistent storage is the default **for this helper**. |

The browser helper returns a handle. Pass its seed to any world. For example, the garden factory in [examples/worlds.js](examples/worlds.js) accepts either a string or no argument.

```js
import { openSeed } from './src/index.js'
import { garden } from './examples/worlds.js'

const visit = await openSeed('jam/garden/v1')
const world = garden(visit.seed)
console.log(visit.mode, world.at())
```

Open the handle once when mounting a painting. To start over, call `await visit.clear()`, then open a new handle and construct a new world. Clearing removes only the matching seed. It returns false if the stored seed has already changed or disappeared. A storage error while clearing rejects the promise. Already open worlds continue using their original seeds.

Use a unique, stable key per painting. Everyone returning to the same world needs the same epoch. `createWorld` works without browser storage. No server or account is needed.

- Persistent `openSeed` stores only the seed under that key in IndexedDB on the current origin. Simultaneous first visits share a transactionally selected seed. Clearing site data, switching browser profiles or storage eviction can end continuity.
- Session mode uses `sessionStorage`. It survives reloads. Independent tabs have separate sessions. A duplicated tab may inherit a copy of its opener's session.
- If reading or saving is unavailable, `visit.mode` is `'memory'`. The seed lasts only in this loaded module. A piece can use that value to explain the limitation to the visitor.
- The seed reconstructs the timeline at the current clock time. It does not pause the world, save player input or synchronize across devices.

## Write a world

This one has a daily chance of wind. Wind leaves a mark on the landscape. Some time after it dies down, loose seeds settle.

```js
import { createWorld, HOUR, MINUTE, DAY } from './src/index.js'

const world = createWorld({
  seed: 'North ridge',
  epoch: Date.UTC(2026, 0, 1),
  initial: { seedBanks: 0, lastGust: null },
  rules: {
    gust: {
      at: [10 * HOUR, 17 * HOUR],
      chance: 0.65,
      duration: [5 * MINUTE, 40 * MINUTE],
      end({ state, time, after }) {
        state.lastGust = time
        after('settle', 2 * HOUR)
      }
    },
    settle: {
      start({ state }) { state.seedBanks++ }
    }
  },
  signals: ({ phase, drift }) => ({
    sun: Math.max(0, -Math.cos(2 * Math.PI * phase(DAY))),
    wind: drift('wind', 15 * MINUTE)
  })
})

const frame = world.at(Date.UTC(2026, 0, 10, 12))
const week = world.events(Date.UTC(2026, 0, 1), Date.UTC(2026, 0, 8))
console.log(frame, week)
```

Create the world once. Read `world.at()` whenever you draw. The caller owns the clock and can pass an exact time for previews, recordings or tests. When nobody is watching, no process needs to run.

## Read the result

| Field | Meaning |
| --- | --- |
| `time`, `day`, `dayProgress` | Timestamp, zero-based day since the epoch and fraction of the current day in [0, 1). |
| `state` | Lasting facts generated at creation or changed by rules. |
| `active` | Events visible at this instant, each with `id`, `type`, `start`, `end`, `data` and `progress` in [0, 1). The ID is local to this world's timeline. |
| `signals` | Values computed at the requested instant, such as a tide or a signal level. |

A snapshot is detached from the live state. Keep state, payloads and signals JSON-compatible if you plan to send them over the wire. `world.events(from, to)` returns events **starting** in the half-open interval [from, to). It includes instantaneous events and omits progress. Use `at(from).active` to see what was already underway.

## Define the timeline

Use integer milliseconds for every time and duration. The module exports `SECOND`, `MINUTE`, `HOUR` and `DAY`.

- **Identity.** A nonempty `seed`, fixed `epoch` and rule version identify a timeline. Use a different seed to generate another world. The epoch is the start of day zero. Choose an earlier date to give the world a past. Queries before it throw.
- **Clock.** `dayLength` defaults to 24 hours. Set it to any positive integer number of milliseconds. Choose the epoch to shift the daily boundary. The engine uses fixed durations and leaves time zones and daylight saving to the piece.
- **Initial generation.** `initial` can be plain state or a function of `{ random, pick }` that generates a population, geography or other persistent facts.
- **Daily rules.** Each key in `rules` names an event type. Set `at` to a single offset from the start of the day or an inclusive pair of offsets within it. Omit it for events triggered only by other rules or the planner. A rule with `at` proposes one event each day.
- **Selection.** `cooldown` is the minimum time between accepted starts of this type. `chance` is a probability from 0 to 1, default 1. Next, `data(ctx)` supplies a payload unless one was scheduled explicitly. Finally, `when({ state, active, data, ... })` must return a boolean. A false result rejects the candidate. Selection callbacks receive isolated copies of state.
- **Lifetime.** `duration` accepts milliseconds or an inclusive pair. `start` runs once upon acceptance. A positive duration also runs `end` at the exact finish. Zero, the default, runs only `start` and leaves an entry in the log. Use this for an instantaneous state change.
- **Planning.** `plan(ctx)` runs once per day boundary. Use it to loop over a generated population or make several attempts in one day. `after(type, delay, data?, duration?)` schedules a candidate relative to the callback time. The optional fourth argument overrides the duration in milliseconds for this occurrence. Use zero for an instant event. Delay may be zero in `plan` and must be at least 1 ms in `start` or `end`. Earlier events may schedule across any number of days.
- **Ordering.** At a shared timestamp, finishes run first, then the daily plan, then starts in scheduling order. Daily rules are scheduled in object key order before calls from that day's planner. A start hook gets its own `event` separately from the previously active events. An end hook sees no events that have already finished at that instant.

## What callbacks receive

All rule and planner callbacks see the current time, day, day progress, state, active events and the following helpers.

| Helper | Use |
| --- | --- |
| `random('key')` | A stable number in [0, 1) for this seed, callback scope and key. Repeating a key repeats the draw. Include the entity ID when looping. |
| `pick('key', items)` | Select an item from a nonempty array. |
| `phase(period)` | Fraction through a repeating cycle measured from the epoch. |
| `drift('key', period)` | A smooth value between 0 and 1 that moves toward a fresh seeded value each period. |

Only `plan`, `start` and `end` should change state or schedule work. Both event hooks receive `event`. The optional `signals` function receives the snapshot fields plus `phase` and `drift`. It runs on each read. Keep it free of side effects.

Keep all callbacks synchronous and deterministic. Avoid reading the system clock, calling `Math.random()`, performing I/O or mutating external variables inside them. Store consequences in `state`. Replay can call these functions many times.

## Resume a long-running painting

For a **new personal painting**, `openWorld` can remember the visitor's seed, start time and recent checkpoints in IndexedDB. Give the first visit a small amount of history using `backstory` in milliseconds. The default is zero. Later visits use the original start time for that key and seed.

```js
import { openWorld, DAY } from './src/index.js'

const world = await openWorld({
  checkpoints: { key: 'jam/harbor', revision: '1', keep: 8, interval: DAY },
  backstory: 3 * DAY,
  initial: { arrivals: 0 },
  rules: { ferry: { at: 0, start({ state }) { state.arrivals++ } } }
})
const firstFrame = await world.atAsync(Date.now())
console.log(firstFrame.state, world.seed, world.epoch)
const stored = await world.flush()
console.log(stored, world.persistence)
```

For an **existing timeline**, pass its exact `epoch` instead of `backstory`. Pass its seed explicitly or reuse its persistent `openSeed` key as `checkpoints.key`. The [starter](https://github.com/dills122/living-timeline/blob/v0.3.0-alpha.3/jam/world.js) does this. For a shared world, specify both `seed` and `epoch`. Changing either creates a different timeline. Keep using `openSeed(key, 'session')` and `createWorld` for tab-only visits.

The browser saves after the first successful sample and then at most once per `interval` of forward simulated time (default one world day). `keep` defaults to eight recent checkpoints per identity. Concurrent tabs merge by simulation time. `await world.flush()` requests a save at the current sample, waits for queued writes and reports whether IndexedDB is available. If storage fails, `world.persistence` changes to `'memory'` and the painting can continue. A fresh page may need to replay. `createWorld` reports `'off'` and never writes to storage.

### Load a fixed history in batches

A new visitor, an evicted save or a rewind can still require a long replay. Set a finite budget appropriate to your schedule. Pass an `AbortSignal` to cancel when the scene closes.

```js
const controller = new AbortController()
const options = {
  batchSize: 4096, budget: 1_200_000, signal: controller.signal,
  onProgress({ steps, time, target, done }) {
    if (!done) console.log(steps, time, target)
  }
}
const now = Date.now()
const frame = await world.atAsync(now, options)
const log = await world.eventsAsync(Math.max(world.epoch, now - DAY), now, options)
```

These reads yield between batches. The default batch size is 1,000 steps and the default total budget is `maxSteps`. The budget covers **all** batches. Cancellation or exhaustion rejects the promise without installing a partial cursor. Continue using `world.at()` for normal playback. A single slow callback still runs synchronously.

### Ship a checkpoint with a shared piece

Use `createWorld` with `checkpoints` for manual saves, including in Node. Generate a checkpoint once for the same shared seed, world definition and date. Bundle the resulting JSON with the piece if the first visit should skip that history.

```js
import { createWorld, DAY } from './src/index.js'

const definition = {
  seed: 'North', epoch: 0, checkpoints: { key: 'harbor', revision: '1' },
  initial: { arrivals: 0 },
  rules: { ferry: { at: 0, start({ state }) { state.arrivals++ } } }
}
const builder = createWorld(definition)
builder.at(500 * DAY)
const json = JSON.stringify(builder.save())
const visitor = createWorld({ ...definition, checkpoint: JSON.parse(json) })
console.log(visitor.at(501 * DAY).state.arrivals) // 502
```

- `save()` requires a successful sample. `restore(point)` adds a compatible point to the cache and returns a boolean. An invalid or incompatible point is ignored. Use checkpoints from a trusted source. The checksum detects accidental changes.
- Identity includes the format, engine version, key, revision, seed, epoch, day length, initial state and rule structure. **Bump `revision` when changing callbacks, inputs or rules.** Function bodies cannot be compared automatically.
- Keep state and pending event payloads as JSON trees of plain objects, dense arrays, strings, booleans, null and finite numbers. Avoid shared references, cycles, negative zero, undefined values, dates, maps and sets. Unsupported data can make a save throw. The engine encodes its own queue, active events and cooldowns. It recomputes signals on read.
- A sample can resume at the requested time. A log needs a point **strictly before** its start to include events exactly on the boundary. Reads choose the newest eligible cursor or checkpoint, falling back to the epoch. History reads leave the live cursor alone.
- Keep all lasting effects in engine state. Checkpoints skip past callbacks. A host that builds a separate story archive, like the café adapter, needs its own matching restore strategy before enabling them.

## Keep a bounded history for a host simulation

If the piece already has a daily story generator, use `createHistory` to retain recent records and resume the model that produced them. Keep using `createWorld` for timed events. A history checkpoint covers the daily model and its recent records only.

```js
import { createHistory } from './src/index.js'

const harbor = createHistory({
  key: 'jam/harbor', seed: 'North', revision: '1', start: 0, keep: 32,
  initial: () => ({ arrivals: 0 }),
  step(state, day) {
    state.arrivals += day % 7 === 0 ? 2 : 1
    return { day, arrivals: state.arrivals }
  }
})
await harbor.load(364)
const last = harbor.at(364)
await harbor.flush()
const first = harbor.at(0)
console.log(first, last, harbor.day, harbor.size) // day 364, 32 records
```

- Use integer day numbers, starting at `start` (default 0). The required seed identifies the model. Use it in your own deterministic generator. Each `initial()` must create a fresh, independent model. Only `step` should mutate that model. It must return a stable record for the requested day. Treat `history.state` and returned records as read-only.
- The live window retains `keep` days (default 32). Reading an older day replays from the start on an independent model with its own bounded window. `day` and `size` describe the live window. The default limit is 250,000 steps per read. A throwing step discards its affected cursor. Keep callbacks synchronous and free of external side effects.
- `save()` produces one structured clone of the model and recent records. Pass it to `restore(point)` before the first read. Maps and shared references survive. Use structured cloning or IndexedDB for these snapshots. JSON can lose information. Supply `hydrate(state, day, records)` to validate application data and rebuild class instances. Throw on incompatible input. Only restore trusted data.
- In a browser, `await load(throughDay)` before reading. It skips later checkpoints. After a successful advance, `await flush()` stores one snapshot per key, seed, revision and start. Older tabs cannot overwrite newer days. Both methods return false when no load or write was possible. The history works offline in memory. Bump `revision` when changing the model or its inputs.

## Scope and cost

Forward playback processes only crossed day boundaries and queued starts and finishes. Without checkpoints, cold reads, rewinds and event log queries replay from the epoch. Keep state compact and use the log for occasional inspection. The default limit of 250,000 steps per call catches runaway schedules. Adjust `maxSteps` for a deliberately dense world. Use continuous signals for fast movement.

The engine rebuilds history from rules. Changing the rules can change past events. Persisting player input, synchronizing external data and drawing a scene belong to the host.

See [both example definitions](examples/worlds.js) for a rain-driven garden and a relay with a six-hour orbital schedule.

See [TESTING.md](https://github.com/dills122/living-timeline/blob/v0.3.0-alpha.3/TESTING.md) for randomized checks, browser tests, long runs and failure replay.
