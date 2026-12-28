/* The app on the phone: installing, without internet, a new version, and what the browser keeps.
   It has its own copy of the site on port 4128, so that files can be changed as a new publication would change them. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { up, down, testConfig } from './stack.mjs';
import { launch, phone, at, press, letter, makeCode, someone, IPHONE } from './hands.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), HERE = 'http://localhost:4128/12-marcvali/', FILES = ['index.html', 'admin.html', 'offline.html', 'manifest.webmanifest', 'sw.js', 'art', 'assets', 'audio', 'css', 'fonts', 'js', 'tools'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.m4a': 'audio/mp4' };
let browser, dead = false, asked = [];
const dir = mkdtempSync(join(tmpdir(), 'grapes-')), site = { root: join(dir, 'new') };
const publish = root => execFileSync(process.execPath, [join(root, 'tools/pwa.js')]);
const copy = name => { const to = join(dir, name); mkdirSync(to, { recursive: true }); FILES.filter(f => existsSync(join(ROOT, f))).forEach(f => cpSync(join(ROOT, f), join(to, f), { recursive: true })); publish(to); return to; };
const server = createServer(async (req, res) => {
  const url = new URL(req.url, HERE);
  if (dead) { req.socket.destroy(); return; }
  if (url.pathname.startsWith('/api/')) { const next = request({ host: '127.0.0.1', port: 4127, path: req.url, method: req.method, headers: req.headers }, r => { res.writeHead(r.statusCode, r.headers); r.pipe(res); }); next.on('error', () => res.destroy()); req.pipe(next); return; }
  const file = decodeURIComponent(url.pathname.replace('/12-marcvali/', '')) || 'index.html'; asked.push(file);
  try { const body = file === 'js/config.js' && existsSync(join(site.root, file)) ? await testConfig(site.root) : readFileSync(join(site.root, file)); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'text/plain', 'cache-control': 'max-age=600' }); res.end(body); }   // GitHub Pages also lets browsers keep files for ten minutes
  catch { res.writeHead(404); res.end(); }
});
before(async () => { await up(); copy('new'); await new Promise(r => server.listen(4128, r)); browser = await launch(); });
after(async () => { await browser.close(); server.close(); server.closeAllConnections(); down(); rmSync(dir, { recursive: true, force: true }); });

const visitor = () => phone(browser, { serviceWorkers: 'allow' });
/* page.waitForFunction does not wait for a promise, so questions to the service worker are asked again from here */
async function until(page, ask, what) { for (let i = 0; i < 100; i++) { if (await page.evaluate(ask)) return; await new Promise(r => setTimeout(r, 250)); } throw new Error('did not happen: ' + what); }
const ready = page => until(page, async () => (await PWA.state())?.ready === true, 'all files are kept');
/* looks for a new version until one waits. Right after the very first installation the browser may not know its own registration yet and refuses; the app then asks again later too */
const waiting = page => until(page, async () => { const reg = await navigator.serviceWorker.getRegistration(); if (reg?.waiting) return true; if (!reg?.installing) await reg?.update().catch(() => {}); return false; }, 'a new version waits');
async function enter(page) {
  const mail = someone('app');
  await page.goto(HERE + '#signIn/code'); await page.fill('[name=email]', mail); await press(page, '[data-mail] .sign'); await page.waitForSelector('[data-code]:not([hidden])'); await page.fill('[name=code]', (await letter(mail)).code);
  await at(page, 'activate'); await page.fill('.ticket input', makeCode()); await press(page, 'form .sign'); await page.waitForSelector('form [role=status] h1'); await press(page, 'form .sign'); await at(page, 'grapes');
}

