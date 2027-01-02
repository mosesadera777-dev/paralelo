// Makes a small copy of the site for a private preview: one script and one data file per language instead of 300 files.
//     node tools/preview.mjs <folder>      (fetches esbuild with npx the first time)
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.resolve(process.argv[2] || ''), at = f => path.join(root, f), to = f => path.join(out, f);
if (!process.argv[2]) { console.error('usage: node tools/preview.mjs <folder>'); process.exit(1); }
for (const d of ['css', 'js', 'data', 'vendor/gsap', 'vendor/fonts']) fs.mkdirSync(to(d), { recursive: true });
for (const f of ['icon.svg', 'css/app.css', 'vendor/fonts/noto-sans-phonetic.woff2', 'vendor/fonts/OFL.txt', ...fs.readdirSync(at('vendor/gsap')).filter(f => f.endsWith('.js')).map(f => 'vendor/gsap/' + f)]) fs.copyFileSync(at(f), to(f));
execFileSync('npx', ['--yes', 'esbuild@0.25.0', at('js/app.js'), '--bundle', '--format=iife', '--minify-whitespace', '--minify-syntax', '--target=es2022', '--log-level=warning', '--outfile=' + to('js/app.js')], { stdio: 'inherit' });

const packs = {};                                                              // en/A1.json -> pack-en.json {"en/A1": ...}
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
for (const f of walk(at('data')).filter(f => f.endsWith('.json'))) { const k = path.relative(at('data'), f).replaceAll(path.sep, '/').slice(0, -5), m = /^(\w\w)\//.exec(k) || /^verbs\/(?:about-)?(\w\w)$/.exec(k); (packs[m?.[1] || 'all'] ||= {})[k] = JSON.parse(fs.readFileSync(f)); }
for (const p in packs) fs.writeFileSync(to(`data/pack-${p}.json`), JSON.stringify(packs[p]));
const door = `<script>(() => { const real = window.fetch.bind(window), packs = {}, one = p => packs[p] ||= real('data/pack-' + p + '.json').then(r => r.json()).catch(e => { delete packs[p]; throw e; });
window.fetch = (u, o) => { const k = /^data\\/(.+)\\.json$/.exec(u)?.[1]; if (!k) return real(u, o); const p = (/^(\\w\\w)\\//.exec(k) || /^verbs\\/(?:about-)?(\\w\\w)$/.exec(k))?.[1] || 'all'; return one(p).then(d => k in d ? new Response(JSON.stringify(d[k])) : new Response('', { status: 404 })); }; })();</script>`;
fs.writeFileSync(to('index.html'), fs.readFileSync(at('index.html'), 'utf8').replace('<script src="js/app.js" type="module"></script>', door + '\n<script src="js/app.js" defer></script>'));
const files = walk(out); console.log(files.length, 'files,', (files.reduce((n, f) => n + fs.statSync(f).size, 0) / 1e6).toFixed(1), 'MB in', out);
