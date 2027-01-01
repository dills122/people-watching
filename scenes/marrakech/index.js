// The live painting: reads the hour and the cast, and paints them.
import { createGL } from './gl.js'
import { createPuppets } from './puppet.js'
import { lightAt, sunOn, lerp, clamp, smooth, density } from './light.js'
import { dress, REGULARS, cook } from './looks.js'
import { crowd, scenery } from './world.js'
import { cat, outline, paintCat, stillAt } from './cat.js'
import { weatherAt } from './weather.js'
import { MASTS, TOP } from './troupe.js'
import { proj, stalls, CART, TAILOR, W, H, CX, HY, F, CAM } from './place.js'
import { ATLAS, TOWN, GROUND } from './areas.js'
const { sin, cos, PI, max, min, hypot, floor, exp } = Math

const HAZE = .2 // how much of the glow round a lamp lies over whoever stands behind it. The rest lies on the ground, under everybody, or people would look like glass
const NEARLY = .36, PAST = .2 // metres of depth over which one thing comes to be in front of another
const CLOTH = ['#ffffff', '#efb795', '#f6dfa6', '#c4d2df', '#ffffff', '#cfd8b8', '#e6a48e'].map(density)

// how lamplight falls away with distance, by the square of the distance in eighths
const FALL = Float32Array.from({ length: 1602 }, (_, i) => smooth(200, 130, i / 8) / (1 + (i / 8 / 7.5) ** 1.25))
const STAIN = { dye: density('#7a86d0'), oil: density('#c0a890'), scorch: density('#a09090') }

const GINGER = density('#c9813f')

const LAMPS = 240, lampX = new Float64Array(LAMPS), lampZ = new Float64Array(LAMPS), lampI = new Float64Array(LAMPS)
// Everything is painted from far to near: each thing is put in with its distance, and they are dealt out by it in two rounds, as one sorts cards.
const depth = (() => {
  let n = 0, keys = new Uint32Array(4096), one = new Uint16Array(4096), two = new Uint16Array(4096); const jobs = [], count = new Uint16Array(4097)
  const deal = (from, to, shift) => { count.fill(0); for (let i = 0; i < n; i++) count[(keys[from ? from[i] : i] >> shift & 4095) + 1]++; for (let i = 1; i < 4097; i++) count[i] += count[i - 1]; for (let i = 0; i < n; i++) { const j = from ? from[i] : i; to[count[keys[j] >> shift & 4095]++] = j } }
  return {
    clear() { n = 0; jobs.length = 0 },
    put(z, f) { if (n === keys.length) { const k = new Uint32Array(n * 2); k.set(keys); keys = k; one = new Uint16Array(n * 2); two = new Uint16Array(n * 2) } keys[n] = 16777215 - max(0, min(1048, z)) * 16000 | 0; jobs[n++] = f },
    draw() { deal(null, one, 0); deal(one, two, 12); for (let i = 0; i < n; i++) jobs[two[i]]() }
  }
})()

