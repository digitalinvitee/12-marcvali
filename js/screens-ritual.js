/* Screens 01–06. Each returns { cls, html, mount(root) }; mount may return a function that is called when the page is left. */
window.Screens = window.Screens || {};

window.UI = {
  $: (sel, root = document) => root.querySelector(sel),
  $$: (sel, root = document) => [...root.querySelectorAll(sel)],
  esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  soundButton: () => `<button class="icon-btn" data-action="sound" aria-pressed="${Sound.enabled()}" aria-label="${Sound.enabled() ? T.soundOff : T.soundOn}">${Icons.ui(Sound.enabled() ? 'sound' : 'mute')}</button>`,
  /* seen only while something has not reached the account yet */
  syncButton: () => `<button class="icon-btn sync" data-action="sync" data-state="${Sync.state()}" aria-label="${T.sync.sign}" ${Sync.state() === 'clean' ? 'hidden' : ''}>${Icons.ui('cloud')}</button>`,
  /* the right corner: the state of saving, the person and the language where they belong, and the music */
  corner: () => {
    const name = App.route.split('/')[0], open = App.open(name), signed = Access.signedIn();
    return `<span class="corner">${UI.syncButton()}${name !== 'account' && name !== 'signIn' && (open || signed && !Store.whole()) && Cloud.configured() ? `<a class="icon-btn" href="#${signed ? 'account' : 'signIn'}" aria-label="${signed ? T.me : T.gate.signIn}">${Icons.ui('profile')}</a>` : ''}
      ${open || name === 'profile' ? `<button class="icon-btn tongue" data-action="language" lang="${T === COPY.ka ? 'en' : 'ka'}" aria-label="${T.otherLang}">${T.otherLangShort}</button>` : ''}${UI.soundButton()}</span>`;
  },
  /* a page without a way back carries the name instead */
  topbar: (back, float = false, word = '') => `<header class="topbar${float ? ' float' : ''}">
    ${back ? `<a class="icon-btn${word && ' worded'}" href="#${back}" data-up ${word ? '' : `aria-label="${T.back}"`}>${Icons.ui('back')}${word && `<span>${word}</span>`}</a>` : `<span class="brand">${T.brand}</span>`}${UI.corner()}</header>`,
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
  nav: current => `<nav class="nav" aria-label="${T.nav}">${[['dashboard', 'home', 'home'], ['wishes', 'wishes', 'wishes'], ['journal', 'book', 'journal'], ['profile', 'profile', 'profile']]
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
  /* "saved" is said only when the account has it; until then the page says where the text is */
  kept(el, done) {
    const turn = el.turn = (el.turn || 0) + 1;
    el.textContent = T.sync.saving; el.classList.remove('error');
    Sync.arrived(8000).then(there => { if (el.turn === turn) el.textContent = there ? done : T.sync.here; });
  },
  arrived: done => Sync.arrived(6000).then(there => toast(there ? done : T.sync.here)),
  states: () => Store.IDS.map(id => { const w = Store.wish(id); return !w ? (Store.draft(id) ? 'draft' : 'empty') : w.status === 'done' ? 'done' : 'saved'; }),
};

/* 01. Whoever has already begun goes on from here; the way under the table stays open for a second look. */
Screens.intro = () => {
  const begun = Journey.begun(), count = Store.count(), whole = begun && count === 12, br = list => list.join('<br>');
  const table = T.night.table, returning = PWA.installed() && Access.state() === 'guest' && Cloud.configured();   // the app on the home screen, opened for the first time
  return {
    cls: 'night full photo lamplit',
    html: `${UI.topbar(Store.whole() ? 'dashboard' : '', true, T.home.title)}
      <div class="scene">${Scenes.nightScene()}</div>
      <div class="body under">
        <h1 class="hero">${br(T.night.title)}</h1>
        ${begun ? `<p class="lead">${whole ? T.milestones[12] : count ? T.wish.kept(count) : T.resume.draft}</p>
        <div class="actions">${UI.sign(whole ? T.resume.all : T.resume.action, `href="#${whole ? 'grapes' : 'wishEditor/' + Journey.resume()}" data-resume`)}${UI.link(table, 'href="#underTable" data-table')}</div>`
        : `<p class="lead">${br(T.night.lead)}</p>
        <div class="actions">${UI.sign(table, 'href="#underTable" data-table')}${returning ? UI.link(T.gate.signIn, 'href="#signIn"') : ''}</div>`}
      </div>`,
    mount(root) {
      const night = Scenes.mountNight(root), screen = UI.$('.screen', root);
      Scenes.ignite(night, !App.lit); App.lit = true;
      UI.glint(root, night);
      UI.$('[data-resume]', root)?.addEventListener('click', () => Journey.freshen());
      UI.$('[data-table]', root).addEventListener('click', e => {
        if (e.ctrlKey || e.metaKey || Motion.calm) return;
        e.preventDefault();
        Scenes.descend(night, screen, () => { App.carry = 'above'; go('underTable'); });
      });
    }
  };
};

/* 02. From here on the way is private: the bunch for those whose year is open, the gate for everybody else. */
const onward = () => (Access.state() === 'active' ? 'grapes' : 'unlock');
Screens.underTable = () => ({
  cls: 'night full photo lamplit',
  html: `${UI.topbar('intro', true)}
    <div class="scene">${Scenes.tableScene()}</div>
    <div class="body under">
      <h1 class="hero">${T.table.title}</h1>
      <p class="lead">${T.table.lead.join('<br>')}</p>
      ${UI.sign(T.table.go, `href="#${onward()}"`)}
    </div>`,
  mount(root) {
    const table = Scenes.mountTable(root), screen = UI.$('.screen', root);
    Scenes.ignite(table, false);
    Scenes.emerge(table, screen, App.arrived === 'above');
    UI.glint(root, table);
    UI.$('.sign', root).addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      if (Motion.calm) { go(onward()); return; }
      Scenes.approach(table, screen, () => go(onward()));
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
        <h1 class="hero">${T.sealed.title}</h1>
        <p class="lead">${T.sealed.lead}</p>
        <p class="tally complete"><span class="month"></span><span>${T.bunch.of(count)}</span></p>
        ${UI.sign(T.home.title, 'href="#dashboard"')}`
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
    html: `${Store.whole() ? UI.topbar('dashboard', true, T.home.title) : UI.topbar('underTable', true)}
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
        <h1 class="headline">${T.lentils.title.join('<br>')}</h1>
        <p class="lead">${T.lentils.lead}</p>
        <p class="caption">${T.lentils.why}</p>
        <p class="error" role="alert"></p>
        ${UI.sign(T.lentils.go, 'type="button" data-seal', 'button')}
      </div>`,
    mount(root) {
      const stage = UI.$('.scene', root), button = UI.$('[data-seal]', root), error = UI.$('.error', root);
      let lastSound = 0;
      const rustle = () => { if (Date.now() - lastSound > 900) { Sound.play('lentils'); lastSound = Date.now(); } };
      const heap = Lentils.mount(root, rustle);
      Motion.enter(UI.$$('.body > *', root), { stagger: .09 });

      button.addEventListener('click', async () => {
        // the seal is written first; the ceremony only follows a verified save
        if (!Store.seal()) { error.textContent = T.saveFailed; return; }
        button.disabled = true;
        const there = await Sync.arrived(2500);
        if (!root.contains(stage)) return;   // the page was left meanwhile
        if (!there) toast(T.sync.here);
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
        <h1 class="headline">${T.ending.title.join('<br>')}</h1>
        <p class="lead">${T.ending.lead.join('<br>')}</p>
        <div class="actions">${UI.sign(T.home.title, `href="#${PWA.first() ? 'install' : 'dashboard'}"`)}${UI.link(T.ending.share, 'href="#share"', { icon: 'share' })}</div>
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
