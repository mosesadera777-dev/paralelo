// Portuguese verbs as they are used in Brazil: rules first, then the verbs that leave them.
import { set, join, cap, tidy } from './common.js';
const w = s => s.split(' ');

const UO = set('subir fugir sumir consumir cuspir sacudir acudir bulir entupir escapulir desentupir');
const II = set('agredir progredir prevenir transgredir regredir denegrir cerzir desprevenir');
const IAR = set('mediar ansiar remediar incendiar odiar intermediar');
const ACC = set('proibir reunir coibir saudar enraizar arruinar ajuizar faiscar europeizar enviuvar viuvar judaizar abaular embaular desembaular esmiuçar amiudar ajesuitar enciumar ciumar aunar ateizar hebraizar rejuizar_ desenraizar homogeneizar arcaizar desajuizar plebeizar esmiudar desmiudar gauchar embaucar balaustrar abalaustrar ressaudar');
const DEFE = set('abolir demolir colorir banir extorquir descolorir');          // forms before -o and -a don't exist: "eu abolo"
const EDIR = set('pedir medir despedir impedir expedir desimpedir desmedir remedir reexpedir repedir');
const PART = { escrever: 'escrito', screver: 'scrito', abrir: 'aberto', cobrir: 'coberto', ganhar: 'ganho', gastar: 'gasto', pagar: 'pago' };

// present; imperfect; past; subjunctive; future stem; participle   ("" = by rule)
const X = {
  ser: ['sou és é somos são', 'era eras era éramos eram', 'fui foste foi fomos foram', 'seja sejas seja sejamos sejam', '', 'sido'],
  estar: ['estou estás está estamos estão', '', 'estive estiveste esteve estivemos estiveram', 'esteja estejas esteja estejamos estejam'],
  ter: ['tenho tens tem temos têm', 'tinha tinhas tinha tínhamos tinham', 'tive tiveste teve tivemos tiveram', 'tenha tenhas tenha tenhamos tenham'],
  haver: ['hei hás há havemos hão', '', 'houve houveste houve houvemos houveram', 'haja hajas haja hajamos hajam'],
  ir: ['vou vais vai vamos vão', 'ia ias ia íamos iam', 'fui foste foi fomos foram', 'vá vás vá vamos vão', '', 'ido'],
  vir: ['venho vens vem vimos vêm', 'vinha vinhas vinha vínhamos vinham', 'vim vieste veio viemos vieram', 'venha venhas venha venhamos venham', '', 'vindo'],
  ver: ['vejo vês vê vemos veem', 'via vias via víamos viam', 'vi viste viu vimos viram', 'veja vejas veja vejamos vejam', '', 'visto'],
  fazer: ['faço fazes faz fazemos fazem', '', 'fiz fizeste fez fizemos fizeram', 'faça faças faça façamos façam', 'far', 'feito'],
  dizer: ['digo dizes diz dizemos dizem', '', 'disse disseste disse dissemos disseram', 'diga digas diga digamos digam', 'dir', 'dito'],
  trazer: ['trago trazes traz trazemos trazem', '', 'trouxe trouxeste trouxe trouxemos trouxeram', 'traga tragas traga tragamos tragam', 'trar'],
  poder: ['posso podes pode podemos podem', '', 'pude pudeste pôde pudemos puderam', 'possa possas possa possamos possam'],
  por: ['ponho pões põe pomos põem', 'punha punhas punha púnhamos punham', 'pus puseste pôs pusemos puseram', 'ponha ponhas ponha ponhamos ponham', 'por', 'posto'],
  querer: ['quero queres quer queremos querem', '', 'quis quiseste quis quisemos quiseram', 'queira queiras queira queiramos queiram'],
  requerer: ['requeiro requeres requer requeremos requerem', '', '', 'requeira requeiras requeira requeiramos requeiram'],
  saber: ['sei sabes sabe sabemos sabem', '', 'soube soubeste soube soubemos souberam', 'saiba saibas saiba saibamos saibam'],
  caber: ['caibo cabes cabe cabemos cabem', '', 'coube coubeste coube coubemos couberam', 'caiba caibas caiba caibamos caibam'],
  dar: ['dou dás dá damos dão', '', 'dei deste deu demos deram', 'dê dês dê demos deem'],
  crer: ['creio crês crê cremos creem', '', '', 'creia creias creia creiamos creiam'], ler: ['leio lês lê lemos leem', '', '', 'leia leias leia leiamos leiam'],
  prover: ['provejo provês provê provemos proveem', '', '', 'proveja provejas proveja provejamos provejam'],
  ouvir: ['ouço ouves ouve ouvimos ouvem', '', '', 'ouça ouças ouça ouçamos ouçam'], perder: ['perco perdes perde perdemos perdem', '', '', 'perca percas perca percamos percam'],
  valer: ['valho vales vale valemos valem', '', '', 'valha valhas valha valhamos valham'], rir: ['rio ris ri rimos riem', '', '', 'ria rias ria riamos riam'],
  polir: ['pulo pules pule polimos pulem', '', '', 'pula pulas pula pulamos pulam'], sortir: ['surto surtes surte sortimos surtem', '', '', 'surta surtas surta surtamos surtam'],
  arguir: ['arguo arguis argui arguimos arguem', '', 'argui arguiste arguiu arguimos arguiram', 'argua arguas argua arguamos arguam'], reaver: ['- - - reavemos -', '', 'reouve reouveste reouve reouvemos reouveram', '- - - - -'],
  parir: ['pairo pares pare parimos parem', '', '', 'paira pairas paira pairamos pairam'],
  aguar: ['águo águas água aguamos águam', '', '', 'águe águes águe aguemos águem'], jazer: ['jazo jazes jaz jazemos jazem'], comprazer: ['comprazo comprazes compraz comprazemos comprazem'], aprazer: ['aprazo aprazes apraz aprazemos aprazem'],
};
const COMP = [['ter', /^(con|man|ob|de|re|entre|abs|a|sus)ter$/], ['vir', /^(con|inter|pro|sobre|ad|de|des|a|contra|desa|descon|recon|ob|re)vir$/], ['ver', /^(re|pre|ante|entre|circun|tele)ver$/], ['querer', /^(des|mal|bem)querer$/], ['saber', /^(res|des)saber$/], ['caber', /^descaber$/], ['estar', /^sobre?estar$/], ['prover', /^desprover$/], ['arguir', /^redarguir$/], ['polir', /^(re|des)polir$/], ['fazer', /fazer$/], ['dizer', /dizer$/], ['por', /por$/], ['crer', /^(des)crer$/], ['ler', /^(re|tres)ler$/], ['ouvir', /ouvir$/], ['valer', /^(equi|pre|des)valer$/], ['rir', /^sorrir$/], ['trazer', /^(re)trazer$/], ['querer', /^(bem|mal)querer$/]];

