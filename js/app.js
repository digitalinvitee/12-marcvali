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
  /* keepScroll: re-render the same screen after an edit */
  render(keepScroll) {
    Motion.cancel();
    // a transition may hand something over to the next screen, once
    this.arrived = this.carry; this.carry = null;
    if (this.arrived !== 'cloth') Cloth.remove();
    const [name, param] = location.hash.slice(1).split('/');
    const screen = Object.hasOwn(Screens, name) ? Screens[name] : Store.isSealed() ? Screens.dashboard : Screens.intro;
    const view = screen(param);
    const root = document.getElementById('app');
    const y = scrollY;
    root.innerHTML = `<div class="screen ${view.cls}"${keepScroll ? ' style="animation:none"' : ''}>${view.html}</div>`;
    view.mount?.(root);
    if (!keepScroll && view.cls.startsWith('paper')) Motion.enter([...root.querySelectorAll('.body > *')].slice(0, 9), { y: 10, stagger: .045, duration: .5 });
    document.querySelector('meta[name="theme-color"]').content = view.cls.startsWith('paper') ? '#F7F0E5' : '#170E19';
    if (keepScroll) scrollTo(0, y);
    else { scrollTo(0, 0); root.focus({ preventScroll: true }); }
  }
};

document.addEventListener('click', e => {
  const button = e.target.closest('[data-action="sound"]');
  if (!button) return;
  Sound.toggle();
  button.outerHTML = UI.soundButton();
});

addEventListener('hashchange', () => { document.getElementById('dialog').close(); App.render(); });
window.visualViewport?.addEventListener('resize', () => {
  document.documentElement.style.setProperty('--vvh', window.visualViewport.height + 'px');
});

App.render();
Grapes3D.load().then(() => Cloth.load());
const problem = Store.problem();
if (problem) toast({
  unavailable: 'ბრაუზერი შენახვას არ უშვებს. ჩანაწერები ვერ შეინახება.',
  corrupt: 'ძველი ჩანაწერი დაზიანებულია. მისი ასლი შევინახეთ.',
  newer: 'მონაცემები უფრო ახალი ვერსიითაა შექმნილი და არ შეიცვლება.'
}[problem]);
