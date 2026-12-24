/* The berries of the owner's photo (art/grapes.webp, nine portraits) as bodies that can move: candlelight breathes on them,
   they shade their neighbours and glow from inside. A kept wish turns its berry into antique gold, a fulfilled one becomes clear as golden crystal. */
window.Grapes3D = (() => {
  const MAX = 12, BLEED = 26;
  /* how far the gold has closed over the skin: a draft has only the first grains of it around the stem. Shine then clears the gold to crystal. */
  const LEVEL = { empty: 0, draft: .34, saved: 1, sealed: 1, done: 1 };

  const UNIFORMS = `
    uniform vec4 uView; uniform float uPx, uLight, uShadow, uReach, uTime; uniform vec2 uBand; uniform int uCount; uniform int uOrder[${MAX}]; uniform vec3 uKey;
    uniform vec4 uPos[${MAX}];  // x, y, z, scale
    uniform vec4 uDim[${MAX}];  // rx, ry, tilt, seed
    uniform vec4 uMat[${MAX}];  // gold level, gold front glow, inner glow, direction of the stem
    uniform vec4 uTile[${MAX}]; // place of the portrait in the picture, shine, the light that wanders over the berry whose turn it is`;

  // one quad per berry, drawn back to front
  const VERTEX = UNIFORMS + `
    out vec2 vP; flat out int vI;
    void main(){
      int i = uOrder[gl_InstanceID]; vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1)*2. - 1.;
      vP = uPos[i].xy + c*(max(uDim[i].x, uDim[i].y)*uPos[i].w*uReach + 2.*uPx); vI = i;
      vec2 q = (vP - uView.xy)/uView.zw*2. - 1.; gl_Position = vec4(q.x, -q.y, 0., 1.);
    }`;

  const LOCAL = `
    in vec2 vP; flat in int vI; out vec4 outColor;
    ${GL.NOISE}

    vec2 toLocal(int i, vec2 p){
      vec2 d = p - uPos[i].xy; float c = cos(uDim[i].z), s = sin(uDim[i].z);
      return vec2(c*d.x + s*d.y, -s*d.x + c*d.y) / max(uPos[i].w, .001) / uDim[i].xy;
    }`;

  const BACKDROP = UNIFORMS + LOCAL + `
    void main(){
      float r = length(toLocal(vI, vP));
      float halo = (uMat[vI].z*exp(-max(0., r - 1.)*4.6) + uMat[vI].y*exp(-max(0., r - 1.)*3.2)) * smoothstep(2.3, 1.5, r) * uPos[vI].w;
      float ground = smoothstep(1.32, .74, length(toLocal(vI, vP - vec2(5.,10.))));
      outColor = vec4(vec3(.27,.125,.045)*halo, ground*uShadow);   // premultiplied: colour without alpha adds light
    }`;

  const BODY = UNIFORMS + LOCAL + `
    uniform sampler2D uBerries;

    vec3 portrait(int i, vec2 e, float blur){ return texture(uBerries, (uTile[i].xy + .5 + e*(.5/1.1))/3., blur).rgb; }

    // what the gold sees: a dark burgundy room, one flame high on the left, its echo on a table edge low on the right
    vec3 room(vec3 R, float soft){
      vec3 c = mix(vec3(.018,.008,.007), vec3(.30,.125,.055), smoothstep(-.15, 1., R.y));                         // dark above, the lit carpet below
      float key = max(dot(R, normalize(vec3(-.46,-.58,.67))), 0.);
      c += vec3(1.,.80,.50)*(pow(key, mix(46., 9., soft))*mix(3.4, 1.35, soft) + pow(key, 3.2)*.30)*uLight;        // the flame and the wall it lights
      c += vec3(1.,.55,.24)*smoothstep(.62, .93, R.x)*smoothstep(-.75, .1, R.y)*.42*uLight;                         // its echo on the right
      return c + vec3(.9,.42,.17)*pow(max(dot(R, normalize(vec3(.30,.80,.45))), 0.), 9.)*.55*uLight;
    }

    // Clear golden crystal: the flame enters at the upper left, the glass is deep there, and the light gathers at the lower right where it leaves.
    vec3 crystal(vec3 N, vec2 w, vec3 v, float spin, float dusk){
      vec2 aim = vec2(.30,.38); float r = length(w), pool = exp(-dot(w - aim, w - aim)*2.9), core = exp(-dot(w - aim, w - aim)*13.);
      vec3 c = mix(vec3(.105,.030,.004), vec3(.52,.215,.035), pool*.75 + .25*smoothstep(-1., .9, w.y + w.x*.6)) + vec3(.95,.60,.20)*core*.75*uLight + vec3(.62,.30,.06)*pool*.42*uLight;
      for (int k = 0; k < 3; k++) {                                                                 // a few clear planes deep inside, each a little lighter on one side
        float t = spin*(1.3 + float(k)) + float(k)*2.1; vec2 d = vec2(cos(t), sin(t));
        float s = dot(w + .10*v.xy*v.z, d) - (.16*float(k) - .14);
        c *= 1. + .20*smoothstep(-.012, .012, s)*smoothstep(.62, .0, s)*(1. - smoothstep(.55, .95, r));
      }
      c *= 1. - .55*smoothstep(.60, .93, r)*(1. - .75*pool);                                         // the wall of the glass is darker,
      c += vec3(1.,.66,.28)*smoothstep(.915, .99, r)*(.03 + .52*smoothstep(-.1, .95, dot(w, normalize(aim))))*uLight;   // its very edge lit
      vec3 S = vec3(2.*N.z*N.x, 2.*N.z*N.y, 2.*N.z*N.z - 1.); float key = max(dot(S, normalize(vec3(-.46,-.58,.67))), 0.);
      c += vec3(1.,.90,.70)*(pow(key, 150.)*2.6 + pow(key, 14.)*.16)*uLight + room(S, .1)*(.04 + .30*pow(1. - N.z, 4.));
      return c*mix(.55, 1., dusk);
    }

    vec3 shade(int i, vec2 p, vec2 e, float r){
      vec4 dim = uDim[i], mat = uMat[i];
      float h = sqrt(max(0., 1. - r*r)), ct = cos(dim.z), st = sin(dim.z);
      vec3 nl = normalize(vec3(e.x/dim.x, e.y/dim.y, h/dim.x));
      vec3 N = vec3(ct*nl.x - st*nl.y, st*nl.x + ct*nl.y, nl.z);
      vec3 P = vec3(p, uPos[i].z + h*dim.x*uPos[i].w);

      // neighbours: contact and soft shadow
      vec3 toKey = uKey - P, L = normalize(toKey);
      float ao = 1., shadow = 1.;
      for (int j = 0; j < uCount; j++) {
        if (j == i || uPos[j].w < .02) continue;
        float R = .5*(uDim[j].x + uDim[j].y)*uPos[j].w;
        vec3 oc = uPos[j].xyz - P; float d = length(oc);
        ao *= 1. - .82*clamp(dot(N, oc/d) + .15, 0., 1.) * min(1., R*R/(d*d));
        float b = dot(oc, L);
        if (b > 0.) shadow *= mix(1., smoothstep(R*.62, R*1.22, sqrt(max(0., d*d - b*b))), smoothstep(0., R*.7, b));
      }

      // the photo, breathing with the flame
      vec3 photo = portrait(i, e, -.35);
      float dusk = mix(.5, 1., ao) * mix(.68, 1., shadow);
      vec3 color = photo * 1.12 * (1. + .9*(uLight - .94)) * mix(vec3(.62,.42,.42), vec3(1.), dusk);

      // light inside the flesh
      vec3 flesh = portrait(i, e, 3.6);
      float core = exp(-pow(length(e - vec2(.06,.16)) * 1.25, 2.)), rim = pow(1. - h, 2.2);
      float pale = smoothstep(.10, .42, flesh.g);                    // a green one lights up as a green one, it must never look golden before its wish
      color += ((color*(1.5*core + .7) + flesh*core*.5)*mix(1., .30, pale) + (vec3(.50,.20,.05)*core*.4 + vec3(.9,.46,.16)*rim*.5)*mix(1., .16, pale)) * mat.z * .85;

      // gold leaf closes from the stem side: single grains first, a full skin of metal behind them
      vec3 q = vec3(e, h) + dim.w*17.3;
      vec2 w = vec2(ct*e.x - st*e.y, st*e.x + ct*e.y);
      float along = dot(w, vec2(-sin(mat.w), cos(mat.w)))*.5 + .5, field = along + (fbm(q*2.7) - .5)*.26;
      float T = mat.x*1.5 - .2, grain = .5*noise(q*23.) + .5*noise(q*47. + 5.);
      float gold = smoothstep(-.05, .05, clamp((T - field)*2.6 + .28, 0., 1.3) - mix(.22, 1.02, smoothstep(.25, .75, grain)));
      gold = max(gold, smoothstep(.3, .9, uTile[i].z));
      if (gold > 0.) {
        float shine = uTile[i].z, k = .10;
        // beaten by hand: shallow facets and fine wear
        vec3 g = q*5.2; float a = fbm(g), b = noise(q*9.);
        vec3 bump = vec3(fbm(g + vec3(k,0,0)) - a, fbm(g + vec3(0,k,0)) - a, 0.)/k*.085 + vec3(noise(q*9. + vec3(.5,0,0)) - b, noise(q*9. + vec3(0,.5,0)) - b, 0.)*.13;
        vec3 G = normalize(N - bump*mix(1., .22, shine));
        vec3 S = vec3(2.*G.z*G.x, 2.*G.z*G.y, 2.*G.z*G.z - 1.);
        float old = smoothstep(.46, .74, fbm(q*3.1 + 2.))*(1. - .8*shine);               // darker patina in the hollows
        vec3 f0 = mix(mix(vec3(1.,.69,.29), vec3(1.,.775,.415), shine), vec3(.74,.40,.14), old);
        float wrap = clamp((dot(N, L) + .30)/1.30, 0., 1.), edge = pow(1. - N.z, 3.);
        vec3 leaf = f0*(room(S, mix(.66, .30, shine))*1.25 + vec3(1.,.74,.44)*.13*wrap*uLight);
        leaf += f0*vec3(1.,.66,.40)*edge*.16;
        leaf *= mix(.30, 1., dusk)*(.9 + .2*a);
        leaf += f0*mat.z*.20;
        vec3 metal = film(leaf*1.3);
        if (shine > 0.) metal = mix(metal, film(crystal(N, w, vec3(e, h), dim.w*6.3, dusk)*1.35 + vec3(.9,.5,.16)*mat.z*.5*(1.2 - r)), shine);
        color = mix(color, metal, gold);
      }
      color += vec3(1.,.62,.26) * exp(-abs(field - T)*13.) * mat.y;

      // a soft light wandering over the skin of the berry whose turn it is; a warm wave passing through the whole bunch
      vec2 at = w - vec2(sin(uTime*.62)*.52, -.12 + sin(uTime*.43 + 1.)*.38);
      color += (color*.95 + flesh*.22) * exp(-dot(at, at)*3.6) * uTile[i].w * mix(1., .6, pale);
      float wave = (dot(p, vec2(.42,.91)) - uBand.x)/52.;
      color += (color*.75 + vec3(.20,.10,.035)) * exp(-wave*wave) * uBand.y;
      return color;
    }

    void main(){
      vec2 e = toLocal(vI, vP); float r = length(e);
      float cover = clamp((1. - r)*uDim[vI].x*uPos[vI].w/uPx + .5, 0., 1.);
      if (cover <= 0. || uPos[vI].w < .01) discard;
      outColor = vec4(min(shade(vI, vP, e, min(r, 1.)), 1.), 1.)*cover;
    }`;

  let canvas = null, gl = null, body = null, backdrop = null, live = null, failed = !GL.supported, loading = null, photographed = false;

  async function picture() {
    const photo = await createImageBitmap(await (await fetch('art/grapes.webp')).blob());
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, photo); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.useProgram(body.p); gl.uniform1i(body.u.uBerries, 3); gl.activeTexture(gl.TEXTURE0);
    photographed = true;
  }

  /* Compiles in the background from app start; resolves true when berries can be drawn. */
  function load() {
    return loading ||= (async () => {
      if (failed) return false;
      try {
        canvas = document.createElement('canvas');
        canvas.className = 'grape-gl';
        canvas.setAttribute('aria-hidden', 'true');
        gl = GL.context(canvas);
        GL.bindNoise(gl);
        gl.bindVertexArray(gl.createVertexArray());
        canvas.addEventListener('webglcontextlost', () => { failed = true; live?.stop(); document.querySelectorAll('.cluster3d.gl').forEach(el => el.classList.remove('gl')); });
        [body, backdrop] = await GL.programs(gl, [[VERTEX, BODY], [VERTEX, BACKDROP]]);
        await picture();
        return !failed;
      } catch (err) { console.warn('3D grapes unavailable:', err.message); failed = true; return false; }
    })();
  }
  const ready = () => !failed && photographed;

  const CLUSTER_VIEW = [18, 0, 324, 428];
  const KEY = [40, -60, 260];   // where the light comes from on the photo
  const berry = ([x, y, tilt, rx, ry, z, tile], i) => ({ x, y, z, tilt: tilt * Math.PI / 180, rx, ry, tile, seed: (i * .618 + .13) % 1, stem: ((i * 5) % 7 - 3) * .09 });
  const clusterBerries = () => Art.SPOTS.map(berry);

  function draw(state, t) {
    const { berries, view, shadow } = state, n = berries.length;
    const pos = new Float32Array(MAX * 4), dim = new Float32Array(MAX * 4), mat = new Float32Array(MAX * 4), tile = new Float32Array(MAX * 4);
    berries.forEach((b, i) => {
      pos.set([b.x + b.ox, b.y + b.oy, b.z, b.scale], i * 4);
      dim.set([b.rx, b.ry, b.tilt + b.ox * .012, b.seed], i * 4);
      mat.set([b.gold, b.front, b.glow + b.hover * .24, b.stem], i * 4);
      tile.set([b.tile % 3, Math.floor(b.tile / 3), b.shine, b.wake], i * 4);
    });
    const order = berries.map((_, i) => i).sort((a, b) => berries[a].z - berries[b].z);
    const [x, y, w, h] = view, m = state.bleed;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const [prog, reach] of [[backdrop, 2.4], [body, 1.06]]) {
      const u = prog.u;
      gl.useProgram(prog.p);
      gl.uniform4f(u.uView, x - m, y - m, w + 2 * m, h + 2 * m);
      gl.uniform1f(u.uPx, (w + 2 * m) / canvas.width);
      gl.uniform1f(u.uReach, reach);
      gl.uniform1f(u.uLight, Candle.level(t) * state.light);
      gl.uniform1f(u.uShadow, shadow);
      gl.uniform1f(u.uTime, t % 1000);
      gl.uniform2f(u.uBand, state.band.at, state.band.power);
      gl.uniform1i(u.uCount, n);
      gl.uniform1iv(u.uOrder, order);
      gl.uniform3fv(u.uKey, state.key);
      gl.uniform4fv(u.uPos, pos); gl.uniform4fv(u.uDim, dim); gl.uniform4fv(u.uMat, mat); if (u.uTile) gl.uniform4fv(u.uTile, tile);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    }
  }

  function size(state, box) {
    const m = state.bleed, [, , w, h] = state.view;
    const cssW = box.width * (w + 2 * m) / w, cssH = box.height * (h + 2 * m) / h;
    canvas.width = Math.max(2, Math.round(cssW * state.density));
    canvas.height = Math.max(2, Math.round(cssH * state.density));
    Object.assign(canvas.style, {
      left: -m / w * 100 + '%', top: -m / h * 100 + '%', width: (w + 2 * m) / w * 100 + '%', height: (h + 2 * m) / h * 100 + '%'
    });
  }

  /* host: positioned element with the aspect ratio of view. Returns a controller or null. */
  function mount(host, options = {}) {
    if (!ready()) return null;
    live?.stop();
    const state = {
      berries: (options.berries || clusterBerries()).map(b => ({ ox: 0, oy: 0, vx: 0, vy: 0, scale: 1, gold: 0, shine: 0, front: 0, glow: 0, wake: 0, hover: 0, hoverTo: 0, ...b })),
      band: { at: 0, power: 0 },
      view: options.view || CLUSTER_VIEW, bleed: options.bleed ?? BLEED,
      key: options.key || KEY, light: options.light ?? 1, shadow: options.shadow ?? 0,
      density: Math.min(window.devicePixelRatio || 1, 2), sway: options.sway ?? 0, until: 0
    };
    host.append(canvas);
    host.classList.add('gl');
    size(state, { width: host.offsetWidth, height: host.offsetHeight });
    const parts = options.parts || [];
    let slow = 0, frames = 0, odd = false, removeJob = null, observer = null;

    const step = (t, dt) => {
      if (!canvas.isConnected || !host.contains(canvas)) { api.stop(); return; }
      let moving = 0;
      state.berries.forEach((b, i) => {
        // a breath of air reaches a random berry now and then
        if (Math.random() < dt * .05) b.vx += (Math.random() - .5) * 26;
        b.vx += (-90 * b.ox - 7 * b.vx) * dt; b.vy += (-110 * b.oy - 8 * b.vy) * dt;
        b.ox += b.vx * dt; b.oy += b.vy * dt;
        b.hover += (b.hoverTo - b.hover) * Math.min(1, dt * 9);
        moving = Math.max(moving, Math.abs(b.vx) / 30, Math.abs(b.vy) / 30, Math.abs(b.hoverTo - b.hover) * 5);
        if (parts[i]) parts[i].setAttribute('transform', `translate(${(b.x + b.ox).toFixed(2)} ${(b.y + b.oy).toFixed(2)}) scale(${Math.max(.001, b.scale).toFixed(3)})`);
      });
      if (state.sway) host.style.transform = `rotate(${(state.sway * (Math.sin(t * .62) + .5 * Math.sin(t * 1.07 + 1))).toFixed(3)}deg)`;
      // lower the resolution once if the device cannot keep up
      if (++frames > 20 && dt > .030) slow++;
      if (slow > 25 && state.density > 1) { state.density = Math.max(1, state.density * .7); slow = 0; frames = 0; size(state, { width: host.offsetWidth, height: host.offsetHeight }); }
      // at rest only the candle flickers, and half the frames are enough for that
      odd = !odd;
      if (odd && moving < 1 && !window.gsap?.isTweening(state.berries)) return;
      draw(state, t);
    };

    const api = {
      berries: state.berries, state,
      nudge(i, force = 1) {
        const from = state.berries[i];
        state.berries.forEach((b, j) => {
          const dx = b.x - from.x, dy = b.y - from.y, d = Math.hypot(dx, dy);
          if (j === i) { b.vy -= 70 * force; return; }
          if (d < 130) { b.vx += dx / d * 95 * force * (1 - d / 130); b.vy += dy / d * 95 * force * (1 - d / 130); }
        });
      },
      hover(i, on) { state.berries[i].hoverTo = on ? 1 : 0; },
      redraw() { draw(state, 1); },
      stop() { removeJob?.(); removeJob = null; observer?.disconnect(); if (live === api) live = null; }
    };
    live = api;
    observer = new ResizeObserver(() => { const box = { width: host.offsetWidth, height: host.offsetHeight }; if (box.width) { size(state, box); draw(state, 1); } });
    observer.observe(host);
    if (options.still || Motion.calm) draw(state, 1);
    else removeJob = Loop.add(step);
    return api;
  }

  /* Renders a cluster at an exact pixel width for story cards and wallpapers. */
  function snapshot(width, level = LEVEL.sealed) {
    if (!ready()) return null;
    const previous = live, keep = [canvas.width, canvas.height];
    const state = { berries: clusterBerries().map(b => ({ ...b, ox: 0, oy: 0, scale: 1, gold: level, shine: 0, front: 0, glow: .12, wake: 0, hover: 0 })), band: { at: 0, power: 0 }, view: CLUSTER_VIEW, bleed: 0, key: KEY, light: .98, shadow: 0 };
    canvas.width = width; canvas.height = Math.round(width * 428 / 324);
    draw(state, 1);
    const copy = document.createElement('canvas');
    copy.width = canvas.width; copy.height = canvas.height;
    copy.getContext('2d').drawImage(canvas, 0, 0);
    [canvas.width, canvas.height] = keep;
    previous?.redraw();
    return copy;
  }

  return { load, ready, mount, snapshot, berry, LEVEL };
})();

