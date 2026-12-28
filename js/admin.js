/* The owner's workroom. This file has no power of its own: every number and every action comes from a function of the database that first checks
   whether the caller is an admin (docs/DATABASE_SETUP.sql). Nothing seen here is stored on the device; codes live only in this page's memory. */
(() => {
  const DEVICE = 'marcvali12.device', device = (() => { try { return JSON.parse(localStorage.getItem(DEVICE)) || {}; } catch { return {}; } })();
  const lang = device.lang === 'en' ? 'en' : 'ka', W = ADMIN[lang], E = CONFIG.year;
  document.documentElement.lang = lang; document.title = W.doc;
  const $ = (sel, root = document) => root.querySelector(sel), $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const app = $('#app'), two = n => String(n).padStart(2, '0'), when = at => { const d = new Date(at); return `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}, ${two(d.getHours())}:${two(d.getMinutes())}`; }, sum = (n, currency = 'GEL') => `${Number(n)} ${currency === 'GEL' ? CONFIG.currency : esc(currency)}`;
  const seal = '<span class="seal" aria-hidden="true"><img src="art/seal.webp" alt=""><img class="gleam" src="art/seal-gleam.webp" alt=""></span>';
  const sign = (label, attrs = 'type="button"') => `<button class="sign" ${attrs}>${seal}<span>${label}</span></button>`;
  const quiet = (label, attrs, icon = '') => `<button type="button" class="link" ${attrs}>${icon && Icons.ui(icon)}<span>${label}</span></button>`;
  const say = message => { const el = $('#toast'); el.textContent = message; el.classList.add('show'); clearTimeout(say.timer); say.timer = setTimeout(() => el.classList.remove('show'), Math.max(3000, message.length * 65)); };
  const said = error => W.errors[error?.kind] || W.errors.other;
  const copy = async text => { try { await navigator.clipboard.writeText(text); say(W.code.copied); } catch { /* the text can be selected by hand */ } };
  let me = null, fresh = null;   // the codes that were just made, until their file is saved
  addEventListener('beforeunload', e => { if (fresh) e.preventDefault(); });

  const head = `<header class="topbar"><a class="icon-btn" href="index.html" aria-label="${W.back}">${Icons.ui('back')}</a><span class="corner"><button type="button" class="icon-btn tongue" data-lang lang="${lang === 'en' ? 'ka' : 'en'}" aria-label="${W.otherLang}">${W.other}</button></span></header>`;
  const show = html => { app.innerHTML = `<section class="screen paper">${head}<div class="body">${html}</div></section>`; $('[data-lang]').onclick = () => { try { localStorage.setItem(DEVICE, JSON.stringify({ ...device, lang: lang === 'en' ? 'ka' : 'en' })); } catch { return; } location.reload(); }; };
  const title = (h, p = '') => `<div><h1 class="headline">${h}</h1>${p && `<p class="lead">${p}</p>`}</div>`;
  const leave = async () => { if (fresh) { go('codes'); return; } await Cloud.signOut(); me = null; door(); };

  /* While something is being asked every button inside waits; a second press can never do the same thing twice. */
  async function busy(root, work) {
    const buttons = $$('button', root).filter(b => !b.disabled);
    buttons.forEach(b => { b.disabled = true; }); root.setAttribute('aria-busy', 'true');
    try { return await work(); } finally { buttons.forEach(b => { b.disabled = false; }); root.removeAttribute('aria-busy'); }
  }

  /* ask(…): a question with one or two answers. run() may give back a message, which then stays in the dialog as an error. */
  function ask(heading, body, answers) {
    const d = document.createElement('dialog');
    d.setAttribute('aria-labelledby', 'ask');
    d.innerHTML = `<h2 class="section" id="ask">${heading}</h2>${body && `<p class="lead">${body}</p>`}<p class="error" role="alert"></p>
      <div class="actions">${answers.map((a, i) => `${sign(a.label, `type="button" data-answer="${i}"`)}${a.why ? `<p class="caption why">${a.why}</p>` : ''}`).join('')}${quiet(W.cancel, 'data-close')}</div>`;
    $('.screen').append(d);
    $('[data-close]', d).onclick = () => d.close();
    d.addEventListener('cancel', e => { if (d.hasAttribute('aria-busy')) e.preventDefault(); });
    d.addEventListener('close', () => d.remove());
    $$('[data-answer]', d).forEach(b => { b.onclick = () => busy(d, async () => {
      $('.error', d).textContent = '';
      try { const wrong = await answers[b.dataset.answer].run(); if (wrong) $('.error', d).textContent = wrong; else d.close(); }
      catch (error) { $('.error', d).textContent = answers[b.dataset.answer].lost && error.kind === 'net' ? answers[b.dataset.answer].lost : said(error); }
    }); });
    d.showModal();
  }

  /* one code, shown once */
  function oneCode({ code, number }) {
    const d = document.createElement('dialog');
    d.setAttribute('aria-labelledby', 'one');
    d.innerHTML = `<h2 class="section" id="one">${W.code.title(number)}</h2><p class="code" data-code>${esc(code)}</p><p class="caption">${W.code.once}</p>
      <div class="links">${quiet(W.code.copy, 'data-copy', 'copy')}${quiet(W.code.message, 'data-letter', 'chat')}${quiet(W.cancel, 'data-close', 'remove')}</div>`;
    $('.screen').append(d);
    d.addEventListener('cancel', e => e.preventDefault());   // it goes away only when somebody says so
    $('[data-copy]', d).onclick = () => copy(code); $('[data-letter]', d).onclick = () => copy(W.letter(code, CONFIG.url));
    $('[data-close]', d).onclick = () => { d.close(); d.remove(); };
    d.showModal();
  }

  /* ---------- the four rooms ---------- */
  const room = $r => $('[data-room]') === $r;   // the answer of a page that was left is thrown away
  const failed = (box, error, again) => { if (error.kind === 'session') { me = null; door(W.errors.session); return; } if (error.kind === 'denied') { denied(); return; } box.innerHTML = `<p class="error" role="alert">${said(error)}</p>${quiet(W.again, 'data-again', 'restore')}`; $('[data-again]', box).onclick = again; };
  const finder = (value = '') => `<form class="finder" role="search"><label class="field"><span>${W.search}</span><input class="input" name="q" type="search" value="${esc(value)}" autocapitalize="none" autocomplete="off" spellcheck="false" enterkeyhint="search"></label><button class="link" type="submit"><span>${W.find}</span></button></form>`;
  const rows = (list, one, searched) => list.length ? `<ul class="ledger">${list.map(one).join('')}</ul>${list.length === 60 ? `<p class="caption">${W.latest}</p>` : ''}` : `<p class="caption">${searched ? W.notFound : W.none}</p>`;

  const rooms = {
    async overview(box) {
      const n = await Cloud.rpc('admin_overview', { p_edition: E });
      if (!room(box)) return;
      const V = W.overview, line = key => `<div${key === 'saidPaid' ? ' class="sub"' : ''}><dt>${V[key]}</dt><dd>${n[key]}</dd></div>`;
      box.innerHTML = `<div class="income"><p class="caption">${V.revenue}</p><p class="price">${sum(n.revenue)}</p><p class="caption">${V.revenueWhy}</p></div>
        <dl class="counts">${['pending', 'saidPaid', 'confirmed', 'users', 'active', 'available', 'redeemed'].map(line).join('')}</dl><p class="caption">${V.private}</p>${quiet(W.again, 'data-again', 'restore')}`;
      $('[data-again]', box).onclick = () => go('overview');
    },

    async orders(box, { view = 'pending', q = '' } = {}) {
      const V = W.orders, list = await Cloud.rpc('admin_orders', { p_edition: E, p_view: view, p_search: q });
      if (!room(box)) return;
      const again = () => go('orders', { view, q });
      const given = o => o.status !== 'confirmed' ? '' : o.code ? (o.code.status === 'redeemed' ? V.codeUsed(o.code.number) : o.code.status === 'available' ? V.codeOut(o.code.number) : V.closed) : o.opened ? V.opened : o.fulfilment === 'account' ? V.waits : V.closed;
      box.innerHTML = `${finder(q)}<div class="tabs even" role="group" aria-label="${W.tabs.orders}">${Object.entries(V.views).map(([key, name]) => `<button type="button" data-view="${key}" aria-pressed="${!q && key === view}">${name}</button>`).join('')}</div>
        ${rows(list, (o, i) => `<li><div class="row"><b class="ref">${esc(o.reference)}</b><span>${sum(o.amount, o.currency)}</span></div><p class="say">${o.email ? esc(o.email) : V.noEmail}</p>
          <p class="caption">${[V.status[o.status], o.gift && V.gift].filter(Boolean).join(' · ')}${given(o) && `<br>${given(o)}`}<br>${V.created(when(o.createdAt))}${o.saidPaidAt && o.status === 'pending' ? `<br><b class="paid">${V.saidPaid(when(o.saidPaidAt))}</b>` : ''}</p>
          <div class="links across">${o.status === 'pending' ? quiet(V.confirm, `data-do="confirm" data-i="${i}"`) + quiet(V.cancel, `data-do="cancel" data-i="${i}"`) : ''}${o.status === 'confirmed' ? (o.code?.status === 'redeemed' || o.opened ? '' : quiet(V.newCode, `data-do="renew" data-i="${i}"`)) + quiet(V.refund, `data-do="refund" data-i="${i}"`) : ''}</div></li>`, q)}`;
      $('.finder', box).onsubmit = e => { e.preventDefault(); go('orders', { view, q: e.target.elements.q.value.trim() }); };
      $$('[data-view]', box).forEach(b => { b.onclick = () => go('orders', { view: b.dataset.view }); });

      const confirm = (o, give) => async () => {
        const got = await Cloud.rpc('admin_confirm_order', { p_order: o.id, p_give: give });
        if (got.status === 'active') return V.already;
        if (got.status !== 'ok') { say(W.errors.changed); again(); return ''; }
        await again(); if (got.code) oneCode(got); else say(`${V.done} ${got.opened ? V.opened : V.waits}`);
        return '';
      };
      const close = (o, word) => async () => { const got = await Cloud.rpc('admin_close_order', { p_order: o.id }); say(got.status === word ? V[word] : W.errors.changed); again(); return ''; };
      const doing = {
        confirm: o => ask(V.confirm, V.confirmWhy(sum(o.amount, o.currency), esc(o.reference)), [!o.gift && o.email && { label: V.account, why: V.accountWhy(esc(o.email)), run: confirm(o, 'account') }, { label: V.code, why: V.codeWhy, run: confirm(o, 'code') }].filter(Boolean)),
        cancel: o => ask(V.cancel, V.cancelWhy(esc(o.reference)), [{ label: V.cancel, run: close(o, 'cancelled') }]),
        refund: o => ask(V.refund, V.refundWhy, [{ label: V.refund, run: close(o, 'refunded') }]),
        renew: o => ask(V.newCode, V.newCodeWhy, [{ label: V.newCode, run: async () => { const got = await Cloud.rpc('admin_new_code', { p_order: o.id }); if (got.status === 'used') return V.used; if (got.status !== 'ok') { say(W.errors.changed); again(); return ''; } await again(); oneCode(got); return ''; } }])
      };
      $$('[data-do]', box).forEach(b => { b.onclick = () => doing[b.dataset.do](list[b.dataset.i]); });
    },

    async customers(box, { q = '' } = {}) {
      const V = W.customers, list = await Cloud.rpc('admin_customers', { p_edition: E, p_search: q });
      if (!room(box)) return;
      const ACT = { active: 'revoke', revoked: 'restore', none: 'open' };
      box.innerHTML = finder(q) + rows(list, (u, i) => `<li><p class="say">${esc(u.email)}</p><p class="caption">${[V.access[u.access], u.access !== 'none' && V.source[u.source]?.(esc(u.source === 'order' ? u.reference : u.code))].filter(Boolean).join(' · ')}<br>${V.since(when(u.createdAt))}</p>
        <div class="links across">${quiet(V[ACT[u.access]], `data-i="${i}"`)}</div></li>`, q);
      $('.finder', box).onsubmit = e => { e.preventDefault(); go('customers', { q: e.target.elements.q.value.trim() }); };
      $$('[data-i]', box).forEach(b => { b.onclick = () => {
        const u = list[b.dataset.i], act = ACT[u.access];
        ask(V[act], V[act + 'Why'](esc(u.email)), [{ label: V[act], run: async () => { await Cloud.rpc('admin_set_access', { p_user: u.id, p_edition: E, p_active: act !== 'revoke' }); say(act === 'revoke' ? V.revoked : V.restored); go('customers', { q }); return ''; } }]);
      }; });
    },

    async codes(box) {
      const V = W.codes;
      if (fresh) {
        const first = fresh[0].number, last = fresh[fresh.length - 1].number;
        box.innerHTML = `<p class="say">${V.ready(fresh.length, first, last)}</p><p class="caption" data-saved role="status"></p><div class="actions">${sign(V.download, 'type="button" data-file')}${quiet(V.forget, 'data-forget')}</div>`;
        const file = () => {
          const url = URL.createObjectURL(new Blob([`number,code\r\n${fresh.map(c => `${c.number},${c.code}`).join('\r\n')}\r\n`], { type: 'text/csv;charset=utf-8' }));
          const a = Object.assign(document.createElement('a'), { href: url, download: `12-grapes-${E}-codes-${first}-${last}.csv` });
          document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
          $('[data-saved]', box).textContent = V.saved;
        };
        $('[data-file]', box).onclick = file;
        $('[data-forget]', box).onclick = () => ask(V.forget, V.forgetWhy, [{ label: V.forget, run: async () => { fresh = null; go('codes'); return ''; } }]);
        if (!fresh.offered) { fresh.offered = true; file(); }
        return;
      }
      const n = await Cloud.rpc('admin_overview', { p_edition: E });
      if (!room(box)) return;
      box.innerHTML = `<p class="say">${V.counts(n.available, n.redeemed)}</p><p class="caption">${V.lead}</p><div class="links">${[100, 500, 1000].map(count => quiet(V.make(count), `data-count="${count}"`, 'plus')).join('')}</div>`;
      $$('[data-count]', box).forEach(b => { b.onclick = () => ask(V.make(+b.dataset.count), V.makeWhy(+b.dataset.count), [{ label: V.make(+b.dataset.count), lost: V.lostWhy, run: async () => {
        const got = await Cloud.rpc('admin_generate_codes', { p_count: +b.dataset.count, p_edition: E }, 60000);
        fresh = got.codes; go('codes'); return '';
      } }]); });
    }
  };

  async function go(name, how) {
    show(`<div><div class="who"><h1 class="headline">${W.title}</h1>${quiet(W.out, 'data-out', 'out')}</div><p class="caption">${esc(me.email)}</p></div><nav class="tabs" aria-label="${W.title}">${Object.entries(W.tabs).map(([key, word]) => `<button type="button" data-tab="${key}" aria-pressed="${key === name}">${word}</button>`).join('')}</nav><div data-room data-name="${name}"><p class="caption" role="status">${W.loading}</p></div>`);
    $$('[data-tab]').forEach(b => { b.onclick = () => go(b.dataset.tab); }); $('[data-out]').onclick = leave;
    const box = $('[data-room]');
    try { await rooms[name](box, how); if (room(box)) box.dataset.ready = '1'; } catch (error) { if (room(box)) failed(box, error, () => go(name, how)); }
  }

  /* ---------- the door ---------- */
  function denied() { show(title(W.denied.title, W.denied.lead(esc(me.email))) + `<div class="links">${quiet(W.out, 'data-out', 'out')}</div>`); $('[data-out]').onclick = leave; }
  function door(why = '') {
    const V = W.signIn;
    show(`${title(W.title, V.lead)}<form data-mail novalidate><label class="field"><span>${V.email}</span><input class="input" type="email" name="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254"></label><p class="error" role="alert">${why}</p>${sign(V.send, 'type="submit"')}</form>
      <form data-code novalidate hidden><p class="say" data-sent></p><label class="field"><span>${V.code}</span><input class="input" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="12"></label><p class="error" role="alert"></p><div class="actions">${sign(V.go, 'type="submit"')}${quiet(V.change, 'data-change')}</div></form>`);
    const mail = $('[data-mail]'), code = $('[data-code]'); let email = '';
    const turn = second => { mail.hidden = second; code.hidden = !second; (second ? code : mail).querySelector('input').focus(); };
    mail.onsubmit = e => { e.preventDefault(); busy(mail, async () => {
      $('.error', mail).textContent = ''; email = mail.elements.email.value.trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) { $('.error', mail).textContent = W.errors.email; return; }
      try { await Cloud.sendCode(email); $('[data-sent]').textContent = V.sent(email); turn(true); } catch (error) { $('.error', mail).textContent = said(error); }
    }); };
    code.onsubmit = e => { e.preventDefault(); busy(code, async () => {
      $('.error', code).textContent = '';
      try { await Cloud.verify(email, code.elements.code.value.replace(/\D/g, '')); } catch (error) { $('.error', code).textContent = said(error); return; }
      enter();
    }); };
    $('[data-change]').onclick = () => { code.elements.code.value = ''; turn(false); };
  }
  async function enter() {
    if (!Cloud.configured()) { show(title(W.title, W.setup)); return; }
    show(`${title(W.title)}<p class="caption" role="status">${W.loading}</p>`);
    try {
      me = await Cloud.who();
      if (!me) { door(); return; }
      if ((await Cloud.rpc('my_access', { p_edition: E })).admin) go('overview'); else denied();
    } catch (error) {
      if (error.kind === 'session') { me = null; door(W.errors.session); return; }
      show(`${title(W.title)}<p class="error" role="alert">${said(error)}</p>${quiet(W.again, 'data-again', 'restore')}`); $('[data-again]').onclick = enter;
    }
  }
  Cloud.onLeft(() => { if (me && !fresh) { me = null; door(); } });
  enter();
})();
