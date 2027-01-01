// Paint slow, beautiful things once. `only` picks one part: figures, props, cat, backdrop, ground.
import { sheet, pack } from './paint.js'
import { figureCells } from './figures.js'
import { propCells } from './props.js'
import { moreCells } from './extras.js'
import { catCells } from './catcells.js'
import { atlas, ground, town, terraceCells } from './backdrop.js'
import { ATLAS, GROUND, TOWN } from './areas.js'
export const SIZE = 2048

export default async function bake({ save, only }) {
  const book = {}
  async function album(name, cells, { S = 1, seed = 7, top = 3, quality, detail = 1, layer, size = SIZE } = {}) {
    const count = pack(cells, size), index = {}
    for (let i = 0; i < count; i++) {
      const s = sheet(size, size, S, seed + i, detail)
      s.stage(() => { for (const [n, c] of cells.entries()) if (c.sheet === i) { s.reseed(seed * 1000 + n); const all = Object.values(s.B); for (const L of all) { L.save(); L.beginPath(); L.rect(c.x - 2, c.y - 2, c.w + 4, c.h + 4); L.clip() } c.draw(s, c.x, c.y); for (const L of all) L.restore() } }, layer) // each part keeps to its own box
      await save(`${name}${i}a.webp`, s.pigment(top), quality?.[0] ?? .95); await save(`${name}${i}b.webp`, s.maps(), quality?.[1] ?? .9)
    }
    for (const c of cells) index[c.name] = [c.sheet, c.x, c.y, c.w, c.h, +(+c.ox).toFixed(1), +(+c.oy).toFixed(1), ...(c.k != null ? [c.k, ...(c.y0 != null ? [+c.y0.toFixed(2)] : [])] : [])]
    book[name] = { sheets: count, index }
    await save(name + '.json', book[name])
  }
  const wide = async (name, at, S, paint, { top = 3, q = [.95, .9], one } = {}) => { const s = sheet(at.w, at.h, S, 77); paint(s); await save(name + 'a.webp', s.pigment(top, one), q[0]); if (!one) await save(name + 'b.webp', s.maps(), q[1]) }
  if (!only || only === 'props') await album('props', [...propCells(), ...terraceCells(), ...moreCells()], { seed: 31, layer: { a: { wob: 1.2 }, b: { wob: 1.5 }, c: { wob: 1 } } })
  // a small sheet of its own, which index.js lays on the empty half of the last sheet of props
  if (!only || only === 'cat') await album('cat', catCells(), { seed: 47, size: 512, layer: { a: { wob: 1 }, b: { wob: 1.2 }, c: { wob: .8 } } })
  if (!only || only === 'backdrop') { await wide('town', TOWN, 2, town); await wide('atlas', ATLAS, 1.5, atlas) }
  if (!only || only === 'ground') await wide('ground', GROUND, 1.5, ground, { top: 2, q: [.9], one: true })
  if (!only || only === 'figures') await album('figures', figureCells(), { top: 2.4, layer: { a: { wob: .9, r: 3, edge: 1.15, pools: .34 }, b: { wob: 1.4, r: 3, edge: .9 }, c: { wob: .7 } } })
}
