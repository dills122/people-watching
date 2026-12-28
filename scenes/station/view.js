// Where we stand and how the hall is measured. Metres: x goes right, y up, z away from us.
// The picture is 1600 x 900 units; cam() turns a place in the hall into a place in the picture.
export const W = 1600, H = 900, VX = 905, VY = 318, F = 980, EYE = [3, 8.7, 0]
export const HW = 19, END = 70, SPR = 21, CROWN = 31            // half width, far wall, where the vault springs, its top
export const WIN = { sill: 5.6, spring: 14.2, r: 4 }, FAN = { y: 15.4, r: 13.2 }
export const BAYS = [-27, -14, -1, 12, 25, 38, 51, 64], SEEN = BAYS.filter(b => b > 8)
export const KIOSK = [-4.2, 31.5], STAIRS = { z0: 60, z1: 68.5, h: 4.6, w: 9.4, n: 20 }
export const DOORS = [[-15, 0, 4.4, 5.4], [-6, 4.6, 4.2, 4.0], [0, 4.6, 4.2, 4.0], [6, 4.6, 4.2, 4.0], [15, 0, 4.4, 5.4]]  // platform doors 1 to 5: x, foot, width, height
export const SHOPS = [[48.5, 55.5, 'FLOWERS'], [35, 42, 'BOOKS'], [21.5, 28.5, 'CAFÉ']]
export const TICKETS = { x: -18.5, z0: 22.4, z1: 59, n: 9 }
export const SCONCES = [18.5, 31.5, 44.5, 57.5]                 // z of the wall lamps, one on each pilaster, both sides
export const BOARD = { x: -9.6, y: 14.0, z: 69.6, w: 19.2, h: 3.9 }
export const NEAR = 16.4                                         // closer than this, the gallery rail hides the floor
export const cam = p => { const z = Math.max(p[2] - EYE[2], 0.6), s = F / z; return [VX + (p[0] - EYE[0]) * s, VY - (p[1] - EYE[1]) * s, z, s] }
export const TAU = Math.PI * 2, PI = Math.PI
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const known = new Map()
export const rgb = c => { let v = known.get(c); if (!v) { v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); known.set(c, v) } return v }
export const hex = v => '#' + v.map(q => Math.round(clamp(q, 0, 255)).toString(16).padStart(2, '0')).join('')
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); t = clamp(t); return hex([0, 1, 2].map(i => A[i] + (B[i] - A[i]) * t)) }
export const rgba = (c, a) => `rgba(${rgb(c).join(',')},${a})`
// the outline of one arched window, as [z, y]
export const winPts = (zc, inset = 0) => { const r = WIN.r - inset, a = [[zc - r, WIN.sill + inset], [zc - r, WIN.spring]]; for (let i = 1; i < 16; i++) { const t = Math.PI - i / 16 * Math.PI; a.push([zc + Math.cos(t) * r, WIN.spring + Math.sin(t) * r]) } a.push([zc + r, WIN.spring], [zc + r, WIN.sill + inset]); return a }
export function hull(p) {
  if (p.length < 3) return p
  p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []
  for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q) }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q) }
  lo.pop(); up.pop(); return lo.concat(up)
}
