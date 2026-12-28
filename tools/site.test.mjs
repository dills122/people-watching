// Checks the built site in _site/. Run npm run build first.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { chance } from '../jam/music.js'
import { pictures } from '../site/clock.js'
import { scenes } from '../site/scenes.js'
const out = resolve(import.meta.dirname, '../_site'), read = name => readFileSync(join(out, name), 'utf8'), has = name => assert.ok(existsSync(join(out, name)) && statSync(join(out, name)).size > 0, name + ' is missing')

test('everything the page asks for is there', () => {
  const html = read('index.html'), css = read('style.css'), app = readFileSync(resolve(import.meta.dirname, '../site/app.js'), 'utf8')
  for (const [, name] of html.matchAll(/(?:src|href)="([^"#:]+)"/g)) has(name)
  for (const [, name] of css.matchAll(/url\("?([^")]+)"?\)/g)) has(name)
  for (const [, id] of app.matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(html.includes(`id="${id}"`), 'nothing is called ' + id)
  for (const { id, slug } of scenes) { assert.ok(html.includes(`href="#${slug}"`)); has(`paintings/${id}.js`); for (const p of pictures) has(`pictures/${id}-${p.replace(':', '')}.jpg`); assert.match(read(`paintings/${id}/who.html`), /<h3>/) }
  has('cover.jpg'); has('fonts/besley-LICENSE.txt'); has('fonts/hanken-grotesk-LICENSE.txt'); has('paintings/living-timeline-LICENSE.txt')
})
for (const { id, days, times } of scenes) test(`${id} can go to every moment it offers`, async () => {
  const scene = await import(join(out, 'paintings', id + '.js')), today = scene.local(scene.now()).day
  for (const [name, day, clock] of [...days.map(d => [d[0], d[2], d[3]]), ...times.map(t => [t[0], today, t[1]])]) {
    const time = scene.at(day, clock), l = scene.local(time), [h, m] = clock.split(':'); assert.equal(Math.round(l.hour * 60), h * 60 + +m, name); assert.ok(scene.build().at(time), name)
  }
})
for (const { id } of scenes) test(`${id} has music for every hour, and the same music for the same minute`, async () => {
  const { music, build, at } = await import(join(out, 'paintings', id + '.js')), world = build(), voices = Object.keys(music.voices); assert.ok(music.title && voices.includes(music.lead))
  for (const clock of ['04:20', '08:00', '13:00', '19:00', '23:30']) {
    const from = at(60, clock), write = () => { const random = chance('test', world.at(from)), all = []; let last, time = 0; for (let n = 0; n < 40; n++) { const frame = world.at(from + Math.floor(time * 1000)); last = music.phrase({ n, random, frame, hour: frame.local.hour, last }); time += last.seconds; all.push([last.seconds, last.notes]) } return all }
    const all = write(); assert.deepEqual(all, write()); assert.ok(all.some(([, notes]) => notes.some(x => x.voice === music.lead)), 'no tune at ' + clock)
    for (const [seconds, notes] of all) { assert.ok(seconds >= 3 && seconds <= 45); for (const x of notes) assert.ok(voices.includes(x.voice) && x.at >= 0 && x.at < seconds && x.seconds > 0 && x.pitch >= 24 && x.pitch <= 96 && x.loud > 0 && x.loud <= 1, JSON.stringify(x)) }
  }
})
test('words can be read in every light', () => {
  const css = readFileSync(resolve(import.meta.dirname, '../site/style.css'), 'utf8')
  const lum = hex => { const v = (hex.length === 4 ? [...hex.slice(1)].map(c => c + c) : hex.slice(1).match(/../g)).map(c => parseInt(c, 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return v[0] * .2126 + v[1] * .7152 + v[2] * .0722 }
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }
  const themes = [...css.matchAll(/(?:^:root|^\[data-light=\w+\])\{(--bg[^}]+)\}/gm)].map(m => Object.fromEntries(m[1].split(';').map(p => p.split(':').map(s => s.trim().replace(/^--/, ''))))); assert.equal(themes.length, 4)
  for (const t of themes) for (const [a, b] of [['ink', 'bg'], ['soft', 'bg'], ['hot', 'bg'], ['on', 'hot'], ['ink', 'line']]) assert.ok(ratio(t[a], t[b]) >= 4.5, `${a} on ${b}: ${ratio(t[a], t[b]).toFixed(1)} ${t[a]} ${t[b]}`)
})
test('nothing private is in it', () => {
  for (const name of readdirSync(out, { recursive: true })) if (/\.(html|js|css|txt|json)$/.test(name)) assert.ok(!/\/Users\/|@gmail/.test(read(name)), name)
})
