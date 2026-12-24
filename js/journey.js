/* The way through the twelve wishes: which grape comes next, and where to go on after a pause.
   Wishes and drafts live in Store. Only the skipped months are kept here, until the tab is closed. */
window.Journey = (() => {
  const KEY = 'marcvali12.skipped', IDS = Store.IDS;
  const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch { return []; } };
  const skipped = new Set([].concat(read()).filter(id => IDS.includes(id)));
  const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify([...skipped])); } catch { /* then only this page remembers */ } };

  const open = id => !Store.wish(id);

  /* The next month without a wish after `id`, once around the year: December is followed by January.
     Skipped months are passed over unless `all` is set. null when nothing is left, so the way always ends. */
  function next(id, all = false) {
    const from = IDS.indexOf(id);
    for (let k = 1; k <= 12; k++) {
      const at = IDS[(from + k + 12) % 12];
      if (at !== id && open(at) && (all || !skipped.has(at))) return at;
    }
    return null;
  }

  const latest = (list, time) => list.sort((a, b) => time(a) < time(b) ? 1 : -1)[0];

  /* Where a pause ended: the draft touched last, otherwise the first free month after the wish saved last. */
  function resume() {
    if (Store.count() === 12) return null;
    for (const all of [false, true]) {
      const drafts = IDS.filter(id => open(id) && Store.draft(id) && (all || !skipped.has(id)));
      if (drafts.length) return latest(drafts, id => Store.draft(id).at);
      const last = latest(Store.wishes(), w => w.savedAt);
      const id = next(last ? last.id : '', all);
      if (id) return id;
    }
    return null;
  }

  return {
    next, resume,
    skip(id) { skipped.add(id); keep(); },
    /* a month opened or saved by hand is no longer skipped */
    visit(id) { if (skipped.delete(id)) keep(); },
    forget() { skipped.clear(); keep(); },
    /* "go on" after everything was skipped begins a new round */
    freshen() { if (this.resting()) this.forget(); },
    /* every month that is still free was skipped */
    resting: () => skipped.size > 0 && Store.count() < 12 && IDS.every(id => !open(id) || skipped.has(id)),
    /* something was written before, sealed or finished years do not count */
    begun: () => !Store.isSealed() && (Store.count() > 0 || IDS.some(id => Store.draft(id)))
  };
})();
