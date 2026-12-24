/* Service worker: the app without internet, and updates that never interrupt anybody.

   What it keeps (Cache Storage, only files of this app, never anything a person wrote; wishes live in localStorage, which a worker cannot even see):
     12-marcvali-shell-<version>  CORE: page, styles, scripts, fonts and the pictures without which nobody can write a wish. One complete set for each version.
     12-marcvali-assets-v1        MORE: the large pictures, fetched quietly afterwards. LATER: the music, kept once somebody has listened to it.
   Every file is known by its fingerprint. A file that does not match is not kept, so a page can never be put together from two versions.

   How a version changes: a new sw.js installs beside the old one and waits. It takes over when the person says so (js/pwa.js sends 'activate')
   or when every window of the app is closed. The lists between the two marks are written by: node tools/pwa.js */
'use strict';
/* files: begin */
const VERSION = '5315ec0a';
const CORE = {
  'index.html': '6e11891541b2',
  'offline.html': 'ed1cda5d9700',
  'manifest.webmanifest': '3425c56ff6fb',
  'css/app.css': 'eb7f652138f9',
  'css/tokens.css': '912ea35708c7',
  'js/app.js': '4190b6406d48',
  'js/art.js': '3af4336ea6ef',
  'js/backup.js': '6336486bdd6e',
  'js/core3d.js': '0da52b15dcbf',
  'js/days.js': 'd2c83129fe25',
  'js/editor.js': 'ffafbeb9ace9',
  'js/export.js': '45c2f7b6cff4',
  'js/grapes3d.js': '8beccba5596f',
  'js/icons.js': '82b86a2ca7e5',
  'js/journey.js': '843d0efa7200',
  'js/lentils.js': 'e439014c1659',
  'js/pwa.js': '13f34071154b',
  'js/scenes.js': 'b96a3cc6c89c',
  'js/screens-home.js': 'b8685f7ebace',
  'js/screens-install.js': '59a75c748ce1',
  'js/screens-journal.js': '4ac05955fa8a',
  'js/screens-profile.js': '5410072b5472',
  'js/screens-ritual.js': '7239d410ea18',
  'js/screens-wishes.js': '4f2a4114c408',
  'js/sound.js': 'd3efce45280f',
  'js/stage.js': '6178b8d491db',
  'js/store.js': 'fa7bc0762639',
  'js/strings.js': '9dcff6e22114',
  'js/vendor/gsap.min.js': '3d1bea374ab1',
  'art/grain.webp': 'f8d01df837a8',
  'art/grapes-gold.webp': '211d17872348',
  'art/grapes.webp': 'dfa508c4c288',
  'art/seal-gleam.webp': '4fd7977b0c03',
  'art/seal.webp': 'de5b0002285c',
  'art/vine-back.webp': '14ba53cb58ac',
  'art/vine-front.webp': '73412ae061ba',
  'assets/icons/ready.js': 'ea4bec9d6a4a',
  'assets/pwa/apple-touch-icon.png': '5ceebdec1918',
  'assets/pwa/favicon-32.png': '5051457fa5a1',
  'assets/pwa/icon-192.png': 'aef9e2d6d568',
  'fonts/gl-kupiura.ttf': '59b57093a0b9',
  'fonts/noto-serif-georgian.woff2': '515c695a2d91',
  'fonts/noto-serif-latin.woff2': 'bc0a1a909539'
};
const MORE = {
  'art/funicular.webp': '60c95ad3d224',
  'art/lentil-bowl.webp': 'fd755bcee293',
  'art/lentil-heap.webp': '1531133ad16e',
  'art/lentil-room.webp': '8259abd64797',
  'art/lentils.webp': 'e1d9c129cea2',
  'art/night-glow.webp': 'b67c3971f5ff',
  'art/night-sill.webp': '98e9766bbc53',
  'art/night-view.webp': '7c9dad60168a',
  'art/table-floor.webp': '4996b7c838d2',
  'art/table-legs.webp': '5136c42b5488',
  'art/table-valance.webp': 'd8c0367c5026'
};
const LATER = {
  'audio/12-wishes.m4a': '088cbdd1e528'
};
/* files: end */

const MINE = '12-marcvali-', SHELL = `${MINE}shell-${VERSION}`, ASSETS = `${MINE}assets-v1`, PRINT = 'x-fingerprint';
const SCOPE = new URL(self.registration.scope), ASSET = { ...MORE, ...LATER };
const address = file => new URL(file, SCOPE).href;
const assetKey = file => `${address(file)}?v=${ASSET[file]}`;

async function fingerprint(body) {
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', body));
  return [...sum.subarray(0, 6)].map(b => b.toString(16).padStart(2, '0')).join('');
}
/* a copy that carries its fingerprint; only whole, successful answers of our own site get here */
const sealed = (body, response, print) => new Response(body, { headers: { 'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream', [PRINT]: print } });

