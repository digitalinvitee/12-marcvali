/* The app on the home screen: where it runs, how it gets there, what it can do without internet, and how a new version comes.
   Everything here is an extra. Without a service worker or an install prompt the app is exactly what it was. */
window.PWA = (() => {
  const P = T.pwa, ua = navigator.userAgent, worker = navigator.serviceWorker;

  /* ---------- where are we ---------- */
  const shown = matchMedia('(display-mode: standalone)');
  /* only what the system itself says; a button that was once pressed proves nothing */
  const installed = () => shown.matches || navigator.standalone === true;
  function place() {
    const ios = /iPhone|iPad|iPod/.test(ua) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;   // an iPad calls itself a Mac
    const android = /Android/.test(ua);
    const inside = !installed() && (/Instagram|FBAN|FBAV|FB_IAB|Messenger|musical_ly|Bytedance|TikTok|Snapchat|Pinterest|LinkedInApp|Line\/|MicroMessenger|Telegram/i.test(ua) || android && /; wv\)/.test(ua) || ios && !/Safari\//.test(ua));
    return { ios, android, inside, desk: !ios && !android };
  }
  const phone = () => { const at = place(); return at.ios || at.android || at.inside; };

  /* ---------- getting onto the home screen ---------- */
  let ticket = null, added = false;    // ticket: the browser's own question, usable once and only after a tap; added: the browser reported it in this very visit
  const offer = () => !installed() && !added && (phone() || !!ticket);
  const links = () => UI.$$('[data-install]').forEach(el => { el.hidden = !offer(); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ticket = e; links(); });
  addEventListener('appinstalled', () => { ticket = null; added = true; links(); if (App.route.startsWith('install')) App.render(true); else toast(P.added); });
  shown.addEventListener?.('change', () => { dress(); links(); });
  /* asks the browser's own question. true: accepted, false: not now, null: this browser has none */
  async function ask() {
    const question = ticket;
    if (!question) return null;
    ticket = null;
    try { await question.prompt(); return (await question.userChoice).outcome === 'accepted'; } catch { return null; }
  }
  /* once, by itself, when all twelve wishes are sealed; later only where somebody looks for it */
  const first = () => offer() && !Store.once('offered') && !Store.once('later');
  const seen = () => Store.once('offered', true), later = () => Store.once('later', true);
  const dress = () => document.documentElement.classList.toggle('app', installed());
  dress();

  /* ---------- without internet ---------- */
  let ready = false, version = '', words = '';   // words: something to say as soon as nobody is disturbed by it
  const offline = () => !navigator.onLine;
  const quiet = () => !!document.querySelector('.nav') && !App.writing();
  const speak = () => {
    if (!words || !quiet()) return;
    if (document.getElementById('toast').classList.contains('show')) { setTimeout(speak, 1500); return; }   // another word is being said
    toast(words); if (words === P.ready) Store.once('ready', true); words = '';
  };
  const say = text => { words = text; speak(); };
  const tell = (type, extra = {}, limit = 90000) => new Promise(done => {
    if (!worker?.controller) { done(null); return; }
    const line = new MessageChannel(); line.port1.onmessage = e => done(e.data); setTimeout(done, limit, null);
    worker.controller.postMessage({ type, ...extra }, [line.port2]);
  });
  function learn(state) {
    if (!state) return;
    ready = state.ready; version = state.version;
    status();
    if (ready && !Store.once('ready')) say(P.ready);
  }
  /* the large pictures come when the page itself has everything it needs; not on a connection where every megabyte counts */
  async function prepare() {
    const room = await navigator.storage?.estimate?.().then(e => e.quota - e.usage).catch(() => null);
    learn(await tell('prepare', { saver: !!navigator.connection?.saveData || typeof room === 'number' && room < 2e7 }));
  }
  const status = () => UI.$$('[data-offline]').forEach(el => { el.textContent = ready ? P.ready : worker?.controller ? P.preparing : ''; });
  addEventListener('offline', () => { if (worker?.controller) say(P.offline); });
  addEventListener('online', () => { if (words === P.offline) words = ''; if (worker?.controller) { check(false); if (!ready) prepare(); } });

  /* ---------- a new version ---------- */
  let reg = null, asking = false, stale = false, reloading = false, checked = 0, notNow = false;
  const again = () => { if (reloading) return; reloading = true; location.reload(); };
  const settled = () => UI.saveAll() && !App.writing();
  function notice() {
    const el = document.getElementById('notice'), show = !!reg?.waiting && !!worker.controller && !notNow && quiet();
    if (show && el.hidden) {
      el.innerHTML = `<p>${P.update}</p><div><button type="button" data-yes>${P.updateGo}</button><button type="button" data-no>${P.later}</button></div>`;
      UI.$('[data-yes]', el).onclick = update;
      UI.$('[data-no]', el).onclick = () => { notNow = true; notice(); };   // it takes over by itself when the app is closed and opened again
    }
    el.hidden = !show;
  }
  /* first everything that was written, then the new version; never the other way round */
  function update() {
    if (!reg?.waiting || asking) return;
    if (!UI.saveAll()) { toast(T.saveFailed); return; }
    asking = true;
    reg.waiting.postMessage({ type: 'activate' });
    setTimeout(() => { if (!reloading) { asking = false; notice(); } }, 10000);
  }
  /* an open page keeps working with the scripts it has; it changes over at once only where the button was pressed or nobody is writing */
  function changed() {
    if (asking || document.hidden && settled()) again(); else stale = true;
  }
  function watch(next) { next?.addEventListener('statechange', () => { if (next.state === 'installed') notice(); }); }
  async function check(loud) {
    if (!reg) { if (loud) toast(offline() ? P.needsNet : P.newest); return; }
    if (loud && offline()) { toast(P.needsNet); return; }
    checked = Date.now();
    try { await reg.update(); } catch { if (loud) toast(P.needsNet); return; }
    if (loud) { notNow = false; if (reg.installing || reg.waiting) notice(); else toast(P.newest); }
  }

  /* The everyday preview (localhost:4127) has no /12-marcvali/ in its address: there every change has to be visible at once, so nothing is kept. */
  const wanted = () => !!worker && isSecureContext && location.pathname.startsWith('/12-marcvali/');
  async function start() {
    if (!wanted()) return;
    let had = !!worker.controller;
    worker.addEventListener('controllerchange', () => { if (had) changed(); else { had = true; setTimeout(prepare, 1500); } });
    try { reg = await worker.register('sw.js', { scope: './', updateViaCache: 'none' }); } catch { return; }
    if (!reg) return;   // then the app simply stays an ordinary page
    watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing));
    notice();
    if (worker.controller) { if (offline()) say(P.offline); setTimeout(prepare, 4000); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - checked > 36e5) check(false); });
    checked = Date.now();
  }
  if (document.readyState === 'complete') start(); else addEventListener('load', start);

  /* ---------- every new page ---------- */
  function page() {
    if (stale && settled()) { again(); return; }
    links(); status(); notice(); speak();
    keep();
  }
  /* asks the browser once not to clean this storage up first; it may refuse, and nothing is promised to anybody */
  async function keep() {
    if (App.route !== 'dashboard' || Store.once('persist') || !navigator.storage?.persist || Store.count() < (installed() ? 1 : 3)) return;
    Store.once('persist', true);
    try { if (!await navigator.storage.persisted()) await navigator.storage.persist(); } catch { /* as before */ }
  }

  return { installed, place, offer, ask, first, seen, later, page, check, offline, added: () => added, prompt: () => !!ticket, version: () => version, state: () => tell('state', {}, 4000), refused: () => Store.once('later') };
})();
