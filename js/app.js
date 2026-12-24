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
    <div class="actions">${UI.sign(confirmLabel, 'value="yes"', 'button')}${UI.link('გაუქმება', 'value="no"', { tag: 'button' })}</div></form>`;
  d.returnValue = '';
  d.onclose = () => { if (d.returnValue === 'yes') onConfirm(); };
  d.showModal();
};

window.App = {
  route: location.hash.slice(1),

  /* somebody is in the middle of something: no reload and no notice now */
  writing: () => Motion.busy || !!document.querySelector('.writing, .entry, dialog[open], .lentil-stage, .mend') || !!document.activeElement?.matches('input:not([type=checkbox], [type=radio]), textarea, select')
    || UI.$$('[data-add] .input').some(input => input.value.trim()),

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
    const [name, param] = location.hash.slice(1).split('/');
    // the bare address: whoever keeps a wish comes home, everybody else begins with the night
    const known = Object.hasOwn(Screens, name), home = !known && (Store.count() > 0 || Store.isSealed());
    if (home) this.rename('dashboard');
    const screen = known ? Screens[name] : home ? Screens.dashboard : Screens.intro;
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
const refresh = () => { if (Store.sync() && !document.querySelector('.writing, .pages, dialog[open]') && !document.activeElement?.matches('input, textarea, select')) App.render(true); };
addEventListener('storage', refresh);
addEventListener('pageshow', e => { if (e.persisted) refresh(); });
window.visualViewport?.addEventListener('resize', () => {
  document.documentElement.style.setProperty('--vvh', window.visualViewport.height + 'px');
});

App.render();
Grapes3D.load();
/* Safari shows the pressed state of a button only when the page listens for touches */
document.addEventListener('touchstart', () => {}, { passive: true });
/* a short tick under the finger, where the phone has one */
document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !Motion.calm && e.target.closest('.sign:not([disabled])')) navigator.vibrate?.(9); });
const problem = Store.problem();
if (problem) toast({
  unavailable: 'ბრაუზერი შენახვას არ უშვებს. ჩანაწერები ვერ შეინახება.',
  corrupt: 'ძველი ჩანაწერი დაზიანებულია. მისი ასლი შევინახეთ.',
  newer: 'მონაცემები უფრო ახალი ვერსიითაა შექმნილი და არ შეიცვლება.'
}[problem]);
