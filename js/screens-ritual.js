/* Screens 01–06. Each returns { cls, html, mount(root) }; mount may return a function that is called when the page is left. */
window.Screens = window.Screens || {};

window.UI = {
  $: (sel, root = document) => root.querySelector(sel),
  $$: (sel, root = document) => [...root.querySelectorAll(sel)],
  esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  soundButton: () => `<button class="icon-btn" data-action="sound" aria-pressed="${Sound.enabled()}" aria-label="${Sound.enabled() ? 'მუსიკის გამორთვა' : 'მუსიკის ჩართვა'}">${Icons.ui(Sound.enabled() ? 'sound' : 'mute')}</button>`,
  /* a page without a way back carries the name instead */
  topbar: (back, float = false, word = '') => `<header class="topbar${float ? ' float' : ''}">
    ${back ? `<a class="icon-btn${word && ' worded'}" href="#${back}" data-up ${word ? '' : 'aria-label="უკან"'}>${Icons.ui('back')}${word && `<span>${word}</span>`}</a>` : `<span class="brand">${T.brand}</span>`}${window.UI.soundButton()}</header>`,
  /* The main action of a page: the wax seal and the words. Everything else is a quiet line of words, some with a sign. */
  sign: (label, attrs, tag = 'a') => `<${tag} class="sign" ${attrs}>${UI.seal()}<span>${label}</span></${tag}>`,
  link: (label, attrs, { icon = '', tag = 'a' } = {}) => `<${tag} class="link" ${attrs}>${icon && Icons.ui(icon)}<span>${label}</span></${tag}>`,
  /* month on the left, a fact on the right */
  tally: (i, right = '') => `<p class="tally"><span class="month">${Icons.month(i)}${T.months[i]}</span><span>${right}</span></p>`,
  /* The owner's wax seal with a bunch of exactly twelve grapes (tools/cut-seal.html cuts both pictures). */
  seal: () => '<span class="seal" aria-hidden="true"><img src="art/seal.webp" alt="" draggable="false"><img class="gleam" src="art/seal-gleam.webp" alt="" draggable="false"></span>',
  /* The flame of the scene glints on the seal. */
  glint: (root, { stage, flame }) => {
    const gleam = UI.$('.gleam', root);
    stage.every((t, dt, light) => { const lit = flame.grow * light; gleam.style.opacity = Math.min(1, lit * lit * .85).toFixed(3); });
  },
  berry: (i, state) => `<span class="dot ${state}" style="--col:${Art.SPOTS[i][6] % 3}; --row:${Math.floor(Art.SPOTS[i][6] / 3)}" aria-hidden="true"></span>`,
  /* the four rooms of the app. They stand under every page of the year, and never under the night, the lentils or a page for writing. */
  nav: current => `<nav class="nav" aria-label="მთავარი ნავიგაცია">${[['dashboard', 'home', 'home'], ['wishes', 'wishes', 'wishes'], ['journal', 'book', 'journal'], ['profile', 'profile', 'profile']]
    .map(([route, icon, name]) => `<a href="#${route}"${route === current ? ' aria-current="page"' : ''}>${Icons.ui(icon)}<span>${T.tabs[name]}</span></a>`).join('')}</nav>`,
  /* numbers said in one breath, not in boxes */
  facts: list => `<div class="facts">${list.map(([n, word]) => `<div><b>${n}</b><span class="caption">${word}</span></div>`).join('')}</div>`,
  heading: (title, lead = '') => `<div><h1 class="headline">${title}</h1>${lead && `<p class="lead">${lead}</p>`}</div>`,
  /* the words of a wish: once sealed, always the ones that were sealed */
  words: w => Store.isSealed() && w.sealedText || w.text,
  /* empty, draft, none, progress or done: a key of T.status */
  status: id => { const w = Store.wish(id); return w ? w.status : Store.draft(id) ? 'draft' : 'empty'; },
  /* every open text on the page; saveAll writes them down and tells whether all of them really arrived */
  open: new Set(),
  saveAll: () => [...UI.open].map(flush => flush()).every(Boolean) && Store.settled(),
  /* Text that is saved by itself: a moment after the last key, and at the latest when the page is left. */
  keeper(save, pause = 400) {
    let timer = 0, dirty = false;
    const flush = () => { clearTimeout(timer); if (dirty) dirty = !save(); return !dirty; };   // what could not be saved stays marked
    const hide = () => { if (document.hidden) flush(); };
    document.addEventListener('visibilitychange', hide); addEventListener('pagehide', flush); UI.open.add(flush);
    return {
      flush, touch() { dirty = true; clearTimeout(timer); timer = setTimeout(flush, pause); }, drop() { dirty = false; clearTimeout(timer); },
      stop() { UI.open.delete(flush); document.removeEventListener('visibilitychange', hide); removeEventListener('pagehide', flush); if (!flush()) toast(T.saveFailed); }
    };
  },
  states: () => Store.IDS.map(id => { const w = Store.wish(id); return !w ? (Store.draft(id) ? 'draft' : 'empty') : w.status === 'done' ? 'done' : 'saved'; }),
};

