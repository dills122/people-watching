// Takes each place's picture at the hours the front page uses:  npm run stills -- [id ...]     (macOS, with Chrome and ImageMagick)
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { open } from '../jam/chrome.js'
import { serve } from '../jam/preview.js'
import { pictures } from '../site/clock.js'
import { scenes } from '../site/scenes.js'
const folder = resolve(import.meta.dirname, '../site/pictures'), wanted = process.argv.slice(2); mkdirSync(folder, { recursive: true })
const days = { market: 62, courtyard: 57, station: 60, marrakech: 59, diner: 60, cafe: 60 } // an ordinary good day in each
for (const { id } of scenes) {
  if (wanted.length && !wanted.includes(id)) continue
  const site = await serve(id), page = await open(site.url + '?at=12:00', { ready: 'window.painting', scale: 2 })
  for (const clock of pictures) {
    const name = join(folder, `${id}-${clock.replace(':', '')}`)
    await page.run(`painting.show('${clock}', ${days[id]}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`); await page.shot(name + '.png')
    execFileSync('magick', [name + '.png', '-resize', '1280x720!', '-strip', '-interlace', 'Plane', '-quality', '82', name + '.jpg']); rmSync(name + '.png')
  }
  await page.close(); await site.close?.(); console.log('pictures of', id)
}
process.exit(0)
