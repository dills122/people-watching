// Finds things that jump: a pose that snaps, a sprite that flips, something that blinks in or out.
//   npm run pops -- <id> 18:30 [day] [seconds]     plays the scene at 30 frames a second and compares every frame with the next
// Steady movement changes a patch of the picture a little in every frame. A pop changes it a lot in one frame only.
// Prints the worst, and puts before / at / after of the first eight in runs/<id>/pops.jpg. Fire, lightning and rain may show up too: use your eyes.
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { serve } from './preview.js'
import { open } from './chrome.js'
const [id, clock = '18:30', day, seconds = 30] = process.argv.slice(2), out = resolve(import.meta.dirname, '../runs', id), on = day ?? 'undefined'; mkdirSync(out, { recursive: true })
const site = await serve(id); let page
try {
  page = await open(site.url + '?at=' + clock, { ready: 'window.painting' })
  const found = await page.run(`(async () => {
    const W = 1600, H = 900, B = 20, bw = W / B, bh = H / B, from = document.querySelector('canvas'), small = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true })
    const look = i => { painting.show('${clock}', ${on}, Math.floor(i * 1000 / 30)); small.drawImage(from, 0, 0, W, H); return small.getImageData(0, 0, W, H).data }
    let last = look(0); const change = [], pops = []
    for (let i = 1; i <= ${+seconds} * 30; i++) {
      const now = look(i), d = new Float32Array(bw * bh)
      for (let y = 0; y < H; y++) for (let x = 0, k = y * W * 4; x < W; x++, k += 4) d[(y / B | 0) * bw + (x / B | 0)] += Math.abs(now[k] - last[k]) + Math.abs(now[k + 1] - last[k + 1]) + Math.abs(now[k + 2] - last[k + 2])
      for (let j = 0; j < d.length; j++) d[j] /= B * B * 3
      change.push(d); last = now; if (i % 60 === 0) await new Promise(r => setTimeout(r))
      const n = change.length - 3; if (n < 2) continue
      const mid = change[n], near = [change[n - 2], change[n - 1], change[n + 1], change[n + 2]], hot = new Set()
      for (let j = 0; j < mid.length; j++) if (mid[j] > 5 + 3 * Math.max(...near.map(f => f[j]))) hot.add(j)
      while (hot.size) { // touching patches are one pop
        const todo = [hot.values().next().value], box = [1e9, 1e9, 0, 0]; let force = 0; hot.delete(todo[0])
        while (todo.length) { const j = todo.pop(), x = j % bw, y = j / bw | 0; force += mid[j]; box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x + 1); box[3] = Math.max(box[3], y + 1)
          for (const [p, q] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1], [x - 1, y - 1], [x + 1, y + 1], [x - 1, y + 1], [x + 1, y - 1]]) { const m = q * bw + p; if (p >= 0 && p < bw && hot.delete(m)) todo.push(m) } }
        pops.push({ i: n + 1, force: Math.round(force), x: box[0] * B, y: box[1] * B, w: (box[2] - box[0]) * B, h: (box[3] - box[1]) * B })
      }
    }
    return pops.sort((a, b) => b.force - a.force) })()`)
  console.log(`${found.length} pops in ${seconds} s from ${clock}${day ? ', day ' + day : ''}`)
  for (const p of found.slice(0, 25)) console.log(`  ${(p.i / 30).toFixed(2).padStart(6)} s in   strength ${String(p.force).padStart(5)}   at ${p.x} ${p.y}, ${p.w} x ${p.h}`)
  const rows = []
  for (const [n, p] of found.slice(0, 8).entries()) { const s = Math.max(p.w, p.h * 1.6, 128) * 1.3, w = Math.min(1600, s), h = w / 1.6, x = Math.max(0, Math.min(1600 - w, p.x + p.w / 2 - w / 2)), y = Math.max(0, Math.min(900 - h, p.y + p.h / 2 - h / 2)), names = []
    for (const k of [-2, -1, 0, 1]) { await page.run(`painting.show('${clock}', ${on}, ${Math.floor((p.i + k) * 1000 / 30)}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`); const name = join(out, `p${n}${k + 2}.png`); await page.shot(name, { x, y, width: w, height: h, scale: 440 / w }); names.push(name) }
    rows.push(names) }
  if (rows.length) { execFileSync('magick', [...rows.flatMap(r => ['(', ...r, '-resize', '440x275!', '+append', ')']), '-append', '-quality', '86', join(out, 'pops.jpg')]); rows.flat().forEach(f => rmSync(f)); console.log('wrote', join(out, 'pops.jpg'), '(left to right: two frames before, one before, the pop, one after)') }
  for (const p of page.problems) console.log('PAGE', p)
} catch (error) { console.error(String(error.message ?? error)); process.exitCode = 1 } finally { await page?.close(); site.close() }
