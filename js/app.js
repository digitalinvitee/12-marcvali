/* Router and shared interactions. */
window.go = route => { if (location.hash === '#' + route) App.render(); else location.hash = route; };

/* undo: a function; the message then offers to take the last step back and stays a little longer */
window.toast = (message, undo) => {
  const el = document.getElementById('toast'), away = () => el.classList.remove('show', 'undo');
  el.textContent = message;
  el.classList.add('show'); el.classList.toggle('undo', !!undo);
  if (undo) {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: T.undo });
    button.onclick = () => { away(); if (undo()) App.render(true); else toast(T.saveFailed); };
    el.append(button);
  }
  clearTimeout(window.toast.timer);
  window.toast.timer = setTimeout(away, undo ? 8000 : Math.max(2800, message.length * 65));
};

UI.dialog = (title, body, confirmLabel, onConfirm) => {
  const d = document.getElementById('dialog');
  d.innerHTML = `<form method="dialog"><h2 class="section">${title}</h2><p class="lead">${body}</p>
    <div class="actions">${UI.sign(confirmLabel, 'value="yes"', 'button')}${UI.link(T.cancel, 'value="no"', { tag: 'button' })}</div></form>`;
  d.returnValue = '';
  d.onclose = () => { if (d.returnValue === 'yes') onConfirm(); };
  d.showModal();
};

window.App = {
  route: location.hash.slice(1),

  /* somebody is in the middle of something: no reload and no notice now */
  writing: () => Motion.busy || !!document.querySelector('.writing, .entry, dialog[open], .lentil-stage, .mend') || !!document.activeElement?.matches('input:not([type=checkbox], [type=radio]), textarea, select')
    || UI.$$('[data-add] .input').some(input => input.value.trim()),

  /* ---------- who may go where ----------
     Pages anybody may see; the rooms of the year open with the twelfth wish; everything else needs an open year.
     This only keeps the way clear. What protects the writings is the database: it gives nothing to anybody else. */
  open: name => ['', 'intro', 'underTable', 'unlock', 'manifesto', 'signIn', 'activate', 'purchase', 'privacy', 'install', 'account'].includes(name),
  late: name => ['dashboard', 'wishDetail', 'focus', 'journal', 'entry', 'monthlyJournal', 'visionBoard', 'yearReview', 'wallpaper', 'profile', 'settings', 'share'].includes(name),
  home: () => (Access.state() !== 'active' ? 'intro' : Store.whole() ? 'dashboard' : 'grapes'),
  /* where somebody who opens the app belongs: with all wishes at home, in the middle of wishing at the next grape, otherwise at the beginning */
  begin: () => (Access.state() !== 'active' ? '' : Store.whole() ? 'dashboard' : Journey.begun() ? (Journey.resume() ? 'wishEditor/' + Journey.resume() : 'grapes') : ''),
  /* the address this one has to become, or null when it may stay */
  detour(name, param) {
    const state = Access.state(), known = Object.hasOwn(Screens, name);
    if (!known) return this.begin() || null;
    if (state === 'active') {
      if (['unlock', 'activate', 'signIn'].includes(name)) return this.home();
      return !Store.whole() && (this.late(name) || name === 'wishes') ? 'grapes' : null;
    }
    if (!this.open(name)) return 'unlock';
    if (state === 'guest') return name === 'account' ? 'signIn' : name === 'activate' ? 'signIn/code' : null;
    return name === 'signIn' ? (state === 'none' ? 'activate' : 'unlock') : null;
  },

  /* The account has answered, or something came from another phone: the page shows it, but never under the hands of somebody who is writing. */
  refreshed() {
    let wanted = '';
    try { wanted = JSON.parse(localStorage.getItem('marcvali12.device'))?.lang; } catch { /* the page stays as it is */ }
    if (wanted && wanted !== document.documentElement.lang && Access.signedIn()) { if (this.writing()) return; location.reload(); return; }
    const [name, param] = this.route.split('/');
    if (document.querySelector('#app .boot') || this.detour(name, param)) { this.render(); return; }
    if (Motion.busy) { clearTimeout(this.soon); this.soon = setTimeout(() => this.refreshed(), 500); return; }
    if (!this.writing()) this.render(true);
  },

  /* The address changes, the page and the history do not. */
  rename(route) { history.replaceState(history.state, '', '#' + route); this.route = route; },
  /* Another page takes the place of this one: the Back button will not return here. */
  replace(route) { this.rename(route); this.render(); },
  /* Leaves a page for good: one step back when it was opened from there, otherwise the other page takes its place. */
  leave(route) {
    if (history.state?.from !== route) { this.replace(route); return; }
    const here = this.route;
    history.back();
    setTimeout(() => { if (this.route === here) this.replace(route); }, 600);
  },

  /* keepScroll: re-render the same screen after an edit */
  render(keepScroll) {
    this.unmount?.(); this.unmount = null;
    Motion.cancel();
    // a transition may hand something over to the next screen, once
    this.arrived = this.carry; this.carry = null;
    this.route = location.hash.slice(1);
    let [name, param] = this.route.split('/');
    const state = Access.state(), personal = !Object.hasOwn(Screens, name) || name === 'account' || name === 'unlock' || !this.open(name);
    // while the server is being asked, a private address waits and keeps itself
    const waits = personal && (state === 'checking' || state === 'lost'), to = waits ? null : this.detour(name, param);
    if (to) { this.rename(to); [name, param] = to.split('/'); }
    const screen = waits ? Gate[state] : Object.hasOwn(Screens, name) ? Screens[name] : Screens.intro;
    const view = screen(param);
    const root = document.getElementById('app');
    const y = scrollY;
    root.innerHTML = `<div class="screen ${view.cls}"${keepScroll ? ' style="animation:none"' : ''}>${view.html}</div>`;
    const unmount = view.mount?.(root);
    this.unmount = typeof unmount === 'function' ? unmount : null;
    document.querySelector('meta[name="theme-color"]').content = view.cls.startsWith('paper') && !view.cls.includes('dawn') ? '#F5EBDD' : '#130C16';
    if (keepScroll) scrollTo(0, y);
    else { scrollTo(0, 0); if (!root.contains(document.activeElement)) root.focus({ preventScroll: true }); }
    PWA.page();
    // the copy of this device could not be read or written: said once per visit
    const problem = Store.problem();
    if (problem && this.told !== problem) { this.told = problem; toast(T.problems[problem]); }
  }
};

