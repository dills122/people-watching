// A jointed person in three dimensions: every part is the outline of a few balls, so one body gives the figure, its
// shadow and its reflection from any side. build() makes the parts of an outfit once; pose() moves them each frame.
// Local axes: u to their right, v up, w the way they face. dir 0 faces away from us, PI faces us, PI/2 faces right.
import { TAU, clamp, mix, rgb, EYE } from './view.js'

// ---- stances: L and R are legs [forward, knee], AL and AR arms [forward, out, elbow, inward] ----
export const walk = (ph, s = 0.42) => { const a = Math.sin(ph), k = Math.cos(ph); return { L: [s * a, 0.12 + 0.75 * s * 1.6 * Math.max(0, k)], R: [-s * a, 0.12 + 0.75 * s * 1.6 * Math.max(0, -k)], AL: [-0.95 * s * a, 0.07, 0.28 + 0.3 * Math.max(0, -a), -0.06], AR: [0.95 * s * a, 0.07, 0.28 + 0.3 * Math.max(0, a), -0.06], lean: 0.05 + s * 0.06, twist: 0.16 * s * a } }
export const run = ph => { const a = Math.sin(ph) >= 0 ? 1 : -1; return { L: a > 0 ? [0.95, 0.75] : [-0.62, 0.75], R: a > 0 ? [-0.62, 0.75] : [0.95, 0.75], AL: [-0.8 * a, 0.2, 1.25], AR: [0.8 * a, 0.2, 1.25], lean: 0.3 } }
export const stand = (r = 0.5) => ({ L: [0.08 * r, 0.06], R: [-0.1 + 0.05 * r, 0.02], AL: [0.08 - 0.1 * r, 0.09, 0.3, -0.08], AR: [-0.05 + 0.12 * r, 0.09, 0.25, -0.08], lean: 0, sway: (r - 0.5) * 0.09 })
export const sit = () => ({ L: [1.42, 1.4], R: [1.5, 1.55], AL: [0.45, 0.12, 0.8, -0.3], AR: [0.4, 0.12, 0.9, -0.35], lean: 0.05, seat: 0.5 })

// where a ball is fixed: an origin that moves with the pose, and the axes it follows
const GND = 0, HIP = 1, KNEE = [2, 3], ANK = [4, 5], TOE = [6, 7], HF = 8, HB = 9, HF1 = 10, HB1 = 11, HS = 12, TORSO = 13, HEAD = 14, ELB = [15, 17], HAND = [16, 18], CANE = [19, 20], HIPJ = [21, 22], WRIST = [23, 24]
const N = 25, AXES = new Uint8Array(N); for (const o of [TORSO, ...ELB, ...HAND, ...WRIST]) AXES[o] = 1; AXES[HEAD] = 2

