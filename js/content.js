// Loads the course and hands out texts by number. The same number is the same sentence in every language:
// that is how the two columns stay side by side. Files are fetched only when a screen needs them.
import { state } from './store.js';

export let map = { languages: [], levels: [], words: [], topics: [], chunks: [], pairs: [], lib: [], role: [], write: {} };     // data/course.json
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], BIG = 10000;
const files = {}, have = {};
const get = f => files[f] ||= fetch(`data/${f}.json`).then(r => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); }).catch(e => { delete files[f]; throw e; });
const keepAs = (key, f) => get(f).then(x => (have[key] = x));

export async function loadMap() { map = await get('course'); }
export const loadUi = code => keepAs(`${code}/ui`, `${code}/ui`);
/** texts of these chunks (names, dict, A1 ... C2, lib, talk) in both languages, with pronunciation and word links for the new one */
export const need = (...chunks) => Promise.all(chunks.flatMap(c => [keepAs(`${state.known}/${c}`, `${state.known}/${c}`), keepAs(`${state.target}/${c}`, `${state.target}/${c}`), keepAs(`${state.target}/${c}.x`, `${state.target}/${c}.x`)]));
/** every text that these sentence numbers stand for */
export const needRefs = refs => need(...new Set(refs.map(r => map.chunks[r / BIG | 0])));
/** what the lessons of these levels are made of */
const lessons = {};
export const needLevel = (...lv) => Promise.all(lv.map(async v => { await need(v); Object.assign(lessons, await get(`s/${v}`)); }));
/** grammar and sounds of the new language, explained in the known one; with how the examples inside the rules sound */
export const pairFile = async name => {
  const f = `${state.target}/${name}.${state.known}`, s = `${state.target}/say`;
  if (['zh', 'ru', 'ar'].includes(state.target)) await keepAs(s, s).catch(() => (have[s] = {}));
  return keepAs(f, f).catch(() => (have[f] = []));
};
/** a phrase out of a rule or table: its pinyin, its Russian stress marks or its Latin letters */
export const sound = s => have[`${state.target}/say`]?.[s.replace(/\*/g, '').trim()] || '';
export const pairData = name => have[`${state.target}/${name}.${state.known}`] || [];

export const lang = code => map.languages.find(l => l.code === code);
export const known = () => lang(state.known), target = () => lang(state.target);

// interface text in the language the learner speaks
export function t(key, vars = {}) {
  const s = have[`${state.known}/ui`]?.[key] ?? have['en/ui']?.[key] ?? key;
  return s.replace(/\{(\w)\}/g, (_, k) => vars[k] ?? '');
}

const chunk = (code, ref, x = '') => have[`${code}/${map.chunks[ref / BIG | 0]}${x}`];
export const clean = s => (s || '').replace(/\u200b/g, '');
export const raw = (ref, code = state.target) => chunk(code, ref)?.[ref % BIG] || '';
export const T = ref => clean(raw(ref)), K = ref => clean(raw(ref, state.known));
export const P = ref => { const p = chunk(state.target, ref, '.x')?.p[ref % BIG] || ''; return p; };
export const links = ref => (chunk(state.target, ref, '.x')?.k[ref % BIG] || '').split(' ');
/** numbers of the grammar points at work in a sentence */
export const ruleNos = ref => (chunk(state.target, ref, '.x')?.g?.[ref % BIG] || '').split(' ').filter(Boolean).map(Number);
export const items = id => lessons[id] || [];

// ---- words ----
/** the written words of a sentence; in Chinese the parts between invisible borders */
export const splitWords = (s, code = state.target) => code === 'zh' ? s.split('\u200b') : s.split(' ');
export const words = (ref, code = state.target) => splitWords(raw(ref, code), code);
export const joiner = (code = state.target) => code === 'zh' ? '' : ' ';
export const trim = s => s.replace(/^[\s\p{P}\p{S}]+|[\s\p{P}\p{S}]+$/gu, '');
/** without remarks in brackets, for reading aloud and for exercises */
export const plain = s => clean(s).replace(/\s*[(（][^)）]*[)）]/g, '').trim() || clean(s);
export const first = s => plain(s).split(/\s*[,،、，]\s*/)[0];

let slugs = null;
export const wordRef = slug => { slugs ||= new Map(map.words.map((w, i) => [w[0], i])); const i = slugs.get(slug); return i === undefined ? -1 : BIG + i; };
export const wordInfo = ref => map.words[ref - BIG];      // [slug, level, [groups], part of speech]
/** words worth a flashcard: not articles, particles, endings or names */
export const drillable = ref => ![T(ref), K(ref)].some(s => /^\s*[(（]/.test(s)) && !'xN'.includes(map.words[ref - BIG][3]);
export const wordsOf = f => map.words.map((w, i) => [w, BIG + i]).filter(([w, r]) => f(w) && drillable(r)).map(([, r]) => r);
export const POS = { n: 'noun', N: 'name', v: 'verb', a: 'adj', d: 'adv', p: 'pron', P: 'pron', q: 'qword', t: 'det', r: 'prep', c: 'conj', x: 'part', i: 'intj', m: 'number', e: 'phrase' };

// ---- units: the shared lessons plus what belongs to the new language alone ----
export const units = lv => map.levels.find(l => l[0] === lv)[1];
export const unitOf = id => { for (const [lv, us] of map.levels) { const n = us.findIndex(u => u.id === id); if (n >= 0) return { ...us[n], lv, n }; } };
export const findLesson = id => { for (const [lv, us] of map.levels) for (const [n, u] of us.entries()) { const l = u.l.find(x => x[0] === id); if (l) return { id, kind: l[1], t: l[2], lv, u: u.id, n }; } };
const share = (list, n, of) => list.slice(Math.round(list.length * n / of), Math.round(list.length * (n + 1) / of));
export const unitGrammar = u => share(pairData('grammar').filter(g => g.lv === u.lv), u.n, units(u.lv).length);
export const unitSounds = u => u.lv === 'A1' ? share(pairData('sounds'), u.n, Math.min(units('A1').length, Math.max(4, Math.ceil(pairData('sounds').length / 1.5)))) : [];
/** the steps of a unit in the order they are taught: [{id, kind, title, sub, go}] */
export function steps(u) {
  const out = [], put = (id, kind, tt, kt) => out.push({ id, kind, tt, kt }), les = u.l.map(([id, kind, r]) => [id, kind, T(r), K(r)]);
  for (const s of unitSounds(u)) put('s:' + s.id, 'sounds', '', s.t);
  const g = unitGrammar(u).map(x => ['g:' + x.id, 'grammar', x.own || '', x.t]), rest = [...g.slice(0, 1), ['v:' + u.id, 'vkind', '', t('unitverbs')], ...g.slice(1)];
  les.forEach((l, i) => { put(...l); if (rest[i]) put(...rest[i]); }); rest.slice(les.length).forEach(x => put(...x));
  for (const r of map.role.filter(x => x.u === u.id)) put('r:' + r.id, 'role', T(r.t), K(r.t));
  if (map.write[u.id]) put('w:' + u.id, 'write', '', t('write'));
  put('t:' + u.id, 'test', '', t('unittest')); return out;
}
