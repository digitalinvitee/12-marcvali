/* Shared motion and WebGL plumbing. Everything here degrades quietly: no WebGL2 means the SVG art stays. */
window.Motion = {
  /* less motion: the wish of the device or of the person (my space); css/app.css follows the same class */
  device: matchMedia('(prefers-reduced-motion: reduce)').matches,
  calm: false,
  settle() { this.calm = this.device || Store.settings().calm; document.documentElement.classList.toggle('calm', this.calm); },
  busy: false,
  T: { press: .15, small: .28, page: .48, scene: 1 },   // seconds; the same lengths as in css/tokens.css

  /* Plays an exit animation once, then navigates. build(tl) fills a GSAP timeline. */
  leave(build, then) {
    if (this.busy) return;
    if (this.calm || !window.gsap || document.hidden) { then(); return; }
    this.busy = true;
    let finished = false;
    const finish = go => { if (finished) return; finished = true; this.busy = false; this.stop = null; tl.kill(); if (go) then(); };
    const tl = gsap.timeline({ onComplete: () => finish(true) });
    this.stop = () => finish(false);
    build(tl);
    // a throttled tab must never trap the user on a half-finished transition
    setTimeout(() => finish(true), tl.duration() * 1000 + 1200);
  },
  /* Called on every change of page: a transition that was cut short ends, and no movement of the old page goes on unseen. */
  cancel() { this.stop?.(); window.gsap?.globalTimeline.clear(); },

  /* Staggered entrance; content is already in place when motion is off. */
  enter(targets, vars = {}) {
    if (this.calm || !window.gsap || document.hidden) return null;
    return gsap.from(targets, { autoAlpha: 0, y: 12, duration: .5, ease: 'power2.out', stagger: .06, clearProps: 'opacity,visibility,transform', ...vars });
  }
};

Motion.settle();

/* One animation frame loop for every live scene. */
window.Loop = (() => {
  const jobs = new Set();
  let last = 0, id = 0;
  const frame = now => {
    const dt = Math.min(.05, (now - last) / 1000 || .016);
    last = now;
    jobs.forEach(job => job(now / 1000, dt));
    id = jobs.size ? requestAnimationFrame(frame) : 0;
  };
  return {
    add(job) {
      jobs.add(job);
      if (!id) { last = performance.now(); id = requestAnimationFrame(frame); }
      return () => jobs.delete(job);
    }
  };
})();

/* The same candle lights every scene, so flame, glow and grapes flicker together. */
window.Candle = {
  level(t) {
    if (Motion.calm) return 1;
    return .94 + .05 * Math.sin(t * 2.3) + .035 * Math.sin(t * 5.7 + 1.3) + .03 * Math.sin(t * 13.1 + Math.sin(t * 3.1) * 2);
  }
};

window.GL = (() => {
  const supported = (() => {
    try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
  })();

  function context(canvas, options) {
    if (!supported) return null;
    return canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance', ...options });
  }

  /* begin() only queues work; finish() may block, so callers poll done() first when they can wait. */
  function begin(gl, vertex, fragment) {
    const compile = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp sampler3D;\n' + source);
      gl.compileShader(s);
      return s;
    };
    const p = gl.createProgram(), shaders = [compile(gl.VERTEX_SHADER, vertex), compile(gl.FRAGMENT_SHADER, fragment)];
    shaders.forEach(s => gl.attachShader(p, s));
    gl.linkProgram(p);
    const ext = gl.getExtension('KHR_parallel_shader_compile');
    return {
      done: () => !ext || gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR),
      finish() {
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(shaders.map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(p));
        const u = {};
        for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
          const name = gl.getActiveUniform(p, i).name.replace('[0]', '');
          u[name] = gl.getUniformLocation(p, name);
        }
        gl.useProgram(p);
        if (u.uNoise) gl.uniform1i(u.uNoise, 7);
        return { p, u };
      }
    };
  }
  const program = (gl, vertex, fragment) => begin(gl, vertex, fragment).finish();

  /* Resolves with finished programs without freezing the page while the driver compiles. */
  async function programs(gl, sources) {
    const jobs = sources.map(([v, f]) => begin(gl, v, f));
    while (!jobs.every(j => j.done())) await new Promise(r => setTimeout(r, 30));
    return jobs.map(j => j.finish());
  }

  /* Tiling 32^3 volume: R is four-octave fbm (period 4), G a single smooth octave (period 8). */
  const SIDE = 32;
  let volume = null;
  function noiseVolume() {
    if (volume) return volume;
    let seed = 90127;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const lattice = size => { const v = Float32Array.from({ length: size ** 3 }, random); return (x, y, z) => v[((z % size) * size + (y % size)) * size + (x % size)]; };
    const octave = size => {
      const at = lattice(size), ease = t => t * t * (3 - 2 * t), step = size / SIDE;
      return (x, y, z) => {
        const fx = x * step, fy = y * step, fz = z * step, i = fx | 0, j = fy | 0, k = fz | 0, u = ease(fx - i), v = ease(fy - j), w = ease(fz - k);
        const row = (jj, kk) => at(i, jj, kk) * (1 - u) + at(i + 1, jj, kk) * u;
        return (row(j, k) * (1 - v) + row(j + 1, k) * v) * (1 - w) + (row(j, k + 1) * (1 - v) + row(j + 1, k + 1) * v) * w;
      };
    };
    const o = [4, 8, 16, 32].map(octave), single = octave(8);
    volume = new Uint8Array(SIDE ** 3 * 4);
    for (let z = 0, n = 0; z < SIDE; z++) for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++, n += 4) {
      volume[n] = 255 * (o[0](x, y, z) * .5 + o[1](x, y, z) * .25 + o[2](x, y, z) * .125 + o[3](x, y, z) * .0625);
      volume[n + 1] = 255 * single(x, y, z);
      volume[n + 3] = 255;
    }
    return volume;
  }
  function bindNoise(gl) {
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, SIDE, SIDE, SIDE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseVolume());
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR));
    gl.activeTexture(gl.TEXTURE0);
  }

  const QUAD = `out vec2 vUv; void main(){ vec2 c = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUv = vec2(c.x, 1.-c.y); gl_Position = vec4(c*2.-1., 0., 1.); }`;

  const NOISE = `
    uniform sampler3D uNoise;
    float noise(vec3 p){ return texture(uNoise, p*.125).g; }
    float fbm(vec3 p){ return texture(uNoise, p*.25).r; }
    vec3 film(vec3 x){ x*=.92; x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return pow(clamp(x,0.,1.), vec3(1./2.2)); }`;

  return { supported, context, program, programs, bindNoise, QUAD, NOISE };
})();
