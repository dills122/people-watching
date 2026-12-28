// What people wear and the things they push, sit on and carry about. All of it follows from a die: same roll, same clothes.
import { thing } from './figure.js'
import { reaches } from './motion.js'
import { TAU, clamp, mix, rng, smooth } from './view.js'

export const HOT = '#dc4a28', SKIN = ['#e2b08a', '#d59b72', '#c98a60', '#8a5636', '#6b4028', '#e6b994', '#a86e47', '#d9a77f'], HAIR = ['#2a1a12', '#3a2416', '#5c3a20', '#141414', '#8a7a62', '#b9ad96', '#7a4524']
const COATS = ['#143f48', '#1b4a54', '#33211a', '#5c3a20', '#2a3a40', '#2b5257', '#7a5a38', '#41372c', '#6a4a2c', '#a47a48', '#8a6a42'], WCOATS = ['#143f48', '#7a4f29', '#33211a', '#b98a55', '#2b6266', '#d8c39a', '#4a3a30', '#6f9a92', '#1b4a54', '#a9572f']
// In the evening people dress for the lamps: more of the red, the cream and the teal.
const LATE = ['#2b6266', '#8a5a34', '#a47a48', '#5c3a20', '#2b5257', '#b98a55', '#41372c', '#1b4a54', '#7a3a26'], WLATE = ['#c0502c', '#d8c39a', '#2b6266', '#b98a55', '#6f9a92', '#a9572f', '#e0b878', '#7a4f29', '#1b4a54', '#8a3a24']
const GOWNS = ['#b8482a', '#e6d6b0', '#2b6266', '#8a3a24', '#6f9a92', '#e6b866', '#dc4a28', '#1b4a54'], CASES = ['#7a4f29', '#a47a48', '#33211a', '#143f48', '#b98a55', '#5c3a20', '#8a3a24', '#d8c39a']

