// Makes the cover and the day-in-six-places sheet from site/pictures:  npm run cover     (macOS, with Chrome and ImageMagick)
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { open } from '../jam/chrome.js'
import { scenes } from '../site/scenes.js'
const root = resolve(import.meta.dirname, '..'), docs = join(root, 'docs/images'), at = (...p) => pathToFileURL(join(root, ...p)).href; mkdirSync(docs, { recursive: true })
const hours = { market: '0845', courtyard: '2200', station: '0845', marrakech: '1930', diner: '2200', cafe: '1730' }, page = join(root, 'docs/cover.html'), shot = join(root, 'docs/cover.png')
writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:B;src:url(${at('node_modules/@fontsource-variable/besley/files/besley-latin-wght-normal.woff2')});font-weight:400 900}
@font-face{font-family:H;src:url(${at('node_modules/@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2')});font-weight:100 900}
body{margin:0;width:1200px;height:630px;background:#10162b;color:#f3ecdc;display:grid;grid-template-rows:1fr auto;overflow:hidden}
header{display:flex;align-items:center;justify-content:space-between;padding:0 44px}h1{font:700 86px/1 B;letter-spacing:-.025em;margin:0}p{font:500 25px/1.35 H;margin:0;color:#ffcb66}
div{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}img{display:block;width:100%}</style>
<header><h1>People Watching</h1><p>Six painted places.<br>They keep your clock.</p></header><div>${scenes.map(s => `<img src="${at('site/pictures', `${s.id}-${hours[s.id]}.jpg`)}">`).join('')}</div>`)
const tab = await open(at('docs/cover.html'), { width: 1200, height: 630, scale: 2, ready: 'document.fonts.status === "loaded" && [...document.images].every(i => i.complete && i.naturalWidth)' })
await tab.shot(shot); await tab.close()
execFileSync('magick', [shot, '-resize', '1200x', '-strip', '-interlace', 'Plane', '-quality', '86', join(root, 'site/cover.jpg')])
execFileSync('magick', [shot, '-resize', '1800x', '-strip', '-interlace', 'Plane', '-quality', '86', join(docs, 'cover.jpg')]); rmSync(shot); rmSync(page)
const rows = scenes.flatMap(s => ['(', ...['0630', '1230', '1730', '2200'].map(h => join(root, 'site/pictures', `${s.id}-${h}.jpg`)), '-resize', '450x253!', '-bordercolor', '#10162b', '-border', '3', '+append', ')'])
execFileSync('magick', [...rows, '-append', '-strip', '-interlace', 'Plane', '-quality', '84', join(docs, 'day.jpg')])
process.exit(0)
