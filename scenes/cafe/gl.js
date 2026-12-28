// A thin layer over WebGL 2: programs, textures, targets, and many bodies in one call.
export function graphics(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false })
  if (!gl) throw new Error('This painting needs WebGL 2')
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear')
  const multi = gl.getExtension('WEBGL_multi_draw'), par = gl.getExtension('KHR_parallel_shader_compile'), junk = []
  const keep = (kind, o) => { junk.push([kind, o]); return o }
  const build = (vs, fs) => { const p = keep('Program', gl.createProgram()), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); return x }); gl.linkProgram(p); return { p, sh } }
  function programs(list, units) { // compile all together, then check
    const made = Object.entries(list).map(([k, s]) => [k, build(s.vs(!!multi), s.fs(!!multi))]), out = {}
    return async () => {
      for (const [k, { p, sh }] of made) {
        if (par) while (!gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 4))
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(k + ': ' + (sh.map(x => gl.getShaderInfoLog(x)).join('\n') || gl.getProgramInfoLog(p)))
        const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); gl.useProgram(p)
        for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), name = a.name.replace('[0]', ''), l = gl.getUniformLocation(p, a.name); if (!l) continue; u[name] = l; if (units[name] !== undefined) gl.uniform1i(l, units[name]) }
        const b = gl.getUniformBlockIndex(p, 'Fr'); if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, b, 0)
        sh.forEach(x => gl.deleteShader(x)); out[k] = { p, u }
      }
      return out
    }
  }
  function texture(w, h, inner, format, type, data = null, o = {}) {
    const t = keep('Texture', gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t)
    if (data && !(ArrayBuffer.isView(data))) gl.texImage2D(gl.TEXTURE_2D, 0, inner, format, type, data); else if (o.mips) { gl.texStorage2D(gl.TEXTURE_2D, o.mips, inner, w, h); if (data) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, format, type, data) } else gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, data)
    const f = o.linear ? gl.LINEAR : gl.NEAREST, wr = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mips ? gl.LINEAR_MIPMAP_LINEAR : f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr)
    if (o.compare) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL) }
    return { t, w, h }
  }
  function target(colours, depth) {
    const f = keep('Framebuffer', gl.createFramebuffer()); gl.bindFramebuffer(gl.FRAMEBUFFER, f); colours.forEach((c, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, c.t, 0))
    if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth.t, 0); gl.drawBuffers(colours.length ? colours.map((_, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE])
    const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (s !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Framebuffer ' + s); const q = colours[0] || depth; return { f, w: q.w, h: q.h }
  }
  const depthTex = (w, h, o = {}) => texture(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null, { linear: !!o.compare, ...o })
  const buffer = (kind, data, use = gl.STATIC_DRAW) => { const b = keep('Buffer', gl.createBuffer()); gl.bindBuffer(kind, b); gl.bufferData(kind, data, use); return b }
  const drop = o => { for (const x of o) { const i = junk.findIndex(j => j[1] === x); if (i >= 0) { gl['delete' + junk[i][0]](x); junk.splice(i, 1) } } }
  const into = (t, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, w ?? t.w, h ?? t.h) }
  const bind = (unit, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex.t) }
  // One call per kind of drawing: counts and offsets for every row of the object table.
  const N = 1024, cnt = new Int32Array(N), off = new Int32Array(N), ins = new Int32Array(N)
  return { gl, multi, programs, texture, target, depthTex, buffer, drop, keep, into, bind, cnt, off, ins,
    bodies(prog, n) { if (multi) multi.multiDrawElementsWEBGL(gl.TRIANGLES, cnt, 0, gl.UNSIGNED_INT, off, 0, n); else for (let i = 0; i < n; i++) if (cnt[i]) { gl.uniform1i(prog.u.uDraw, i); gl.drawElements(gl.TRIANGLES, cnt[i], gl.UNSIGNED_INT, off[i]) } },
    dispose() { for (const [k, x] of junk) gl['delete' + k](x); junk.length = 0; gl.getExtension('WEBGL_lose_context')?.loseContext() } }
}
