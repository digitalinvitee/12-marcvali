/* The copy of everything a person wrote: a file on the own device and back again. One place for my space, the first page and the way to the home screen. */
window.Backup = (() => {
  const B = T.backup, name = () => `12-marcvali-${CONFIG.year}-${Days.today()}.json`;

  /* The file goes only where the person puts it. An app on the home screen of an iPhone has no downloads, there the system asks where to keep it. */
  async function save() {
    UI.saveAll();
    const blob = new Blob([Store.exportJSON()], { type: 'application/json' }), files = [new File([blob], name(), { type: 'application/json' })];
    if (PWA.installed() && PWA.place().ios && navigator.canShare?.({ files })) {
      try { await navigator.share({ files }); } catch (err) { if (err.name === 'AbortError') return false; Exporter.download(blob, name()); }
    } else Exporter.download(blob, name());
    Store.commit((_, set) => { set.copiedAt = new Date().toISOString(); });
    return true;
  }

  const link = label => `<label class="link">${Icons.ui('restore')}<span>${label}</span><input class="hidden-file" type="file" accept="application/json,.json" data-import></label>`;

  /* Looks into the chosen file first, tells what is in it, and changes something only after a yes. */
  function wire(root, before) {
    UI.$('[data-import]', root)?.addEventListener('change', async e => {
      const file = e.target.files[0];
      if (!file) return;
      const wrong = err => toast(err.message === 'newer' ? T.profile.newer : err.message === 'format' ? B.failed : T.profile.refused);
      let text, found;
      try { if (file.size > 2e7) throw new Error('format'); text = await file.text(); found = Store.inspect(text); } catch (err) { wrong(err.message === 'newer' ? err : new Error('format')); return; } finally { e.target.value = ''; }
      UI.dialog(T.profile.loadTitle, Store.kept() ? T.profile.replace(found, Store.summary()) : B.inside(found), T.profile.loadGo, () => {
        before?.();
        try { Store.importJSON(text); } catch (err) { wrong(err); return; }
        Journey.forget(); Motion.settle(); toast(B.restored);
        const now = Store.summary(), route = now.wishes || now.sealed ? 'dashboard' : now.entries ? 'journal' : 'intro';
        if (App.route === route) App.render(); else App.replace(route);
      });
    });
  }

  /* a gentle word when a lot was written and the last copy is missing or old */
  const due = () => {
    const last = Store.settings().copiedAt, { wishes, entries } = Store.summary();
    return wishes + entries >= 6 && (!last || Date.now() - new Date(last) > 60 * 864e5);
  };
  return { save, link, wire, due };
})();
