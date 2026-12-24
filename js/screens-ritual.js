/* Screens 01–06. Each returns { cls, html, mount(root) }. */
window.Screens = window.Screens || {};

window.UI = {
  $: (sel, root = document) => root.querySelector(sel),
  $$: (sel, root = document) => [...root.querySelectorAll(sel)],
  esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  soundButton: () => `<button class="icon-btn" data-action="sound" aria-pressed="${Sound.enabled()}" aria-label="${Sound.enabled() ? 'მუსიკის გამორთვა' : 'მუსიკის ჩართვა'}">${Icons.ui(Sound.enabled() ? 'sound' : 'mute')}</button>`,
  /* a page without a way back carries the name instead */
  topbar: (back, float = false) => `<header class="topbar${float ? ' float' : ''}">
    ${back ? `<a class="icon-btn" href="#${back}" aria-label="უკან">${Icons.ui('back')}</a>` : `<span class="brand">${T.brand}</span>`}${window.UI.soundButton()}</header>`,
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
  states: () => Store.IDS.map(id => { const w = Store.wish(id); return !w ? 'empty' : w.status === 'done' ? 'done' : 'saved'; }),
};

/* 01 */
Screens.intro = () => {
  return {
    cls: 'night full photo lamplit',
    html: `${UI.topbar('', true)}
      <div class="scene">${Scenes.nightScene()}</div>
      <div class="body under">
        <h1 class="hero">წელიწადის ყველაზე<br>ჯადოსნურ ღამეს...</h1>
        <p class="lead">12 მარცვალი. 12 სურვილი.<br>წელი, რომელსაც თავად შექმნი.</p>
        ${UI.sign('შეძვერი მაგიდის ქვეშ', 'href="#underTable"')}
      </div>`,
    mount(root) {
      const night = Scenes.mountNight(root), screen = UI.$('.screen', root);
      Scenes.ignite(night, !App.lit); App.lit = true;
      UI.glint(root, night);
      UI.$('.sign', root).addEventListener('click', e => {
        if (e.ctrlKey || e.metaKey || Motion.calm || !Cloth.ready()) return;
        e.preventDefault();
        Scenes.descend(night, screen, () => { App.carry = Cloth.active() ? 'cloth' : null; go('underTable'); });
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
    Scenes.emerge(table, screen, App.arrived === 'cloth');
    UI.glint(root, table);
    UI.$('.sign', root).addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || Motion.calm) return;
      e.preventDefault();
      Scenes.approach(table, screen, () => go('grapes'));
    });
  }
});