/* The full bunch: branch and leaves behind, the berries, one leaf in front, and an accessible control for every grape. */
window.Cluster = {
  html(states, opts = {}) {
    return `<div class="cluster3d ${opts.cls || ''}"><img class="vine" src="art/vine-back.webp" alt="" draggable="false">${Art.grapeCluster(states, opts)}</div>`;
  },

  /* then(api) runs at once when the renderer is warm, or later if this bunch is still on screen. */
  mount(root, states, opts = {}, then = () => {}) {
    const host = root.querySelector('.cluster3d');
    if (!host) return;
    const start = () => {
      if (!host.isConnected) return;
      const api = Grapes3D.mount(host, { parts: [...host.querySelectorAll('.grape')], sway: opts.still ? 0 : .32, ...opts });
      if (!api) return;
      Object.assign(api, { host, vine: [host.querySelector('.vine'), host.querySelector('.leaf-front')] });
      api.berries.forEach((b, i) => { b.gold = opts.level ?? Grapes3D.LEVEL[states[i] === 'saved' && Store.isSealed() ? 'sealed' : states[i]]; b.shine = states[i] === 'done' ? 1 : 0; });
      if (opts.still || Motion.calm) api.redraw();
      then(api);
    };
    if (Grapes3D.ready()) start(); else Grapes3D.load().then(ok => ok && start());
  },

  /* touch, mouse and keyboard for a bunch whose grapes can be opened. over(i, on): a finger or the focus is on a grape */
  wire(root, open, over = () => {}) {
    root.querySelectorAll('.grape').forEach(g => {
      const i = Number(g.dataset.month);
      g.addEventListener('click', () => open(i));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } });
      ['pointerenter', 'focus'].forEach(type => g.addEventListener(type, () => over(i, true)));
      ['pointerleave', 'blur'].forEach(type => g.addEventListener(type, () => over(i, false)));
    });
  },

  /* First meeting: the vine grows in, then the berries swell one after another. */
  arrive(bunch) {
    if (Motion.calm || !window.gsap || document.hidden) return;
    gsap.timeline()
      .from(bunch.vine, { opacity: 0, duration: 1.3, ease: 'power1.inOut' }, 0)
      .fromTo(bunch.berries, { scale: 0 }, { scale: 1, duration: .95, ease: 'back.out(1.6)', stagger: .075 }, .4);
  },

  /* Gold runs over chosen berries up to a level, with a lit edge. */
  gild(berries, level, { duration = 1.4, stagger = .09, delay = 0, edge = 1 } = {}) {
    if (Motion.calm || !window.gsap || document.hidden) { berries.forEach(b => { b.gold = level; }); return null; }
    return gsap.timeline({ delay })
      .to(berries, { gold: level, duration, ease: 'power2.inOut', stagger }, 0)
      .to(berries, { front: edge, duration: duration * .35, ease: 'power2.out', stagger }, 0)
      .to(berries, { front: 0, duration: duration * .7, ease: 'power2.in', stagger }, duration * .5);
  },

  /* A warm light passes once through the whole bunch, from the branch to the last berry. */
  sweep(bunch, delay = 0) {
    if (Motion.calm || !window.gsap || document.hidden) return;
    gsap.timeline({ delay })
      .fromTo(bunch.state.band, { at: -90 }, { at: 600, duration: 2.4, ease: 'sine.inOut' }, 0)
      .fromTo(bunch.state.band, { power: 0 }, { power: 1, duration: .8, ease: 'sine.out' }, 0)
      .to(bunch.state.band, { power: 0, duration: .8, ease: 'sine.in' }, 1.6);
  },

  /* The bunch steps back and one berry stays. then({ x, y, r }) gets its place on the screen, so that the next page can take it over there. */
  approach(root, i, bunch, then) {
    const wrap = root.querySelector('.cluster-wrap');
    const place = () => {
      const hit = root.querySelectorAll('.grape')[i].querySelector('circle').getBoundingClientRect(), [, , , rx, ry] = Art.SPOTS[i];
      return { x: hit.left + hit.width / 2, y: hit.top + hit.height / 2, r: Math.max(rx, ry) * hit.width / 68 };
    };
    let at = null;
    Motion.leave(tl => {
      tl.to(root.querySelectorAll('.body, .topbar'), { autoAlpha: 0, duration: .24, ease: 'power1.in' }, 0);
      if (bunch) tl.to(bunch.berries.filter((_, j) => j !== i), { scale: 0, duration: .3, ease: 'power2.in', stagger: .008 }, 0)
        .to(bunch.vine, { opacity: 0, duration: .26, ease: 'power1.in' }, 0)
        .to(bunch.berries[i], { ox: 0, oy: 0, duration: .01 }, .37);
      else tl.to(wrap, { opacity: 0, duration: .3, ease: 'power1.in' }, 0);
      tl.call(() => { at = place(); }, null, .38);
    }, () => then(at));
  }
};

/* A single large grape for the editor and for the moment a wish comes true. */
window.SoloGrape = {
  html: (i, state = 'empty', cls = '') => `<div class="solo ${cls}" aria-hidden="true">${Art.soloGrape(i, state)}</div>`,
  /* pair: a second berry waits unseen in the same picture and takes the place of the first one (js/editor.js) */
  mount(root, i, level, then = () => {}, { pair = false } = {}) {
    const host = root.querySelector('.solo');
    const start = () => {
      if (!host.isConnected) return;
      const api = Grapes3D.mount(host, {
        berries: [{ ...Grapes3D.berry(Art.closeUp(i), i), gold: level }, ...(pair ? [{ ...Grapes3D.berry(Art.closeUp(i), i), scale: 0 }] : [])],
        view: [-50, -56, 100, 112], bleed: pair ? 130 : 44, key: [-110, -140, 190]
      });
      if (!api) return;
      if (Motion.calm) api.redraw();
      then(api, ...api.berries);
    };
    if (Grapes3D.ready()) start(); else Grapes3D.load().then(ok => ok && start());
  }
};
