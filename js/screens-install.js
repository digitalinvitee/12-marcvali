/* 11. The way to the home screen. Always an offer, never a gate; it comes by itself once, when the twelve wishes are sealed.
   install: the offer. install/guide: by hand, step by step. */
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

  /* the same way as a picture: the button of Safari, the line in the list, the grapes among the other apps */
  function phones() {
    const frame = (inner, i) => `<svg viewBox="0 0 104 196" aria-hidden="true"><defs><linearGradient id="ph${i}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#3E1A2A"/><stop offset="1" stop-color="#1A0F1B"/></linearGradient><radialGradient id="pg${i}"><stop stop-color="#FFD48C" stop-opacity=".6"/><stop offset="1" stop-color="#FFB05C" stop-opacity="0"/></radialGradient></defs>
      <rect class="case" x="2" y="2" width="100" height="192" rx="17"/><rect x="6" y="6" width="92" height="184" rx="13" fill="url(#ph${i})"/><rect class="soft" x="38" y="11" width="28" height="7" rx="3.500"/>${inner}</svg>`;
    const share = (x, y, k) => `<g class="line" transform="translate(${x} ${y}) scale(${k})"><path d="M0 9V-9M-5 -4.500L0 -9.500L5 -4.500"/><path d="M-6.500 0H-9V13H9V0H6.500"/></g>`;
    const glow = (x, y, r, i) => `<circle class="here" cx="${x}" cy="${y}" r="${r}" fill="url(#pg${i})"/>`;
    const icon = (x, y, w, id) => `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${w}" rx="${w * .23}"/></clipPath><image href="assets/pwa/icon-192.png" x="${x}" y="${y}" width="${w}" height="${w}" clip-path="url(#${id})"/>`;
    return `<div class="phones" role="img" aria-label="${P.picture}">
      ${frame(`${icon(33, 58, 38, 'pa')}<rect class="soft" x="24" y="108" width="56" height="5" rx="2.500"/><rect class="soft" x="33" y="118" width="38" height="4" rx="2"/><rect class="bar" x="6" y="158" width="92" height="32"/>${glow(52, 173, 21, 1)}<path class="dim" d="M20 168L15.500 172.500L20 177M31 168L35.500 172.500L31 177"/><path class="dim" d="M69 167.500H76V178H69Q67 178 67 176V169.500Q67 167.500 69 167.500ZM76 167.500H83Q85 167.500 85 169.500V176Q85 178 83 178H76"/>${share(52, 172, .82)}`, 1)}
      ${frame(`<rect class="sheet" x="6" y="62" width="92" height="128" rx="11"/><rect class="soft" x="44" y="67" width="16" height="2.500" rx="1.200"/>${icon(14, 75, 17, 'pb')}<rect class="soft" x="37" y="78" width="40" height="4" rx="2"/><rect class="soft" x="37" y="86" width="26" height="3" rx="1.500"/>
        ${[102, 118].map(y => `<rect class="soft" x="14" y="${y}" width="34" height="4" rx="2"/><rect class="soft" x="80" y="${y - 3}" width="9" height="9" rx="2.500"/>`).join('')}${glow(84.500, 141, 17, 2)}<rect class="now" x="10" y="130" width="84" height="22" rx="6"/><text x="15" y="143.500">Add to Home Screen</text><g class="line" transform="translate(85 141) scale(.62)"><rect x="-7.500" y="-7.500" width="15" height="15" rx="4"/><path d="M0 -4V4M-4 0H4"/></g><rect class="soft" x="14" y="164" width="30" height="4" rx="2"/>`, 2)}
      ${frame(`${[[14, 30], [37.500, 30], [61, 30], [14, 58], [61, 58], [14, 86], [37.500, 86], [61, 86]].map(([x, y]) => `<rect class="soft" x="${x}" y="${y}" width="17" height="17" rx="4"/>`).join('')}${glow(46, 66.500, 24, 3)}${icon(36.500, 57, 19, 'pc')}<text class="name" x="46" y="83" text-anchor="middle">12 Grapes</text><rect class="bar" x="11" y="160" width="82" height="25" rx="9"/>${[17, 36.500, 56, 75.500].map(x => `<rect class="soft" x="${x}" y="165" width="14" height="14" rx="3.500"/>`).join('')}`, 3)}
    </div>`;
  }

  function guide() {
    const at = PWA.place();
    if (at.inside) return `${heading(P.open)}
      <p class="lead">${at.ios ? P.insideIos : P.insideAndroid}</p>`;
    if (at.ios) return `${heading(P.iosTitle)}${phones()}${steps(P.ios, ['link', 'share', 'plus', 'on', 'home'])}<p class="caption">${P.iosHint}</p>`;
    if (at.android) return `${heading(P.iosTitle)}${steps(P.android, ['link', 'dots', 'plus', 'home'])}<p class="caption">${P.androidHint}</p>`;
    return `${heading(P.title)}<p class="lead">${P.desk}</p>`;
  }

  /* Android can hand a page over from an app like Instagram straight to Chrome */
  const toChrome = () => `intent://${CONFIG.url.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(CONFIG.url)};end`;

  Screens.install = (part = '') => {
    const at = PWA.place(), done = PWA.installed() || PWA.added();
    const page = done ? `${icon}${heading(P.added)}
        ${PWA.installed() ? '' : `<p class="caption">${P.addedHint}</p><p class="caption">${P.after}</p>`}<div class="actions">${sign(P.goOn, 'type="button" data-on', 'button')}</div>`
      : at.inside ? `${icon}${heading(P.title)}<p class="lead">${P.open}</p>
        <p class="caption">${P.otherStore}</p><div class="actions">${at.android ? sign(P.chrome, `href="${toChrome()}"`) + copyLink : `${sign(P.copyLink, 'type="button" data-copy-link', 'button')}<p class="caption address" data-address hidden></p>`}${button(P.later, 'on')}</div><p class="caption">${at.ios ? P.insideIos : P.insideAndroid}</p>`
      : part === 'guide' ? `${guide()}<p class="caption">${P.after}</p><div class="actions">${copyLink}${button(P.browser, 'on')}</div>`
      : `${icon}${heading(P.title, P.lead)}
        <div class="actions">${sign(P.add, 'type="button" data-add', 'button')}${button(P.later, 'on')}</div><p class="caption">${P.free}</p>`;
    return {
      cls: 'night offer-app',
      html: `${topbar(App.home())}<div class="body">${page}</div>`,
      mount(root) {
        if (!done) PWA.seen();
        const on = (name, then) => $(`[data-${name}]`, root)?.addEventListener('click', then);
        const away = () => { const from = history.state?.from; if (from && !/^(install|wishEditor|entry|ritualComplete|underTable)/.test(from)) App.leave(from); else App.replace(App.home()); };
        /* the browser's own question where there is one, otherwise the steps */
        on('add', async () => {
          const answer = await PWA.ask();
          if (answer === null) go('install/guide');
          else if (answer === false) { PWA.later(); away(); }
        });
        on('on', () => { if (!done) PWA.later(); away(); });
        on('copy-link', async () => {
          const shown = $('[data-address]', root);
          try { await navigator.clipboard.writeText(CONFIG.url); toast(T.share.copied); } catch { shown.textContent = CONFIG.url; shown.hidden = false; }
        });
      }
    };
  };
})();
