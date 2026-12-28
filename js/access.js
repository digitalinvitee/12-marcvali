/* Who is here and what is open to them. The answer always comes from the server (open_year); nothing in this browser can grant it.
     guest     nobody is signed in            none      signed in, the year is not open yet
     checking  the server is being asked      revoked   it was open and the owner closed it
     lost      no answer and nothing here     active    the year is open
   Without internet somebody whose year was open last time may go on in their own copy; the server accepts nothing until it has said yes again. */
window.Access = (() => {
  const LAST = 'marcvali12.last', ORDER = 'marcvali12.order', PATIENCE = 4500;
  let state = Cloud.configured() && Cloud.remembered() ? 'checking' : 'guest', user = null, admin = false, order = null, sure = false, leaving = false;
  const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const write = (key, value) => { try { if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key); } catch { /* then it is asked again next time */ } };

  function apply(year) {
    admin = year.admin; sure = true; order = year.order;
    if (order) write(ORDER, null);   // from now on the account knows it
    const open = year.access === 'active';
    write(LAST, { ...user, open });
    let changed = state !== year.access;
    if (open) {
      if (Store.account() !== user.id) Store.open(user.id);
      state = 'active';
      changed = Sync.take(year) || changed;
      Motion.settle();
    } else {
      UI.saveAll();
      if (Store.account()) Store.close(!Sync.dirty());
      state = year.access;
    }
    return changed;
  }
  const ask = () => Cloud.rpc('open_year', { p_edition: CONFIG.year });

  /* right after signing in, and at the start of every visit */
  async function enter(person) {
    const before = read(LAST);
    if (before && before.id !== person.id) {   // another person: only what never reached their account waits for them, closed
      const keep = [person.id, ...(Sync.unsaved(before.id) ? [before.id] : [])].map(id => 'marcvali12.u.' + id);
      write(ORDER, null); Store.wipe(key => !keep.some(mine => key.startsWith(mine)));
    }
    user = person;
    apply(await ask());
  }
  function openCopy(known) {
    if (!known?.open || !Store.hasCopy(known.id)) return false;
    user = { id: known.id, email: known.email }; sure = false;
    Store.open(known.id); state = 'active'; Motion.settle();
    return true;
  }

  async function boot() {
    if (state === 'guest') return;
    const known = read(LAST);
    let shown = false;
    const patience = setTimeout(() => { if (state === 'checking' && openCopy(known)) { shown = true; App.render(); } }, PATIENCE);
    try {
      const person = await Cloud.who();
      if (!person) { ended(); return; }
      await enter(person);
      App.refreshed();
    } catch (error) {
      if (error.kind === 'session') ended();
      else if (!shown) { state = openCopy(known) ? 'active' : 'lost'; App.render(); Sync.push(); }
    } finally { clearTimeout(patience); }
  }

  /* the server did not answer; once more from the beginning */
  function again() { state = Cloud.remembered() ? 'checking' : 'guest'; App.render(); boot(); }

  /* looks again, quietly */
  let looking = null;
  const look = () => looking ||= (async () => {
    const mine = user?.id;
    try { const person = await Cloud.who(); if (!person) { ended(); return; } const year = await ask(); if (user?.id === mine && !leaving && apply(year)) App.refreshed(); }
    catch (error) { if (error.kind === 'session') ended(); }
    finally { looking = null; }
  })();

  /* the session is over, but nobody pressed "sign out": what has not arrived yet waits here, closed, for the same person */
  function ended() {
    if (state === 'guest' || leaving) return;
    UI.saveAll();
    if (Store.account()) Store.close(!Sync.dirty());
    write('marcvali12.auth', null);
    const was = state; state = 'guest'; user = null; admin = false; order = null;
    if (was !== 'checking') toast(T.signIn.ended);
    App.render();
  }
  Cloud.onLeft(ended);

  /* everything personal leaves this browser together with the person */
  async function leave() {
    leaving = true;
    await Cloud.signOut();
    Store.close(true); Store.wipe(() => true); write(LAST, null); write(ORDER, null);
    history.replaceState(null, '', location.pathname); location.reload();
  }

  return {
    boot, again, enter, look, leave,
    state: () => state, user: () => user, admin: () => admin, sure: () => sure, signedIn: () => !!user,
    doubt(kind) { if (kind === 'session' || kind === 'denied') look(); },
    async redeem(code) { const { status } = await Cloud.rpc('redeem_code', { p_code: code, p_edition: CONFIG.year }); if (status === 'ok' || status === 'already') apply(await ask()); return status; },
    async remove() { await Cloud.rpc('delete_my_account'); await leave(); },
    /* the order this person is waiting for: known to the account, or only to this browser when it was made without signing in */
    order: () => order || read(ORDER), keepOrder(o) { if (user) order = o; else write(ORDER, o); }
  };
})();
