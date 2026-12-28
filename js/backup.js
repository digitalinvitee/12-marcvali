/* The copy of everything a person wrote: a file on the own device and back again. The account keeps the year; the file is for whoever wants to hold it in their own hands. */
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

  /* Looks into the chosen file first, tells what is in it, and adds something only after a yes. What the account already has is never touched. */
  function wire(root) {
    UI.$('[data-import]', root)?.addEventListener('change', async e => {
      const file = e.target.files[0];
      if (!file) return;
      let text, found;
      try { if (file.size > 2e7) throw new Error('format'); text = await file.text(); found = Store.inspect(text); } catch (err) { toast(err.message === 'newer' ? T.profile.newer : T.profile.bad); return; } finally { e.target.value = ''; }
      UI.dialog(T.profile.loadTitle, T.profile.fill(found), T.profile.loadGo, () => {
        let told = null;
        try { told = Store.adopt(Store.read(text)); } catch { toast(B.failed); return; }
        if (!told) { toast(T.saveFailed); return; }
        Journey.forget(); App.render(true); toast(T.sync.saving); UI.arrived(T.old.taken(told));
      });
    });
  }
  return { save, link, wire };
})();
