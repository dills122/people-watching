// Paints the hall once in each light, the masks for relighting it, the kiosk, the rail and the lettering.
//   npm run bake -- station            everything
//   npm run bake -- station hall       only the paintings   (also: masks, kiosk, rail, letters)
import { W, H } from './view.js'
import { LIGHTS, painter } from './hall.js'
import { PLACES } from './timetable.js'
export const KCUT = [576, 322, 204, 300], RAILTOP = 838, SCALE = 2
const MASKS = { a: ['floor', 'inlay', 'train'], b: ['glassL', 'glassR', 'glassE'], c: ['tickets', 'shops', 'letters'], d: ['lamps', 'door', null] }

export default async function bake({ save, only }) {
  const wants = part => !only || only === part
  if (wants('hall')) for (const [name, light] of Object.entries(LIGHTS)) await save(name + '.webp', painter(SCALE, light).hall(), 0.9)
  if (wants('masks')) for (const [name, parts] of Object.entries(MASKS)) {
    const out = new ImageData(W * SCALE, H * SCALE)
    parts.forEach((want, ch) => { if (!want) return; const c = painter(SCALE, LIGHTS.cloudy, want).hall(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) out.data[i + ch] = d[i] })
    for (let i = 3; i < out.data.length; i += 4) out.data[i] = 255
    const c = new OffscreenCanvas(W * SCALE, H * SCALE); c.getContext('2d').putImageData(out, 0, 0); await save(`mask-${name}.webp`, c, 1)
  }
  if (wants('kiosk')) {
    const [w, h] = [KCUT[2] * SCALE, KCUT[3] * SCALE], c = new OffscreenCanvas(w * 4, h * 2), g = c.getContext('2d')
    Object.values(LIGHTS).forEach((light, i) => { const p = painter(SCALE, light); g.drawImage(p.kiosk('front', KCUT), i * w, 0); g.drawImage(p.kiosk('back', KCUT), i * w, h) })
    g.drawImage(painter(SCALE, LIGHTS.cloudy, 'dial').kiosk('front', KCUT), 3 * w, 0); await save('kiosk.webp', c, 0.94)
  }
  if (wants('rail')) await save('rail.webp', painter(SCALE).rail(RAILTOP), 0.92)
  if (wants('letters')) { // everything the departures board can say, as white type
    const c = new OffscreenCanvas(1024, 1024), g = c.getContext('2d'), at = {}; let x = 4, y = 0
    g.fillStyle = '#fff'; g.textBaseline = 'middle'
    const put = (key, text, font, most) => { g.font = font; const w = Math.ceil(Math.min(g.measureText(text).width, most ?? 1e9)) + 6; if (x + w > 1020) { x = 4; y += 64 } g.fillText(text, x + 3, y + 32, most); at[key] = [x, y, w, 64]; x += w + 4 }
    put('title', 'D E P A R T U R E S', '700 54px Futura'); for (const ch of '0123456789.') put(ch, ch, '600 42px Futura'); for (const p of [...PLACES, 'LATE', 'NOW']) put(p, p, '600 42px Futura', 440)
    await save('letters.webp', c, 1); await save('letters.json', at)
  }
}
