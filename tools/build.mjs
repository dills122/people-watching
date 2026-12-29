// Builds the whole site into _site/, which is what GitHub Pages serves.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { build } from 'esbuild'
import { marked } from 'marked'
import { scene } from '../jam/scene.js'
import { pictures } from '../site/clock.js'
import { scenes } from '../site/scenes.js'
const root = resolve(import.meta.dirname, '..'), site = join(root, 'site'), out = join(root, '_site'), to = (...p) => join(out, ...p)
rmSync(out, { recursive: true, force: true }); for (const d of ['fonts', 'pictures', 'paintings']) mkdirSync(to(d), { recursive: true })

for (const { id } of scenes) {
  const { manifest, folder } = scene(id)
  await build({
    stdin: { resolveDir: root, contents: `
      import definition from './scenes/${id}/world.js'
      import { buildWorld, instant, localTime, worldTime } from './jam/runtime.js'
      export { mount } from './scenes/${id}/index.js'
      ${existsSync(join(folder, 'music.js')) ? `export * as music from './scenes/${id}/music.js'` : ''}
      const manifest = ${JSON.stringify(manifest)}
      export const build = () => buildWorld(manifest, definition), now = () => worldTime(manifest)
      export const at = (day, clock) => instant(manifest, day, clock), local = time => localTime(manifest, time)` },
    outfile: to('paintings', id + '.js'), format: 'esm', bundle: true, minify: true, legalComments: 'eof'
  })
  cpSync(join(folder, 'assets'), to('paintings', id), { recursive: true })
  // The visitors' guide, without its title, which the panel already has, and one heading level down.
  const guide = readFileSync(join(folder, 'CAST.md'), 'utf8').replace(/^# .*\n+/, '').replace(/^(#+) /gm, '#$1 ')
  writeFileSync(to('paintings', id, 'who.html'), marked.parse(guide))
}

const tile = s => `
      <li><a href="#${s.slug}"><span class="pane"><img data-id="${s.id}" src="pictures/${s.id}-1930.jpg" alt="${s.alt}" width="1280" height="720"></span><h2>${s.title}</h2><p class="place">${s.place}</p></a><p class="look">${s.look}</p></li>`
const page = readFileSync(join(site, 'index.html'), 'utf8'), mark = '<!--WALL-->'; if (!page.includes(mark)) throw new Error('index.html has lost its wall')
writeFileSync(to('index.html'), page.replace(mark, scenes.map(tile).join('') + '\n    '))
await build({ entryPoints: [join(site, 'app.js')], outfile: to('app.js'), format: 'esm', bundle: true, minify: true, external: ['./paintings/*'] })
await build({ entryPoints: [join(site, 'style.css')], outfile: to('style.css'), bundle: true, minify: true, external: ['fonts/*'] })
cpSync(join(site, 'icon.svg'), to('icon.svg'))
if (existsSync(join(site, 'cover.jpg'))) cpSync(join(site, 'cover.jpg'), to('cover.jpg'))
for (const { id } of scenes) for (const p of pictures) { const name = `${id}-${p.replace(':', '')}.jpg`; cpSync(join(site, 'pictures', name), to('pictures', name)) }
for (const font of ['besley', 'hanken-grotesk']) {
  const from = join(root, 'node_modules/@fontsource-variable', font); cpSync(join(from, `files/${font}-latin-wght-normal.woff2`), to('fonts', font + '.woff2')); cpSync(join(from, 'LICENSE'), to('fonts', font + '-LICENSE.txt'))
}
cpSync(join(root, 'node_modules/ordinary-hours/LICENSE'), to('paintings/ordinary-hours-LICENSE.txt')); writeFileSync(to('.nojekyll'), '')
console.log(`Built ${scenes.length} paintings into _site`)
