// Everything slow and beautiful, painted once.   npm run bake -- cafe [people|things|place]
import { dress } from './tailor.js'
import { people } from './wardrobe.js'
import { things as first } from './props.js'
import { things2 } from './props2.js'
import { things3 } from './props3.js'
import { thing, pack, file } from './pack.js'
import { place } from './survey.js'

const things = { ...first, ...things2, ...things3 }

export default async function bake({ save, only }) {
  const want = k => !only || only === k
  if (want('people')) {
    const models = []; for (const [id, w] of Object.entries(people)) if (w.cut) { const t = performance.now(), m = dress(w.cut); models.push([id, m]); const lo = dress({ ...w.cut, res: 2.35, bare2: 1 }); lo.face = null; models.push([id + '~', lo]); const tiny = dress({ ...w.cut, res: 4.1, bare2: 1 }); tiny.face = null; models.push([id + '~~', tiny]); console.info(id, m.verts.length, lo.verts.length, tiny.verts.length, m.strokes.length, Math.round(performance.now() - t)) }
    for (const [id, f] of Object.entries(things)) { const [build, o] = [f].flat(); models.push(['t:' + id, thing(build, { ...o, seed: id.length * 7 + id.charCodeAt(0) })]) }
    const { json, bytes } = pack(models); await save('models.json', json); await save('models.bin', file(bytes))
  }
  if (want('place')) await place(save)
}