/* The file exactly as this version knows it. The browser may still have it, or an older one; then the server is asked past every cache. */
async function exact(file, print) {
  for (const request of [new Request(address(file)), new Request(`${address(file)}?v=${print}`, { cache: 'reload' })]) {
    const response = await fetch(request);
    if (response.status !== 200) continue;
    const body = await response.arrayBuffer();
    if (await fingerprint(body) === print) return sealed(body, response, print);
  }
  throw new Error('not the expected file: ' + file);
}

/* files that did not change are copied from the version before and not downloaded again */
async function fromBefore(file, print) {
  for (const name of await caches.keys()) {
    if (!name.startsWith(`${MINE}shell-`)) continue;
    const kept = await caches.match(address(file), { cacheName: name });
    if (kept?.headers.get(PRINT) === print) return kept;
  }
  return null;
}
async function keepShell() {
  const shell = await caches.open(SHELL);
  await Promise.all(Object.entries(CORE).map(async ([file, print]) => shell.put(address(file), await fromBefore(file, print) || await exact(file, print))));
}
/* each large picture for itself: one that is missing stops nothing */
async function keepMore() {
  const assets = await caches.open(ASSETS), waiting = Object.keys(MORE);
  const next = async () => {
    for (let file; (file = waiting.shift());) {
      try { if (!await assets.match(assetKey(file))) await assets.put(assetKey(file), await exact(file, MORE[file])); } catch { /* without internet, without space or without this file; the next start tries again */ }
    }
  };
  await Promise.all([next(), next(), next()]);
}

/* says only what is really there */
async function state() {
  const missing = [];
  for (const file of Object.keys(CORE)) if (!await caches.match(address(file), { cacheName: SHELL })) missing.push(file);
  for (const file of Object.keys(MORE)) if (!await caches.match(assetKey(file), { cacheName: ASSETS })) missing.push(file);
  return { version: VERSION, ready: !missing.length, core: !missing.some(file => CORE[file]), missing: missing.length };
}

self.addEventListener('install', event => event.waitUntil(keepShell()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  // another version may be on its way at this very moment; then its files are left alone and the next one tidies up
  if (!self.registration.installing && !self.registration.waiting) {
    for (const name of await caches.keys()) if (name.startsWith(MINE) && name !== SHELL && name !== ASSETS) await caches.delete(name);
    const assets = await caches.open(ASSETS), current = new Set(Object.keys(ASSET).map(assetKey));
    for (const request of await assets.keys()) if (!current.has(request.url)) await assets.delete(request);
  }
  await self.clients.claim();
})()));

self.addEventListener('message', event => {
  const { type, saver } = event.data || {}, answer = async () => event.ports[0]?.postMessage(await state());
  if (type === 'activate') event.waitUntil(self.skipWaiting());
  if (type === 'state') event.waitUntil(answer());
  if (type === 'prepare') event.waitUntil((async () => {
    if (!(await state()).core) await keepShell().catch(() => {});   // the browser may have thrown the files away
    if (!saver) await keepMore();
    await answer();
  })());
});

const LAST = '<!doctype html><html lang="ka"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>12 მარცვალი</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;background:#130C16;color:#F5EBDD;font:18px/1.7 serif"><p>ინტერნეტთან კავშირი არ არის.</p><p><a href="" style="color:#E8C88F">სცადე ხელახლა</a></p>';
async function page(request, isApp) {
  const kept = isApp && await caches.match(address('index.html'), { cacheName: SHELL });
  if (kept) return kept;   // the same version as its scripts; a newer one comes through a new sw.js
  try { return await fetch(request); }
  catch { return await caches.match(address('offline.html'), { cacheName: SHELL }) || new Response(LAST, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }); }
}
const core = async (file, request) => await caches.match(address(file), { cacheName: SHELL }) || fetch(request);
async function asset(file, event) {
  const kept = await caches.match(assetKey(file), { cacheName: ASSETS });
  if (kept) return kept;
  const response = await fetch(event.request);
  if (response.status === 200 && response.type === 'basic') {
    const copy = response.clone();
    event.waitUntil((async () => {
      const body = await copy.arrayBuffer();
      if (await fingerprint(body) === ASSET[file]) await (await caches.open(ASSETS)).put(assetKey(file), sealed(body, copy, ASSET[file]));
    })().catch(() => {}));
  }
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event, url = new URL(request.url);
  // other sites, other projects of the same address, anything that is sent: none of our business
  if (request.method !== 'GET' || url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname) || request.headers.has('range')) return;
  const file = decodeURI(url.pathname.slice(SCOPE.pathname.length));
  if (request.mode === 'navigate') event.respondWith(page(request, file === '' || file === 'index.html'));
  else if (Object.hasOwn(CORE, file)) event.respondWith(core(file, request));
  else if (Object.hasOwn(ASSET, file)) event.respondWith(asset(file, event));
});
