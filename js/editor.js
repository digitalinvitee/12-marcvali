/* 04: writing the wishes, one after another on one page.
   The page is built once. Going on to the next grape only changes what it says, so the keyboard stays open,
   the browser history keeps a single step and nothing is loaded twice. Every wish is safe in Store before anything moves. */
(() => {
  const { $, $$, esc, sign, link } = UI;
  const PAUSE = 400;         // ms without a key before a draft is written
  const KEYBOARD = 120;      // px that disappear when a phone opens its keyboard

  Screens.wishEditor = first => {
    if (!Store.IDS.includes(first)) return Screens.grapes();
    if (Store.isSealed()) return Screens.wishDetail(first);
    const W = T.wish;
    return {
      cls: 'night writing',
      html: `<header class="topbar"><a class="icon-btn" data-back href="#grapes" aria-label="${T.back}">${Icons.ui('back')}</a>
          <p class="month" data-month></p><span class="corner">${UI.syncButton()}${UI.soundButton()}</span><button type="button" class="link pass" data-skip><span>${W.skip}</span></button></header>
        <form class="body" novalidate>
          <div class="leaf">
            <div class="row12"><div class="garland" role="img">${Store.IDS.map((_, i) => UI.berry(i, 'empty')).join('')}</div>
              <p class="kept" data-kept></p></div>
            <div class="meet">${SoloGrape.html(Store.IDS.indexOf(first))}
              <div class="ask" data-words><h1 class="headline" data-ask></h1><p class="caption" data-anything>${W.anything}</p></div></div>
            <label class="field" data-words><span>${W.label}</span>
              <textarea class="input wish" name="wish" rows="2" placeholder="${W.hint}"></textarea></label>
            <div class="first-step" data-words>
              <button type="button" class="link" data-fold aria-controls="first-step">${Icons.ui('plus', 'more')}${Icons.ui('next', 'turn')}<span id="step-name"></span></button>
              <div class="fold" id="first-step"><div><textarea class="input" name="step" rows="1" aria-labelledby="step-name" placeholder="${W.stepHint}" enterkeyhint="done"></textarea></div></div>
            </div>
          </div>
          <div class="actions">
            <p class="error" role="alert"></p>
            ${sign('', 'type="submit"', 'button')}
            <div class="aside">${link(W.skip, 'type="button" data-skip', { tag: 'button' })}${link(W.bunch, 'href="#grapes" data-bunch')}</div>
          </div>
          <p class="sr" aria-live="polite" data-news></p>
        </form>`,
      mount: root => write(root, first)
    };
  };

  function write(root, first) {
    const W = T.wish, LEVEL = Grapes3D.LEVEL;
    const screen = $('.writing', root), form = $('form', root), host = $('.solo', root), meet = $('.meet', root), leaf = $('.leaf', root);
    const wish = form.elements.namedItem('wish'), step = form.elements.namedItem('step');
    const error = $('.error', root), kept = $('[data-kept]', root), news = $('[data-news]', root), go = $('.sign > span:last-child', root), fold = $('[data-fold]', root);
    const words = $$('[data-words]', root), dots = $$('.garland .dot', root);
    let id = first, i = 0;
    let dirty = false, timer = 0;     // text that is not in the draft yet
    let busy = false, still = false;  // a wish is on its way; typing waits until the next page is there
    let failed = false, sending = false, saying = 0;
    let solo = null, berry = null, spare = null;
    let there = true, gone = false;   // there: the last wish is in the account; gone: the page was left

    /* ---------- what the page says ---------- */
    const saved = () => Store.wish(id);
    const state = () => { const w = saved(); return w ? (w.status === 'done' ? 'done' : 'saved') : Store.tidy(wish.value) ? 'draft' : 'empty'; };
    const label = () => { go.textContent = sending ? T.sync.saving : failed ? W.retry : saved() ? W.saveEdit : Store.count() === 11 ? W.saveLast : W.save; };
    const complain = text => { error.textContent = text; };

    /* twelve small grapes; `later`: a grape that is still on its way to its place */
    function row(later = -1) {
      const states = UI.states(), count = Store.count() - (later >= 0 ? 1 : 0);
      dots.forEach((dot, k) => { dot.className = `dot ${k === later ? 'draft' : states[k]}${k === i ? ' now' : ''}`; });
      const said = there && !['waiting', 'error'].includes(Sync.state()) ? W.kept(count) : T.sync.keptHere(count);   // "saved" only when the account has it
      $('.garland', root).setAttribute('aria-label', `${said}. ${T.months[i]}`);
      if (!saying) kept.textContent = said;
    }
    /* a few warm words in the place of the number, and then the number again */
    function whisper(text) {
      clearTimeout(saying);
      kept.textContent = text; kept.classList.add('said');
      saying = setTimeout(() => { saying = 0; kept.classList.remove('said'); row(); }, 3400);
    }

    const grow = area => { if (CSS.supports('field-sizing', 'content')) return; area.style.height = 'auto'; area.style.height = area.scrollHeight + 'px'; };
    function unfold(open, focus) {
      const text = !!Store.tidy(step.value);
      $('.fold', root).classList.toggle('open', open);
      fold.setAttribute('aria-expanded', open);
      fold.classList.toggle('named', open || text);
      $('span', fold).textContent = open || text ? W.step : W.addStep;
      if (open) grow(step);
      if (focus) step.focus({ preventScroll: true });
    }

    /* ---------- the grape ---------- */
    // the longer the thought, the warmer the grape; its first grains of gold are only a promise
    const warmth = () => { const k = 1 - Math.exp(-wish.value.trim().length / 34), w = saved(); return { glow: .05 + .34 * k, gold: w ? LEVEL.saved : LEVEL.draft * Math.min(1, k * 1.6) }; };
    function warm() {
      if (!berry || busy) return;
      if (Motion.calm || !window.gsap) { Object.assign(berry, warmth()); solo.redraw(); } else gsap.to(berry, { ...warmth(), duration: .9, ease: 'power2.out', overwrite: 'auto' });
    }
    const dress = (b, scale) => Object.assign(b, Grapes3D.berry(Art.closeUp(i), i), { ox: 0, oy: 0, vx: 0, vy: 0, scale, front: 0, wake: saved() ? 0 : .55, shine: state() === 'done' ? 1 : 0, ...warmth() });
    const paint = () => { $('svg', host).outerHTML = Art.soloGrape(i, state()); };

    /* ---------- drafts ---------- */
    function flush() {
      clearTimeout(timer);
      if (dirty) dirty = !Store.setDraft(id, wish.value, step.value);
      return !dirty;
    }
    const keepDraft = () => { if (!flush()) complain(T.saveFailed); };

    /* ---------- one month on the page ---------- */
    function show(next, { hidden = false, later = -1 } = {}) {
      id = next; i = Store.IDS.indexOf(id);
      Journey.visit(id);
      const w = saved(), d = Store.draft(id), q = W.questions[i];
      if (document.activeElement === step) wish.focus({ preventScroll: true });
      wish.value = d ? d.text : w?.text || '';
      step.value = d ? d.step : w?.step || '';
      dirty = failed = false;
      $('[data-month]', root).innerHTML = Icons.month(i) + T.months[i];
      $('[data-ask]', root).innerHTML = q.ask.map(esc).join('<br>');
      $('[data-anything]', root).hidden = !(q.loose || Store.count() === 0);
      screen.classList.toggle('kept-wish', !!w);
      complain(''); label(); row(later); unfold(!!Store.tidy(step.value)); grow(wish); paint();
      leaf.scrollTop = 0;
      if (berry) { dress(berry, hidden ? 0 : 1); if (Motion.calm) solo.redraw(); }
      App.rename('wishEditor/' + id);
    }

    /* ---------- from one grape to the next ---------- */
    const inside = () => form.contains(document.activeElement);
    function settle() {
      busy = still = false;
      if (window.gsap) gsap.set([...words, host, $('svg', host)], { clearProps: 'opacity,transform' });
      if (berry) { spare.scale = 0; berry.scale = 1; if (Motion.calm) solo.redraw(); }
    }
    /* where the small grape hangs, in the measure of the big one */
    function target(k) {
      const box = host.getBoundingClientRect(), dot = dots[k].getBoundingClientRect(), unit = box.height / 112;
      const x = (dot.left + dot.width / 2 - box.left - box.width / 2) / unit, y = (dot.top + dot.height / 2 - box.top) / unit - 56;
      return { x: Math.max(-165, Math.min(165, x)), y: Math.max(-172, y), scale: dot.height * .44 / (41.5 * unit) };
    }

    /* gilded: the wish was saved, its grape turns to gold and flies to its place in the row. Otherwise the grape just steps aside. */
    function move(next, gilded, message) {
      const from = i, held = inside(), k = gilded && Store.count() === 1 ? 1.12 : 1;
      let there = false, landed = !gilded;
      const land = () => { if (landed) return; landed = true; row(); dots[from].classList.add('lands'); if (message) whisper(message); };
      const arrive = () => {
        if (there) return;
        there = true;
        if (berry) [berry, spare] = [spare, berry];
        show(next, { hidden: true, later: landed ? -1 : from });
        if (held) wish.focus({ preventScroll: true });
        still = false;
        news.textContent = [gilded && T.bunch.state.saved, T.months[i], W.questions[i].ask.join(' '), gilded && kept.textContent].filter(Boolean).join('. ').replace('?.', '?');
      };
      busy = still = true;
      if (window.gsap) { gsap.killTweensOf([berry, host, ...words].filter(Boolean)); gsap.set([host, ...words], { clearProps: 'opacity,transform' }); }
      Motion.leave(tl => {
        const at = gilded ? .44 * k : .2, old = berry, fresh = spare;
        tl.to(words, { opacity: 0, y: -8, duration: .2, ease: 'power1.in' }, gilded ? .14 : 0);
        if (old) {
          if (gilded) {
            tl.to(old, { gold: LEVEL.saved, duration: .38 * k, ease: 'power2.inOut' }, 0).to(old, { glow: .1, wake: 0, duration: .3 }, 0)
              .to(old, { front: 1, duration: .14 * k, ease: 'power2.out' }, 0).to(old, { front: 0, duration: .24 * k, ease: 'power2.in' }, .16 * k)
              .to(old, { ...target(from), duration: .36 * k, ease: 'power2.in' }, .36 * k);
          } else tl.to(old, { scale: 0, duration: .22, ease: 'power2.in' }, 0);
          tl.set(old, { scale: 0 }, gilded ? .73 * k : .23);
          tl.call(arrive, null, at).fromTo(fresh, { scale: 0 }, { scale: 1, duration: .38, ease: 'back.out(1.25)', immediateRender: false }, at + .01);
        } else {
          tl.to(host, { opacity: 0, scale: gilded ? .4 : .8, y: gilded ? -50 : 0, duration: .22, ease: 'power1.in' }, at - .22)
            .call(arrive, null, at).fromTo(host, { opacity: 0, scale: .8, y: 0 }, { opacity: 1, scale: 1, duration: .32, ease: 'power2.out', immediateRender: false }, at + .01);
        }
        if (gilded) tl.call(() => Dust.burst(meet, { ...middle(), count: k > 1 ? 30 : 20, reach: 105, life: 1.1 }), null, .16).call(land, null, .74 * k);
        tl.fromTo(words, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .3, ease: 'power2.out', immediateRender: false }, at + .05);
      }, () => { arrive(); land(); settle(); });
    }
    const middle = () => { const a = host.getBoundingClientRect(), b = meet.getBoundingClientRect(); return { x: a.left + a.width / 2 - b.left, y: a.top + a.height / 2 - b.top }; };

    /* out of the editor, with the grape glowing once */
    function part(route, { gilded = false, message = '', carry = null } = {}) {
      busy = still = true;
      if (message) whisper(message);
      Motion.leave(tl => {
        if (berry) {
          gsap.killTweensOf(berry);
          if (gilded) tl.to(berry, { gold: LEVEL.saved, duration: .5, ease: 'power2.inOut' }, 0).to(berry, { front: 1, duration: .18 }, 0).to(berry, { front: 0, duration: .34 }, .2);
          tl.fromTo(berry, { glow: berry.glow }, { glow: .5, duration: .22, yoyo: true, repeat: 1 }, 0);
        }
        tl.call(() => Dust.burst(meet, { ...middle(), count: gilded ? 30 : 12, reach: 110, life: 1.1 }), null, .1)
          .to(words, { opacity: 0, duration: .24, ease: 'power1.in' }, .12)
          .to([host, $('.actions', root)], { opacity: 0, duration: .24, ease: 'power1.in' }, gilded ? .66 : .34);
        if (gilded) tl.to({}, { duration: .05 }, .95);
      }, () => { App.carry = carry; App.leave(route); });
    }

    /* the page this one was opened from, unless that was the way in */
    const origin = () => { const from = history.state?.from; return from && !/^(intro|underTable|wishEditor|lentilRitual)/.test(from) ? from : 'grapes'; };

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (busy || Motion.busy) return;
      if (!Store.tidy(wish.value)) { complain(W.empty); wish.focus({ preventScroll: true }); return; }
      const known = screen.classList.contains('kept-wish');
      Store.sync();
      if (!known && saved()) { dirty = true; keepDraft(); screen.classList.add('kept-wish'); label(); row(); return; } // another tab was faster: its wish stays until this is confirmed
      const w = saved();
      if (w && Store.tidy(wish.value) === w.text && Store.tidy(step.value) === w.step) { Store.setDraft(id, w.text, w.step); dirty = false; App.leave(origin()); return; }
      clearTimeout(timer);
      if (!Store.saveWish(id, wish.value, step.value)) {
        Store.setDraft(id, wish.value, step.value);   // at least the page itself remembers
        failed = true; label(); complain(W.failed);
        return;
      }
      dirty = failed = false; complain('');
      // it is safe here; a moment for the account to answer, so that the words on the page are true
      busy = still = true;
      const patience = setTimeout(() => { sending = true; label(); }, 260);
      there = await Sync.arrived(2500);
      clearTimeout(patience);
      if (gone) { if (!there) toast(T.sync.here); return; }
      busy = still = sending = false; label();
      if (w) { if (!there) toast(T.sync.here); Sound.play('save'); if (origin() === 'grapes') App.flash = i; part(origin()); return; }
      const count = Store.count(), next = Journey.next(id), message = there ? T.milestones[count] || '' : T.sync.keptHere(count);
      if (!there) toast(T.sync.here);
      if (count === 12) { Sound.play('complete'); row(); part('grapes', { gilded: true, message, carry: { last: i } }); return; }
      Sound.play('save');
      if (next) { move(next, true, message); return; }
      if (message) toast(message);
      App.flash = i; row(); part('grapes', { gilded: true });
    });

    $$('[data-skip]', root).forEach(b => b.addEventListener('click', () => {
      if (busy || Motion.busy) return;
      flush(); Journey.skip(id);
      const next = Journey.next(id);
      if (next) move(next, false); else App.leave('grapes');
    }));
    const quietly = then => e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); then(); };
    $('[data-back]', root).addEventListener('click', quietly(() => App.leave(origin())));
    $('[data-bunch]', root).addEventListener('click', quietly(() => App.leave('grapes')));
    fold.addEventListener('click', () => { const open = fold.getAttribute('aria-expanded') !== 'true'; unfold(open, open); });

    form.addEventListener('beforeinput', e => { if (still) e.preventDefault(); });
    form.addEventListener('input', e => {
      if (still) return;
      if (error.textContent) complain('');
      if (failed) { failed = false; label(); }
      grow(e.target); follow(e.target); warm();
      if (!saved()) dots[i].className = `dot ${state()} now`;
      dirty = true; clearTimeout(timer); timer = setTimeout(keepDraft, PAUSE);
    });
    step.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
    // a tap on a button must not take the focus from the text: the keyboard would close and open again for every wish
    screen.addEventListener('mousedown', e => { if (e.target.closest('.sign, [data-skip]') && document.activeElement?.matches('textarea')) e.preventDefault(); });

    /* ---------- the keyboard of a phone ----------
       While it is open the page is exactly as large as the part of the screen that is left. */
    const view = window.visualViewport;
    let tallest = 0, wide = 0;
    /* the line that is being written stays in sight, also when the text is longer than what the keyboard leaves */
    function follow(area) {
      if (!screen.classList.contains('typing') || area.selectionEnd < area.value.length) return;
      const hidden = area.getBoundingClientRect().bottom + 4 - leaf.getBoundingClientRect().bottom;
      if (hidden > 0) leaf.scrollTop += hidden;
    }
    function fit() {
      if (view.scale > 1.01) return;                                  // zoomed in with two fingers, not a keyboard
      if (innerWidth !== wide) { wide = innerWidth; tallest = 0; }
      tallest = Math.max(tallest, view.height);
      const writing = document.activeElement?.matches('textarea') && screen.contains(document.activeElement), was = screen.classList.contains('typing');
      const open = Math.max(tallest, innerHeight) - view.height > KEYBOARD && (writing || was);
      screen.classList.toggle('typing', open);
      screen.classList.toggle('tight', open && view.height < 310);
      screen.style.setProperty('--vvh', view.height + 'px');
      screen.style.setProperty('--vvt', Math.max(0, view.offsetTop) + 'px');
      if (open && !was) { grow(wish); requestAnimationFrame(() => document.activeElement?.closest?.('.leaf') && document.activeElement.scrollIntoView({ block: 'nearest' })); }
      if (was && !open) grow(wish);
    }
    if (view) { ['resize', 'scroll'].forEach(type => view.addEventListener(type, fit)); form.addEventListener('focusin', fit); }
    else form.addEventListener('focusin', e => setTimeout(() => e.target.scrollIntoView({ block: 'center' }), 300));

    const hide = () => { if (document.hidden) flush(); };
    document.addEventListener('visibilitychange', hide);
    addEventListener('pagehide', flush); UI.open.add(flush);

    const unwatch = Sync.watch(now => { if (now === 'clean') there = true; row(); });

    /* ---------- begin ---------- */
    show(first);
    if (view) { screen.style.setProperty('--vvh', view.height + 'px'); fit(); }
    const from = App.arrived?.grape;
    SoloGrape.mount(root, i, 0, (api, a, b) => { solo = api; berry = a; spare = b; dress(berry, 1); if (Motion.calm) solo.redraw(); }, { pair: true });
    if (from && !Motion.calm && window.gsap && !document.hidden) { // the grape comes from its place on the bunch
      const box = host.getBoundingClientRect();
      screen.style.animation = 'none';
      gsap.from(host, { x: from.x - box.left - box.width / 2, y: from.y - box.top - box.height * .518, scale: from.r / (box.width * .415), duration: .55, ease: 'power2.inOut', clearProps: 'transform' });
      gsap.from([$('.topbar', root), $('.row12', root), ...words, $('.actions', root)], { opacity: 0, duration: .4, delay: .22, ease: 'power1.out', clearProps: 'opacity' });
    }
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) wish.focus({ preventScroll: true });

    return () => {
      gone = true; unwatch(); UI.open.delete(flush);
      if (!flush()) toast(T.saveFailed);
      clearTimeout(saying);
      if (view) ['resize', 'scroll'].forEach(type => view.removeEventListener(type, fit));
      document.removeEventListener('visibilitychange', hide);
      removeEventListener('pagehide', flush);
    };
  }
})();
