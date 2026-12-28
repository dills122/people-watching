// Paints everything once. `npm run bake -- market [land|sky|finish|people|things]`
import { paintLand } from './paint/land.js'
import { paintPeople } from './paint/people.js'
import { paintFinish, paintSky } from './paint/finish.js'
import { paintThings } from './paint/things.js'
import { proof } from './paint/proof.js'
import { brush, canvas, ctx, sheet, use } from './paint/kit.js'
export default async function bake({ save, only }) {
  const want = n => !only || only === n
  if (want('land') || want('things')) {
    const L = paintLand()
    { const t = paintThings(L.shopG); await save('things.webp', t.sheet, 0.92); await save('things.json', { size: t.size, things: t.things }) }
    const cw = L.main.canvas.width, ch = L.main.canvas.height
    // Panes, whose they are, and where there is sky, in one picture.
    const a = L.main.getImageData(0, 0, cw, ch), m = L.maskG.getImageData(0, 0, cw, ch).data, ids = L.idG.getImageData(0, 0, cw, ch).data, out = new ImageData(cw, ch)
    for (let i = 0; i < m.length; i += 4) { out.data[i] = m[i] * m[i + 3] / 255; out.data[i + 1] = ids[i + 3] > 250 ? ids[i] : 0; out.data[i + 2] = 255 - a.data[i + 3]; out.data[i + 3] = 255 }
    // Give every window its own number, so a house can light one room at a time: in blue, wherever there is a pane.
    const w2 = cw / 2, h2 = ch / 2, near = new Uint8Array(w2 * h2), room = new Uint8Array(w2 * h2), stack = []; let count = 0
    for (let y = 3; y < h2 - 3; y++) for (let x = 3; x < w2 - 3; x++) if (out.data[(y * 2 * cw + x * 2) * 4] > 60) for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) near[(y + v) * w2 + x + u] = 1
    for (let i = 0; i < near.length; i++) if (near[i] && !room[i]) { const n = 1 + (++count * 97) % 199; stack.push(i); room[i] = n; while (stack.length) { const j = stack.pop(); for (const q of [j - 1, j + 1, j - w2, j + w2]) if (near[q] && !room[q]) { room[q] = n; stack.push(q) } } }
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = (y * cw + x) * 4, n = room[(y >> 1) * w2 + (x >> 1)]; if (n && out.data[i] > 4) out.data[i + 2] = n }
    const map = sheet(cw, ch); map.putImageData(out, 0, 0); await save('marks.webp', map.canvas, 1)
    const g = L.main; g.save(); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#c5d2cb'; g.fillRect(0, 0, 1600, 900); g.restore(); use(g); brush(5, 0.85, 1.1); brush(3, 0.4, 0.7)
    await save('land.webp', g.canvas, 0.9)
    await save('land.json', { clock: L.clock, chimneys: L.chimneys, doors: L.doors, road: L.road.filter((_, i) => i % 3 === 0) })
  }
  if (want('finish')) { await save('finish.webp', paintFinish(), 0.72); await save('sky.webp', paintSky(), 0.9) }
  if (want('people')) {
    const f = paintPeople(); await Promise.all(f.sheets.map((c, i) => save(`people-${i}.webp`, c, 1))); await save('people.json', { index: f.index, cells: f.cells, size: f.size })
    if (only === 'people') await save('test-people.png', proof(f))
  }
}
