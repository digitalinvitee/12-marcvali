/* 09. The journal: free entries, as many as wanted for any day, and the twelve monthly pages of the first version beside them. */
(() => {
  const { $, $$, esc, topbar, sign, link, heading, nav, words } = UI, J = T.journal;
  const PAGE = 30;

  /* free entries and written monthly pages in one line of time, the newest first */
  function line() {
    const pages = Object.entries(Store.edition().journal).filter(([id, p]) => Store.IDS.includes(id) && p && typeof p === 'object')
      .map(([id, p]) => ({ page: id, date: Days.of(p.updatedAt), at: String(p.updatedAt || ''), text: [p.action, p.closer, p.remember].filter(s => typeof s === 'string' && s.trim()).join('\n') })).filter(p => p.text);
    return [...Store.entries().map(e => ({ ...e, at: e.createdAt })), ...pages].sort((a, b) => (a.date + a.at < b.date + b.at ? 1 : -1));
  }

  Screens.journal = mode => {
    const all = line(), list = mode === 'all' ? all : all.slice(0, PAGE), draft = Store.edition().drafts['e-new'];
    const row = e => `<li><a href="#${e.page ? 'monthlyJournal/' + e.page : 'entry/' + e.id}"><span class="txt">
      ${e.page ? `<span class="caption">${J.monthly}: ${T.months[Store.IDS.indexOf(e.page)]}</span>` : e.prompt && J.prompts[e.prompt] ? `<span class="caption">${J.prompts[e.prompt]}</span>` : ''}
      <span class="say">${esc(e.text)}</span>${e.wishId ? `<span class="caption">${T.detail.title}: ${T.months[Store.IDS.indexOf(e.wishId)]}</span>` : ''}${!e.page && Store.edition().drafts['e-' + e.id] ? `<span class="caption">${J.pending}</span>` : ''}</span></a></li>`;
    const days = [];
    list.forEach(e => { if (days.at(-1)?.date !== e.date) days.push({ date: e.date, rows: [] }); days.at(-1).rows.push(row(e)); });
    return {
      cls: 'paper',
      html: `${topbar('')}<div class="body">
        ${heading(J.title, all.length ? '' : J.empty)}
        ${all.length ? '' : Icons.picture('journal-open')}
        <div class="actions">${sign(all.length || draft ? J.add : J.first, 'href="#entry/new"')}</div>
        ${draft ? `<ul class="wishlist told"><li><a href="#entry/new"><span class="txt"><span class="caption">${J.draft}</span><span class="say">${esc(draft.text || '')}</span></span></a></li></ul>` : ''}
        ${days.map(d => `<section class="day"><h2 class="section">${Days.show(d.date)}</h2><ul class="wishlist told">${d.rows.join('')}</ul></section>`).join('')}
        ${list.length < all.length ? link(J.older, 'href="#journal/all"') : ''}
        ${link(J.months, 'href="#monthlyJournal"', { icon: 'book' })}
      </div>${nav('journal')}`
    };
  };

  /* One entry: new (perhaps about one wish) or an old one. What is being written is kept as a draft until it is saved. */
  Screens.entry = (param = 'new') => {
    const fresh = /^new(-|$)/.test(param), about = param.slice(4), old = fresh ? null : Store.entry(param);
    if (!fresh && !old) return Screens.journal();
    const key = fresh ? 'e-new' : 'e-' + param, draft = Store.edition().drafts[key];
    const v = { text: '', date: Days.today(), prompt: '', wishId: Store.wish(about) ? about : '', ...old, ...(draft && { text: String(draft.text || ''), date: String(draft.date || ''), prompt: String(draft.prompt || ''), wishId: String(draft.wishId || '') }) };
    const short = w => { const text = words(w).replace(/\s+/g, ' '); return Store.settings().hidePreviews ? '' : ': ' + (text.length > 34 ? text.slice(0, 33) + '…' : text); };
    return {
      cls: 'paper entry',
      html: `${topbar('journal')}<form class="body" novalidate>
        <h1 class="headline">${fresh ? J.add : J.page}</h1>
        <label class="field when"><span>${J.date}</span><input class="input" type="date" name="date" value="${esc(v.date)}"></label>
        <label class="field"><span data-prompt></span><textarea class="input free" name="text" rows="6" maxlength="20000" placeholder="${J.hint}">${esc(v.text)}</textarea></label>
        <fieldset class="ideas"><legend class="caption">${J.ideas}</legend>${Object.entries(J.prompts).map(([k, text]) => `<button type="button" class="idea" data-idea="${k}" aria-pressed="false">${text}</button>`).join('')}</fieldset>
        ${Store.count() ? `<label class="field"><span>${J.wish}</span><select class="input" name="wish"><option value="">${J.noWish}</option>${Store.wishes().map(w => `<option value="${w.id}">${T.months[w.month - 1]}${esc(short(w))}</option>`).join('')}</select></label>` : ''}
        <div class="actions"><p class="error" role="alert"></p>${sign(J.save, 'type="submit"', 'button')}
          ${fresh ? link(J.dropDraft, 'type="button" data-drop hidden', { tag: 'button', icon: 'remove' }) : link(J.remove, 'type="button" data-remove', { tag: 'button', icon: 'remove' })}</div></form>`,
      mount(root) {
        const form = $('form', root), field = name => form.elements.namedItem(name), text = field('text'), error = $('.error', root), drop = $('[data-drop]', root);
        let prompt = Object.hasOwn(J.prompts, v.prompt) ? v.prompt : '';
        if (field('wish')) field('wish').value = Store.wish(v.wishId) ? v.wishId : '';
        const value = () => ({ text: text.value, date: field('date').value, prompt, wishId: field('wish') ? field('wish').value : v.wishId });
        const ask = () => {
          $('[data-prompt]', root).textContent = prompt ? J.prompts[prompt] : J.text;
          $$('[data-idea]', root).forEach(b => b.setAttribute('aria-pressed', b.dataset.idea === prompt));
        };
        const grow = () => { if (CSS.supports('field-sizing', 'content')) return; text.style.height = 'auto'; text.style.height = text.scrollHeight + 'px'; };
        const keeper = UI.keeper(() => {
          const now = value(), same = old && ['text', 'date', 'prompt', 'wishId'].every(k => now[k] === old[k]), wanted = !!Store.tidy(now.text) && !same;
          const ok = Store.setNote(key, wanted ? { ...now, at: new Date().toISOString() } : null);
          error.textContent = ok ? '' : T.saveFailed;
          if (drop) drop.hidden = !wanted;
          return ok;
        });
        ask(); grow(); if (drop) drop.hidden = !draft;
        form.addEventListener('input', () => { error.textContent = ''; grow(); keeper.touch(); });
        $$('[data-idea]', root).forEach(b => b.addEventListener('click', () => { prompt = prompt === b.dataset.idea ? '' : b.dataset.idea; ask(); keeper.touch(); text.focus(); }));

        const away = () => { const from = history.state?.from; App.leave(from && !/^(entry|intro|underTable|wishEditor)/.test(from) ? from : 'journal'); };
        let busy = false;
        form.addEventListener('submit', e => {
          e.preventDefault();
          if (busy) return;
          const now = value();
          if (!Store.tidy(now.text)) { error.textContent = J.emptyText; text.focus(); return; }
          if (!Days.valid(now.date)) { error.textContent = J.badDate; field('date').focus(); return; }
          if (!Store.saveEntry(old ? param : '', now)) { error.textContent = J.failed; return; }
          busy = true; keeper.drop(); Sound.play('save'); toast(T.sync.saving); away(); UI.arrived(J.saved);
        });
        drop?.addEventListener('click', () => {
          keeper.flush();
          const was = Store.edition().drafts[key];
          keeper.drop();
          if (!Store.setNote(key, null)) { toast(T.saveFailed); return; }
          text.value = ''; away(); toast(J.removed, () => Store.setNote(key, was));
        });
        $('[data-remove]', root)?.addEventListener('click', () => {
          keeper.flush(); keeper.drop();
          const back = Store.removeEntry(param);
          if (!back) { toast(T.saveFailed); return; }
          away(); toast(J.removed, back);
        });
        return () => keeper.stop();
      }
    };
  };

  /* the page of one month: three questions, as in the first version */
  Screens.monthlyJournal = param => {
    const i = Store.IDS.includes(param) ? Store.IDS.indexOf(param) : Store.currentMonth();
    const id = Store.IDS[i], w = Store.wish(id), ed = Store.edition(), M = T.monthly;
    const page = ed.journal[id] || {}, v = ed.drafts['j-' + id] || page, steps = w ? Store.steps(w) : [], saved = Days.show(Days.of(page.updatedAt));
    const field = (name, label, hint) => `<label class="field"><span>${label}</span><textarea class="input" name="${name}" rows="2" maxlength="2000" placeholder="${hint}">${esc(v[name] || '')}</textarea></label>`;
    return {
      cls: 'paper',
      html: `${topbar('journal')}<div class="body">
        <div class="monthnav"><h1 class="headline">${T.months[i]}</h1>
          <span>${[[11, 'back', M.before], [1, 'next', M.after]].map(([k, icon, label]) => `<button type="button" class="icon-btn" data-month="${Store.IDS[(i + k) % 12]}" aria-label="${label}">${Icons.ui(icon)}</button>`).join('')}</span></div>
        <section><h2 class="month">${Icons.month(i)}${M.wish}</h2>
          ${w ? `${Store.settings().hidePreviews ? '' : `<p class="quote">${esc(words(w))}</p>`}<p class="tally"><span>${T.status[w.status]}</span><span>${steps.length ? T.list.steps(steps.filter(a => a.done).length, steps.length) : ''}</span></p>` : `<p class="caption">${M.noWish}</p>`}</section>
        <form class="pages">
          ${field('action', M.action, M.actionHint)}${field('closer', M.closer, M.optional)}${field('remember', M.remember, M.optional)}
          <p class="caption">${M.calm}</p>
          <p class="error" role="alert"></p>
          ${sign(J.save, '', 'button')}
          <p class="caption">${saved ? M.saved + ': ' + saved : ''}</p>
        </form></div>${nav('journal')}`,
      mount(root) {
        const form = $('form', root), error = $('.error', root), NAMES = ['action', 'closer', 'remember'];
        const values = () => Object.fromEntries(NAMES.map(name => [name, form.elements.namedItem(name).value]));
        const keeper = UI.keeper(() => {
          const now = values(), changed = NAMES.some(k => now[k] !== (page[k] || '')) && Object.values(now).some(s => s.trim()), ok = Store.setNote('j-' + id, changed ? now : null);
          if (!ok) error.textContent = T.saveFailed;
          return ok;
        });
        $$('[data-month]', root).forEach(b => b.addEventListener('click', () => { keeper.flush(); App.replace('monthlyJournal/' + b.dataset.month); }));
        form.addEventListener('input', () => { error.textContent = ''; keeper.touch(); });
        form.addEventListener('submit', e => {
          e.preventDefault();
          const value = values();
          if (!Object.values(value).some(s => s.trim())) { error.textContent = M.empty; return; }
          if (!Store.commit(x => { x.journal[id] = { ...x.journal[id], ...value, updatedAt: new Date().toISOString() }; delete x.drafts['j-' + id]; })) { error.textContent = T.saveFailed; return; }
          keeper.drop(); Sound.play('save'); toast(T.sync.saving); App.render(true); UI.arrived(J.saved);
        });
        return () => keeper.stop();
      }
    };
  };
})();