// with ser and estar many verbs use a second, short participle: foi aceito, está aceso
const SHORT = { aceitar: 'aceito', acender: 'aceso', entregar: 'entregue', eleger: 'eleito', expulsar: 'expulso', imprimir: 'impresso', prender: 'preso', soltar: 'solto', salvar: 'salvo', suspender: 'suspenso', matar: 'morto', limpar: 'limpo', expressar: 'expresso', extinguir: 'extinto', reeleger: 'reeleito', morrer: 'morto' };
const PRES = { a: w('o as a amos am'), e: w('o es e emos em'), i: w('o es e imos em') }, SUBJ = { a: w('e es e emos em'), e: w('a as a amos am'), i: w('a as a amos am') };
const IMPF = { a: w('ava avas ava ávamos avam'), e: w('ia ias ia íamos iam'), i: w('ia ias ia íamos iam') }, PRET = { a: w('ei aste ou amos aram'), e: w('i este eu emos eram'), i: w('i iste iu imos iram') };
const glue = (s, e, cl) => (cl === 'a' ? /^[eéê]/.test(e) ? s.replace(/c$/, 'qu').replace(/g$/, 'gu').replace(/ç$/, 'c') : s : /^[aoâá]/.test(e) ? s.replace(/gu$|g$/, x => x === 'gu' ? 'g' : 'j').replace(/c$/, 'ç').replace(/([^aeiou]|^)qu$/, '$1c') : s) + e;