export async function mount(canvas, signal, { asset }) {
  const read = async name => { const r = await fetch(asset(name), { signal }); if (!r.ok) throw new Error('Missing ' + name); return r }, image = async name => createImageBitmap(await (await read(name)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), json = async name => (await read(name)).json()
  const [figures, props, puss, ...sheets] = await Promise.all([json('figures.json'), json('props.json'), json('cat.json'), image('cat0a.webp'), image('cat0b.webp')])
  // the cat's small sheet goes on the empty lower half of the last sheet of props
  const last = props.sheets - 1, FREE = 1024; for (const n in puss.index) { const [, x, y, ...more] = puss.index[n]; props.index[n] = [last, x, y + FREE, ...more] }
  const names = s => [...Array(figures.sheets).keys()].map(i => `figures${i}${s}.webp`).concat([...Array(props.sheets).keys()].map(i => `props${i}${s}.webp`))
  const [a, b, wide] = await Promise.all([Promise.all(names('a').map(image)), Promise.all(names('b').map(image)), Promise.all(['towna.webp', 'townb.webp', 'atlasa.webp', 'atlasb.webp', 'grounda.webp'].map(image))])
  signal.throwIfAborted()
  const G = createGL(canvas), { gl, P } = G
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  sheets.forEach((im, i) => G.stack(1 + i, i ? b : a, 2048, [im, FREE])); wide.forEach((im, i) => G.flat(4 + i, im)); for (const im of [...a, ...b, ...wide, ...sheets]) im.close()
  const sky = G.target(9), lit = G.target(10), shadow = G.target(11), scene = G.target(12), back = G.target(13), grain = [G.target(14), G.target(15)], glass = G.target(17), images = G.batch([4, 4, 4, 4, 4]), sprites = G.batch([4, 4, 4, 4, 4, 4]), casts = G.batch([4, 4, 4, 4, 4]), pools = G.batch([4]); lit.size(400, 225)
  const pup = createPuppets(figures, props), lampData = new Float32Array(4 * 120)
  let view = [1, 1, 0, 0], seen = [0, W], low = 0, air_ = [0, -2, W, 362], still = false, skyKey = '', grainFor = null
  const LEAST = 620 // the narrowest piece of the square worth looking at, in picture units
  const use = p => { gl.useProgram(p.p); return p.u }, onto = (t, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : w, t ? t.h : h) }
  const flicker = (l, t) => still ? 1 : 1 + (l.fire ? .13 : .035) * (sin(t * 7.1 + l.seed * 50) * .5 + sin(t * 11.7 + l.seed * 90) * .3 + sin(t * 3.3 + l.seed * 20) * .4)
  const looks = new Map(), lookOf = p => { if (p.key) return REGULARS[p.key] ?? dress(p.seed, p.who); if (p.cook != null) return cook(p.cook); let l = looks.get(p.id); if (!l) { if (looks.size > 3000) looks.clear(); looks.set(p.id, l = dress(p.seed, p.who, winter, p.pale)) } return l }
  let winter = 0

  function draw(frame) {
    const t = (frame.time % 86400000) / 1000, day = frame.today, L = lightAt(frame), people = crowd(frame), S = scenery(frame), sky_ = weatherAt(day, frame.local.ms), { wind, wet, over } = sky_, gusty = still ? 0 : max(0, wind - .35) / .65; winter = day.winter ? 1 : 0
    if (over > .001) overcast(L, over)
    // ---- lamps
    const lampK = clamp(.12 + .88 * L.dark), lamps = S.lamps.slice(); let n = 0
    // a lantern in the hand lights the few steps round whoever carries it
    if (L.dark > .1) for (const p of people) if (p.carry === 'lantern' && p.y < 60) lamps.push({ X: p.x + .32 * p.dx + .16 * p.dy, Z: p.y + .32 * p.dy - .16 * p.dx - .06, h: .66, I: .3 * L.dark * smooth(60, 48, p.y), big: .3, small: 1, seed: p.seed })
    if (L.dark > .1) for (const p of people) if (p.kind === 'handcart' && p.lamp && p.y < 90) lamps.push({ X: p.x + (p.dx < 0 ? -.95 : .95) * pup.broad(p), Z: p.y - .3, h: .52, I: .42 * L.dark, big: .4, small: 1, seed: p.seed })
    for (const l of lamps) { l.now = l.I * flicker(l, t); if (n < 120) { lampData[n * 4] = l.X; lampData[n * 4 + 1] = l.Z; lampData[n * 4 + 2] = l.now; n++ } }
    const reach = lamps.filter(l => l.now > .02), lit_ = min(LAMPS, reach.length); for (let i = 0; i < lit_; i++) { const l = reach[i]; lampX[i] = l.X; lampZ[i] = l.Z; lampI[i] = l.now }
    // whoever sits under a cloth sits in its shade: look from chest height along the sun to where the canvas hangs
    const cloths = L.sunlight > .05 ? S.goods.filter(g => g.name === 'awning' && g.rise > .6 || g.tall && g.wide > .8 && g.name === 'parasol') : [], sunX = L.from[0] * min(9, L.cot), sunZ = L.from[1] * min(9, L.cot)
    const under = (X, Z) => { let k = 1; for (const g of cloths) { const c = g.name === 'awning', h = c ? 1.7 : 1.5, u = X + sunX * h - g.x, w = Z + sunZ * h - g.y, inside = c ? min(2.3 - Math.abs(u), 1.5 - Math.abs(w)) : 1.45 - hypot(u, w); if (inside > 0) k = min(k, 1 - .88 * smooth(0, .3, inside)) } return k }
    const lightOn = (X, Z, only) => {
      let I = 0, dx = 0, dz = 0
      for (let i = 0; i < lit_; i++) { const a = lampX[i] - X, b = lampZ[i] - Z, d2 = a * a + b * b; if (d2 > 200) continue; const w = lampI[i] * FALL[d2 * 8 + .5 | 0], d = Math.sqrt(d2) + .3; I += w; dx += w * a / d; dz += w * b / d }
      const g = hypot(dx, dz) + 1e-6, sun = sunOn(L, X, Z) * (cloths.length ? under(X, Z) : 1), lamp = min(1.2, I) * lampK, glow = .25 * smooth(-16, -3, L.elevation) * (1 - L.quiet)
      const one = smooth(.04, .5, g / (I + 1e-6)); dx *= one / g; dz *= one / g; const k = sun * 1.6 + lamp * 1.4 + glow + .02, sx = (sun * 1.6 * L.from[0] + glow * .8 + lamp * 1.4 * dx) / k, sz = (sun * 1.6 * L.from[1] + glow * .7 + lamp * 1.4 * dz) / k
      return { dx: sx, back: smooth(.15, .75, sz), I: lamp, sun, lx: dx, lz: dz }
    }
    const setLand = u => { gl.uniform3fv(u.uShadeOD, L.shade[0]); gl.uniform4f(u.uShade, L.shade[1], L.shade[2], L.shade[3], 0); gl.uniform3f(u.uVeilOD, ...L.veil[0].map(v => v * L.veil[1])); gl.uniform4f(u.uSunK, L.sunlight, L.sun[1], L.sun[2], 0); gl.uniform1f(u.uLampK, lampK) }
    gl.disable(gl.BLEND)
    // ---- the sky changes slowly, so it is painted once a second
    const second = floor(frame.time / 1000), key = second + '|' + day.sky
    const fresh = key !== skyKey
    if (fresh) { skyKey = key; const u = use(P.sky); onto(sky); gl.uniform1i(u.uNoise, 0); gl.uniform4f(u.uRect, ...air_); gl.uniform4f(u.uView, 2 / air_[2], -2 / air_[3], -1 - 2 * air_[0] / air_[2], 1 + 2 * air_[1] / air_[3]); gl.uniform1fv(u.uA, L.sky); gl.uniform4f(u.uSun, L.sunX, L.sunY, smooth(-1.6, -.4, L.elevation) * (L.front > .5 ? 1 : 0) * smooth(14, 10, L.elevation), L.quiet)
      const m = L.moon; gl.uniform4f(u.uMoon, m.x, m.y, m.phase, L.front || 1 ? smooth(.0, 1.2, m.elevation) * (Math.abs(m.off) < 40 ? 1 : 0) * smooth(6, -6, L.elevation) * (m.full > .012 ? 1 : 0) : 0); gl.uniform4f(u.uAir, second * (.05 + day.wind * .3) % 60000, sky_.cloud, day.seed * 3.37 % 97, 0); gl.uniform2f(u.uStars, L.stars, L.night); gl.uniform3f(u.uStorm, over, second * .5 % 60000, sky_.rain); G.quad() }
    // ---- lamplight on the ground
    onto(lit); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE); { const u = use(P.lamp); gl.uniform1i(u.uNoise, 0) } pools.draw(lampData, n)
    // ---- people and things, far to near
    pup.begin(); depth.clear(); const put = depth.put
    const sunUp = L.sunlight > .02, moonUp = !sunUp && L.moonlight > .05 && wet < .05, mirror = wet > .05, dim = L.veil[0].map((v, i) => v * L.veil[1] + L.shade[0][i] * .3), from = moonUp ? L.moonFrom : L.from, cot = moonUp ? 1 / Math.tan(max(8, L.moon.elevation) * PI / 180) : min(9, L.cot), sx = -from[0] * cot, sz = -from[1] * cot, sunA = sunUp ? 1 : moonUp ? L.moonlight : 0
    // does the shadow of somebody at X, Z fall anywhere in the picture?
    const falls = (X, Z, r) => { if (sunA) for (let k = 0; k <= 1.8; k += .3) { const x = X + sx * k, z = Z + sz * k; if (z < 8 || z > 170) continue; const s = F / z, u = CX + x * s; if (u + r * s > seen[0] && u - r * s < seen[1] && HY + CAM * s - r * CAM * s / z < H) return true } return false }
    const ground = (X, Z, r, k = 1) => pup.shade(X, Z, -r, -r * .5, r, r * .5, null, 0, 0, 0, 0, .95 * k, 1)
    const slab = (X, Z, hw, hd, up, a, b = 0, kind = 2) => { const X2 = X + (sunA ? sx * up : 0), Z2 = Z + (sunA ? sz * up : 0); if (sunA && a) pup.shade(X2, Z2, -hw, -hd, hw, hd, null, 0, 0, a * sunA, 0, 0, kind); if (b) pup.shade(X, Z, -hw * 1.05, -hd * 1.1, hw * 1.05, hd * 1.1, null, 0, 0, 0, 0, b, 2) }
    const [left, right] = seen, away = (x, y, r) => { const s = F / y, X = CX + x * s; return X + r * s < left || X - r * s > right || HY + (CAM - 2.4) * s > H }
    // what stands still, how deep into the picture, and how far to either side
    const stands = [{ X: CART.X, at: CART.Z, w: 1.5 }, { X: CART.X + 1.15, at: CART.Z + .32, w: .3 }, { X: TAILOR.X, at: TAILOR.Z - .45, w: 2 }, { X: TAILOR.X, at: TAILOR.Z + 1.01, w: 2 }]
    for (const s of S.stalls) { const q = stalls[s.n]; if (q.Z > 62) continue; if (s.cloth > 0) stands.push({ X: q.X, at: q.Z + .1, w: 1.7 }); if (s.canvas > 0) stands.push({ X: q.X, at: q.Z - .4, w: 2.2 }); if (s.bench) stands.push({ X: q.X, at: q.Z - .95, w: 1.5 }) }
    for (const g of S.goods) if (!g.flat && g.y < 62) { if (g.name === 'awning') stands.push({ X: g.x, at: g.y - 1.1, w: 2.3 }); else if (pup.p[g.name]) stands.push({ X: g.x, at: g.y - (g.name === 'mast' ? -.05 : g.name === 'booth' ? .1 : g.tall ? -.02 : g.name === 'hurricane' ? .6 : g.name === 'fire' ? .6 : 0), w: pup.p[g.name].w / 2 * (g.wide ?? 1) + .15 }) }
    const glows = []; for (const l of reach) { if (l.Z > 60) continue; const s = F / l.Z; glows.push({ X: l.X, at: l.Z - (l.small ? .5 : .55), s, r: (7 + s * .95) * l.big * 1.7 }) }
    // everybody in rows, half a metre deep, so that each looks only at those near him
    const rows = new Map(), row = y => floor(y * 2), none = [], fixed = new Map(); for (const g of stands) { const k = row(g.at), c = fixed.get(k); if (c) c.push(g); else fixed.set(k, [g]) } for (const q of people) if (q.y < 96 && !q.terrace) { const k = row(q.y), c = rows.get(k); if (c) c.push(q); else rows.set(k, [q]) }
    for (const p of people) {
      // somebody just out of the picture may still throw a shadow into it
      const gone = p.terrace || away(p.x, p.y, p.kind ? 4 : 1.4); if (gone && (p.terrace || p.up || p.kind === 'bird' || !falls(p.x, p.y, p.kind ? 2.4 : .7))) continue
      if (p.kind) { vehicle(p, lightOn(p.x, p.y - (p.kind === 'handcart' || p.kind === 'cab' ? .8 : 0)), t, put, slab, ground, lampK); continue }
      const look = lookOf(p), light = lightOn(p.x, p.y); let z = p.y, over
      // Somebody who steps in front of a lamp, or past somebody else, does not do it from one frame to the next: for the last few inches he is painted behind and, more and more, in front as well.
      // Only while he walks, though: whoever stands still is in front or behind, and never half and half.
      const deep = p.walking && !p.riding && !p.up && p.y < 95 ? min(1, p.stride ?? 1) : 0; if (deep > .03) {
        const NEAR = NEARLY * deep, BY = PAST * deep
        for (const l of glows) if (Math.abs(p.y - l.at) < NEAR && Math.abs(p.x - l.X) * l.s < l.r + .4 * l.s) (over ??= []).push([l.at, smooth(NEAR, -NEAR, p.y - l.at)])
        for (let k = row(p.y) - 1; k < row(p.y) + 2; k++) for (const g of fixed.get(k) ?? none) if (Math.abs(p.y - g.at) < NEAR && Math.abs(p.x - g.X) < g.w + .3) (over ??= []).push([g.at, smooth(NEAR, -NEAR, p.y - g.at)])
        for (let k = row(p.y) - 1; k < row(p.y) + 2; k++) for (const q of rows.get(k) ?? none) { if (q.kind && q.kind !== 'bird' && q.kind !== 'dog' && !(q.team && q.team === p.team) && Math.abs(p.y - q.y) < NEAR && Math.abs(p.x - q.x) < (q.kind === 'cab' || q.kind === 'tank' ? 3.8 : 1.6)) { (over ??= []).push([q.y, smooth(NEAR, -NEAR, p.y - q.y)]); continue }
          if (q === p || q.kind || q.terrace || q.riding || !(Math.abs(p.y - q.y) < BY) || !(Math.abs(p.x - q.x) < .72) || q.walking && (q.stride ?? 1) > .5 && (q.seed < p.seed || q.seed === p.seed && q.id < p.id)) continue; (over ??= []).push([q.y, smooth(BY, -BY, p.y - q.y)]) }
      }
      if (gone) over = null; else if (over) { for (const [at] of over) z = max(z, at + .001); const full = p.fade ?? 1; put(z, () => pup.person(p, look, light, t)); for (const [at, k] of over) if (k > .01) put(at - .001, () => pup.person(k > .99 ? p : { ...p, fade: full * k }, look, light, t)) }
      else put(z, () => pup.person(p, look, light, t))
      if (p.riding) continue
      // shadow: robe and head, tipped over on the ground
      if (!(p.up > .3)) { const ht = look.ht, low = p.pose === 'sit' ? p.low ?? 1 : p.pose === 'sleep' ? smooth(0, .4, p.low ?? 1) : 0, body = p.pose === 'sleep' && p.low > .7 ? null : pup.f[low > .7 ? 'sit-f' : 'djel-f0'], drop = .46 * low
        // on the way down the shadow of somebody standing shrinks, and gives way to that of somebody sitting
        const sat = smooth(.4, .95, low), forms = body ? [[pup.f['djel-f0'], 1 - sat, 1 - drop / .845], [pup.f['sit-f'], sat, 1]].filter(q => q[1] > .02) : null
        ground(p.x, p.y, p.pose === 'sleep' && p.low > .7 ? .75 : lerp(.3, .5, smooth(.5, .9, low)))
        if (body) { const lay = (x, z, a, b) => { a *= p.here ?? 1; b *= p.here ?? 1; for (const [c, k, tall] of forms) pup.shade(p.x, p.y, c.x * ht, -(c.y + c.h) * ht * tall, (c.x + c.w) * ht, -c.y * ht * tall, c, x, z, a * k, b * k, 0); if (p.y < 80) { const h = pup.f['turban-f']; pup.shade(p.x, p.y, h.x * ht, (.845 - drop - h.y - h.h) * ht, (h.x + h.w) * ht, (.845 - drop - h.y) * ht, h, x, z, a, b, 0) } }
          const lit = sunA && smooth(.01, .1, light.sun + (moonUp ? 1 : 0)); if (lit) lay(sx, sz, sunA * lit, 0); if (mirror && p.y < 75) { const tint = (od, more) => od.map((v, i) => [1, .985, .95][i] * Math.exp(-(v * .85 + more + dim[i] * (.8 - .7 * min(1, light.I)))) * wet), h = pup.f['turban-f']; pup.image(p.x, p.y, body.x * ht, -(body.y + body.h) * ht, (body.x + body.w) * ht, -body.y * ht, body, tint(look.robe, .12)); pup.image(p.x, p.y, h.x * ht, (.845 - drop - h.y - h.h) * ht, (h.x + h.w) * ht, (.845 - drop - h.y) * ht, h, tint(look.hat ?? look.skin, .2)) }
          if (L.dark > .15 && L.sunlight < .3) { const far = lerp(.6, 1.1, p.seed * 7 % 1) * (low > .7 ? .8 : 1), k = smooth(.06, .2, light.I), gx = lerp(-.62, -light.lx, k), gz = lerp(-.5, -light.lz, k); lay(gx * far, gz * far, 0, clamp(lerp(.6 * (1 - .8 * L.night), .55 + .45 * light.I, k)) * L.dark * (1 - .6 * wet)) } } }
    }
    // the cat, who has a shadow like anybody else, and is in the puddles like anybody else
    { const q = still ? stillAt(day, frame.local.ms / 1000) : cat(frame).cat, l = lightOn(q.x, q.y); if (!away(q.x, q.y, 1)) { put(q.y, () => paintCat(pup, q, l, still ? 0 : t)); ground(q.x, q.y, .3)
      const lit = sunA && smooth(.01, .1, l.sun + (moonUp ? 1 : 0)), k = smooth(.06, .2, l.I), dark = L.dark > .15 && L.sunlight < .3 ? clamp(lerp(.6 * (1 - .8 * L.night), .55 + .45 * l.I, k)) * L.dark * (1 - .6 * wet) : 0
      for (const [c, d, a, u0, w0, u1, w1] of outline(pup, q)) { if (lit) pup.shade(q.x, q.y, u0 * d, w0, u1 * d, w1, c, sx, sz, sunA * lit * a, 0, 0); if (dark) pup.shade(q.x, q.y, u0 * d, w0, u1 * d, w1, c, lerp(-.62, -l.lx, k) * .8, lerp(-.5, -l.lz, k) * .8, 0, dark * a, 0); if (mirror) pup.image(q.x, q.y, u0 * d, w0, u1 * d, w1, c, GINGER.map((v, i) => [1, .985, .95][i] * Math.exp(-(v * .85 + .12 + dim[i] * (.8 - .7 * min(1, l.I)))) * wet * a)) } } }
    // food stalls, at whatever stage of going up or coming down they have reached
    for (const s of S.stalls) { const q = stalls[s.n]; if (away(q.X, q.Z, 4)) continue; const light = lightOn(q.X, q.Z - 1.5); light.I *= .55; const g = s.lamp * lampK, foot = proj(q.X, q.Z - 1)[1], base = proj(q.X, q.Z - .45)[1]
      if (s.posts && s.canvas < 1) s.posts.forEach((k, i) => { if (k > 0) put(q.Z + (i < 2 ? -.98 : 1.02), () => pup.thing('post', q.X + [-1.8, 1.8, 1.55, -1.55][i], q.Z + (i < 2 ? -1 : 1), 0, light, { turn: (i % 3 ? 1 : -1) * 1.45 * (1 - k), scale: i < 2 ? .85 : .97 })) })
      if (s.cloth > 0) { put(q.Z + .1, () => pup.fixed(q.id + '-counter', light, g, 1, undefined, { tall: .15 + .85 * s.cloth, foot: base })); slab(q.X, q.Z, 1.5, .5, .4, .9 * s.cloth, .8 * s.cloth) } if (s.pots > 0) put(q.Z + .09, () => pup.fixed(q.id + '-pots', light, g, 1, undefined, { reveal: .12 + .88 * s.pots }))
      if (s.canvas > 0) { put(q.Z - .4, () => pup.fixed(q.id + '-roof', light, g * .8, smooth(0, .12, s.canvas), undefined, { tall: (.22 + .78 * s.canvas) * (1 + .035 * gusty * flap(t, q.X + q.Z)), foot, skew: .05 * gusty * flap(t * .7, q.Z) })); slab(q.X, q.Z, 1.9, 1.1, 3 * s.canvas, .95 * smooth(.1, .8, s.canvas)) }
      if (s.bench && q.Z < 100) put(q.Z - .95, () => pup.thing('bench', q.X, q.Z - 1.05, 0, light)) }
    { const l = lightOn(TAILOR.X, TAILOR.Z - 1.4), g = S.tailor.lamp * lampK, shut = S.tailor.curtain; put(TAILOR.Z + 1.01, () => pup.fixed('tailor-in', l, g)); if (shut > 0) put(TAILOR.Z - .44, () => pup.fixed('tailor-curtain', l, 0, 1, undefined, { reveal: .08 + .92 * shut })); put(TAILOR.Z - .45, () => pup.fixed('tailor-front', l, g)); slab(TAILOR.X, TAILOR.Z, 1.8, 1.1, 2.6, 1, .7) }
    { const { X, Z } = CART, l = lightOn(X, Z - 1.4), g = S.cart.lamp * lampK
      put(Z + .32, () => pup.thing('cartlamp', X + 1.15, Z + .3, .92, l, { glow: g })); put(Z, () => { pup.thing('cart', X, Z, .42, l, { glow: g }); if (S.cart.left > 0) pup.thing('oranges' + min(6, S.cart.left + 1), X - .72, Z - .1, 1.24, l, { glow: g }); if (S.cart.right > 0) pup.thing('oranges' + min(6, S.cart.right + 1), X + .16, Z - .1, 1.24, l, { glow: g }); for (const k of [-.8, .75]) pup.thing('wheel', X + k, Z - .55, .42, l, {}); if (S.cart.cloth) pup.thing('cartcloth', X, Z, .42, l, { glow: g, turn: .012 * gusty * flap(t, 7) }) }); slab(X, Z, 1.3, .5, .9, .9, .75) }
    if (S.spill) for (const o of S.spill) { const l = lightOn(o.x, o.y); put(o.y, () => pup.thing('orange', o.x, o.y, o.h, l)); ground(o.x, o.y, .08) }
    if (S.ball) { const b = S.ball, l = lightOn(b.x, b.y); put(b.y, () => pup.thing('ball', b.x, b.y, b.h, l, { turn: b.turn })); ground(b.x, b.y, .13) }
    if (S.kite) { const c = S.kite, l = lightOn(c.X, c.Z), a = proj(c.X - .2, c.Z, 1.25), b = proj(c.x, c.y, c.h), ink = density('#6a5a5a'); put(c.Z - .4, () => { const N = 6; let q = a; for (let i = 1; i <= N; i++) { const u = i / N, r = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 26 * sin(u * PI) * u]; pup.push(q[0], q[1] - .35, r[0] - q[0], r[1] - q[1], 0, .8, null, 5, [0, 0, 0], ink, .55, 0, 0, 0, 0); q = r } pup.thing('kite', c.x, c.y, c.h, l, { turn: c.turn, scale: 1.25 }) }) }
    // what lies on the ground goes under everything that stands on it
    for (const g of S.goods) { if (away(g.x, g.y, 2.6)) continue; const l = lightOn(g.x, g.y - .6)
      if (g.flat) { if (g.al > .01 && g.y < 90) put(1000, () => pup.flat(g.name, g.x, g.y, g.size, l, g.al * (g.name === 'damp' ? .34 : g.name === 'sprinkled' ? .5 : g.name === 'stain' ? .5 : 1), g.x * 7 % 1 < .5 ? 1 : -1, STAIN[g.tint])); continue }
      if (g.name === 'fire') { const f = still ? 0 : floor(t * 7 + g.x) % 3, k = g.glow * (still ? 1 : 1 + .12 * sin(t * 9.3 + g.x)); put(g.y - .6, () => { pup.thing('brazier', g.x, g.y, 0, l, { glow: 1, scale: .8 }); pup.thing('flame' + f, g.x, g.y, .27, l, { glow: 1, tall: .5 + .5 * k, scale: .75 }) }); ground(g.x, g.y, .3, smooth(0, .3, g.glow)); continue }
      if (g.name === 'awning') { put(g.y - 1.1, () => pup.thing('awning', g.x, g.y - 1, 0, g.glow ? { ...l, I: max(l.I, .8 * g.glow * lampK) } : l, { tall: (.18 + .82 * g.rise) * (1 + .06 * gusty * flap(t, g.x + g.y)), turn: .03 * gusty * flap(t * .8, g.y), al: smooth(0, .08, g.rise) })); if (g.rise > .1) slab(g.x, g.y, 2.1, 1.25, 2.3 * g.rise, .9 * smooth(.1, .5, g.rise), 0, 2); continue }
      if (g.name === 'mast' || g.name === 'booth') { const c = pup.p[g.name], k = .08 + .92 * g.rise, mast = g.name === 'mast'; put(g.y - (mast ? -.05 : .1), () => pup.thing(g.name, g.x, g.y, 0, l, { tall: k, turn: mast ? (1 - g.rise) * .9 : .01 * gusty * flap(t, 3), d: 1 })); if (g.rise > .8 && sunA) pup.shade(g.x, g.y, c.x, -(c.y + c.h), c.x + c.w, -c.y, c, sx, sz, sunA * smooth(.8, 1, g.rise), 0, 0); ground(g.x, g.y, mast ? .5 : 1.6); continue }
      const lamp = g.name === 'hurricane' ? { glow: g.glow, tall: 1 } : { glow: g.glow ?? 0 }
      put(g.y - (g.tall ? -.02 : g.name === 'hurricane' ? .6 : 0), () => pup.thing(g.name, g.x, g.y, 0, g.tall ? { ...l, back: l.back * .3 } : l, { ...lamp, turn: g.tall ? .06 * gusty * flap(t * .9, g.x + g.y) : 0, wide: g.wide ?? 1, reveal: g.reveal ?? 1, tint: g.tall ? CLOTH[g.cloth % CLOTH.length] : undefined }))
      if (g.tall) slab(g.x, g.y, 1.15 * g.wide, 1.1 * g.wide, 2.1, .95, 0, 3); else ground(g.x, g.y, g.name === 'loaves' || g.name === 'hurricane' || g.name === 'soup' ? .35 : .9, smooth(0, .6, g.reveal ?? 1)) }
    // the troupe's rope, with a dip under whoever is on it
    { const up = S.goods.filter(g => g.name === 'mast' && g.rise > .995); if (up.length === 2) { const ink = density('#5f4634').map((v, i) => lerp(v, [.12, .42, 1.0][i], .85 * lampK * L.dark)), [A, B] = MASTS, on = people.find(p => p.along != null), P = (x, y, h) => proj(x, y, h), top = P(...A, TOP), end = P(...B, TOP), tie = (a, b, w, z) => put(z, () => { const x = b[0] - a[0], y = b[1] - a[1], n = hypot(x, y) || 1, nx = -y / n * w, ny = x / n * w; pup.push(a[0] - nx / 2, a[1] - ny / 2, x, y, nx, ny, null, 5, [0, 0, 0], ink, .92, 0, 0, 0, 0) }), far = max(A[1], B[1]) + .1; 
        // it hangs a little by itself, and dips to a point under whoever is out on it
        const u = on ? clamp(on.along, .001, .999) : .5, load = on ? smooth(0, .3, 4 * u * (1 - u)) : 0, sag = v => .6 * v * (1 - v) * (1 - load) + (on ? u * (1 - u) * (.1 + .6 * load) * min(v / u, (1 - v) / (1 - u)) : 0), at = [0, .125, .25, .375, .5, .625, .75, .875, 1]; if (on) at.push(u); at.sort((a, b) => a - b); let q = top; for (const v of at.slice(1)) { const r = P(lerp(A[0], B[0], v), lerp(A[1], B[1], v), TOP - sag(v)); if (r[0] - q[0]) tie(q, r, 1.9, far); q = r }
         tie(P(A[0] - 3.6, A[1] - 1, 0), top, 1, A[1] - .9); tie(end, P(B[0] + 1.5, B[1] + 4.4, 0), 1, B[1] + 2) } }
    // smoke, leaning with the wind, and the bloom round every lamp
    const drift = -.35 - wind * 2.4, flat = 1 - .55 * wind, near = lampK
    for (const s of S.smoke) { if (away(s.X, s.Z, 5)) continue; const [bx, by, sc] = proj(s.X, s.Z, s.steam ? .8 : 1.4), N = s.steam ? 4 : s.Z > 90 ? 6 : 8, HH = (170 + 100 * s.seed) * s.k * (s.X > 17 ? .6 : 1) * flat + sc * (s.steam ? 1 : 3), life = s.steam ? 9 : 17
      for (let i = 0; i < N; i++) { const age = ((t / life + i / N + s.seed) % 1), id = floor(t / life + i / N + s.seed), y = by - age * HH, w = sc * .45 + age * 40 * s.k + sc * age * 1.1, x = bx + drift * age * age * 110 * s.k * (.6 + .8 * s.seed) + sin(age * 7 + s.X) * (5 + 14 * age) + (((id * 37.7 + i * 11.3) % 1) - .5) * w * .7
        const a = min(.8, (.62 * 11 / N * (1 - age) ** .8) * smooth(0, .06, age) * s.k * .82), hot = near * smooth(.4, 0, age), c = [lerp(lerp(.94, .9, L.dark), .99, hot), lerp(lerp(.92, .84, L.dark), .76, hot), lerp(lerp(.88, .88, L.dark), .5, hot)], dim = 1 - .42 * L.night * (1 - hot)
        put(s.Z - .5, () => pup.push(x - w, y - w, w * 2, 0, 0, w * 2, null, 4, [(id * 3.1 + i) % 31, (i * 7.7 + s.seed * 9) % 29, 0], [c[0] * dim, c[1] * dim, c[2] * dim], a, 0, 0, 0, 0)) } }
    for (const l of reach) { const [x, y, sc] = proj(l.X, l.Z, l.h), r = (7 + sc * .95) * l.big * 1.7 * (.94 + .06 * l.now); const bloom = (z, part) => put(z, () => { const q = part > 0 ? r * .62 : r; pup.push(x - q, y - q, q * 2, 0, 0, q * 2, null, 3, [l.seed * 20, l.small ? 1 : 0, part], [0, 0, 0], clamp(l.now * 1.3) * lerp(.35, 1, L.dark), 0, 0, 0, 0) }), split = l.small && l.Z < 60; if (split) bloom(998, -HAZE); bloom(l.Z - (l.small ? .5 : .55), split ? HAZE : 0) }
    if (wet > .05) for (const l of reach) { const [x, y, sc] = proj(l.X, l.Z, 0), h = l.h * sc, w = (2.5 + sc * .2) * l.big * (l.small ? 2 : 1), long = h * 2.1 + 10 + sc * .5, a = clamp(l.now * 1.1) * wet * lerp(.25, .85, L.dark); put(999, () => pup.push(x - w, y - 2, w * 2, 0, 0, long, null, 7, [l.seed * 20, still ? 0 : t * .8, 0], [0, 0, 0], a, 0, 0, 0, 0)) }
    air(people, sky_, t, put, L, lightOn)
    if (S.devil) { const v = S.devil, N = 22; for (let i = 0; i < N; i++) { const q = i / (N - 1), a = t * (still ? 1.2 : 6.5) - i * 1.1, r = .25 + 1.05 * q * q + .15 * sin(t * 1.3 + i), [x, y, s] = proj(v.X + cos(a) * r + .5 * q * sin(t * .7 + q * 3), v.Z + sin(a) * r * .5, v.h * q ** .8), w = s * (.55 + .8 * q) * (i ? 1 : 1.8); put(v.Z - .5 * sin(a), () => pup.push(x - w, y - w * (i ? .8 : .4), w * 2, 0, 0, w * (i ? 1.6 : .8), null, 4, [i * 3 % 31, i * 7 % 29, 0], [.8, .56, .35], .95 * v.k * (1 - .7 * q), 0, 0, 0, 0)) } }
    // the braid the tailor's boy holds out
    if (people.some(p => p.key === 'apprentice' && !p.walking) && S.tailor.open) put(TAILOR.Z - .5, () => { for (let i = 0; i < 3; i++) { const a = proj(TAILOR.X - 1.55, TAILOR.Z - .3, 1.02 + i * .05), b = proj(TAILOR.X - .1, TAILOR.Z, 1.18 + i * .02); pup.push(a[0], a[1] - .5, b[0] - a[0], b[1] - a[1], 0, 1.1, null, 5, [0, 0, 0], density(['#f7c04a', '#e85a34', '#fff0d0'][i]), .9, 0, 0, 0, 0) } })
    depth.draw()
    terrace(people, L, t, lampK)
    // ---- shadows
    onto(shadow); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendEquation(gl.MAX); { const u = use(P.cast); gl.uniform1i(u.uNoise, 0); gl.uniform1i(u.uPig, 1); gl.uniform4fv(u.uView, view) } casts.draw(pup.cast, pup.casts); gl.blendEquation(gl.FUNC_ADD)
    if (mirror) { onto(glass); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const u = use(P.image); gl.uniform1i(u.uNoise, 0); gl.uniform1i(u.uPig, 1); gl.uniform4fv(u.uView, view); images.draw(pup.glass, pup.mirrored) }
    if (grainFor !== view) { grainFor = view; gl.disable(gl.BLEND); const u = use(P.grain); gl.uniform1i(u.uNoise, 0); gl.uniform4f(u.uRect, 0, 0, W, H); gl.uniform4fv(u.uView, view); grain.forEach((g, i) => { onto(g); gl.uniform1f(u.uPart, i); G.quad() }) }
    // ---- put it together. Sky, mountains and town change slowly too, so they are kept as one picture and refreshed with the sky
    if (fresh) { onto(back); gl.disable(gl.BLEND); gl.clearColor(.9, .88, .84, 1); gl.clear(gl.COLOR_BUFFER_BIT)
    { const u = use(P.dry); gl.uniform1i(u.uScene, 9); gl.uniform1i(u.uTooth, 3); gl.uniform1i(u.uNoise, 0); gl.uniform4f(u.uRect, ...air_); gl.uniform4fv(u.uView, view); gl.uniform4f(u.uView2, 2 / air_[2], -2 / air_[3], -1 - 2 * air_[0] / air_[2], 1 + 2 * air_[1] / air_[3]); gl.uniform4f(u.uPaper, 0, 0, 0, 0); G.quad() }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    const side = L.sunlight > .05 ? [L.from[0] * 1.2, smooth(.1, .9, L.from[1])] : [.8 * (1 - L.quiet), .25 * (1 - L.quiet)]
    { const u = use(P.walls); setLand(u); gl.uniform1i(u.uNoise, 0); gl.uniform1i(u.uTooth, 3); gl.uniform4fv(u.uView, view)
      const wall = (R, pig, map, far) => { gl.uniform1i(u.uPig, pig); gl.uniform1i(u.uMap, map); gl.uniform4f(u.uRect, R.x, R.y, R.w, R.h); gl.uniform4f(u.uCell, R.x, R.y, R.w, R.h); gl.uniform1f(u.uFar, far); G.quad() }
      gl.uniform4f(u.uSide, side[0], side[1], L.sunlight, smooth(3, 9, L.elevation) * .6 + .4); gl.uniform4f(u.uHour, L.dark, S.windows * lampK, day.snow, day.snow < .3 ? lerp(1.5, 1, day.snow / .3) : lerp(1, .66, (day.snow - .3) / .7)); gl.uniform4f(u.uTown, L.atlas, 0, 1.2 * L.dark + 1.1 * L.night, sky_.dust > 0 ? 1 : .5); wall(ATLAS, 6, 7, 1)
      const market = clamp(S.lamps.length / 45) * lampK; gl.uniform4f(u.uTown, L.town[0] * 1.1, .25 * S.windows * lampK + .75 * market, 0, 0); wall(TOWN, 4, 5, 0) } }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, back.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.f); gl.blitFramebuffer(0, 0, back.w, back.h, 0, 0, scene.w, scene.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); onto(scene); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    { const u = use(P.ground); setLand(u); gl.uniform1i(u.uNoise, 0); gl.uniform1i(u.uMarks, 8); gl.uniform1i(u.uLit, 10); gl.uniform1i(u.uCast, 11); gl.uniform1i(u.uGrainA, 14); gl.uniform1i(u.uGrainB, 15); gl.uniform4fv(u.uView, view); gl.uniform4fv(u.uView2, view); gl.uniform4f(u.uRect, 0, 340, W, 562); gl.uniform4f(u.uCell, GROUND.x, GROUND.y, GROUND.w, GROUND.h); gl.uniform4f(u.uG, ...L.ground); gl.uniform4f(u.uFrom, L.from[0], L.from[1], moonUp ? 1 : 0, 1 / L.cot); gl.uniform4f(u.uWet, wet, sky_.puddles, 0, sky_.rain); gl.uniform1i(u.uImage, 17); gl.uniform1i(u.uBack, 13); gl.uniform1i(u.uSkyT, 9); gl.uniform4f(u.uSkyR, ...air_); gl.uniform1f(u.uTime, still ? 3 : t % 997); G.quad() }
    { const u = use(P.sprite); setLand(u); gl.uniform1i(u.uNoise, 0); gl.uniform1i(u.uPig, 1); gl.uniform1i(u.uMap, 2); gl.uniform1i(u.uPuff, 16); gl.uniform4fv(u.uView, view) } sprites.draw(pup.data, pup.count)
    gl.disable(gl.BLEND); onto(null, canvas.width, canvas.height); { const u = use(P.dry); gl.uniform1i(u.uScene, 12); gl.uniform1i(u.uTooth, 3); gl.uniform1i(u.uNoise, 0); const v = view; gl.uniform4f(u.uRect, (-1 - v[2]) / v[0], (-1 - v[3]) / v[1], 2 / v[0], 2 / v[1]); gl.uniform4fv(u.uView, v); gl.uniform4fv(u.uView2, v); gl.uniform4f(u.uPaper, .2, 0, 0, 0); gl.uniform4f(u.uAir2, sky_.rain, sky_.dust, still ? 0 : sky_.heat, still ? 2.4 : t % 997); const n = L.night, k = L.dark, mix = (a, b, c) => a.map((v, i) => lerp(lerp(v, b[i], k), c[i], n)), hue = sky_.rain > .004 ? mix([.72, .74, .78], [.5, .5, .62], [.25, .26, .4]) : mix([.93, .79, .58], [.7, .54, .48], [.31, .27, .36]); gl.uniform4f(u.uVeilC, ...hue, .1 + .25 * wind); G.quad() }
  }
  // Cloud over the sun: the shadows go, the colours cool, and lamps are lit sooner.
  function overcast(L, k) { L.sunlight *= 1 - .97 * k; L.moonlight *= 1 - k; L.stars *= 1 - k; L.sky[0] *= 1 - .3 * k; for (const i of [3, 4]) L.sky[i] *= 1 - .45 * k; for (const i of [5, 6]) L.sky[i] *= 1 - .6 * k; L.ground[0] *= 1 - .18 * k; L.ground[2] += .13 * k * (1 - L.night); L.veil[1] += .16 * k * (1 - L.dark); L.dark = clamp(L.dark + .3 * k) }
  const flap = (t, s) => sin(t * 2.3 + s) * .5 + sin(t * 5.1 + s * 3) * .3 + sin(t * 9.7 + s * 7) * .2
  // What hangs in the air near the ground: breath on cold nights, dust running before the wind, a dust devil on a hot afternoon.
  function air(people, sky, t, put, L, lightOn) {
    if (sky.cold > .3) for (const p of people) { const beast = p.kind === 'donkey' || p.kind === 'brown'; if (p.kind && !beast || p.y > 46 || p.terrace || p.riding || p.y < 21) continue; const age = (t / (beast ? 4.4 : 3.2) + p.seed * 7) % 1, a = .8 * smooth(.3, .9, sky.cold) * smooth(0, .12, age) * (1 - age) ** 1.5 * smooth(46, 34, p.y); if (a < .02) continue
      const d = p.dx < 0 ? -1 : 1, side = Math.abs(p.dx), low = p.pose === 'sit' ? (p.low ?? 1) * .8 : p.pose === 'bench' ? .35 : 0, [x, y, s] = proj(p.x + d * (beast ? 1.02 : side * (.13 + .3 * age)), p.y, beast ? .86 : (p.up ?? 0) + (p.who === 'boy' || p.who === 'girl' ? 1.08 : 1.52) - low + .1 * age), w = s * (.07 + .17 * age), I = L.dark > .1 ? lightOn(p.x, p.y).I : 0, c = lerp(lerp(.95, .66, L.night), 1, clamp(I)); put(p.y - .1, () => pup.push(x - w, y - w, w * 2, 0, 0, w * 2, null, 4, [p.seed * 31, 3, 0], [c, lerp(c, c * .9, clamp(I)), lerp(min(1, c + .06), c * .74, clamp(I))], a, 0, 0, 0, 0)) }
    if (sky.dust > .05 && !still) for (let i = 0; i < 18; i++) { const T = 9 + i * 5 % 7, u = t / T + i * .377, k = u % 1, id = floor(u), Z = 25 + (id * 37 + i * 53) % 90, half = 900 / F * Z, X = lerp(half * 1.5, -half * 1.5, k) - (CX - W / 2) / F * Z, [x, y, s] = proj(X, Z), w = s * (2.6 + 1.6 * k), h = s * .55, n = lerp(1, .42, L.night); put(Z, () => pup.push(x - w, y - h * 1.5, w * 2, 0, 0, h * 2, null, 4, [id * 3 % 31, i * 7 % 29, 0], [.93 * n, .77 * n, .55 * lerp(1, .7, L.night)], .85 * sky.dust * sin(k * PI) ** .6, 0, 0, 0, 0)) }
  }
  // Everything that rolls or goes on four legs or flies, from the same list as the people.
  function vehicle(p, l, t, put, slab, ground, lampK) {
    // painted from one side or the other, so when it comes round the one melts into the other
    if (p.was) { const [d, k] = p.was, still_ = () => {}; vehicle({ ...p, d, was: null }, l, t, (z, draw) => put(z, () => pup.faded(1 - smooth(.4, 1, k), draw)), still_, still_, lampK); vehicle({ ...p, was: null }, l, t, (z, draw) => put(z, () => pup.faded(smooth(0, .6, k), draw)), slab, ground, lampK); return }
    const { x, y } = p, d = p.d ?? (p.dx < 0 ? -1 : 1), b = { ...p, d }; b.wide = p.kind === 'cab' ? 1 : pup.broad(p)
    if (p.kind === 'bird') { const s = F / y, c = p.h > .02 ? 'bird' + (1 + (p.flap ? 1 : 0)) : 'bird0'; put(y, () => pup.thing(c, x, y, p.h + .045, l, { d, scale: .92 })); if (p.h < 4 && s > 14) ground(x, y, .13); return }
    if (p.kind === 'dog') { const low = p.pose === 'sleep' ? smooth(.3, 1, p.low) : 0; put(y, () => { if (low < 1) pup.beast('dog', b, l, t, 1 - low); if (low > 0) pup.thing('dogsleep', x, y, 0, l, { al: low }) }); ground(x, y, .35); return }
    if (p.kind === 'cycle') { const look = lookOf(p); put(y, () => pup.cycle(b, look, l, t)); slab(x, y, .8, .12, .5, .9, .6); return }
    if (p.kind === 'cab') { const horse = { ...b, x: x + 2.3 * d }, turn = p.walked / .44; put(y, () => { pup.thing('cabwheel', x + .75 * d, y, .44, l, { scale: .78, turn }); pup.beast('horse', horse, l, t); pup.thing('cab-hood', x - .85 * d, y, 1.5, l, { d }); pup.thing('cab-body', x, y, .96, l, { d, glow: lampK }); pup.thing('cabwheel', x - .75 * d, y, .56, l, { turn: turn * .78 }) }); slab(x, y, 1.4, .5, .9, .9, .8); slab(horse.x, y, 1, .3, 1, .9, .7); return }
    if (p.kind === 'tank') { const mule = { ...b, x: x + 2.35 * d }, o = { d, wide: b.wide }; put(y, () => { if (p.walking) pup.thing('spray' + (still ? 0 : floor(t * 11) % 3), x - 1.12 * d, y - .1, 0, l, { d }); pup.thing('wheel', x, y + .3, .52, l, { scale: 1.2, turn: p.walked / .52 }); pup.beast('brown', mule, l, t); pup.thing('tank', x, y, 0, l, o); pup.thing('cabwheel', x, y - .3, .52, l, { scale: .9, turn: p.walked / .52 * -d * -1 }) }); slab(x, y, 1.15, .45, 1, .9, .8); slab(mule.x, y, .75, .25, .7, .85, .8); return }
    // a barrow is pushed from behind, so its shafts point back at the man
    if (p.kind === 'handcart') { const o = { d: -d, wide: b.wide }, k = p.full ?? 1; put(y, () => { pup.thing('handcart', x, y, .52, l, o); if (k > 0) pup.thing(p.load, x, y, .66, l, { ...o, u: -.1, tall: .35 + .65 * k, al: smooth(0, .3, k) }); pup.thing('wheel', x, y - .2, .35, l, { scale: .82, turn: p.walked / .345 * d, wide: b.wide }); if (p.lamp && lampK > .2) pup.thing('lantern', x + .95 * d * b.wide, y - .3, .72, l, { glow: lampK }) }); slab(x, y, 1.15 * b.wide, .4, .9, .9, .75); return }
    put(y, () => { pup.beast(p.kind, b, l, t); const o = { d, wide: b.wide }, sway = p.walking ? .012 * sin(p.walked * 7.8) : 0
      if (p.load === 'saddle') { pup.thing('rug', x - .04 * d, y, .95, l, { ...o, scale: .55, turn: 1.5 }); return }
      if (p.load === 'bride') { pup.thing('rug', x, y, .92, l, { ...o, scale: .8, turn: 1.5 }); return }
      if (p.load === 'sacks') pup.thing('sacks', x, y, 1.02 + sway, l, { ...o, scale: .8 }); else { pup.thing('pannier', x, y, .84 + sway, l, o); if (p.load === 'greens') pup.thing('greens', x, y, .96 + sway, l, o) } })
    if (p.load === 'bride') put(y - .02, () => pup.person({ x, y, up: .62, dx: d, dy: -.5, pose: 'sit', act: null, seed: .4 }, REGULARS.bride, { ...l, I: max(l.I, .62 * lampK) }, t))
    slab(x, y, .75 * b.wide, .25, .7, .85, .8)
  }
  // our own side: the parapet, and two friends at their mint tea
  function terrace(people, L, t, lampK) {
    const l = { dx: lerp(.2, -.75, L.dark), back: .25, I: .62 * lampK, sun: L.sunlight * (L.front > 0 ? .75 : .15) * smooth(2, 7, L.elevation) }; if (L.sunlight > .1) l.dx = L.from[0]
    const wall = { ...l, dx: -.8, I: .16 * lampK }; const dim = [.62, .66, .42].map(v => v * .16); pup.fixed('parapet0', wall, 0, 1, dim); pup.fixed('parapet1', wall, 0, 1, dim); if (low > 0) pup.deeper(['parapet0', 'parapet1'], 889, H + low + 2, wall, dim)
    const who = k => people.find(p => p.terrace === k), fez = who(1), brown = who(2)
    if (brown) { const y = (1 - brown.enter) * 60, x = (1 - brown.enter) * 330, nod = .02 * sin(t * .43) + .012 * sin(t * 1.1); const r = L.sunlight > .1 ? l : { ...l, dx: .7, back: .4 }; pup.near('burnous-body', x, y, 0, 1376, 900, r); pup.near('burnous-head', x, y, nod, 1376, 768, r) }
    if (fez) { const x = (1 - fez.enter) * 260, y = (1 - fez.enter) * 50, sip = smooth(.72, .95, sin(t * .21 + 1.2)), nod = .025 * sin(t * .5) - .05 * sip; pup.near('fez-body', x, y, 0, 1530, 900, l); pup.near('fez-head', x, y, nod, 1534, 744, l); pup.near('teatray', x, y, 0, 1452, 868, l); pup.near('fez-arm', x, y + 4 * (1 - sip), lerp(-.06, .12, sip), 1500, 792, l) }
  }
  return {
    resize({ widthCss, heightCss, dpr }, { renderScale = 1, motion } = {}) {
      still = motion === 'reduced'; const w = max(1, Math.round(widthCss * dpr * renderScale)), h = max(1, Math.round(heightCss * dpr * renderScale)); canvas.width = w; canvas.height = h; scene.size(w, h); back.size(w, h); for (const g of grain) g.size(max(1, w / 2 | 0), max(1, h / 2 | 0)); skyKey = ''; shadow.size(max(1, w * .6 | 0), max(1, h * .6 | 0)); glass.size(max(1, w * .25 | 0), max(1, h * .25 | 0))
      // A window narrower than the picture shows its middle: the storyteller on the left, the first stalls and the minaret on the right.
      // One too narrow for both, like a phone held upright, gets more sky above and more of our parapet below instead.
      const k = min(max(w / W, h / H), w / LEAST), seenW = w / k, seenH = h / k, more = max(0, seenH - H), x0 = clamp(800 - seenW / 2, 0, W - seenW), y0 = more ? (low = min(110, more * .22)) - more : (low = 0, (H - seenH) * lerp(.62, .53, smooth(250, 500, H - seenH)));
      const top = min(0, y0) - 2; air_ = [x0, top, seenW, 360 - top]; sky.size(Math.ceil(seenW * .75), Math.ceil((360 - top) * .75)); view = [2 / seenW, 2 / seenH, -1 - 2 * x0 / seenW, -1 - 2 * y0 / seenH]; seen = [x0, x0 + seenW]
    },
    draw, dispose() { G.dispose(); looks.clear(); canvas.width = canvas.height = 1 }
  }
}
