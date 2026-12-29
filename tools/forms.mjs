// Every form of every listed verb, for the word linking in gloss.py: tools/.cache/forms.<lang>.json = { "sorted words": ["verb tense who", ...] }
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const root = new URL('../', import.meta.url).pathname, extra = existsSync(root + 'tools/.cache/verbs-extra.json') ? JSON.parse(readFileSync(root + 'tools/.cache/verbs-extra.json', 'utf8')) : {};
const clean = s => s.toLowerCase().replace(/[’]/g, "'").replace(/[\u0301\u200b¡!?¿.,]/g, '').normalize('NFC');
for (const l of process.argv.slice(2).length ? process.argv.slice(2) : ['en', 'ru', 'es', 'fr', 'de', 'pt', 'ar']) {
  const E = await import(`${root}js/verbs/${l}.js`), list = JSON.parse(readFileSync(`${root}data/verbs/${l}.json`, 'utf8')).map((c, i) => [i, c.v]).concat((extra[l] || []).map(v => ['=' + v, v])), out = {};
  const put = (form, i, tense, who) => { for (const g of form.split(/\s*[/,;]\s*/)) { const w = clean(g).replace(/(^| )(j|m|t|s|l|d|n|qu)'/g, "$1$2' ").split(/\s+/).filter(x => x && x !== '-'); if (!w.length) continue; const k = w.sort().join(' '); (out[k] ||= new Set()).add(`${i} ${tense} ${who}`); } };
  for (const [i, v] of list) {
    let c; try { c = E.conj(v); } catch { continue; } if (!c?.t) continue;
    for (const [id] of E.tenses) { const f = c.t[id]; if (!f) continue; const ids = E.rowsOf ? E.rowsOf(id)[0] : /^impn?$/.test(id) ? E.impRows : E.rows; f.forEach((x, n) => { for (const y of [].concat(x)) y && put(String(y), i, id, ids[n] || n); }); }
    for (const x of [].concat(c.inf || [])) put(x, i, 'inf', ''); 
    for (const [k, x] of Object.entries(c.parts || {})) for (const y of [].concat(x)) typeof y === 'string' && put(y, i, 'part', k);
  }
  writeFileSync(`${root}tools/.cache/forms.${l}.json`, JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v]]))));
  console.log(l, Object.keys(out).length, 'forms');
}