// `mood`: 'day', 'late' (dinner and theatre people about) or 'rest' (weekend: families, brighter hats)
// The day they dress for. Set before a scene's people are made (see world.js), so that the same day always gives the same clothes.
let NOW = { warm: 0.2 }; const SPRING = ['#9db7a4', '#f0e2c2', '#8fb0ae', '#e0a07c', '#d8c39a', '#e6b866', '#c9a874', '#dfe0cd', '#6f9a92'], RUST = ['#a9572f', '#8a5a34', '#b98a55', '#7a3a26', '#5e6b4e', '#a47a48', '#6b5836'], LINEN = ['#d8c39a', '#c9b48c', '#b9a27a', '#e6dcc0', '#9db0a6', '#c9a874', '#8a9a8c'], MACS = ['#c9a874', '#b9a27a', '#3a5254', '#8a7a5a', '#d8c39a']
export const dressFor = info => { NOW = info }
// The same person in the clothes of the season. Their size, face and way of holding themselves stay as they were.
function seasonal(o, c, r) {
  const { warm = 0.2, fall, sky } = NOW, light = smooth(0.12, 0.46, warm), pick = a => a[Math.floor(r() * a.length)], wet = sky?.falls.length > 1 || sky?.falls[0]?.to - sky?.falls[0]?.from > 5000
  if (o.wear === 'gown' || o.hat === 'topper') return
  if (o.fem) {
    if (warm > 0.45) o.collar = r() < 0.4 ? '#f8ecd0' : null
    if (r() < light * (fall ? 0 : 0.62)) { c.coat = pick(SPRING); if (o.wear === 'full') c.skirt = mix(c.coat, '#f8ecd0', 0.35); if (r() < 0.6) { c.hat = pick(['#f0e2c2', '#e6cf9a', '#d8c39a', HOT]); c.band = pick([HOT, '#143f48', '#6f9a92', '#a9572f']) } if (o.hat && r() < smooth(0.3, 0.7, warm) * 0.75) o.hat = 'straw' }
    else if (fall && warm < 0.75 && r() < 0.42) { c.coat = pick(RUST); c.hat = mix(c.coat, '#33211a', 0.45) }
    if (r() < smooth(0.5, 0.8, warm) * 0.8) { o.bare = true; o.hem = Math.max(o.hem, 0.36) }
    if (warm < 0.14) { if (r() < 0.5) o.collar = pick(['#5c3a20', '#33211a', '#d8c39a', '#8a7a62']); if (r() < 0.6) c.glove = pick(['#33211a', '#5c3a20', '#143f48']); if (r() < 0.24) o.scarf = pick([HOT, '#d8c39a', '#6f9a92']); if (r() < 0.3) c.shoe = '#33211a' }
    if (wet && r() < 0.2) { o.wear = 'coat'; o.collar = null; o.belt = '#7a6a4a'; c.coat = pick(MACS); c.hat = mix(c.coat, '#33211a', 0.3) }
  } else {
    if (warm > 0.4) { o.scarf = undefined }
    if (o.wear === 'overcoat' && r() < smooth(0.24, 0.72, warm)) o.wear = 'suit'
    if (o.wear === 'overcoat' && !fall && r() < light * 0.5) { c.coat = pick(['#c9a874', '#b9a27a', '#d8c39a', '#9aa58c', '#8fa39c']); o.hem = 0.54 }
    if (o.wear === 'overcoat' && fall && r() < 0.35) c.coat = pick(RUST)
    if (o.wear === 'suit' && r() < smooth(0.3, 0.85, warm) * (fall ? 0.4 : 0.72)) { c.coat = pick(LINEN); c.legs = r() < 0.6 ? mix(c.coat, '#33211a', 0.18) : '#e6dcc0' }
    if (o.hat && r() < smooth(0.42, 0.85, warm) * (fall ? 0.2 : 0.72)) { o.hat = r() < 0.45 ? 'boater' : 'fedora'; c.hat = pick(['#f0e2c2', '#e6cf9a', '#e6dcc0']); c.band = pick([HOT, '#143f48', '#33211a', '#33211a']) }
    if (r() < smooth(0.62, 0.95, warm) * 0.34) { o.wear = 'shirt'; c.coat = pick(['#f4ead2', '#f4ead2', '#d8e0d2', '#e6cfa8']); o.bare = r() < 0.6 }
    if (warm < 0.14) { if (r() < 0.75) o.wear = 'overcoat'; if (r() < 0.42) o.scarf = pick([HOT, '#d8c39a', '#6f9a92', '#a9572f', '#5e6b4e']); if (r() < 0.6) c.glove = pick(['#33211a', '#5c3a20']) }
    if (wet && r() < 0.24) { o.wear = 'overcoat'; o.belt = '#7a6a4a'; o.hem = 0.44; c.coat = pick(MACS) }
  }
}
const feasting = (o, c, r) => { if (NOW.feast?.name === 'easter' && NOW.feast.n >= 0 && o.fem && o.hat && r() < 0.62) { o.hat = 'straw'; o.posy = [HOT, '#f8ecd0', '#e6b866', '#e0a07c'][Math.floor(r() * 4)]; c.hat = ['#f0e2c2', '#e6cf9a', '#9db7a4', '#d8c39a'][Math.floor(r() * 4)] } }
export function man(r, mood = 'day', e = {}) {
  const pick = a => a[Math.floor(r() * a.length)], late = mood === 'late', c = { coat: pick(late ? LATE : COATS), legs: pick(['#1d2b30', '#2a221d', '#3b3a34', '#5a4a38', '#24383e']), hat: pick(['#2b3a40', '#33211a', '#5c3a20', '#2b4a4e', '#7a6a50', '#8a7044']), skin: pick(SKIN), hair: pick(HAIR), shirt: '#f4ead2', tie: r() < 0.2 ? HOT : pick(['#143f48', '#5c3a20', '#a9572f']), bag: pick(['#5c3a20', '#7a4f29', '#33211a', '#a47a48']) }
  const o = { h: 0.96 + r() * 0.12, wear: r() < (mood === 'rest' ? 0.5 : 0.66) ? 'overcoat' : 'suit', hat: r() < 0.8 ? 'fedora' : pick(['homburg', 'bowler', 'cap', 'cap', null]), build: 0.92 + r() * 0.3, hem: 0.46 + r() * 0.14 }
  if (r() < 0.12) o.scarf = pick([HOT, '#d8c39a', '#6f9a92', '#a9572f']); if (r() < 0.12) o.beard = c.hair; if (r() < 0.08) c.band = pick([HOT, '#d8c39a', '#6f9a92'])
  if (late && r() < 0.07) Object.assign(o, { wear: 'overcoat', hat: 'topper', hem: 0.4, scarf: '#f4ead2' }), Object.assign(c, { coat: '#18303a', hat: '#13242b', tie: '#f4ead2' })
  seasonal(o, c, rng(Math.floor(o.h * 1e9)))
  return { ...o, ...e, c: { ...c, ...e.c } }
}
export function woman(r, mood = 'day', e = {}) {
  const pick = a => a[Math.floor(r() * a.length)], late = mood === 'late', coat = pick(late || (mood === 'rest' && r() < 0.5) ? WLATE : WCOATS)
  const c = { coat, hat: r() < 0.12 ? HOT : mix(coat, pick(['#0b242c', '#33211a', '#f8ecd0', '#f8ecd0']), 0.4), skin: pick(SKIN), hair: pick(HAIR), stocking: '#a87c58', shoe: '#1b1310', bag: pick(['#33211a', '#7a4f29', '#8a3a24']) }
  const o = { h: 0.89 + r() * 0.11, fem: true, wear: 'coat', hat: pick(['tilt', 'cloche', 'tilt', 'beret', 'cloche', 'tilt', null]), hem: 0.3 + r() * 0.08, build: 0.92 + r() * 0.23, collar: r() < 0.5 ? pick(['#5c3a20', '#d8c39a', '#33211a', '#f0e2c2']) : null }
  if (late && r() < 0.13) { const g = pick(GOWNS); Object.assign(o, { wear: 'gown', hat: r() < 0.3 ? 'tilt' : null, collar: pick(['#f0e2c2', '#5c3a20', '#f0e2c2']), bun: true }); Object.assign(c, { coat: g, skirt: g, hat: '#e6b866' }) }
  else if (r() < 0.13) { o.wear = 'full'; c.skirt = mix(coat, '#0b242c', 0.4) }
  const q = rng(Math.floor(o.h * 1e9)); seasonal(o, c, q); feasting(o, c, q)
  return { ...o, ...e, c: { ...c, ...e.c } }
}
export function child(r, e = {}) {
  const pick = a => a[Math.floor(r() * a.length)], fem = e.fem ?? r() < 0.5, o = { h: 0.58 + r() * 0.16, kid: true, fem, wear: fem ? 'coat' : 'overcoat', shorts: true, hem: 0.55, hat: fem ? pick(['beret', 'cloche']) : 'cap', roll: false, front: false }, c = { coat: pick(['#143f48', '#a47a48', '#5c3a20', '#a9472a', '#6f9a92', '#d8c39a']), hat: pick(['#33211a', '#143f48', HOT]), skin: pick(SKIN), hair: pick(HAIR), shoe: '#1b1310' }
  const q = rng(Math.floor(o.h * 1e9)), { warm = 0.2, sky } = NOW
  if (q() < smooth(0.3, 0.7, warm)) { c.coat = ['#f0e2c2', '#e6b866', '#8fb0ae', '#e0a07c', HOT, '#9db7a4'][Math.floor(q() * 6)]; o.bare = warm > 0.55; if (!fem) o.wear = 'shirt'; if (q() < 0.6) { o.hat = fem ? 'straw' : null; c.hat = '#e6cf9a'; c.band = HOT } }
  if (warm < 0.14) { o.scarf = [HOT, '#e6b866', '#6f9a92'][Math.floor(q() * 3)]; c.glove = '#33211a' }
  if (sky?.falls.length && q() < 0.3) { c.coat = '#e6b04a'; c.hat = '#e6b04a'; o.wear = fem ? 'coat' : 'overcoat'; o.bare = false; o.hat = fem ? 'cloche' : 'cap' }   // a yellow slicker
  feasting(o, c, q)
  return { ...o, ...e, c: { ...c, ...e.c } }
}
// The same family: complexion and hair.
export const kin = (look, of) => ({ ...look, c: { ...look.c, skin: of.c.skin, hair: of.c.hair } })
export const porter = (r, e = {}) => ({ h: 0.98 + r() * 0.07, wear: 'suit', hat: 'pill', front: false, buttons: '#f0c582', ...e, c: { coat: '#1a4d58', legs: '#143f48', hat: HOT, skin: SKIN[Math.floor(r() * 7)], hair: '#141414', ...e.c } })
export const soldier = (r, e = {}) => ({ h: 0.99 + r() * 0.08, wear: 'overcoat', hat: r() < 0.7 ? 'garrison' : 'peak', hem: 0.45, front: false, belt: '#4a2f1b', buttons: '#f0c582', ...e, c: { coat: '#8a7044', legs: '#6b5836', hat: '#7a623a', band: '#4a2f1b', skin: SKIN[Math.floor(r() * 7)], hair: HAIR[Math.floor(r() * 4)], bag: '#5e6b4e', ...e.c } })
export const nun = (r, e = {}) => ({ h: 0.89 + r() * 0.08, fem: true, wear: 'habit', hat: 'veil', roll: false, ...e, c: { coat: '#0f2a33', skin: SKIN[Math.floor(r() * 6)], hair: '#0f2a33', shirt: '#fbf3dc', bag: '#33211a', ...e.c } })

