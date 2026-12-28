import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { scene } from './scene.js'

const types = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.bin': 'application/octet-stream' }
const shell = (title, script) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><style>body{margin:0;background:#111}canvas{display:block;width:100vw;height:100dvh}pre{position:fixed;inset:0;margin:0;padding:2rem;background:#fff;color:#c00;white-space:pre-wrap}</style>
<canvas></canvas><script type="module">
const fail = e => { const p = document.createElement('pre'); p.textContent = String(e?.stack || e); document.body.append(p); window.failed = p.textContent; console.error(e) }
addEventListener('error', e => fail(e.error ?? e.message)); addEventListener('unhandledrejection', e => fail(e.reason))
${script}</script></html>`

export async function serve(id) {
  const { folder } = scene(id), assets = join(folder, 'assets')
  const bundle = async contents => (await build({ stdin: { resolveDir: folder, contents }, format: 'esm', write: false, bundle: true })).outputFiles[0].contents
  const live = () => { const s = scene(id); return bundle(`
    import { mount } from ${JSON.stringify(s.entry)}
    import definition from ${JSON.stringify(s.world)}
    import { preview } from ${JSON.stringify(resolve(import.meta.dirname, 'view.js'))}
    preview(${JSON.stringify(s.manifest)}, definition, mount).catch(e => { window.failed = String(e.stack || e); throw e })`) }
  const baker = () => bundle(`
    import bake from ${JSON.stringify(scene(id).bake)}
    const save = async (name, what, quality = 0.92) => {
      const body = typeof what?.toBlob === 'function' ? await new Promise(r => what.toBlob(r, name.endsWith('.png') ? 'image/png' : 'image/webp', quality)) : what?.convertToBlob ? await what.convertToBlob({ type: name.endsWith('.png') ? 'image/png' : 'image/webp', quality }) : typeof what === 'string' ? what : JSON.stringify(what)
      const r = await fetch('/assets/' + name, { method: 'PUT', body }); if (!r.ok) throw new Error(await r.text())
    }
    bake({ save, only: new URLSearchParams(location.search).get('only') }).then(() => { window.baked = true })`)
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    const path = decodeURIComponent(req.url.split('?')[0])
    try {
      if (path === '/') return res.writeHead(200, { 'Content-Type': 'text/html' }).end(shell(id + ' preview', "import('/live.js').catch(fail)"))
      if (path === '/bake') return res.writeHead(200, { 'Content-Type': 'text/html' }).end(shell(id + ' bake', "import('/bake.js').catch(fail)"))
      if (path === '/live.js' || path === '/bake.js') { const code = await (path === '/live.js' ? live() : baker()); return res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(code) }
      const name = path.match(/^\/assets\/([\w-]+\.(?:webp|png|jpg|json|bin))$/)?.[1]
      if (name && req.method === 'PUT') {
        const chunks = []; for await (const c of req) chunks.push(c)
        mkdirSync(assets, { recursive: true }); writeFileSync(join(assets, name), Buffer.concat(chunks)); return res.writeHead(200).end()
      }
      if (name && existsSync(join(assets, name))) return res.writeHead(200, { 'Content-Type': types[extname(name)] }).end(readFileSync(join(assets, name)))
      res.writeHead(404).end()
    } catch (error) { res.writeHead(500, { 'Content-Type': 'text/plain' }).end(String(error)); console.error(String(error)) }
  })
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await serve(process.argv[2])
  console.log(`Live      ${url}\nHeld      ${url}?at=18:30\nFast      ${url}?from=05:00&speed=600\nPress Ctrl-C to stop.`)
}
