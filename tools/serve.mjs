// Shows the built site on this computer:  npm run build && npm start
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
const root = resolve(import.meta.dirname, '../_site'), port = +(process.env.PORT ?? process.argv[2] ?? 5197)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.bin': 'application/octet-stream', '.txt': 'text/plain; charset=utf-8' }
if (!existsSync(join(root, 'index.html'))) { console.error('There is nothing to show yet. Run npm run build first.'); process.exit(1) }
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(req.url.split('?')[0]), file = resolve(root, '.' + (path.endsWith('/') ? path + 'index.html' : path))
    if (!file.startsWith(root + sep) || !types[extname(file)]) return res.writeHead(404).end()
    const body = await readFile(file); res.writeHead(200, { 'Content-Type': types[extname(file)], 'Cache-Control': 'no-cache' }).end(body)
  } catch { if (!res.headersSent) res.writeHead(404); res.end() }
}).listen(port, '127.0.0.1', () => console.log(`People Watching: http://localhost:${port}/`))
