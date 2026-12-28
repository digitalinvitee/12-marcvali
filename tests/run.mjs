/* All tests, in about a minute:   node tests/run.mjs          only some: node tests/run.mjs access pwa
   Starts the small Supabase of tests/stack.mjs once, then runs the files side by side. Needs Docker and Playwright with Chromium. */
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { up, down } from './stack.mjs';
const here = f => fileURLToPath(new URL(f, import.meta.url)), only = process.argv.slice(2);
const run = files => Promise.all(files.filter(f => !only.length || only.includes(f)).map(f => new Promise(done => {
  let out = ''; const child = spawn(process.execPath, ['--test', '--test-reporter=spec', here(f + '.test.mjs')], { env: { ...process.env, REUSE: '1' } });
  child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { out += d; });
  child.on('close', code => { console.log(`\n===== ${f}: ${code ? 'FAILED' : 'passed'}\n${out}`); done(code); });
})));
for (const tool of ['../tools/check.js', '../tools/pwa.js']) execFileSync(process.execPath, [here(tool), ...(tool.includes('pwa') ? ['--check'] : [])], { stdio: 'inherit' });
await up();
const codes = [...await run(['api']), ...await run(['access', 'saving', 'owner', 'layout', 'pwa'])];   // the first one counts orders and codes, so it is alone
down();
process.exit(codes.some(Boolean) ? 1 : 0);