/* 03 */
Screens.grapes = () => {
  const count = Store.count(), states = UI.states();
  const next = states.indexOf('empty');
  const justSaved = App.flash; App.flash = undefined;
  const sealed = Store.isSealed();
  const name = i => i >= 0 ? Icons.month(i) + T.months[i] : '';
  const [target, label] = sealed ? ['dashboard', `ჩემი ${CONFIG.year}`] : ['lentilRitual', 'სურვილების დალუქვა'];
  return {
    cls: 'night full lamplit',
    html: `${UI.topbar(sealed ? 'dashboard' : 'underTable', true)}
      <div class="scene vineyard"><div class="cluster-wrap">${Cluster.html(states, { interactive: true, months: T.months, active: next })}</div></div>
      <div class="body under">
        <h1 class="hero">${count === 12 ? 'თორმეტივე აქ არის.' : 'თორმეტი მარცვალი'}</h1>
        <p class="lead">${sealed ? 'შეეხე მარცვალს და გაიხსენე.' : count === 12 ? 'შეეხე მარცვალს,<br>თუ რამის შეცვლა გინდა.' : 'შეეხე მარცვალს და ჩაიფიქრე.'}</p>
        <p class="tally${count === 12 ? ' complete' : ''}"><span class="month" aria-live="polite">${name(next)}</span><span>${count} / 12 სურვილი</span></p>
        ${count === 12 ? UI.sign(label, `href="#${target}"`) : '<p class="caption">თვე შენი დასაფიქრებელი წერტილია და არა სურვილის ვადა.</p>'}
      </div>`,
    mount(root) {
      const tip = UI.$('.tally .month', root), grapes = UI.$$('.grape', root);
      let bunch = null;
      const place = i => {
        const box = UI.$('.cluster-wrap', root).getBoundingClientRect(), g = grapes[i].getBoundingClientRect();
        return { x: g.left + g.width / 2 - box.left, y: g.top + g.height / 2 - box.top };
      };
      Cluster.mount(root, states, {}, api => {
        bunch = api;
        if (next >= 0) { // the next month waits, glowing softly
          api.berries[next].glow = .42;
          if (Motion.calm || !window.gsap) api.redraw(); else gsap.to(api.berries[next], { glow: .16, duration: 1.9, delay: 1.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        }
        if (justSaved !== undefined) {
          const b = api.berries[justSaved];
          api.nudge(justSaved, .8);
          if (!Motion.calm && window.gsap) gsap.fromTo(b, { glow: .9 }, { glow: 0, duration: 1.8, ease: 'power2.out' });
          Dust.burst(UI.$('.cluster-wrap', root), { ...place(justSaved), count: 34, reach: 90, life: 1.7 });
        } else if (!App.met) Cluster.arrive(api);
        App.met = true;
      });
      grapes.forEach(g => {
        const i = Number(g.dataset.month);
        const open = () => {
          bunch?.nudge(i);
          Cluster.approach(root, i, () => go(Store.isSealed() ? `wishDetail/${Store.IDS[i]}` : `wishEditor/${Store.IDS[i]}`));
        };
        g.addEventListener('click', open);
        g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
        ['pointerenter', 'focus'].forEach(type => g.addEventListener(type, () => { tip.innerHTML = name(i); bunch?.hover(i, true); }));
        ['pointerleave', 'blur'].forEach(type => g.addEventListener(type, () => { tip.innerHTML = name(next); bunch?.hover(i, false); }));
      });
      if (count >= 11 && !sealed) Lentils.load();
    }
  };
};

/* 04 */
Screens.wishEditor = id => {
  const i = Store.IDS.indexOf(id);
  if (i < 0) return Screens.grapes();
  if (Store.isSealed()) return Screens.wishDetail(id);
  const saved = Store.wish(id), draft = Store.edition().drafts[id];
  const text = draft ? draft.text : saved?.text || '';
  const step = draft ? draft.step : saved?.step || '';
  return {
    cls: 'night',
    html: `${UI.topbar('grapes')}
      <form class="body" novalidate>
        ${SoloGrape.html(i, saved?.status === 'done')}
        ${UI.tally(i, `${i + 1} / 12`)}
        <h1 class="headline">ჩაიფიქრე, რომ ახდეს.</h1>
        <label class="field"><span>ჩემი სურვილი</span>
          <textarea class="input wish" name="wish" rows="2" maxlength="280" placeholder="ჩემი ყველაზე დიდი სურვილია...">${UI.esc(text)}</textarea></label>
        <label class="field"><span>ერთი პატარა ნაბიჯი ამ სურვილისკენ <small>(არასავალდებულო)</small></span>
          <input class="input" name="step" maxlength="160" autocomplete="off" placeholder="რისი გაკეთება შემიძლია?" value="${UI.esc(step)}"></label>
        <p class="error" role="alert"></p>
        <div class="actions">${UI.sign('შენახვა და გაგრძელება', 'type="submit"', 'button')}${UI.link('მოგვიანებით შევავსებ', 'type="button" data-later', { tag: 'button' })}</div>
      </form>`,
    mount(root) {
      const form = UI.$('form', root), error = UI.$('.error', root), level = Grapes3D.LEVEL[saved ? 'saved' : 'empty'];
      let berry = null;
      // the longer the thought, the warmer the grape
      const warm = () => {
        if (!berry) return;
        const glow = .05 + .36 * (1 - Math.exp(-form.wish.value.trim().length / 34));
        if (Motion.calm || !window.gsap) { berry.glow = glow; solo.redraw(); } else gsap.to(berry, { glow, duration: .9, ease: 'power2.out', overwrite: 'auto' });
      };
      let solo = null;
      SoloGrape.mount(root, i, level, (api, b) => { solo = api; berry = b; warm(); });
      Motion.enter(UI.$$('form > *:not(.solo)', root), { y: 10, stagger: .05, duration: .5 });
      const keepDraft = () => {
        const value = { text: form.wish.value, step: form.step.value };
        const unchanged = value.text === (saved?.text || '') && value.step === (saved?.step || '');
        const ok = Store.commit(ed => { if (unchanged) delete ed.drafts[id]; else ed.drafts[id] = value; });
        if (!ok) error.textContent = T.saveFailed;
      };
      form.addEventListener('input', () => { error.textContent = ''; keepDraft(); warm(); });
      form.addEventListener('focusin', e => setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300));
      UI.$('[data-later]', root).addEventListener('click', () => go('grapes'));
      form.addEventListener('submit', e => {
        e.preventDefault();
        if (!form.wish.value.trim()) { error.textContent = 'ჩაწერე სურვილი, რომ შევინახოთ.'; form.wish.focus(); return; }
        if (!Store.saveWish(id, form.wish.value, form.step.value)) { error.textContent = T.saveFailed; return; }
        App.flash = i;
        if (!saved && Store.count() === 12) { Sound.play('complete'); toast('თორმეტივე სურვილი შენახულია.'); }
        else { Sound.play('save'); toast('სურვილი შენახულია.'); }
        document.activeElement?.blur();
        Motion.leave(tl => {
          if (!berry) { tl.to({}, { duration: .01 }); return; }
          solo.nudge(0, 1.4);
          Dust.burst(UI.$('.solo', root), { x: 75, y: 84, count: 46, reach: 120, life: 1.4 });
          if (!saved) tl.add(Cluster.gild([berry], Grapes3D.LEVEL.saved, { duration: .8 }), 0);
          tl.to(UI.$$('form > *:not(.solo)', root), { autoAlpha: 0, duration: .35 }, .1)
            .to(UI.$('.solo', root), { autoAlpha: 0, scale: .7, y: 60, duration: .4, ease: 'power2.in' }, .7);
        }, () => go('grapes'));
      });
    }
  };
};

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
      const fresh = App.arrived === 'sealed', { saved, sealed } = Grapes3D.LEVEL;
      Sound.play('complete');
      Cluster.mount(root, UI.states(), { level: fresh ? saved : sealed }, bunch => {
        if (!fresh) return;
        Cluster.gild(bunch.berries, sealed, { duration: 1.5, stagger: .11, delay: .25, edge: .6 });
        const wrap = UI.$('.cluster-wrap', root);
        Dust.burst(wrap, { x: wrap.clientWidth / 2, y: wrap.clientHeight * .5, count: 90, reach: 230, life: 3 });
      });
      if (fresh) Motion.enter(UI.$('.body > *', root), { delay: 1, stagger: .22, duration: 1 });
    }
  };
};
