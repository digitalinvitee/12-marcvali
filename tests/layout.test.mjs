/* Every page on small, ordinary, large and turned phones and on a tablet, in both languages: nothing wider than the screen, nothing cut off, nothing too small to press. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { up, down } from './stack.mjs';
import { launch, phone, at, customer, owner, ready, press, settled, someone, SITE } from './hands.mjs';
let browser, year, boss;
const open = async (storage, options) => { const page = await phone(browser, { storage, ...options }); return page; };
before(async () => {
  await up(); browser = await launch();
  const [page, desk] = await Promise.all([phone(browser), phone(browser)]);
  await Promise.all([(async () => {
    await customer(page, someone('a.very.long.name.with.many.parts.'));
    await page.evaluate(() => { Store.IDS.forEach((id, i) => Store.saveWish(id, COPY.ka.sample[i], i % 2 ? '' : 'ერთი პატარა ნაბიჯი')); Store.seal(); Store.setFocus('m02', Days.month()); Store.fulfil('m05', Days.today(), 'კარგი დღე იყო.'); Store.saveEntry('', { text: 'თოვს. '.repeat(20), date: Days.today(), prompt: 'joy', wishId: 'm02' }); return Sync.push(); });
    await settled(page); year = await page.context().storageState();
  })(), owner(desk, someone('desk')).then(async () => { boss = await desk.context().storageState(); })]);
});
after(async () => { await browser.close(); down(); });

const look = page => page.evaluate(() => {
  const wide = document.documentElement.clientWidth, bad = [];
  if (document.documentElement.scrollWidth > wide + 1) bad.push('page wider than the screen: ' + document.documentElement.scrollWidth);
  for (const el of document.querySelectorAll('#app a, #app button, #app h1, #app h2, #app p, #app input:not([type=checkbox], [type=radio]), #app textarea, #app .tabs button')) {
    if (el.closest('[hidden], .scene, .boot, [inert]')) continue;
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    if (!r.width || s.visibility === 'hidden') continue;
    const name = `${el.tagName}.${el.className} "${el.textContent.trim().slice(0, 30)}"`;
    if (r.left < -1 || r.right > wide + 1) bad.push(`${name} ${Math.round(r.left)}…${Math.round(r.right)}`);
    if (el.scrollWidth > el.clientWidth + 2 && /^(A|BUTTON|H1|H2|P)$/.test(el.tagName) && s.display !== 'inline') bad.push(`${name}: words cut, ${el.scrollWidth} in ${el.clientWidth}`);
    if ((el.matches('button, .link, .sign, .icon-btn')) && r.height < 43.5) bad.push(`${name} only ${Math.round(r.height)} high`);
  }
  return bad;
});
const SIZES = [[320, 568], [360, 740], [390, 844], [430, 932], [768, 1024], [844, 390]];
const GUEST = ['intro', 'underTable', 'unlock', 'manifesto', 'signIn', 'purchase', 'privacy', 'install', 'install/guide'];
const MINE = ['dashboard', 'wishes', 'wishDetail/m02', 'wishDetail/m05', 'wishEditor/m03', 'journal', 'entry/new', 'monthlyJournal', 'focus', 'visionBoard', 'yearReview', 'share', 'wallpaper', 'profile', 'account', 'purchase', 'grapes', 'lentilRitual', 'ritualComplete'];
for (const lang of ['ka', 'en']) test(`all pages, ${lang}`, { concurrency: 3 }, async t => {
  await Promise.all(SIZES.map(([width, height]) => t.test(`${width}×${height}`, async () => {
    const bad = [];
    for (const [storage, routes] of [[undefined, GUEST], [year, MINE], [boss, ['admin']]]) {
      const page = await open(storage, { viewport: { width, height } });
      await page.addInitScript(l => { const d = JSON.parse(localStorage.getItem('marcvali12.device') || '{}'); localStorage.setItem('marcvali12.device', JSON.stringify({ ...d, lang: l })); }, lang);
      await page.route('**/rpc/save_year', r => r.fulfill({ json: [] }));   // sizes and languages change nothing in the account
      if (routes[0] === 'admin') {
        await page.goto(SITE + 'admin.html'); await ready(page, 'overview');
        for (const tab of ['overview', 'orders', 'customers', 'codes']) { await press(page, `[data-tab=${tab}]`); await ready(page, tab); bad.push(...(await look(page)).map(b => `admin ${tab}: ${b}`)); }
      } else for (const route of routes) {
        await page.goto(SITE + '#' + route); await page.waitForFunction(() => document.querySelector('#app .body') && Access.state() !== 'checking'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(60);
        bad.push(...(await look(page)).map(b => `${route}: ${b}`));
        const georgian = lang === 'en' && routes === GUEST && /[ა-ჰ]{4}/.exec(await page.locator('.body').innerText()); if (georgian) bad.push(`${route}: Georgian on an English page`);
      }
      bad.push(...page.context().errors); await page.context().close();
    }
    assert.deepEqual([...new Set(bad)], []);
  })));
});
