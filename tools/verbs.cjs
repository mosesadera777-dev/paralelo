// Writes content/verbs.auto.txt: Spanish, French and German tables from open-source verb lists.
// Run once with:  npm i french-verbs french-verbs-lefff german-verbs german-verbs-dict spanish-verbs  &&  node tools/verbs.cjs
const fs = require('fs'), path = require('path');
const fr = require('french-verbs'), frL = require('french-verbs-lefff/dist/conjugations.json');
const de = require('german-verbs'), deL = require('german-verbs-dict/dist/verbs.json');
const es = require('spanish-verbs');
const ids = 'be have go eat speak work know do think become write choose'.split(' ');
const out = [];
const row = (l, id, inf, ...t) => out.push(`${l} ${id} = ${inf} ; ${t.map(x => x.join(',')).join(' ; ')}`);
const P = [0, 1, 2, 3, 4, 5];

out.push("fr persons = je,tu,il / elle,nous,vous,ils / elles");
const frV = ['être', 'avoir', 'aller', 'manger', 'parler', 'travailler', 'savoir', 'faire', 'penser', 'devenir', 'écrire', 'choisir'];
frV.forEach((v, i) => {
  const etre = v === 'aller' || v === 'devenir';
  const f = (t, p) => fr.getConjugation(frL, v, t, p, t === 'PASSE_COMPOSE' ? { aux: etre ? 'ETRE' : 'AVOIR', agreeGender: 'M', agreeNumber: etre && p > 2 ? 'P' : 'S' } : undefined).trim();
  row('fr', ids[i], v, P.map(p => f('PRESENT', p)), P.map(p => f(v === 'être' ? 'IMPARFAIT' : 'PASSE_COMPOSE', p)), P.map(p => f('FUTUR', p)));
});

out.push("de persons = ich,du,er / sie,wir,ihr,sie");
const deV = ['sein', 'haben', 'gehen', 'essen', 'sprechen', 'arbeiten', 'wissen', 'machen', 'denken', 'werden', 'schreiben', 'wählen'];
const S = [[1, 'S'], [2, 'S'], [3, 'S'], [1, 'P'], [2, 'P'], [3, 'P']];
deV.forEach((v, i) => {
  const praet = ['sein', 'haben', 'wissen'].includes(v), aux = ['gehen', 'werden'].includes(v) ? 'SEIN' : 'HABEN';
  const f = (t, [p, n]) => de.getConjugation(deL, v, t, p, n, aux).join(' ').trim().replace(/u[ß](t|$)/, 'uss$1').replace(/^wißt$/, 'wisst'); // today's spelling
  row('de', ids[i], v, S.map(s => f('PRASENS', s)), S.map(s => f(praet ? 'PRATERITUM' : 'PERFEKT', s)), S.map(s => f('FUTUR1', s)));
});

out.push("es persons = yo,tú,él / ella,nosotros,vosotros,ellos / ellas");
const esV = ['estar', 'tener', 'ir', 'comer', 'hablar', 'trabajar', 'saber', 'hacer', 'pensar', 'volver', 'escribir', 'elegir'];
const se = ['me', 'te', 'se', 'nos', 'os', 'se'];
esV.forEach((v, i) => {
  const f = (t, p) => (v === 'volver' ? se[p] + ' ' : '') + es.getConjugation(v, t, p);
  let pres = P.map(p => f('INDICATIVE_PRESENT', p));
  if (v === 'estar') pres = P.map(p => es.getConjugation('ser', 'INDICATIVE_PRESENT', p));
  let past = P.map(p => f('INDICATIVE_PRETERITE', p));
  // the list misses these stem changes (e > ie, e > i)
  if (v === 'pensar') pres = 'pienso piensas piensa pensamos pensáis piensan'.split(' ');
  if (v === 'elegir') { pres = 'elijo eliges elige elegimos elegís eligen'.split(' '); past = 'elegí elegiste eligió elegimos elegisteis eligieron'.split(' '); }
  row('es', ids[i], v === 'estar' ? 'ser / estar' : v === 'volver' ? 'volverse' : v, pres, past, P.map(p => f('INDICATIVE_FUTURE', p)));
});
fs.writeFileSync(path.join(__dirname, '../content/verbs.auto.txt'), out.join('\n') + '\n');
console.log(out.join('\n'));
