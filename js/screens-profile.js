/* 10. My space: the name, comfort, the backup, sharing, the story of the year and the offer. */
(() => {
  const { $, $$, esc, topbar, sign, link, heading, nav, facts, words } = UI, P = T.profile;
  const local = /^(localhost|127\.0\.0\.1|.+\.localhost)$/.test(location.hostname);   // the tools for trying the app out are not for visitors
  const backup = () => Exporter.download(new Blob([Store.exportJSON()], { type: 'application/json' }), `12-marcvali-${CONFIG.year}-${Days.today()}.json`);

  Screens.profile = () => {
    const s = Store.settings();
    const choice = (name, label, on, why = '') => `<label class="choice"><span>${label}${why && `<small class="caption">${why}</small>`}</span><input type="checkbox" role="switch" data-set="${name}" ${on ? 'checked' : ''}></label>`;
    return {
      cls: 'paper',
      html: `${topbar('')}<div class="body">
        ${heading(P.title, `${T.brand}, ${CONFIG.year}`)}
        ${facts([[Store.count(), P.facts[0]], [Store.fulfilled(), P.facts[1]]])}
        <section><label class="field"><span>${P.name} <small>(${P.nameHint})</small></span><input class="input" name="name" maxlength="40" autocomplete="given-name" enterkeyhint="done" value="${esc(s.name)}"></label>
          <p class="caption" data-kept role="status">${P.nameWhy}</p></section>
        <section><h2 class="section">${P.comfort}</h2>
          ${choice('sound', P.sound, s.sound)}${choice('calm', P.calm, s.calm, Motion.device ? P.calmSystem : '')}${choice('hidePreviews', P.hide, s.hidePreviews, P.hideWhy)}</section>
        <section><h2 class="section">${P.data}</h2><p class="caption">${P.where}</p>
          <div class="actions">${link(P.save, 'type="button" data-export', { tag: 'button', icon: 'download' })}
          <label class="link">${Icons.ui('restore')}<span>${P.load}</span><input class="hidden-file" type="file" accept="application/json,.json" data-import></label></div>
          <p class="caption">${P.open}</p></section>
        <section><h2 class="section">${P.more}</h2><nav class="doors" aria-label="${P.more}">${[
          ['yearReview', 'hourglass', P.year], ['visionBoard', 'board', P.board], ['share', 'share', P.share], ['wallpaper', 'download', P.wall], ['intro', 'moon', P.intro], ['manifesto', 'wishes', P.about]
        ].map(([route, icon, label]) => `<a href="#${route}">${Icons.ui(icon)}<span>${label}</span></a>`).join('')}</nav></section>
        ${local ? `<section><h2 class="section">${P.test}</h2><p class="caption">${P.testWhy}</p>
          ${link(P.sample, `type="button" data-sample ${Store.count() === 12 ? 'disabled' : ''}`, { tag: 'button', icon: 'wishes' })}${link(P.restart, 'type="button" data-restart', { tag: 'button', icon: 'restore' })}</section>` : ''}
      </div>${nav('profile')}`,
      mount(root) {
        const name = $('[name=name]', root), kept = $('[data-kept]', root);
        const keeper = UI.keeper(() => {
          const ok = Store.commit((_, set) => { set.name = Store.tidy(name.value).slice(0, 40); });
          kept.textContent = ok ? P.nameKept : T.saveFailed;
          return ok;
        });
        name.addEventListener('input', keeper.touch);
        name.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); name.blur(); } });
        name.addEventListener('blur', keeper.flush);
        $$('[data-set]', root).forEach(box => box.addEventListener('change', () => {
          const key = box.dataset.set;
          if (key === 'sound') { box.checked = Sound.toggle(); $('[data-action="sound"]', root).outerHTML = UI.soundButton(); return; }
          if (!Store.commit((_, set) => { set[key] = box.checked; })) { box.checked = !box.checked; toast(T.saveFailed); return; }
          Motion.settle();
        }));

        $('[data-export]', root).addEventListener('click', () => { keeper.flush(); backup(); });
        $('[data-import]', root).addEventListener('change', async e => {
          const file = e.target.files[0];
          if (!file) return;
          const wrong = err => toast(err.message === 'newer' ? P.newer : err.message === 'format' ? P.bad : P.refused);
          let text, found;
          try { text = await file.text(); found = Store.inspect(text); } catch (err) { wrong(err.message === 'newer' ? err : new Error('format')); return; } finally { e.target.value = ''; }
          UI.dialog(P.loadTitle, P.replace(found, Store.summary()), P.loadGo, () => {
            keeper.drop();
            try { Store.importJSON(text); } catch (err) { wrong(err); return; }
            Journey.forget(); Motion.settle(); toast(P.loaded); App.render();
          });
        });
        $('[data-restart]', root)?.addEventListener('click', () => UI.dialog(P.restart, P.restartWhy, P.restart, () => {
          backup();
          if (Store.restart()) { Journey.forget(); go('intro'); } else toast(T.saveFailed);
        }));
        $('[data-sample]', root)?.addEventListener('click', () => { if (Store.IDS.every((id, i) => Store.wish(id) || Store.saveWish(id, T.sample[i], ''))) go('grapes'); else toast(T.saveFailed); });
        const sound = e => { if (e.target.closest('[data-action="sound"]')) setTimeout(() => { $('[data-set="sound"]', root).checked = Sound.enabled(); }); };
        root.addEventListener('click', sound);
        return () => { root.removeEventListener('click', sound); keeper.stop(); };
      }
    };
  };
  Screens.settings = Screens.profile;   // the address of the first version

  /* ---------- sharing ----------
     The card is made of the brand, the grapes and one of two sentences; it never sees the wishes. Only the public address is given away. */
  Screens.share = () => {
    const S = T.share, name = Store.settings().name;
    return {
      cls: 'paper',
      html: `${topbar(Store.count() || Store.isSealed() ? 'dashboard' : 'intro')}<div class="body">
        ${heading(S.title, S.lead)}
        <div><fieldset class="picks"><legend class="caption">${S.which}</legend>${Object.entries(S.cards).map(([k, lines], i) => `<label class="pick"><input type="radio" name="card" value="${k}" ${i ? '' : 'checked'}><span>${lines.join(' ')}</span></label>`).join('')}</fieldset>
          ${name ? `<label class="choice"><span>${S.withName}</span><input type="checkbox" role="switch" data-name></label>` : ''}</div>
        <img class="preview" data-story width="1080" height="1920" alt="">
        <div class="actions">${sign(S.send, 'type="button" data-share', 'button')}
          ${link(S.save, 'type="button" data-download', { tag: 'button', icon: 'download' })}${link(S.copy, 'type="button" data-copy', { tag: 'button', icon: 'link' })}</div>
        <p class="caption address" data-address hidden></p>
      </div>${nav('profile')}`,
      mount(root) {
        const image = $('[data-story]', root), address = $('[data-address]', root);
        let blob = null, turn = 0;
        const message = () => S.cards[$('[name=card]:checked', root).value].join(' ');
        const paint = async () => {
          const mine = ++turn;
          blob = null;
          try {
            const canvas = await Exporter.story(S.cards[$('[name=card]:checked', root).value], $('[data-name]', root)?.checked ? name : '');
            const ready = await Exporter.toBlob(canvas);
            if (mine !== turn) return;
            URL.revokeObjectURL(image.src); blob = ready;
            image.src = URL.createObjectURL(blob); image.alt = message();
          } catch { if (mine === turn) toast(S.failed); }
        };
        const save = () => (blob ? Exporter.download(blob, `12-marcvali-${CONFIG.year}.png`) : toast(S.wait));
        $$('input', root).forEach(input => input.addEventListener('change', paint));
        $('[data-download]', root).addEventListener('click', save);
        $('[data-copy]', root).addEventListener('click', async () => {
          try { await navigator.clipboard.writeText(CONFIG.url); toast(S.copied); } catch { address.textContent = CONFIG.url; address.hidden = false; }
        });
        $('[data-share]', root).addEventListener('click', async () => {
          if (!blob) { toast(S.wait); return; }   // the picture is made in advance, so that the call stays inside the tap
          const files = [new File([blob], '12-marcvali.png', { type: 'image/png' })];
          try {
            if (navigator.canShare?.({ files })) await navigator.share({ files, title: T.brand, text: `${message()} ${CONFIG.url}` });
            else if (navigator.share) await navigator.share({ title: T.brand, text: message(), url: CONFIG.url });
            else save();
          } catch (e) { if (e.name !== 'AbortError') save(); }
        });
        paint();
        return () => { turn++; if (image.src) URL.revokeObjectURL(image.src); };
      }
    };
  };

  /* a picture for the own phone; wishes appear on it only when they are chosen one by one */
  Screens.wallpaper = () => ({
    cls: 'paper',
    html: `${topbar('profile')}<div class="body">${heading(P.wall, P.wallWhy)}
      <fieldset class="checks">${Store.wishes().map(w => `<label><input type="checkbox" value="${w.id}"><span><span class="month">${T.months[w.month - 1]}</span><br>${esc(words(w))}</span></label>`).join('')}</fieldset>
      <img class="preview" data-wall hidden alt="${P.wall}">
      ${sign(P.wallMake, 'type="button" data-wallpaper', 'button')}</div>${nav('profile')}`,
    mount(root) {
      const boxes = $$('.checks input', root), image = $('[data-wall]', root);
      boxes.forEach(box => box.addEventListener('change', () => { if (boxes.filter(b => b.checked).length > 4) { box.checked = false; toast(P.wallMax); } }));
      $('[data-wallpaper]', root).addEventListener('click', async () => {
        try {
          const canvas = await Exporter.wallpaper(boxes.filter(b => b.checked).map(b => ({ month: Store.wish(b.value).month, text: words(Store.wish(b.value)) })));
          image.src = canvas.toDataURL('image/png'); image.hidden = false;
          Exporter.download(await Exporter.toBlob(canvas), 'chemi-surviliebi.png');
        } catch { toast(T.share.failed); }
      });
    }
  });

  /* ---------- the story of the year: only what is really there ---------- */
  Screens.yearReview = () => {
    const Y = T.year, list = Store.wishes(), done = list.filter(w => w.status === 'done').sort((a, b) => when(a) < when(b) ? -1 : 1), entries = Store.entries(), ed = Store.edition();
    const pages = Store.IDS.map((id, i) => ({ i, page: ed.journal[id] })).filter(({ page }) => page && ['action', 'closer', 'remember'].some(k => page[k]?.trim?.()));
    const steps = list.flatMap(w => Store.steps(w)).filter(a => a.done).length, hidden = Store.settings().hidePreviews;
    const first = (days, label) => { const day = days.filter(Boolean).sort()[0]; return day ? [[day, label]] : []; };
    const days = [
      ...first(list.map(w => Days.of(w.savedAt)), Y.firstWish), ...(ed.sealedAt ? [[Days.of(ed.sealedAt), Y.sealed]] : []),
      ...first([...entries.map(e => e.date), ...pages.map(p => Days.of(p.page.updatedAt))], Y.firstEntry), ...done.map(w => [when(w), `${Y.came}: ${T.months[w.month - 1]}`])
    ].filter(([day]) => day).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const memories = [...pages.filter(p => p.page.remember?.trim?.()).map(p => [T.months[p.i], p.page.remember]), ...entries.filter(e => e.prompt === 'keep').reverse().map(e => [Days.show(e.date), e.text])];
    const phase = Days.phase(), nothing = !list.length && !entries.length && !pages.length;
    return {
      cls: 'paper',
      html: `${topbar('profile')}<div class="body">
        ${heading(Y.title, phase === 'before' ? Y.before : phase === 'after' ? Y.after : Y.during(Days.show(Days.today(), false)))}
        ${Icons.picture('year-story')}
        ${nothing ? `<p class="caption">${Y.empty}</p>${sign(T.home.first, 'href="#grapes"')}` : `
        ${facts([[list.length, Y.facts[0]], [done.length, Y.facts[1]], [steps, Y.facts[2]], [entries.length + pages.length, Y.facts[3]]])}
        ${days.length ? `<section><h2 class="section">${Y.days}</h2><ol class="days">${days.map(([day, what]) => `<li><span class="caption">${Days.show(day)}</span><span class="say">${what}</span></li>`).join('')}</ol></section>` : ''}
        <section><h2 class="section">${Y.true}</h2>${done.length ? `<ul class="wishlist whole">${done.map(w => `<li><a href="#wishDetail/${w.id}">${UI.berry(w.month - 1, 'done')}<span class="txt"><span class="month">${T.months[w.month - 1]}</span>${hidden ? '' : `<span class="say">${esc(words(w))}</span>${w.reflection ? `<span class="caption pre">${esc(w.reflection)}</span>` : ''}`}</span></a></li>`).join('')}</ul>` : `<p class="caption">${Y.nothing}</p>`}</section>
        ${memories.length ? `<section><h2 class="section">${Y.memories}</h2>${memories.map(([what, text]) => `<div class="memory"><span class="caption">${what}</span><p class="say pre">${esc(text)}</p></div>`).join('')}</section>` : ''}`}
      </div>${nav('profile')}`
    };
  };
  const when = w => w.fulfilledOn || Days.of(w.fulfilledAt);

  /* ---------- the offer: no payment happens here ---------- */
  Screens.manifesto = () => {
    const shown = Store.IDS.map((_, i) => [0, 2, 4, 5, 8, 9].includes(i) ? 'saved' : 'empty');   // half of the bunch already keeps a wish
    const features = [
      ['moon', 'ჯადოსნური საახალწლო ღამე', 'ფანჯარა, მაგიდის ქვეშ ჩაძრომა, ყურძენი და ოსპი.'],
      ['wishes', 'თორმეტი პირადი სურვილი', 'თითო მარცვალი, თითო თვე დასაფიქრებლად.'],
      ['board', 'ოცნებების დაფა', 'ყველა სურვილი ერთად, ყოველთვის ხელმისაწვდომი.'],
      ['steps', 'პატარა ნაბიჯები', 'სურვილი იქცევა პატარა, გასაკეთებელ ნაბიჯებად.'],
      ['book', 'დღიური', 'მშვიდი ფიქრი, ვალდებულების გარეშე.'],
      ['growth', 'პროგრესი', 'ხედავ, რა შეიცვალა და რა აგიხდა.'],
      ['hourglass', 'წლის ამბავი', 'დეკემბერში გაიხსენებ მთელ გზას.']
    ];
    const home = Store.count() > 0 || Store.isSealed();
    return {
      cls: 'night',
      html: `${topbar(home ? 'profile' : 'intro')}<div class="body offer">
        <div class="mini-wrap">${Cluster.html(shown, { id: 'mf-' })}</div>
        ${heading(T.product, 'შენი სურვილები, ყოველთვის შენთან.')}
        <div class="features">${features.map(([icon, h, p]) => `<div class="feature">${Icons.ui(icon)}<div><h3>${h}</h3><p class="caption">${p}</p></div></div>`).join('')}</div>
        <p class="caption">მანიფესტაცია აქ სიმბოლური პრაქტიკაა: დაფიქრების, ყურადღების და მოტივაციისთვის. ის არ იძლევა შედეგის გარანტიას. წინ შენი ნაბიჯები გაგიყვანს.</p>
        <div class="terms">
          <p class="price">${CONFIG.price} ${CONFIG.currency}</p>
          <h2 class="section">${CONFIG.year} წლის სრული წვდომა</h2>
          <p class="lead">ერთჯერადი გადახდა.<br>ავტომატური განახლების გარეშე.</p>
          <p class="demo-tag">საცდელი რეჟიმი</p></div>
        ${sign(`შექმენი შენი ${CONFIG.year}`, 'type="button" data-buy', 'button')}
      </div>`,
      mount(root) {
        Cluster.mount(root, shown, { light: 1.06 });
        $('[data-buy]', root).addEventListener('click', () => UI.dialog(
          'საცდელი რეჟიმი',
          `ეს პროტოტიპია: გადახდა არ ხდება და ბარათის მონაცემები არ მოითხოვება. ყველა ფუნქცია უფასოდ შეგიძლია სცადო. რეალურ ვერსიაში ფასი იქნება ${CONFIG.price} ${CONFIG.currency}, ერთჯერადად.`,
          'საცდელად გაგრძელება', () => go(home ? 'dashboard' : 'underTable')));
      }
    };
  };
})();
