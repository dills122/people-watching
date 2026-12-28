// When each person puts an umbrella up, and when it comes down again: nobody does it at the same moment as anybody else.
import { smooth, max } from './maths.js'
export function cover(showers, ms, r1, r2) { let up = 0, pop = 0; for (const [a, b] of showers) { const on = a + (22 + 75 * r1) * 1000, off = b - (110 - 140 * r2) * 1000; up = max(up, smooth(on - 900, on, ms) * (1 - smooth(off + 900, off + 2000, ms))); pop = max(pop, smooth(on, on + 650, ms) * (1 - smooth(off, off + 1000, ms))) } return { up, pop } }
