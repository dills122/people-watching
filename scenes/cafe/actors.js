// Turns "who is where, doing what" into bodies: a pose for every joint, a palette, a few things in their hands.
import { BONES, B, solve, frames, restRig, place } from './rig.js'
import { people } from './wardrobe.js'
import { SLOTS } from './slots.js'
import { hex, clamp, min, max, sqrt, sin, cos, PI, add, sub, mul, dot, cross, norm, along, len, lerp, smooth } from './maths.js'
import { ROW } from './render.js'

export function troupe(info) {
  const dyes = {}, rigs = {}
  for (const [id, w] of Object.entries(people)) { if (w.of) continue; const d = new Float32Array(SLOTS.length * 4); SLOTS.forEach((s, i) => { const c = w.dye[s] ?? (s === 'glove' ? w.dye.skin : s === 'sleeve' || s === 'vest' || s === 'skirt' ? w.dye.top : s === 'mous' || s === 'beard' ? w.dye.hair : '#888888'); d.set(hex(c), i * 4); d[i * 4 + 3] = 1 }); dyes[id] = d }
  const rig = m => rigs[m] ||= (() => { const r = info.list[m].rest, R = restRig(r); return R })()
  const blank = new Float32Array(SLOTS.length * 4)
  return {
    dyes, rig,
    // Writes one row of the table and returns the body for the draw list.
    person(table, row, id, pose, x, y, z, yaw, o = {}) {
      const w = people[id], name = w.of || id, m = info.list[name], rest = rig(name), S = (o.h || w.h) / 1.75, J = solve(pose, rest.o), f = frames(J, rest), at = row * ROW
      place(f, rest, x, y, z, yaw, S, table, at); table.set(o.dye || dyes[id], at + 66 * 4)
      const ppm = 960 / max(1, z) * S, frac = clamp((ppm * .034 / (o.brush || 3.3)) ** 2, .05, 1), n = Math.ceil(m.ns * frac)
      info4(table, at, m.s, n, 1 / sqrt(frac) * 1.0, 0, o.bright ?? 1, .012, ppm < 17 ? 0 : min(1.25, ppm * .0125) * clamp((34 - z) / 4), S, w.seedN ||= hash01(id))
      const tiny = info.list[name + '~~'], lo = z > 19 && tiny || info.list[name + '~']; return { m: z > 9.3 && lo ? lo : m, lo, tiny, face: m.face, n, J, S, x, y, z, yaw, far: z, id, person: true }
    },
    thing(table, row, name, M, o = {}) { // M: 12 numbers, three rows
      const m = info.list['t:' + name], at = row * ROW; table.set(M, at); table.set(blank, at + 66 * 4); const z = M[11], ppm = 960 / max(1, z) * (o.s || 1), frac = o.full ? clamp((ppm * .03 / 1.6) ** 2, .2, o.full) : clamp((ppm * .03 / 3.1) ** 2, .06, 1), n = Math.ceil(m.ns * frac)
      info4(table, at, m.s, n, 1 / sqrt(frac), 1, o.bright ?? 1, o.fill ?? .01, min(1.1, ppm * .011) * (o.line ?? 1) * clamp((18 - z) / 1.5), o.s || 1, hash01(name)); return { m, n, far: o.far ?? z, z, x: M[3], y: M[7] }
    }
  }
}
function info4(t, at, s, n, grow, fl, bright, fill, line, S, seed) { const a = at + 88 * 4; t[a] = s; t[a + 1] = n; t[a + 2] = grow; t[a + 3] = fl; t[a + 4] = bright; t[a + 5] = fill; t[a + 6] = line; t[a + 7] = S; t[a + 8] = seed }
const hash01 = s => { let h = 7; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return (h % 1000) / 1000 }
// A rigid placement from an origin and two directions (along z, and up), for things on tables and in hands.
export function rigid(o, zDir, up = [0, 1, 0], s = 1) { const Z = norm(zDir), X = norm(cross(up, Z)), Y = cross(Z, X); return [X[0] * s, Y[0] * s, Z[0] * s, o[0], X[1] * s, Y[1] * s, Z[1] * s, o[1], X[2] * s, Y[2] * s, Z[2] * s, o[2]] }
export const stand = (x, y, z, yaw = 0, s = 1) => { const c = cos(yaw) * s, k = sin(yaw) * s; return [c, 0, k, x, 0, s, 0, y, -k, 0, c, z] }
// From body space to the world.
export const toWorld = (b, p) => { const c = cos(b.yaw), s = sin(b.yaw), S = b.S; return [b.x + (c * p[0] + s * p[2]) * S, b.y + p[1] * S, b.z + (-s * p[0] + c * p[2]) * S] }
export const dirWorld = (b, d) => { const c = cos(b.yaw), s = sin(b.yaw); return [c * d[0] + s * d[2], d[1], -s * d[0] + c * d[2]] }