// far: for people at the back of the hall, without the parts nobody could see from here.
const SHAKEN = { 'brolly shut': 0.1, 'brolly slack': 0.22, 'brolly wide': 0.36 }   // how wide an umbrella stands open while it is shaken
export function build(look, { seat = false, cL = null, cR = null, far = false } = {}) {
  const o = look, c = Object.assign({ coat: '#333333', legs: '#222222', shoe: '#111111', hat: '#222222', skin: '#d8a27a', hair: '#2a1a12', shirt: '#eeeeee', tie: '#882222', bag: '#6b4424' }, o.c)
  const h = o.h || 1, kid = o.kid ? 1.28 : 1, fem = !!o.fem, build = o.build || 1, prims = [], K = kid
  const G = (u, v, w) => [GND, u, v, w], B = (u, v, w) => [TORSO, u, v, w], Hd = (u, v, w) => [HEAD, u, v, w], at = (f, u = 0, v = 0, w = 0) => [f, u, v, w]
  const S = (p, r) => [p, r]
  const add = (s, col, b = 0, kind = 0) => { prims.push({ s, c: rgb(col), b, kind }) }, fine = (s, col, b) => { if (!far) prims.push({ s, c: rgb(col), b, kind: 0, fine: true }) }
  const flat = (p, col, b = 0) => add(p.map(q => [q, 0.004 / h]), col, b)
  const wear = o.wear || 'overcoat', long = wear === 'habit' || wear === 'gown', under = !seat && wear !== 'suit' && wear !== 'shirt' ? 0.42 : 0, lw = fem ? 0.052 : 0.074 * Math.sqrt(build)
  for (const i of [0, 1]) {
    const sd = i ? 1 : -1, bare = fem || o.shorts, col = bare ? c.stocking || c.skin : c.legs
    if (!long) { add([S(at(HIPJ[i]), lw * 1.25), S(at(KNEE[i]), lw)], col, under); add([S(at(KNEE[i]), lw * 0.95), S(at(ANK[i]), fem ? 0.032 : lw * 0.82)], col, under * 0.7) }
    add([S(at(ANK[i], sd * 0.005, -0.025, -0.03), 0.04), S(at(TOE[i]), 0.036)], c.shoe, -0.02)
  }
  const sw = (fem ? 0.135 : 0.17) * Math.sqrt(build)
  const skirt = (hem, rad, wa, col, b = 0) => {
    if (seat) return add([S(at(HIP, -0.1), 0.13), S(at(HIP, 0.1), 0.13), S(at(HIP, -0.1, -0.02, 0.42), 0.09), S(at(HIP, 0.1, -0.02, 0.42), 0.09), S(at(HIP, -0.1, -0.22, 0.46), 0.06), S(at(HIP, 0.1, -0.22, 0.46), 0.06)], col, b)
    const e = 0.03
    add([S(B(-0.02 - wa, 1.0, 0), 0.085), S(B(0.02 + wa, 1.0, 0), 0.085), S(at(HF, -rad, hem + e), e), S(at(HF, rad, hem + e), e), S(at(HB, -rad, hem + e), e), S(at(HB, rad, hem + e), e), S(at(HF1, 0, hem + e, rad * 0.7), e), S(at(HB1, 0, hem + e, -rad * 0.7), e)], col, b)
  }
  const chest = (col, waist, low) => add([S(B(-sw, 1.395, 0), 0.066), S(B(sw, 1.395, 0), 0.066), S(B(0, 1.47, -0.015), 0.055), S(B(-sw * 0.75, 1.25, 0.05), 0.07 * build), S(B(sw * 0.75, 1.25, 0.05), 0.07 * build), S(B(-waist, low, 0), 0.085 * build), S(B(waist, low, 0), 0.085 * build)], col, -0.02)
  let hem = null
  if (wear === 'overcoat') { skirt(hem = o.hem ?? 0.52, 0.17 * build, 0.07 * build, c.coat, 0.02); chest(c.coat, 0.1, 1.0) }
  else if (wear === 'suit') { add([S(B(-0.09, 1.0, 0), 0.095 * build), S(B(0.09, 1.0, 0), 0.095 * build), S(B(-0.11, 0.84, 0), 0.075 * build), S(B(0.11, 0.84, 0), 0.075 * build)], c.coat, 0.01); chest(c.coat, 0.075, 1.02) }
  else if (wear === 'shirt') { add([S(B(-0.08, 0.95, 0), 0.09 * build), S(B(0.08, 0.95, 0), 0.09 * build), S(B(-0.09, 0.88, 0), 0.085 * build), S(B(0.09, 0.88, 0), 0.085 * build)], c.legs, 0.01); chest(c.coat, 0.07, 1.0) }
  else if (wear === 'coat') { skirt(hem = o.hem ?? 0.4, 0.19, 0.035, c.coat, 0.02); chest(c.coat, 0.045, 1.06) }
  else if (wear === 'full') { skirt(hem = o.hem ?? 0.36, 0.3, 0.02, c.skirt || c.coat, 0.02); chest(c.coat, 0.035, 1.06) }
  else if (wear === 'habit') { skirt(hem = 0.03, 0.22, 0.06, c.coat, 0.02); chest(c.coat, 0.08, 1.02) }
  else if (wear === 'gown') { skirt(hem = 0.05, 0.24, 0.02, c.skirt || c.coat, 0.02); chest(c.coat, 0.035, 1.06) }
  if (o.apron && !seat) add([S(B(-0.06, 1.24, 0.1), 0.03), S(B(0.06, 1.24, 0.1), 0.03), S(B(-0.1, 1.0, 0.09), 0.04), S(B(0.1, 1.0, 0.09), 0.04), S(at(HF, -0.12, 0.5, 0.16), 0.02), S(at(HF, 0.12, 0.5, 0.16), 0.02)], o.apron, -0.13)
  if (o.belt && !far) add([S(B(-0.1, 1.0, 0), 0.092), S(B(0.1, 1.0, 0), 0.092), S(B(-0.1, 1.03, 0), 0.092), S(B(0.1, 1.03, 0), 0.092)], o.belt, -0.04)
  if ((wear === 'overcoat' || wear === 'coat') && !seat && !far) add([S(B(0.02, 1.2, 0.13 * build), 0.007), S(at(HS, 0.03, (o.hem ?? 0.5) + 0.03, 0.12), 0.007)], mix(c.coat, '#000000', 0.45), -0.12)
  if (o.front !== false && (wear === 'overcoat' || wear === 'suit')) { flat([B(-0.055, 1.45, 0.075), B(0.055, 1.45, 0.075), B(0, 1.2, 0.135)], c.shirt, -0.16); if (!far) flat([B(-0.016, 1.43, 0.09), B(0.016, 1.43, 0.09), B(0, 1.22, 0.14)], c.tie, -0.18) }
  if (o.collar) add([S(B(-0.1, 1.44, -0.01), 0.06), S(B(0.1, 1.44, -0.01), 0.06), S(B(-0.05, 1.4, 0.08), 0.045), S(B(0.05, 1.4, 0.08), 0.045)], o.collar, -0.06)
  if (o.scarf) { add([S(B(-0.075, 1.46, 0.02), 0.045), S(B(0.075, 1.46, 0.02), 0.045), S(B(0, 1.45, 0.075), 0.04)], o.scarf, -0.1); add([S(B(0.045, 1.42, 0.1), 0.03), S(B(0.06, 1.16, 0.15), 0.032)], o.scarf, -0.17) }
  if (o.buttons && !far) for (const v of [1.3, 1.2, 1.1]) for (const u of [-0.045, 0.045]) add([S(B(u, v, 0.135), 0.013)], o.buttons, -0.14)
  if (o.wet && !far) for (const sd of [-1, 1]) add([S(B(sd * sw * 1.02, 1.452, 0.01), 0.022), S(B(sd * sw * 0.55, 1.5, 0.0), 0.018)], mix(c.coat, '#e6efe8', 0.55), -0.1)   // rain on the shoulders catches the light
  if (o.snowy) { for (const sd of [-1, 1]) add([S(B(sd * sw * 1.05, 1.45, 0), 0.034), S(B(sd * sw * 0.4, 1.5, -0.02), 0.03)], '#f4f6ee', -0.1); if (o.hat !== null) add([S(Hd(-0.03, 0.12, 0.05), 0.022), S(Hd(0.05, 0.13, -0.02), 0.026), S(Hd(0.02, 0.1, -0.08), 0.02)], '#f4f6ee', -0.16) }
  if (o.sash) add([S(B(-0.16, 1.44, 0.02), 0.03), S(B(0.13, 1.02, 0.11), 0.03)], o.sash, -0.1)
  for (const i of [0, 1]) {
    const sd = i ? 1 : -1, aw = (fem ? 0.043 : 0.053) * (wear === 'overcoat' ? 1.1 : 1), sl = c.sleeve || c.coat
    add([S(B(sd * (sw + 0.012), 1.395, 0), aw * 1.15), S(at(ELB[i]), aw)], sl, -0.03); add([S(at(ELB[i]), aw * (o.bare ? 0.85 : 1)), S(at(WRIST[i]), aw * (o.bare ? 0.7 : 0.8))], o.bare ? c.skin : sl, -0.04)
    add([S(at(WRIST[i]), 0.035), S(at(HAND[i]), 0.036)], c.glove || c.skin, -0.05)
  }
  if (!far) add([S(B(0, 1.44, 0), 0.05), S(B(0, 1.55, 0.015), 0.045)], c.skin, 0)
  add([S(Hd(0, -0.05, 0.025), 0.066 * K), S(Hd(0, 0.02, 0.005), 0.088 * K)], c.skin, -0.04)
  const hat = o.hat === undefined ? 'fedora' : o.hat
  // a face: the brow's shade, eyes, nose and mouth. All but the shade are left out when they would be smaller than a dot.
  if (hat !== null && wear !== 'habit' && !far) add([S(Hd(-0.042, 0.034, 0.062), 0.028 * K), S(Hd(0.042, 0.034, 0.062), 0.028 * K)], mix(c.skin, '#5a2a18', 0.36), -0.075)
  for (const i of [-1, 1]) fine([S(Hd(i * 0.031, 0.006, 0.082), 0.0095)], '#2a1812', -0.115)
  fine([S(Hd(0, 0.005, 0.092), 0.008), S(Hd(0, -0.026, 0.1), 0.0125)], mix(c.skin, '#fff0d8', 0.3), -0.12); fine([S(Hd(-0.018, -0.062, 0.084), 0.0055), S(Hd(0.018, -0.062, 0.084), 0.0055)], fem ? '#b03a28' : mix(c.skin, '#5a1c10', 0.6), -0.115)
  if (o.beard) add([S(Hd(0, -0.075, 0.05), 0.05), S(Hd(0, -0.12, 0.055), 0.035)], o.beard, -0.07)
  add([S(Hd(0, 0.035, -0.02), 0.09 * K), S(Hd(0, -0.03, -0.045), 0.062 * K)], c.hair, 0.035)
  if (hat === null && !fem && !o.fringe) add([S(Hd(-0.03, 0.082, 0.012), 0.052 * K), S(Hd(0.035, 0.078, 0.015), 0.05 * K), S(Hd(0, 0.06, -0.05), 0.06 * K)], c.hair, -0.06)   // a parting, seen from the front
  if (fem || o.fringe) { add([S(Hd(0, 0.055, 0.0), 0.083 * K)], c.hair, -0.06); if (o.roll !== false && fem) add([S(Hd(-0.06, -0.06, -0.04), 0.042), S(Hd(0.06, -0.06, -0.04), 0.042)], c.hair, 0.02) }
  if (o.bun) add([S(Hd(0, 0.0, -0.12), 0.05)], c.hair, 0)
  const ring = (r, v, n = 10, sx = 1, off = 0, e = 0.006, tilt = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return S(Hd(Math.cos(a) * r * sx, v + Math.sin(a) * r * tilt, Math.sin(a) * r + off), e) })
  if (hat === 'fedora') { add(ring(0.158, 0.052, 12, 0.92, 0.008, 0.007, -0.12), c.hat, -0.09); if (!far) add([...ring(0.092, 0.06, 6), ...ring(0.088, 0.09, 6)], c.band || mix(c.hat, '#000000', 0.45), -0.11); add([...ring(0.09, 0.09, 6), ...ring(0.072, 0.15, 6, 0.8)], c.hat, -0.13) }
  else if (hat === 'homburg' || hat === 'bowler') { add(ring(0.14, 0.05, 12, 0.92), c.hat, -0.09); add([...ring(0.092, 0.06, 8), S(Hd(0, 0.085, 0), 0.08)], c.hat, -0.12) }
  else if (hat === 'topper') { add(ring(0.14, 0.05, 12, 0.92), c.hat, -0.09); add([...ring(0.085, 0.06, 6), ...ring(0.092, 0.24, 6)], c.hat, -0.12) }
  else if (hat === 'cap') { add([...ring(0.112, 0.06, 7, 1, -0.005), ...ring(0.095, 0.095, 7, 1, -0.015)], c.hat, -0.11); add([S(Hd(-0.05, 0.05, 0.1), 0.018), S(Hd(0.05, 0.05, 0.1), 0.018), S(Hd(0, 0.04, 0.14), 0.018)], mix(c.hat, '#000000', 0.3), -0.1) }
  else if (hat === 'peak') { add([...ring(0.095, 0.05, 7), ...ring(0.095, 0.075, 7)], c.band || '#111111', -0.1); add([...ring(0.125, 0.1, 8, 1, 0.005), ...ring(0.11, 0.118, 7)], c.hat, -0.13); add([S(Hd(-0.05, 0.045, 0.1), 0.014), S(Hd(0.05, 0.045, 0.1), 0.014), S(Hd(0, 0.03, 0.14), 0.014)], '#111111', -0.1) }
  else if (hat === 'boater') { add([...ring(0.148, 0.055, 12, 0.95), ...ring(0.148, 0.066, 8, 0.95)], c.hat, -0.09); add([...ring(0.09, 0.062, 8), ...ring(0.09, 0.1, 8)], c.band || '#143f48', -0.11); add([...ring(0.089, 0.1, 8), ...ring(0.086, 0.135, 8)], c.hat, -0.13) }
  else if (hat === 'straw') { add([...ring(0.182, 0.052, 12, 1, 0.01, 0.007, -0.08)], c.hat, -0.09); add([...ring(0.096, 0.06, 8), ...ring(0.092, 0.088, 8)], c.band || '#a9572f', -0.11); add([...ring(0.09, 0.088, 8), ...ring(0.07, 0.125, 7)], c.hat, -0.13); if (o.posy) add([S(Hd(0.09, 0.09, 0.05), 0.032), S(Hd(0.06, 0.1, 0.09), 0.028), S(Hd(0.1, 0.12, 0.02), 0.024)], o.posy, -0.16) }
  else if (hat === 'pill') { add([...ring(0.09, 0.05, 8), ...ring(0.088, 0.115, 8)], c.hat, -0.12) }
  else if (hat === 'garrison') { add([S(Hd(0.012, 0.06, 0.1), 0.02), S(Hd(0.012, 0.06, -0.1), 0.02), S(Hd(0.03, 0.135, 0.07), 0.014), S(Hd(0.03, 0.13, -0.08), 0.014), S(Hd(-0.05, 0.05, 0), 0.03), S(Hd(0.07, 0.05, 0), 0.03)], c.hat, -0.12) }
  else if (hat === 'sailor') { add([...ring(0.108, 0.05, 8), ...ring(0.112, 0.085, 8)], c.hat, -0.1); add([S(Hd(0, 0.075, 0), 0.075)], mix(c.hat, '#8090b0', 0.25), -0.12) }
  else if (hat === 'tilt') { add(ring(0.128, 0.075, 10, 1, 0.02, 0.012, 0.25), c.hat, -0.11); add([S(Hd(0.02, 0.1, 0.01), 0.055)], c.band || c.hat, -0.13) }
  else if (hat === 'cloche') { add([...ring(0.112, 0.03, 9), S(Hd(0, 0.07, -0.005), 0.088)], c.hat, -0.1); add([...ring(0.103, 0.04, 7), ...ring(0.1, 0.06, 7)], c.band || mix(c.hat, '#000000', 0.4), -0.09) }
  else if (hat === 'beret') { add([...ring(0.125, 0.075, 10, 1, -0.02, 0.02, 0.1)], c.hat, -0.11) }
  else if (hat === 'scarf') { add([S(Hd(0, 0.04, -0.015), 0.1), S(Hd(0, -0.06, -0.04), 0.075), S(Hd(0, -0.1, 0.03), 0.04)], c.hat, 0.02); add([S(Hd(0, 0.065, 0.0), 0.085)], c.hat, -0.06) }
  else if (hat === 'veil') { add([S(Hd(0, 0.05, -0.02), 0.1), S(Hd(0, -0.03, -0.04), 0.105), S(B(-0.15, 1.38, -0.07), 0.06), S(B(0.15, 1.38, -0.07), 0.06), S(B(-0.12, 1.12, -0.12), 0.05), S(B(0.12, 1.12, -0.12), 0.05)], c.coat, -0.02); add([S(Hd(-0.05, 0.05, 0.045), 0.032), S(Hd(0.05, 0.05, 0.045), 0.032), S(Hd(0, 0.07, 0.05), 0.03)], c.shirt, -0.1); add([S(B(-0.07, 1.42, 0.06), 0.05), S(B(0.07, 1.42, 0.06), 0.05), S(B(0, 1.36, 0.09), 0.05)], c.shirt, -0.08) }
  // what they carry, hung from the hand
  const box = (f, p, a, b, d, col, bias = -0.02, r = 0.012, hd) => { const s = []; for (const i of [-1, 1]) for (const j of [0, 1]) for (const k of [-1, 1]) s.push(S([f, p[0] + i * d / 2, p[1] - 0.06 - j * b, p[2] + k * a / 2], r)); add(s, col, bias)
    if (hd !== false) add([S([f, p[0], p[1] - 0.06 - b * 0.12, p[2] - a / 2], 0.012), S([f, p[0], p[1] - 0.06 - b * 0.12, p[2] + a / 2], 0.012)], mix(col, '#000000', 0.35), bias - 0.03) }
  for (const [i, k] of [[0, cL], [1, cR]]) {
    if (!k) continue
    const sd = i ? 1 : -1, f = HAND[i], Z = [0, 0, 0], P = (u, v, w) => [f, u, v, w]
    if (k === 'case') box(f, Z, 0.56, 0.38, 0.18, c.bag, 0)
    else if (k === 'big') box(f, Z, 0.7, 0.45, 0.22, c.bag, 0)
    else if (k === 'brief') box(f, Z, 0.42, 0.29, 0.09, c.bag, 0)
    else if (k === 'handbag') box(f, [0, -0.02, 0], 0.24, 0.17, 0.09, c.bag, -0.03, 0.015, false)
    else if (k === 'hatbox') { const s = []; for (const v of [0.08, 0.3]) for (let j = 0; j < 7; j++) s.push(S(P(Math.cos(j / 7 * TAU) * 0.17, -v, Math.sin(j / 7 * TAU) * 0.17), 0.01)); add(s, c.bag2 || '#e8d2a4', 0) }
    else if (k === 'kit') add([S(B(sd * 0.2, 1.5, -0.12), 0.12), S(B(sd * 0.22, 1.12, -0.24), 0.13)], c.bag, 0.03)
    else if (k === 'accordion') { add([-1, 1].flatMap(i => [-1, 1].flatMap(j => [S(B(i * 0.17, 1.17 + j * 0.13, 0.17), 0.012), S(B(i * 0.13, 1.17 + j * 0.13, 0.33), 0.012)])), '#8a3a24', -0.2); for (const i of [-1, 1]) add([S(B(i * 0.19, 1.03, 0.19), 0.02), S(B(i * 0.19, 1.31, 0.19), 0.02), S(B(i * 0.15, 1.03, 0.34), 0.02), S(B(i * 0.15, 1.31, 0.34), 0.02)], '#f0e2c2', -0.24) }
    else if (k === 'lantern') { add([S(P(0, -0.02, 0), 0.012), S(P(0, -0.12, 0), 0.04)], '#33211a', -0.05); add([S(P(0, -0.24, 0), 0.075)], '#ffe9b8', -0.06) }
    else if (k === 'news') flat([P(-0.02, 0.2, 0), P(sd * -0.26, 0.2, 0.02), P(sd * -0.26, -0.14, 0.05), P(-0.02, -0.14, 0.03)], c.paper || '#f4ead2', -0.1)
    else if (k === 'book') flat([P(-0.02, 0.06, 0.02), P(sd * -0.2, 0.06, 0.02), P(sd * -0.2, -0.05, 0.14), P(-0.02, -0.05, 0.14)], c.paper || '#f4ead2', -0.1)
    else if (k === 'roll') add([S(P(0, 0, -0.14), 0.026), S(P(0, 0, 0.14), 0.026)], c.paper || '#f4ead2', -0.08)
    else if (k === 'cup') add([S(P(0, 0.03, 0.05), 0.03), S(P(0, 0.08, 0.05), 0.036)], '#fbf3dc', -0.1)
    else if (k === 'flag') flat([P(0, 0.1, 0), P(0.03, 0.32, 0.06), P(0.33, 0.26, 0.1), P(0.28, 0.03, 0.05)], c.paper || '#f4ead2', -0.1)
    else if (k === 'flowers') add([S(P(0, 0, 0), 0.02), S(P(0, 0.2, 0.1), 0.085), S(P(0.05, 0.16, 0.12), 0.07)], c.flower || '#d9482b', -0.12)
    else if (k === 'cane') add([S(P(0, 0, 0), 0.015), S(at(CANE[i]), 0.011)], '#2a1a12', -0.05)
    else if (k === 'rolled') add([S(P(0, 0.06, 0), 0.016), S(P(0, -0.1, 0.01), 0.034), S(P(0, -0.72, 0.03), 0.012)], c.umb || '#141c20', -0.05)   // a furled umbrella
    else if (k === 'brolly' || k === 'brolly half') { const half = k !== 'brolly', R = half ? 0.26 : 0.54, low = half ? 0.5 : 0.74, top = half ? 1.12 : 0.98, ribs = Array.from({ length: 8 }, (_, j) => P(Math.cos((j + 0.5) / 8 * TAU) * R - sd * 0.12, low + (j % 2) * 0.012, Math.sin((j + 0.5) / 8 * TAU) * R)), tip = P(-sd * 0.12, top, 0), dark = c.umb || '#1d2b30'
      add([S(P(0, -0.12, 0), 0.012), S(tip, 0.01)], '#33211a', 0.02); add([...ribs.map(q => S(q, 0.012)), S(P(-sd * 0.12, top - 0.07, R * 0.42), 0.012), S(P(-sd * 0.12, top - 0.07, -R * 0.42), 0.012), S(P(-sd * 0.12 + R * 0.42, top - 0.07, 0), 0.012), S(P(-sd * 0.12 - R * 0.42, top - 0.07, 0), 0.012), S(tip, 0.02)], dark, -0.2)
      for (const j of [0, 2, 5]) add([S(ribs[j], 0.008), S(ribs[j + 1], 0.008), S(tip, 0.008)], mix(dark, j === 2 ? '#dfe9e4' : '#6f9a92', 0.26), -0.24) }
    else if (SHAKEN[k]) { // held out in front and pumped, to get the rain off
      const R = SHAKEN[k], ax = [0, -0.5, 0.86], up = [0, 0.86, 0.5], on = (d, a, r) => P(Math.cos(a) * r, ax[1] * d + up[1] * Math.sin(a) * r, ax[2] * d + up[2] * Math.sin(a) * r), ribs = Array.from({ length: 8 }, (_, j) => on(0.62 - Math.sqrt(0.25 - R * R) * 0.94, (j + 0.5) / 8 * TAU, R)), tip = on(0.68, 0, 0), dark = c.umb || '#1d2b30'
      add([S(P(0, 0.05, -0.08), 0.014), S(tip, 0.01)], '#33211a', -0.04); add([...ribs.map(q => S(q, 0.012)), S(tip, 0.016)], dark, -0.14); for (const j of [1, 4, 6]) add([S(ribs[j], 0.008), S(ribs[j + 1], 0.008), S(tip, 0.008)], j === 1 ? mix(dark, '#dfe9e4', 0.24) : mix(dark, '#0b1a1e', 0.3), -0.18) }
    else if (k === 'cornet') { add([S(Hd(0, -0.06, 0.12), 0.012), S(Hd(0, -0.03, 0.46), 0.016)], '#e6a83c', -0.2); add([S(Hd(0, -0.09, 0.25), 0.03), S(Hd(0, -0.09, 0.34), 0.03)], '#c9852c', -0.21); add([S(Hd(0, -0.03, 0.46), 0.02), ...[-1, 1].flatMap(a => [S(Hd(a * 0.055, -0.03, 0.55), 0.012), S(Hd(0, -0.03 + a * 0.055, 0.55), 0.012)])], '#ffdc8a', -0.22) }
    else if (k === 'bone') { for (const u of [-0.03, 0.03]) add([S(Hd(u, -0.08, 0.1), 0.01), S(Hd(u, -0.16, 0.82), 0.01)], '#e6a83c', -0.2); add([S(Hd(0.08, 0.02, 0.3), 0.02), ...[-1, 1].flatMap(a => [S(Hd(0.08 + a * 0.08, 0.03, 0.44), 0.012), S(Hd(0.08, 0.03 + a * 0.08, 0.44), 0.012)])], '#ffdc8a', -0.22) }
    else if (k === 'tuba') { add([S(B(-0.12, 1.02, 0.2), 0.11), S(B(0.1, 1.05, 0.2), 0.1), S(B(-0.14, 1.36, 0.16), 0.07), S(B(0.1, 1.32, 0.18), 0.06)], '#d2952f', -0.16); add([S(B(-0.2, 1.4, 0.14), 0.06), S(B(-0.24, 1.66, 0.12), 0.05), ...Array.from({ length: 8 }, (_, j) => S(B(-0.25 + Math.cos(j / 8 * TAU) * 0.2, 1.86, 0.12 + Math.sin(j / 8 * TAU) * 0.2), 0.012))], '#e6a83c', -0.22); add(Array.from({ length: 8 }, (_, j) => S(B(-0.25 + Math.cos(j / 8 * TAU) * 0.15, 1.865, 0.12 + Math.sin(j / 8 * TAU) * 0.15), 0.01)), '#8a5a20', -0.26) }
    else if (k === 'drum') { const disc = (u, r0) => Array.from({ length: 10 }, (_, j) => S(B(u, 1.08 + Math.sin(j / 10 * TAU) * r0, 0.36 + Math.cos(j / 10 * TAU) * r0), 0.01)); add([...disc(-0.17, 0.3), ...disc(0.17, 0.3)], HOTTER, -0.16); for (const u of [-0.18, 0.18]) add(disc(u, 0.26), '#fbf3dc', -0.2) }
    else if (k === 'baton') add([S(P(0, 0, 0), 0.01), S(P(0, 0.05, 0.34), 0.007)], '#fbf3dc', -0.1)
    else if (k === 'parcel') box(f, [-sd * 0.1, 0.24, 0.04], 0.24, 0.24, 0.32, c.bag2 || '#c99a5b', -0.14, 0.01, false)
  }
  if (o.satchel) { box(TORSO, [-0.24, 1.0, 0.04], 0.34, 0.26, 0.12, o.satchel, -0.05, 0.02, false); add([S(B(-0.2, 0.98, 0.02), 0.014), S(B(0.16, 1.45, 0.02), 0.014)], o.satchel, -0.12) }
  if (o.broom) { add([S(G(-0.1, 1.45, 0.1), 0.018), S(G(-0.35, 0.1, 0.75), 0.018)], '#c9934f', -0.1); add([S(G(-0.7, 0.04, 0.72), 0.05), S(G(-0.05, 0.04, 0.85), 0.05)], '#33211a', 0) }
  if (o.flying) { // a coat open and streaming behind someone who runs, and hair
    add([S(B(-0.12, 1.02, -0.06), 0.07), S(B(0.12, 1.02, -0.06), 0.07), S(G(-0.2, 0.62, -0.36), 0.03), S(G(0.16, 0.6, -0.34), 0.03), S(G(0, 0.66, -0.44), 0.03)], c.coat, 0.04)
    add([S(B(-0.02, 1.02, -0.08), 0.06), S(B(0.12, 1.02, -0.08), 0.06), S(G(0.05, 0.86, -0.66), 0.02), S(G(0.2, 0.7, -0.6), 0.025)], mix(c.coat, '#33211a', 0.25), 0.06)
add([S(Hd(0, 0.07, -0.01), 0.082), S(Hd(-0.03, 0.075, -0.13), 0.035), S(Hd(0.05, 0.1, -0.16), 0.026)], c.hair, -0.09); add([S(Hd(-0.05, 0.09, 0.04), 0.03), S(Hd(0.01, 0.15, -0.06), 0.022)], c.hair, -0.1)
  }
  return pack(prims, { h, kid, sw, hem: hem ?? 0.5, person: true })
}

