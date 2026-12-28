import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { DAY, HOUR } from '../engine/living-timeline.js'
import { version } from './runtime.js'

export function scene(id = 'starter') {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new Error('Pass a scene ID, e.g. starter')
  const folder = resolve(import.meta.dirname, '../scenes', id)
  const manifest = JSON.parse(readFileSync(folder + '/manifest.json', 'utf8'))
  const { epoch, seed, engine, utcOffset, dayStart } = manifest
  if (manifest.id !== id || !seed || engine !== version) throw new Error('Check id, seed and engine in manifest.json')
  if (!epoch?.endsWith('Z') || ((Date.parse(epoch) / HOUR + utcOffset) % 24 + 24) % 24 !== dayStart || Date.parse(epoch) + DAY > Date.now()) {
    throw new Error('epoch must be a past UTC instant that falls on dayStart o’clock local time')
  }
  const file = name => folder + '/' + name
  return { manifest, folder, world: file('world.js'), entry: file('index.js'), bake: existsSync(file('bake.js')) && file('bake.js') }
}
export const load = async id => { const s = scene(id); return { ...s, ...(await import(pathToFileURL(s.world))) } }
