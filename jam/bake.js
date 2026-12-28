//   npm run bake -- <id> [only]     runs scenes/<id>/bake.js in Chrome and saves what it paints to scenes/<id>/assets/
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { serve } from './preview.js'
import { scene } from './scene.js'
import { open } from './chrome.js'
const [id, only = ''] = process.argv.slice(2), { folder } = scene(id), site = await serve(id), began = Date.now()
try {
  const page = await open(`${site.url}bake?only=${only}`, { ready: 'window.baked', wait: 600000 })
  for (const p of page.problems) console.log('PAGE', p)
  await page.close()
  const files = readdirSync(join(folder, 'assets')).map(f => [f, statSync(join(folder, 'assets', f)).size])
  for (const [f, n] of files) console.log(`${(n / 1024).toFixed(0).padStart(7)} KB  ${f}`)
  console.log(`${(files.reduce((a, f) => a + f[1], 0) / 1048576).toFixed(1)} MB in all, baked in ${((Date.now() - began) / 1000).toFixed(0)} s`)
} catch (error) { console.error(String(error.message ?? error)); process.exitCode = 1 } finally { site.close() }