// Things: crates, trunks, benches, a dog. Same parts, no joints.
export function thing(draw) {
  const prims = [], add = (s, c, b = 0, n = null) => prims.push({ s: s.map(([p, r]) => [[GND, ...p], r]), c: rgb(c), b, kind: n ? 2 : 0, n })
  draw({ add, crate: (x, y, z, a, b, d, dir, col, r = 0.02) => {
    const cs = Math.cos(dir), sn = Math.sin(dir), q = (i, j, k) => [x + i * d / 2 * cs + k * a / 2 * sn, y + j * b, z - i * d / 2 * sn + k * a / 2 * cs]
    for (const f of [[[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1], [0, 1, 0]], [[-1, 0, -1], [-1, 1, -1], [-1, 1, 1], [-1, 0, 1], [-cs, 0, sn]], [[1, 0, -1], [1, 1, -1], [1, 1, 1], [1, 0, 1], [cs, 0, -sn]], [[-1, 0, -1], [-1, 1, -1], [1, 1, -1], [1, 0, -1], [-sn, 0, -cs]], [[-1, 0, 1], [-1, 1, 1], [1, 1, 1], [1, 0, 1], [sn, 0, cs]]]) add(f.slice(0, 4).map(p => [q(...p), r]), col, 0, f[4])
    add([[q(-1, 0.8, -1.02), 0.012], [q(1, 0.8, -1.02), 0.012]], mix(col, '#000000', 0.4), -0.02); add([[q(-1.02, 0.8, -1), 0.012], [q(-1.02, 0.8, 1), 0.012]], mix(col, '#000000', 0.4), -0.02)
  } })
  return pack(prims, { h: 1, person: false })
}

