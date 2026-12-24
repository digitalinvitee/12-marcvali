/* App state and local-first persistence (versioned). */
window.Store = (() => {
  const KEY = 'marcvali12';
  const VERSION = 2;       // 2 added free journal entries, the month of the focus, the day and the story of a fulfilled wish, the name
  const IDS = Array.from({ length: 12 }, (_, i) => 'm' + String(i + 1).padStart(2, '0'));
  const str = v => (typeof v === 'string' ? v : '');
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

  const emptyEdition = () => ({ wishes: {}, drafts: {}, journal: {}, entries: {}, sealedAt: null, focusId: null, focusMonth: '' });
  const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
  const day = v => (DAY.test(str(v)) ? v : '');
  const emptyState = () => ({ app: KEY, version: VERSION, editions: {}, settings: { sound: false } });

  /* Makes any stored or imported object safe to render without dropping known fields. */
  function normalize(raw) {
    if (!raw || raw.app !== KEY || !Number.isInteger(raw.version)) throw new Error('format');
    if (raw.version > VERSION) throw new Error('newer');
    // Version 1 needs no rewriting: everything new has an empty default. Fields that are not known here are carried along untouched.
    const data = { ...raw, version: VERSION, editions: {} };
    const s = obj(raw.settings);
    data.settings = { ...s, sound: !!s.sound, name: str(s.name).trim().slice(0, 40), calm: !!s.calm, hidePreviews: !!s.hidePreviews };
    for (const [year, src] of Object.entries(obj(raw.editions))) {
      if (!/^\d{4}$/.test(year)) continue;
      const ed = { ...emptyEdition(), ...obj(src) };
      const wishes = {}, entries = {}, attic = { ...obj(ed.attic) };   // attic: records that cannot be shown, kept as they came
      for (const [key, value] of Object.entries(obj(ed.wishes))) if (!IDS.includes(key) || !str(obj(value).text).trim()) attic['wish ' + key] = value;
      for (const [key, value] of Object.entries(obj(ed.entries))) {
        const e = obj(value);
        if (!/^e\w+$/.test(key) || !str(e.text).trim()) { attic['entry ' + key] = value; continue; }
        entries[key] = {
          ...e, id: key, text: e.text, date: day(e.date) || day(str(e.createdAt).slice(0, 10)) || year + '-01-01', prompt: str(e.prompt),
          wishId: IDS.includes(e.wishId) ? e.wishId : '', createdAt: str(e.createdAt), updatedAt: str(e.updatedAt)
        };
      }
      if (Object.keys(attic).length) ed.attic = attic;
      for (const id of IDS) {
        const w = obj(obj(ed.wishes)[id]);
        if (!str(w.text).trim()) continue;
        wishes[id] = {
          ...w, id, month: IDS.indexOf(id) + 1, text: str(w.text), step: str(w.step),
          status: ['none', 'progress', 'done'].includes(w.status) ? w.status : 'none',
          actions: (Array.isArray(w.actions) ? w.actions : []).filter(a => a && str(a.text))
            .map(a => ({ ...a, id: String(a.id).replace(/\W/g, ''), text: str(a.text), done: !!a.done })),
          notes: str(w.notes), savedAt: str(w.savedAt), updatedAt: str(w.updatedAt), sealedText: str(w.sealedText), fulfilledAt: str(w.fulfilledAt),
          fulfilledOn: day(w.fulfilledOn), reflection: str(w.reflection), before: w.before === 'progress' ? 'progress' : 'none'
        };
      }
      ed.wishes = wishes;
      ed.drafts = obj(ed.drafts);
      ed.journal = obj(ed.journal);
      ed.entries = entries;
      ed.sealedAt = str(ed.sealedAt) || null;
      ed.focusId = IDS.includes(ed.focusId) ? ed.focusId : null;
      ed.focusMonth = str(ed.focusMonth);
      data.editions[year] = ed;
    }
    return data;
  }

  let data = emptyState();
  let locked = false;      // true when stored data must not be overwritten
  let problem = '';
  let known = null;        // the stored text as this page last read or wrote it
  let older = null;        // the stored text of an earlier version, copied aside before the first change
  const loose = {};        // drafts the browser refused to store; they live until the page is closed

  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); }
    catch { problem = 'unavailable'; return; }
    if (raw === null) return;
    known = raw;
    try { const found = JSON.parse(raw); data = normalize(found); if (found.version < VERSION) older = raw; }
    catch (err) {
      problem = err.message === 'newer' ? 'newer' : 'corrupt';
      if (problem === 'newer') { locked = true; return; }
      try { localStorage.setItem(`${KEY}.backup-${Date.now()}`, raw); }
      catch { locked = true; }
    }
  }

  /* Another tab may have saved something meanwhile: its wishes are taken over before anything is written. */
  function sync() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch { return false; }
    if (locked || raw === null || raw === known) return false;
    try { data = normalize(JSON.parse(raw)); known = raw; return true; }
    catch (err) { if (err.message === 'newer') { locked = true; problem = 'newer'; } return false; }   // a newer version of the app has been here: this page may not write over it
  }

  const year = () => String(CONFIG.year);
  const edition = () => (data.editions[year()] ||= emptyEdition());

  /* Applies a change and confirms it reached storage; rolls back otherwise. */
  function commit(change) {
    if (locked) return false;
    sync();
    if (locked) return false;
    const before = JSON.stringify(data);
    change(edition(), data.settings);
    const next = JSON.stringify(data);
    if (older) { try { localStorage.setItem(`${KEY}.version-1`, localStorage.getItem(`${KEY}.version-1`) || older); } catch { /* the change itself matters more than its copy */ } older = null; }
    try {
      localStorage.setItem(KEY, next);
      if (localStorage.getItem(KEY) !== next) throw new Error('verify');
      known = next;
      return true;
    } catch {
      data = JSON.parse(before);
      return false;
    }
  }

  const wish = id => edition().wishes[id] || null;
  const wishes = () => IDS.map(wish).filter(Boolean);
  const count = () => wishes().length;
  const fulfilled = () => wishes().filter(w => w.status === 'done').length;
  const isSealed = () => !!edition().sealedAt;

  /* ---------- small steps ----------
     The first step is written together with the wish (w.step), all the others later (w.actions). Here they are one list. */
  const firstId = id => 'a1' + id;
  const isFirst = (w, a) => a.id === firstId(w.id) || !!w.step && a.text === w.step;
  function steps(w) {
    const list = w.actions.map(a => ({ ...a }));
    if (w.step && !list.some(a => isFirst(w, a))) list.unshift({ id: firstId(w.id), text: w.step, done: false });
    return list;
  }
  /* change(list, wish) works on the whole list; the first step stays the first step under both names */
  const changeSteps = (id, change) => commit(ed => {
    const w = ed.wishes[id], first = w.step && steps(w).find(a => isFirst(w, a))?.id;
    w.actions = steps(w);
    change(w.actions, w);
    if (first) w.step = w.actions.find(a => a.id === first)?.text || '';
  });

  /* ---------- a wish that came true ---------- */
  function fulfil(id, on, reflection) {
    return commit(ed => {
      const w = ed.wishes[id];
      if (w.status !== 'done') { w.before = w.status; w.status = 'done'; w.fulfilledAt = new Date().toISOString(); }
      w.fulfilledOn = day(on); w.reflection = tidy(reflection);
      delete ed.drafts['f-' + id];
    });
  }
  /* taken back: the wish is where it was before, and what was written about that day waits for the real one */
  const unfulfil = id => commit(ed => { const w = ed.wishes[id]; w.status = w.before || 'none'; w.fulfilledAt = ''; w.fulfilledOn = ''; });

  /* the wish of the month: only one that was really chosen */
  const focus = () => wish(edition().focusId);
  const setFocus = (id, month) => commit(ed => { ed.focusId = id; ed.focusMonth = id ? month : ''; });

  /* ---------- the journal: free entries beside the twelve monthly pages of the first version ---------- */
  const entries = () => Object.values(edition().entries).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : a.createdAt < b.createdAt ? 1 : -1);
  const entry = id => (Object.hasOwn(edition().entries, id) ? edition().entries[id] : null);
  function saveEntry(id, value) {
    const now = new Date().toISOString(), key = id || 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    return commit(ed => {
      ed.entries[key] = { createdAt: now, ...ed.entries[key], id: key, text: tidy(value.text), date: day(value.date), prompt: str(value.prompt), wishId: IDS.includes(value.wishId) ? value.wishId : '', updatedAt: now };
      delete ed.drafts['e-' + (id || 'new')];
    }) && key;
  }
  /* gives back a function that brings the entry back, or null when nothing was removed */
  function removeEntry(id) {
    const was = entry(id), draft = edition().drafts['e-' + id];
    if (!commit(ed => { delete ed.entries[id]; delete ed.drafts['e-' + id]; })) return null;
    return () => commit(ed => { ed.entries[id] = was; if (draft) ed.drafts['e-' + id] = draft; });
  }
  const setNote = (key, value) => {
    if (JSON.stringify(edition().drafts[key] ?? null) === JSON.stringify(value ?? null)) return true;
    return commit(ed => { if (value) ed.drafts[key] = value; else delete ed.drafts[key]; });
  };

  /* line breaks stay, spaces at the ends of lines and piles of empty lines go */
  const tidy = text => text.replace(/\r\n?/g, '\n').replace(/[ \t\u00a0\u200b]+$/gm, '').replace(/\n{3,}/g, '\n\n').replace(/^\n+/, '').trim();

  /* The unfinished text of one month, or null. A confirmed wish stays as it is while its draft is being written. */
  function draft(id) {
    const d = loose[id] || obj(edition().drafts[id]), text = str(d.text), step = str(d.step);
    return tidy(text) || tidy(step) && !wish(id) ? { text, step, at: str(d.at) } : null;
  }

  function setDraft(id, text, step) {
    if (isSealed()) return true;
    const w = wish(id), kept = edition().drafts[id];
    const wanted = w ? !!tidy(text) && (text !== w.text || step !== w.step) : !!(tidy(text) || tidy(step));
    if (wanted ? kept?.text === text && kept?.step === step : !kept) { delete loose[id]; return true; }
    const value = { text, step, at: new Date().toISOString() };
    const ok = commit(ed => { if (wanted) ed.drafts[id] = value; else delete ed.drafts[id]; });
    if (ok || !wanted) delete loose[id]; else loose[id] = value;
    return ok;
  }

  function saveWish(id, text, step) {
    const clean = tidy(text), now = new Date().toISOString();
    sync();
    if (!clean || isSealed() && wish(id)) return false;
    const ok = commit(ed => {
      const prev = ed.wishes[id], first = prev?.step && prev.actions.find(a => isFirst(prev, a));
      if (first) { if (tidy(step)) first.text = tidy(step); else prev.actions = prev.actions.filter(a => a !== first); }
      ed.wishes[id] = {
        id, month: IDS.indexOf(id) + 1, status: 'none', actions: [], notes: '', sealedText: '', fulfilledAt: '',
        ...prev, text: clean, step: tidy(step), savedAt: prev?.savedAt || now, updatedAt: now
      };
      delete ed.drafts[id];
    });
    if (ok) delete loose[id];
    return ok;
  }

  function seal() {
    sync();
    if (count() !== 12) return false;
    if (isSealed()) return true;
    return commit(ed => {
      ed.sealedAt = new Date().toISOString();
      for (const id of IDS) {
        const w = ed.wishes[id];
        w.sealedText = w.text;
        w.actions = steps(w);
      }
    });
  }

  /* the drafts the browser refused before get one more chance; false while a text lives only in this page */
  const settled = () => { for (const [id, d] of Object.entries(loose)) setDraft(id, d.text, d.step); return !Object.keys(loose).length; };
  /* is there anything a person would miss */
  const kept = () => Object.values(data.editions).some(ed => ed.sealedAt || ['wishes', 'drafts', 'entries', 'journal'].some(k => Object.keys(obj(ed[k])).length));

  const summary = state => { const ed = obj(state.editions[year()]); return { wishes: Object.keys(obj(ed.wishes)).length, entries: Object.keys(obj(ed.entries)).length + Object.keys(obj(ed.journal)).length, sealed: !!ed.sealedAt }; };
  /* Looks into a backup without touching anything. Throws 'format' or 'newer'. */
  function inspect(text) {
    let raw;
    try { raw = JSON.parse(text); } catch { throw new Error('format'); }
    const next = normalize(raw);
    if (!Object.keys(next.editions).length) throw new Error('format');
    return summary(next);
  }
  /* What belongs to this phone and not to the person: was the app offered, was something said once. It has a small place of its own,
     so that looking around never touches the wishes and nothing of it travels with a backup. */
  let device = {};
  try { device = obj(JSON.parse(localStorage.getItem(`${KEY}.device`))); } catch { /* nothing remembered */ }
  const once = (name, now) => {
    if (now === undefined) return !!device[name];
    device[name] = now;
    try { localStorage.setItem(`${KEY}.device`, JSON.stringify(device)); } catch { /* then only until this page is closed */ }
    return true;
  };
  /* Everything is replaced by the backup, after what was here is copied aside. Throws and changes nothing when the browser refuses. */
  function importJSON(text) {
    const next = normalize(JSON.parse(text)), current = localStorage.getItem(KEY);
    const wanted = JSON.stringify(next);
    if (current) localStorage.setItem(`${KEY}.backup-${Date.now()}`, current);
    localStorage.setItem(KEY, wanted);
    if (localStorage.getItem(KEY) !== wanted) throw new Error('verify');
    Object.keys(loose).forEach(id => delete loose[id]);
    known = wanted; older = null; data = next; locked = false; problem = '';
  }

  /* Starts the edition over; the previous data stays in a backup key. */
  function restart() {
    sync();
    Object.keys(loose).forEach(id => delete loose[id]);
    try { localStorage.setItem(`${KEY}.backup-${Date.now()}`, JSON.stringify(data)); }
    catch { return false; }
    return commit(() => { data.editions[year()] = emptyEdition(); });
  }

  load();

  return {
    IDS, steps, isFirst, changeSteps, fulfil, unfulfil, focus, setFocus, entries, entry, saveEntry, removeEntry, setNote, inspect, settled, kept, once, summary: () => summary(data),
    edition, commit, wish, wishes, count, fulfilled, isSealed, tidy, draft, setDraft, saveWish, seal, sync, restart, importJSON,
    exportJSON: () => JSON.stringify(data, null, 2),
    settings: () => data.settings,
    problem: () => problem,
    /* 0 before the edition year starts, 11 after it ends */
    currentMonth() {
      const now = new Date();
      if (now.getFullYear() < CONFIG.year) return 0;
      return now.getFullYear() > CONFIG.year ? 11 : now.getMonth();
    },
    started: () => new Date().getFullYear() >= CONFIG.year
  };
})();
