/* The burgundy tablecloth: a hanging 3D cloth simulation (Verlet) that carries the velvet of the owner's photo (art/velvet.webp).
   The big folds and their light come from the photo, the movement from the simulation.
   One canvas lives through the descent from the window to the space under the table. */
window.Cloth = (() => {
  const NX = 20, NY = 26, MX = 150, MY = 90, MARGIN = .14, DEPTH = .024, PHOTO_EDGE = 97 / 1060; // share of the photo above the point where the hanging cloth starts

  const VERTEX = `
    uniform sampler2D uSim; uniform vec2 uSize; uniform float uLength, uT, uWidth;
    out vec2 vUv; out vec3 vN; out vec3 vP; out float vFold;
    vec4 bs(float t){ float a = 1.-t; return vec4(a*a*a, 3.*t*t*t - 6.*t*t + 4., 3.*a*a*a - 6.*a*a + 4., t*t*t)/6.; }
    vec4 bd(float t){ float a = 1.-t; return vec4(-a*a, 3.*t*t - 4.*t, -3.*a*a + 4.*a, t*t)*.5; }
    // soft waves on top of the photographed folds, so that the hem and the light keep moving
    vec3 fold(vec2 q){
      float fall = smoothstep(0., .34, q.y), amp = uSize.x*${DEPTH}*fall;
      float ph = 6.2832*(4.1*q.x + .24*sin(q.x*7.3 + .8) + (.10*sin(q.y*3.1 + q.x*8.) + .05*sin(q.y*7. - q.x*5.))*fall);
      return vec3(-cos(ph)*amp*.30, 0., (sin(ph) + .30*sin(2.*ph + 1.9 + q.y*2.6))*amp);
    }
    void main(){
      ivec2 cell = ivec2(gl_VertexID % ${MX}, gl_VertexID / ${MX});
      vec2 q = vec2(cell)/vec2(${MX - 1}, ${MY - 1});
      vec2 g = q*vec2(${NX - 1}, ${NY - 1}); ivec2 i = ivec2(min(floor(g), vec2(${NX - 2}, ${NY - 2}))); vec2 f = g - vec2(i);
      vec4 wx = bs(f.x), wy = bs(f.y), dx = bd(f.x), dy = bd(f.y);
      vec3 P = vec3(0), U = vec3(0), V = vec3(0);
      for (int b = 0; b < 4; b++) for (int a = 0; a < 4; a++) {
        ivec2 k = i + ivec2(a-1, b-1), c = clamp(k, ivec2(0), ivec2(${NX - 1}, ${NY - 1}));
        vec3 s = texelFetch(uSim, c, 0).xyz;
        s += vec3(vec2(k - c)*vec2(uWidth/${NX - 1}., uLength/${NY - 1}.), 0.);     // continue the sheet past its border
        P += s*wx[a]*wy[b]; U += s*dx[a]*wy[b]; V += s*wx[a]*dy[b];
      }
      U *= ${NX - 1}.; V *= ${NY - 1}.;
      const float e = .002; vec3 F = fold(q);
      U += (fold(q + vec2(e,0)) - F)/e; V += (fold(q + vec2(0,e)) - F)/e; P += F;
      vec3 N = normalize(cross(U, V)); vN = N.z < 0. ? -N : N; vP = P; vUv = q; vFold = F.z/(uSize.x*${DEPTH});
      vec2 mid = uSize*.5, s = mid + (P.xy - mid)*(1. + P.z/1500.);
      gl_Position = vec4(s.x/uSize.x*2. - 1., 1. - s.y/uSize.y*2., -P.z/4000., 1.);
    }`;

  const VELVET = `
    uniform sampler2D uVelvet;
    vec3 photo(vec3 stored){ return pow(stored, vec3(1.6667)); }   // stored lighter by tools/cut-velvet.html
    float hash(vec2 p){ p = fract(p*vec2(.1031,.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y)*p.x); }
    // the photo has no detail finer than a screen point; the pile is added here
    float pile(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
    vec3 velvet(vec2 uv, vec2 px){ return photo(texture(uVelvet, uv).rgb)*(.72 + .56*pile(px*1.7)); }
    vec4 show(vec3 col, float a){ return vec4(pow(clamp(col, 0., 1.), vec3(1./2.2)), 1.)*a; }`;

  const FRAGMENT = `
    in vec2 vUv; in vec3 vN; in vec3 vP; in float vFold; out vec4 outColor;
    uniform vec2 uSize; uniform float uLength, uWidth, uLight, uRoom; uniform vec3 uLamp; ${VELVET}
    void main(){
      float up = (1. - vUv.y)*uLength;                                    // screen points above the hem
      vec3 cloth = velvet(vec2(vUv.x, mix(${PHOTO_EDGE.toFixed(4)}, 1., vUv.y)), vec2(vUv.x*uWidth, up));
      vec3 N = normalize(vN), L = uLamp - vP; float dist = length(L); L /= dist;
      float lamp = uLight/(1. + dist*dist/90000.), turn = dot(N, L) - L.z;     // brighter where a moving wave turns to the light
      float above = 1.35 + .3*(uLight - 1.), below = .75 + 2.3*lamp;
      vec3 col = cloth*mix(below, above, uRoom)*clamp(1. + turn*1.5, .35, 1.9);
      float front = smoothstep(.004, .045, photo(textureLod(uVelvet, vec2(vUv.x, .95), 4.5).rgb).r);   // folds that stand forward hang lower, the hollows between them higher
      float hem = up - 13.*(1. - front) - 2.*(1. - vFold);
      col += vec3(.044, .0022, .0066)*(.6 + .4*vFold)*(.6 + .8*pile(vec2(vUv.x*uWidth, up)*1.7))*(1. - uRoom)*(.35 + 1.5*lamp);   // the hollows never go black under the table
      col *= mix(1., .55, smoothstep(3.5, 0., abs(hem - 8.)));                 // the seam of the turned hem
      float alpha = smoothstep(0., 1.6, hem);
      outColor = show(col, alpha);
    }`;

  // the laid table above the edge, passing by while the camera is still coming down
  const TOP_VERTEX = `uniform vec2 uSize; uniform float uEdge, uDepth; out vec2 vUv;
    void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); vUv = c; float y = uEdge - uDepth*(1. - c.y) + 1.; gl_Position = vec4(c.x*2. - 1., 1. - y/uSize.y*2., .5, 1.); }`;
  const TOP_FRAGMENT = `in vec2 vUv; out vec4 outColor; uniform float uLight; uniform vec2 uSize; uniform float uEdge, uDepth; ${VELVET}
    void main(){
      vec2 uv = vec2((vUv.x + ${MARGIN})/${1 + 2 * MARGIN}, vUv.y*${PHOTO_EDGE.toFixed(4)});
      outColor = show(photo(texture(uVelvet, uv).rgb)*(1.2 + .3*(uLight - 1.)), smoothstep(0., .5, vUv.y));
    }`;

  let canvas = null, gl = null, cloth = null, top = null, simTex = null, velvet = null, index = null, loading = null, failed = !GL.supported;
  const sim = { pos: new Float32Array(NX * NY * 4), prev: new Float32Array(NX * NY * 4) };
  const state = { edge: 0, lift: 0, W: 390, H: 844, L: 1200, stop: null, lamp: [120, 500, 260], room: 0, wind: 1, pushes: [] };

  function load() {
    return loading ||= (async () => {
      if (failed) return false;
      try {
        canvas = document.createElement('canvas');
        canvas.className = 'cloth-gl'; canvas.setAttribute('aria-hidden', 'true');
        gl = GL.context(canvas, { antialias: true, depth: true });
        gl.bindVertexArray(gl.createVertexArray());
        simTex = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, simTex);
        [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST));
        const photo = await createImageBitmap(await (await fetch('art/velvet.webp')).blob());
        velvet = gl.createTexture();
        gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, velvet);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, photo);
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        const tri = new Uint16Array((MX - 1) * (MY - 1) * 6);
        for (let y = 0, k = 0; y < MY - 1; y++) for (let x = 0; x < MX - 1; x++) { const a = y * MX + x; tri.set([a, a + 1, a + MX, a + 1, a + MX + 1, a + MX], k); k += 6; }
        index = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, tri, gl.STATIC_DRAW);
        index.count = tri.length;
        [cloth, top] = await GL.programs(gl, [[VERTEX, FRAGMENT], [TOP_VERTEX, TOP_FRAGMENT]]);
        canvas.addEventListener('webglcontextlost', () => { failed = true; remove(); });
        return true;
      } catch (err) { console.warn('Cloth unavailable:', err.message); failed = true; return false; }
    })();
  }

  const width = () => state.W * (1 + 2 * MARGIN);
  function reset() {
    for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k += 4) {
      sim.pos.set([-state.W * MARGIN + width() * i / (NX - 1), state.edge + state.L * j / (NY - 1), 0, 1], k);
    }
    sim.prev.set(sim.pos);
  }

  function step(dt, t) {
    const { pos, prev } = sim, sx = width() / (NX - 1), sy = state.L / (NY - 1), h = dt / 2;
    for (let sub = 0; sub < 2; sub++) {
      const drag = Math.exp(-1.5 * h), g = 2500 * h * h;
      for (let j = 1; j < NY; j++) for (let i = 0; i < NX; i++) {
        const k = (j * NX + i) * 4, x = pos[k], y = pos[k + 1], z = pos[k + 2], low = j / NY;
        const gust = Math.sin(t * .8 + i * .33) + Math.sin(t * 1.73 + i * .71 + j * .2) * .6;
        let ax = gust * 34 * low * state.wind + (sx * i - state.W * MARGIN - x) * 14, az = Math.sin(t * 1.1 + i * .5 - j * .24) * 260 * low * state.wind - z * 9;
        for (const p of state.pushes) { const dx = x - p.x, dy = y - p.y, w = Math.exp(-(dx * dx + dy * dy) / 5200); ax += p.vx * w * 9; az += -900 * w; }
        prev[k] = x; prev[k + 1] = y; prev[k + 2] = z;
        pos[k] = x + (x - sim.old[k]) * drag + ax * h * h;
        pos[k + 1] = y + (y - sim.old[k + 1]) * drag + g;
        pos[k + 2] = z + (z - sim.old[k + 2]) * drag + az * h * h;
      }
      sim.old.set(prev);
      for (let i = 0; i < NX; i++) { const k = i * 4; pos[k] = -state.W * MARGIN + sx * i; pos[k + 1] = state.edge; pos[k + 2] = 0; }
      for (let pass = 0; pass < 5; pass++) {
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
          const a = (j * NX + i) * 4;
          if (i < NX - 1) tie(pos, a, a + 4, sx, j === 0);
          if (j < NY - 1) tie(pos, a, a + NX * 4, sy, j === 0);
        }
      }
      // however fast it is pulled, the cloth never opens at the sides of the screen
      for (let j = 1; j < NY; j++) { const k = j * NX * 4, r = k + (NX - 1) * 4; pos[k] = Math.min(pos[k], -state.W * .05); pos[r] = Math.max(pos[r], state.W * 1.05); }
      // velvet does not stretch: keep every point within reach of the table edge
      for (let i = 0; i < NX; i++) for (let j = 1; j < NY; j++) {
        const k = (j * NX + i) * 4, a = i * 4, dx = pos[k] - pos[a], dy = pos[k + 1] - pos[a + 1], dz = pos[k + 2], d = Math.hypot(dx, dy, dz), reach = sy * j * 1.015;
        if (d > reach) { const s = reach / d; pos[k] = pos[a] + dx * s; pos[k + 1] = pos[a + 1] + dy * s; pos[k + 2] = dz * s; }
      }
    }
    state.pushes = state.pushes.filter(p => (p.life -= dt) > 0);
  }
  function tie(p, a, b, rest, pinned) {
    const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.hypot(dx, dy, dz) || 1, m = (d - rest) / d * (pinned ? 1 : .5);
    if (!pinned) { p[a] += dx * m; p[a + 1] += dy * m; p[a + 2] += dz * m; }
    if (!(pinned && b - a === 4)) { p[b] -= dx * m; p[b + 1] -= dy * m; p[b + 2] -= dz * m; }
  }
  sim.old = new Float32Array(NX * NY * 4);

  function draw(t) {
    const { W, H, L, edge } = state, light = Candle.level(t);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const depth = width() * 97 / 740;   // the strip of the photo above the edge, at the scale of the cloth
    if (edge > 0 && edge < H + depth) {
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(top.p); gl.uniform1i(top.u.uVelvet, 4);
      gl.uniform2f(top.u.uSize, W, H); gl.uniform1f(top.u.uEdge, edge); gl.uniform1f(top.u.uDepth, depth); gl.uniform1f(top.u.uLight, light);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.useProgram(cloth.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, NX, NY, 0, gl.RGBA, gl.FLOAT, sim.pos);
    const u = cloth.u;
    gl.uniform1i(u.uSim, 0); gl.uniform1i(u.uVelvet, 4); gl.uniform2f(u.uSize, W, H); gl.uniform1f(u.uLength, L); gl.uniform1f(u.uWidth, width());
    gl.uniform1f(u.uLight, light); gl.uniform1f(u.uRoom, state.room); gl.uniform3f(u.uLamp, ...state.lamp);
    gl.drawElements(gl.TRIANGLES, index.count, gl.UNSIGNED_SHORT, 0);
  }

  function fit(box) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    state.W = box.width; state.H = box.height; state.L = box.height * 1.42;
    canvas.width = Math.round(box.width * dpr); canvas.height = Math.round(box.height * dpr);
  }
  const hemY = (height = state.H) => Math.min(132, height * .152);
  const restEdge = () => hemY() - state.L;

  function run() {
    state.stop?.();
    state.stop = Loop.add((t, dt) => { if (!canvas.isConnected) { remove(); return; } step(Math.max(dt, .008), t); draw(t); });
  }

  /* Covers `box` from below: used while the old screen is still mounted. */
  function begin(box) {
    fit(box);
    Object.assign(canvas.style, { position: 'fixed', left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px', zIndex: 6 });
    document.body.append(canvas);
    state.edge = state.H + 4; state.room = 1; state.lamp = [state.W * .74, state.H * .1, 300]; state.wind = .5;
    reset(); sim.old.set(sim.pos); draw(0); run();
    return state;
  }
  const covered = () => state.H * -.18;   // edge position at which the whole screen is velvet

  /* Hangs as the valance above the under-table scene. */
  function hang(screen, scene, { settled = true, lamp = null } = {}) {
    if (settled) {
      fit(screen.getBoundingClientRect());
      state.edge = restEdge(); state.room = 0; state.wind = 1;
      reset(); sim.old.set(sim.pos);
    }
    Object.assign(canvas.style, { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', zIndex: settled ? 2 : 6 });
    screen.append(canvas);
    const light = () => { const [x, y] = lamp ? lamp() : [state.W * .23, scene.clientHeight * .72]; state.lamp = [x, y, 190]; };
    light();
    if (Motion.calm) { for (let i = 0; i < 40; i++) step(.016, 1); draw(1); }
    else { draw(0); run(); }
    let last = null;
    scene.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (last && y < hemY() + 60) state.pushes = [...state.pushes.slice(-3), { x, y, vx: Math.max(-900, Math.min(900, (x - last) * 60)), life: .12 }];
      last = x;
    });
    new ResizeObserver(() => { if (canvas.parentNode !== screen || window.gsap?.isTweening(state)) return; const b = screen.getBoundingClientRect(); if (Math.abs(b.width - state.W) > 1 || Math.abs(b.height - state.H) > 1) { fit(b); light(); state.edge = restEdge(); reset(); sim.old.set(sim.pos); draw(1); } }).observe(screen);
    return state;
  }

  function remove() { window.gsap?.killTweensOf(state); state.stop?.(); state.stop = null; canvas?.remove(); }

  return { load, ready: () => !failed && !!cloth, active: () => !!state.stop, begin, hang, remove, state, covered, restEdge, hemY, step, draw, settle: () => { canvas.style.zIndex = 2; } };
})();