// Somebody whose clothes we know, in summer or in the cold: the coat comes off, the scarf goes on.
const known = new Map()
export function inSeason(id, look) {
  const { warm = 0.2 } = NOW, k = warm > 0.72 ? 'hot' : warm > 0.46 ? 'mild' : warm < 0.14 ? 'cold' : null; if (!k || !['overcoat', 'coat'].includes(look.wear) || look.buttons || look.kid) return look
  const key = id + k; if (known.has(key)) return known.get(key)
  const o = { ...look, c: { ...look.c } }
  if (k === 'cold') { if (!look.fem) o.scarf ??= '#8a7a62'; o.c.glove = '#33211a' } else { o.scarf = undefined; o.collar = look.fem ? null : look.collar; if (!look.fem) o.wear = 'suit'; else if (k === 'hot') o.bare = true }
  known.set(key, o); return o
}
// Out of the rain: dark shoulders that shine, an umbrella put down as they come in and up again as they leave. Snow lies on hats and coats.
// They dry little by little: much is 1 as they come in, and 0 when nothing shows any more.
const wetted = new WeakMap(), soak = (look, how, much = 1) => { if (much <= 0) return look; let q = wetted.get(look); if (!q) wetted.set(look, q = {}); return q[how + much] ??= { ...look, [how]: much, c: how === 'wet' && look.c.coat ? { ...look.c, coat: mix(look.c.coat, '#0b242c', 0.3 * much), hat: look.c.hat && mix(look.c.hat, '#0b242c', 0.25 * much) } : look.c } }
const CANOPY = ['#1d2b30', '#1d2b30', '#143f48', '#33211a', '#1d2b30', '#7a3a26', '#2b6266', HOT, '#c9a874']
export function inTheRain(p, sky, caught) {
  if (!sky?.falls.length || p.look.cart || p.look.dog || !p.look.c || p.look.flying) return
  const a = p.legs[0], b = p.legs.at(-1), outside = l => l.walk && l.line, r = rng(p.seed ^ 77003), own = p.legs.owner === p, near = i => i ? b.line.Z.at(-1) < 14 : a.line.Z[0] < 14
  const come = outside(a) && near(0) ? caught(sky, a.t0) : null, go = outside(b) && near(1) ? caught(sky, b.t1) : null, u = r(), v = r(), shade = CANOPY[Math.floor(r() * CANOPY.length)], late = r()
  if (come?.rain > 0 && u < 0.86 || come?.snow > 0 && u < 0.8) { const how = come.rain > 0 ? 'wet' : 'snowy'; p.dry = p.look; p.look = soak(p.look, how); p.dries = a.t0 + (come.rain > 0 ? 500 : 110) + late * 400; const over = come.rain > 0 ? 300 : 90; p.drying = function (t) { return soak(this.dry, how, Math.round(clamp((this.dries - t) / over) * 16) / 16) } }
  const by = l => own && Math.abs(l.side ?? 0) > 0.2 && Math.abs(l.side) < 1.5, down = come?.now && come.rain && !by(a), up = go?.now && go.rain && !by(b); if (!down && !up || !own && Math.abs(p.side ?? 0) < 1.5 && !(p.back > 0.8) || p.look.kid || p.wide > 0.5 || p.gait || v > 0.72 || p.legs.some(l => l.cL !== undefined || l.cR !== undefined || l.down)) return   // two who walk side by side share one
  const hand = p.cR == null || p.cR === 'rolled' ? 'cR' : p.cL == null ? 'cL' : null; if (!hand) return
  const ahead = (l, z) => { const { Z } = l.line; let i = 0; while (i < Z.length - 1 && Z[i] < z) i++; return reaches(l, i * 0.3) }, behind = (l, z) => { const { Z } = l.line; let i = Z.length - 1; while (i > 0 && Z[i] < z) i--; return reaches(l, i * 0.3) }
  p[hand] = 'brolly'; for (const q of ['look', 'dry']) if (p[q]) p[q] = { ...p[q], c: { ...p[q].c, umb: shade } }; p.brolly = { hand, shut: down ? ahead(a, 13.9 + late * 1.6) : -1e9, open: up ? behind(b, 13.6 + late * 1.8) : 1e9 }   // down and shaken as soon as they are in, up again only at the door
}