function pack(prims, more) {
  let n = 0; for (const p of prims) n += p.s.length
  const m = { ...more, balls: n, prims: prims.length, org: new Uint8Array(n), loc: new Float32Array(n * 3), rad: new Float32Array(n), start: new Uint16Array(prims.length), count: new Uint8Array(prims.length), col: new Uint8Array(prims.length * 3), bias: new Float32Array(prims.length), kind: new Uint8Array(prims.length), nor: new Float32Array(prims.length * 3), edge: new Uint8Array(prims.length), fine: new Uint8Array(prims.length), solid: new Uint8Array(prims.length), head: new Uint32Array(prims.length), tint: new Uint32Array(prims.length) }
  let i = 0
  prims.forEach((p, k) => {
    m.start[k] = i; m.count[k] = p.s.length; m.head[k] = i + p.s.length * 1048576; m.tint[k] = Math.round(p.c[0]) + Math.round(p.c[1]) * 256 + Math.round(p.c[2]) * 65536 + p.kind * 16777216; m.col.set(p.c, k * 3); m.bias[k] = p.b; m.kind[k] = p.kind; if (p.n) m.nor.set(p.n, k * 3); m.fine[k] = p.fine ? 1 : 0; m.solid[k] = p.s.length > 5 || p.s[0][1] > 0.042 || p.n ? 1 : 0; m.edge[k] = p.fine ? 0 : p.s[0][1] * m.h < 0.013 ? 0 : p.s[0][1] < 0.045 ? 1 : 2
    for (const [q, r] of p.s) { m.org[i] = q[0]; m.loc[i * 3] = q[1]; m.loc[i * 3 + 1] = q[2]; m.loc[i * 3 + 2] = q[3]; m.rad[i] = r * m.h; i++ }
  })
  return m
}

