/* Quick checks without a browser:   node tools/check.js
   both languages have the same keys, every T.… in the code exists, every script parses, no secret and no activation code is in the files. */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const problems = [];
global.window = global; global.document = { documentElement: { lang: 'ka' } };
for (const f of ['js/config.js', 'js/strings.js', 'js/strings-en.js', 'js/strings-admin.js']) (0, eval)(read(f));
function same(a, b, at) {
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) { problems.push(`different kind: ${at}`); return; }
  if (Array.isArray(a) && !/lead|title|done|once|lost|greeting|ask|wallLines|kept|whole/.test(at) && a.length !== b.length) problems.push(`different length: ${at}`);
  if (a && typeof a === 'object' && !Array.isArray(a)) for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (!(k in a) || !(k in b)) { problems.push(`only in one language: ${at}.${k}`); continue; } same(a[k], b[k], at + '.' + k); }
}
same(COPY.ka, COPY.en, 'T');
same(ADMIN.ka, ADMIN.en, 'ADMIN');

const files = fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f).concat('sw.js');
for (const f of files) {
  const code = read(f);
  try { execFileSync(process.execPath, ['--check', path.join(root, f)], { stdio: 'pipe' }); } catch (e) { problems.push(`${f}: ${String(e.stderr).split('\n').slice(0, 5).join(' ')}`); }
  if (/strings|sw.js/.test(f)) continue;
  if (f === 'js/admin.js') { admin(code, f); continue; }
  const short = Object.fromEntries([...code.matchAll(/\b([A-Z])\s*=\s*T\.(\w+)\b(?!\.)/g)].map(m => [m[1], m[2]]));
  for (const m of code.matchAll(/(?<![\w.$])T((?:\.\w+)+)/g)) look(m[1].slice(1).split('.'), f);
  for (const [letter, key] of Object.entries(short)) for (const m of code.matchAll(new RegExp(`(?<![\\w.$'"/])${letter}((?:\\.\\w+)+)`, 'g'))) look([key, ...m[1].slice(1).split('.')], f);
  if (f !== 'js/config.js') code.split('\n').forEach((line, i) => { if (/[\u10A0-\u10FF]/.test(line.replace(/\/\*.*?\*\/|\/\/ .*/g, ''))) problems.push(`${f}:${i + 1}: Georgian text outside js/strings.js`); });
}
/* the admin panel has its own words: W.… and the V.… of each room */
function admin(code, f) { for (const m of code.matchAll(/(?<![\w.$])W((?:\.\w+)+)/g)) { let v = ADMIN.ka; for (const k of m[1].slice(1).split('.')) { if (v == null || typeof v !== 'object') break; if (!(k in v)) { problems.push(`${f}: W${m[1]} does not exist`); break; } v = v[k]; } } }
function look(keys, f) { let v = COPY.ka; for (const k of keys) { if (v == null || typeof v !== 'object' || Array.isArray(v) || typeof v === 'function') return; if (!(k in v)) { problems.push(`${f}: T.${keys.join('.')} does not exist`); return; } v = v[k]; } }

const tracked = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n').filter(f => /\.(js|mjs|html|md|sql|json|csv|txt|yml|webmanifest)$/.test(f) && fs.existsSync(path.join(root, f)));
for (const f of tracked) {
  const text = read(f);
  if (/sb_secret_[A-Za-z0-9]{8}|"?service_role"?\s*[:=]\s*['"]?ey|-----BEGIN [A-Z ]*PRIVATE KEY|\bSG\.[\w-]{20}|\bre_[A-Za-z0-9]{20}/.test(text)) problems.push(`${f}: looks like a secret key`);
  for (const jwt of text.matchAll(/eyJ[\w-]+\.(eyJ[\w-]+)\.[\w-]+/g)) { try { if (JSON.parse(Buffer.from(jwt[1], 'base64url')).role === 'service_role') problems.push(`${f}: the service_role key`); } catch { /* not a key */ } }
  if (!/^tests\//.test(f) && /GRAPE(-(?!XXXX)[0-9A-HJKMNP-TV-Z]{4}){4}/.test(text)) problems.push(`${f}: an activation code`);
}
if (fs.existsSync(path.join(root, 'js/vendor/supabase.js')) === false) problems.push('js/vendor/supabase.js is missing');
console.log(problems.length ? problems.join('\n') : 'ok'); process.exit(problems.length ? 1 : 0);