/* 01. Whoever has already begun goes on from here; the way under the table stays open for a second look. */
Screens.intro = () => {
  const begun = Journey.begun(), count = Store.count(), whole = begun && count === 12;
  const table = 'შეძვერი მაგიდის ქვეშ', arrived = PWA.installed() && !Store.kept();   // the app on the home screen, opened for the first time
  return {
    cls: 'night full photo lamplit',
    html: `${UI.topbar(count || Store.isSealed() ? 'dashboard' : '', true, T.home.title)}
      <div class="scene">${Scenes.nightScene()}</div>
      <div class="body under">
        <h1 class="hero">წელიწადის ყველაზე<br>ჯადოსნურ ღამეს...</h1>
        ${begun ? `<p class="lead">${whole ? T.milestones[12] : count ? T.wish.kept(count) : T.resume.draft}</p>
        <div class="actions">${UI.sign(whole ? T.resume.all : T.resume.action, `href="#${whole ? 'grapes' : 'wishEditor/' + Journey.resume()}" data-resume`)}${UI.link(table, 'href="#underTable" data-table')}</div>`
        : `<p class="lead">12 მარცვალი. 12 სურვილი.<br>წელი, რომელსაც თავად შექმნი.</p>
        <div class="actions">${UI.sign(table, 'href="#underTable" data-table')}${arrived ? '' : UI.link(T.pwa.add, `href="#install" data-install ${PWA.offer() ? '' : 'hidden'}`)}</div>
        ${arrived ? `<div class="again"><p class="caption">${T.backup.ask}</p>${Backup.link(T.backup.load)}</div>` : ''}`}
      </div>`,
    mount(root) {
      const night = Scenes.mountNight(root), screen = UI.$('.screen', root);
      Scenes.ignite(night, !App.lit); App.lit = true;
      UI.glint(root, night); Backup.wire(root);
      UI.$('[data-resume]', root)?.addEventListener('click', () => Journey.freshen());
      UI.$('[data-table]', root).addEventListener('click', e => {
        if (e.ctrlKey || e.metaKey || Motion.calm) return;
        e.preventDefault();
        Scenes.descend(night, screen, () => { App.carry = 'above'; go('underTable'); });
      });
    }
  };
};

/* 02 */
Screens.underTable = () => ({
  cls: 'night full photo lamplit',
  html: `${UI.topbar('intro', true)}
    <div class="scene">${Scenes.tableScene()}</div>
    <div class="body under">
      <h1 class="hero">აქ მხოლოდ შენ ხარ.</h1>
      <p class="lead">ერთი წამით ყველაფერი დაივიწყე.<br>დაფიქრდი იმაზე,<br>რაც ყველაზე მეტად გინდა.</p>
      ${UI.sign('დავიწყოთ', 'href="#grapes"')}
    </div>`,
  mount(root) {
    const table = Scenes.mountTable(root), screen = UI.$('.screen', root);
    Scenes.ignite(table, false);
    Scenes.emerge(table, screen, App.arrived === 'above');
    UI.glint(root, table);
    UI.$('.sign', root).addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      if (Motion.calm) { go(PWA.first() ? 'install/start' : 'grapes'); return; }
      Scenes.approach(table, screen, () => go(PWA.first() ? 'install/start' : 'grapes'));
    });
  }
});

