/* 07. The first page of every day, and the choice of the wish that this month belongs to. */
(() => {
  const { $, $$, esc, topbar, sign, link, heading, nav, words } = UI;

  /* The one thing to do now. It follows from what is really there, never from the calendar alone. */
  function primary() {
    const count = Store.count(), focus = Store.focus(), next = Journey.resume();
    if (Store.isSealed()) {
      if (Store.fulfilled() === count || Days.phase() === 'after') return { label: T.home.review, route: 'yearReview' };
      return focus && focus.status !== 'done' ? { label: T.home.next, route: 'wishDetail/' + focus.id, steps: true } : { label: T.home.choose, route: 'focus', choose: true };
    }
    if (count === 12) return { label: T.complete.action, route: 'lentilRitual' };
    return Journey.begun() ? { label: T.resume.action, route: 'wishEditor/' + next, resume: true } : { label: T.home.first, route: 'grapes', lead: T.home.blank };
  }

  /* the wish of the month as it stands on the first page */
  function monthly() {
    const w = Store.focus(), during = Days.phase() === 'during', month = new Date().getMonth(), open = w && Store.steps(w).find(a => !a.done);
    const head = `<div class="tally"><h2 class="section">${T.focus.title}</h2><span>${during ? T.months[month] : ''}</span></div>`;
    if (!w) return `<section class="focus">${head}<p class="caption">${T.focus.ask}</p>${link(T.focus.choose, 'href="#focus"')}</section>`;
    const hidden = Store.settings().hidePreviews, turned = during && Store.edition().focusMonth !== Days.month() && w.status !== 'done';
    return `<section class="focus">${head}
      ${hidden ? `<p class="month">${Icons.month(w.month - 1)}${T.months[w.month - 1]}</p><p class="caption">${T.list.hidden}</p>` : `<p class="quote">${esc(words(w))}</p>`}
      ${w.status === 'done' ? `<p class="caption">${T.focus.done}</p>` : open && !hidden ? `<div><p class="caption">${Store.isFirst(w, open) ? T.detail.first : T.focus.step}</p><p class="say">${esc(open.text)}</p></div>` : ''}
      ${turned ? `<div><p class="caption">${T.focus.turned(T.months[month])}</p>${link(T.focus.keep, 'type="button" data-keep', { tag: 'button' })}</div>` : ''}
      <div class="links">${link(T.focus.open, `href="#wishDetail/${w.id}"`)}${link(T.focus.change, 'href="#focus"')}${w.status === 'done' ? '' : link(T.focus.add, `href="#wishDetail/${w.id}" data-add-step`)}</div></section>`;
  }

  Screens.dashboard = () => {
    const count = Store.count(), done = Store.fulfilled(), sealed = Store.isSealed(), act = primary(), states = UI.states();
    const line = pair => `<p>${pair.join(' ')}</p>`;
    return {
      cls: 'paper wide dawn',
      html: `<div class="night-part">${topbar('')}
          <div class="hello"><p class="lead">${esc(Days.greeting(Store.settings().name))}</p><h1 class="headline">${T.home.title}</h1></div>
          <div class="mini-wrap">${Cluster.html(states, { id: 'd-', interactive: true, months: T.months, active: act.resume ? Store.IDS.indexOf(act.route.slice(11)) : -1 })}</div>
          <div class="counts">${count === 12 && !sealed ? line(T.home.whole) : count ? line(T.home.kept(count)) : ''}${done ? line(T.home.done(done)) : ''}</div>
          ${act.choose ? `<p class="lead ask-month">${T.focus.ask}</p>` : act.lead ? `<p class="lead">${act.lead}</p>` : ''}
          ${sign(act.label, `href="#${act.route}" data-primary`)}</div>
        <div class="body">
          ${count && !act.choose ? monthly() : ''}
          <p class="thought">${Days.thought()}</p>
          <div class="links">${link(T.home.write, 'href="#entry/new"', { icon: 'quill' })}${count && act.route !== 'yearReview' ? link(T.year.title, 'href="#yearReview"', { icon: 'hourglass' }) : ''}
            ${Backup.due() ? link(T.backup.remind, 'href="#profile/data"', { icon: 'download' }) : PWA.refused() || PWA.installed() ? '' : link(T.pwa.add, `href="#install" data-install ${PWA.offer() ? '' : 'hidden'}`, { icon: 'plus' })}</div>
        </div>${nav('dashboard')}`,
      mount(root) {
        let bunch = null;
        Cluster.mount(root, states, { light: 1.06 }, api => { bunch = api; if (count === 12 && !sealed) Cluster.sweep(api, .5); });
        const open = i => { const id = Store.IDS[i]; go(Store.wish(id) || sealed ? 'wishDetail/' + id : 'wishEditor/' + id); };
        Cluster.wire(root, open, (i, on) => bunch?.hover(i, on));
        $('[data-primary]', root).addEventListener('click', () => { if (act.resume) Journey.freshen(); if (act.steps) App.carry = 'steps'; });
        $('[data-add-step]', root)?.addEventListener('click', () => { App.carry = 'steps'; });
        $('[data-keep]', root)?.addEventListener('click', () => { if (Store.setFocus(Store.focus().id, Days.month())) App.render(true); else toast(T.saveFailed); });
      }
    };
  };

  /* any kept wish can be the wish of any month */
  Screens.focus = () => {
    const now = Store.focus(), list = Store.wishes().filter(w => w.status !== 'done' || w === now), hidden = Store.settings().hidePreviews;
    return {
      cls: 'paper',
      html: `${topbar('dashboard')}<div class="body">
        ${heading(T.focus.title, T.focus.ask)}
        ${now ? '' : Icons.picture('month-key')}
        <p class="caption">${T.focus.any}${Days.phase() === 'before' ? ' ' + T.focus.soon : ''}</p>
        ${list.length ? `<ul class="wishlist">${list.map(w => `<li><button type="button" data-choose="${w.id}" aria-pressed="${w === now}">${UI.berry(w.month - 1, w.status === 'done' ? 'done' : 'saved')}<span class="txt">
          <span class="tally"><span class="month">${T.months[w.month - 1]}</span><span>${w === now ? T.focus.chosen : ''}</span></span>${hidden ? '' : `<span class="say">${esc(words(w))}</span>`}</span></button></li>`).join('')}</ul>`
          : Store.count() ? '' : sign(T.home.first, 'href="#grapes"')}
        ${now ? link(T.focus.none, 'type="button" data-choose=""', { tag: 'button' }) : ''}
      </div>${nav('dashboard')}`,
      mount(root) {
        $$('[data-choose]', root).forEach(b => b.addEventListener('click', () => {
          if (!Store.setFocus(b.dataset.choose || null, Days.month())) { toast(T.saveFailed); return; }
          const from = history.state?.from;
          App.leave(from?.startsWith('wishDetail/') ? from : 'dashboard');
        }));
      }
    };
  };
})();
