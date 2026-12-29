// Adds to data/verbs/*.json what the hub's list needs at once: the name of every verb, its Latin letters and its groups. Run by verbs.py.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), H = await import(path.join(root, 'js/verbs/index.js')), { latin } = await import(path.join(root, 'js/roman.js'));
const L = ['en', 'ru', 'es', 'fr', 'de', 'zh', 'ar', 'pt'], file = l => path.join(root, 'data/verbs', l + '.json'), J = l => JSON.parse(fs.readFileSync(file(l)));
const meta = J('meta'); let bad = 0;
for (const l of L) {
  const list = J(l); H.put(l, await import(path.join(root, 'js/verbs', l + '.js')), list, meta);
  list.forEach((c, i) => {
    const f = H.conj(l, c), n = H.name(l, c), k = H.kindsOf(l, i); if (!f || !n) { console.log('no forms:', l, meta[i][0], c.v); bad++; return; }
    c.n = n; c.k = k; if (l === 'ru') c.nr = latin(n); if (l === 'zh') c.nr = c.vr.replace(/\|/g, ' '); if (l === 'ar') { c.nr = f.infr; c.np = f.t.pres[3]; }
  });
  fs.writeFileSync(file(l), JSON.stringify(list));
}
process.exitCode = bad ? 1 : 0;