test('the manifest has all that a phone asks for, inside the folder of the site', async () => {
  const m = JSON.parse(readFileSync(join(ROOT, 'manifest.webmanifest'), 'utf8')), at = f => new URL(f, HERE + 'manifest.webmanifest').pathname;
  assert.deepEqual([m.name, m.short_name, m.display, at(m.start_url), at(m.scope), m.id], ['12 Grapes', '12 Grapes', 'standalone', '/12-marcvali/', '/12-marcvali/', '/12-marcvali/']);
  for (const [size, purpose] of [[192, 'any'], [512, 'any'], [192, 'maskable'], [512, 'maskable']]) {
    const icon = m.icons.find(i => i.sizes === `${size}x${size}` && i.purpose === purpose), png = readFileSync(join(ROOT, icon.src));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [size, size]);
  }
  const page = readFileSync(join(ROOT, 'index.html'), 'utf8'); for (const part of ['viewport-fit=cover', 'apple-touch-icon', 'apple-mobile-web-app-title', 'theme-color']) assert.ok(page.includes(part), part);
});
test('without internet the app opens and writes; the browser keeps files only, never an answer of the database', async () => {
  const page = await visitor(); await enter(page); await ready(page);
  await page.evaluate(() => { Store.saveWish('m01', 'კეშში არ უნდა იყოს', ''); return Sync.push(); });
  const kept = await page.evaluate(async () => { const out = []; for (const name of await caches.keys()) for (const r of await (await caches.open(name)).keys()) { const text = await (await caches.match(r, { cacheName: name })).clone().text(); out.push([name, r.url, text.includes('კეშში არ უნდა იყოს'), r.url.includes('/api/')]); } return out; });
  assert.ok(kept.length > 50); assert.deepEqual(kept.filter(k => k[2] || k[3]), []); assert.ok(!kept.some(k => /admin/.test(k[1])));
  dead = true;
  try {
    await page.goto('about:blank'); await page.goto(HERE); await page.waitForFunction(() => window.Access?.state() === 'active', null, { timeout: 15000 });
    await page.evaluate(() => Store.saveWish('m02', 'თვითმფრინავში', '')); assert.equal(await page.evaluate(() => Sync.push()), false);
    assert.equal(await page.evaluate(() => Sync.dirty() > 0 && Store.wish('m02').text), 'თვითმფრინავში');
    await page.goto(HERE + 'admin.html'); assert.match(await page.locator('body').innerText(), /კავშირი არ არის/);
  } finally { dead = false; }
  await page.goto(HERE); await page.waitForFunction(() => window.Sync && !Sync.dirty() && Sync.state() === 'clean', null, { timeout: 15000 });
});
test('from the version people have today to the new one: old notes stay and are offered', async () => {
  const old = join(dir, 'old'); mkdirSync(old, { recursive: true });
  try { execFileSync('sh', ['-c', `git -C "${ROOT}" archive c2cb110 | tar -x -C "${old}"`]); } catch { return; }   // a checkout without history
  const now = site.root; site.root = old;
  try {
    const page = await visitor(); await page.goto(HERE); await ready(page);
    await page.evaluate(() => Store.saveWish('m01', 'ძველი ვერსიის სურვილი', ''));
    site.root = now; await waiting(page);
    assert.equal(await page.evaluate(() => typeof Cloud), 'undefined');   // the open page stays whole until it is let go
    // it takes over when somebody agrees, or by itself when the last window was closed; both end with the new page
    await page.evaluate(async () => { (await navigator.serviceWorker.getRegistration()).waiting?.postMessage({ type: 'activate' }); }); await until(page, async () => !(await navigator.serviceWorker.getRegistration()).waiting, 'it took over');
    await page.goto('about:blank'); await page.goto(HERE); await page.waitForFunction(() => typeof window.Cloud === 'object' && !!window.Access, null, { timeout: 20000 });
    assert.equal(await page.evaluate(() => Access.state()), 'guest'); assert.equal(await page.evaluate(() => Store.legacy()?.found.wishes), 1);
    assert.equal(await page.evaluate(async () => (await caches.keys()).filter(n => n.includes('shell')).length), 1);
  } finally { site.root = now; }
});
test('a new publication: nobody is interrupted while writing, afterwards one button brings it, and every file is the new one', async () => {
  const page = await visitor(); await enter(page); await ready(page);
  const next = copy('next'), now = site.root; appendFileSync(join(next, 'js/strings.js'), '\nwindow.NEXT = 1;\n'); publish(next); site.root = next;
  try {
    await page.evaluate(() => { Store.IDS.forEach(id => Store.saveWish(id, 'x', '')); Store.seal(); }); await page.goto(HERE + '#entry/new'); await page.waitForSelector('textarea'); await page.fill('textarea', 'ვწერ');
    await waiting(page);
    assert.equal(await page.locator('#notice').isVisible(), false);
    await page.goto(HERE + '#journal'); await page.waitForSelector('#notice [data-yes]'); await press(page, '#notice [data-yes]'); await page.waitForFunction(() => window.NEXT === 1, null, { timeout: 20000 });
    await page.waitForFunction(() => window.Access?.state() === 'active'); assert.ok((await page.evaluate(() => JSON.stringify(Store.edition()))).includes('ვწერ'));
  } finally { site.root = now; }
});
test('the owner changes js/config.js alone: customers see it without a new version, and without internet the last one', async () => {
  const page = await visitor(); await page.goto(HERE); await ready(page); await page.reload();   // the very first visit, before the worker, may keep files for the ten minutes GitHub Pages allows
  const own = copy('own'), now = site.root; writeFileSync(join(own, 'js/config.js'), readFileSync(join(own, 'js/config.js'), 'utf8').replace('price: 27,', 'price: 31,')); site.root = own;
  try {
    await page.goto('about:blank'); await page.goto(HERE); assert.equal(await page.evaluate(() => CONFIG.price), 31);
    dead = true; await page.goto('about:blank'); await page.goto(HERE); assert.equal(await page.evaluate(() => CONFIG.price), 31);
  } finally { site.root = now; dead = false; }
});
test('who is asked to install, and how', async () => {
  const see = async (options, init, then) => { const page = await phone(browser, options); if (init) await page.addInitScript(init); await page.goto(HERE + '#install/guide'); await page.waitForSelector('.body'); const out = await then(page); assert.deepEqual(page.context().errors, []); await page.context().close(); return out; };
  const android = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', words = page => page.locator('.body').innerText();
  assert.equal(await see({ userAgent: IPHONE }, null, p => p.locator('.phones svg').count()), 3);                                                     // the pictures for Safari
  assert.match(await see({ userAgent: IPHONE.replace(/Version.*/, 'Mobile/15E148 Instagram 350.0.0') }, null, words), /Safari/);                       // inside Instagram on an iPhone
  assert.match(await see({ userAgent: android + ' Instagram 350.0.0 Android' }, null, words), /Chrome/); assert.match(await see({ userAgent: android + ' musical_ly_2024 BytedanceWebview' }, null, async p => (await p.locator('a[href^="intent:"]').getAttribute('href'))), /package=com\.android\.chrome/);
  assert.equal(await see({ userAgent: IPHONE }, () => Object.defineProperty(navigator, 'standalone', { get: () => true }), p => p.evaluate(() => PWA.offer())), false);   // already on the home screen: never asked
  const native = await see({ userAgent: android }, () => { window.asked = 0; }, async p => { await p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.asked++; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); }); await p.evaluate(() => { location.hash = 'install'; }); await p.waitForSelector('[data-add]'); await press(p, '[data-add]'); await p.waitForFunction(() => window.asked === 1); return p.evaluate(() => window.asked); });
  assert.equal(native, 1);
});
