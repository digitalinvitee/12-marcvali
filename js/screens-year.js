/* Screens 07–12 and the light supporting views. */
(() => {
  const { $, $$, esc, topbar, sign, link, tally } = UI;
  const nav = current => `<nav class="nav" aria-label="მთავარი ნავიგაცია">${[
    ['dashboard', 'home', 'მთავარი'], ['wishes', 'wishes', 'სურვილები'], ['monthlyJournal', 'book', 'დღიური']
  ].map(([route, icon, label]) => `<a href="#${route}" ${route === current ? 'aria-current="page"' : ''}>${Icons.ui(icon)}${label}</a>`).join('')}</nav>`;

  const berry = (w, cls = '') => UI.berry(w.month - 1, (w.status === 'done' ? 'done' : 'saved') + cls);
  /* numbers said in one breath, not in boxes */
  const facts = list => `<div class="facts">${list.map(([n, word]) => `<div><b>${n}</b><span class="caption">${word}</span></div>`).join('')}</div>`;
  const heading = (title, lead) => `<div><h1 class="headline">${title}</h1><p class="lead">${lead}</p></div>`;
  const emptyNote = () => `<div class="focus"><p class="quote">შენი წელი ჯერ სუფთა ფურცელია.</p>
    <p class="caption">დაიწყე ერთი მარცვლით. დანარჩენი მერეც შეგიძლია.</p>${sign('ჩაიფიქრე პირველი სურვილი', 'href="#grapes"')}</div>`;

  function focusWish() {
    const ed = Store.edition();
    return Store.wish(ed.focusId) || Store.wish(Store.IDS[Store.currentMonth()]) || Store.wishes().find(w => w.status !== 'done') || null;
  }

  /* The whole grape turns to gold. Opened only after the new status is safely stored. */
  function celebrate(wish, i) {
    const d = document.createElement('dialog');
    d.className = 'moment'; d.setAttribute('aria-labelledby', 'moment-title');
    d.innerHTML = `<form method="dialog">${SoloGrape.html(i, 'done', 'grand')}
      <h2 class="headline" id="moment-title">ეს სურვილი ახდა.</h2><p class="quote">${esc(wish.sealedText || wish.text)}</p>
      <p class="lead">შეჩერდი ერთი წამით და გაიხარე.</p>${sign('გაგრძელება', '', 'button')}</form>`;
    $('.screen').append(d);
    d.addEventListener('close', () => d.remove());
    d.showModal();
    const { sealed, saved, done } = Grapes3D.LEVEL;
    SoloGrape.mount(d, i, Motion.calm ? done : Store.isSealed() ? sealed : saved, (api, berry) => {
      if (Motion.calm) return;
      const box = $('.solo', d).getBoundingClientRect(), page = d.getBoundingClientRect(), at = { x: box.left + box.width / 2 - page.left, y: box.top + box.height / 2 - page.top };
      gsap.set('.moment .solo > svg', { autoAlpha: 0 });
      gsap.timeline({ delay: .4 })
        .to(berry, { gold: done, shine: 1, duration: 1.8, ease: 'power2.inOut' }, 0)
        .fromTo(berry, { glow: 0 }, { glow: .5, duration: 1, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0)
        .to('.moment .solo > svg', { autoAlpha: 1, duration: .5 }, 1.3);
      setTimeout(() => { if (d.open) Dust.burst(d, { ...at, count: 120, reach: 260, life: 2.8 }); }, 1300);
    });
    Motion.enter($$('form > *:not(.solo)', d), { delay: .7, stagger: .12, duration: .6 });
  }

  /* 07 */
  Screens.dashboard = () => {
    const month = Store.currentMonth(), focus = focusWish(), count = Store.count();
    const actions = Store.wishes().flatMap(w => w.actions);
    const done = actions.filter(a => a.done).length;
    const journals = Object.keys(Store.edition().journal).length;
    const next = focus?.actions.find(a => !a.done);
    return {
      cls: 'paper wide dawn',
      html: `<div class="night-part"><header class="topbar"><a class="icon-btn" href="#settings" aria-label="პარამეტრები">${Icons.ui('settings')}</a>${UI.soundButton()}</header>
          ${heading(`ჩემი ${CONFIG.year}`, 'შენი სურვილები, ყოველთვის შენთან.')}
          <a class="mini-wrap" href="#grapes" aria-label="ყურძნის მტევნის გახსნა">${Cluster.html(UI.states(), { id: 'd-' })}</a>
          ${count ? '' : emptyNote()}
          ${count && count < 12 && !Store.isSealed() ? sign(`დარჩა ${12 - count} მარცვალი`, 'href="#grapes"') : ''}
          ${count === 12 && !Store.isSealed() ? sign('დალუქე 12 სურვილი', 'href="#lentilRitual"') : ''}
          ${count ? `<section class="focus">
            ${tally(month, Store.started() ? 'თვის ფოკუსი' : 'მალე')}
            ${focus ? `<p class="quote">${esc(focus.text)}</p>` : ''}
            <p class="caption">${next ? 'შემდეგი ნაბიჯი: ' + esc(next.text) : T.focusPrompts[month]}</p>
            ${focus ? link('სურვილის გახსნა', `href="#wishDetail/${focus.id}"`) : ''}
          </section>` : ''}</div>
        <div class="body">
          ${facts([[count, 'შენახული'], [Store.fulfilled(), 'ახდა'], [`${done}/${actions.length}`, 'ნაბიჯი']])}
          <nav class="doors" aria-label="წლის გვერდები">${[
            ['visionBoard', 'board', 'ოცნებების დაფა', ''], ['monthlyJournal', 'book', 'თვის დღიური', journals || ''],
            ['share', 'share', 'გაზიარება და ფონი', ''], ['yearReview', 'hourglass', 'წლის შეჯამება', ''], ['manifesto', 'moon', T.product, '']
          ].map(([route, icon, label, fact]) => `<a href="#${route}">${Icons.ui(icon)}<span>${label}</span><small>${fact}</small></a>`).join('')}</nav>
        </div>${nav('dashboard')}`,
      mount(root) { Cluster.mount(root, UI.states(), { light: 1.06 }); }
    };
  };

  /* wishes/review: everything once more before the seal, a touch away from changing it */
  const reviewPage = () => ({
    cls: 'paper',
    html: `${topbar('grapes')}<div class="body">
      ${heading(T.review.title, T.review.lead)}
      <ul class="wishlist whole">${Store.IDS.map((id, i) => {
        const w = Store.wish(id);
        return `<li><a href="#wishEditor/${id}">${UI.berry(i, UI.states()[i])}<span class="txt"><span class="tally"><span class="month">${T.months[i]}</span><span>${w && Store.draft(id) ? T.review.pending : ''}</span></span>
          <span class="say">${w ? esc(w.text) : 'ჩაიფიქრე სურვილი'}</span></span></a></li>`;
      }).join('')}</ul>
      ${Store.count() === 12 ? sign(T.complete.action, 'href="#lentilRitual"') : sign(T.resume.action, `href="#wishEditor/${Journey.resume()}"`)}</div>`
  });

  Screens.wishes = mode => mode === 'review' && !Store.isSealed() ? reviewPage() : ({
    cls: 'paper',
    html: `${topbar('dashboard')}<div class="body">
      ${heading('სურვილები', `${Store.count()} / 12 სურვილი, ახდა ${Store.fulfilled()}`)}
      <ul class="wishlist">${Store.IDS.map((id, i) => {
        const w = Store.wish(id), href = w || Store.isSealed() ? `wishDetail/${id}` : `wishEditor/${id}`;
        return `<li><a href="#${href}">${w ? berry(w) : UI.berry(i, 'empty')}<span class="txt"><span class="tally"><span class="month">${T.months[i]}</span><span>${w ? T.status[w.status] : ''}</span></span>
          <span class="say">${w ? esc(w.text) : 'ჩაიფიქრე სურვილი'}</span></span></a></li>`;
      }).join('')}</ul></div>${nav('wishes')}`
  });

  /* 08 */
  Screens.wishDetail = id => {
    const w = Store.wish(id), i = Store.IDS.indexOf(id);
    if (!w) return i < 0 || Store.isSealed() ? Screens.wishes() : Screens.wishEditor(id);
    const sealed = Store.isSealed(), isFocus = Store.edition().focusId === id;
    return {
      cls: 'paper',
      html: `${topbar('wishes')}<div class="body">
        <figure>
          ${tally(i, berry(w, ' big'))}
          <h1 class="headline">${w.status === 'done' ? 'ეს სურვილი ახდა' : 'ჩემი სურვილი'}</h1>
          <blockquote class="quote">${esc(sealed ? w.sealedText || w.text : w.text)}</blockquote>
          <p class="caption">${sealed ? 'დალუქული სურვილი. ეს ტექსტი უცვლელი რჩება.' : 'ჯერ არ არის დალუქული.'}</p>
          ${sealed ? '' : link('რედაქტირება', `href="#wishEditor/${id}"`, { icon: 'quill' })}
        </figure>
        <div><h2 class="section">სად ვარ ახლა</h2>
          <div class="tabs" role="group" aria-label="სტატუსი">${Object.entries(T.status).map(([k, v]) => `<button type="button" data-status="${k}" aria-pressed="${w.status === k}">${v}</button>`).join('')}</div>
          ${w.status === 'done' ? '<p class="caption">რა კარგია. შეჩერდი ერთი წამით და გაიხარე.</p>' : ''}</div>
        <div><h2 class="section">სამოქმედო გეგმა</h2>
          <ul class="steps">${w.actions.map(a => `<li><label><input type="checkbox" data-toggle="${a.id}" ${a.done ? 'checked' : ''}><span>${esc(a.text)}</span></label>
            <button type="button" data-remove="${a.id}" aria-label="ნაბიჯის წაშლა: ${esc(a.text)}">${Icons.ui('remove')}</button></li>`).join('')}</ul>
          ${w.actions.length ? '' : '<p class="caption">ნაბიჯები ჯერ არ არის. ერთი პატარაც საკმარისია.</p>'}
          <form class="row" data-add><input class="input" name="step" maxlength="160" autocomplete="off" aria-label="ახალი ნაბიჯი" placeholder="ახალი ნაბიჯი">
            ${link('დამატება', '', { tag: 'button', icon: 'plus' })}</form></div>
        <label class="field"><span>ფიქრები და ცვლილებები</span>
          <textarea class="input" data-notes rows="3" maxlength="3000" placeholder="რა შეიცვალა? რას ხედავ სხვანაირად?">${esc(w.notes)}</textarea>
          <small class="caption" data-saved>ინახება ავტომატურად</small></label>
        <div class="actions">
          ${w.status === 'done' ? '' : sign('ახდა', 'type="button" data-status="done"', 'button')}
          ${link(isFocus ? 'ფოკუსიდან მოხსნა' : 'ჩემს ფოკუსად არჩევა', `type="button" data-focus aria-pressed="${isFocus}"`, { tag: 'button', icon: 'flame' })}
        </div></div>${nav('wishes')}`,
      mount(root) {
        const change = fn => {
          if (!Store.commit(ed => fn(ed.wishes[id], ed))) { toast(T.saveFailed); return false; }
          App.render(true);
          return true;
        };
        $$('[data-status]', root).forEach(b => b.addEventListener('click', () => {
          const status = b.dataset.status, was = w.status;
          if (change(x => { x.status = status; x.fulfilledAt = status === 'done' ? new Date().toISOString() : ''; }) && status === 'done' && was !== 'done') {
            Sound.play('fulfill'); celebrate(Store.wish(id), i);
          }
        }));
        $$('[data-toggle]', root).forEach(box => box.addEventListener('change', () => change(x => {
          x.actions.find(a => a.id === box.dataset.toggle).done = box.checked;
          if (box.checked && x.status === 'none') x.status = 'progress';
        })));
        $$('[data-remove]', root).forEach(b => b.addEventListener('click', () => change(x => { x.actions = x.actions.filter(a => a.id !== b.dataset.remove); })));
        $('[data-add]', root).addEventListener('submit', e => {
          e.preventDefault();
          const text = e.target.step.value.trim();
          if (text) change(x => x.actions.push({ id: 'a' + Date.now().toString(36), text, done: false }));
        });
        $('[data-notes]', root).addEventListener('input', e => {
          const ok = Store.commit(ed => { ed.wishes[id].notes = e.target.value; });
          $('[data-saved]', root).textContent = ok ? 'შენახულია' : T.saveFailed;
        });
        $('[data-focus]', root).addEventListener('click', () => change((_, ed) => { ed.focusId = isFocus ? null : id; }));
      }
    };
  };

  /* 09 */
  Screens.visionBoard = mode => {
    const single = mode === 'focus', focus = focusWish();
    const list = single ? (focus ? [focus] : []) : Store.wishes();
    const card = w => `<a class="vision" href="#wishDetail/${w.id}">
      <span class="mark">${Icons.month(w.month - 1)}${w.status === 'done' ? berry(w) : ''}</span><span class="month">${T.months[w.month - 1]}</span><p>${esc(w.text)}</p>${w.status === 'done' ? '<small>ახდა</small>' : ''}</a>`;
    return {
      cls: 'night wide with-nav dreams',
      html: `${topbar('dashboard')}<div class="body">
        ${heading('ოცნებების დაფა', 'შეხედე, გაიხსენე, გააგრძელე.')}
        <div class="tabs" role="group" aria-label="ხედი">
          <button type="button" data-view="" aria-pressed="${!single}">თორმეტივე სურვილი</button>
          <button type="button" data-view="/focus" aria-pressed="${single}">ჩემი ფოკუსი</button></div>
        ${list.length ? `<div class="board ${single ? 'single' : ''}">${list.map(card).join('')}</div>` : emptyNote()}
      </div>${nav('')}`,
      mount(root) { $$('[data-view]', root).forEach(b => b.addEventListener('click', () => location.replace('#visionBoard' + b.dataset.view))); }
    };
  };

  /* 10 */
  Screens.monthlyJournal = param => {
    const i = param !== undefined && Store.IDS.includes(param) ? Store.IDS.indexOf(param) : Store.currentMonth();
    const id = Store.IDS[i], w = Store.wish(id), ed = Store.edition();
    const entry = ed.journal[id] || {}, draft = ed.drafts['j-' + id];
    const v = draft || entry;
    const prev = Store.IDS[(i + 11) % 12], next = Store.IDS[(i + 1) % 12];
    const field = (name, label, hint) => `<label class="field"><span>${label}</span><textarea class="input" name="${name}" rows="2" maxlength="2000" placeholder="${hint}">${esc(v[name] || '')}</textarea></label>`;
    return {
      cls: 'paper',
      html: `${topbar('dashboard')}<div class="body">
        <div class="monthnav"><h1 class="headline">${T.months[i]}</h1>
          <span><a class="icon-btn" href="#monthlyJournal/${prev}" aria-label="წინა თვე">${Icons.ui('back')}</a><a class="icon-btn" href="#monthlyJournal/${next}" aria-label="შემდეგი თვე">${Icons.ui('next')}</a></span></div>
        <section><h2 class="month">${Icons.month(i)}ამ თვის სურვილი</h2>
          ${w ? `<p class="quote">${esc(w.sealedText || w.text)}</p><p class="tally"><span>${T.status[w.status]}</span><span>${w.actions.filter(a => a.done).length} / ${w.actions.length} ნაბიჯი</span></p>`
            : `<p class="caption">ამ თვეს სურვილი ჯერ არ აქვს. ჩანაწერის გაკეთება მაინც შეგიძლია.</p>`}</section>
        <form class="pages">
          ${field('action', 'ერთი პატარა საქმე, რომელიც გავაკეთე', 'თუნდაც ძალიან მცირე')}
          ${field('closer', 'რამ მიგაახლოვა შენს სურვილთან?', 'არასავალდებულო')}
          ${field('remember', 'რას გაიხსენებ ამ თვიდან?', 'არასავალდებულო')}
          <p class="caption">ყოველდღე წერა საჭირო არ არის. დაბრუნდი, როცა მოგინდება.</p>
          <p class="error" role="alert"></p>
          ${sign('შენახვა', '', 'button')}
          <p class="caption">${entry.updatedAt ? 'ბოლოს შენახულია: ' + new Date(entry.updatedAt).getDate() + ' ' + T.months[new Date(entry.updatedAt).getMonth()] : ''}</p>
        </form></div>${nav('monthlyJournal')}`,
      mount(root) {
        const form = $('form', root), error = $('.error', root);
        const values = () => ({ action: form.elements.namedItem('action').value, closer: form.closer.value, remember: form.remember.value });
        form.addEventListener('input', () => {
          if (!Store.commit(e => { e.drafts['j-' + id] = values(); })) error.textContent = T.saveFailed;
        });
        form.addEventListener('submit', e => {
          e.preventDefault();
          const value = values();
          if (!Object.values(value).some(s => s.trim())) { error.textContent = 'ჩაწერე ერთი წინადადება მაინც.'; return; }
          if (!Store.commit(x => { x.journal[id] = { ...value, updatedAt: new Date().toISOString() }; delete x.drafts['j-' + id]; })) { error.textContent = T.saveFailed; return; }
          Sound.play('save'); toast('ჩანაწერი შენახულია.'); App.render(true);
        });
      }
    };
  };

  /* 11 */
  Screens.share = () => ({
    cls: 'paper',
    html: `${topbar(Store.isSealed() || Store.count() ? 'dashboard' : 'intro')}<div class="body">
      ${heading('გაუზიარე განწყობა', 'სურვილები მხოლოდ შენია. საჯარო ბარათზე ისინი არ ჩანს.')}
      <img class="preview" data-story alt="Instagram Story ბარათი: მე უკვე ჩავიფიქრე. შენ?">
      <div class="actions">${sign('გაზიარება', 'type="button" data-share', 'button')}
        ${link('სურათის ჩამოტვირთვა', 'type="button" data-download', { tag: 'button', icon: 'download' })}
        ${link('ბმულის კოპირება', 'type="button" data-copy', { tag: 'button', icon: 'link' })}</div>
      <section><h2 class="section">ტელეფონის ფონი</h2>
        <p class="caption">არაფრის მონიშვნის შემთხვევაში ფონი პირადი ტექსტის გარეშე შეიქმნება. მონიშნული სურვილები ეკრანზე სხვებმაც შეიძლება დაინახონ (მაქსიმუმ 4).</p>
        <fieldset class="checks">${Store.wishes().map(w => `<label><input type="checkbox" value="${w.id}"><span><b class="month">${T.months[w.month - 1]}</b><br>${esc(w.text)}</span></label>`).join('')}</fieldset>
        <img class="preview" data-wall hidden alt="ფონის გადახედვა">
        ${link('ფონის შექმნა და ჩამოტვირთვა', 'type="button" data-wallpaper', { tag: 'button', icon: 'download' })}</section>
      </div>${nav('')}`,
    mount(root) {
      let storyBlob = null;
      const fail = () => toast('სურათი ვერ შეიქმნა. სცადე თავიდან.');
      const ready = Exporter.story().then(async canvas => {
        storyBlob = await Exporter.toBlob(canvas);
        const img = $('[data-story]', root);
        img.src = canvas.toDataURL('image/png');
        return storyBlob;
      }).catch(() => { fail(); return null; });
      const save = () => ready.then(b => b && Exporter.download(b, `12-marcvali-${CONFIG.year}.png`));
      const link = location.origin === 'null' || location.protocol === 'file:' ? '' : location.origin + location.pathname;
      const copy = async () => {
        if (!link) return toast('ბმული ხელმისაწვდომი იქნება საიტის გამოქვეყნების შემდეგ.');
        try { await navigator.clipboard.writeText(link); toast('ბმული დაკოპირდა.'); }
        catch { toast(link); }
      };
      $('[data-download]', root).addEventListener('click', save);
      $('[data-copy]', root).addEventListener('click', copy);
      $('[data-share]', root).addEventListener('click', async () => {
        // blob is prepared in advance so the share call stays inside the tap gesture
        if (!storyBlob) return toast('ბარათი მზადდება, სცადე ერთ წამში.');
        const file = new File([storyBlob], '12-marcvali.png', { type: 'image/png' });
        try {
          if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: T.brand, text: 'მე უკვე ჩავიფიქრე. შენ?' });
          else if (navigator.share && link) await navigator.share({ title: T.brand, url: link });
          else save();
        } catch (e) { if (e.name !== 'AbortError') save(); }
      });
      const boxes = $$('.checks input', root);
      boxes.forEach(box => box.addEventListener('change', () => {
        if (boxes.filter(b => b.checked).length > 4) { box.checked = false; toast('ფონზე მაქსიმუმ 4 სურვილი ეტევა.'); }
      }));
      $('[data-wallpaper]', root).addEventListener('click', async () => {
        try {
          const chosen = boxes.filter(b => b.checked).map(b => Store.wish(b.value));
          const canvas = await Exporter.wallpaper(chosen);
          const img = $('[data-wall]', root);
          img.src = canvas.toDataURL('image/png'); img.hidden = false;
          Exporter.download(await Exporter.toBlob(canvas), 'chemi-surviliebi.png');
        } catch { fail(); }
      });
    }
  });

  /* 12 */
  Screens.manifesto = () => {
    const shown = Store.IDS.map((_, i) => [0, 2, 4, 5, 8, 9].includes(i) ? 'saved' : 'empty');   // half of the bunch already keeps a wish
    const features = [
      ['moon', 'ჯადოსნური საახალწლო ღამე', 'ფანჯარა, მაგიდის ქვეშ ჩაძრომა, ყურძენი და ოსპი.'],
      ['wishes', 'თორმეტი პირადი სურვილი', 'თითო მარცვალი, თითო თვე დასაფიქრებლად.'],
      ['board', 'ოცნებების დაფა', 'ყველა სურვილი ერთად, ყოველთვის ხელმისაწვდომი.'],
      ['steps', 'სამოქმედო გეგმა', 'სურვილი იქცევა პატარა, გასაკეთებელ ნაბიჯებად.'],
      ['book', 'თვის დღიური', 'მშვიდი ფიქრი, ვალდებულების გარეშე.'],
      ['growth', 'პროგრესი', 'ხედავ, რა შეიცვალა და რა აგიხდა.'],
      ['hourglass', 'წლის შეჯამება', 'დეკემბერში გაიხსენებ მთელ გზას.']
    ];
    return {
      cls: 'night',
      html: `${topbar(Store.isSealed() ? 'dashboard' : 'intro')}<div class="body offer">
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
          'საცდელად გაგრძელება', () => go(Store.isSealed() ? 'dashboard' : 'underTable')));
      }
    };
  };

  /* supporting views */
  Screens.yearReview = () => {
    const list = Store.wishes(), done = list.filter(w => w.status === 'done');
    const moments = Store.IDS.map((id, i) => [i, Store.edition().journal[id]?.remember?.trim()]).filter(([, text]) => text);
    return {
      cls: 'paper',
      html: `${topbar('dashboard')}<div class="body">
        ${heading(`შენი ${CONFIG.year} წელი`, Store.started() && Store.currentMonth() === 11 ? 'დროა, მშვიდად მოიხედო უკან.' : 'ეს გვერდი წლის განმავლობაში ივსება.')}
        ${facts([[list.length, 'სურვილი'], [done.length, 'ახდა'], [list.filter(w => w.status === 'progress').length, 'პროცესშია']])}
        <div><h2 class="section">რაც ახდა</h2>${done.length ? `<ul class="wishlist">${done.map(w => `<li><a href="#wishDetail/${w.id}">${berry(w)}<span class="txt"><span class="month">${T.months[w.month - 1]}</span><span class="say">${esc(w.text)}</span></span></a></li>`).join('')}</ul>` : '<p class="caption">ჯერ აქ სიცარიელეა, და ეს ნორმალურია.</p>'}</div>
        <div><h2 class="section">რაც დაგამახსოვრდა</h2>${moments.length ? moments.map(([i, text]) => `<div class="memory"><span class="month">${Icons.month(i)}${T.months[i]}</span><p class="say">${esc(text)}</p></div>`).join('') : '<p class="caption">თვის დღიურის მოგონებები აქ გამოჩნდება.</p>'}</div>
      </div>${nav('')}`
    };
  };

  Screens.settings = () => ({
    cls: 'paper',
    html: `${topbar('dashboard')}<div class="body">
      <h1 class="headline">პარამეტრები</h1>
      <section><h2 class="section">შენი მონაცემები</h2><p class="caption">${T.privacy}</p>
        ${link('ასლის ჩამოტვირთვა', 'type="button" data-export', { tag: 'button', icon: 'download' })}
        <label class="link">${Icons.ui('restore')}<span>ასლის აღდგენა</span><input class="hidden-file" type="file" accept="application/json,.json" data-import></label>
        <p class="caption">ჩამოტვირთულ ფაილში შენი სურვილები ღია ტექსტადაა. შეინახე უსაფრთხო ადგილას.</p></section>
      <section><h2 class="section">ანგარიში</h2><p class="caption">ანგარიში და გადახდა ამ ვერსიაში არ არის.</p><p class="demo-tag">საცდელი რეჟიმი</p></section>
      <section><h2 class="section">ტესტირებისთვის</h2><p class="caption">ცარიელ მარცვლებს სანიმუშო სურვილებით შეავსებს. შენს ჩანაწერებს არ ცვლის.</p>
        ${link('სანიმუშოდ შევსება', `type="button" data-sample ${Store.count() === 12 ? 'disabled' : ''}`, { tag: 'button', icon: 'wishes' })}
        ${link('თავიდან დაწყება', 'type="button" data-restart', { tag: 'button', icon: 'restore' })}
        ${link('საახალწლო ღამის თავიდან ნახვა', 'href="#intro"', { icon: 'moon' })}</section>
    </div>${nav('')}`,
    mount(root) {
      $('[data-export]', root).addEventListener('click', () => Exporter.download(new Blob([Store.exportJSON()], { type: 'application/json' }), `12-marcvali-${CONFIG.year}.json`));
      $('[data-import]', root).addEventListener('change', async e => {
        const file = e.target.files[0];
        if (!file) return;
        const text = await file.text();
        e.target.value = '';
        UI.dialog('ასლის აღდგენა', 'ამჟამინდელი ჩანაწერები ფაილის შიგთავსით შეიცვლება.', 'აღდგენა', () => {
          try { Store.importJSON(text); Journey.forget(); toast('მონაცემები აღდგა.'); App.render(); }
          catch { toast('ფაილი ვერ წავიკითხე. არაფერი შეცვლილა.'); }
        });
      });
      $('[data-restart]', root).addEventListener('click', () => UI.dialog('თავიდან დაწყება', 'მარცვლები დაცარიელდება. ამჟამინდელი ჩანაწერების ასლი ჩამოიტვირთება ფაილად, რომ აღდგენა შეძლო.', 'თავიდან დაწყება', () => {
        Exporter.download(new Blob([Store.exportJSON()], { type: 'application/json' }), `12-marcvali-${CONFIG.year}.json`);
        if (Store.restart()) { Journey.forget(); go('intro'); } else toast(T.saveFailed);
      }));
      $('[data-sample]', root).addEventListener('click', () => {
        const ok = Store.IDS.every((id, i) => Store.wish(id) || Store.saveWish(id, T.sample[i], ''));
        toast(ok ? 'მარცვლები შევსებულია.' : T.saveFailed);
        if (ok) go('grapes');
      });
    }
  });
})();
