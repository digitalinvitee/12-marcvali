/* The twelve wishes and their way into the account: the journey, no connection, two phones, nothing lost and nothing doubled. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { up, down, sql } from './stack.mjs';
import { launch, phone, at, press, signIn, customer, write, settled, stored, someone, cut, join, toast, SITE } from './hands.mjs';
let browser;
before(async () => { await up(); browser = await launch(); });
after(async () => { await browser.close(); down(); });
const clean = page => assert.deepEqual(page.context().errors, []);
const reopen = async page => { await page.goto('about:blank'); await page.goto(SITE); };
const writeFrom = async (page, from, to) => { for (let i = from; i <= to; i++) { await page.waitForFunction(n => location.hash === '#wishEditor/m' + String(n).padStart(2, '0'), i); await write(page, 'სურვილი ' + i); } };

test('five wishes, closed, opened: the sixth waits; the dashboard only after the twelfth; the app is offered once', async () => {
  const page = await phone(browser), mail = someone('journey');
  await customer(page, mail);
  await page.goto(SITE + '#wishEditor/m01'); await at(page, 'wishEditor'); await writeFrom(page, 1, 5); await page.waitForFunction(() => location.hash.endsWith('m06')); await settled(page);
  assert.equal(stored(mail).length, 5);
  await reopen(page); await at(page, 'wishEditor/m06');
  await page.goto(SITE + '#dashboard'); await at(page, 'grapes'); assert.equal(await page.locator('.nav').count(), 0);
  await page.goto(SITE + '#wishEditor/m06'); await at(page, 'wishEditor'); await writeFrom(page, 6, 12); await at(page, 'grapes'); await settled(page);
  assert.deepEqual(stored(mail).map(w => w.text), Array.from({ length: 12 }, (_, i) => 'სურვილი ' + (i + 1)));
  await page.goto(SITE + '#lentilRitual'); await press(page, '[data-seal]'); await at(page, 'ritualComplete'); await press(page, '.actions .sign'); await at(page, 'install');
  assert.match((await page.locator('.body').innerText()).replace(/\s+/g, ' '), /შეინახე შენი 2027 წელი/);
  await page.locator('a.link, button.link').filter({ hasText: 'მოგვიანებით' }).click(); await at(page, 'dashboard');
  await reopen(page); await at(page, 'dashboard');
  await page.goto(SITE + '#ritualComplete'); await page.waitForSelector('.actions .sign'); assert.equal(await page.locator('.actions .sign').getAttribute('href'), '#dashboard');
  clean(page);
});
test('without a connection a wish stays here, the page says so, and it arrives by itself later', async () => {
  const page = await phone(browser), mail = someone('tunnel');
  await customer(page, mail); await page.goto(SITE + '#wishEditor/m01'); await at(page, 'wishEditor');
  await cut(page); await write(page, 'გვირაბში ჩაწერილი'); await page.waitForFunction(() => location.hash.endsWith('m02'));
  assert.deepEqual(stored(mail), []); assert.equal(await page.locator('.sync').isVisible(), true);
  await page.goto(SITE + '#account'); assert.ok(!(await page.locator('[data-saved]').textContent()).includes('ყველაფერი შენახულია'));
  await page.goto('about:blank'); await page.goto(SITE); await page.waitForFunction(() => window.Access?.state() === 'active'); assert.equal(await page.evaluate(() => Store.wish('m01').text), 'გვირაბში ჩაწერილი');   // the server still does not answer
  await join(page); await page.evaluate(() => Sync.push()); await settled(page);
  assert.equal(stored(mail)[0].text, 'გვირაბში ჩაწერილი');
  clean(page);
});
test('signing out with unsent words warns first', async () => {
  const page = await phone(browser);
  await customer(page, someone('warn')); await cut(page);
  await page.evaluate(() => Store.saveWish('m01', 'ჯერ არ წასულა', '')); await page.goto(SITE + '#account'); await press(page, '[data-out]');
  await page.waitForSelector('dialog[open]', { timeout: 12000 }); assert.match(await page.locator('dialog[open]').innerText(), /მაინც|დაიკარგება/);
});
test('the answer gets lost on the way: nothing is saved twice', async () => {
  const page = await phone(browser), mail = someone('twice');
  await customer(page, mail); let dropped = 0;
  await page.route('**/rpc/save_year', async r => { await r.fetch(); dropped++; await r.abort(); });
  await page.evaluate(() => Store.saveEntry('', { text: 'ერთხელ', date: Days.today(), prompt: '', wishId: '' })); await page.evaluate(() => Sync.push()); assert.ok(dropped > 0);
  await page.unroute('**/rpc/save_year'); await page.evaluate(() => Sync.push()); await settled(page);
  assert.equal(sql(`select count(*) from public.journal_entries j join auth.users u on u.id = j.user_id where u.email = '${mail}'`), '1');
});
test('two phones change the same year: both changes stay, a lost wording waits as a draft', async () => {
  const mail = someone('both'), a = await phone(browser), b = await phone(browser);
  await customer(a, mail);
  await a.evaluate(() => { Store.saveWish('m01', 'პირველი', ''); Store.saveWish('m02', 'მეორე', ''); }); await a.evaluate(() => Sync.push()); await settled(a);
  await signIn(b, mail); await b.waitForFunction(() => Store.count() === 2);
  await cut(b); await b.evaluate(() => { Store.commit(ed => { ed.wishes.m01.notes = 'შენიშვნა B'; }); Store.saveWish('m02', 'მეორე B', ''); Store.saveWish('m03', 'მესამე B', ''); });
  await a.evaluate(() => { Store.commit(ed => { ed.wishes.m01.notes = 'შენიშვნა A'; }); Store.saveWish('m02', 'მეორე A', ''); }); await a.evaluate(() => Sync.push()); await settled(a);
  await join(b); await b.evaluate(() => Sync.push()); await settled(b);
  assert.deepEqual(stored(mail).map(w => w.text), ['პირველი', 'მეორე A', 'მესამე B']);
  const notes = sql(`select w.notes from public.wishes w join auth.users u on u.id = w.user_id where u.email = '${mail}' and position = 1`);
  assert.ok(notes.includes('შენიშვნა A') && notes.includes('შენიშვნა B'));
  assert.equal(await b.evaluate(() => Store.draft('m02').text), 'მეორე B');
  clean(a); clean(b);
});
test('unsent words of one account never reach another one, and wait for their owner', async () => {
  const page = await phone(browser), first = someone('one'), second = someone('two');
  await customer(page, first); await cut(page); await page.evaluate(() => Store.saveWish('m01', 'მხოლოდ პირველის', '')); await page.waitForTimeout(100);
  await page.evaluate(() => localStorage.removeItem('marcvali12.auth')); await page.goto('about:blank'); await join(page);   // the session disappears without a sign out
  await customer(page, second); await page.evaluate(() => Store.saveWish('m01', 'მეორის', '')); await page.evaluate(() => Sync.push()); await settled(page);
  assert.deepEqual(stored(first), []); assert.deepEqual(stored(second).map(w => w.text), ['მეორის']);
  await page.goto(SITE + '#account'); await press(page, '[data-out]'); await press(page, 'dialog[open] [value=yes]'); await page.waitForFunction(() => window.Access?.state() === 'guest' && !localStorage.getItem('marcvali12.auth'));
});
test('access closed by the owner while the app is open: nothing more is accepted, nothing is deleted', async () => {
  const page = await phone(browser), mail = someone('closed');
  await customer(page, mail); await page.evaluate(() => Store.saveWish('m01', 'დარჩება', '')); await page.evaluate(() => Sync.push()); await settled(page);
  sql(`update public.entitlements set status = 'revoked' where user_id = (select id from auth.users where email = '${mail}')`);
  await page.evaluate(() => Store.saveWish('m02', 'აღარ მიიღება', '')); await page.evaluate(() => Sync.push()); await page.waitForFunction(() => Access.state() === 'revoked');
  await at(page, 'unlock'); assert.equal(stored(mail).length, 1);
  sql(`update public.entitlements set status = 'active' where user_id = (select id from auth.users where email = '${mail}')`);
  await reopen(page); await page.waitForFunction(() => window.Access?.state() === 'active' && Store.count() >= 1);
});
test('text is only text', async () => {
  const page = await phone(browser), evil = '<img src=x onerror="window.broken=1">"\'&';
  await customer(page, someone('evil'));
  await page.evaluate(t => { Store.IDS.forEach(id => Store.saveWish(id, t, t)); Store.seal(); Store.saveEntry('', { text: t, date: Days.today(), prompt: '', wishId: '' }); Store.setFocus('m01', Days.month()); }, evil);
  for (const room of ['dashboard', 'wishes', 'wishDetail/m01', 'journal', 'visionBoard', 'yearReview', 'focus', 'profile']) { await page.goto(SITE + '#' + room); await page.waitForTimeout(150); assert.equal(await page.evaluate(() => window.broken), undefined, room); assert.equal(await page.locator('#app img[src=x]').count(), 0, room); }
});
test('the words go nowhere but into the own database', async () => {
  const page = await phone(browser), sent = [];
  page.on('request', r => sent.push([r.url(), r.postData() || '']));
  await customer(page, someone('quiet')); await page.goto(SITE + '#wishEditor/m01'); await at(page, 'wishEditor'); await write(page, 'ჩუმი სურვილი'); await settled(page);
  assert.deepEqual(sent.filter(([url]) => !url.startsWith('http://localhost:4127/') && !/^(data|blob):/.test(url)), []);
  assert.deepEqual([...new Set(sent.filter(([, body]) => body.includes('ჩუმი')).map(([url]) => new URL(url).pathname))], ['/api/rest/v1/rpc/save_year']);
});
