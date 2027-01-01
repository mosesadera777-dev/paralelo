// The verb hub's brain: one engine per language behind one door. Engines are fetched only for the two languages in use.
import { agree } from './common.js';
const mod = {}, data = {}, about = {}; let meta = null;
const FALL = { '2f': '2s', '2d': '2p', '3md': '3p', '3fd': '3p', '2fp': '2p', '3fp': '3p', '2t': '2s', '3n': '3m' };
const json = async f => { const r = await fetch(f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); };
export async function load(lang, base = '') {
  [mod[lang], data[lang], meta] = await Promise.all([mod[lang] || import(`./${lang}.js`), data[lang] || json(`${base}data/verbs/${lang}.json`), meta || json(`${base}data/verbs/meta.json`)]);
  return mod[lang];
}
/** what each tense is for and why a verb is irregular, in the learner's own language */
export async function loadAbout(lang, base = '') { return about[lang] ||= await json(`${base}data/verbs/about-${lang}.json`); }
export const use = (lang, known, tense) => about[lang]?.use[tense]?.[known] || '', why = (lang, known, code) => code ? (about[lang]?.why[code]?.[known] || '') : (about[lang]?.why.regular?.[known] || '');
export function put(lang, engine, list, m) { mod[lang] = engine; data[lang] = list; if (m) meta = m; }       // for tests and tools
export const engine = lang => mod[lang], list = lang => data[lang] || [], info = () => meta || [];
/** conjugate a list entry (or {v: 'any verb'}); null when the text can't be a verb */
export const conj = (lang, cell) => { try { return lang === 'zh' ? mod.zh.conj(cell.v, cell.vr, cell) : mod[lang].conj(cell.v); } catch { return null; } };
/** the name of a verb as the learner should see it: "se lever", "писать / написать", "كتب" */
export const name = (lang, cell) => {
  if (cell.n) return cell.n; if (cell.l) return cell.l; const v = cell.v;
  if (lang === 'ar') { const c = conj(lang, cell); return [c?.inf || v.split(' ')[0], cell.on ? 'على' : ''].filter(Boolean).join(' '); }
  if (lang === 'ru') { const c = conj(lang, cell); return c?.inf ? [].concat(c.inf).join(' / ') : v.replace('/', ' / '); }
  return v.replace(/_/g, ' ').replace(/~\w+$/, '').replace('|', '');
};
export const reading = (lang, cell) => cell?.nr || '';                      // Latin letters or pinyin for the name
/** the sentence of one language: {t: text, r: pinyin or Latin letters when the engine knows them} */
export function say(lang, cell, slot, who, mode = 'a', own = '') {
  const E = mod[lang]; if (!E || !cell) return null; const w = lang === 'ar' ? who : FALL[who] && !(lang === 'pt' && who === '2t') ? FALL[who] : who, c = {}; for (const k in cell) c[k] = typeof cell[k] === 'string' ? agree(cell[k], cell.sw && !/\|.*\|.*\|.*\|/.test(cell[k]) ? cell.sw : w) : cell[k];
  let x; try { x = E.say(c, slot, c.sw || w, mode, own); } catch { return null; } if (!x) return null; const [t, r = ''] = x.split('||'); return /(^|[\s'’])-(?=[\s.?!]|$)/.test(t) ? null : { t, r };          // a form that doesn't exist
}
// A form nobody can illustrate in the other language ("I had been sneezing" has no Russian twin) falls back to its nearest neighbour.
const NEAR = { plupc: ['plup', 'pcont'], futc: ['fut'], futp: ['fut'], late: ['perf', 'cont'], ever: ['perf', 'past'], perf: ['past'], story: ['past'], plup: ['past'], near: ['fut'], fut: ['near'], futi: ['fut'], impi: ['imp'], condp: ['cond'], cont: ['pres'], pcont: ['impf', 'past'], impf: ['past'], subi: ['cond'], subl: ['subj'], subp: ['subj'], subpp: ['subl', 'condp'], pinf: ['subj'], when: ['fut'], juss: ['past'], rep: ['pres'], pass: ['passp'], passp: ['pass'] };
/** the same sentence in both languages: {T: {t, r}, K: {t, r}} */
export function pair(target, known, i, slot, who, mode = 'a', own = '') {
  const a = data[target]?.[i], b = data[known]?.[i]; if (!a || !b) return null;
  const T = say(target, a, slot, who, mode, own); if (!T) return null;
  for (const s of [slot, ...(NEAR[slot] || [])]) { const K = say(known, b, s, who, mode); if (K) return s === slot ? { T, K } : { T: say(target, a, s, who, mode) || T, K }; }
  return { T, K: null };
}

// ---------- looking verbs up ----------
export const key = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640\u200b]/g, '').normalize('NFC').replace(/[’ʼ`]/g, "'").replace(/ß/g, 'ss').replace(/ى/g, 'ي').replace(/[¡!¿?.,。？！]/g, '').replace(/\s+/g, ' ').trim();
const flat = x => typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(flat) : x && typeof x === 'object' ? Object.values(x).flatMap(flat) : [];
const bare = (lang, s) => { s = key(s); if (lang === 'en') s = s.replace(/^to /, ''); if (lang === 'zh') s = s.replace(/ /g, ''); return s; };
const heads = {}, index = {};
const PRE = { es: /^(se|me|te|nos|os|no|he|has|ha|hemos|habeis|han|habia\w*|estoy|estas|esta|estamos|estais|estan|yo|tu|el|ella|nosotros|ellos|ellas) /, fr: /^(?:(je|tu|il|elle|on|nous|vous|ils|elles|se|me|te|ne|que) |(j|s|m|t|n|qu)')/, pt: /^(nao|tenho|tem|estou|esta|estamos|estao|eu|voce|ele|ela|nos|voces|eles|elas) /, de: /^(ich|du|er|es|wir|ihr|sie|zu|sich|mich|dich|uns|euch|ist|hat|bin|bist|habe|hast|sind|haben|seid|habt) /, en: /^(am|is|are|was|were|have|has|had|will|would|been|be|i|you|he|she|it|we|they) /, ru: /^(буду|будет|не|я|ты|он|она|оно|мы|вы|они) /, ar: /^(انا|انت|هو|هي|نحن|انتم|هم|هن|لا|لن|لم|سوف) /, zh: /^[我你他她它您]们?/ };
function names(lang) {                                                                                          // [index, names, name with its object]
  return heads[lang] ||= list(lang).map((c, i) => {
    const v = c.v, k = new Set([c.n || name(lang, c), v.replace(/_/g, ' ').replace(/~\w+$/, '')]); v.replace(/^sich³? /, '').split(/[/|_ ]/).forEach(p => p && k.add(p));
    if (lang === 'zh') k.add(v.replace(/[|_~ ]/g, '')); [c.nr, c.np, c.vr].forEach(x => x && (k.add(x), k.add(x.replace(/\s/g, ''))));
    return [i, [...k].map(x => bare(lang, x)).filter(x => x && !/^(se|sich|a|e|to|be|-?se)$/.test(x)), bare(lang, `${v.replace(/[_|]/g, ' ')} ${c.c || ''}`.replace(/\{([^|}]*)[^}]*\}/g, '$1'))];
  });
}
/** every form of every listed verb -> which verb it belongs to; built once, in small steps so that typing stays smooth */
export function forms(lang) {
  return index[lang] ||= (async () => {
    const m = new Map(), L = list(lang), add = (s, i) => { s = bare(lang, s); if (!s || s === '-') return; const a = m.get(s); if (!a) m.set(s, [i]); else if (!a.includes(i)) a.push(i); };
    for (let i = 0; i < L.length; i++) {
      const c = conj(lang, L[i]); if (c && lang !== 'zh') for (const f of flat([c.t, lang === 'ar' ? c.tr : 0, c.parts, c.partsr])) for (const g of f.split(/\s*[/,;]\s*/)) { add(g, i); const p = PRE[lang]; let h = bare(lang, g); while (p && p.test(h)) { h = h.replace(p, ''); add(h, i); } }
      if (i % 40 === 39) await new Promise(r => setTimeout(r));
    }
    return m;
  })();
}
// Endings that tell a dictionary form, and guesses from a conjugated form back to it.
const INF = { es: /(?:[aeií]r)(?:se)?$/, fr: /(?:er|ir|re|oir)$/, pt: /(?:[aeio]r|ôr)(?:-se)?$/, de: /(?:en|eln|ern|sein|tun)$/, ru: /(?:ть|ти|чь)(?:ся|сь)?$/, en: /^[a-z][a-z'-]+( [a-z]+)?$/, zh: /^[\u4e00-\u9fff]{1,5}$/, ar: /^[\u0621-\u064a]{3,7}$/ };
const tails = (ends, max = 7) => s => ends.map(e => { const o = []; for (let n = max; n >= 0; n--) if (s.length - n > 1) o.push(s.slice(0, s.length - n) + e); return o; });
const BACK = {                                                                                                   // groups of guesses, the likeliest group first: new verbs are nearly always -ar, -er, -en, -ать
  es: tails(['ar', 'er', 'ir']), pt: tails(['ar', 'er', 'ir']), fr: tails(['er', 'ir', 're']),
  de: s => { const b = s.replace(/^(.{0,6}?)ge(?=.{3})/, '$1'), f = w => [4, 3, 2, 1, 0].flatMap(n => ['en', 'n'].map(e => w.slice(0, w.length - n) + e)).filter(v => !/[^aeiouäöüh](er|el)en$/.test(v)); return b !== s && /(t|en)$/.test(s) ? [f(b), f(s)] : [f(s)]; },
  en: s => { let m, b = s; if (/ie[sd]$/.test(s)) return [[s.slice(0, -3) + 'y']]; if ((m = s.match(/^(.+?)(ing|ed)$/))) { b = m[1]; return [[/([^aeiouls])\1$/.test(b) ? b.slice(0, -1) : /([^aeiou][lr]|[^s][cgsvzu]|dg)$/.test(b) && !/(ng|ss)$/.test(b) || /(^|[^aeiou])[aeiouy][^aeiouwxy]$/.test(b) && !/(er|en|or|it|et|on|al|op|in)$/.test(b) ? b + 'e' : b]]; } return /(s|x|z|ch|sh|o)es$/.test(s) ? [[s.slice(0, -2)]] : /[^su]s$/.test(s) ? [[s.slice(0, -1)]] : []; },
  ru: s => { const r = /(ся|сь)$/.test(s) ? 'ся' : '', w = s.replace(/(ся|сь)$/, ''); return ['ть', 'ать', 'ить', 'ять', 'еть', 'овать'].map(e => { const o = []; for (let n = Math.min(5, w.length - 2); n >= 1; n--) o.push(w.slice(0, -n) + e + r); return o; }); },
};
const strip = (lang, s) => { let h = s, p = PRE[lang]; while (p && p.test(h) && h.replace(p, '').length > 1) h = h.replace(p, ''); return h; };
/** a verb that isn't in the list, from its dictionary form or from any of its forms: [{v, form}] */
export function guess(lang, q) {
  let s = strip(lang, q.toLowerCase().normalize('NFC').replace(/[’ʼ]/g, "'").replace(/[¡!¿?.,。？！]/g, '').trim()); if (lang === 'en') s = s.replace(/^to /, ''); if (lang === 'zh') s = s.replace(/\s/g, ''); if (lang === 'ru') s = s.replace(/\u0301/g, '');
  const seen = new Set(), k = bare(lang, s), out = [], make = v => { if (seen.has(v)) return null; seen.add(v); const c = conj(lang, { v }); return c && c.t ? c : null; };
  if (lang !== 'en' && INF[lang].test(lang === 'ar' ? s.replace(/[\u064b-\u0650\u0652]/g, '') : s)) return make(s) ? [{ v: s, form: '' }] : [];
  for (const group of BACK[lang]?.(s) || []) {
    for (const v of group) { if (v.length < 3) continue; const c = make(v); if (c && flat([c.t, c.parts]).some(f => f.split(/\s*[/,;]\s*/).some(g => { const h = bare(lang, g); return h === k || strip(lang, h) === k; }))) out.push({ v, form: s }); }
    if (out.length) return out.sort((a, b) => a.v.length - b.v.length).slice(0, 2);
  }
  return lang === 'en' && INF.en.test(s) && make(s) ? [{ v: s, form: '' }] : [];
}
/** search in both languages at once; hits are [{i, form}] with the best first */
export async function search(q, target, known) {
  const got = new Map(), add = (i, rank, form = '') => { const o = got.get(i); if (!o || rank < o.rank) got.set(i, { i, rank, form }); };
  for (const [lang, plus] of [[target, 0], [known, .5]]) {
    const s = bare(lang, q), alt = lang === 'de' ? s.replace(/([aou])e/g, '$1') : s; if (!s) return { hits: [], more: [] };
    for (const [i, ks, whole] of names(lang)) { for (const k of ks) if (k === s || k === alt) add(i, plus); else if (k.startsWith(s) && (s.length > 1 || lang === 'zh')) add(i, 2 + plus); else if (s.length > 3 && k.endsWith(s) || s.length > 2 && k.includes(' ' + s) || lang === 'zh' && k.includes(s)) add(i, 4 + plus); if (s.length > 3 && whole.startsWith(s)) add(i, 3 + plus); }
  }
  for (const [lang, plus] of [[target, 0], [known, .5]]) { const s = bare(lang, q); if (s.length < 2 || lang === 'zh') continue; const m = await forms(lang); for (const x of new Set([s, strip(lang, s)])) for (const i of m.get(x) || []) add(i, 1 + plus, q.trim()); }
  const words = i => names(target)[i][1][0].split(' ').length, hits = [...got.values()].sort((a, b) => a.rank - b.rank || words(a.i) - words(b.i) || a.i - b.i);
  return { hits, more: hits.some(h => h.rank < 2) ? [] : guess(target, q) };
}
/** what the learner can filter by: action, state, modal, motion, reflexive, separable, phrasal ... */
export const KINDS = ['action', 'motion', 'state', 'modal', 'reflexive', 'phrasal', 'separable', 'split', 'weather', 'irregular'];
const REG = { en: ['', 'e', 'y', 'double', 'phrasal'], es: ['', 'spelling'], fr: ['er', 'finir', 're', 'cer', 'ger', 'yer'], de: ['', 'eln', 'et', 'ieren', 'insep', 'sep'], pt: ['', 'spelling'], ru: ['first', 'second', 'ovat'], ar: ['sound'], zh: ['action', 'object', 'state', 'modal'] };
const kinds = {};
export function kindsOf(lang, i) {
  return (kinds[lang] ||= [])[i] ||= list(lang)[i].k || (() => {
    const c = list(lang)[i], g = info()[i][2], k = [], v = c.v, f = conj(lang, c), w = f?.why || '';
    if (g.includes('m')) k.push('modal'); if (g.includes('v')) k.push('motion'); if (g.includes('w')) k.push('weather'); if (g.includes('s')) k.push('state'); if (g.includes('a') || g.includes('v')) k.push('action');
    if (lang === 'ru' ? /(ся|сь)(\/|$)/.test(v) : lang === 'de' ? /^sich/.test(v) : lang === 'fr' ? /^(se |s')/.test(v) : lang === 'es' ? /rse\b/.test(v) : lang === 'pt' ? /-se\b/.test(v) : lang === 'en' ? / (yourself|oneself)/.test(v) : false) k.push('reflexive');
    if (lang === 'en' && w === 'phrasal') k.push('phrasal'); if (lang === 'de' && f?.sep) k.push('separable'); if (lang === 'zh' && v.includes('|')) k.push('split');
    if (!REG[lang].includes(w) || lang === 'de' && f?.strong) k.push('irregular'); return k;
  })();
}
