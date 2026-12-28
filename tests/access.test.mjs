/* Who gets in: visitors, codes, two people, returning, another phone, two accounts on one phone. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { up, down, sql } from './stack.mjs';
import { launch, phone, at, press, signIn, activate, customer, makeCode, write, settled, stored, someone, toast, SITE } from './hands.mjs';
let browser;
before(async () => { await up(); browser = await launch(); });
after(async () => { await browser.close(); down(); });
const clean = page => assert.deepEqual(page.context().errors, []);
const keys = page => page.evaluate(() => Object.keys(localStorage).filter(k => k !== 'marcvali12.device'));
const error = page => page.locator('.error:visible').first().textContent();

test('a visitor sees the night, the offer and the price, and no room of the year', async () => {
  const page = await phone(browser);
  await page.goto(SITE); await page.waitForSelector('.body .sign'); await press(page, '.body .sign'); await at(page, 'underTable'); await press(page, '.body .sign'); await at(page, 'unlock');
  const words = await page.locator('.body').innerText();
  for (const word of ['27 ₾', 'უკვე მაქვს კოდი', 'შესვლა']) assert.ok(words.replace(/\u00a0/g, ' ').includes(word), word);
  for (const room of ['grapes', 'wishEditor/m01', 'dashboard', 'wishes', 'wishDetail/m01', 'journal', 'entry/new', 'profile', 'lentilRitual', 'visionBoard', 'share', 'older', 'nothing']) {
    await page.goto(SITE + '#' + room); await page.waitForTimeout(60);
    assert.match(page.url(), /#(unlock|nothing)$/, room); assert.equal(await page.locator('textarea, .nav').count(), 0, room);
  }
  clean(page);
});
test('a forged browser storage opens nothing', async () => {
  const page = await phone(browser);
  await page.goto(SITE);
  await page.evaluate(() => { localStorage.setItem('marcvali12.last', JSON.stringify({ id: 'x', email: 'x@example.com', open: true })); localStorage.setItem('marcvali12.auth', JSON.stringify({ access_token: 'a.b.c', refresh_token: 'x', expires_at: 4e9, user: { id: 'x' } })); });
  await page.goto('about:blank'); await page.goto(SITE + '#dashboard'); await page.waitForFunction(() => Access.state() === 'guest');
  assert.match(page.url(), /#unlock$/);
});
test('"I have paid" tells the owner and opens nothing', async () => {
  const page = await phone(browser), mail = someone('paid');
  await page.goto(SITE + '#purchase'); await page.fill('[name=email]', mail); await press(page, 'form .sign'); await page.waitForSelector('[data-reference]');
  assert.match(await page.locator('[data-reference]').textContent(), /^GRAPE-\d{6}$/);
  await press(page, '[data-paid]'); await page.waitForSelector('[data-check]'); await press(page, '[data-check]');
  assert.equal(sql(`select status || ' ' || (said_paid_at is not null) from public.orders where email = '${mail}'`), 'pending true');
  await page.goto(SITE + '#grapes'); await page.waitForTimeout(100); assert.match(page.url(), /#unlock$/);
  await signIn(page, mail); assert.equal(await page.evaluate(() => Access.state()), 'none');
  clean(page);
});
test('wrong codes are explained, a valid one opens the year', async () => {
  const page = await phone(browser);
  await signIn(page, someone('codes'), { from: 'signIn/code' }); await at(page, 'activate');
  await activate(page, 'GRAPE-12', false); assert.ok(await error(page));
  await activate(page, 'GRAPE-7K2M-7K2M-7K2M-7K2M', false); await page.waitForFunction(() => document.querySelector('.error').textContent);
  const used = makeCode(); sql(`update public.activation_codes set status = 'revoked' where code_hash = private.hash_code('${used}')`);
  await activate(page, used, false); await page.waitForFunction(() => document.querySelector('.error').textContent);
  assert.equal(await page.evaluate(() => Access.state()), 'none');
  await activate(page, makeCode().toLowerCase().replaceAll('-', ' ')); await at(page, 'grapes');
  clean(page);
});
test('one code and two people at the same moment: one gets in, the other is told', async () => {
  const [a, b] = await Promise.all([phone(browser), phone(browser)]), code = makeCode();
  await Promise.all([a, b].map(p => signIn(p, someone('race'), { from: 'signIn/code' })));
  await Promise.all([a, b].map(p => activate(p, code, false)));
  await Promise.all([a, b].map(p => p.waitForFunction(() => document.querySelector('form [role=status] h1') || document.querySelector('.error').textContent)));
  const states = await Promise.all([a, b].map(p => p.evaluate(() => Access.state())));
  assert.deepEqual(states.sort(), ['active', 'none']);
});
test('a wrong six-digit code does not sign in; asking again has a pause', async () => {
  const page = await phone(browser);
  await page.goto(SITE + '#signIn'); await page.fill('[name=email]', someone('digits')); await press(page, '[data-mail] .sign'); await page.waitForSelector('[data-code]:not([hidden])');
  assert.equal(await page.locator('[data-resend]').isDisabled(), true);
  await page.fill('[name=code]', '000000'); await page.waitForFunction(() => document.querySelector('[data-code] .error').textContent);
  assert.equal(await page.evaluate(() => Access.state()), 'guest');
});
test('returning, a new phone and a cleaned browser: only the email is needed, everything is there', async () => {
  const page = await phone(browser), mail = someone('back');
  await customer(page, mail);
  await page.goto(SITE + '#wishEditor/m01'); await at(page, 'wishEditor'); await write(page, 'ზღვა ზამთარში', 'ბილეთი'); await page.waitForFunction(() => location.hash.endsWith('m02')); await settled(page);
  await page.goto('about:blank'); await page.goto(SITE); await at(page, 'wishEditor/m02');                    // the session is remembered
  await page.evaluate(() => localStorage.clear()); await page.goto('about:blank'); await page.goto(SITE); await page.waitForSelector('.body .sign'); assert.equal(await page.evaluate(() => Access.state()), 'guest');
  await signIn(page, mail); await at(page, 'wishEditor/m02');                                                   // the cleaned browser
  const other = await phone(browser, { viewport: { width: 412, height: 915 } }); await signIn(other, mail); await at(other, 'wishEditor/m02');
  assert.equal(await other.evaluate(() => Store.wish('m01').text), 'ზღვა ზამთარში');
  clean(page); clean(other);
});
test('two accounts on one phone: signing out takes everything along, the next person sees nothing', async () => {
  const page = await phone(browser), first = someone('first'), second = someone('second');
  await customer(page, first); await page.goto(SITE + '#wishEditor/m01'); await at(page, 'wishEditor'); await write(page, 'ჩემი საიდუმლო'); await settled(page);
  await page.goto(SITE + '#account'); await press(page, '[data-out]'); await press(page, 'dialog[open] [value=yes]'); await page.waitForFunction(() => window.Access?.state() === 'guest' && !localStorage.getItem('marcvali12.auth'));
  assert.deepEqual(await keys(page), []);
  await customer(page, second);
  assert.equal(await page.evaluate(() => Store.count()), 0); assert.ok(!(await page.evaluate(() => JSON.stringify({ ...localStorage }))).includes('საიდუმლო'));
  assert.deepEqual(stored(second), []); assert.equal(stored(first)[0].text, 'ჩემი საიდუმლო');
  clean(page);
});
test('notes from before the accounts are offered, never taken, and overwrite nothing', async () => {
  const page = await phone(browser), mail = someone('older');
  await page.goto(SITE);
  await page.evaluate(() => localStorage.setItem('marcvali12', JSON.stringify({ app: 'marcvali12', version: 2, settings: { sound: false }, editions: { 2027: { wishes: Object.fromEntries([1, 2].map(n => ['m0' + n, { id: 'm0' + n, month: n, text: 'ძველი ' + n, savedAt: '2026-12-01T10:00:00.000Z' }])) } } })));
  await page.goto('about:blank');
  await signIn(page, mail, { from: 'signIn/code' }); await activate(page, makeCode()); await at(page, 'older');
  assert.deepEqual(stored(mail), []);
  await press(page, '[data-leave]'); await at(page, 'grapes'); assert.equal(await page.evaluate(() => Store.count()), 0);
  await page.goto(SITE + '#wishEditor/m01'); await at(page, 'wishEditor'); await write(page, 'ახალი'); await settled(page);
  await page.goto(SITE + '#account'); await press(page, 'a[href="#older"]'); await press(page, '[data-take]'); await page.waitForFunction(() => Store.count() === 2); await settled(page);
  assert.deepEqual(stored(mail).map(w => w.text), ['ახალი', 'ძველი 2']);
  clean(page);
});
test('deleting the account asks for the address and removes everything', async () => {
  const page = await phone(browser), mail = someone('gone');
  await customer(page, mail); await page.goto(SITE + '#account'); await press(page, '[data-remove]');
  assert.equal(await page.locator('dialog .sign').isDisabled(), true);
  await page.fill('dialog [name=mail]', mail); await press(page, 'dialog .sign'); await page.waitForFunction(() => window.Access?.state() === 'guest' && !localStorage.getItem('marcvali12.auth'));
  assert.equal(sql(`select count(*) from auth.users where email = '${mail}'`), '0'); assert.deepEqual(await keys(page), []);
});
test('while no database is connected the page says so and asks for nothing', async () => {
  const page = await phone(browser);
  const { readFileSync } = await import('node:fs');
  await page.route('**/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body: readFileSync(new URL('../js/config.js', import.meta.url), 'utf8').replace(/url: 'https:\/\/[a-z]+\.supabase\.co'/, "url: 'YOUR_SUPABASE_URL'") }));
  for (const [route, count] of [['unlock', 0], ['purchase', 0]]) { await page.goto(SITE + '#' + route); await page.waitForSelector('.body'); assert.equal(await page.locator('.body form').count(), count); assert.ok(!(await page.locator('body').innerText()).includes('YOUR_')); }
  clean(page);
});
