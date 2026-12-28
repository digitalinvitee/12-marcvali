/* A small Supabase on this computer, made of the real parts (Postgres, Auth, PostgREST), and the website beside it.
     node tests/stack.mjs            starts everything and stays; the site is http://localhost:4127/12-marcvali/
   Needs Docker. Nothing here ever talks to a real project. Letters are not sent: GET /mail?to=<address> shows the last one. */
import { createServer, request as httpRequest } from 'node:http';
import { createServer as tcp } from 'node:net';
import { createHmac } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), PORT = 4127, SECRET = 'a-secret-only-for-tests-a-secret-only-for-tests';
export const KEY = 'sb_publishable_test';
const IMAGES = { db: 'supabase/postgres:17.6.1.005', auth: 'supabase/gotrue:v2.180.0', rest: 'postgrest/postgrest:v13.0.7' };
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
const wait = ms => new Promise(r => setTimeout(r, ms));
export const sql = (text, role = 'postgres') => execFileSync('docker', ['exec', '-i', '-e', 'PGPASSWORD=postgres', 'mv-db', 'psql', '-h', '127.0.0.1', '-U', role, '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qAtX'], { input: text, encoding: 'utf8' }).trim();
const b64 = v => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
export const jwt = claims => { const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ exp: 4e9, ...claims })}`; return `${body}.${createHmac('sha256', SECRET).update(body).digest('base64url')}`; };

async function until(what, test, seconds = 60) {
  for (let i = 0; i < seconds * 4; i++) { try { if (await test()) return; } catch { /* not yet */ } await wait(250); }
  throw new Error('did not start: ' + what);
}

/* ---------- the letters ---------- */
const letters = new Map();
const decode = (text, how) => how === 'quoted-printable' ? Buffer.from(text.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))), 'latin1').toString('utf8') : how === 'base64' ? Buffer.from(text, 'base64').toString('utf8') : text;
const mail = tcp(socket => {
  let to = '', data = null, buffer = '';
  const say = line => socket.write(line + '\r\n');
  say('220 test');
  socket.on('error', () => {});
  socket.on('data', chunk => {
    buffer += chunk.toString('latin1');
    for (let at; (at = buffer.indexOf('\r\n')) >= 0;) {
      const line = buffer.slice(0, at); buffer = buffer.slice(at + 2);
      if (data !== null) {
        if (line !== '.') { data += line + '\r\n'; continue; }
        const how = /Content-Transfer-Encoding: (\S+)/i.exec(data)?.[1].toLowerCase(), body = decode(data.slice(data.indexOf('\r\n\r\n') + 4), how);
        letters.set(to, { at: Date.now(), body, code: /(?:>|\s)(\d{6})(?:<|\s)/.exec(body)?.[1] || '', count: (letters.get(to)?.count || 0) + 1 });
        data = null; say('250 ok'); continue;
      }
      const word = line.slice(0, 4).toUpperCase();
      if (word === 'EHLO') { say('250 test'); }
      else if (word === 'RCPT') { to = /<([^>]+)>/.exec(line)[1].toLowerCase(); say('250 ok'); }
      else if (word === 'DATA') { data = ''; say('354 go'); }
      else if (word === 'QUIT') { say('221 bye'); socket.end(); }
      else say('250 ok');
    }
  });
});

/* ---------- the website and the gateway ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.m4a': 'audio/mp4' };
export const world = { root: ROOT, api: true, slow: 0, requests: [] };   // tests change these: another folder, no connection, a slow one
export const testConfig = async root => (await readFile(join(root, 'js/config.js'), 'utf8')) + `
CONFIG.supabase = { url: location.origin + '/api', key: '${KEY}' };
if (!${process.env.PLACEHOLDERS ? 'true' : 'false'}) Object.assign(CONFIG.bank, { holder: 'TEST HOLDER', accounts: [{ bank: { ka: 'საქართველოს ბანკი', en: 'Bank of Georgia' }, iban: 'GE00TEST0000000000000001' }, { bank: { ka: 'თიბისი ბანკი', en: 'TBC Bank' }, iban: 'GE00TEST0000000000000002' }] });
if (!${process.env.PLACEHOLDERS ? 'true' : 'false'}) Object.assign(CONFIG.contact, { instagram: 'https://www.instagram.com/example/', whatsapp: '995500000000', email: 'support@example.com' });
`;
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/mail') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(letters.get((url.searchParams.get('to') || '').toLowerCase()) || null)); return; }
  if (url.pathname === '/otp.html') { res.end(await readFile(join(ROOT, 'docs/email/otp.html'))); return; }
  const api = /^\/api\/(auth|rest)\/v1(\/.*)$/.exec(url.pathname);
  if (api) {
    world.requests.push(req.method + ' ' + url.pathname);
    if (!world.api) { req.socket.destroy(); return; }
    if (world.slow) await wait(world.slow);
    const headers = { ...req.headers, 'cf-connecting-ip': req.headers['x-test-ip'] || '10.0.0.1' };
    if (headers.authorization === 'Bearer ' + KEY) delete headers.authorization;   // the gateway of Supabase does the same with the public key
    const up = httpRequest({ host: '127.0.0.1', port: api[1] === 'auth' ? 9999 : 3000, path: api[2] + url.search, method: req.method, headers }, down => { res.writeHead(down.statusCode, down.headers); down.pipe(res); });
    up.on('error', () => { res.writeHead(502); res.end(); });
    req.pipe(up); return;
  }
  if (!url.pathname.startsWith('/12-marcvali/')) { res.writeHead(404); res.end(); return; }
  const file = normalize(decodeURIComponent(url.pathname.slice(13))) === '.' || url.pathname.endsWith('/') ? 'index.html' : normalize(decodeURIComponent(url.pathname.slice(13)));
  try {
    const body = file === 'js/config.js' ? await testConfig(world.root) : await readFile(join(world.root, file));
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'max-age=0' }); res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});

/* REUSE=1: tests/run.mjs has already started everything */
export async function up() {
  if (process.env.REUSE) return;
  for (const name of ['mv-rest', 'mv-auth', 'mv-db']) { try { docker('rm', '-f', name); } catch { /* was not there */ } }
  await new Promise(r => mail.listen(2500, r));
  await new Promise(r => server.listen(PORT, r));
  docker('run', '-d', '--name', 'mv-db', '--network', 'host', '-e', 'POSTGRES_PASSWORD=postgres', '-e', 'JWT_SECRET=' + SECRET, IMAGES.db);
  await until('database', () => sql('select 1', 'supabase_admin') === '1' && /ready to accept[\s\S]*ready to accept/.test(execFileSync('sh', ['-c', 'docker logs mv-db 2>&1'], { encoding: 'utf8' })));
  sql(`alter role supabase_auth_admin with password 'postgres'; alter role authenticator with password 'postgres'; alter role postgres with password 'postgres';`, 'supabase_admin');
  docker('run', '-d', '--name', 'mv-auth', '--network', 'host', ...Object.entries({
    API_EXTERNAL_URL: `http://localhost:${PORT}/api/auth/v1`, GOTRUE_API_HOST: '0.0.0.0', GOTRUE_API_PORT: '9999', GOTRUE_DB_DRIVER: 'postgres', GOTRUE_DB_DATABASE_URL: 'postgres://supabase_auth_admin:postgres@127.0.0.1:5432/postgres',
    GOTRUE_SITE_URL: `http://localhost:${PORT}/12-marcvali/`, GOTRUE_JWT_SECRET: SECRET, GOTRUE_JWT_EXP: process.env.JWT_EXP || '3600', GOTRUE_JWT_AUD: 'authenticated', GOTRUE_JWT_DEFAULT_GROUP_NAME: 'authenticated', GOTRUE_JWT_ADMIN_ROLES: 'service_role',
    GOTRUE_EXTERNAL_EMAIL_ENABLED: 'true', GOTRUE_MAILER_AUTOCONFIRM: 'false', GOTRUE_MAILER_OTP_LENGTH: '6', GOTRUE_MAILER_OTP_EXP: '600', GOTRUE_SMTP_HOST: '127.0.0.1', GOTRUE_SMTP_PORT: '2500', GOTRUE_SMTP_ADMIN_EMAIL: 'test@example.com', GOTRUE_SMTP_SENDER_NAME: '12 Grapes', GOTRUE_SMTP_MAX_FREQUENCY: '1s',
    GOTRUE_MAILER_TEMPLATES_CONFIRMATION: `http://localhost:${PORT}/otp.html`, GOTRUE_MAILER_TEMPLATES_MAGIC_LINK: `http://localhost:${PORT}/otp.html`, GOTRUE_RATE_LIMIT_EMAIL_SENT: '10000', GOTRUE_DISABLE_SIGNUP: 'false'
  }).flatMap(([k, v]) => ['-e', `${k}=${v}`]), IMAGES.auth);
  await until('auth', async () => (await fetch('http://127.0.0.1:9999/health')).ok);
  sql(await readFile(join(ROOT, 'docs/DATABASE_SETUP.sql'), 'utf8'));   // as the role the SQL Editor uses
  docker('run', '-d', '--name', 'mv-rest', '--network', 'host', ...Object.entries({ PGRST_DB_URI: 'postgres://authenticator:postgres@127.0.0.1:5432/postgres', PGRST_DB_SCHEMAS: 'public', PGRST_DB_EXTRA_SEARCH_PATH: 'public,extensions', PGRST_DB_ANON_ROLE: 'anon', PGRST_JWT_SECRET: SECRET, PGRST_SERVER_PORT: '3000' }).flatMap(([k, v]) => ['-e', `${k}=${v}`]), IMAGES.rest);
  await until('rest', async () => (await fetch('http://127.0.0.1:3000/')).ok);
}
export function down() { if (process.env.REUSE) return; server.close(); server.closeAllConnections(); mail.close(); for (const name of ['mv-rest', 'mv-auth', 'mv-db']) try { docker('rm', '-f', name); } catch { /* gone */ } }

if (process.argv[1] === fileURLToPath(import.meta.url)) { await up(); console.log(`http://localhost:${PORT}/12-marcvali/`); }