function simple(inf0) {
  const inf = inf0 === 'pôr' ? 'por' : inf0, m = inf.match(/^(.*?)([aeio])r$/); if (!m) return null;
  const co = X[inf] ? [inf] : COMP.find(c => c[1].test(inf)); let p = co && !X[inf] ? inf.slice(0, -co[0].length) : '', x = co ? X[co[0]] : null;
  if (m[2] === 'o' && !x) return null;
  const cl = m[2] === 'o' ? 'e' : m[2], st = m[1], T = {}; let why = x ? 'own' : '';
  const own = k => x?.[k] ? w(x[k]).map(f => p + f) : null, last = (s, a, b) => { const k = s.lastIndexOf(a); return k < 0 ? s : s.slice(0, k) + b + s.slice(k + 1); };
  // stems: first person, other stressed forms
  let one = st, str = st;
  const ei = cl === 'i' && !x && /e[^aeiou]*([gq]u)?$/.test(st) && !II.has(inf) && !EDIR.has(inf) && !/mergir$/.test(inf), ou = /(dorm|cobr|gol|toss)ir$/.test(inf);
  if (ei) { one = last(st, 'e', 'i'); why = 'e-i'; } else if (ou) { one = last(st, 'o', 'u'); why = 'o-u'; }
  else if (UO.has(inf)) { str = last(st, 'u', 'o'); why = 'u-o'; } else if (II.has(inf)) { one = str = last(st, 'e', 'i'); why = 'e-i'; }
  else if (EDIR.has(inf)) { one = st.replace(/d$/, 'ç'); why = 'own'; }
  else if (/ear$/.test(inf)) { one = str = st + 'i'; why = 'ear'; } else if (IAR.has(inf)) { one = str = st.slice(0, -1) + 'ei'; why = 'ear'; }
  else if (inf === 'mobiliar') { one = str = 'mobíli'; why = 'accent'; }
  else if (ACC.has(inf)) { one = str = st.replace(/([iu])([^aeiou]*)$/, (_, v, c) => (v === 'i' ? 'í' : 'ú') + c); why = 'accent'; }
  const V = /[aou]$/.test(st) && cl === 'i' && !/[gq]u$/.test(st), ear = /ear$/.test(inf) || IAR.has(inf);
  T.pres = own(0) || PRES[cl].map((e, i) => {
    if (/oer$/.test(inf)) return st.slice(0, -1) + ['oo', 'óis', 'ói', 'oemos', 'oem'][i];
    if (/(constr|destr|reconstr)uir$/.test(inf)) return st.slice(0, -1) + ['uo', 'óis', 'ói', 'uímos', 'oem'][i];
    if (/air$/.test(inf)) return st.slice(0, -1) + ['aio', 'ais', 'ai', 'aímos', 'aem'][i];
    if (V && /u$/.test(st)) return st + ['o', 'is', 'i', 'ímos', 'em'][i];
    if (/uzir$/.test(inf) && i === 2) return st;
    return i === 0 ? glue(one, e, cl) : i === 3 ? st + e : str + e;
  });
  if (p && co[0] === 'ter') T.pres = w('tenho téns tém temos têm').map(f => p + f); if (p && co[0] === 'vir') T.pres = w('venho véns vém vimos vêm').map(f => p + f);
  T.impf = own(1) || IMPF[cl].map(e => (V || /oer$/.test(inf) ? st + e.replace(/^i/, 'í') : st + e));
  T.pret = own(2) || PRET[cl].map(e => /oer$/.test(inf) && e === 'i' ? st + 'í' : V ? st + (e === 'iu' ? 'iu' : e.replace(/^i/, 'í')) : glue(st, e, cl));
  if (p && ['por'].includes(co[0])) T.pret[2] = p + 'pôs';
  T.subj = own(3) || SUBJ[cl].map((e, i) => {
    if (/oer$/.test(inf)) return st + e; if (/air$/.test(inf)) return st + 'i' + e; if (V) return st + e;
    return ear ? (i === 3 ? st : one) + e : glue(i === 3 && (why === 'accent') ? st : one, e, cl);
  });
  // the "they" form of the past gives three more tenses
  const b = T.pret[4].replace(/am$/, ''), base = b.slice(0, -1), v = base.slice(-1), ac = x?.[2] && v === 'e' ? 'é' : ({ a: 'á', e: 'ê', i: 'í', í: 'í', o: 'ô' })[v];
  T.mqp = ['ra', 'ras', 'ra', 'ramos', 'ram'].map((e, i) => (i === 3 ? base.slice(0, -1) + ac : base) + e);
  T.subi = ['sse', 'sses', 'sse', 'ssemos', 'ssem'].map((e, i) => (i === 3 ? base.slice(0, -1) + ac : base) + e);
  T.subf = ['r', 'res', 'r', 'rmos', 'rem'].map((e, i) => (V && i !== 1 && i !== 4 ? base.replace(/í$/, 'i') : base) + e);
  const f = x?.[4] ? p + x[4] : inf; T.fut = w('ei ás á emos ão').map(e => f + e); T.cond = w('ia ias ia íamos iam').map(e => f + e);
  T.pinf = ['', 'es', '', 'mos', 'em'].map((e, i) => (V && (i === 1 || i === 4) ? inf.replace(/ir$/, 'ír') : inf0) + e); if (inf === 'por') T.pinf = w('pôr pores pôr pormos porem');
  const pk = Object.keys(PART).find(k => inf.endsWith(k) && !(/^(pagar|gastar|ganhar)$/.test(k) && inf !== k));
  T.part = x?.[5] ? p + x[5] : pk ? inf.slice(0, -pk.length) + PART[pk] : st + (cl === 'a' ? 'ado' : V || /oer$/.test(inf) ? 'ído' : 'ido');
  T.ger = inf === 'por' || co?.[0] === 'por' ? p + 'pondo' : st + { a: 'ando', e: 'endo', i: 'indo' }[cl];
  if (DEFE.has(inf)) { T.pres[0] = '-'; T.subj = T.subj.map(() => '-'); why = 'defect'; }
  let tu = T.pres[2]; if (inf === 'ser') tu = 'sê'; if (/ir$/.test(inf) && inf === 'ir') tu = 'vai';
  T.imp = [tu, T.subj[2], T.subj[3], T.subj[4]];
  T.irr = !!(x || ei || ou || UO.has(inf) || II.has(inf) || EDIR.has(inf) || IAR.has(inf) || pk || /(air|oer|struir)$/.test(inf)); T.why = why || (pk ? 'participle' : /(car|gar|çar|cer|ger|gir|guir|guer)$/.test(inf) ? 'spelling' : V ? 'uir' : /uzir$/.test(inf) ? 'uzir' : '');
  return T;
}

