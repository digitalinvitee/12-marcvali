/* The two ritual rooms: the owner's pictures cut into layers, with living light. data-d is the distance used by the camera. */
window.Scenes = (() => {
  /* where the picture has to end: above the words, or at the lower edge when the words stand beside it */
  const textTop = (body, width, height) => !body ? height * .7 : body.offsetLeft > width * .5 ? height * .97 : body.offsetTop;
  const drawnFlame = (x, y, s) => `<g class="drawn-flame" transform="translate(${x} ${y}) scale(${s})"><g class="flame"><path d="M0-30C3-18 10-11 8-1C7 6-7 6-8-1C-10-11-2-17 0-30Z" fill="#FFC05C"/><ellipse cy="-2" rx="3" ry="7" fill="#FFF9E6"/></g></g>`;

  /* ================= 01: window over old Tbilisi =================
     The owner's picture, cut into layers by tools/cut-night.js. All numbers are pixels of the original, 941 × 1672. */
  const NIGHT = { w: 941, h: 1672, tray: 1460, sill: [0, 890, 941, 782], view: [0, 0, 941, 1330], wick: [218, 1231] };
  const PANES = [ // glass as seen between the frame, the lace and the branches on the sill
    [[503, 118], [893, 88], [897, 1300], [503, 1300]], [[503, 0], [893, 0], [893, 38], [503, 88]],
    [[205, 180], [448, 152], [448, 1300], [62, 1300], [62, 690], [98, 560], [118, 440], [150, 330]], [[226, 0], [450, 0], [450, 94], [222, 116]]
  ];
  const BULBS = [[104, 965], [115, 968], [127, 970], [140, 965], [144, 978], [156, 982], [163, 974], [196, 963], [208, 970], [217, 961], [233, 970], [246, 970], [258, 963], [267, 959], [279, 963], [292, 965]];
  const RIPPLES = Array.from({ length: 34 }, (_, i) => { const [x, top, low] = [[743, 1082, 1192], [796, 1126, 1278], [871, 1128, 1280]][i % 3], k = Math.floor(i / 3) / 11; return { x: x + Math.sin(i * 7.3) * 5, y: top + (low - top) * k, w: 6 + 7 * k + 3 * Math.sin(i * 3.1), p: i * 1.93 }; });

  /* Funicular: the middle line of the rails, and one unhurried journey up and down. */
  const RAILS = [[440, 728], [503, 682.7], [646.7, 580], [695, 541.4], [810, 448.3]];
  const railY = x => { let i = 0; while (i < RAILS.length - 2 && x > RAILS[i + 1][0]) i++; const [a, b] = [RAILS[i], RAILS[i + 1]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
  const RIDE = { low: 460, high: 772, climb: 30, rest: 5, away: 3 };
  function carriage(t) { // where the carriage is at a given second
    const { low, high, climb, rest, away } = RIDE, round = 2 * climb + rest + away; let s = ((t % round) + round) % round;
    s = s < climb ? s / climb : s < climb + rest ? 1 : s < 2 * climb + rest ? 1 - (s - climb - rest) / climb : 0;
    const eased = .45 * s + .55 * s * s * (3 - 2 * s), x = low + (high - low) * eased;
    return { x, y: railY(x) - 17 * (1 + (667 - x) * .0008), size: 1 + (667 - x) * .0008, moving: s > 0 && s < 1 };
  }

  function nightScene() {
    const img = (name, cls = '') => `<img class="pic ${cls}" src="art/${name}.webp" alt="" draggable="false">`;
    return `<div class="stage night-stage" role="img" aria-label="საახალწლო ღამე: ფანჯრიდან ჩანს დათოვლილი თბილისი და მთაწმინდის ფუნიკულიორი, რაფაზე სანთელი ანთია">
      <div class="layer" data-layer="view" data-d="2.2">${img('night-view')}<div class="funicular"><div class="carriage"><img src="art/funicular.webp" alt="" draggable="false"></div></div><canvas class="snow-canvas"></canvas></div>
      <div class="layer" data-layer="sill" data-d="1.05">${img('night-sill')}${img('night-glow', 'warmth')}<svg class="pic drawn" viewBox="-12 -32 24 36" aria-hidden="true">${drawnFlame(0, 0, 1)}</svg></div>
      <div class="candle-glow"></div><div class="sink"></div><div class="stage-dark"></div><div class="hood"></div></div>`;
  }

  /* the next room is fetched while the first one is being looked at */
  const fetchTable = () => ['table-floor', 'table-legs', 'table-valance'].forEach(name => { new Image().src = `art/${name}.webp`; });

  /* Starts the living parts. Returns { host, stage, flame, glow, seen }. */
  function mountNight(root) {
    const host = root.querySelector('.night-stage'), body = root.querySelector('.body'), $ = sel => host.querySelector(sel);
    /* The candle always stands just above the text; on short screens the sill rises in front of the view so that the mountain stays in sight. */
    const fit = ({ width, height }) => {
      const text = textTop(body, width, height), unit = width / 390, scale = Math.max(width / NIGHT.w * 1.04, (text + 6) / NIGHT.tray), rise = text + 6 - NIGHT.tray * scale;
      const lift = rise > -70 * unit ? 0 : Math.max(170 * scale, Math.min(280 * scale, -26 * unit - rise));
      host.style.setProperty('--text-top', text + 'px');
      return { scale, unit, left: (width - NIGHT.w * scale) / 2, top: rise + lift, front: -lift };
    };
    const stage = Stage.mount(host, { view: [0, 0, NIGHT.w, NIGHT.h], fit }), glow = $('.candle-glow'), warmth = $('.warmth'), sill = $('[data-layer="sill"]'), cab = $('.carriage'), lane = $('.funicular');
    if (body) { const watch = new ResizeObserver(() => host.isConnected ? stage.refit() : watch.disconnect()); watch.observe(body); }
    const [wx, wy] = NIGHT.wick;
    stage.place($('[data-layer="view"] > .pic'), ...NIGHT.view);
    for (const el of sill.querySelectorAll('img')) stage.place(el, ...NIGHT.sill, true);
    stage.place($('.drawn'), wx - 27, wy - 72, 54, 81, true);
    stage.place(lane, 503, 90, 391, 1190);
    const flame = Stage.flame(stage, sill, wx, wy, 1.42, true);
    stage.place(glow, wx - 460, wy - 490, 920, 920, true);

    let clock = RIDE.climb * .42; // the first thing one sees is the carriage already on its way up
    stage.every((t, dt, light) => {
      clock += dt;
      const { x, y, size, moving } = carriage(clock), k = stage.scale(), w = 68 * size, h = 70 * size, shake = moving ? Math.sin(t * 11) * .22 : 0;
      cab.style.width = w * k + 'px'; cab.style.height = h * k + 'px';
      cab.style.transform = `translate3d(${((x - 503 - w / 2) * k).toFixed(2)}px,${((y - 90 - h / 2 + shake) * k).toFixed(2)}px,0)`;
      const lit = flame.grow * light;
      warmth.style.opacity = Math.min(1, Math.max(0, lit * lit * .84)).toFixed(3); glow.style.opacity = Math.min(1, lit * lit * .9).toFixed(3);
    });
    Stage.snow(stage, $('.snow-canvas'), { panes: PANES, after(ctx, t) {
      const k = stage.scale(); ctx.globalCompositeOperation = 'lighter';
      BULBS.forEach(([x, y], i) => { const [cx, cy] = stage.toCss(x, y), a = Math.max(0, Math.sin(t * (.9 + i % 5 * .23) + i * 2.1)) ** 3; ctx.globalAlpha = a * .5; ctx.fillStyle = '#FFB45A'; ctx.beginPath(); ctx.arc(cx, cy, 5 * k, 0, 6.3); ctx.fill(); ctx.globalAlpha = a; ctx.fillStyle = '#FFE9B8'; ctx.beginPath(); ctx.arc(cx, cy, 1.9 * k, 0, 6.3); ctx.fill(); });
      ctx.fillStyle = '#FFB04C';
      for (const r of RIPPLES) { const a = Math.sin(t * 1.35 + r.p) * .5 + Math.sin(t * .77 + r.p * 2.3) * .5; if (a <= 0) continue; const [cx, cy] = stage.toCss(r.x + Math.sin(t * .6 + r.p) * 3, r.y); ctx.globalAlpha = a * .5; ctx.beginPath(); ctx.ellipse(cx, cy, r.w * k, 1.5 * k, 0, 0, 6.3); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    } });
    const pictures = [...host.querySelectorAll('img')], seen = Promise.all(pictures.map(i => i.decode().catch(() => {})));
    seen.then(fetchTable);
    return { host, stage, flame, glow, seen };
  }

  /* First seconds of the evening: a dark room, then the candle catches. Later visits only fade in. */
  function ignite({ host, stage, flame, seen }, first) {
    const dark = host.querySelector('.stage-dark'); dark.style.opacity = 1;
    const animate = !Motion.calm && window.gsap && !document.hidden;
    if (first && animate) flame.grow = .02;
    seen.then(() => {
      if (!host.isConnected) return;
      if (!animate) { dark.style.opacity = 0; return; }
      if (!first) { gsap.to(dark, { opacity: 0, duration: .5, ease: 'power1.out' }); return; }
      gsap.timeline()
        .fromTo(stage.cam, { z: .13, y: 10 }, { z: 0, y: 0, duration: 3.2, ease: 'power2.out' }, 0)
        .to(dark, { opacity: .45, duration: .5, ease: 'power1.out' }, 0)
        .to(flame, { grow: 1, duration: 1.3, ease: 'elastic.out(1, .6)' }, .35)
        .to(dark, { opacity: 0, duration: 1.4, ease: 'power2.out' }, .5);
    });
  }

  /* The eyes sink below the sill, the shadow of the table edge passes before them. The next room opens out of that dark (emerge). */
  function descend(night, screen, then) {
    Motion.leave(tl => {
      tl.to(night.stage.cam, { z: .34, y: 96, duration: 1, ease: 'power2.in' }, 0)
        .to(screen.querySelectorAll('.body, .topbar'), { autoAlpha: 0, y: -22, duration: .4, ease: 'power2.in' }, 0)
        .to(night.host.querySelector('.hood'), { y: 0, duration: .9, ease: 'power2.in' }, .1);
    }, then);
  }

  /* ================= 02: under the table =================
     The owner's picture, cut into layers by tools/cut-table.js. All numbers are pixels of the original, 941 × 1672. */
  const TABLE = { w: 941, h: 1672, floor: [0, 0, 941, 1440], legs: [36, 436, 869, 480], wick: [192, 887], plate: [573, 884], top: 410, low: 1172 };
  const LAMPS = [[425, 614], [457, 628], [733, 570], [740, 625], [822, 614], [487, 642], [764, 610], [240, 545]]; // out of focus, far behind

  function tableScene() {
    const img = name => `<img class="pic" src="art/${name}.webp" alt="" draggable="false">`;
    return `<div class="stage table-stage" role="img" aria-label="მაგიდის ქვეშ: ძველი ხალიჩა, ყურძნით სავსე ფაიფურის თეფში და ფარანი, რომელშიც სანთელი ანთია">
      <div class="layer" data-layer="floor" data-d="1.4">${img('table-floor')}<div class="dim"></div><canvas class="gleams"></canvas><svg class="pic drawn" viewBox="-12 -32 24 36" aria-hidden="true">${drawnFlame(0, 0, 1)}</svg></div>
      <div class="layer" data-layer="legs" data-d="1.12">${img('table-legs')}</div>
      <div class="candle-glow"></div><canvas class="motes"></canvas><div class="sink"></div>
      <div class="layer" data-layer="valance" data-d=".78"><div class="valance"><img src="art/table-valance.webp" alt="" draggable="false"></div></div><div class="stage-dark"></div></div>`;
  }

  /* a canvas that always has the size of the stage; pad: how far it reaches beyond it */
  function sheet(stage, canvas, pad = 0) {
    const ctx = canvas.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    return () => {
      const width = stage.box().width + 2 * pad, height = stage.box().height + 2 * pad, w = Math.round(width * dpr), h = Math.round(height * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, width, height);
      return ctx;
    };
  }

  /* candlelight playing on the porcelain and the grapes nearest to it, and the far lights breathing */
  function gleams(stage, canvas, flame) {
    const clear = sheet(stage, canvas);
    const spot = (ctx, x, y, rx, ry, colour, a) => {
      const k = stage.scale(), [cx, cy] = stage.toCss(x, y); if (a <= .01) return;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(rx * k, ry * k); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(${colour},${a.toFixed(3)})`); g.addColorStop(1, `rgba(${colour},0)`); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
    };
    stage.every((t, dt, light) => {
      const ctx = clear(), lit = Math.max(0, flame.grow * light - .8) * 3.6, slide = Math.sin(t * 1.9) * 7 + Math.sin(t * 4.3 + 1) * 4;
      ctx.globalCompositeOperation = 'lighter';
      spot(ctx, 352 + slide, 902, 58, 17, '255,190,104', lit * .34); spot(ctx, 430 - slide * 2, 948, 120, 6, '255,206,130', lit * .3);
      spot(ctx, 424, 868, 40, 30, '255,150,60', lit * .2); spot(ctx, 468 + slide * .2, 894, 38, 32, '255,96,52', lit * .17); spot(ctx, 536, 912, 40, 32, '255,190,70', lit * .13);
      LAMPS.forEach(([x, y], i) => spot(ctx, x, y, 22, 22, '255,164,70', Math.max(0, Math.sin(t * (.5 + i % 4 * .17) + i * 2.1)) ** 2 * (i < 5 ? .42 : .2)));
      ctx.globalCompositeOperation = 'source-over';
    });
  }

  /* dust drifting through the lantern light */
  function motes(stage, canvas) {
    const clear = sheet(stage, canvas), [lx, ly] = [TABLE.wick[0], TABLE.wick[1] - 40];
    const list = Array.from({ length: 34 }, () => ({ x: Math.random() * 640 + 40, y: Math.random() * 640 + 460, s: .5 + Math.random() * 1.1, p: Math.random() * 6.3 }));
    stage.every((t, dt, light) => {
      const ctx = clear();
      for (const m of list) {
        m.y -= dt * 9 * m.s; m.x += Math.sin(t * .4 + m.p) * dt * 11;
        if (m.y < 440) m.y = 1100;
        const d = Math.hypot(m.x - lx, m.y - ly), [cx, cy] = stage.toCss(m.x, m.y);
        ctx.globalAlpha = Math.max(0, .75 - d / 560) * light * (.6 + .4 * Math.sin(t * 1.3 + m.p));
        ctx.fillStyle = '#FFDFA6'; ctx.beginPath(); ctx.arc(cx, cy, m.s * stage.unit(), 0, 6.3); ctx.fill();
      }
    });
  }

  function mountTable(root) {
    const host = root.querySelector('.table-stage'), body = root.querySelector('.body'), $ = sel => host.querySelector(sel);
    /* The carpet ends just above the text. On tall screens the room grows a little; the velvet edge hangs from the top and takes a fifth of the height at most. */
    const fit = ({ width, height }) => {
      const text = textTop(body, width, height), hem = width * 1.14 * 400 / 1018, most = Math.min(hem, height * .205), snug = width / TABLE.w * 1.06;
      const scale = Math.max(snug, Math.min(snug * 1.12, (text - most) / (TABLE.low - TABLE.top)));
      host.style.setProperty('--text-top', text + 'px'); host.style.setProperty('--hang', most - hem + 'px');
      return { scale, unit: width / 390, left: (width - TABLE.w * scale) / 2, top: text - TABLE.low * scale, front: 0 };
    };
    const stage = Stage.mount(host, { view: [0, 0, TABLE.w, TABLE.h], fit }), floor = $('[data-layer="floor"]'), glow = $('.candle-glow'), dim = $('.dim'), [wx, wy] = TABLE.wick;
    if (body) { const watch = new ResizeObserver(() => host.isConnected ? stage.refit() : watch.disconnect()); watch.observe(body); }
    stage.place(floor.querySelector('.pic'), ...TABLE.floor); stage.place($('[data-layer="legs"] > .pic'), ...TABLE.legs);
    stage.place(dim, -260, 640, 1460, 800);
    stage.place($('.drawn'), wx - 21, wy - 56, 42, 63);
    const flame = Stage.flame(stage, floor, wx, wy, 1.24);
    stage.place(glow, wx - 420, wy - 460, 840, 840);
    gleams(stage, $('.gleams'), flame); motes(stage, $('.motes'));
    stage.every((t, dt, light) => { const lit = flame.grow * light; dim.style.opacity = Math.min(.9, Math.max(0, (.98 - lit) * 1.6)).toFixed(3); glow.style.opacity = Math.min(1, lit * lit * .7).toFixed(3); });
    const seen = Promise.all([...host.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
    return { host, stage, flame, glow, seen };
  }

  /* Out of the dark: the velvet edge slides up past the eyes, the lantern catches, the room settles. */
  function emerge(table, screen, fromAbove) {
    const text = screen.querySelectorAll('.body > *'), animate = !Motion.calm && window.gsap && !document.hidden;
    if (!animate) return;
    if (!fromAbove) { Motion.enter(text); return; }
    screen.style.animation = 'none';
    table.flame.grow = .3;
    gsap.timeline()
      .fromTo(table.stage.cam, { y: -58, z: .2 }, { y: 0, z: 0, duration: 1.7, ease: 'power3.out' }, 0)
      .fromTo(table.host.querySelector('.valance'), { yPercent: 92, scale: 1.5 }, { yPercent: 0, scale: 1, duration: 1.35, ease: 'power3.out', clearProps: 'transform' }, 0)
      .to(table.flame, { grow: 1, duration: 1, ease: 'power2.out' }, .1)
      .from(text, { autoAlpha: 0, y: 12, duration: .55, stagger: .08, ease: 'power2.out', clearProps: 'opacity,visibility,transform' }, .45);
  }

  /* Towards the plate, until the grapes fill the dark. */
  function approach(table, screen, then) {
    const { width, height } = table.stage.box(), [px, py] = table.stage.toCss(...TABLE.plate), unit = width / 390;
    const x = (px - width * .5) * 1.4 / unit, y = (py - height * .46) * 1.4 / unit;   // brings the middle of the plate to the middle of the screen
    Motion.leave(tl => {
      tl.to(screen.querySelectorAll('.body, .topbar'), { autoAlpha: 0, duration: .35, ease: 'power1.in' }, 0)
        .to(table.stage.cam, { x, y, duration: 1.1, ease: 'power2.inOut' }, 0)
        .to(table.stage.cam, { z: .94, duration: 1.1, ease: 'power2.in' }, 0)
        .to(table.host.querySelector('.valance'), { yPercent: -110, duration: .6, ease: 'power2.in' }, 0)
        .to(table.host.querySelector('.sink'), { opacity: 0, duration: .6, ease: 'power1.in' }, .2)
        .to(table.host.querySelector('.stage-dark'), { opacity: 1, duration: .4, ease: 'power1.in' }, .7);
    }, then);
  }

  return { sheet, textTop, nightScene, mountNight, ignite, descend, tableScene, mountTable, emerge, approach };
})();
