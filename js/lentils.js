/* The sealing screen: the owner's picture of the brass bowl, cut into layers by tools/cut-lentils.js. The lentils of the picture
   really fall, land in the bowl and jump away from a finger. All numbers are pixels of the picture, 509 wide. */
window.Lentils = (() => {
  const VIEW = { w: 509, tray: 484, room: [0, -260, 509, 900], bowl: [0, 312, 509, 328], heap: [85, 310, 310, 80], lamp: [463, 44] };
  const BOWL = { x: 248.5, y: 361.5, rx: 199, flat: .108, outer: 412, heap: 172, table: -96 };   // flat: how much of its depth is seen
  const SIZES = [18.6, 17, 14.7, 14.6, 16.3, 14.2, 14.4, 13.6, 15.8, 13.6, 13.6, 13.3, 13.7, 11.8, 10, 12, 12.6, 11.8, 12, 12.5], TILE = 96, REACH = 40;   // art/lentils.webp
  const SHARP = 0, FALLING = 1, FAR = 2, LYING = 3, MOST = 420, PAD = 24;   // the layers move a little, so the canvases are wider than the screen
  const rand = (a, b) => a + Math.random() * (b - a), bell = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1, clamp = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const pictures = ['lentil-room', 'lentil-bowl', 'lentil-heap', 'lentils'], painted = (window.LENTIL_FILES || []).map(file => `assets/lentils/${file}`);   // the owner's single lentils, listed by tools/icons.js

  /* the pictures are fetched while the last wish is being written */
  const load = () => [...pictures.map(name => `art/${name}.webp`), ...painted].forEach(src => { new Image().src = src; });

  function scene() {
    const img = name => `<img class="pic" src="art/${name}.webp" alt="" draggable="false">`;
    return `<div class="stage lentil-stage" aria-label="გადაუსვი თითი ოსპს">
      <div class="layer" data-d="1.5">${img('lentil-room')}<canvas class="gleams" data-far></canvas></div>
      <div class="layer" data-d="1.15">${img('lentil-bowl')}<canvas class="gleams" data-near></canvas></div>
      <div class="candle-glow"></div><div class="sink"></div></div>`;
  }

  /* Returns { pour, dissolve }. onTouch is called whenever a finger moves lentils. */
  function mount(root, onTouch = () => {}) {
    const host = root.querySelector('.lentil-stage'), body = root.querySelector('.body'), $ = sel => host.querySelector(sel);
    /* The bowl stands just above the text and is always seen whole. */
    const fit = ({ width, height }) => {
      const text = Scenes.textTop(body, width, height), scale = Math.max(width / (VIEW.w - 8), Math.min(width * .87 / BOWL.outer, (text - 40) / 330));
      host.style.setProperty('--text-top', text + 'px');
      return { scale, unit: width / 390, left: width / 2 - BOWL.x * scale, top: text - VIEW.tray * scale, front: 0 };
    };
    const stage = Stage.mount(host, { view: [0, 0, VIEW.w, 640], fit }), glow = $('.candle-glow'), [room, bowl] = host.querySelectorAll('.pic'), atlas = new Image(), mountain = new Image(), [lx, ly] = VIEW.lamp;
    if (body) { const watch = new ResizeObserver(() => host.isConnected ? stage.refit() : watch.disconnect()); watch.observe(body); }
    stage.place(room, ...VIEW.room); stage.place(bowl, ...VIEW.bowl); stage.place(glow, lx - 210, ly - 210, 420, 420);
    const far = Scenes.sheet(stage, $('[data-far]'), PAD), near = Scenes.sheet(stage, $('[data-near]'), PAD), dpr = Math.min(devicePixelRatio || 1, 2);

    const heap = { h: 40, w: .6 }, rise = { v: 0 }, distant = [];
    let list = [], due = 0, dueFar = 0, queue = 0, pouring = false, time = 0;

    /* ---------- the heap: a soft mound over the mouth of the bowl ---------- */
    const mound = (x, z) => heap.h * Math.exp(-((x - BOWL.x) ** 2 + z * z) / (BOWL.heap * heap.w) ** 2) - 3;
    function drop(x, z, h, vx, vz, vh, g) {
      if (list.length >= MOST) return null;
      const i = Math.floor(Math.random() * SIZES.length), l = { i, k: rand(.74, .9), x, z, h, vx, vz, vh, g, a: rand(-.5, .5), va: rand(-1.1, 1.1), f: rand(0, 6), vf: rand(1.5, 4.5), still: false, out: false, hops: 0, age: 0, life: rand(4, 8.5), luck: Math.random(), up: 0, lie: 0, bed: 0 };
      list.push(l); return l;
    }
    const fall = () => { const x = BOWL.x + bell() * 156, h = rand(395, 500); drop(x, rand(-8, 130), h, (BOWL.x - x) * .1 + rand(-7, 7), 0, -rand(30, 110), rand(165, 215)); };
    const gush = () => { const x = bell() * 46, to = bell() * 165; drop(BOWL.x + x, rand(0, 40), rand(400, 520), to - x, rand(-10, 100), -rand(260, 380), 420); };   // the stream opens towards the bowl

    function step(dt) {
      time += dt;
      const wave = 17 + 7 * Math.sin(time * .7) + 4 * Math.sin(time * 1.9);   // the hand above does not pour evenly
      if (rise.v === 0 && !pouring) for (due += wave * dt; due > 1; due--) fall();
      for (let n = Math.min(queue, Math.ceil(dt * 190)); n > 0; n--, queue--) gush();
      for (dueFar += dt * (pouring ? 26 : 9); dueFar > 1; dueFar--) distant.push({ i: Math.floor(Math.random() * SIZES.length), x: rand(20, 392), y: rand(-190, -120), v: rand(34, 60), k: rand(.42, .78), a: rand(-.5, .5), f: rand(0, 6), vf: rand(1, 3) });
      for (let n = distant.length - 1; n >= 0; n--) { const l = distant[n]; l.v += 90 * dt; l.y += l.v * dt; l.f += l.vf * dt; if (l.y > 400) distant.splice(n, 1); }

      for (const l of list) {
        l.age += dt;
        if (l.still) { if (!l.out) l.h = mound(l.x, l.z) + l.up; l.lie = Math.min(1, l.lie + dt * 7); continue; }
        l.vh -= l.g * dt; l.x += l.vx * dt; l.z += l.vz * dt; l.h += l.vh * dt; l.a += l.va * dt; l.f += l.vf * dt;
        if (l.z < -14 && !l.out) { l.z = -14; l.vz = Math.abs(l.vz) * .5; }      // behind the crest nothing would be seen
        const r = Math.hypot(l.x - BOWL.x, l.z) / BOWL.rx;
        if (!l.out && r > .96) {
          if (l.h > 7) l.out = true;
          else { const k = .955 / r; l.x = BOWL.x + (l.x - BOWL.x) * k; l.z *= k; l.vx *= -.35; l.vz *= -.35; }
        }
        const floor = l.out ? BOWL.table + ease((l.x - 340) / 110) * 58 : mound(l.x, l.z) + 2;
        if (l.h > floor) continue;
        l.h = floor;
        if (l.vh < -70 && l.hops < 2) {
          const lean = l.out ? 0 : (l.x - BOWL.x) * heap.h / (BOWL.heap * heap.w) ** 2;       // the slope sends it down the side
          l.vh *= -rand(.14, .3); l.vx = l.vx * .5 + lean * 70 + rand(-20, 20); l.vz = l.vz * .4 + rand(-8, 16); l.hops++; l.va = rand(-3, 3);
        } else { l.still = true; l.age = 0; l.up = l.out ? 0 : rand(-1.5, 3); l.lie = 0; l.a = Math.atan2(Math.sin(l.a * 2), Math.cos(l.a * 2)) / 2; l.bed = l.a * .3 + (l.out ? 0 : (l.x - BOWL.x) / 420); if (pouring) { heap.h = Math.min(64, heap.h + .085); heap.w = Math.min(.7, heap.w + .0004); } }
      }
      if (!pouring) list = list.filter(l => !l.still || l.age < l.life);
    }

    /* ---------- the finger ---------- */
    const finger = { on: false, x: 0, y: 0, vx: 0, vy: 0, at: 0, wait: 0 };
    const screenY = l => BOWL.y + l.z * BOWL.flat - l.h;
    /* the depth at which the surface of the heap is seen under a point, or null */
    function depth(x, y) {
      if (Math.abs(x - BOWL.x) > BOWL.heap || y > BOWL.y + 26) return null;
      let best = null, gap = 22;
      for (let z = 150; z >= -10; z -= 10) { const d = Math.abs(BOWL.y + z * BOWL.flat - mound(x, z) - y); if (d < gap) { gap = d; best = z; } }
      return best;
    }
    function stir(dt) {
      const speed = Math.hypot(finger.vx, finger.vy);
      for (const l of list) {
        const dx = l.x - finger.x, dy = screenY(l) - finger.y, d = Math.hypot(dx, dy); if (d > 40) continue;
        const k = 1 - d / 40;
        if (l.still) { if (l.out || Math.random() > .3 + speed / 900) continue; l.still = false; l.lie = 0; l.hops = 0; l.age = 0; l.g = 420; l.vh = rand(70, 150) + speed * .1; l.vx = dx / (d + 4) * 60 + finger.vx * rand(.2, .5); l.vz = rand(-20, 60); l.vf = rand(3, 8); l.va = rand(-5, 5); }
        else { l.vx += (dx / (d + 6) * 420 + finger.vx * 2.2) * k * dt * 4; l.vh -= (dy / (d + 6) * 300 + finger.vy * 1.6) * k * dt * 4; l.va += rand(-8, 8) * k; }
      }
      finger.wait -= dt;
      const z = depth(finger.x, finger.y);
      if (z === null || finger.wait > 0) return;
      finger.wait = .045;                                       // lentils jump out of the heap itself
      for (let n = Math.min(4, 1 + Math.floor(speed / 160)); n > 0; n--) {
        const x = finger.x + rand(-20, 20), l = drop(x, z + rand(-14, 22), 0, finger.vx * rand(.12, .45) + rand(-46, 46), rand(-16, 46), rand(80, 175) + speed * .08, 420);
        if (l) { l.h = mound(l.x, l.z) + 1; l.vf = rand(3, 8); l.va = rand(-5, 5); }
      }
    }

    /* ---------- drawing ---------- */
    const spark = document.createElement('canvas'); spark.width = spark.height = 64;
    { const g = spark.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,246,214,1)'); r.addColorStop(.16, 'rgba(255,214,130,.85)'); r.addColorStop(.45, 'rgba(240,160,60,.22)'); r.addColorStop(1, 'rgba(240,140,50,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
    const shade = document.createElement('canvas'); shade.width = shade.height = 64;
    { const g = shade.getContext('2d'), r = g.createRadialGradient(32, 32, 8, 32, 32, 32); r.addColorStop(0, 'rgba(38,12,4,.62)'); r.addColorStop(.55, 'rgba(38,12,4,.42)'); r.addColorStop(1, 'rgba(38,12,4,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
    const spot = (x, y) => { const p = stage.toCss(x, y); return [p[0] + PAD, p[1] + PAD]; };
    /* one portrait; wide and high are its proportions while it turns or lies */
    function put(ctx, l, row, x, y, k, wide, high, alpha) {
      const s = stage.scale(), [cx, cy] = spot(x, y), z = SIZES[l.i] * k * s / REACH * dpr, c = Math.cos(l.a), n = Math.sin(l.a);
      ctx.globalAlpha = alpha; ctx.setTransform(c * z * wide, n * z * wide, -n * z * high, c * z * high, cx * dpr, cy * dpr);
      ctx.drawImage(sheet, l.i * TILE, row * TILE, TILE, TILE, -TILE / 2, -TILE / 2, TILE, TILE);
    }
    const flat = (ctx, light, x, y, w, h, alpha) => { const s = stage.scale(), [cx, cy] = spot(x, y); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = alpha; ctx.drawImage(light, cx - w * s, cy - h * s, w * 2 * s, h * 2 * s); };
    /* lying lentils are lit from above and dark where they touch the others */
    let sheet = null, edge = null;
    /* the owner's own lentils take the places of the cut ones: sharp, falling (drawn out along the fall) and far (soft) */
    function sprites() {
      const own = painted.map(src => Object.assign(new Image(), { src }));
      return Promise.all(own.map(p => p.decode())).then(() => {
        const sheet = document.createElement('canvas'), g = sheet.getContext('2d'), soft = document.createElement('canvas'), s = soft.getContext('2d'); sheet.width = SIZES.length * TILE; sheet.height = TILE * 3; soft.width = soft.height = 20;
        SIZES.forEach((_, i) => {
          const p = own[i % own.length], k = REACH * 2 / Math.max(p.naturalWidth, p.naturalHeight), w = p.naturalWidth * k, h = p.naturalHeight * k, x = (i + .5) * TILE - w / 2, y = TILE / 2 - h / 2;
          g.globalAlpha = 1; g.drawImage(p, x, y, w, h);
          g.globalAlpha = .3; for (let n = -3; n <= 3; n++) g.drawImage(p, x, TILE + y + n * 2, w, h);
          g.globalAlpha = 1; s.clearRect(0, 0, 20, 20); s.drawImage(p, 10 - w * .105, 10 - h * .105, w * .21, h * .21); g.drawImage(soft, i * TILE, TILE * 2, TILE, TILE);
        });
        return sheet;
      });
    }
    let source = atlas;
    function prepare() {
      const w = SIZES.length * TILE; sheet = document.createElement('canvas'); sheet.width = w; sheet.height = TILE * 4;
      const g = sheet.getContext('2d'); g.drawImage(source, 0, 0, w, TILE, 0, TILE * 3, w, TILE); g.globalCompositeOperation = 'source-atop';
      const r = g.createLinearGradient(0, TILE * 3 + 8, 0, TILE * 4 - 8); r.addColorStop(0, 'rgba(255,222,160,.2)'); r.addColorStop(.34, 'rgba(255,200,130,0)'); r.addColorStop(.52, 'rgba(66,22,6,0)'); r.addColorStop(1, 'rgba(48,14,4,.78)');
      g.fillStyle = r; g.fillRect(0, TILE * 3, w, TILE); g.globalCompositeOperation = 'source-over'; g.drawImage(source, 0, 0);
      const whole = document.createElement('canvas'); whole.width = w; whole.height = TILE * 4; whole.getContext('2d').drawImage(sheet, 0, 0);
      g.globalCompositeOperation = 'overlay';
      SIZES.forEach((_, i) => { g.fillStyle = ['rgba(255,206,96,.34)', 'rgba(214,120,30,.16)', 'rgba(255,184,72,.5)', 'rgba(150,74,20,.18)', 'rgba(255,226,150,.4)'][i % 5]; g.fillRect(i * TILE, 0, TILE, TILE * 4); });
      g.globalCompositeOperation = 'destination-in'; g.drawImage(whole, 0, 0); g.globalCompositeOperation = 'source-over';
      edge = document.createElement('canvas'); edge.width = 1018; edge.height = 190; const e = edge.getContext('2d'); e.scale(2, 2); e.translate(0, -VIEW.bowl[1]); e.beginPath();
      for (let x = -198; x <= 198; x += 6) e.lineTo(BOWL.x + x, BOWL.y + 21.8 * Math.sqrt(1 - (x / BOWL.rx) ** 2)); e.lineTo(BOWL.x + 180, 407); e.lineTo(BOWL.x - 180, 407); e.clip(); e.drawImage(bowl, ...VIEW.bowl);
    }
    const facing = f => .36 + .64 * Math.abs(Math.cos(f)), flash = l => Math.max(0, Math.cos(l.f * 2 - 1.1 - l.luck)) ** 10;

    /* the photographed heap, growing under the single lentils that cover it */
    const [hx, hy, hw, hh] = VIEW.heap, base = hy + hh;
    function ground(ctx) {
      const up = 1 + (heap.h / 40 - 1) * (1 - ease(rise.v * 1.25)), wide = 1 + (up - 1) * .12; if (up <= 1) return;
      const s = stage.scale(), [x, y] = spot(BOWL.x - (BOWL.x - hx) * wide, base - hh * up);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(mountain, x, y, hw * wide * s, hh * up * s);
    }
    /* the near edge of the bowl stands in front of what lies in it */
    function brim(ctx) { const s = stage.scale(), [x, y] = spot(VIEW.bowl[0], VIEW.bowl[1]); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(edge, x, y, edge.width / 2 * s, edge.height / 2 * s); }

    function draw(t, light) {
      const back = far(), ctx = near();
      if (!sheet) { if (![atlas, mountain, bowl].every(p => p.complete && p.naturalWidth)) return; prepare(); }
      for (const l of distant) put(back, l, FAR, l.x, l.y, l.k * 1.3, facing(l.f), 1, .62 * ease((l.y + 200) / 120));
      ground(ctx);
      const place = l => l.still ? (l.out ? 1 : 0) : 2; let open = true; list.sort((p, q) => place(p) - place(q) || p.z - q.z);
      const lit = Math.max(0, light - .8);
      for (const l of list) {
        const y = screenY(l);
        if (open && place(l)) { brim(ctx); open = false; }
        if (l.still) {
          const seen = pouring ? 1 : ease((l.life - l.age) / 1.6), k = l.out ? 0 : clamp(rise.v * 1.8 - l.luck * .75 - (1 - clamp(l.h / 60)) * .25);
          if (k >= 1) continue;
          if (k === 0) { flat(ctx, shade, l.x, y + 3.5, SIZES[l.i] * l.k * 1.3, SIZES[l.i] * l.k * 1.1, seen); const turn = l.a; l.a += (l.bed - l.a) * l.lie; put(ctx, l, LYING, l.x, y, l.k, facing(l.f) + (.98 - facing(l.f)) * l.lie, 1 - (.16 + l.luck * .16) * l.lie, seen); l.a = turn; continue; }
          const Y = y - k * k * (150 + l.luck * 190), X = l.x + Math.sin(k * 5 + l.luck * 20) * 16 * k + (l.x - BOWL.x) * k * .35;   // it lifts off and becomes light
          put(ctx, l, SHARP, X, Y, l.k * (1 - .72 * k), facing(l.f + k * 6), 1, 1 - ease(k * 1.5));
          ctx.globalCompositeOperation = 'lighter'; flat(ctx, spark, X, Y, 15 * (1 - .5 * k), 15 * (1 - .5 * k), ease(k * 4) * (1 - ease(k * 1.4 - .4))); ctx.globalCompositeOperation = 'source-over';
        } else {
          const k = l.k * (1 + clamp((l.h - 90) / 400) * .26), row = l.vh < -290 ? FALLING : SHARP, shines = flash(l) * light;
          put(ctx, l, row, l.x, y, k, facing(l.f), 1, 1);
          if (shines > .06) { ctx.globalCompositeOperation = 'lighter'; put(ctx, l, row, l.x, y, k, facing(l.f), 1, shines * .75); ctx.globalCompositeOperation = 'source-over'; }
        }
      }
      if (open) brim(ctx);
      ctx.globalCompositeOperation = 'lighter';                    // the flame plays on the brass, and the sealed bowl begins to shine
      flat(ctx, spark, 84, 362, 56, 16, lit * .9); flat(ctx, spark, 398, 404, 40, 26, lit * .75);
      if (rise.v > 0) flat(ctx, spark, BOWL.x, BOWL.y - 30, 300 * (.5 + rise.v * .6), 190 * (.5 + rise.v * .6), ease(rise.v * 1.6) * .8);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      glow.style.opacity = Math.min(1, light * light * .8 + rise.v * .2).toFixed(3);
    }

    /* ---------- the shower: only while the wishes are being sealed, over the whole screen and in front of the words ----------
       near: from 0 (among the others) to 1 (right before the eyes: large, soft and fast) */
    let rain = null;
    function shower(count) {
      const page = host.closest('.screen'), canvas = document.createElement('canvas'), W = page.clientWidth, H = Math.min(page.clientHeight, innerHeight);
      canvas.className = 'shower'; canvas.setAttribute('aria-hidden', 'true'); canvas.style.height = H + 'px'; canvas.width = W * dpr; canvas.height = H * dpr; page.append(canvas);
      const drops = Array.from({ length: count }, (_, n) => {
        const near = n % 7 === 0 ? rand(.6, 1) : n % 3 === 0 ? rand(.25, .5) : rand(0, .2);
        return { i: Math.floor(Math.random() * SIZES.length), near, x: rand(-.04, 1.04) * W, y: -40 - near * 130, vx: rand(-16, 16) * (1 + near), v: rand(60, 260) * (1 + near), g: 620 * (1 + near * 1.1), wait: rand(0, 1) ** .85 * 1.9, a: rand(0, 6), va: rand(-2.4, 2.4), f: rand(0, 6), vf: rand(3, 8), luck: Math.random() };
      }).sort((p, q) => p.near - q.near);
      rain = { canvas, ctx: canvas.getContext('2d'), W, H, drops, age: 0 };
    }
    function pourRain(dt, light) {
      const { canvas, ctx, W, H, drops } = rain, unit = Math.min(1.25, W / 390); rain.age += dt;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); if (!sheet) return;
      let left = 0;
      for (const l of drops) {
        if (rain.age < l.wait) { left++; continue; }
        if (l.y > H + 160) continue; left++;
        l.v += l.g * dt; l.y += l.v * dt; l.x += l.vx * dt; l.a += l.va * dt; l.f += l.vf * dt;
        const z = SIZES[l.i] * unit * (.74 + l.near * 3.1) / REACH * dpr, c = Math.cos(l.a), n = Math.sin(l.a), wide = facing(l.f), row = l.near > .22 ? FAR : l.v > 420 ? FALLING : SHARP, shines = flash(l) * light;
        const paint = alpha => { ctx.globalAlpha = alpha; ctx.setTransform(c * z * wide, n * z * wide, -n * z, c * z, l.x * dpr, l.y * dpr); ctx.drawImage(sheet, l.i * TILE, row * TILE, TILE, TILE, -TILE / 2, -TILE / 2, TILE, TILE); };
        paint(1 - l.near * .22); if (shines > .08) { ctx.globalCompositeOperation = 'lighter'; paint(shines * .6); ctx.globalCompositeOperation = 'source-over'; }
      }
      if (!left) { canvas.remove(); rain = null; }
    }

    atlas.src = 'art/lentils.webp'; mountain.src = 'art/lentil-heap.webp';
    const ready = Promise.all([atlas, mountain, bowl].map(p => p.decode().catch(() => {})));
    const own = painted.length ? sprites().then(made => { source = made; sheet = null; }).catch(() => {}) : null;   // a missing picture leaves the cut lentils in place
    for (let n = 0; n < 200; n++) step(.05);                         // they have been falling for a while when the screen opens
    if (Motion.calm) {
      const still = () => host.isConnected && draw(1, 1);
      ready.then(() => own).then(still); new ResizeObserver(still).observe(host);
      return { pour() {}, dissolve() {} };
    }

    const where = e => { const r = host.getBoundingClientRect(), [ox, oy] = stage.toCss(0, 0), s = stage.scale(); return [(e.clientX - r.left - ox) / s, (e.clientY - r.top - oy) / s]; };
    host.addEventListener('pointerdown', e => { [finger.x, finger.y] = where(e); finger.vx = finger.vy = 0; finger.at = performance.now(); finger.on = true; try { host.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } onTouch(); });
    host.addEventListener('pointermove', e => {
      if (!finger.on) return;
      const [x, y] = where(e), now = performance.now(), dt = Math.max(.008, (now - finger.at) / 1000), limit = v => Math.max(-600, Math.min(600, v));
      Object.assign(finger, { vx: limit((x - finger.x) / dt), vy: limit((y - finger.y) / dt), x, y, at: now }); onTouch();
    });
    ['pointerup', 'pointercancel'].forEach(type => host.addEventListener(type, () => { finger.on = false; }));
    stage.every((t, dt, light) => {
      if (finger.on && !pouring) { stir(dt); finger.vx *= .85; finger.vy *= .85; }
      step(dt); draw(t, light); if (rain) pourRain(dt, light);
    });
    return {
      pour(count = 330) { pouring = true; finger.on = false; queue = count; shower(230); },
      dissolve: (duration = 1.9) => gsap.to(rise, { v: 1, duration, ease: 'power1.inOut' }),
      _peek: () => ({ list, distant, heap, rise })
    };
  }

  return { load, scene, mount };
})();
