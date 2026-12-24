/* 11. The way to the home screen. Always an offer, never a gate.
   install: the offer. install/start: the same once before the first wish. install/copy: first a copy of what is already written. install/guide: by hand, step by step. */
(() => {
  const { $, sign, link, heading, topbar } = UI, P = T.pwa;
  const button = (label, name, icon) => link(label, `type="button" data-${name}`, { tag: 'button', icon });
  const copyLink = `${button(P.copyLink, 'copy-link')}<p class="caption address" data-address hidden></p>`;
  const icon = '<img class="app-icon" src="assets/pwa/icon-192.png" width="96" height="96" alt="">';

  /* what the finger has to find on the screen of the phone */
  const GLYPH = {
    dots: '<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><circle class="a" cx="24" cy="12" r="3"/><circle class="a" cx="24" cy="24" r="3"/><circle class="a" cx="24" cy="36" r="3"/></svg>',
    plus: '<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><rect class="t" x="8" y="8" width="32" height="32" rx="8"/><path d="M24 16.500V31.500M16.500 24H31.500"/></svg>',
    on: '<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><rect class="t" x="4" y="13" width="40" height="22" rx="11"/><circle class="a" cx="33" cy="24" r="7.500"/></svg>'
  };
  const steps = (list, signs) => `<ol class="guide">${list.map((text, i) => `<li><b>${i + 1}</b><span>${text}</span>${signs[i] ? GLYPH[signs[i]] || Icons.ui(signs[i]) : ''}</li>`).join('')}</ol>`;

  function guide() {
    const at = PWA.place();
    if (at.inside) return `${heading(P.open)}
      <p class="lead">${at.ios ? P.insideIos : P.insideAndroid}</p>`;
    if (at.ios) return `${heading(P.iosTitle)}${steps(P.ios, ['link', 'share', 'plus', 'on', 'home'])}<p class="caption">${P.iosHint}</p>`;
    if (at.android) return `${heading(P.iosTitle)}${steps(P.android, ['link', 'dots', 'plus', 'home'])}<p class="caption">${P.androidHint}</p>`;
    return `${heading(P.title)}<p class="lead">${P.desk}</p>`;
  }

  Screens.install = (part = '') => {
    const at = PWA.place(), start = part === 'start', back = start ? 'underTable' : Store.count() || Store.isSealed() ? 'dashboard' : 'intro';
    const done = PWA.installed() || PWA.added(), kept = Store.kept(), onward = start ? P.browser : P.later;
    const page = done ? `${icon}${heading(P.added)}
        ${PWA.installed() ? '' : `<p class="caption">${P.addedHint}</p>`}<div class="actions">${sign(P.goOn, 'type="button" data-on', 'button')}</div>`
      : part === 'copy' && kept ? `${heading(P.copyTitle, P.copyWhy)}<p class="lead">${P.copyHow}</p><p class="caption">${P.copyPrivate}</p>
        <div class="actions">${sign(P.copyGo, 'type="button" data-copy', 'button')}${button(P.proceed, 'proceed')}</div><p class="caption" role="status" data-said></p>`
      : part === 'guide' ? `${guide()}<div class="actions">${copyLink}${button(P.browser, 'on')}</div>${kept ? `<p class="caption">${P.after}</p>` : ''}`
      : at.inside ? `${icon}${heading(P.title)}<p class="lead">${P.open}</p>
        <p class="caption">${P.otherStore}</p><div class="actions">${sign(P.copyLink, 'type="button" data-copy-link', 'button')}<p class="caption address" data-address hidden></p>${kept ? button(P.copyGo, 'copy', 'download') : ''}${button(P.browser, 'on')}</div><p class="caption">${at.ios ? P.insideIos : P.insideAndroid}</p>`
      : `${icon}${heading(P.title, P.lead)}
        <div class="actions">${sign(P.add, 'type="button" data-add', 'button')}${button(onward, 'on')}</div><p class="caption">${P.free}</p>`;
    return {
      cls: 'night offer-app',
      html: `${topbar(back)}<div class="body">${page}</div>`,
      mount(root) {
        if (!done) PWA.seen();
        const on = (name, then) => $(`[data-${name}]`, root)?.addEventListener('click', then);
        /* the browser's own question where there is one, otherwise the steps */
        const proceed = async () => {
          const answer = await PWA.ask();
          if (answer === null) go('install/guide');
          else if (answer === false) { PWA.later(); away(); }
        };
        const away = () => {
          if (start || !Store.kept() && /^(underTable|install)/.test(history.state?.from || '')) { App.replace('grapes'); return; }
          const from = history.state?.from; App.leave(from && !/^(install|wishEditor|entry)/.test(from) ? from : Store.count() || Store.isSealed() ? 'dashboard' : 'intro');
        };
        on('add', () => (kept ? go('install/copy') : proceed()));
        on('proceed', proceed);
        on('on', () => { if (!done && !start) PWA.later(); away(); });
        on('copy', async () => { const ok = await Backup.save(), said = $('[data-said]', root); if (ok && said) said.textContent = P.copySaid; else if (ok) toast(P.copySaid); });
        on('copy-link', async () => {
          const shown = $('[data-address]', root);
          try { await navigator.clipboard.writeText(CONFIG.url); toast(T.share.copied); } catch { shown.textContent = CONFIG.url; shown.hidden = false; }
        });
      }
    };
  };
})();
