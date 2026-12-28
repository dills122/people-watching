// Runs jam/check.js on every painting. Each one uses four threads, so only as many run at once as there is room for, the slow ones first.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { join, resolve } from 'node:path'
import { scenes } from '../site/scenes.js'
const root = resolve(import.meta.dirname, '..'), slow = ['station', 'cafe', 'market'], queue = scenes.map(s => s.id).sort((a, b) => slow.includes(b) - slow.includes(a)), failed = []
const one = id => new Promise(done => {
  const started = Date.now(), child = spawn(process.execPath, [join(root, 'jam/check.js'), id], { cwd: root }); let said = ''
  for (const s of [child.stdout, child.stderr]) s.on('data', d => { said += d })
  child.on('close', code => { if (code) failed.push(id); console.log(`\n${id} (${Math.round((Date.now() - started) / 1000)} s)\n${said.trimEnd()}`); done() })
})
await Promise.all(Array.from({ length: Math.min(3, Math.max(1, Math.floor(availableParallelism() / 4))) }, async () => { while (queue.length) await one(queue.shift()) }))
if (failed.length) { console.error(`\nFAILED: ${failed.join(', ')}`); process.exit(1) }