const PR = ['me', 'te', 'se', 'nos', 'se'], cache = {};
export function norm(text) {
  const s = text.trim().toLowerCase().replace(/\s+/g, ' ');
  return /^[a-záâãàéêíóôõúüç]+([aei]r|pôr|por|[a-z]+por)(-se)?$/.test(s) || /^(ir|ir-se|pôr|pôr-se)$/.test(s) ? s : null;
}
export function conj(text) {
  const inf = norm(text); if (!inf) return null; if (cache[inf]) return cache[inf];
  const refl = /-se$/.test(inf), b = inf.replace(/-se$/, ''), s = simple(b); if (!s) return null;
  const r = a => refl ? a.map((f, i) => `${PR[i]} ${f}`) : a, ter = simple('ter'), est = simple('estar'), go = simple('ir');
  const c = t => ter[t].map((h, i) => `${h} ${refl ? PR[i] + ' ' : ''}${s.part}`), T = {
    pres: r(s.pres), prog: est.pres.map((f, i) => `${f} ${refl ? PR[i] + ' ' : ''}${s.ger}`), pret: r(s.pret), impf: r(s.impf), pprog: est.impf.map((f, i) => `${f} ${refl ? PR[i] + ' ' : ''}${s.ger}`), ppc: c('pres'), plup: c('impf'), mqp: r(s.mqp),
    near: go.pres.map((f, i) => `${f} ${refl ? PR[i] + ' ' : ''}${b}`.replace(/^(\S+) ir(?= |$)/, '$1')), fut: r(s.fut), futp: c('fut'), cond: r(s.cond), condp: c('cond'), subj: r(s.subj), subp: c('subj'), subi: r(s.subi), subpp: c('subi'), subf: r(s.subf), pinf: r(s.pinf),
    imp: refl ? s.imp.map((f, i) => i === 2 ? f.replace(/s$/, '') + '-nos' : `${f}-${['te', 'se', '', 'se'][i]}`) : s.imp, impn: [s.subj[1], s.subj[2], s.subj[3], s.subj[4]].map((f, i) => `não ${refl ? ['te', 'se', 'nos', 'se'][i] + ' ' : ''}${f}`),
  };
  return cache[inf] = { inf, base: b, refl, t: T, parts: [inf, refl ? s.ger + '-se' : s.ger, s.part + (SHORT[b] ? ` / ${SHORT[b]}` : '')], raw: s, irr: s.irr, why: s.why };
}

