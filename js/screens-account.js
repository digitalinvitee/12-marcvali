/* 13. The account: who is here, whether everything has arrived, the language, a gift, leaving and deleting. Beside it privacy in plain words
   and the notes this browser kept before there were accounts. */
(() => {
  const { $, $$, esc, topbar, sign, link, heading, nav } = UI;
  const quiet = (label, name, icon = '') => link(label, `type="button" data-${name}`, { tag: 'button', icon });

  Screens.account = () => {
    const A = T.account, { email } = Access.user(), state = Access.state(), active = state === 'active', whole = active && Store.whole(), order = Access.order();
    const time = () => { const at = Sync.last(); return at && Sync.state() === 'clean' ? ` ${new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''; };
    return {
      cls: 'paper',
      html: `${topbar(whole ? 'profile' : active ? 'grapes' : 'unlock')}<div class="body">${heading(A.title, esc(email))}
        <section><p class="say">${active ? A.open : state === 'revoked' ? T.gate.revoked : A.none}</p>
          ${state === 'none' ? `<div class="actions">${sign(order?.status === 'pending' ? T.buy.next : T.gate.buy, 'href="#purchase"')}${link(T.gate.code, 'href="#activate"')}</div>` : state === 'revoked' ? UI.contacts() : ''}</section>
        ${active ? `<section><h2 class="section">${A.saved}</h2><p class="caption" data-saved role="status"></p>${quiet(T.sync.retry, 'retry', 'cloud')}</section>` : ''}
        <section><h2 class="section">${A.language}</h2><div class="tabs even" role="group" aria-label="${A.language}">${[['ka', COPY.en.otherLang], ['en', COPY.ka.otherLang]].map(([code, name]) => `<button type="button" lang="${code}" ${code === document.documentElement.lang ? 'aria-pressed="true"' : 'aria-pressed="false" data-action="language"'}>${name}</button>`).join('')}</div></section>
        ${active && Store.legacy() ? `<section><h2 class="section">${T.old.section}</h2>${link(T.old.title, 'href="#older"', { icon: 'restore' })}${quiet(T.old.drop, 'drop', 'remove')}</section>` : ''}
        <nav class="doors" aria-label="${A.title}">${[active && ['purchase/gift', 'gift', A.gift], ['privacy', 'lock', A.privacy]].filter(Boolean).map(([route, icon, label]) => `<a href="#${route}">${Icons.ui(icon)}<span>${label}</span></a>`).join('')}
          ${Access.admin() ? `<a href="admin.html">${Icons.ui('settings')}<span>${A.admin}</span></a>` : ''}</nav>
        <section><p class="caption">${A.outWhy}</p>${quiet(A.out, 'out', 'out')}${quiet(A.remove, 'remove', 'remove')}</section>
      </div>${whole ? nav('profile') : ''}`,
      mount(root) {
        const saved = $('[data-saved]', root), retry = $('[data-retry]', root);
        const paint = () => { if (!saved) return; const now = Sync.state(); saved.textContent = (T.sync[now] || '') + time(); retry.hidden = now === 'clean' || now === 'saving'; };
        paint();
        retry?.addEventListener('click', () => Sync.push());
        $('[data-drop]', root)?.addEventListener('click', () => UI.dialog(T.old.drop, T.old.dropWhy, T.old.drop, () => { Store.dropLegacy(); App.render(true); toast(T.old.dropped); }));

        /* nobody loses a text by leaving: first everything is sent, and if that is not possible the page says so */
        $('[data-out]', root).addEventListener('click', async e => {
          const button = e.currentTarget;
          button.disabled = true; UI.saveAll();
          if (active && Sync.dirty()) await Sync.arrived(6000);
          if (!button.isConnected) return;
          button.disabled = false;
          const left = active ? Sync.dirty() : 0;
          UI.dialog(A.out, left ? A.outLost(left) : A.outWhy, left ? A.outAnyway : A.out, () => Access.leave());
        });

        $('[data-remove]', root).addEventListener('click', () => {
          const d = document.createElement('dialog');
          d.setAttribute('aria-labelledby', 'remove-title');
          d.innerHTML = `<form method="dialog" novalidate><h2 class="section" id="remove-title">${A.remove}</h2><p class="lead">${A.removeWhy}</p>
            ${active ? quiet(T.profile.save, 'copy', 'download') : ''}
            <label class="field"><span>${A.removeType(esc(email))}</span><input class="input" name="mail" inputmode="email" autocomplete="off" autocapitalize="none" spellcheck="false"></label><p class="error" role="alert"></p>
            <div class="actions">${sign(A.removeGo, 'value="yes" disabled', 'button')}${quiet(T.cancel, 'no')}</div></form>`;
          $('.screen').append(d);
          const form = $('form', d), field = form.elements.namedItem('mail'), go = $('.sign', d);
          field.addEventListener('input', () => { go.disabled = field.value.trim().toLowerCase() !== email.toLowerCase(); });
          $('[data-copy]', d)?.addEventListener('click', () => Backup.save());
          $('[data-no]', d).addEventListener('click', () => d.close());
          d.addEventListener('close', () => d.remove());
          form.addEventListener('submit', async e => {
            e.preventDefault();
            if (go.disabled) return;
            go.disabled = true;
            try { sessionStorage.setItem('marcvali12.said', 'removed'); } catch { /* then without the last word */ }
            try { await Access.remove(); } catch (error) { try { sessionStorage.removeItem('marcvali12.said'); } catch { /* nothing to take back */ } go.disabled = false; $('.error', d).textContent = error.kind === 'net' ? T.signIn.net : T.signIn.failed; }
          });
          d.showModal();
        });
        return Sync.watch(paint);
      }
    };
  };

  /* ---------- what this browser kept before there were accounts ----------
     It may belong to somebody else, so it is only offered. It fills what is empty and changes nothing that is in the account. */
  Screens.older = () => {
    const old = Store.legacy(), O = T.old, on = () => App.replace(App.begin() || 'grapes');
    if (!old) return Screens.grapes();
    return {
      cls: 'night offer-app',
      html: `${topbar('')}<div class="body">${heading(O.title, O.lead(old.found))}<p class="caption">${O.why}</p>
        <p class="error" role="alert"></p><div class="actions">${sign(O.take, 'type="button" data-take', 'button')}${quiet(O.leave, 'leave')}</div></div>`,
      mount(root) {
        const done = () => Store.once('old.' + Access.user().id, true);
        $('[data-take]', root).addEventListener('click', () => {
          const told = Store.adopt(old.state);
          if (!told) { $('.error', root).textContent = T.saveFailed; return; }
          done(); Journey.forget(); on(); UI.arrived(O.taken(told));
        });
        $('[data-leave]', root).addEventListener('click', () => { done(); on(); });
      }
    };
  };

  Screens.privacy = () => ({
    cls: 'night privacy',
    html: `${topbar(Access.signedIn() ? 'account' : 'unlock')}<div class="body">${heading(T.privacy.title, T.privacy.lead)}
      ${T.privacy.parts.map(([title, text]) => `<section><h2 class="section">${title}</h2><p class="lead">${text}</p></section>`).join('')}
      <section><h2 class="section">${T.privacy.contact}</h2>${UI.contacts()}</section></div>`
  });
})();
