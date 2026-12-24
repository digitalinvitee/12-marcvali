/* Layered scenes seen through one perspective camera, plus the living parts: flame, snow and smoke. */
window.Stage = (() => {
  /* host holds .layer elements with data-d, their distance from the camera (the picture plane is 1). */
  function mount(host, { view, align = 'max', fit = null }) {
    const layers = [...host.querySelectorAll('[data-d]')].map(el => ({ el, d: Number(el.dataset.d) }));
    const cam = { x: 0, y: 0, z: 0 }, drift = { x: 0, y: 0, amount: 1 }, aim = { x: 0, y: 0 };
    const placed = [], [vx, vy, vw, vh] = view;
    let scale = 1, unit = 1, left = 0, top = 0, front = 0, box = { width: 1, height: 1 };

    /* front: elements that belong to the foreground, which may be lifted against the view behind it */
    const toCss = (x, y, isFront) => [left + x * scale, top + y * scale + (isFront ? front : 0)];
    function measure() {
      box = { width: host.clientWidth || 1, height: host.clientHeight || 1 };
      if (fit) ({ scale, left, top, front, unit } = fit(box));
      else {
        unit = scale = Math.max(box.width / vw, box.height / vh); left = box.width / 2 - (vx + vw / 2) * scale;
        top = align === 'max' ? box.height - (vy + vh) * scale : box.height / 2 - (vy + vh / 2) * scale;
      }
      for (const { el, x, y, w, h, isFront } of placed) {
        const [l, t] = toCss(x, y, isFront);
        Object.assign(el.style, { left: l + 'px', top: t + 'px', width: w * scale + 'px', height: h * scale + 'px' });
      }
    }
    function apply() {
      const x = (cam.x + drift.x * drift.amount) * unit, y = (cam.y + drift.y * drift.amount) * unit;
      for (const { el, d } of layers) {
        const depth = d - cam.z;
        if (depth <= .04) { el.style.visibility = 'hidden'; continue; }
        el.style.visibility = '';
        el.style.transform = `translate3d(${(-x / depth).toFixed(2)}px,${(-y / depth).toFixed(2)}px,0) scale(${(d / depth).toFixed(4)})`;
      }
    }
    const observer = new ResizeObserver(() => { measure(); apply(); });
    observer.observe(host);
    measure(); apply();

    const point = e => {
      const r = host.getBoundingClientRect();
      aim.x = ((e.clientX - r.left) / r.width - .5) * 22; aim.y = ((e.clientY - r.top) / r.height - .5) * 12;
    };
    const jobs = [];
    if (!Motion.calm) {
      host.addEventListener('pointermove', point);
      const lookX = { v: 0 }, lookY = { v: 0 };
      const stop = Loop.add((t, dt) => {
        if (!host.isConnected) { stop(); observer.disconnect(); return; }
        lookX.v += (aim.x - lookX.v) * Math.min(1, dt * 2.5); lookY.v += (aim.y - lookY.v) * Math.min(1, dt * 2.5);
        drift.x = Math.sin(t * .23) * 7 + lookX.v; drift.y = Math.sin(t * .31 + 1) * 3.5 + lookY.v;
        apply();
        const light = Candle.level(t);
        jobs.forEach(job => job(t, dt, light));
      });
    } else requestAnimationFrame(() => jobs.forEach(job => job(1, 0, 1)));

    return {
      cam, drift, apply, scale: () => scale, unit: () => unit, toCss, box: () => box,
      every: job => jobs.push(job),
      /* Pins an element to a rectangle given in picture units. */
      place(el, x, y, w, h, isFront = false) { placed.push({ el, x, y, w, h, isFront }); measure(); },
      refit() { measure(); apply(); }
    };
  }

  /* ---------- candle flame ---------- */
  const FLAME = `
    in vec2 vUv; out vec4 outColor; uniform float uT, uGrow, uLight; ${GL.NOISE}
    void main(){
      vec2 p = vec2(vUv.x*2. - 1., 1. - vUv.y);          // y up, wick at .18
      float y = (p.y - .17)/(.56*max(uGrow, .02));
      float sway = (noise(vec3(uT*.55, 1.3, 0.)) - .5)*.34*y*y + (noise(vec3(p.y*2.4 - uT*1.7, 4., uT*.3)) - .5)*.13*y;
      float x = (p.x - sway*uGrow)/(.42*sqrt(max(uGrow, .02)));
      float body = clamp(y, 0., 1.);
      float half_ = .60*pow(body, .46)*pow(1. - body, .74)*1.62;
      float inside = half_ - abs(x);
      float edge = smoothstep(-.02, .13, inside) * step(0., y) * step(y, 1.);
      float core = smoothstep(.10, .42, inside) * smoothstep(.0, .22, y) * smoothstep(1., .62, y);
      vec3 col = mix(vec3(1.,.36,.055), vec3(1.,.70,.27), smoothstep(.0,.24, inside));
      col = mix(col, vec3(1.,.965,.80), core);
      col = mix(col, vec3(.16,.26,.95), smoothstep(.17, .0, y)*.75);
      float a = edge*mix(.50, 1., smoothstep(.06,.34, y))*(.72 + .28*core);
      a *= 1. - .55*smoothstep(.10,.0, abs(x))*smoothstep(.22,.05, y);
      vec2 c = vec2(p.x - sway*.5, (p.y - .44)*1.0);
      float halo = exp(-dot(c, c)*5.2)*smoothstep(1., .55, abs(p.x))*smoothstep(1., .72, p.y)*smoothstep(0., .16, p.y);
      vec3 glow = vec3(1.,.54,.20)*halo*.42*uLight*uGrow;
      outColor = vec4(col*a*uLight*1.04 + glow*(1. - a), a);
    }`;
  let wick = null;
  /* Moves the single flame canvas onto a candle and hides the drawn stand-in. */
  function flame(stage, layer, x, y, size = 1, isFront = false) {
    if (!wick) {
      const canvas = document.createElement('canvas'), gl = GL.context(canvas);
      if (!gl) return { grow: 1 };
      canvas.className = 'flame-gl'; canvas.setAttribute('aria-hidden', 'true');
      canvas.width = 240; canvas.height = 300;
      try {
        GL.bindNoise(gl);
        gl.bindVertexArray(gl.createVertexArray());
        wick = { canvas, gl, prog: GL.program(gl, GL.QUAD, FLAME) };
      } catch (err) { console.warn('Flame shader unavailable:', err.message); return { grow: 1 }; }
    }
    const { canvas, gl, prog } = wick, state = { grow: 1 };
    layer.append(canvas); layer.classList.add('lit');
    stage.place(canvas, x - 40 * size, y - 83 * size, 80 * size, 100 * size, isFront);
    const draw = (t, dt, light) => {
      if (!layer.contains(canvas)) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog.p);
      gl.uniform1f(prog.u.uT, t); gl.uniform1f(prog.u.uGrow, state.grow); gl.uniform1f(prog.u.uLight, light);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    stage.every(draw); draw(1, 0, 1);
    return state;
  }

  /* ---------- snow at three depths ----------
     panes: outlines (picture units) through which the snow is seen; after(ctx, t) may add more light on top */
  function snow(stage, canvas, { panes = [], after = null } = {}) {
    const ctx = canvas.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    const soft = document.createElement('canvas'); soft.width = soft.height = 64;
    const s = soft.getContext('2d'), g = s.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    s.fillStyle = g; s.fillRect(0, 0, 64, 64);
    const flakes = Array.from({ length: 170 }, (_, i) => {
      const depth = i % 10 === 0 ? 1 : i % 3 === 0 ? .55 : .25;
      return { x: Math.random(), y: Math.random(), depth, r: (.8 + Math.random() * .8) * (1 + depth * 2.6), phase: Math.random() * 6.3, a: .35 + Math.random() * .5 };
    });
    let W = 0, H = 0;
    const fit = () => { W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; };
    new ResizeObserver(fit).observe(canvas);
    fit();
    stage.every((t, dt) => {
      if (!W) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      if (panes.length) { ctx.beginPath(); for (const pane of panes) { pane.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](...stage.toCss(x, y))); ctx.closePath(); } ctx.clip(); }
      const gust = Math.sin(t * .21) * .5 + Math.sin(t * .53 + 2) * .3;
      for (const f of flakes) {
        f.y += dt * (.030 + f.depth * .075); f.x += dt * (gust * (.010 + f.depth * .032) + Math.sin(t * .9 + f.phase) * .007);
        if (f.y > 1.04) { f.y = -.04; f.x = Math.random(); }
        f.x = (f.x + 1.05) % 1.05;
        ctx.globalAlpha = f.a * (f.depth === 1 ? .55 : 1);
        const d = f.r * 2;
        ctx.drawImage(soft, f.x * W * 1.05 - W * .025 - d / 2, f.y * H - d / 2, d, d);
      }
      ctx.globalAlpha = 1; after?.(ctx, t);
      ctx.restore();
    });
  }

  return { mount, flame, snow };
})();

