/* App state and local-first persistence (versioned). */
window.Store = (() => {
  const KEY = 'marcvali12';
  const VERSION = 1;
  const IDS = Array.from({ length: 12 }, (_, i) => 'm' + String(i + 1).padStart(2, '0'));
  const str = v => (typeof v === 'string' ? v : '');
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

  const emptyEdition = () => ({ wishes: {}, drafts: {}, journal: {}, sealedAt: null, focusId: null });
  const emptyState = () => ({ app: KEY, version: VERSION, editions: {}, settings: { sound: false } });

  /* Makes any stored or imported object safe to render without dropping known fields. */
  function normalize(raw) {
    if (!raw || raw.app !== KEY || !Number.isInteger(raw.version)) throw new Error('format');
    if (raw.version > VERSION) throw new Error('newer');
    // future migrations: if (raw.version === 1) raw = toV2(raw);
    const data = emptyState();
    data.settings = { ...data.settings, ...obj(raw.settings) };
    for (const [year, src] of Object.entries(obj(raw.editions))) {
      const ed = { ...emptyEdition(), ...obj(src) };
      const wishes = {};
      for (const id of IDS) {
        const w = obj(obj(ed.wishes)[id]);
        if (!str(w.text).trim()) continue;
        wishes[id] = {
          id, month: IDS.indexOf(id) + 1, text: str(w.text), step: str(w.step),
          status: ['none', 'progress', 'done'].includes(w.status) ? w.status : 'none',
          actions: (Array.isArray(w.actions) ? w.actions : []).filter(a => a && str(a.text))
            .map(a => ({ id: String(a.id).replace(/\W/g, ''), text: str(a.text), done: !!a.done })),
          notes: str(w.notes), savedAt: str(w.savedAt), sealedText: str(w.sealedText), fulfilledAt: str(w.fulfilledAt)
        };
      }
      ed.wishes = wishes;
      ed.drafts = obj(ed.drafts);
      ed.journal = obj(ed.journal);
      data.editions[year] = ed;
    }
    return data;
  }

  let data = emptyState();
  let locked = false;      // true when stored data must not be overwritten
  let problem = '';

  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); }
    catch { problem = 'unavailable'; return; }
    if (raw === null) return;
    try { data = normalize(JSON.parse(raw)); }
    catch (err) {
      problem = err.message === 'newer' ? 'newer' : 'corrupt';
      if (problem === 'newer') { locked = true; return; }
      try { localStorage.setItem(`${KEY}.backup-${Date.now()}`, raw); }
      catch { locked = true; }
    }
  }

  const year = () => String(CONFIG.year);
  const edition = () => (data.editions[year()] ||= emptyEdition());

  /* Applies a change and confirms it reached storage; rolls back otherwise. */
  function commit(change) {
    if (locked) return false;
    const before = JSON.stringify(data);
    change(edition(), data.settings);
    const next = JSON.stringify(data);
    try {
      localStorage.setItem(KEY, next);
      if (localStorage.getItem(KEY) !== next) throw new Error('verify');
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

  function saveWish(id, text, step) {
    const clean = text.trim();
    if (!clean || isSealed() && wish(id)) return false;
    return commit(ed => {
      const prev = ed.wishes[id];
      ed.wishes[id] = {
        id, month: IDS.indexOf(id) + 1, status: 'none', actions: [], notes: '', sealedText: '', fulfilledAt: '',
        ...prev, text: clean, step: step.trim(), savedAt: new Date().toISOString()
      };
      delete ed.drafts[id];
    });
  }

  function seal() {
    if (count() !== 12) return false;
    if (isSealed()) return true;
    return commit(ed => {
      ed.sealedAt = new Date().toISOString();
      for (const id of IDS) {
        const w = ed.wishes[id];
        w.sealedText = w.text;
        if (w.step && !w.actions.length) w.actions.push({ id: 'a1' + id, text: w.step, done: false });
      }
    });
  }

  function importJSON(text) {
    const next = normalize(JSON.parse(text));
    const current = localStorage.getItem(KEY);
    if (current) localStorage.setItem(`${KEY}.backup-${Date.now()}`, current);
    localStorage.setItem(KEY, JSON.stringify(next));
    data = next; locked = false; problem = '';
  }

  /* Starts the edition over; the previous data stays in a backup key. */
  function restart() {
    try { localStorage.setItem(`${KEY}.backup-${Date.now()}`, JSON.stringify(data)); }
    catch { return false; }
    return commit(() => { data.editions[year()] = emptyEdition(); });
  }

  load();

  return {
    IDS, edition, commit, wish, wishes, count, fulfilled, isSealed, saveWish, seal, restart, importJSON,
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
