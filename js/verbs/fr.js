// French verbs: three groups by rule, then the families that go their own way.
import { set, join, cap, isF } from './common.js';
const w = s => s.split(' ');

// ending of the infinitive → [present, future stem, participle, simple past (a, i, u, in), subjunctive if it has its own]
const FAM = [
  [/^être$/, 'suis es est sommes êtes sont', 'ser', 'été', 'fu', 'sois sois soit soyons soyez soient'],
  [/^(r)?avoir$/, 'ai as a avons avez ont', 'aur', 'eu', 'eu', 'aie aies ait ayons ayez aient'],
  [/^aller$/, 'vais vas va allons allez vont', 'ir', 'allé', 'alla', 'aille ailles aille allions alliez aillent'],
  [/envoyer$/, 'oie oies oie oyons oyez oient', 'err', 'oyé', 'oya', '', 'oyer'],
  [/faire$/, 'fais fais fait faisons faites font', 'fer', 'fait', 'fi', 'fasse fasses fasse fassions fassiez fassent'],
  [/(contre|inter|pré|mé|dé)dire$/, 'dis dis dit disons disez disent', 'dir', 'dit', 'di', '', 'dire'], [/^(re)?dire$/, 'dis dis dit disons dites disent', 'dir', 'dit', 'di', '', 'dire'],
  [/maudire$/, 'dis dis dit dissons dissez dissent', 'dir', 'dit', 'di', '', 'dire'],
  [/(^|é|re|ré)lire$/, 'lis lis lit lisons lisez lisent', 'lir', 'lu', 'lu', '', 'lire'],
  [/écrire$|[^é]crire$/, 'cris cris crit crivons crivez crivent', 'crir', 'crit', 'crivi', '', 'crire'], [/^(sou)?rire$/, 'ris ris rit rions riez rient', 'rir', 'ri', 'ri', '', 'rire'],
  [/confire$/, 'fis fis fit fisons fisez fisent', 'fir', 'fit', 'fi', '', 'fire'],
  [/suffire$/, 'fis fis fit fisons fisez fisent', 'fir', 'fi', 'fi', '', 'fire'], [/^(nui|lui|relui)re$/, 'uis uis uit uisons uisez uisent', 'uir', 'ui', 'uisi', '', 'uire'],
  [/bruire$/, 'bruis bruis bruit bruissons bruissez bruissent', 'bruir', 'brui', 'brui', '', 'bruire'], [/uire$/, 'uis uis uit uisons uisez uisent', 'uir', 'uit', 'uisi', '', 'uire'],
  [/boire$/, 'bois bois boit buvons buvez boivent', 'boir', 'bu', 'bu', '', 'boire'], [/croire$/, 'crois crois croit croyons croyez croient', 'croir', 'cru', 'cru', '', 'croire'],
  [/^croître$/, 'croîs croîs croît croissons croissez croissent', 'croîtr', 'crû', 'crû'], [/croître$/, 'crois crois croît croissons croissez croissent', 'croîtr', 'cru', 'cru', '', 'croître'],
  [/^(re)?naître$/, 'nais nais naît naissons naissez naissent', 'naîtr', 'né', 'naqui', '', 'naître'], [/aître$/, 'ais ais aît aissons aissez aissent', 'aîtr', 'u', 'u', '', 'aître'],
  [/plaire$/, 'plais plais plaît plaisons plaisez plaisent', 'plair', 'plu', 'plu', '', 'plaire'], [/taire$/, 'tais tais tait taisons taisez taisent', 'tair', 'tu', 'tu', '', 'taire'],
  [/traire$/, 'trais trais trait trayons trayez traient', 'trair', 'trait', '', '', 'traire'],
  [/prendre$/, 'prends prends prend prenons prenez prennent', 'prendr', 'pris', 'pri', '', 'prendre'],
  [/([aeo])indre$/, 'ins ins int ignons ignez ignent', 'indr', 'int', 'igni', '', 'indre'], [/(ab|dis)soudre$/, 'sous sous sout solvons solvez solvent', 'soudr', 'sous', 'solu', '', 'soudre'],
  [/résoudre$/, 'sous sous sout solvons solvez solvent', 'soudr', 'solu', 'solu', '', 'soudre'], [/coudre$/, 'couds couds coud cousons cousez cousent', 'coudr', 'cousu', 'cousi', '', 'coudre'],
  [/moudre$/, 'mouds mouds moud moulons moulez moulent', 'moudr', 'moulu', 'moulu', '', 'moudre'], [/mettre$/, 'mets mets met mettons mettez mettent', 'mettr', 'mis', 'mi', '', 'mettre'],
  [/battre$/, 'bats bats bat battons battez battent', 'battr', 'battu', 'batti', '', 'battre'], [/vivre$/, 'vis vis vit vivons vivez vivent', 'vivr', 'vécu', 'vécu', '', 'vivre'],
  [/suivre$/, 'suis suis suit suivons suivez suivent', 'suivr', 'suivi', 'suivi', '', 'suivre'], [/rompre$/, 'romps romps rompt rompons rompez rompent', 'rompr', 'rompu', 'rompi', '', 'rompre'],
  [/vaincre$/, 'vaincs vaincs vainc vainquons vainquez vainquent', 'vaincr', 'vaincu', 'vainqui', '', 'vaincre'],
  [/(in|oc)clure$/, 'clus clus clut cluons cluez cluent', 'clur', 'clus', 'clu', '', 'clure'], [/clure$/, 'clus clus clut cluons cluez cluent', 'clur', 'clu', 'clu', '', 'clure'],
  [/clore$/, 'clos clos clôt closons closez closent', 'clor', 'clos', '', '', 'clore'],
  [/dre$/, 'ds ds d dons dez dent', 'dr', 'du', 'di', '', 'dre'],
  [/prévoir$/, 'vois vois voit voyons voyez voient', 'voir', 'vu', 'vi', '', 'voir'], [/pourvoir$/, 'vois vois voit voyons voyez voient', 'voir', 'vu', 'vu', '', 'voir'],
  [/^(re|entre)?voir$/, 'vois vois voit voyons voyez voient', 'verr', 'vu', 'vi', '', 'voir'], [/cevoir$/, 'çois çois çoit cevons cevez çoivent', 'cevr', 'çu', 'çu', '', 'cevoir'],
  [/^(re)?devoir$/, 'dois dois doit devons devez doivent', 'devr', 'dû', 'du', '', 'devoir'], [/pouvoir$/, 'peux peux peut pouvons pouvez peuvent', 'pourr', 'pu', 'pu', 'puisse puisses puisse puissions puissiez puissent', 'pouvoir'],
  [/mouvoir$/, 'meus meus meut mouvons mouvez meuvent', 'mouvr', 'mu', 'mu', '', 'mouvoir'], [/vouloir$/, 'veux veux veut voulons voulez veulent', 'voudr', 'voulu', 'voulu', 'veuille veuilles veuille voulions vouliez veuillent'],
  [/^savoir$/, 'sais sais sait savons savez savent', 'saur', 'su', 'su', 'sache saches sache sachions sachiez sachent'], [/prévaloir$/, 'vaux vaux vaut valons valez valent', 'vaudr', 'valu', 'valu', '', 'valoir'],
  [/valoir$/, 'vaux vaux vaut valons valez valent', 'vaudr', 'valu', 'valu', 'vaille vailles vaille valions valiez vaillent', 'valoir'],
  [/falloir$/, '- - faut - - -', 'faudr', 'fallu', 'fallu', '- - faille - - -'], [/pleuvoir$/, '- - pleut - - pleuvent', 'pleuvr', 'plu', 'plu', '- - pleuve - - pleuvent'],
  [/(r?as)seoir$/, 'sieds sieds sied seyons seyez seyent', 'siér', 'sis', 'si', '', 'seoir'], [/^r?assoir$/, 'sieds sieds sied seyons seyez seyent', 'siér', 'sis', 'si', '', 'soir'],
  [/^surseoir$/, 'sois sois soit soyons soyez soient', 'seoir', 'sis', 'si', '', 'seoir'], [/^sursoir$/, 'sois sois soit soyons soyez soient', 'soir', 'sis', 'si', '', 'soir'],
  [/^(mes)?seoir$/, '- - sied - - siéent', 'siér', '-', '', '- - siée - - siéent', 'seoir'], [/^(é|dé)?choir$/, 'chois chois choit choyons choyez choient', 'choir', 'chu', 'chu', '', 'choir'],
  [/^gésir$/, 'gis gis gît gisons gisez gisent', '-', '-', '', '', 'gésir'],
  [/mourir$/, 'meurs meurs meurt mourons mourez meurent', 'mourr', 'mort', 'mouru', '', 'mourir'], [/courir$/, 'cours cours court courons courez courent', 'courr', 'couru', 'couru', '', 'courir'],
  [/(^|[^aeiou]|re|de|é|sou|dé|entre|main|contre|sub|inter|par|sur|pro|ob|appar|abs|circon|sou|ad)(v|t)enir$/, 'iens iens ient enons enez iennent', 'iendr', 'enu', 'in', '', 'enir'],
  [/quérir$/, 'quiers quiers quiert quérons quérez quièrent', 'querr', 'quis', 'qui', '', 'quérir'],
  [/(couvr|ouvr|offr|souffr)ir$/, 'e es e ons ez ent', 'ir', '#', 'i', '', 'ir'], [/cueillir$/, 'cueille cueilles cueille cueillons cueillez cueillent', 'cueiller', 'cueilli', 'cueilli', '', 'cueillir'],
  [/(ass|tress|déf)aillir$/, 'aille ailles aille aillons aillez aillent', 'aillir', 'ailli', 'ailli', '', 'aillir'], [/fuir$/, 'fuis fuis fuit fuyons fuyez fuient', 'fuir', 'fui', 'fui', '', 'fuir'],
  [/bouillir$/, 'bous bous bout bouillons bouillez bouillent', 'bouillir', 'bouilli', 'bouilli', '', 'bouillir'], [/vêtir$/, 'vêts vêts vêt vêtons vêtez vêtent', 'vêtir', 'vêtu', 'vêti', '', 'vêtir'],
  [/foutre$/, 'fous fous fout foutons foutez foutent', 'foutr', 'foutu', 'foutu', '', 'foutre'], [/braire$/, 'brais brais brait brayons brayez braient', 'brair', 'brait', '', '', 'braire'], [/circoncire$/, 'cis cis cit cisons cisez cisent', 'cir', 'cis', 'ci', '', 'cire'], [/frire$/, 'fris fris frit - - -', 'frir', 'frit', '', '- - - - - -', 'frire'],
  [/^(entre|s'entre)?haïr$/, 'hais hais hait haïssons haïssez haïssent', 'haïr', 'haï', 'haï', '', 'haïr'],
];
const DORM = set('partir repartir départir sortir ressortir sentir ressentir consentir pressentir mentir démentir dormir endormir rendormir redormir servir resservir desservir repentir');
const DOUBLE_NOT = set('acheter racheter geler congeler dégeler surgeler regeler décongeler modeler remodeler peler celer receler déceler harceler marteler ciseler démanteler écarteler crocheter haleter fureter corseter bégueter congeler embreler recongeler fileter valeter jarreter vergeter videler épinceler émoucheter préacheter encasteler aciseler dénickeler');
const ETRE = set('apparaître réapparaître aller venir revenir devenir redevenir parvenir survenir intervenir provenir advenir arriver partir repartir entrer rentrer rester tomber retomber naître renaître mourir décéder sortir ressortir monter remonter descendre redescendre retourner accourir_ passer');
const H_ASP = /^(hâ|hair|haï|hurl|heurt|hauss|hach|halet|hant|harcel|hasard|hât|henn|hériss|hiss|hoch|hu[em]|harass|harponn|hal[et]|handicap|hisser|hiérarch|hérisser|happ|harnach|huer|hocher|hoqueter|houspill|haïr)/;
const vow = s => /^[aeiouyàâéèêëîïôùûœæ]/i.test(s) && !/^(yo|ou[iï])/.test(s) || /^h/i.test(s) && !H_ASP.test(s);
export const el = (p, s) => /(^|\s)(je|me|te|se|ne|que|de|le|la|[cj]e)$/.test(p) && vow(s) ? p.slice(0, -1) + "'" + s : p + ' ' + s;     // je + ai → j'ai

const PS = {
  a: [w('ai as a âmes âtes èrent'), w('asse asses ât assions assiez assent')], i: [w('is is it îmes îtes irent'), w('isse isses ît issions issiez issent')],
  u: [w('us us ut ûmes ûtes urent'), w('usse usses ût ussions ussiez ussent')], in: [w('ins ins int înmes întes inrent'), w('insse insses înt inssions inssiez inssent')],
};
const IMP = w('ais ais ait ions iez aient'), FUT = w('ai as a ons ez ont'), CON = IMP;

function simple(inf) {
  const T = {}; let pres, fut, part, ps, subj, kind = '', irr = false;
  if (/er$/.test(inf) && inf !== 'aller' && !/envoyer$/.test(inf)) {
    const st = inf.slice(0, -2); let strong = st, f = inf;
    if (/[ou]y$/.test(st) || /ay$/.test(st)) { strong = st.slice(0, -1) + 'i'; f = strong + 'er'; kind = 'yer'; }
    else if (/e(l|t)$/.test(st) && !DOUBLE_NOT.has(inf) && !/(ê|î|û)/.test(st.slice(-3))) { strong = st + st.slice(-1); f = strong + 'er'; kind = 'double'; }
    else if (/e([bcdfgjklmnpqrstvz]|vr)$/.test(st) && !/ief$/.test(st)) { strong = st.replace(/e([^e]+)$/, 'è$1'); f = strong + 'er'; kind = 'grave'; }
    else if (/é([bcdfghjklmnpqrstvxz]+|qu|gu)$/.test(st)) { strong = st.replace(/é([^é]+)$/, 'è$1'); kind = 'acute'; }
    const soft = (s, e) => /^[aâo]/.test(e) ? s.replace(/c$/, 'ç').replace(/([^g])g$/, '$1ge') : s;
    if (/(c|[^g]g)er$/.test(inf)) kind ||= /cer$/.test(inf) ? 'cer' : 'ger';
    pres = w('e es e ons ez ent').map((e, i) => i === 3 || i === 4 ? soft(st, e) + e : strong + e);
    fut = f; part = st + 'é'; T.ps = PS.a[0].map(e => soft(st, e) + e); T.simp = PS.a[1].map(e => soft(st, e) + e);
    T.impf = IMP.map(e => soft(st, e) + e);
  } else {
    const fam = FAM.find(f => f[0].test(inf));
    if (DORM.has(inf)) {
      const st = inf.slice(0, -2), sh = st.slice(0, -1); pres = [sh + 's', sh + 's', sh + 't', st + 'ons', st + 'ez', st + 'ent']; fut = inf; part = st + 'i'; ps = st + 'i'; irr = true; kind = 'partir';
    } else if (fam) {
      const [, p, fu, pa, pst, sb, cut] = fam, pre = cut ? inf.slice(0, -cut.length) : /faire$/.test(inf) ? inf.slice(0, -5) : '';
      pres = w(p).map(x => x === '-' ? '-' : pre + x); fut = pre + fu; part = pa === '#' ? pre.replace(/r$/, '') + 'ert' : pa === '-' ? '-' : pre + pa; ps = pst ? pre + pst : ''; subj = sb ? w(sb).map(x => x === '-' ? '-' : pre + x) : null; irr = true;
      if (/devoir$/.test(inf)) part = pre + 'dû'; if (inf === 'mouvoir') part = 'mû'; if (/cueillir|(ass|tress)aillir/.test(inf)) kind = 'cueillir';
      if (cut === 'enir') kind = 'venir'; else if (cut === 'dre' ) { kind = 're'; irr = false; } else kind ||= 'own';
    } else if (/ir$|ïr$/.test(inf)) {
      const st = inf.slice(0, -1); pres = w('s s t ssons ssez ssent').map(e => st + e); fut = inf; part = st; ps = st; kind = 'finir';
    } else return null;
  }
  const nous = pres[3] === '-' ? inf === 'falloir' ? 'fall' : inf === 'frire' ? 'fris' : /seoir$/.test(inf) ? inf.slice(0, -4) + 'ey' : 'pleuv' : pres[3].replace(/ons$/, '');
  if (inf === 'être') T.impf = IMP.map(e => 'ét' + e);
  T.impf ||= IMP.map(e => nous + e);
  if (pres[3] === '-') T.impf = T.impf.map((f, i) => i === 2 || i === 5 && pres[5] !== '-' ? f : '-');
  T.pres = pres; T.fut = FUT.map(e => fut + e); T.cond = CON.map(e => fut + e);
  if (fut.endsWith('-')) for (const t of ['fut', 'cond']) T[t] = T[t].map(() => '-');
  else if (pres[3] === '-' && inf !== 'frire') for (const t of ['fut', 'cond']) T[t] = T[t].map((f, i) => i === 2 || i === 5 && pres[5] !== '-' ? f : '-');
  if (ps) { const k = /in$/.test(ps) ? 'in' : ps.slice(-1) === 'û' ? 'u' : ps.slice(-1) === 'ï' ? 'i' : ps.slice(-1), b = ps.slice(0, -k.length); T.ps = PS[k][0].map(e => b + e); T.simp = PS[k][1].map(e => b + e);
    if (inf === 'croître') { T.ps = w('crûs crûs crût crûmes crûtes crûrent'); T.simp = w('crûsse crûsses crût crûssions crûssiez crûssent'); }
    if (/haïr$/.test(inf)) { T.ps = w('haïs haïs haït haïmes haïtes haïrent'); T.simp = w('haïsse haïsses haït haïssions haïssiez haïssent'); }
    if (pres[3] === '-') for (const t of ['ps', 'simp']) T[t] = T[t].map((f, i) => i === 2 || i === 5 && pres[5] !== '-' ? f : '-'); }
  if (!subj) { const ils = pres[5].replace(/ent$/, ''); subj = [ils + 'e', ils + 'es', ils + 'e', T.impf[3], T.impf[4], ils + 'ent']; }
  T.subj = subj;
  const tu = /er$/.test(inf) || pres[0].endsWith('e') ? pres[1].replace(/s$/, '') : pres[1];
  T.imp = { 'être': w('sois soyons soyez'), avoir: w('aie ayons ayez'), savoir: w('sache sachons sachez'), vouloir: w('veuille veuillons veuillez') }[inf] || (pres[3] === '-' || inf === 'pouvoir' ? ['-', '-', '-'] : [inf === 'aller' ? 'va' : tu, pres[3], pres[4]]);
  T.part = part; T.ger = { 'être': 'étant', avoir: 'ayant', savoir: 'sachant' }[inf] || (pres[3] === '-' ? nous + 'ant' : pres[3].replace(/ons$/, '') + 'ant');
  T.irr = irr || ['double', 'grave', 'acute', 'yer'].includes(kind); T.why = kind || (/er$/.test(inf) ? 'er' : '');
  return T;
}

const REF = ['me', 'te', 'se', 'nous', 'vous', 'se'], REFEN = ["m'en", "t'en", "s'en", 'nous en', 'vous en', "s'en"], SU = ['je', 'tu', 'il / elle', 'nous', 'vous', 'ils / elles'];
const cache = {};
export function norm(text) {
  const s = text.trim().toLowerCase().replace(/\s+/g, ' ').replace(/’/g, "'");
  return /^(se |s'en |s')?[a-zàâçéèêëîïôûùüœ-]+(er|ir|ïr|re)$/.test(s) ? s : null;
}
const agr = (p, who) => p + ({ [isF(who) ? who : '3f']: /[^s]$/.test(p) || /s$/.test(p) ? 'e' : '', '1p': /s$/.test(p) ? '' : 's', '2p': /s$/.test(p) ? '' : 's', '3p': /s$/.test(p) ? '' : 's' }[who] || '');
const agrT = (p, i) => p + ['(e)', '(e)', '(e)', /s$/.test(p) ? '(es)' : '(e)s', /s$/.test(p) ? '(es)' : '(e)s', /s$/.test(p) ? '(es)' : '(e)s'][i];
// with an object these take avoir: je suis sorti, but j'ai sorti le portefeuille
const BOTH = /^(passer|sortir|monter|descendre|rentrer|retourner)$/, direct = v => !!v && (!!v.p || /^((une?|les?|la|des) |l')/.test(v.c || ''));
export function conj(text, v) {
  const inf = norm(text); if (!inf) return null; const has = BOTH.test(inf) && direct(v), key = inf + (has ? ' +' : ''); if (cache[key]) return cache[key];
  const refl = /^(se |s')/.test(inf), en = /^s'en /.test(inf), b = inf.replace(/^(se |s'en |s')/, ''), s = simple(b); if (!s) return null;      // s'en aller: je m'en vais
  const et = refl || ETRE.has(b) && !has, ax = simple(et ? 'être' : 'avoir'), P = refl ? en ? REFEN : REF : null, r = a => P ? a.map((f, i) => f === '-' ? f : el(P[i], f)) : a;
  const c = t => ax[t].map((h, i) => s.pres[i] === '-' || s.part === '-' ? '-' : (P ? el(P[i], h) : h) + ' ' + (et ? agrT(s.part, i) : s.part)), go = simple('aller'), be = simple('être');
  const inP = i => P ? el(P[i], b) : b, T = {
    pres: r(s.pres), prog: be.pres.map((f, i) => `${f} en train ${el('de', inP(i))}`), pc: c('pres'), impf: r(s.impf), pprog: be.impf.map((f, i) => `${f} en train ${el('de', inP(i))}`), plup: c('impf'), ps: s.ps ? r(s.ps) : null,
    near: go.pres.map((f, i) => `${f} ${inP(i)}`), fut: r(s.fut), futp: c('fut'), cond: r(s.cond), condp: c('cond'), subj: r(s.subj), subp: c('subj'), simp: s.simp ? r(s.simp) : null,
    imp: en ? [`${s.imp[0]}-t'en`, `${s.imp[1]}-nous-en`, `${s.imp[2]}-vous-en`] : refl ? [`${s.imp[0]}-toi`, `${s.imp[1]}-nous`, `${s.imp[2]}-vous`] : s.imp, impn: (en ? ["t'en", 'nous en', 'vous en'] : ['te', 'nous', 'vous']).map((p, i) => s.imp[i] === '-' ? '-' : `${refl ? 'ne ' + el(p, s.imp[i]) : el('ne', s.imp[i])} pas`),
  };
  for (const k in T) if (!T[k]) delete T[k];
  return cache[key] = { inf, base: b, refl: P, et, t: T, parts: [inf, 'en ' + (refl ? el(P[2], s.ger) : s.ger), s.part], raw: s, irr: s.irr, why: s.why };
}

export const passive = ['présent', 'passé', 'futur'];
/** "il me manque": the thing is the subject, the person stands in front */
export const mine = (v, c, id, who) => el({ '1s': 'me', '2s': 'te', '3m': 'lui', '1p': 'nous', '2p': 'vous', '3p': 'leur' }[who], [].concat(c.t[id][2])[0]);
export const rows = ['1s', '2s', '3m', '1p', '2p', '3p'], labels = SU, impRows = ['2s', '1p', '2p'], impLabels = ['tu', 'nous', 'vous'];
export const tenses = [
  ['pres', 'Présent', 'pres', 'ind', 'A1'], ['prog', 'Être en train de', 'cont', 'ind', 'A2'], ['pc', 'Passé composé', 'past', 'ind', 'A2'], ['impf', 'Imparfait', 'impf', 'ind', 'A2'], ['pprog', "J'étais en train de", 'pcont', 'ind', 'B1'],
  ['plup', 'Plus-que-parfait', 'plup', 'ind', 'B1'], ['ps', 'Passé simple', 'story', 'ind', 'C1'], ['near', 'Futur proche', 'near', 'ind', 'A1'], ['fut', 'Futur simple', 'fut', 'ind', 'B1'], ['futp', 'Futur antérieur', 'futp', 'ind', 'B2'],
  ['cond', 'Conditionnel présent', 'cond', 'cond', 'B1'], ['condp', 'Conditionnel passé', 'condp', 'cond', 'B2'], ['subj', 'Subjonctif présent', 'subj', 'subj', 'B1'], ['subp', 'Subjonctif passé', 'subp', 'subj', 'B2'], ['simp', 'Subjonctif imparfait', 'subl', 'subj', 'C2'],
  ['imp', 'Impératif', 'imp', 'imp', 'A2'], ['impn', 'Impératif négatif', 'imp', 'imp', 'A2'], ['pass', 'Passif', 'pass', 'pass', 'B1'],
];
const SUBJ = { '1s': 'je', '2s': 'tu', '3m': 'il', '3f': 'elle', '1p': 'nous', '2p': 'vous', '3p': 'ils' }, IDX = { '1s': 0, '2s': 1, '3m': 2, '3f': 2, '1p': 3, '2p': 4, '3p': 5 };
const tidy = s => s.replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').replace(/\s*([!?])/g, ' $1').trim();
const que = (a, s) => /que$/.test(a) && vow(s) ? a.slice(0, -1) + "'" + s : `${a} ${s}`;

export function say(v, slot, who, mode = 'a', own = '') {
  const c = conj(v.v, v); if (!c) return '';
  if (who === '2u') who = '2p'; const pers = who; if (v.dat) { v = { ...v, su: v.c, c: '' }; who = /^les /.test(v.su) ? '3p' : '3m'; }
  if (v.it || who === '3n') who = '3m';
  const i = IDX[who], neg = mode === 'n', q = mode === 'q', s = c.raw, sub = v.su || SUBJ[who], et = c.et, ax = simple(et ? 'être' : 'avoir'), P = v.dat ? { '1s': 'me', '2s': 'te', '2u': 'vous', '3m': 'lui', '3f': 'lui', '1p': 'nous', '2p': 'vous', '3p': 'leur' }[pers] : c.refl ? c.refl[i] : '';
  let obj = v.c || ''; if (obj[0] === '=') obj = obj.slice(1); else if (neg && c.base !== 'être') obj = obj.replace(/^(une?|des|du|de la|de l') ?(\S)/, (_, a, x) => vow(x) ? "d'" + x : 'de ' + x);
  const wrap = x => tidy(cap(x) + (q ? '?' : '.'));
  // subject + (ne) + pronoun + verb + (pas)
  const cl = (f, after = '', no = 'pas') => { let x = P ? el(P, f) : f; if (neg) x = el('ne', x) + ' ' + no; return join(el(sub, x), after, obj); };
  const comp = (t, adv = '') => cl(ax[t][i], join(neg ? '' : adv, et ? agr(s.part, who) : s.part), neg && adv ? 'pas encore' : 'pas');
  const inf = P ? el(P, c.base) : c.base, be = simple('être'), go = simple('aller');
  const pcl = (f, rest) => { let x = f; if (neg) x = el('ne', f) + ' pas'; return join(el(sub, x), rest, obj); };       // no reflexive pronoun on the first verb
  const Q = x => q ? wrap(que('est-ce que', x)) : wrap(x), time = (t, x) => q ? wrap(join(que('est-ce que', x), t)) : wrap(`${t}, ${x}`);
  const st = v.st, them = who === '1s' || who === '1p'; if (st && own === 'loose' && slot === 'futc') return time('demain à la même heure', cl(s.fut[i])); if (st && own !== 'loose' && (['late', 'plupc', 'futc', 'ever'].includes(slot) || /^(prog|pprog)$/.test(own))) return '';
  if (st && slot === 'cont') return Q(join(cl(s.pres[i]), 'en ce moment')); if (st && slot === 'pcont') return Q(join(cl(s.impf[i]), 'quand le téléphone a sonné'));
  switch (slot) {
    case 'late': return time('ces derniers temps', cl(s.pres[i]));
    case 'ever': return neg ? wrap(cl(ax.pres[i], et ? agr(s.part, who) : s.part, 'jamais')) : Q(join(comp('pres', 'déjà'), q ? '' : 'une fois'));
    case 'plupc': return time('avant que le téléphone sonne', cl(s.impf[i]));
    case 'futc': return time('demain à la même heure', pcl(be.fut[i], 'en train ' + el('de', inf)));
    case 'pres': return Q(cl(s.pres[i]));
    case 'cont': return Q(pcl(be.pres[i], 'en train ' + el('de', inf)));
    case 'pcont': return Q(join(pcl(be.impf[i], 'en train ' + el('de', inf)), 'quand le téléphone a sonné'));
    case 'past': return time('hier', comp('pres'));
    case 'story': return time('ce jour-là', s.ps ? cl(s.ps[i]) : comp('pres'));
    case 'impf': return time('avant', cl(s.impf[i]));
    case 'perf': return Q(comp('pres', 'déjà'));
    case 'plup': return Q(comp('impf', 'déjà'));
    case 'near': return Q(pcl(go.pres[i], inf));
    case 'fut': return time('demain', cl(s.fut[i]));
    case 'futp': return time("d'ici là", comp('fut', 'déjà'));
    case 'cond': return time('dans ce cas', cl(s.cond[i]));
    case 'condp': return time('dans ce cas', comp('cond'));
    case 'subj': return Q(que('il est important que', cl(s.subj[i])));
    case 'subp': return Q(que("c'est bien que", comp('subj')));
    case 'subl': return Q(que('il était important que', cl(s.simp ? s.simp[i] : s.subj[i])));
    case 'subi': return Q(`ce serait bien ${/^il/.test(sub) ? "s'" : 'si '}${cl(s.impf[i])}`);
    case 'subpp': return Q(`ç'aurait été mieux ${/^il/.test(sub) ? "s'" : 'si '}${comp('impf')}`);
    case 'when': return q ? wrap(join(them ? 'est-ce que tu les préviendras quand' : 'est-ce que tu me préviendras quand', cl(s.fut[i]))) : wrap(join(them ? 'préviens-les quand' : 'préviens-moi quand', cl(s.fut[i])));
    case 'rep': return Q(que('on dit que', cl(s.pres[i])));
    case 'pinf': return Q(que('il vaut mieux que', cl(s.subj[i])));
    case 'imp': { if (v.it || v.su || v.dat) return '';
      const k = { '2s': 0, '1p': 1, '2p': 2 }[who] ?? 0; if (s.imp[k] === '-') return '';
      if (q) return tidy(['Tu peux', 'Nous pouvons', 'Vous pouvez'][k] + ' ' + join(c.refl ? el([c.refl[1], c.refl[3], c.refl[4]][k], c.base) : c.base, obj) + (k ? ", s'il vous plaît ?" : ", s'il te plaît ?"));
      return tidy(cap(join(neg ? c.t.impn[k] : c.t.imp[k], obj)) + ' !');
    }
    case 'pass': case 'passp': case 'passf': {
      if (!v.p) return ''; const f = v.p.includes('f'), n = v.p.includes('p') ? 5 : 2, a = slot === 'pass' ? be.pres[n] : slot === 'passf' ? be.fut[n] : simple('avoir').pres[n], x = neg ? el('ne', a) + ' pas' : a, sj = v.s || v.c;
      const rest = join(slot === 'passp' && 'été', s.part + (f ? 'e' : '') + (n > 2 && !/s$/.test(s.part + (f ? 'e' : '')) ? 's' : '')), sen = join(sj, x, rest); return own === 'form' ? join(a, rest) : slot === 'pass' ? Q(sen) : time(slot === 'passf' ? 'demain' : 'hier', sen);
    }
  }
  return '';
}