/* Gold dust thrown once from a point, then gone. */
window.Dust = {
  burst(host, { x, y, count = 60, reach = 150, life = 2.2, rise = 40 } = {}) {
    if (Motion.calm) return;
    const canvas = document.createElement('canvas'), dpr = Math.min(devicePixelRatio || 1, 2), W = host.clientWidth, H = host.clientHeight;
    canvas.className = 'dust'; canvas.setAttribute('aria-hidden', 'true');
    canvas.width = W * dpr; canvas.height = H * dpr;
    host.append(canvas);
    const ctx = canvas.getContext('2d');
    const grains = Array.from({ length: count }, () => {
      const a = Math.random() * 6.283, v = reach * (.25 + Math.random() * .95);
      return { x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 28, vx: Math.cos(a) * v, vy: Math.sin(a) * v - rise, r: .7 + Math.random() * 1.7, wait: Math.random() * .35, life: life * (.45 + Math.random() * .55), spin: 3 + Math.random() * 9, p: Math.random() * 6 };
    });
    let age = 0;
    const stop = Loop.add((t, dt) => {
      age += dt;
      if (age > life + .4 || !canvas.isConnected) { stop(); canvas.remove(); return; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const g of grains) {
        const k = (age - g.wait) / g.life;
        if (k <= 0 || k >= 1) continue;
        g.vx *= 1 - 2.1 * dt; g.vy = g.vy * (1 - 2.1 * dt) + 26 * dt;
        g.x += g.vx * dt + Math.sin(t * 2 + g.p) * 8 * dt; g.y += g.vy * dt;
        const glint = .45 + .55 * Math.abs(Math.sin(t * g.spin + g.p)), a = Math.sin(Math.PI * Math.sqrt(k)) * glint;
        ctx.globalAlpha = a * .28; ctx.fillStyle = '#E0A552'; ctx.beginPath(); ctx.arc(g.x, g.y, g.r * 3.4, 0, 6.3); ctx.fill();
        ctx.globalAlpha = a; ctx.fillStyle = '#FFE9B8'; ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, 6.3); ctx.fill();
      }
    });
  }
};