document.addEventListener('click', e => {
  const button = e.target.closest('[data-action="sound"]');
  if (!button) return;
  Sound.toggle();
  button.outerHTML = UI.soundButton();
});
/* The arrow of a page leads to the page it was opened from; its own address is only for a page that was opened directly. */
document.addEventListener('click', e => {
  const up = e.target.closest('a[data-up]'), from = history.state?.from;
  if (!up || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || !from || from === App.route || /^(intro|underTable|wishEditor|entry|lentilRitual|ritualComplete)/.test(from)) return;
  e.preventDefault(); App.leave(from);
});

/* every step in the history remembers the page it was opened from */
if (!history.state) history.replaceState({ from: null }, '');
addEventListener('hashchange', () => {
  if (!history.state) history.replaceState({ from: App.route }, '');
  App.route = location.hash.slice(1);
  document.getElementById('dialog').close();
  App.render();
});
/* something was saved in another tab, or this page was frozen meanwhile; a page with unfinished text looks at it on its next save */
const refresh = () => { if (Store.account() && !Store.hasCopy(Store.account())) { location.reload(); return; } if (Store.sync() && !document.querySelector('.writing, .pages, dialog[open]') && !document.activeElement?.matches('input, textarea, select')) App.render(true); };
addEventListener('storage', refresh);
addEventListener('pageshow', e => { if (e.persisted) refresh(); });
window.visualViewport?.addEventListener('resize', () => {
  document.documentElement.style.setProperty('--vvh', window.visualViewport.height + 'px');
});

/* ---------- the state of saving, the language ---------- */
Sync.watch((state, was) => {
  UI.$$('[data-action="sync"]').forEach(b => { b.hidden = state === 'clean'; b.dataset.state = state; });
  if (state === 'clean' && (was === 'waiting' || was === 'error')) toast(T.sync.clean);
});
document.addEventListener('click', e => {
  if (e.target.closest('[data-action="sync"]')) { toast(T.sync[Sync.state()]); Sync.push(); }
  if (!e.target.closest('[data-action="language"]')) return;
  UI.saveAll(); Store.lang(T === COPY.ka ? 'en' : 'ka'); if (!Store.account()) Store.once('tongue', true);
  Promise.race([Sync.arrived(1500), new Promise(done => setTimeout(done, Store.account() ? 1500 : 0))]).then(() => location.reload());   // the whole page speaks one language, so it begins again
});

App.render();
Access.boot();
try { if (sessionStorage.getItem('marcvali12.said')) { sessionStorage.removeItem('marcvali12.said'); toast(T.account.removed); } } catch { /* nothing to say */ }
Grapes3D.load();
/* Safari shows the pressed state of a button only when the page listens for touches */
document.addEventListener('touchstart', () => {}, { passive: true });
/* a short tick under the finger, where the phone has one */
document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !Motion.calm && e.target.closest('.sign:not([disabled])')) navigator.vibrate?.(9); });
