// The square, in metres: X to the right, Z away from us. We are on a cafe roof terrace, seven metres up, looking west-south-west.
export const W = 1600, H = 900, CX = 885, HY = 292, F = 1657, CAM = 7, BEARING = 251
export const proj = (X, Z, h = 0) => { const s = F / Z; return [CX + X * s, HY + (CAM - h) * s, s] }
export const unproj = (x, y) => { const Z = F * CAM / Math.max(1, y - HY); return [(x - CX) * Z / F, Z] }
// where the paving stops and the far walls begin, in picture units
export const footY = x => x > 1313 ? 398 + (x - 1313) * .29 : 352

export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const R = rng(1934), rr = (a, b) => a + (b - a) * R()

// Food stalls stand in four rows that run toward the minaret, where the approved picture has them.
export const stalls = []
for (const [row, X0, z0, z1, st] of [[0, 4.4, 48, 128, 7.4], [1, 11.4, 45, 132, 7.6], [2, 18.4, 50, 134, 7.8], [3, 25.4, 66, 134, 8.4]])
  for (let Z = z0; Z < z1; Z += st * rr(.9, 1.15)) stalls.push({ row, X: X0 + rr(-.6, .6), Z, tent: R() < .66, kind: Math.floor(R() * 4), seed: R(), lampX: rr(-.7, .7), power: rr(.8, 1.15), smoke: R() })
stalls.sort((a, b) => b.Z - a.Z)
stalls.forEach((s, i) => { s.id = 'stall' + i })

export const RING = { X: -5.2, Z: 32.2, r: 4.3 }, BAND = { X: -13.2, Z: 50, r: 4.3 }, TUMB = { X: -21, Z: 78, r: 4.4 }, SMALL = { X: -6.5, Z: 76, r: 3.6 }
// for the week that the rope walkers have the middle of the square, the musicians play farther back
export const bandAt = troupe => troupe ? { X: -21, Z: 63.5, r: 4.3 } : BAND
export const CART = { X: 5.4, Z: 24.6 }, TAILOR = { X: 11.2, Z: 34 }
export const FAR_LAMPS = [[-33, 118], [-20, 128], [-9, 140], [-40, 96], [-31, 62]]
