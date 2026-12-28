/* Hands for the browser tests: what a person does in the app, step by step. */
import { createRequire } from 'node:module';
import { sql } from './stack.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
export const SITE = 'http://localhost:4127/12-marcvali/', E = 2027;
export const letter = async (email, after = 0) => { for (let i = 0; i < 60; i++) { const m = await (await fetch('http://localhost:4127/mail?to=' + email)).json(); if (m && m.count > after) return m; await new Promise(r => setTimeout(r, 100)); } throw new Error('no letter to ' + email); };
export const makeCode = () => { const c = sql('select private.new_code()'); sql(`insert into public.activation_codes (code_hash, edition) values (private.hash_code('${c}'), ${E})`); return c; };
export const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
export const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'ka-GE', serviceWorkers: 'block', userAgent: IPHONE };
export const launch = () => chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });

/* a new phone. calm: without motion, so that a test does not wait for ceremonies; errors: everything that went wrong on its pages */
export async function phone(browser, { calm = true, storage, ...options } = {}) {
  const context = await browser.newContext({ ...PHONE, ...options, reducedMotion: calm ? 'reduce' : 'no-preference', storageState: storage });
  context.errors = [];
  context.on('page', page => {
    page.on('pageerror', e => context.errors.push(String(e.stack || e)));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET|ERR_FAILED/.test(m.text())) context.errors.push(m.text()); });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  return page;
}
export const at = (page, route) => page.waitForFunction(r => (r instanceof Object ? false : (window.App?.route ?? '').startsWith(r)) && !document.querySelector('#app > .screen > .boot'), route);
export const press = (page, sel) => page.locator(sel).first().click();
export const toast = page => page.locator('#toast').textContent();

export async function signIn(page, email, { from = 'signIn', way = true } = {}) {
  if (way) await page.goto(SITE + '#' + from);
  await page.fill('[name=email]', email);
  const before = (await (await fetch('http://localhost:4127/mail?to=' + email)).json())?.count || 0;
  await press(page, '[data-mail] .sign');
  await page.waitForSelector('[data-code]:not([hidden])');
  const { code } = await letter(email, before);
  await page.fill('[name=code]', code);
  await page.waitForFunction(() => !location.hash.startsWith('#signIn') && Access.signedIn());
}
export async function activate(page, code, wait = true) {
  if (!page.url().includes('#activate')) await page.goto(SITE + '#activate');
  await page.waitForSelector('.ticket input');
  await page.fill('.ticket input', code);
  await press(page, 'form .sign');
  if (wait) { await page.waitForSelector('form [role=status] h1'); await press(page, 'form .sign'); }
}
/* somebody with an open year, on the bunch of grapes */
export async function customer(page, email) {
  await signIn(page, email, { from: 'signIn/code' });
  await at(page, 'activate');
  await activate(page, makeCode());
  await at(page, 'grapes');
}
export async function write(page, text, step = '') {
  await page.fill('[name=wish]', text);
  if (step) { await press(page, '[data-fold]'); await page.fill('[name=step]', step); }
  await press(page, '.writing .sign');
}
export const settled = page => page.waitForFunction(() => !Sync.dirty() && Sync.state() === 'clean');
/* the year as the database has it */
export const stored = email => JSON.parse(sql(`select coalesce(json_agg(json_build_object('position', w.position, 'text', w.text) order by w.position), '[]') from public.wishes w join auth.users u on u.id = w.user_id where u.email = '${email}'`));
/* an admin in the workroom */
export async function owner(page, email) {
  await signIn(page, email);
  sql(`insert into private.admins (user_id) select id from auth.users where email = '${email}' on conflict do nothing`);
  await page.goto(SITE + 'admin.html'); await ready(page, 'overview');
}
export const ready = (page, name) => page.waitForSelector(`[data-name="${name}"][data-ready]`);
/* the connection to the database is cut or comes back, the page itself stays */
export const cut = page => page.route('**/api/**', r => r.abort());
export const join = page => page.unroute('**/api/**');
let n = 0;
export const someone = name => `${name}${process.pid}x${Date.now()}x${++n}@example.com`;
