import { renderer, ROW } from './render.js'
import { stillLife, STEP } from './still.js'
import { troupe } from './actors.js'
import { faces } from './faces.js'
import { lightAt } from './light.js'
import { company } from './company.js'
import { skyAt } from './world.js'
import { rainfall } from './weather.js'
import { hex, clamp, max, min } from './maths.js'
const HUES = new Float32Array(['#5d7a2a', '#7d8f30', '#48682c', '#8f9a35', '#6f8430', '#d8a52c', '#c8822a', '#b8a23a', '#e0b840', '#a8642a'].flatMap(hex))

export async function mount(canvas, signal, { asset, motion }) {
  const mode = { calm: motion === 'reduced' } // the page says how much motion each time it says how big the window is
  const R = await renderer(canvas, { asset, signal }), { gl, G, P, F, T } = R, falling = rainfall(R, mode), still = await stillLife(R, { asset, signal }), cast = troupe(R.info), face = faces(R.info, cast.dyes), rain = await falling, stage = company(R, cast, face, mode)
  let scale = 1, vw = 1600, vh = 900, ox = 0, oy = 0
  const zero = [0, 0, 0, 0]
  return {
    resize({ widthCss, heightCss, dpr }, { motion } = {}) {
      if (motion) mode.calm = motion === 'reduced'
      canvas.width = Math.round(widthCss * dpr); canvas.height = Math.round(heightCss * dpr); scale = max(canvas.width / 1600, canvas.height / 900); vw = canvas.width / scale; vh = canvas.height / scale
      // A tall window looks at the sign, the waiters and the couple by the door; a very wide one keeps everybody's feet and lets the top storey go.
      ox = clamp(738 + 90 * clamp((vw - 420) / 900) - vw / 2, 0, 1600 - vw); oy = clamp(625 - vh / 2, 0, 900 - vh); R.size(canvas.width, canvas.height); still.size(min(2, scale))
    },
    draw(frame) {
      const t = frame.local.ms / 1000, W = canvas.width, H = canvas.height, k = Math.floor(frame.time / STEP), mix = frame.time / STEP - k
      const light = time => { const sky = skyAt(frame, time - frame.time), l = lightAt({ ...sky, time, lamps: still.shape.lamps }); l.F.set([ox, oy, vw, vh, scale, t % 1000, l.wind * (mode.calm ? .3 : 1), sky.w.rain], 0); return l }
      still.keep(k, n => light(n * STEP))
      const now = light(frame.time); F.set(now.F); F[236] *= min(1, scale); F[237] *= min(1, scale) // less canvas in a very small window
      // who is here, and what they hold
      face.clear(); const { bodies, touches, nt, smoke, show } = stage(frame, now)
      for (const b of bodies) { const m = b.person ? 1.1 : 3.4, z = max(b.z, .8), a = 800 + (b.x - m) / z * 960, c = 800 + (b.x + m) / z * 960; b.seen = !(c < ox - 60 || a > ox + vw + 60) } const seen = b => b.seen
      R.count(bodies, seen); R.rows(bodies.length); R.frameData(); R.ready()
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 2); gl.useProgram(P.shade.p)
      if (F[11]) { G.into(T.live); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1i(P.shade.u.uWhich, 0); R.draw(P.shade, bodies, b => b.far < 27, 2) }
      if (F[77]) { G.into(T.shut); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1i(P.shade.u.uWhich, 1); R.draw(P.shade, bodies, b => b.far < 14.4, 2) }
      gl.disable(gl.POLYGON_OFFSET_FILL); R.ready()
      R.ink(bodies); gl.enable(gl.DEPTH_TEST); G.into(T.ghost); gl.clearBufferfv(gl.COLOR, 0, zero); gl.clearBufferfv(gl.DEPTH, 0, [1]); gl.useProgram(P.mesh.p); gl.uniform1f(P.mesh.u.uMir, 1); R.draw(P.mesh, bodies, b => (b.far < 24 || b.person && b.seen && b.far < 42) && !b.high, 2)
      still.touches(touches, nt); still.veil(R.shut)
      G.into(R.main()); R.ready(); still.back(k, mix, R.ghost)
      R.ready(); gl.useProgram(P.mesh.p); gl.uniform1f(P.mesh.u.uMir, 0); R.draw(P.mesh, bodies, seen)
      gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      R.brush()
      gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.cullFace(gl.FRONT); R.draw(P.line, bodies, b => seen(b) && b.far < 34 && (b.person || b.far < 18), 1); gl.disable(gl.CULL_FACE)
      R.faces(face.data, face.n); still.leaves(HUES); rain.draw(scale, skyAt(frame).w, smoke, show); gl.depthMask(true); gl.disable(gl.BLEND)
      R.finish(W, H)
    },
    dispose() { R.dispose(); canvas.width = canvas.height = 0 }
  }
}
