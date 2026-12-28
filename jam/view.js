import { DAY } from '../engine/living-timeline.js'
import { buildWorld, instant, localTime, worldTime } from './runtime.js'

// Private preview.  ?at=18:30  holds a local clock time.  ?day=3 picks a story day.  ?from=07:50&speed=60 runs from there.
export async function preview(manifest, definition, mount) {
  const canvas = document.querySelector('canvas'), query = new URLSearchParams(location.search)
  const world = buildWorld(manifest, definition), opened = Date.now()
  const today = localTime(manifest, worldTime(manifest, opened)).day, day = query.has('day') ? +query.get('day') : today
  const speed = +(query.get('speed') ?? 1)
  let held = query.has('at') ? instant(manifest, day, query.get('at')) : null
  const from = query.has('from') ? instant(manifest, day, query.get('from')) : worldTime(manifest, opened)
  const time = () => held ?? from + Math.floor((Date.now() - opened) * speed)
  world.at(time())
  const controller = new AbortController(), { signal } = controller
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const asset = name => `/assets/${name}`
  let pending, last
  const painting = await mount(canvas, signal, { asset })
  addEventListener('pagehide', event => { if (!event.persisted) { controller.abort(); cancelAnimationFrame(pending); painting.dispose() } })
  function tick(stamp) {
    if (document.hidden || signal.aborted) return
    if (last === undefined || stamp - last >= 1000 / 60 - 2) { painting.draw(world.at(time())); last = stamp }
    if (held === null) pending = requestAnimationFrame(tick)
  }
  function refresh() {
    cancelAnimationFrame(pending)
    if (document.hidden) return
    painting.resize({ widthCss: canvas.clientWidth, heightCss: canvas.clientHeight, dpr: Math.min(devicePixelRatio, 2) },
      { renderScale: 1, motion: motion.matches ? 'reduced' : 'full' })
    last = undefined; tick(performance.now())
  }
  addEventListener('resize', refresh, { signal })
  document.addEventListener('visibilitychange', refresh, { signal })
  motion.addEventListener('change', refresh, { signal })
  refresh()
  // Used by jam/look.js.
  window.painting = {
    show(clock, onDay = today, plus = 0) { held = instant(manifest, onDay, clock) + plus; cancelAnimationFrame(pending); painting.draw(world.at(held)) },
    run(clock, onDay = today) { held = null; cancelAnimationFrame(pending); const start = performance.now(), base = instant(manifest, onDay, clock), costs = []
      return new Promise(done => { const step = () => { const a = performance.now(); painting.draw(world.at(base + Math.floor(a - start))); costs.push([a, performance.now() - a]); a - start < 6000 ? requestAnimationFrame(step) : done(costs) }; step() }) },
    // Times a frame until the graphics card has really finished it. Reading back from a small second canvas keeps the painting's own canvas on the card.
    async finish(clock, onDay = today) {
      held = null; cancelAnimationFrame(pending)
      const base = instant(manifest, onDay, clock), start = performance.now(), idle = [], full = []
      const wait = () => { const probe = new OffscreenCanvas(300, 300), c = probe.getContext('2d'); c.drawImage(canvas, 0, 0, 300, 300, 0, 0, 300, 300); c.getImageData(0, 0, 1, 1) }
      for (let i = 0; i < 90; i++) {
        await new Promise(requestAnimationFrame); wait()
        let a = performance.now(); wait(); idle.push(performance.now() - a)
        a = performance.now(); painting.draw(world.at(base + Math.floor(a - start))); wait(); full.push(performance.now() - a)
      }
      return { idle, full }
    },
    dispose() { controller.abort(); cancelAnimationFrame(pending); painting.dispose() },
    ready: performance.now(), day: today, DAY
  }
}
