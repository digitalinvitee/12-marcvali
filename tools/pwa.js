/* Writes the list of files with their fingerprints into sw.js. Needed after every change of a file except js/config.js:
     node tools/pwa.js            writes
     node tools/pwa.js --check    only tells whether sw.js is up to date
   .github/workflows/pages.yml does it by itself when the site is published through GitHub Actions. */
const fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const root = path.join(__dirname, '..'), at = f => path.join(root, f), list = (dir, want) => (fs.existsSync(at(dir)) ? fs.readdirSync(at(dir)).filter(f => want.test(f)).sort().map(f => `${dir}/${f}`) : []);

/* never kept: the settings of the owner (asked from the network first) and the admin panel */
const never = /^(js\/config\.js|js\/admin\.js|js\/strings-admin\.js|css\/admin\.css)$/;
const art = list('art', /\.webp$/), small = /^art\/(grain|grapes(-gold)?|seal(-gleam)?|vine-(back|front))\.webp$/;
const CORE = ['index.html', 'offline.html', 'manifest.webmanifest', ...list('css', /\.css$/), ...list('js', /\.js$/), ...list('js/vendor', /\.js$/), ...art.filter(f => small.test(f)),
  'assets/icons/ready.js', 'assets/pwa/apple-touch-icon.png', 'assets/pwa/favicon-32.png', 'assets/pwa/icon-192.png', ...list('fonts', /\.(ttf|woff2)$/)].filter(f => !never.test(f));
const MORE = [...art.filter(f => !small.test(f)), ...['assets/icons', 'assets/pictures', 'assets/lentils'].flatMap(dir => list(dir, /\.(webp|png|svg)$/))];
const LATER = list('audio', /\.m4a$/);

const print = f => createHash('sha256').update(fs.readFileSync(at(f))).digest('hex').slice(0, 12);
const table = (name, files) => `const ${name} = {\n${files.map(f => `  '${f}': '${print(f)}'`).join(',\n')}\n};`;
const tables = [table('CORE', CORE), table('MORE', MORE), table('LATER', LATER)].join('\n');
const sw = fs.readFileSync(at('sw.js'), 'utf8'), [before, , after] = sw.split(/(?<=\/\* files: begin \*\/\n)([\s\S]*)(?=\/\* files: end \*\/)/);
const version = createHash('sha256').update(tables + before + after).digest('hex').slice(0, 8);
const next = `${before}const VERSION = '${version}';\n${tables}\n${after}`;

/* everything the page asks for has to be in the lists */
const known = new Set([...CORE, ...MORE, ...LATER]), page = fs.readFileSync(at('index.html'), 'utf8');
const asked = [...page.matchAll(/(?:src|href)="([^"#:]+\.\w+)"/g)].map(m => m[1]).filter(f => !known.has(f) && f !== 'js/config.js' && f !== 'assets/pwa/favicon-16.png');
if (asked.length) { console.error('not in the lists: ' + asked.join(', ')); process.exit(1); }
if (process.argv.includes('--check')) { if (next !== sw) { console.error('sw.js is not up to date: node tools/pwa.js'); process.exit(1); } console.log('sw.js is up to date, version ' + version); }
else { fs.writeFileSync(at('sw.js'), next); console.log(`version ${version}: ${CORE.length} + ${MORE.length} + ${LATER.length} files`); }