export const passive = ['presente', 'passado', 'futuro'];
export const rows = ['1s', '2t', '3m', '1p', '3p'], labels = ['eu', 'tu', 'você / ele / ela', 'nós', 'vocês / eles / elas'], impRows = ['2t', '2s', '1p', '2p'], impLabels = ['tu', 'você', 'nós', 'vocês'];
export const tenses = [
  ['pres', 'Presente', 'pres', 'ind', 'A1'], ['prog', 'Presente contínuo', 'cont', 'ind', 'A1'], ['pret', 'Pretérito perfeito', 'past', 'ind', 'A2'], ['impf', 'Pretérito imperfeito', 'impf', 'ind', 'A2'], ['pprog', 'Passado contínuo', 'pcont', 'ind', 'A2'],
  ['ppc', 'Pretérito perfeito composto', 'late', 'ind', 'B1'], ['plup', 'Mais-que-perfeito composto', 'plup', 'ind', 'B1'], ['mqp', 'Mais-que-perfeito simples', 'plup', 'ind', 'C2'], ['near', 'Futuro próximo', 'near', 'ind', 'A1'], ['fut', 'Futuro do presente', 'fut', 'ind', 'B1'], ['futp', 'Futuro composto', 'futp', 'ind', 'B2'],
  ['cond', 'Futuro do pretérito', 'cond', 'cond', 'B1'], ['condp', 'Futuro do pretérito composto', 'condp', 'cond', 'B2'], ['subj', 'Subjuntivo presente', 'subj', 'subj', 'B1'], ['subi', 'Subjuntivo imperfeito', 'subl', 'subj', 'B2'], ['subf', 'Subjuntivo futuro', 'when', 'subj', 'B1'],
  ['subp', 'Subjuntivo perfeito', 'subp', 'subj', 'C1'], ['subpp', 'Subjuntivo mais-que-perfeito', 'subpp', 'subj', 'C1'], ['pinf', 'Infinitivo pessoal', 'pinf', 'inf', 'B1'], ['imp', 'Imperativo', 'imp', 'imp', 'A2'], ['impn', 'Imperativo negativo', 'imp', 'imp', 'B1'], ['pass', 'Voz passiva', 'pass', 'pass', 'B1'],
];
const SU = { '1s': 'eu', '2t': 'tu', '2s': 'você', '2u': 'você', '3m': 'ele', '3f': 'ela', '1p': 'nós', '2p': 'vocês', '3p': 'eles' }, IDX = { '1s': 0, '2t': 1, '2s': 2, '2u': 2, '3m': 2, '3f': 2, '1p': 3, '2p': 4, '3p': 4 };
export function say(v, slot, who, mode = 'a', own = '') {
  const c = conj(v.v); if (!c) return ''; const i = v.it || who === '3n' ? 2 : IDX[who], neg = mode === 'n', q = mode === 'q', obj = v.c || '', S = v.su || (v.it ? '' : SU[who]), T = c.t, s = c.raw;
  const wrap = x => tidy(cap(x) + (q ? '?' : '.')), no = neg ? 'não' : '', cl = (f, a = '') => join(S, a, no, f, obj), time = (t, x) => q ? wrap(join(x, t)) : wrap(`${t}, ${x}`.replace(/^(ontem|amanhã), /, '$1 '));
  const st = v.st, them = who === '1s' || who === '1p', ger = c.parts[1]; if (st && own === 'loose' && ['late', 'plupc', 'futc'].includes(slot)) return time({ late: 'ultimamente', plupc: 'antes de o telefone tocar', futc: 'amanhã a esta hora' }[slot], cl({ late: T.pres, plupc: T.impf, futc: T.near }[slot][i])); if (st && own !== 'loose' && (['late', 'plupc', 'futc', 'ever'].includes(slot) || /^(prog|pprog|ppc)$/.test(own))) return '';
  if (st && slot === 'cont') return wrap(join(cl(T.pres[i]), 'agora')); if (st && slot === 'pcont') return wrap(join(cl(T.impf[i]), 'quando o telefone tocou'));
  switch (slot) {
    case 'ever': return wrap(neg ? join(S, 'nunca', T.pret[i], obj) : join(S, 'já', T.pret[i], obj, q ? 'alguma vez' : 'antes'));
    case 'plupc': return time('antes de o telefone tocar', cl(T.pprog[i]));
    case 'futc': return time('amanhã a esta hora', cl(['vou', 'vai', 'vai', 'vamos', 'vão'][i] + ' ' + T.prog[i].replace(/^(me |se |nos )?(estou|está|estamos|estão)/, '$1estar')));
    case 'pres': return wrap(cl(T.pres[i])); case 'cont': return wrap(join(cl(T.prog[i]), 'agora')); case 'pcont': return wrap(join(cl(T.pprog[i]), 'quando o telefone tocou'));
    case 'past': return time('ontem', cl(T.pret[i])); case 'story': return time('naquele dia', cl(T.pret[i])); case 'impf': return time('antes', cl(T.impf[i]));
    case 'perf': return wrap(neg ? join(S, 'ainda não', T.pret[i], obj) : join(S, 'já', T.pret[i], obj));
    case 'plup': return own === 'mqp' ? wrap(cl(T.mqp[i])) : wrap(neg ? join(S, 'ainda não', T.plup[i], obj) : join(S, 'já', T.plup[i], obj));
    case 'late': return time('ultimamente', cl(T.ppc[i])); case 'near': return wrap(cl(T.near[i])); case 'fut': return time('amanhã', cl(own === 'fut' ? T.fut[i] : T.near[i]));
    case 'futp': return time('até lá', neg ? join(S, 'ainda não', T.futp[i], obj) : join(S, 'já', T.futp[i], obj)); case 'cond': return time('nesse caso', cl(T.cond[i])); case 'condp': return time('nesse caso', cl(T.condp[i]));
    case 'subj': return wrap('é importante que ' + cl(T.subj[i])); case 'subp': return wrap('é bom que ' + cl(T.subp[i])); case 'subi': return wrap('seria bom se ' + cl(T.subi[i])); case 'subl': return wrap('era importante que ' + cl(T.subi[i]));
    case 'subpp': return wrap('teria sido melhor se ' + cl(T.subpp[i])); case 'when': return q ? wrap((them ? 'você avisa a eles quando ' : 'você me avisa quando ') + cl(T.subf[i])) : wrap((them ? 'avise a eles quando ' : 'me avise quando ') + cl(T.subf[i]));
    case 'rep': return wrap('dizem que ' + cl(T.pres[i])); case 'pinf': return wrap('é melhor ' + cl(T.pinf[i]));
    case 'imp': { if (v.it || v.su || v.dat) return ''; const k = { '2t': 0, '2s': 1, '2u': 1, '1p': 2, '2p': 3, '3p': 3 }[who] ?? 1;
      if (q) return tidy(`${['Tu podes', 'Você pode', 'Nós podemos', 'Vocês podem'][k]} ${c.refl ? ['te', 'se', 'nos', 'se'][k] + ' ' : ''}${c.base} ${obj}, por favor?`);
      return tidy(cap(join(neg ? T.impn[k] : T.imp[k], obj)) + '!'); }
    case 'pass': case 'passp': case 'passf': { if (!v.p) return ''; const f = v.p.includes('f'), n = v.p.includes('p') ? 4 : 2, ser = simple('ser'), a = { pass: ser.pres, passp: ser.pret, passf: ser.fut }[slot][n], r = (SHORT[c.base] || s.part).replace(/o$/, f ? 'a' : 'o') + (n > 2 ? 's' : ''), x = join(v.s || v.c, no, a, r, v.fx); return own === 'form' ? join(a, r) : slot === 'pass' ? wrap(x) : time(slot === 'passf' ? 'amanhã' : 'ontem', x); }
  }
  return '';
}
