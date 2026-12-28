// The few WebGL 2 chores: programs, textures and canvases on the graphics card. free() lets go of all of it.
export function kit(gl) {
  const made = [], keep = (kind, thing) => { made.push([kind, thing]); return thing }
  function program(vs, fs) {
    const p = keep('Program', gl.createProgram())
    for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s) }
    return p
  }
  // Compiling runs in parallel; asking for the result is what waits, so ask once everything has been handed over.
  function finish(p) {
    gl.linkProgram(p)
    return () => {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s) ?? '').join('\n'))
      const set = {}, units = {}; let unit = 0
      for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
        const u = gl.getActiveUniform(p, i), name = u.name.replace('[0]', ''), at = gl.getUniformLocation(p, u.name)
        if (u.type === gl.SAMPLER_2D || u.type === gl.SAMPLER_2D_ARRAY) { units[name] = [unit, u.type === gl.SAMPLER_2D ? gl.TEXTURE_2D : gl.TEXTURE_2D_ARRAY]; gl.useProgram(p); gl.uniform1i(at, unit++) }
        else set[name] = { [gl.FLOAT]: v => gl.uniform1fv(at, v.length === undefined ? [v] : v), [gl.FLOAT_VEC2]: v => gl.uniform2fv(at, v), [gl.FLOAT_VEC3]: v => gl.uniform3fv(at, v), [gl.FLOAT_VEC4]: v => gl.uniform4fv(at, v), [gl.INT]: v => gl.uniform1i(at, v) }[u.type]
      }
      return values => {
        gl.useProgram(p)
        for (const name in units) if (values[name]) { const [n, target] = units[name]; gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(target, values[name].tex ?? values[name]) }
        for (const name in set) if (values[name] !== undefined) set[name](values[name])
      }
    }
  }
  function texture(target = gl.TEXTURE_2D, min = gl.LINEAR, mag = min === gl.NEAREST ? gl.NEAREST : gl.LINEAR, wrap = gl.CLAMP_TO_EDGE) {
    const t = keep('Texture', gl.createTexture()); gl.bindTexture(target, t)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(target, k, v)
    return t
  }
  const fbo = () => keep('Framebuffer', gl.createFramebuffer())
  // something to draw on: one or two pictures of the same size, or with samples a smooth-edged one to be resolved
  function sheet(w, h, { count = 1, mips = false, samples = 0 } = {}) {
    const f = fbo(); gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    if (samples) { const r = keep('Renderbuffer', gl.createRenderbuffer()); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r); return { f, w, h, owns: [['Framebuffer', f], ['Renderbuffer', r]] } }
    const texs = Array.from({ length: count }, (_, i) => { const t = texture(gl.TEXTURE_2D, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR); gl.texStorage2D(gl.TEXTURE_2D, mips ? 4 : 1, gl.RGBA8, w, h); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); return t })
    gl.drawBuffers(texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i))
    return { f, w, h, tex: texs[0], texs, owns: [['Framebuffer', f], ...texs.map(t => ['Texture', t])] }
  }
  const drop = list => { for (const [kind, thing] of list) { gl['delete' + kind](thing); const i = made.findIndex(m => m[1] === thing); if (i >= 0) made.splice(i, 1) } }
  return { program, finish, texture, fbo, sheet, keep, drop, free: () => drop([...made]) }
}