// ---- things ----
export function trolley(seed, load = 7) {
  return thing(({ add, crate }) => {
    const r = rng(seed); crate(0, 0.42, 0, 2.1, 0.1, 1.0, 0, '#5c3a20')
    for (const w of [-0.65, 0.65]) for (const u of [-0.5, 0.5]) add(Array.from({ length: 10 }, (_, i) => [[u, 0.26 + Math.sin(i / 10 * TAU) * 0.24, w + Math.cos(i / 10 * TAU) * 0.24], 0.02]), '#141c20', 0.05)
    let k = 0; for (const [w, u, y, a, b, d] of [[-0.6, 0, 0.52, 0.75, 0.5, 0.9], [0.25, -0.2, 0.52, 0.8, 0.62, 0.5], [0.3, 0.28, 0.52, 0.7, 0.42, 0.42], [-0.6, 0.05, 1.03, 0.62, 0.36, 0.7], [0.3, 0.25, 0.95, 0.6, 0.26, 0.4], [0.2, -0.2, 1.15, 0.6, 0.3, 0.4], [-0.55, 0, 1.4, 0.45, 0.24, 0.5]]) { if (k++ >= load) break; crate(u, y, w, a, b, d, (r() - 0.5) * 0.2, CASES[Math.floor(r() * CASES.length)]) }
    for (const u of [-0.42, 0.42]) add([[[u, 0.45, -1.05], 0.025], [[u, 1.1, -1.3], 0.025]], '#c9934f'); add([[[-0.42, 1.1, -1.3], 0.025], [[0.42, 1.1, -1.3], 0.025]], '#c9934f')
  })
}
export const trunk = (a, b, d, col) => thing(({ crate }) => crate(0, 0, 0, a, b, d, 0, col))
export const kitbag = thing(({ add }) => { add([[[0, 0.16, 0], 0.17], [[0.05, 0.72, 0.06], 0.15]], '#6b7050'); add([[[0.05, 0.76, 0.06], 0.1], [[0.06, 0.9, 0.08], 0.05]], '#4e5a40', -0.02) })
export const bench = thing(({ crate }) => { crate(0, 0.35, 0, 5.2, 0.12, 0.6, 0, '#5c3a20'); crate(0.35, 0.4, 0, 5.2, 0.75, 0.12, 0, '#4a2f1b'); for (const z of [-2.2, 2.2]) crate(0, 0, z, 0.15, 0.35, 0.5, 0, '#33211a') })
export const bucket = thing(({ add }) => { const ring = (r, y) => Array.from({ length: 9 }, (_, i) => [[Math.cos(i / 9 * TAU) * r, y, Math.sin(i / 9 * TAU) * r], 0.008]); add([...ring(0.13, 0.01), ...ring(0.17, 0.32)], '#8fa3a0'); add(ring(0.155, 0.33), '#2b5257', -0.1); for (const k of [-1, 1]) add([[[k * 0.16, 0.33, 0], 0.008], [[0, 0.5, 0.02], 0.008]], '#33211a', -0.02) })
export const mailbags = thing(({ add, crate }) => { crate(0, 0.42, 0, 2.1, 0.1, 1.0, 0, '#5c3a20'); for (const w of [-0.65, 0.65]) for (const u of [-0.5, 0.5]) add(Array.from({ length: 10 }, (_, i) => [[u, 0.26 + Math.sin(i / 10 * TAU) * 0.24, w + Math.cos(i / 10 * TAU) * 0.24], 0.02]), '#141c20', 0.05); [[-0.6, -0.2, 0.72], [-0.1, 0.22, 0.72], [0.5, -0.15, 0.72], [-0.35, 0.1, 1.08], [0.3, 0.1, 1.05]].forEach(([w, u, y], i) => { add([[[u, y, w], 0.24], [[u + 0.12, y + 0.05, w + 0.18], 0.18]], ['#b98a55', '#a47a48', '#8a7a62'][i % 3]); add([[[u + 0.2, y + 0.18, w + 0.3], 0.07]], '#5c3a20', -0.03) }) })
// a terrier, from one end of its trot to the other
export const terrier = Array.from({ length: 13 }, (_, k) => thing(({ add }) => {
  const q = (w, y, u = 0) => [u, y, w], c = '#f0e2c2', a = (s, col = c, b = 0) => add(s, col, b), t = (k / 6 - 1) * 0.075
  for (const [w, u, m] of [[-0.14, -0.05, 1], [-0.14, 0.06, -1], [0.16, -0.05, -1], [0.16, 0.06, 1]]) a([[q(w + t * m, 0.02, u), 0.022], [q(w, 0.2, u), 0.035]])
  a([[q(-0.16, 0.27), 0.085], [q(0.16, 0.29), 0.09]]); a([[q(-0.08, 0.31), 0.075]], '#33211a', -0.05); a([[q(0.2, 0.34), 0.06], [q(0.25, 0.42), 0.06]]); a([[q(0.26, 0.44), 0.062], [q(0.38, 0.41), 0.035]], c, -0.05); a([[q(0.22, 0.5, 0.04), 0.03], [q(0.2, 0.43, 0.06), 0.03]], '#33211a', -0.06); a([[q(-0.24, 0.32), 0.02], [q(-0.3, 0.44), 0.016]])
}))
export const table = thing(({ add, crate }) => { const ring = (r, y, n = 10) => Array.from({ length: n }, (_, i) => [[Math.cos(i / n * TAU) * r, y, Math.sin(i / n * TAU) * r], 0.012]); add([[[0, 0.02, 0], 0.03], [[0, 0.7, 0], 0.03]], '#33211a'); add(ring(0.2, 0.015), '#33211a'); add([...ring(0.42, 0.7), ...ring(0.42, 0.74)], '#8a5a34', -0.02); add(ring(0.42, 0.75), '#f4ead2', -0.05); crate(0.08, 0.755, 0.05, 0.09, 0.08, 0.09, 0.3, '#fbf3dc'); crate(-0.15, 0.755, -0.1, 0.09, 0.08, 0.09, 0.8, '#fbf3dc') })
export const chair = thing(({ crate }) => { crate(0, 0.42, 0, 0.4, 0.05, 0.4, 0, '#7a4f29'); crate(0, 0.46, -0.19, 0.04, 0.45, 0.4, 0, '#5c3a20'); for (const u of [-0.17, 0.17]) for (const w of [-0.17, 0.17]) crate(u, 0, w, 0.04, 0.42, 0.04, 0, '#33211a', 0.008) })
// The station's Christmas tree, a good eight metres, hung with red and gold
export const firtree = thing(({ add }) => {
  const r = rng(1225), skirt = (y0, y1, R, col, b) => add([...Array.from({ length: 12 }, (_, i) => [[Math.cos(i / 12 * TAU) * R * (i % 2 ? 0.93 : 1.03), y0 + (i % 2) * 0.14, Math.sin(i / 12 * TAU) * R * (i % 2 ? 0.93 : 1.03)], 0.03]), [[0, y1, 0], 0.12]], col, b)
  add([[[0, 0.05, 0], 0.55], [[0, 0.5, 0], 0.5]], '#8a3a24', 0.4); add([[[0, 0.5, 0], 0.12], [[0, 1, 0], 0.12]], '#33211a', 0.3)
  const tiers = [[0.75, 3.0, 1.75], [1.9, 4.2, 1.5], [3.0, 5.3, 1.24], [4.1, 6.3, 0.96], [5.2, 7.2, 0.66], [6.2, 7.9, 0.36]]; tiers.forEach(([a, b, R], i) => { skirt(a, b, R, i % 2 ? '#1f5546' : '#184638', 0.3 - i * 0.12); skirt(a + 0.5, b, R * 0.72, '#2f7360', 0.22 - i * 0.12) })
  tiers.forEach(([a, b, R], i) => { for (let k = 0; k < 11 - i; k++) { const u = r() * TAU, v = 0.06 + r() * 0.62, q = R * (1 - v) + 0.05; add([[[Math.cos(u) * q, a + v * (b - a) + 0.06, Math.sin(u) * q], 0.075]], ['#dc4a28', '#ffdc8a', '#ffe9b8', '#e6b04a', '#dc4a28'][Math.floor(r() * 5)], -R - 0.3) } })
  add([[[-0.2, 7.98, 0], 0.03], [[0.2, 7.98, 0], 0.03], [[0, 8.34, 0], 0.03]], '#ffdc8a', -1.4); add([[[-0.2, 8.22, 0], 0.03], [[0.2, 8.22, 0], 0.03], [[0, 7.86, 0], 0.03]], '#ffe9b8', -1.41)
})
// Easter: white lilies in pots on a round stepped stand, higher than a man
export const lilies = thing(({ add }) => {
  const r = rng(416), ring = (R, y, n = 14) => Array.from({ length: n }, (_, i) => [[Math.cos(i / n * TAU) * R, y, Math.sin(i / n * TAU) * R], 0.02])
  const steps = [[1.85, 0, 0.32, 15], [1.4, 0.32, 0.74, 11], [0.95, 0.74, 1.18, 8], [0.5, 1.18, 1.62, 5], [0.16, 1.62, 1.95, 1]]
  steps.forEach(([R, a, b, n], k) => { const up = -k * 0.5; if (R > 0.3) { add([...ring(R - (k ? 0.2 : 0.02), a), ...ring(R - (k ? 0.2 : 0.08), b)], k ? '#1f4c4c' : '#7a4f29', 0.9 + up); if (!k) add([...ring(R, 0.02), ...ring(R, 0.07)], '#33211a', 0.89); add([...ring(R - (k ? 0.18 : 0.05), b - 0.05), ...ring(R - (k ? 0.18 : 0.05), b)], '#c9934f', 0.88 + up) }
    for (let i = 0; i < n; i++) { const an = (i + (k % 2) * 0.5) / n * TAU + r() * 0.12, q = R - 0.2 + r() * 0.06, x = Math.cos(an) * q, z = Math.sin(an) * q, y = b + 0.02, P = (u, v, w, R2) => [[x + u, y + v, z + w], R2], near = -q * 0.1 + up
      add([P(0, 0.05, 0, 0.09), P(-0.17, 0.34, 0.05, 0.03), P(0.17, 0.38, -0.05, 0.03), P(0.03, 0.46, 0.12, 0.05), P(-0.03, 0.44, -0.12, 0.05)], ['#2f6f58', '#3f7f62', '#28604e'][i % 3], near)
      for (let m = 0; m < 4; m++) { const u = an + (m - 1.5) * 0.85 + (r() - 0.5) * 0.4, o = 0.15 + r() * 0.07, h = 0.4 + (m % 2) * 0.17 + r() * 0.08, c = [Math.cos(u) * o, h, Math.sin(u) * o], w = 0.115
        add([P(c[0] * 0.3, h - 0.13, c[2] * 0.3, 0.02), P(c[0] + Math.sin(u) * w, h, c[2] - Math.cos(u) * w, 0.03), P(c[0] - Math.sin(u) * w, h, c[2] + Math.cos(u) * w, 0.03), P(c[0], h + 0.12, c[2], 0.03)], m === 3 ? '#e9dfc4' : '#fffaec', near - 0.22); if (m < 2) add([P(c[0] * 1.12, h + 0.02, c[2] * 1.12, 0.028)], '#e6b04a', near - 0.3) } } })
})
export const chessboard = thing(({ crate }) => { crate(0, 0, 0, 0.44, 0.03, 0.44, 0, '#5c3a20'); crate(0, 0.03, 0, 0.38, 0.008, 0.38, 0, '#e6d6b0'); for (const [u, w, h, c] of [[-0.15, -0.14, 0.1, 0], [-0.15, 0.02, 0.07, 0], [-0.15, 0.13, 0.08, 0], [-0.06, -0.05, 0.06, 0], [0.15, -0.12, 0.08, 1], [0.15, 0.04, 0.1, 1], [0.15, 0.14, 0.06, 1], [0.05, 0.08, 0.06, 1], [0.03, -0.12, 0.06, 1]]) crate(u, 0.038, w, 0.032, h, 0.032, 0, c ? '#33211a' : '#f8ecd0', 0.008) })
export const shoestand = thing(({ crate, add }) => { crate(0, 0, 0, 0.9, 0.34, 0.9, 0, '#4a2f1b'); crate(0, 0.34, -0.12, 0.5, 0.42, 0.55, 0, '#7a4f29'); crate(0, 0.76, -0.36, 0.08, 0.75, 0.6, 0, '#8a3a24'); crate(0, 0.34, 0.36, 0.2, 0.14, 0.3, 0, '#c9934f'); add([[[-0.42, 1.5, -0.38], 0.02], [[0.42, 1.5, -0.38], 0.02]], '#c9934f') })
export const papers = thing(({ crate }) => { crate(0, 0, 0, 0.6, 0.22, 0.42, 0.1, '#efe4c8'); crate(0, 0.22, 0, 0.6, 0.17, 0.42, 0, '#f4ead2'); crate(0.62, 0, -0.18, 0.55, 0.18, 0.42, 0.45, '#e6d8b8') })
export const flowerstand = (n, white) => thing(({ crate, add }) => { const r = rng(77 + n); for (let i = 0; i < n; i++) { const x = (i % 3) * 0.5 - 0.5, z = Math.floor(i / 3) * 0.55; crate(x, 0, z, 0.3, 0.36 + (i % 3) * 0.06, 0.3, r(), '#2b5257'); for (let k = 0; k < 6; k++) add([[[x + (r() - 0.5) * 0.36, 0.62 + r() * 0.2, z + (r() - 0.5) * 0.36], 0.085]], k < 2 ? '#3f6e5e' : white && (i + k) % 5 ? '#fbf6e6' : ['#dc4a28', '#f8ecd0', '#e9a552', '#d98a7a'][(i + (k >> 2)) % 4], -0.05) } })
export const openCase = thing(({ crate, add }) => { crate(0, 0, 0, 0.44, 0.15, 0.7, 0, '#7a4f29'); crate(0, 0.152, 0, 0.36, 0.012, 0.62, 0, '#d8c39a'); crate(0, 0.13, 0.27, 0.07, 0.46, 0.7, 0, '#8a5a34'); crate(0, 0.17, 0.232, 0.01, 0.37, 0.6, 0, '#e6d6b0'); add([[[-0.2, 0.19, 0.02], 0.05], [[0.12, 0.2, 0.06], 0.06], [[0.05, 0.18, -0.12], 0.04]], '#6f9a92') })
// what was in it, in three lots, so that it can be picked up again a little at a time
export const SPILT = [
  ({ add }) => { add([[[-0.62, 0.03, -0.3], 0.05], [[-0.95, 0.03, -0.18], 0.05], [[-0.7, 0.04, -0.02], 0.07], [[-0.98, 0.03, -0.44], 0.045]], '#f8ecd0'); add([[[-0.62, 0.05, -0.32], 0.035], [[-0.5, 0.03, -0.62], 0.035]], '#f8ecd0', -0.01); add([[[0.5, 0.03, -0.55], 0.035], [[0.78, 0.03, -0.42], 0.04], [[0.62, 0.03, -0.3], 0.04]], HOT) },
  ({ add, crate }) => { add([[[0.66, 0.03, 0.02], 0.05], [[1.02, 0.03, 0.12], 0.05], [[0.95, 0.03, -0.16], 0.05], [[0.7, 0.04, 0.2], 0.05]], '#6f9a92'); crate(-0.18, 0, -0.62, 0.2, 0.06, 0.15, 0.5, '#143f48'); add([[[-0.36, 0.05, 0.62], 0.05], [[-0.56, 0.04, 0.6], 0.045]], '#33211a'); add([[[-0.3, 0.05, 0.76], 0.05], [[-0.5, 0.04, 0.78], 0.045]], '#33211a', -0.01) },
  ({ add }) => { add([[[0.16, 0.03, -0.78], 0.03], [[0.52, 0.03, -0.86], 0.03], [[0.62, 0.03, -0.74], 0.03]], '#e9a552'); add([[[0.95, 0.04, -0.55], 0.055], [[1.06, 0.04, -0.5], 0.05]], '#f4ead2'); add([[[-1.1, 0.05, 0.2], 0.06], [[-1.02, 0.05, 0.22], 0.06]], '#c9934f') }].map(thing)
export const balloon = thing(({ add }) => { add([[[0, 0, 0], 0.17], [[0, -0.12, 0], 0.1]], HOT); add([[[-0.05, 0.07, -0.13], 0.035]], '#f8c9a0', -0.1); add([[[0, -0.24, 0], 0.012], [[0.03, -0.95, 0], 0.006]], '#d8c39a') })
export const lantern = thing(({ crate, add }) => { crate(0, 0, 0, 0.13, 0.2, 0.13, 0, '#e6b866'); add([[[0, 0.1, 0], 0.09]], '#fff0c8', -0.1); add([[[0, 0.21, 0], 0.05]], '#33211a') })
export const cello = thing(({ add }) => { add([[[0, 0.35, 0], 0.2], [[0, 0.78, 0.02], 0.14]], '#8a4a24'); add([[[0, 0.85, 0.02], 0.03], [[0, 1.45, 0.08], 0.025]], '#33211a', -0.02) })
