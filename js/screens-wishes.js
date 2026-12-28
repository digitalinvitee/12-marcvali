/* 08. The twelve wishes: as a bunch, as a list, one by one, and the day one of them comes true. */
(() => {
  const { $, $$, esc, topbar, sign, link, tally, heading, nav, words } = UI;
  const berry = (w, cls = '') => UI.berry(w.month - 1, (w.status === 'done' ? 'done' : 'saved') + cls);

  /* wishes/review: everything once more before the seal, a touch away from changing it */
  const reviewPage = () => ({
    cls: 'paper',
    html: `${topbar('grapes')}<div class="body">
      ${heading(T.review.title, T.review.lead)}
      <ul class="wishlist whole">${Store.IDS.map((id, i) => {
        const w = Store.wish(id);
        return `<li><a href="#wishEditor/${id}">${UI.berry(i, UI.states()[i])}<span class="txt"><span class="tally"><span class="month">${T.months[i]}</span><span>${w && Store.draft(id) ? T.review.pending : ''}</span></span>
          <span class="say">${w ? esc(w.text) : T.list.write}</span></span></a></li>`;
      }).join('')}</ul>
      ${Store.count() === 12 ? sign(T.complete.action, 'href="#lentilRitual"') : sign(T.resume.action, `href="#wishEditor/${Journey.resume()}"`)}</div>`
  });

  const views = bunch => `<div class="tabs even" role="group" aria-label="${T.list.view}">${[['', T.list.list, !bunch], ['/bunch', T.list.bunch, bunch]]
    .map(([view, label, on]) => `<button type="button" data-view="${view}" aria-pressed="${on}">${label}</button>`).join('')}</div>`;
  const switches = root => $$('[data-view]', root).forEach(b => b.addEventListener('click', () => App.replace('wishes' + b.dataset.view)));
  const place = id => (Store.wish(id) || Store.isSealed() ? 'wishDetail/' : 'wishEditor/') + id;
  const counts = () => [T.home.kept(Store.count()), ...(Store.fulfilled() ? [T.home.done(Store.fulfilled())] : [])].map(pair => pair.join(' ')).join('<br>');

  const bunchPage = () => {
    const states = UI.states(), next = Journey.begun() && Store.count() < 12 ? Store.IDS.indexOf(Journey.resume()) : -1;
    return {
      cls: 'night with-nav hanging',
      html: `${topbar('')}<div class="body">${heading(T.list.title)}${views(true)}
        <div class="cluster-wrap">${Cluster.html(states, { id: 'w-', interactive: true, months: T.months, active: next })}</div>
        <p class="tally"><span class="month" data-tip>${next >= 0 ? Icons.month(next) + T.months[next] : ''}</span><span>${T.bunch.of(Store.count())}</span></p>
        <p class="caption">${T.list.tap}</p></div>${nav('wishes')}`,
      mount(root) {
        let bunch = null;
        const tip = $('[data-tip]', root), was = tip.innerHTML;
        Cluster.mount(root, states, {}, api => { bunch = api; });
        Cluster.wire(root, i => go(place(Store.IDS[i])), (i, on) => { bunch?.hover(i, on); tip.innerHTML = on ? Icons.month(i) + T.months[i] : was; });
        switches(root);
      }
    };
  };

  const listPage = () => {
    const hidden = Store.settings().hidePreviews;
    return {
      cls: 'paper',
      html: `${topbar('')}<div class="body">
        ${heading(T.list.title, counts())}${views(false)}
        ${hidden ? `<p class="caption">${T.list.hidden}</p>` : ''}
        <ul class="wishlist">${Store.IDS.map((id, i) => {
          const w = Store.wish(id), d = !w && Store.draft(id), status = UI.status(id), steps = w ? Store.steps(w) : [];
          const say = w ? hidden ? '' : esc(words(w)) : d ? hidden ? '' : esc(d.text || d.step) : Store.isSealed() ? '' : T.list.write;
          return `<li><a href="#${place(id)}">${UI.berry(i, UI.states()[i])}<span class="txt"><span class="tally"><span class="month">${T.months[i]}</span><span class="state ${status}">${T.status[status]}</span></span>
            ${say && `<span class="say">${say}</span>`}${steps.length ? `<span class="caption">${T.list.steps(steps.filter(a => a.done).length, steps.length)}</span>` : ''}</span></a></li>`;
        }).join('')}</ul></div>${nav('wishes')}`,
      mount: switches
    };
  };

  Screens.wishes = mode => mode === 'review' && !Store.isSealed() ? reviewPage() : mode === 'bunch' ? bunchPage() : listPage();

  /* ---------- one wish ---------- */
  Screens.wishDetail = id => {
    const w = Store.wish(id), i = Store.IDS.indexOf(id), D = T.detail;
    if (!w) return i < 0 || Store.isSealed() ? Screens.wishes() : Screens.wishEditor(id);
    const sealed = Store.isSealed(), isFocus = Store.edition().focusId === id, done = w.status === 'done', steps = Store.steps(w);
    const born = Days.show(Days.of(w.savedAt)), told = Store.entries().filter(e => e.wishId === id);
    return {
      cls: 'paper',
      html: `${topbar('wishes')}<div class="body">
        <figure>${tally(i)}
          <div class="fruit">${berry(w)}</div>
          <h1 class="headline">${D.title}</h1>
          <blockquote class="quote">${esc(words(w))}</blockquote>
          ${born ? `<p class="caption">${D.born}: ${born}</p>` : ''}${sealed ? `<p class="caption">${D.sealed}</p>` : ''}
          ${sealed ? '' : `${Store.draft(id) ? `<p class="caption">${D.pending}</p>` : ''}${link(D.edit, `href="#wishEditor/${id}"`, { icon: 'quill' })}`}
        </figure>
        ${done ? `<section class="came"><h2 class="section">${D.cameTrue}</h2>
          ${w.fulfilledOn || w.fulfilledAt ? `<p class="caption">${Days.show(w.fulfilledOn || Days.of(w.fulfilledAt))}</p>` : ''}${w.reflection ? `<p class="say pre">${esc(w.reflection)}</p>` : ''}
          <div class="links">${link(D.editDone, 'type="button" data-fulfil', { tag: 'button', icon: 'quill' })}${link(D.undo, 'type="button" data-undo', { tag: 'button', icon: 'restore' })}</div></section>`
        : `<section><h2 class="section">${D.now}</h2>
          <div class="tabs even" role="group" aria-label="${D.now}">${['none', 'progress'].map(k => `<button type="button" data-status="${k}" aria-pressed="${w.status === k}">${T.status[k]}</button>`).join('')}</div></section>`}
        <section data-steps><h2 class="section">${D.steps}</h2>
          ${steps.length ? `<ul class="steps">${steps.map(a => `<li data-step="${a.id}"><label><input type="checkbox" ${a.done ? 'checked' : ''}><span>${Store.isFirst(w, a) ? `<small>${D.first}</small>` : ''}<span class="what">${esc(a.text)}</span></span></label>
            <button type="button" data-change aria-label="${D.change}: ${esc(a.text)}">${Icons.ui('quill')}</button></li>`).join('')}</ul>` : `<p class="caption">${D.stepsHint}</p>`}
          <form class="row" data-add><input class="input" name="step" maxlength="160" autocomplete="off" enterkeyhint="done" aria-label="${D.newStep}" placeholder="${D.newStep}">
            ${link(D.add, '', { tag: 'button', icon: 'plus' })}</form></section>
        <section><label class="field"><span class="section">${D.notes}</span>
          <textarea class="input" data-notes rows="2" maxlength="6000" placeholder="${D.notesHint}">${esc(w.notes)}</textarea></label>
          <p class="caption" data-kept role="status">${D.auto}</p></section>
        ${told.length ? `<section><h2 class="section">${D.journal}</h2><ul class="wishlist told">${told.slice(0, 5).map(e => `<li><a href="#entry/${e.id}"><span class="txt"><span class="caption">${Days.show(e.date)}</span><span class="say">${esc(e.text)}</span></span></a></li>`).join('')}</ul></section>` : ''}
        <div class="actions">
          ${done ? '' : sign(D.done, 'type="button" data-fulfil', 'button')}
          ${done && !isFocus ? '' : link(isFocus ? T.focus.drop : T.focus.pick, `type="button" data-focus aria-pressed="${isFocus}"`, { tag: 'button', icon: 'flame' })}
          ${link(D.write, `href="#entry/new-${id}"`, { icon: 'book' })}
        </div></div>${nav('wishes')}`,
      mount(root) {
        const again = (ok, focus) => { if (!ok) { toast(T.saveFailed); return false; } App.render(true); if (focus) $(focus)?.focus({ preventScroll: true }); return true; };
        $$('[data-status]', root).forEach(b => b.addEventListener('click', () => again(Store.commit(ed => { ed.wishes[id].status = b.dataset.status; }), `[data-status="${b.dataset.status}"]`)));

        /* ---- steps ---- */
        const at = (list, key) => list.findIndex(a => a.id === key);
        $$('[data-step]', root).forEach(li => {
          const key = li.dataset.step, box = $('input', li), row = `[data-step="${key}"]`;
          box.addEventListener('change', () => {
            const ok = Store.changeSteps(id, (list, x) => { list[at(list, key)].done = box.checked; if (box.checked && x.status === 'none') x.status = 'progress'; });
            if (ok && box.checked) Sound.play('step');
            again(ok, row + ' input');
          });
          $('[data-change]', li).addEventListener('click', () => {
            li.innerHTML = `<form class="mend"><input class="input" maxlength="160" autocomplete="off" enterkeyhint="done" aria-label="${D.change}">
              <div class="links across">${link(D.save, '', { tag: 'button' })}${link(D.remove, 'type="button" data-remove', { tag: 'button' })}</div></form>`;
            const input = $('input', li);
            input.value = Store.steps(Store.wish(id)).find(a => a.id === key)?.text || ''; input.focus();
            input.addEventListener('keydown', e => { if (e.key === 'Escape') again(true, row + ' [data-change]'); });
            $('form', li).addEventListener('submit', e => {
              e.preventDefault();
              const text = Store.tidy(input.value);
              if (!text) { input.focus(); return; }
              again(Store.changeSteps(id, list => { list[at(list, key)].text = text; }), row + ' [data-change]');
            });
            $('[data-remove]', li).addEventListener('click', () => {
              const list = Store.steps(Store.wish(id)), k = at(list, key), was = list[k], first = Store.isFirst(Store.wish(id), was);
              const ok = Store.changeSteps(id, all => { all.splice(at(all, key), 1); });
              if (again(ok, '[data-add] input')) toast(D.removed, () => Store.changeSteps(id, (all, x) => { all.splice(k, 0, was); if (first) x.step = was.text; }));
            });
          });
        });
        $('[data-add]', root).addEventListener('submit', e => {
          e.preventDefault();
          const input = e.target.elements.namedItem('step'), text = Store.tidy(input.value);
          if (!text) { input.focus(); return; }
          again(Store.changeSteps(id, list => list.push({ id: 'a' + Date.now().toString(36), text, done: false })), '[data-add] input');
        });

        /* ---- notes ---- */
        const notes = $('[data-notes]', root), kept = $('[data-kept]', root);
        const keeper = UI.keeper(() => {
          const ok = Store.commit(ed => { ed.wishes[id].notes = notes.value; });
          if (ok) UI.kept(kept, D.kept); else { kept.turn = (kept.turn || 0) + 1; kept.textContent = T.saveFailed; kept.classList.add('error'); }
          return ok;
        });
        notes.addEventListener('input', () => { kept.turn = (kept.turn || 0) + 1; kept.textContent = ''; keeper.touch(); });

        $('[data-fulfil]', root).addEventListener('click', () => fulfilDialog(id, () => App.render(true)));
        $('[data-undo]', root)?.addEventListener('click', () => { if (again(Store.unfulfil(id), '[data-fulfil]')) toast(D.undone); });
        $('[data-focus]', root)?.addEventListener('click', () => again(Store.setFocus(isFocus ? null : id, Days.month()), '[data-focus]'));

        if (App.arrived === 'steps') requestAnimationFrame(() => { $('[data-steps]', root)?.scrollIntoView({ block: 'start' }); });
        return () => keeper.stop();
      }
    };
  };

  /* ---------- the day a wish comes true ----------
     Asked about in a dialog; the same dialog changes the day or the memory later. Nothing is celebrated before it is written down. */
  function fulfilDialog(id, then) {
    const w = Store.wish(id), F = T.fulfil, again = w.status === 'done', key = 'f-' + id, draft = Store.edition().drafts[key], d = document.createElement('dialog');
    const date = again ? w.fulfilledOn || Days.of(w.fulfilledAt) || Days.today() : Days.today();
    d.setAttribute('aria-labelledby', 'fulfil-title');
    d.innerHTML = `<form method="dialog" novalidate><h2 class="headline" id="fulfil-title">${again ? F.editTitle : F.title}</h2>${again ? '' : `<p class="lead">${F.lead}</p>`}
      <label class="field"><span>${F.date}</span><input class="input" type="date" name="on" value="${date}" max="${Days.today()}"></label>
      <label class="field"><span>${F.how}</span><textarea class="input" name="how" rows="3" maxlength="6000" placeholder="${F.hint}">${esc(draft?.text ?? w.reflection)}</textarea></label>
      <p class="error" role="alert"></p>
      <div class="actions">${sign(again ? F.editSave : F.yes, 'value="yes"', 'button')}${link(again ? F.editNo : F.no, 'type="button" data-no', { tag: 'button' })}</div></form>`;
    $('.screen').append(d);
    const form = $('form', d), on = form.elements.namedItem('on'), how = form.elements.namedItem('how'), error = $('.error', d);
    const keeper = UI.keeper(() => Store.setNote(key, Store.tidy(how.value) && how.value !== Store.wish(id).reflection ? { text: how.value, at: new Date().toISOString() } : null));
    how.addEventListener('input', keeper.touch);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!Days.valid(on.value) || on.value > Days.today()) { error.textContent = F.later; on.focus(); return; }
      keeper.drop();
      if (!Store.fulfil(id, on.value, how.value)) { error.textContent = T.saveFailed; return; }
      d.close(); then();
      if (!again) { Sound.play('fulfill'); celebrate(Store.wish(id)); }
      Sync.arrived(6000).then(there => { if (!there) toast(T.sync.here); });
    });
    $('[data-no]', d).addEventListener('click', () => d.close());
    d.addEventListener('close', () => { keeper.stop(); d.remove(); });
    d.showModal();
    if (matchMedia('(pointer: coarse)').matches) $('.headline', d).focus?.();
  }

  /* The golden grape becomes clear as crystal, with the light inside it. Opened only after everything is safely stored. */
  function celebrate(wish) {
    const d = document.createElement('dialog'), i = wish.month - 1;
    d.className = 'moment'; d.setAttribute('aria-labelledby', 'moment-title');
    d.innerHTML = `<form method="dialog">${SoloGrape.html(i, 'done', 'grand')}
      <h2 class="headline" id="moment-title">${T.fulfil.real}</h2><p class="quote">${esc(words(wish))}</p>
      <p class="caption">${Days.show(wish.fulfilledOn)}</p>${sign(T.fulfil.go, '', 'button')}</form>`;
    $('.screen').append(d);
    let timer = 0;
    d.addEventListener('close', () => { clearTimeout(timer); d.remove(); });
    d.showModal();
    const { sealed, saved, done } = Grapes3D.LEVEL;
    SoloGrape.mount(d, i, Motion.calm ? done : Store.isSealed() ? sealed : saved, (api, grape) => {
      if (Motion.calm || !window.gsap) { Object.assign(grape, { gold: done, shine: 1 }); api.redraw(); return; }
      const box = $('.solo', d).getBoundingClientRect(), page = d.getBoundingClientRect(), at = { x: box.left + box.width / 2 - page.left, y: box.top + box.height / 2 - page.top }, light = $('.solo > svg', d);
      gsap.set(light, { autoAlpha: 0 });
      gsap.timeline({ delay: .4 })
        .to(grape, { gold: done, shine: 1, duration: 1.8, ease: 'power2.inOut' }, 0)
        .fromTo(grape, { glow: 0 }, { glow: .5, duration: 1, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0)
        .to(light, { autoAlpha: 1, duration: .5 }, 1.3);
      timer = setTimeout(() => Dust.burst(d, { ...at, count: 110, reach: 260, life: 2.8 }), 1300);
    });
    Motion.enter($$('form > *:not(.solo)', d), { delay: .7, stagger: .12, duration: .6 });
  }

  /* ---------- the board of dreams, as it was ---------- */
  Screens.visionBoard = mode => {
    const single = mode === 'focus', focus = Store.focus(), list = single ? (focus ? [focus] : []) : Store.wishes();
    const card = w => `<a class="vision" href="#wishDetail/${w.id}">
      <span class="mark">${Icons.month(w.month - 1)}${w.status === 'done' ? berry(w) : ''}</span><span class="month">${T.months[w.month - 1]}</span><p>${esc(words(w))}</p>${w.status === 'done' ? `<small>${T.status.done}</small>` : ''}</a>`;
    return {
      cls: 'night wide with-nav dreams',
      html: `${topbar('profile')}<div class="body">
        ${heading(T.profile.board, T.profile.boardLead)}
        <div class="tabs even" role="group" aria-label="${T.list.view}">
          <button type="button" data-view="" aria-pressed="${!single}">${T.profile.boardAll}</button>
          <button type="button" data-view="/focus" aria-pressed="${single}">${T.focus.title}</button></div>
        ${list.length ? `<div class="board ${single ? 'single' : ''}">${list.map(card).join('')}</div>` : single && Store.count() ? sign(T.home.choose, 'href="#focus"') : `<p class="lead">${T.home.blank}</p>${sign(T.home.first, 'href="#grapes"')}`}
      </div>${nav('profile')}`,
      mount(root) { $$('[data-view]', root).forEach(b => b.addEventListener('click', () => App.replace('visionBoard' + b.dataset.view))); }
    };
  };
})();