const HOTTER = '#b8402a'
const O = new Float32Array(N * 3), A = new Float32Array(27), REST = { L: [0, 0], R: [0, 0], AL: [0, 0.1, 0.2], AR: [0, 0.1, 0.2] }
// Places every ball of a model. out gets x, y, z, radius for each; body.order is the parts from far to near.
export function place(model, x, y, z, dir, pose, out, order, far) {
  const h = model.h, cs = Math.cos(dir), sn = Math.sin(dir), set = (i, u, v, w) => { O[i * 3] = x + (u * cs + w * sn) * h; O[i * 3 + 1] = y + v * h; O[i * 3 + 2] = z + (w * cs - u * sn) * h }
  const axis = (k, u, v, w) => { A[k * 3] = (u * cs + w * sn) * h; A[k * 3 + 1] = v * h; A[k * 3 + 2] = (w * cs - u * sn) * h }
  set(GND, 0, 0, 0); axis(0, 1, 0, 0); axis(1, 0, 1, 0); axis(2, 0, 0, 1)
  if (model.person) {
    const { L, R, AL, AR, lean = 0, seat, nod = 0, look = 0, sway = 0, twist = 0, shift = 0, spread = 0 } = pose ?? REST, kid = model.kid
    const legs = [L, R].map(([a, b]) => [Math.sin(a) * 0.44, -Math.cos(a) * 0.44, Math.sin(a) * 0.44 + Math.sin(a - b) * 0.42, -Math.cos(a) * 0.44 - Math.cos(a - b) * 0.42])
    const hip = seat ?? -Math.min(legs[0][3], legs[1][3]) + 0.065
    set(HIP, shift, hip, 0)
    for (const i of [0, 1]) {
      const sd = i ? 1 : -1, q = legs[i], lift = q[3] + hip - 0.065, foot = sd * (0.07 + spread)
      set(HIPJ[i], sd * 0.085 + shift, hip, 0); set(KNEE[i], (sd * 0.085 + shift + foot) / 2 + sd * 0.005, hip + q[1], q[0]); set(ANK[i], foot, hip + q[3], q[2]); set(TOE[i], foot + sd * (0.02 + spread * 0.5), hip + q[3] - 0.035 - lift * 0.5, q[2] + 0.15)
    }
    const f = Math.max(legs[0][2], legs[1][2], 0), b = Math.min(legs[0][2], legs[1][2], 0), t = clamp((hip - model.hem) / 0.86)
    set(HF, shift * 0.6, 0, f * t * 0.8); set(HB, shift * 0.6, 0, b * t * 0.8); set(HF1, shift * 0.6, 0, f * t); set(HB1, shift * 0.6, 0, b * t); set(HS, shift * 0.6, 0, f)
    const cl = Math.cos(lean), sl = Math.sin(lean), ct = Math.cos(twist), st = Math.sin(twist)
    // the torso's axes, seen from the ground's
    const Bu = [ct, st * sl, -st * cl], Bv = [sway, cl, sl], Bw = [st, -ct * sl, ct * cl], B0 = [shift - 0.93 * sway, hip - 0.93 * cl, -0.93 * sl]
    const torso = (u, v, w) => [B0[0] + Bu[0] * u + Bv[0] * v + Bw[0] * w, B0[1] + Bu[1] * u + Bv[1] * v + Bw[1] * w, B0[2] + Bu[2] * u + Bv[2] * v + Bw[2] * w]
    axis(3, ...Bu); axis(4, ...Bv); axis(5, ...Bw); set(TORSO, ...B0)
    const arm = (q, i) => {
      const [f, ab, e, inn = 0] = q, sd = i ? 1 : -1, a2 = ab + inn, sx = sd * (model.sw + 0.012)
      const ex = sx + sd * Math.sin(ab) * 0.28, ey = 1.395 - Math.cos(f) * Math.cos(ab) * 0.28, ez = Math.sin(f) * Math.cos(ab) * 0.28
      const dx = sd * Math.sin(a2), dy = -Math.cos(f + e) * Math.cos(a2), dz = Math.sin(f + e) * Math.cos(a2), P = torso(ex + dx * 0.3, ey + dy * 0.3, ez + dz * 0.3)
      set(ELB[i], ...torso(ex, ey, ez)); set(WRIST[i], ...torso(ex + dx * 0.25, ey + dy * 0.25, ez + dz * 0.25)); set(HAND[i], ...P); set(CANE[i], P[0], 0.02, P[2] + 0.12)
    }
    arm(AL, 0); arm(AR, 1)
    const lc = Math.cos(look), ls = Math.sin(look), nc = Math.cos(nod), ns = Math.sin(nod), inTorso = (u, v, w) => [Bu[0] * u + Bv[0] * v + Bw[0] * w, Bu[1] * u + Bv[1] * v + Bw[1] * w, Bu[2] * u + Bv[2] * v + Bw[2] * w]
    axis(6, ...inTorso(lc * kid, ls * ns * kid, -ls * nc * kid)); axis(7, ...inTorso(0, nc * kid, ns * kid)); axis(8, ...inTorso(ls * kid, -lc * ns * kid, lc * nc * kid))
    set(HEAD, ...torso(0, 1.622 + (kid - 1) * 0.1, 0.025))
  }
  const { org, loc, rad, balls } = model
  for (let i = 0, j = 0, k = 0; i < balls; i++, j += 3, k += 4) {
    const q = org[i], o = q * 3, a = AXES[q] * 9, u = loc[j], v = loc[j + 1], w = loc[j + 2]
    out[k] = O[o] + A[a] * u + A[a + 3] * v + A[a + 6] * w; out[k + 1] = O[o + 1] + A[a + 1] * u + A[a + 4] * v + A[a + 7] * w; out[k + 2] = O[o + 2] + A[a + 2] * u + A[a + 5] * v + A[a + 8] * w; out[k + 3] = rad[i]
  }
  const { start, count, bias, prims } = model
  for (let p = 0; p < prims; p++) {
    let mx = 0, my = 0, mz = 0; const s = start[p], n = count[p]
    for (let k = s * 4; k < (s + n) * 4; k += 4) { mx += out[k]; my += out[k + 1]; mz += out[k + 2] }
    mx = mx / n - EYE[0]; my = my / n - EYE[1]; mz = mz / n - EYE[2]; far[p] = Math.sqrt(mx * mx + my * my + mz * mz) + bias[p]
  }
  for (let i = 1; i < prims; i++) { const p = order[i], d = far[p]; let j = i - 1; while (j >= 0 && far[order[j]] < d) { order[j + 1] = order[j]; j-- } order[j + 1] = p }
}
