/* Router and shared interactions. */
window.go = route => { if (location.hash === '#' + route) App.render(); else location.hash = route; };

window.toast = message => {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(window.toast.timer);
  window.toast.timer = setTimeout(() => el.classList.remove('show'), 2800);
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
    const screen = Object.hasOwn(Screens, name) ? Screens[name] : Store.isSealed() ? Screens.dashboard : Screens.intro;
    const view = screen(param);
    const root = document.getElementById('app');
    const y = scrollY;
    root.innerHTML = `<div class="screen ${view.cls}"${keepScroll ? ' style="animation:none"' : ''}>${view.html}</div>`;
    const unmount = view.mount?.(root);
    this.unmount = typeof unmount === 'function' ? unmount : null;
    document.querySelector('meta[name="theme-color"]').content = view.cls.startsWith('paper') && !view.cls.includes('dawn') ? '#F5EBDD' : '#130C16';
    if (keepScroll) scrollTo(0, y);
    else { scrollTo(0, 0); if (!root.contains(document.activeElement)) root.focus({ preventScroll: true }); }
  }
};

document.addEventListener('click', e => {
  const button = e.target.closest('[data-action="sound"]');
  if (!button) return;
  Sound.toggle();
  button.outerHTML = UI.soundButton();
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
const refresh = () => { if (Store.sync() && !document.querySelector('.writing, .pages, dialog[open]')) App.render(true); };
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
