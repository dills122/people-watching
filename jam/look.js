// Look at your scene. Everything lands in runs/<id>/.
//   npm run look -- <id> still 18:30 [day]                one 1600 x 900 still at 2x      -> still-1830.png
//   npm run look -- <id> crop  18:30 x y w h [day]        an enlarged part (1600 x 900 units) -> crop.jpg
//   npm run look -- <id> day   [day]                      twelve stills, every two hours   -> day.jpg
//   npm run look -- <id> move  18:30 x y w h [gap ms] [day]  twelve moments of one part, read left to right -> move.jpg
//   npm run look -- <id> phone 18:30 [day]                390 x 844                         -> phone.png
//   npm run look -- <id> speed 18:30 [day]                load time and the cost of drawing, with and without the graphics card
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { serve } from './preview.js'
import { open } from './chrome.js'
const [id, mode, ...rest] = process.argv.slice(2), out = resolve(import.meta.dirname, '../runs', id ?? ''), file = name => join(out, name)
const magick = (...args) => execFileSync('magick', args.map(String))
mkdirSync(out, { recursive: true })
const site = await serve(id), phone = mode === 'phone'
let page
try {
  page = await open(site.url + '?at=' + (mode === 'day' ? '12:00' : rest[0]), { ready: 'window.painting', scale: mode === 'day' ? 0.5 : phone ? 3 : 2, ...(phone && { width: 390, height: 844 }) })
  const show = (clock, day, plus = 0) => page.run(`painting.show(${JSON.stringify(clock)}, ${day ?? 'undefined'}, ${plus}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`)
  if (mode === 'still' || phone) {
    const name = phone ? 'phone.png' : `still-${rest[0].replace(':', '')}.png`
    await show(rest[0], rest[1]); await page.shot(file(name)); console.log('wrote', file(name))
  } else if (mode === 'crop') {
    const [clock, x, y, w, h, day] = rest
    await show(clock, day); await page.shot(file('crop.png'), { x: +x, y: +y, width: +w, height: +h, scale: 1 })
    magick(file('crop.png'), '-resize', '1200x', '-quality', 88, file('crop.jpg')); rmSync(file('crop.png')); console.log('wrote', file('crop.jpg'))
  } else if (mode === 'day') {
    const names = []
    for (let i = 0; i < 12; i++) { const hour = (4 + i * 2) % 24, name = file(`d${i}.png`); await show(hour + ':00', rest[0]); await page.shot(name); names.push(name) }
    const row = n => ['(', ...names.slice(n, n + 3), '+append', ')']
    magick(...row(0), ...row(3), ...row(6), ...row(9), '-append', '-resize', '1800x', '-quality', 84, file('day.jpg'))
    names.forEach(n => rmSync(n)); console.log('wrote', file('day.jpg'), '04:00 06:00 08:00 / 10:00 12:00 14:00 / 16:00 18:00 20:00 / 22:00 00:00 02:00')
  } else if (mode === 'move') {
    const [clock, x, y, w, h, gap = 250, day] = rest, names = []
    for (let i = 0; i < 12; i++) { const name = file(`m${i}.png`); await show(clock, day, i * gap); await page.shot(name, { x: +x, y: +y, width: +w, height: +h, scale: 1 }); names.push(name) }
    const row = n => ['(', ...names.slice(n, n + 4), '+append', ')']
    magick(...row(0), ...row(4), ...row(8), '-append', '-resize', '1800x', '-quality', 86, file('move.jpg'))
    names.forEach(n => rmSync(n)); console.log('wrote', file('move.jpg'), `twelve moments ${gap} ms apart`)
  } else if (mode === 'speed') {
    const ready = await page.run('painting.ready'), costs = await page.run(`painting.run(${JSON.stringify(rest[0])}, ${rest[1] ?? 'undefined'})`)
    const sorted = list => list.sort((a, b) => a - b), draw = sorted(costs.map(c => c[1])), gaps = sorted(costs.slice(1).map((c, i) => c[0] - costs[i][0]))
    const { idle, full } = await page.run(`painting.finish(${JSON.stringify(rest[0])}, ${rest[1] ?? 'undefined'})`); sorted(idle); sorted(full)
    const memory = await page.run('performance.memory.usedJSHeapSize')
    console.log(`first picture after ${Math.round(ready)} ms. Drawing: median ${draw[draw.length >> 1].toFixed(1)} ms, slowest 5% ${draw[Math.floor(draw.length * .95)].toFixed(1)} ms. Between frames: median ${gaps[gaps.length >> 1].toFixed(1)} ms, slowest 5% ${gaps[Math.floor(gaps.length * .95)].toFixed(1)} ms. Script memory ${Math.round(memory / 1048576)} MB`)
    console.log(`Until the graphics card has finished, at 3200 x 1800: median ${full[full.length >> 1].toFixed(1)} ms, slowest 5% ${full[Math.floor(full.length * .95)].toFixed(1)} ms. About ${idle[idle.length >> 1].toFixed(1)} ms of that is the measuring itself. The limit is 8 ms after taking that off, on a quiet machine`)
  } else throw new Error('Pick still, crop, day, move, phone or speed. See the top of jam/look.js')
  for (const p of page.problems) console.log('PAGE', p)
} catch (error) { console.error(String(error.message ?? error)); process.exitCode = 1 } finally { await page?.close(); site.close() }
