/* The admin panel: only for a proven admin, from the payment to the open year. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { up, down, sql } from './stack.mjs';
import { launch, phone, at, press, signIn, activate, customer, owner, ready, settled, stored, someone, SITE } from './hands.mjs';
let browser;
before(async () => { await up(); browser = await launch(); });
after(async () => { await browser.close(); down(); });
const clean = page => assert.deepEqual(page.context().errors, []);
const tab = async (page, name, q) => { await press(page, `[data-tab=${name}]`); await ready(page, name); if (q) { await page.fill('[name=q]', q); await page.keyboard.press('Enter'); await page.waitForFunction(v => document.querySelector('[data-ready] [name=q]')?.value === v, q); } };

test('a visitor and an ordinary customer get nothing from the panel', async () => {
  const page = await phone(browser);
  await page.goto(SITE + 'admin.html'); await page.waitForSelector('[name=email]'); assert.equal(await page.locator('[data-tab]').count(), 0);
  await customer(page, someone('plain')); await page.goto(SITE + '#account'); assert.equal(await page.locator('a[href="admin.html"]').count(), 0);
  await page.goto(SITE + 'admin.html'); await page.waitForSelector('text=მართვის უფლება არ აქვს'); assert.equal(await page.locator('[data-tab]').count(), 0);
  await page.goto(SITE); await page.waitForFunction(() => window.Access?.state() === 'active');
  const kinds = await page.evaluate(async () => { const out = []; for (const [f, a] of [['admin_overview', {}], ['admin_customers', { p_search: '' }], ['admin_orders', { p_view: 'all' }], ['admin_generate_codes', { p_count: 1 }]]) out.push(await Cloud.rpc(f, { p_edition: 2027, ...a }).then(() => 'open', e => e.kind)); return out; });
  assert.deepEqual(kinds, ['denied', 'denied', 'denied', 'denied']);
});
test('from the order to the open year: the owner confirms, the waiting page of the customer opens by itself', async () => {
  const boss = await phone(browser), page = await phone(browser), mail = someone('buyer');
  await owner(boss, someone('boss'));
  await signIn(page, mail); await page.goto(SITE + '#purchase'); await press(page, 'form .sign'); await page.waitForSelector('[data-reference]'); const reference = await page.locator('[data-reference]').textContent();
  await press(page, '[data-paid]'); await page.waitForSelector('[data-check]');
  await tab(boss, 'orders', reference); assert.equal(await boss.locator('.ledger li').count(), 1); assert.match(await boss.locator('.ledger').innerText(), /რომ გადაიხადა/);
  await press(boss, '[data-do=confirm]'); await press(boss, 'dialog [data-answer="0"]'); await boss.waitForSelector('dialog', { state: 'detached' });
  await press(page, '[data-check]'); await at(page, 'grapes'); assert.equal(await page.evaluate(() => Access.state()), 'active');
  await tab(boss, 'orders', mail); assert.match(await boss.locator('.ledger').innerText(), /დადასტურებულია/);
  clean(boss); clean(page);
});
test('a gift: the owner gets one code, the other person opens the year with it', async () => {
  const boss = await phone(browser), page = await phone(browser), mail = someone('giver');
  await owner(boss, someone('boss'));
  await page.goto(SITE + '#purchase/gift'); await page.fill('[name=email]', mail); await press(page, 'form .sign'); await page.waitForSelector('[data-reference]');
  await tab(boss, 'orders', mail); await press(boss, '[data-do=confirm]'); assert.equal(await boss.locator('dialog [data-answer]').count(), 1); await press(boss, 'dialog [data-answer="0"]'); await boss.waitForSelector('dialog .code');
  const code = await boss.locator('dialog .code').textContent(); assert.match(code, /^GRAPE(-[0-9A-Z]{4}){4}$/); await press(boss, 'dialog [data-close]');
  assert.ok(!(await boss.locator('body').innerText()).includes(code));
  const friend = await phone(browser); await signIn(friend, someone('friend'), { from: 'signIn/code' }); await activate(friend, code); await at(friend, 'grapes');
  await tab(boss, 'orders', mail); assert.match(await boss.locator('.ledger').innerText(), /გააქტიურებულია/);
  clean(boss); clean(friend);
});
test('access can be closed and given back, and no wish is ever shown', async () => {
  const boss = await phone(browser), page = await phone(browser), mail = someone('watched');
  await customer(page, mail); await page.evaluate(() => { Store.saveWish('m01', 'ძალიან პირადი', ''); return Sync.push(); }); await settled(page);
  const seen = []; boss.on('response', async r => { if (r.url().includes('/rpc/')) seen.push(await r.text().catch(() => '')); });
  await owner(boss, someone('boss')); await tab(boss, 'customers', mail); await press(boss, '[data-i="0"]'); await press(boss, 'dialog .sign'); await boss.waitForSelector('text=წვდომა დახურულია');
  await page.goto('about:blank'); await page.goto(SITE); await page.waitForFunction(() => window.Access?.state() === 'revoked');
  await ready(boss, 'customers'); await press(boss, '[data-i="0"]'); await press(boss, 'dialog .sign'); await boss.waitForSelector('text=წვდომა გახსნილია');
  await page.goto('about:blank'); await page.goto(SITE); await page.waitForFunction(() => window.Access?.state() === 'active' && Store.count() === 1);
  assert.ok(!seen.join().includes('პირადი')); clean(boss);
});
for (const count of [100, 1000]) test(`${count} codes: one file, once, only hashes in the database`, async () => {
  const boss = await phone(browser, { acceptDownloads: true }); await owner(boss, someone('boss')); await tab(boss, 'codes');
  await press(boss, `[data-count="${count}"]`); const [file] = await Promise.all([boss.waitForEvent('download', { timeout: 30000 }), press(boss, 'dialog .sign')]);
  const [head, ...lines] = readFileSync(await file.path(), 'utf8').trim().split('\r\n'), codes = lines.map(l => l.split(',')[1]);
  assert.equal(head, 'number,code'); assert.equal(new Set(codes).size, count); assert.ok(codes.every(c => /^GRAPE(-[0-9A-HJKMNP-TV-Z]{4}){4}$/.test(c)));
  assert.equal(sql(`select count(*) from public.activation_codes c where c::text like '%${codes[0].slice(6)}%'`), '0');
  assert.equal(sql(`select status from public.activation_codes where code_hash = private.hash_code('${codes[count - 1]}')`), 'available');
  assert.ok(!(await boss.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).includes(codes[0].slice(6)));
  await press(boss, '[data-forget]'); await press(boss, 'dialog .sign'); await boss.waitForSelector('[data-count]'); clean(boss);
});
