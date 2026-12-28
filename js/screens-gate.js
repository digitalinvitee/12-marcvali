/* 12. The way in: the gate after the night, signing in with a code from an email, the activation code, and the purchase.
   Nothing here opens the year. Every answer comes from the server (js/access.js), and pressing "I have paid" only tells the owner about it. */
(() => {
  const { $, $$, esc, topbar, sign, link, heading } = UI;
  const br = list => list.join('<br>'), GEL = o => `${Number(o.amount)} ${o.currency === 'GEL' ? CONFIG.currency : o.currency}`;
  const given = v => (typeof v === 'string' && v && !v.startsWith('YOUR_') ? v : '');
  const quiet = (label, name, icon = '') => link(label, `type="button" data-${name}`, { tag: 'button', icon });
  /* what went wrong, in words */
  const said = error => { const S = T.signIn; return { net: S.net, busy: S.busy, code: S.badCode, email: S.badEmail, setup: T.gate.setup, session: S.ended }[error?.kind] || S.failed; };

  /* the ways to reach the owner; only those that are filled in js/config.js */
  UI.contacts = (words = '') => {
    const { whatsapp, instagram, email } = CONFIG.contact, number = given(whatsapp).replace(/\D/g, ''), page = given(instagram);
    const list = [
      number && link(T.buy.whatsapp, `href="https://wa.me/${number}${words && '?text=' + encodeURIComponent(words)}" target="_blank" rel="noopener"`, { icon: 'chat' }),
      /^https:\/\//.test(page) && link(T.buy.instagram, `href="${esc(page)}" target="_blank" rel="noopener"`, { icon: 'link' }),
      given(email) && link(T.buy.mail, `href="mailto:${esc(given(email))}?subject=${encodeURIComponent(T.docTitle)}${words && '&body=' + encodeURIComponent(words)}"`, { icon: 'mail' })
    ].filter(Boolean);
    return list.length ? `<div class="links">${list.join('')}</div>` : `<p class="caption">${T.buy.noContact}</p>`;
  };
  UI.copy = async (text, shown) => {
    try { await navigator.clipboard.writeText(text); toast(T.buy.copied); }
    catch { if (shown) { const range = document.createRange(); range.selectNodeContents(shown); getSelection().removeAllRanges(); getSelection().addRange(range); } }
  };
  /* a button that is waiting for the server */
  const working = (button, label, on) => { const word = $('span:last-child', button); if (on) { button.dataset.word ??= word.textContent; word.textContent = label; } else if (button.dataset.word) { word.textContent = button.dataset.word; delete button.dataset.word; } button.disabled = on; };

  /* ---------- while the server is asked, and when it does not answer ---------- */
  const seal = '<img src="art/seal.webp" width="104" height="104" alt="">';
  window.Gate = {
    checking: () => ({ cls: 'night', html: `<div class="boot">${seal}<p>${T.brand}</p></div>` }),
    lost: () => ({
      cls: 'night', html: `<div class="boot stuck">${seal}<div><p>${br(T.gate.lost)}</p>${sign(T.gate.again, 'type="button" data-again', 'button')}</div></div>`,
      mount(root) { $('[data-again]', root).addEventListener('click', () => Access.again()); }
    })
  };
  /* where somebody goes whose year has just been opened or found again */
  const onward = () => (Store.legacy() && !Store.once('old.' + Access.user().id) ? 'older' : App.begin() || 'grapes');

  /* ---------- the gate ---------- */
  Screens.unlock = () => {
    const state = Access.state(), order = Access.order(), waiting = order?.status === 'pending' && !order.gift, shown = Store.IDS.map(() => 'empty'), G = T.gate;
    const words = !Cloud.configured() ? `<p class="caption">${G.setup}</p>${sign(G.inside, 'href="#manifesto"')}`
      : state === 'revoked' ? `<p class="caption">${G.revoked}</p>${UI.contacts()}`
      : `<div class="actions">${sign(waiting ? T.buy.next : G.buy, 'href="#purchase"')}<div class="links across">${link(G.code, 'href="#activate"')}${state === 'none' ? '' : link(G.signIn, 'href="#signIn"')}${link(G.inside, 'href="#manifesto"')}</div></div>`;
    return {
      cls: 'night full lamplit gate',
      html: `${topbar('underTable', true)}
        <div class="scene vineyard"><div class="cluster-wrap">${Cluster.html(shown, { id: 'g-' })}</div></div>
        <div class="body under"><h1 class="hero">${br(G.title)}</h1><p class="lead">${waiting ? `${T.buy.reference}: ${esc(order.reference)}` : G.lead}</p>${words}</div>`,
      mount(root) {
        Cluster.mount(root, shown, {}, bunch => { if (!App.waited) { App.waited = true; Cluster.arrive(bunch); } else Cluster.sweep(bunch, .4); });
        if (state === 'none') Access.look();
      }
    };
  };

  /* ---------- signing in ----------
     One page, two moments: the address, then the six digits. signIn/code: on the way to an activation code. signIn/buy: after an order was confirmed. */
  const PENDING = 'marcvali12.signin', FRESH = 10 * 60e3, PAUSE = 60;
  const pending = value => { try { if (value === undefined) { const p = JSON.parse(localStorage.getItem(PENDING)); return p && Date.now() - p.at < FRESH ? p : null; } if (value) localStorage.setItem(PENDING, JSON.stringify(value)); else localStorage.removeItem(PENDING); } catch { /* then the address is written once more */ } return null; };

  Screens.signIn = (way = '') => {
    const S = T.signIn;
    return {
      cls: 'night entering',
      html: `${topbar('unlock')}<div class="body">
        <div class="meet">${SoloGrape.html(8)}</div>
        <form data-mail novalidate>${heading(S.title, way === 'code' ? S.leadCode : way === 'buy' ? S.leadBuy : S.lead)}
          <label class="field"><span>${S.email}</span><input class="input" type="email" name="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254" enterkeyhint="send" placeholder="${S.emailHint}"></label>
          <p class="error" role="alert"></p>${sign(S.send, 'type="submit"', 'button')}
          <p class="caption">${S.agree} <a href="#privacy">${S.privacy}</a>.</p></form>
        <form data-code novalidate hidden><div><h1 class="headline" tabindex="-1">${S.codeTitle}</h1><p class="lead" data-sent></p></div>
          <label class="field digits"><span>${S.code}</span><input class="input" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="12" enterkeyhint="done">
            <span class="garland" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map(i => UI.berry(i, 'empty')).join('')}</span></label>
          <p class="error" role="alert"></p>
          <div class="actions">${sign(S.check, 'type="submit"', 'button')}${quiet(S.resend, 'resend')}${quiet(S.other, 'other')}</div>
          <p class="caption">${S.nothing}</p></form></div>`,
      mount(root) {
        const mail = $('[data-mail]', root), code = $('[data-code]', root), field = mail.elements.namedItem('email'), digits = code.elements.namedItem('code'), dots = $$('.garland .dot', root), again = $('[data-resend]', root);
        let who = pending(), busy = false, clock = 0, solo = null, berry = null, gone = false;
        const say = (form, text) => { $('.error', form).textContent = text; };
        const warm = (glow, gold) => { if (!berry) return; if (Motion.calm || !window.gsap) { Object.assign(berry, { glow, gold }); solo.redraw(); } else gsap.to(berry, { glow, gold, duration: .6, ease: 'power2.out', overwrite: 'auto' }); };
        const value = () => digits.value.replace(/\D/g, '').slice(0, 6);
        const paint = () => { const n = value().length; dots.forEach((dot, k) => { dot.className = `dot ${k < n ? 'saved' : 'empty'}`; }); warm(.1 + n * .05, n / 6 * Grapes3D.LEVEL.saved); };

        function tick() {
          clearTimeout(clock);
          const left = who ? Math.ceil(PAUSE - (Date.now() - who.at) / 1000) : 0;
          again.disabled = left > 0; $('span', again).textContent = left > 0 ? S.resendIn(left) : S.resend;
          if (left > 0) clock = setTimeout(tick, 1000);
        }
        function turn() {
          mail.hidden = !!who; code.hidden = !who;
          if (who) { $('[data-sent]', root).textContent = S.codeLead(who.email); tick(); paint(); }
        }
        async function send(email, form, button) {
          if (busy) return;
          busy = true; say(form, ''); working(button, S.sending, true);
          try {
            await Cloud.sendCode(email);
            if (gone) return;
            const second = !!who;
            who = { email, at: Date.now() }; pending(who); digits.value = ''; turn(); digits.focus({ preventScroll: true });
            if (second) toast(S.resent);
          } catch (error) { if (!gone) say(form, said(error)); }
          finally { busy = false; working(button, '', false); tick(); }
        }
        mail.addEventListener('submit', e => {
          e.preventDefault();
          const email = field.value.trim().toLowerCase();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { say(mail, S.badEmail); field.focus(); return; }
          send(email, mail, $('.sign', mail));
        });
        again.addEventListener('click', () => send(who.email, code, again));
        $('[data-other]', root).addEventListener('click', () => { if (busy) return; field.value = who.email; who = null; pending(null); say(mail, ''); turn(); field.focus(); warm(.1, 0); });
        field.addEventListener('input', () => { say(mail, ''); warm(.05 + .3 * (1 - Math.exp(-field.value.length / 12)), 0); });

        async function check() {
          if (busy) return;
          if (value().length < 6) { say(code, S.badCode); digits.focus(); return; }
          busy = true; say(code, ''); working($('.sign', code), S.checking, true);
          try {
            const person = await Cloud.verify(who.email, value());
            pending(null); await Access.enter(person);
            if (gone) return;
            const state = Access.state();
            digits.blur(); Sound.play('save'); warm(.5, Grapes3D.LEVEL.saved);
            if (!Motion.calm) { const box = $('.solo', root); Dust.burst($('.meet', root), { x: $('.meet', root).clientWidth / 2, y: box.offsetTop + box.clientHeight / 2, count: 36, reach: 110, life: 1.3 }); }
            setTimeout(() => { if (gone) return; App.replace(state === 'active' ? onward() : state === 'none' && way === 'code' ? 'activate' : state === 'none' && way === 'buy' ? 'purchase' : 'unlock'); App.refreshed(); }, Motion.calm ? 0 : 750);
          } catch (error) {
            if (gone) return;
            busy = false; working($('.sign', code), '', false);
            if (error.kind === 'code') { digits.value = ''; paint(); digits.focus(); }
            // signed in, but the year could not be fetched: the ordinary beginning of a visit asks again
            if (Cloud.remembered() && error.kind !== 'code') { Access.again(); return; }
            say(code, said(error));
          }
        }
        code.addEventListener('submit', e => { e.preventDefault(); check(); });
        digits.addEventListener('input', () => { digits.value = value(); say(code, ''); paint(); if (value().length === 6) check(); });

        SoloGrape.mount(root, 8, 0, (api, b) => { solo = api; berry = b; Object.assign(berry, { glow: .1, wake: .5 }); if (Motion.calm) solo.redraw(); if (who) paint(); });
        turn();
        if (matchMedia('(hover: hover) and (pointer: fine)').matches) (who ? digits : field).focus({ preventScroll: true });
        return () => { gone = true; clearTimeout(clock); };
      }
    };
  };

  /* ---------- the activation code ---------- */
  const LENGTH = 16;
  /* what was typed or pasted as the sixteen signs of a code; letters that look like numbers become them */
  function signs(text) {
    let v = text.toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (v.startsWith('GRAPE') && v.length !== LENGTH) v = v.slice(5);
    return v.replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, '').slice(0, LENGTH);
  }
  Screens.activate = () => {
    const A = T.activate;
    return {
      cls: 'night entering',
      html: `${topbar('unlock')}<div class="body">
        <div class="meet">${SoloGrape.html(8)}</div>
        <form novalidate>${heading(A.title, A.lead)}
          <label class="field ticket"><span>${A.code}</span><span class="line"><b aria-hidden="true">GRAPE-</b><input class="input" name="code" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="XXXX-XXXX-XXXX-XXXX"></span></label>
          <p class="error" role="alert"></p>
          <div class="actions">${sign(A.go, 'type="submit"', 'button')}${link(A.noCode, 'href="#purchase"')}</div>
          <p class="caption">${A.once}</p></form></div>`,
      mount(root) {
        const form = $('form', root), field = form.elements.namedItem('code'), error = $('.error', root);
        let busy = false, solo = null, berry = null, gone = false;
        const warm = (glow, gold, duration = .5) => { if (!berry) return; if (Motion.calm || !window.gsap) { Object.assign(berry, { glow, gold }); solo.redraw(); } else gsap.to(berry, { glow, gold, duration, ease: 'power2.out', overwrite: 'auto' }); };
        const paint = () => { const k = signs(field.value).length / LENGTH; warm(.08 + .3 * k, Grapes3D.LEVEL.saved * k); };
        field.addEventListener('input', () => {
          const end = field.selectionStart === field.value.length, next = signs(field.value).replace(/(.{4})(?=.)/g, '$1-');
          error.textContent = '';
          if (end || next.length > 18) field.value = next;   // in the middle of a correction nothing jumps
          paint();
        });
        form.addEventListener('submit', async e => {
          e.preventDefault();
          if (busy) return;
          const code = signs(field.value);
          field.value = code.replace(/(.{4})(?=.)/g, '$1-');
          if (code.length < LENGTH) { error.textContent = /^\d{6}$/.test(code) ? A.says.reference : A.says.format; field.focus(); return; }
          busy = true; error.textContent = ''; working($('.sign', form), A.checking, true);
          let status = '';
          try { status = await Access.redeem('GRAPE-' + code.replace(/(.{4})(?=.)/g, '$1-')); } catch (failure) {
            if (gone) return;
            busy = false; working($('.sign', form), '', false); error.textContent = said(failure);
            if (failure.kind === 'net') Access.look();   // perhaps only the answer was lost and the year is already open
            return;
          }
          if (gone) return;
          busy = false; working($('.sign', form), '', false);
          if (status !== 'ok' && status !== 'already') { error.textContent = A.says[status] || T.signIn.failed; paint(); return; }
          opened(status);
        });
        /* the year is open: the grape turns to gold, and only then the way goes on */
        function opened(status) {
          field.blur(); Sound.play('complete'); warm(.42, Grapes3D.LEVEL.sealed, 1.4);
          const meet = $('.meet', root), box = $('.solo', root);
          Dust.burst(meet, { x: meet.clientWidth / 2, y: box.offsetTop + box.clientHeight / 2, count: 80, reach: 190, life: 2.4 });
          form.innerHTML = `<div role="status"><h1 class="headline" tabindex="-1">${br(A.done)}</h1><p class="lead">${status === 'already' ? A.says.already : A.doneLead}</p></div>${sign(A.start, 'href="#grapes"')}`;
          $('.headline', form).focus({ preventScroll: true });
          Motion.enter($$('form > *', root), { delay: .5, stagger: .2, duration: .8 });
          $('.sign', form).addEventListener('click', e => { e.preventDefault(); App.replace(onward()); App.refreshed(); });
        }
        SoloGrape.mount(root, 8, 0, (api, b) => { solo = api; berry = b; Object.assign(berry, { glow: .08, wake: .5 }); if (Motion.calm) solo.redraw(); paint(); });
        if (matchMedia('(hover: hover) and (pointer: fine)').matches) field.focus({ preventScroll: true });
        return () => { gone = true; };
      }
    };
  };

  /* ---------- the purchase ----------
     purchase: for oneself. purchase/gift: a code for somebody else, also for those whose year is already open. */
  Screens.purchase = way => {
    const B = T.buy, active = Access.state() === 'active', signed = Access.signedIn(), kept = Access.order();
    const order = kept && (active ? kept.gift && kept.status === 'pending' : way !== 'gift' || kept.gift) ? kept : null, gift = active || way === 'gift';
    const step = (n, text) => `<li><b>${n}</b><span>${text}</span></li>`;
    const start = () => `<form novalidate>
        <p class="price">${CONFIG.price} ${CONFIG.currency}</p>
        ${active ? `<p class="lead">${B.giftWhy}</p>` : `<label class="choice"><span>${B.gift}<small class="caption">${B.giftWhy}</small></span><input type="checkbox" role="switch" name="gift" ${gift ? 'checked' : ''}></label>`}
        ${signed ? '' : `<label class="field"><span>${B.email}</span><input class="input" type="email" name="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254" enterkeyhint="done" placeholder="${T.signIn.emailHint}"></label><p class="caption">${B.emailWhy}</p>`}
        <p class="error" role="alert"></p>
        <div class="actions">${sign(B.next, 'type="submit"', 'button')}${active ? '' : link(T.gate.code, 'href="#activate"')}</div>
        <p class="caption"><a href="#privacy">${T.account.privacy}</a></p></form>`;
    const banks = CONFIG.bank.accounts, any = banks.some(a => given(a.iban)), holder = given(CONFIG.bank.holder);
    const details = o => `
        <section class="due"><div><span class="caption">${B.amount}</span><p class="price">${GEL(o)}</p></div>
          <div><span class="caption">${B.reference}</span><p class="number" data-reference>${esc(o.reference)}</p>${quiet(B.copyReference, 'copy-reference', 'copy')}<p class="caption">${B.referenceWhy}</p></div></section>
        <section>${holder ? `<p class="caption">${B.holder}</p><p class="say">${esc(holder)}</p>` : ''}
          ${any ? '' : `<p class="lead">${B.noAccounts}</p>`}
          <ul class="banks">${banks.map((a, i) => `<li><h2 class="section">${esc(a.bank[document.documentElement.lang] || a.bank.ka)}</h2>${given(a.iban) ? `<p class="iban" data-iban="${i}">${esc(a.iban.replace(/\s/g, '').replace(/(.{4})(?=.)/g, '$1 '))}</p>${quiet(B.copyIban, `copy-iban="${i}"`, 'copy')}` : `<p class="caption">${B.missing}</p>`}</li>`).join('')}</ul></section>
        <section><h2 class="section">${B.steps}</h2><ol class="guide plain">${B.how.map((text, i) => step(i + 1, text)).join('')}</ol></section>
        <section><div data-state role="status">${o.saidPaid ? `<p class="lead">${B.paidSaid}</p>` : ''}</div>
          <div class="actions">${o.saidPaid ? sign(B.check, 'type="button" data-check', 'button') : sign(B.paid, 'type="button" data-paid', 'button')}</div>
          <h2 class="section contact">${B.contact}</h2>${UI.contacts(B.message(o.reference))}</section>
        ${quiet(B.another, 'another')}`;
    const ended = o => `<section role="status"><p class="lead">${o.status !== 'confirmed' ? B.cancelled : `${B.confirmed} ${o.fulfilment === 'account' ? B.confirmedAccount : B.confirmedCode}`}</p>
        <div class="actions">${o.status !== 'confirmed' ? sign(B.another, 'type="button" data-another', 'button') : o.fulfilment === 'account' ? sign(T.gate.signIn, 'href="#signIn/buy"') : sign(T.gate.code, 'href="#activate"')}</div></section>${o.status === 'confirmed' ? quiet(B.another, 'another') : ''}${UI.contacts(B.message(o.reference))}`;
    return {
      cls: 'night buying',
      html: `${topbar(active ? App.home() : 'unlock')}<div class="body">${heading(B.title, order ? '' : B.lead)}
        ${!Cloud.configured() ? `<p class="caption">${T.gate.setup}</p>${UI.contacts()}` : order ? (order.status === 'pending' ? details(order) : ended(order)) : start()}</div>`,
      mount(root) {
        let gone = false, clock = 0;
        const form = $('form', root), on = (name, then) => $(`[data-${name}]`, root)?.addEventListener('click', then), keep = change => Access.keepOrder(Object.assign(order, change));
        form?.addEventListener('submit', async e => {
          e.preventDefault();
          const field = form.elements.namedItem('email'), email = field?.value.trim().toLowerCase() || null, error = $('.error', form), button = $('.sign', form);
          if (field && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { error.textContent = T.signIn.badEmail; field.focus(); return; }
          if (button.disabled) return;
          error.textContent = ''; working(button, B.making, true);
          try {
            const made = await Cloud.rpc('create_order', { p_edition: CONFIG.year, p_email: email, p_gift: active || form.elements.namedItem('gift').checked });
            if (gone) return;
            if (made.status !== 'ok') { error.textContent = made.status === 'email' ? T.signIn.badEmail : B[made.status] || T.signIn.failed; return; }
            const { id, reference, amount, currency, gift } = made;
            Access.keepOrder({ id, reference, amount, currency, gift, status: 'pending', fulfilment: null, saidPaid: false });
            App.render();
          } catch (failure) { if (!gone) error.textContent = said(failure); } finally { if (!gone && button.isConnected) working(button, '', false); }
        });
        on('copy-reference', () => UI.copy(order.reference, $('[data-reference]', root)));
        $$('[data-copy-iban]', root).forEach(b => b.addEventListener('click', () => UI.copy(banks[b.dataset.copyIban].iban.replace(/\s/g, ''), $(`[data-iban="${b.dataset.copyIban}"]`, root))));
        on('another', () => { Access.keepOrder(null); App.render(); });

        /* asks how the order stands. The answer of the server decides; this page never does */
        async function ask(paid, loud) {
          clearTimeout(clock);
          try {
            const now = await Cloud.rpc('order_state', { p_order: order.id, p_said_paid: paid });
            if (gone) return;
            if (now.status !== 'pending') { keep(now); if (signed && now.fulfilment === 'account') { await Access.look(); if (!active && Access.state() === 'active' && App.route.startsWith('purchase')) { App.replace(onward()); return; } if (gone) return; } App.render(true); return; }
            if (paid && !order.saidPaid) { keep({ saidPaid: true }); App.render(true); return; }
            if (loud) toast(B.still);
          } catch (failure) { if (loud && !gone) toast(said(failure)); }
          if (order.saidPaid && !gone) clock = setTimeout(() => (document.hidden ? null : ask(false)), 30000);
        }
        const press = (name, paid) => on(name, async e => { const b = e.currentTarget; if (b.disabled) return; b.disabled = true; await ask(paid, true); if (b.isConnected) b.disabled = false; });
        press('paid', true); press('check', false);
        const back = () => { if (!document.hidden && order?.status === 'pending') ask(false); };
        if (order?.status === 'pending' && Cloud.configured()) { ask(false); document.addEventListener('visibilitychange', back); }
        return () => { gone = true; clearTimeout(clock); document.removeEventListener('visibilitychange', back); };
      }
    };
  };
})();
