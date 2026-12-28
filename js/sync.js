/* Between this device and the account. The account is the truth; the copy in the browser only makes writing quick and survives a lost connection.
   The year is taken apart into records: twelve wishes, the entries of the journal, the way (progress) and the profile. For every record this
   device remembers what the account last had (`base`), so it always knows what was changed here, what elsewhere, and what in both places. */
window.Sync = (() => {
  const IDS = Store.IDS, EDITION = CONFIG.year;
  const str = v => (typeof v === 'string' ? (v.toWellFormed?.() ?? v).replace(/\u0000/g, '') : '');
  const iso = v => { const d = new Date(v || NaN); return isNaN(d) ? null : d.toISOString(); };
  const at = id => (IDS.includes(id) ? IDS.indexOf(id) + 1 : null), id = n => IDS[n - 1] || '';
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  /* the same content always gives the same text, in whatever order the fields come back */
  const clean = v => (typeof v === 'string' ? str(v) : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => [k, clean(v[k])])) : v);
  const text = v => JSON.stringify(clean(v));

  /* ---------- one shape for both sides ---------- */
  const SHAPE = {
    wish: r => ({ text: str(r.text), first_step: str(r.first_step), status: r.status || 'none', status_before: r.status_before || 'none', steps: Array.isArray(r.steps) ? r.steps : [], notes: str(r.notes), sealed_text: str(r.sealed_text), reflection: str(r.reflection), saved_at: iso(r.saved_at), fulfilled_at: iso(r.fulfilled_at), fulfilled_on: r.fulfilled_on || null }),
    entry: r => ({ entry_date: r.entry_date, text: str(r.text), prompt: str(r.prompt), wish_position: r.wish_position ?? null, written_at: iso(r.written_at) }),
    progress: r => ({ current_position: r.current_position ?? null, sealed_at: iso(r.sealed_at), focus_position: r.focus_position ?? null, focus_month: str(r.focus_month), monthly_pages: obj(r.monthly_pages), drafts: obj(r.drafts) }),
    profile: r => ({ display_name: str(r.display_name), language: r.language === 'en' ? 'en' : 'ka', preferences: (({ sound, calm, hidePreviews }) => ({ sound: !!sound, calm: !!calm, hidePreviews: !!hidePreviews }))(obj(r.preferences)) })
  };
  const shape = (name, r) => SHAPE[name.split('/')[0]](r);

  /* the first free month after the wish saved last; it follows from the wishes alone, so two phones never argue about it */
  function position(wishes) {
    const last = Object.values(wishes).sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1))[0];
    for (let k = 1; k <= 12; k++) { const next = IDS[((last ? at(last.id) - 1 : -1) + k) % 12]; if (!wishes[next]) return at(next); }
    return null;
  }

  /* the copy of this device as records */
  function local() {
    const ed = Store.edition(), s = Store.settings(), out = {};
    for (const w of Object.values(ed.wishes)) out['wish/' + at(w.id)] = shape('wish', { text: w.text, first_step: w.step, status: w.status, status_before: w.before, steps: w.actions, notes: w.notes, sealed_text: w.sealedText, reflection: w.reflection, saved_at: w.savedAt, fulfilled_at: w.fulfilledAt, fulfilled_on: w.fulfilledOn });
    for (const e of Object.values(ed.entries)) out['entry/' + e.id] = shape('entry', { entry_date: e.date, text: e.text, prompt: e.prompt, wish_position: at(e.wishId), written_at: e.createdAt });
    out['progress/'] = shape('progress', { current_position: position(ed.wishes), sealed_at: ed.sealedAt, focus_position: at(ed.focusId), focus_month: ed.focusMonth, monthly_pages: ed.journal, drafts: ed.drafts });
    out['profile/'] = shape('profile', { display_name: s.name, language: Store.lang(), preferences: s });
    return out;
  }
  /* and one record back into the copy; null takes it away */
  function put(ed, set, name, r) {
    const [kind, key] = name.split('/');
    if (kind === 'wish') {
      const i = id(Number(key));
      if (!r) { delete ed.wishes[i]; return; }
      ed.wishes[i] = { ...ed.wishes[i], id: i, month: Number(key), text: r.text, step: r.first_step, status: r.status, before: r.status_before, actions: r.steps, notes: r.notes, sealedText: r.sealed_text, reflection: r.reflection, savedAt: r.saved_at || '', updatedAt: ed.wishes[i]?.updatedAt || r.saved_at || '', fulfilledAt: r.fulfilled_at || '', fulfilledOn: r.fulfilled_on || '' };
    } else if (kind === 'entry') {
      if (!r) { delete ed.entries[key]; return; }
      ed.entries[key] = { ...ed.entries[key], id: key, text: r.text, date: r.entry_date, prompt: r.prompt, wishId: id(r.wish_position), createdAt: r.written_at || '', updatedAt: ed.entries[key]?.updatedAt || r.written_at || '' };
    } else if (kind === 'progress' && r) Object.assign(ed, { sealedAt: r.sealed_at, focusId: id(r.focus_position) || null, focusMonth: r.focus_month, journal: r.monthly_pages, drafts: r.drafts });
    else if (kind === 'profile' && r) { Object.assign(set, { name: r.display_name, ...r.preferences }); Store.lang(r.language); }
  }

  /* ---------- the same record was changed here and somewhere else ----------
     Field by field: whoever changed it wins; where both did, no word is lost. */
  const join = (a, b) => (!a || b.includes(a) ? b : !b || a.includes(b) ? a : a + '\n\n' + b);
  function both(base, mine, theirs, free) {   // free(field, mine, theirs): what to do where both changed
    const out = { ...theirs };
    for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
      const b = text(base?.[k] ?? null), m = text(mine[k] ?? null), t = text(theirs[k] ?? null);
      if (m === t || m === b) continue;
      out[k] = t === b ? mine[k] : free(k, mine[k], theirs[k]);
      if (out[k] === undefined) delete out[k];
    }
    return out;
  }
  const words = (k, m, t) => (typeof m === 'string' && typeof t === 'string' ? join(t, m) : m ?? t);
  const steps = (base, m, t) => { const was = new Set((base || []).map(a => a.id)), here = new Map(m.map(a => [a.id, a])), out = t.map(a => here.get(a.id) || (was.has(a.id) ? null : a)).filter(Boolean); m.forEach(a => { if (!out.some(o => o.id === a.id) && !(was.has(a.id) && !t.some(o => o.id === a.id))) out.push(a); }); return out; };
  /* also gives back a wish text that lost, so that it can wait as an unsaved change instead of disappearing */
  function merge(name, base, mine, theirs) {
    const kind = name.split('/')[0]; let lost = null;
    const out = kind === 'wish' ? both(base, mine, theirs, (k, m, t) => {
      if (k === 'text') { lost = m; return t; }
      if (k === 'steps') return steps(base?.steps, m, t);
      if (k === 'notes' || k === 'reflection') return join(t, m);
      return k === 'status' ? (m === 'done' || t === 'done' ? 'done' : m) : k === 'first_step' || k === 'sealed_text' || k === 'saved_at' ? t : m || t;
    }) : kind === 'entry' ? both(base, mine, theirs, (k, m, t) => (k === 'text' ? join(t, m) : m))
      : kind === 'progress' ? both(base, mine, theirs, (k, m, t) => {
        if (k === 'monthly_pages') return both(base?.[k], m, t, (_, a, b) => (a && b ? both(null, a, b, (f, x, y) => (f === 'updatedAt' ? (x > y ? x : y) : words(f, x, y))) : a || b));
        if (k === 'drafts') return both(base?.[k], m, t, (_, a, b) => (a && b ? both(null, a, b, (f, x, y) => (f === 'at' ? (x > y ? x : y) : f === 'text' || f === 'step' ? join(y, x) : x)) : a || b));
        return k === 'sealed_at' ? t || m : m;
      }) : both(base, mine, theirs, (k, m) => m);
    return { record: shape(name, out), lost };
  }

  /* ---------- what the account last had ---------- */
  const place = () => `marcvali12.u.${Store.account()}.base`;
  const readBase = () => { try { return obj(JSON.parse(localStorage.getItem(place()))); } catch { return {}; } };
  const writeBase = base => { try { localStorage.setItem(place(), JSON.stringify(base)); } catch { /* then everything is compared once more next time; the numbers of the records protect the account */ } };

  /* what is different here: [[name, record or null, number]] */
  function pending(base = readBase(), here = local()) {
    const out = [];
    for (const [name, r] of Object.entries(here)) if (base[name]?.json !== text(r)) out.push([name, r, base[name]?.rev || 0]);
    for (const name of Object.keys(base)) if (!here[name] && name !== 'progress/' && name !== 'profile/') out.push([name, null, base[name].rev]);
    return out;
  }

  /* Takes over what the account says about some records. true when something on the page may have changed. */
  function receive(rows, base) {
    const here = local(), change = [], lost = [];
    for (const [name, row] of rows) {
      const was = base[name]?.json, mine = here[name] ? text(here[name]) : undefined, server = row && shape(name, row), theirs = server ? text(server) : undefined;
      if (server) base[name] = { rev: row.rev, json: theirs }; else delete base[name];
      if (mine === theirs || theirs === was && theirs !== undefined) continue;                             // equal, or only changed here
      if (mine === was) { change.push([name, server || null]); continue; }                                 // only changed there
      if (!server) continue;                                                                               // taken away there, but written on here: it stays
      if (!here[name]) { change.push([name, server]); continue; }                                          // taken away here, but written on there: it comes back
      const { record, lost: words } = merge(name, was && JSON.parse(was), here[name], server);
      change.push([name, record]); if (words) lost.push([name, words, here[name].first_step]);
    }
    if (change.length) {
      const ok = Store.commit((ed, set) => {
        change.forEach(([name, r]) => put(ed, set, name, r));
        if (!ed.sealedAt) lost.forEach(([name, words, step]) => { const month = id(Number(name.slice(5))); if (ed.wishes[month]) ed.drafts[month] = { text: words, step, at: new Date().toISOString() }; });
      });
      if (!ok) return false;
    }
    writeBase(base);
    return change.length > 0;
  }

  /* ---------- how it stands ----------
     clean: everything is in the account. saving. waiting: no connection, tried again by itself. error: the server did not accept something. */
  let state = 'clean', timer = 0, tries = 0, running = null, slow = 0, seen = 0;
  const watchers = new Set();
  function become(next) { if (state === next) return; const was = state; state = next; watchers.forEach(f => f(next, was)); }
  const later = ms => { clearTimeout(timer); timer = setTimeout(push, ms); };
  const alone = work => (navigator.locks ? navigator.locks.request('marcvali12.sync', work) : work());   // two tabs of one browser take turns

  async function send() {
    const refused = new Map();   // one record the server does not accept must not hold back the others
    let size = 80;
    for (let round = 0; round < 6 + refused.size; round++) {
      Store.sync();
      const account = Store.account(), base = readBase(), list = pending(base).filter(([name, data]) => refused.get(name) !== text(data)).slice(0, size);
      if (!list.length) { if (refused.size) throw new Cloud.Failure('bad', [...refused.keys()].join()); return true; }
      let answer;
      try { answer = await Cloud.rpc('save_year', { p_edition: EDITION, p_changes: list.map(([name, data, rev]) => { const [kind, key] = name.split('/'); return { kind, key, rev, data }; }) }); }
      catch (error) { if (error.kind !== 'bad') throw error; if (list.length === 1) refused.set(list[0][0], text(list[0][1])); else { size = 1; round -= list.length; } continue; }
      if (Store.account() !== account) return false;
      const fresh = readBase(), other = [];
      answer.forEach((r, i) => { const [name, data] = list[i]; if (!r.ok) other.push([name, r.current]); else if (data) fresh[name] = { rev: r.rev, json: text(data) }; else delete fresh[name]; });
      writeBase(fresh);
      if (other.length && receive(other, fresh)) App.refreshed();
    }
    return !pending().length;
  }
  /* true when everything is in the account */
  function push() {
    clearTimeout(timer);
    if (!Store.account() || Access.state() !== 'active') return Promise.resolve(false);
    if (running) return running.then(done => (done && pending().length ? push() : done));
    if (!pending().length) { become('clean'); return Promise.resolve(true); }
    slow = setTimeout(() => become('saving'), state === 'clean' ? 700 : 0);
    return running = alone(send).then(done => { tries = 0; seen = Date.now(); if (done) become('clean'); else later(3000); return done; }, error => {
      if (error.kind === 'session' || error.kind === 'denied') { become('waiting'); Access.doubt(error.kind); }
      else if (error.kind === 'bad') { become('error'); console.warn('sync', error.message); }
      else { become('waiting'); later(Math.min(60000, 2000 * 2 ** tries++)); }
      return false;
    }).finally(() => { clearTimeout(slow); running = null; });
  }
  Store.onChange(() => later(1200));

  /* for the pages: has it arrived? Waits a moment for the answer, never longer; without a connection it does not wait at all. */
  const arrived = (ms = 4000) => Promise.race([navigator.onLine === false ? Promise.resolve(false).finally(() => push()) : push(), new Promise(done => setTimeout(done, ms, false))]);

  /* everything the account has, at the start of a visit and when the person comes back to it */
  function take(year) {
    const base = readBase(), rows = [['profile/', year.profile], ['progress/', year.progress], ...year.wishes.map(w => ['wish/' + w.position, w]), ...year.entries.map(e => ['entry/' + e.client_id, e])].filter(([, row]) => row);
    const there = new Set(rows.map(([name]) => name));
    Object.keys(base).filter(name => !there.has(name)).forEach(name => rows.push([name, null]));
    // the first time on this device the choices of the account count, not the ones the visitor made before
    if (!base['profile/'] && year.profile) {
      const chosen = Store.once('tongue') && Store.lang();   // the language alone, if it was chosen by hand a moment ago
      Store.commit((ed, set) => put(ed, set, 'profile/', shape('profile/', year.profile)));
      if (chosen) { Store.lang(chosen); Store.once('tongue', false); }
    }
    seen = Date.now();
    const changed = receive(rows, base);
    push();
    return changed;
  }

  const back = () => { if (Store.account() && Access.state() === 'active') { if (pending().length) { tries = 0; push(); } else if (Date.now() - seen > 45000) Access.look(); } };
  addEventListener('online', back);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) back(); });

  /* another account was here before: has it still something that never arrived? */
  const unsaved = account => { Store.open(account); const some = Store.hasCopy(account) && pending().length > 0; Store.close(); return some; };

  return { take, push, arrived, unsaved, state: () => state, dirty: () => pending().length, watch(f) { watchers.add(f); return () => watchers.delete(f); }, last: () => seen, test: { merge, shape, text, position, join } };
})();