/* 03. One bunch, three moments: wishes are being gathered, all twelve are here, or the year is sealed. */
Screens.grapes = () => {
  const count = Store.count(), states = UI.states(), sealed = Store.isSealed(), whole = count === 12 && !sealed;
  const resting = Journey.resting(), next = Store.IDS.indexOf(Journey.resume());   // the grape whose turn it is
  const justSaved = App.flash; App.flash = undefined;
  const name = i => i >= 0 ? Icons.month(i) + T.months[i] : '';
  const br = list => list.join('<br>');
  const words = sealed ? `
        <h1 class="hero">თორმეტივე აქ არის.</h1>
        <p class="lead">შეეხე მარცვალს და გაიხსენე.</p>
        <p class="tally complete"><span class="month"></span><span>${T.bunch.of(count)}</span></p>
        ${UI.sign(`ჩემი ${CONFIG.year}`, 'href="#dashboard"')}`
    : whole ? `
        <h1 class="hero">${br(T.complete.title)}</h1>
        <p class="lead">${br(T.complete.lead)}</p>
        <div class="actions">${UI.sign(T.complete.action, 'href="#lentilRitual"')}${UI.link(T.complete.review, 'href="#wishes/review"')}</div>`
    : `
        <h1 class="hero">${br(T.bunch.title)}</h1>
        <p class="lead">${resting ? T.bunch.rest : T.bunch.lead}</p>
        <p class="tally"><span class="month">${name(next)}</span><span>${T.bunch.of(count)}</span></p>
        <p class="caption">${br(T.bunch.months)}</p>
        ${Journey.begun() || resting ? UI.sign(T.resume.action, `href="#wishEditor/${Store.IDS[next]}" data-resume`) : ''}`;
  return {
    cls: 'night full lamplit',
    html: `${count || sealed ? UI.topbar('dashboard', true, T.home.title) : UI.topbar('underTable', true)}
      <div class="scene vineyard"><div class="cluster-wrap">${Cluster.html(states, { interactive: true, months: T.months, active: next })}</div></div>
      <div class="body under">${words}
      </div>`,
    mount(root) {
      const tip = UI.$('.tally .month', root), grapes = UI.$$('.grape', root), last = App.arrived?.last;
      let bunch = null;
      const place = i => {
        const box = UI.$('.cluster-wrap', root).getBoundingClientRect(), g = grapes[i].getBoundingClientRect();
        return { x: g.left + g.width / 2 - box.left, y: g.top + g.height / 2 - box.top };
      };
      Cluster.mount(root, states, {}, api => {
        bunch = api;
        if (next >= 0) { // the grape whose turn it is: lit from inside, breathing, a soft light wandering over it
          Object.assign(api.berries[next], { glow: .34, wake: 1 });
          if (Motion.calm || !window.gsap) api.redraw(); else gsap.to(api.berries[next], { glow: .12, wake: .7, duration: 2.1, delay: .9, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        }
        if (last !== undefined) { // the twelfth grape, just turned to gold, joins the others; then the light goes through all of them
          api.nudge(last, .9);
          if (!Motion.calm && window.gsap) gsap.fromTo(api.berries[last], { glow: .95 }, { glow: 0, duration: 1.6, ease: 'power2.out' });
          Dust.burst(UI.$('.cluster-wrap', root), { ...place(last), count: 46, reach: 130, life: 2 });
          Cluster.sweep(api, .7);
        } else if (justSaved !== undefined) {
          const b = api.berries[justSaved];
          api.nudge(justSaved, .8);
          if (!Motion.calm && window.gsap) gsap.fromTo(b, { glow: .9 }, { glow: 0, duration: 1.8, ease: 'power2.out' });
          Dust.burst(UI.$('.cluster-wrap', root), { ...place(justSaved), count: 34, reach: 90, life: 1.7 });
        } else if (whole) Cluster.sweep(api, .5);
        else if (!App.met) Cluster.arrive(api);
        App.met = true;
      });
      if (last !== undefined) Motion.enter(UI.$$('.hero, .lead, .actions > *', root), { delay: .6, stagger: .14, duration: .7 });
      let leaving = false;
      const open = i => {
        if (leaving) return;
        leaving = true;
        bunch?.nudge(i, .5);
        Cluster.approach(root, i, bunch, at => { App.carry = at && { grape: at }; go(sealed ? `wishDetail/${Store.IDS[i]}` : `wishEditor/${Store.IDS[i]}`); });
      };
      Cluster.wire(root, open, (i, on) => { if (tip) tip.innerHTML = name(on ? i : next); bunch?.hover(i, on); });
      UI.$('[data-resume]', root)?.addEventListener('click', e => {
        Journey.freshen();
        if (e.ctrlKey || e.metaKey) return;
        e.preventDefault(); open(next);
      });
      if (count >= 11 && !sealed) Lentils.load();
    }
  };
};

/* 04: js/editor.js */

/* 05 */
Screens.lentilRitual = () => {
  if (Store.count() < 12) return Screens.grapes();
  if (Store.isSealed()) return Screens.ritualComplete();
  return {
    cls: 'night full photo',
    html: `${UI.topbar('grapes', true)}
      <div class="scene">${Lentils.scene()}</div>
      <div class="body under">
        <h1 class="headline">შენი 12 სურვილი<br>მზადაა.</h1>
        <p class="lead">ახლა დროა, ისინი დალუქო.</p>
        <p class="caption">გადაუსვი თითი ოსპს ან პირდაპირ შეეხე ღილაკს. დალუქვის შემდეგ სურვილის თავდაპირველი ტექსტი აღარ შეიცვლება.</p>
        <p class="error" role="alert"></p>
        ${UI.sign('ოსპით დალუქვა', 'type="button" data-seal', 'button')}
      </div>`,
    mount(root) {
      const stage = UI.$('.scene', root), button = UI.$('[data-seal]', root), error = UI.$('.error', root);
      let lastSound = 0;
      const rustle = () => { if (Date.now() - lastSound > 900) { Sound.play('lentils'); lastSound = Date.now(); } };
      const heap = Lentils.mount(root, rustle);
      Motion.enter(UI.$$('.body > *', root), { stagger: .09 });

      button.addEventListener('click', () => {
        // the seal is written first; the ceremony only follows a verified save
        if (!Store.seal()) { error.textContent = T.saveFailed; return; }
        button.disabled = true;
        Sound.play('lentils');
        Motion.leave(tl => {
          tl.to(UI.$$('.body, .topbar', root), { autoAlpha: 0, y: 12, duration: .5, ease: 'power1.in' }, 0);
          heap.pour();
          tl.call(() => heap.dissolve(1.9), null, 1.9)
            .to(stage, { autoAlpha: 0, duration: .5, ease: 'power1.in' }, 3.5);
        }, () => { App.carry = 'sealed'; go('ritualComplete'); });
      });
    }
  };
};

/* 06 */
Screens.ritualComplete = () => {
  if (!Store.isSealed()) return Screens.grapes();
  return {
    cls: 'night full',
    html: `${UI.topbar('', true)}
      <div class="scene vineyard"><div class="cluster-wrap">${Cluster.html(UI.states(), { id: 'rc-' })}${Art.particles(22)}</div></div>
      <div class="body under">
        <h1 class="headline">ჩაფიქრებულია.<br>ახლა ყველაფერი იწყება.</h1>
        <p class="lead">შენი სურვილები აქ დარჩება.<br>დაუბრუნდი მათ, როცა დაგჭირდება შეხსენება, რისკენ მიდიხარ.</p>
        <div class="actions">${UI.sign(`ჩემი ${CONFIG.year}`, 'href="#dashboard"')}${UI.link('გაუზიარე, რომ ჩაიფიქრე', 'href="#share"', { icon: 'share' })}</div>
      </div>`,
    mount(root) {
      const fresh = App.arrived === 'sealed', { sealed } = Grapes3D.LEVEL;
      Sound.play('complete');
      Cluster.mount(root, UI.states(), { level: fresh ? .5 : sealed }, bunch => {
        if (!fresh) return;
        Cluster.gild(bunch.berries, sealed, { duration: 1.3, stagger: .08, delay: .1, edge: .6 });
        const wrap = UI.$('.cluster-wrap', root);
        Dust.burst(wrap, { x: wrap.clientWidth / 2, y: wrap.clientHeight * .5, count: 90, reach: 230, life: 3 });
      });
      if (fresh) Motion.enter(UI.$$('.body > *', root), { delay: .6, stagger: .14, duration: .7 });
    }
  };
};
