// Loads the course and the two language files in use, and hands out texts by number.
// The same number is the same sentence in every language: that is how the two columns stay aligned.
import { state } from './store.js';

export let map = { languages: [], lessons: [] };     // data/course.json
const packs = {};                                    // data/<code>.json
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const get = async f => { const r = await fetch(`data/${f}.json`); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); };
export async function loadMap() { map = await get('course'); }
export async function loadPack(code) { return packs[code] ||= await get(code); }

export const lang = code => map.languages.find(l => l.code === code);
export const known = () => lang(state.known), target = () => lang(state.target);
export const lesson = id => map.lessons.find(l => l.id === id);
export const levelLessons = lv => map.lessons.filter(l => l.level === lv);

// interface text in the language the learner speaks
export function t(key, vars = {}) {
  const s = packs[state.known]?.ui[key] ?? packs.en?.ui[key] ?? key;
  return s.replace(/\{(\w)\}/g, (_, k) => vars[k] ?? '');
}

// Texts carry light marks: digits link words in stories, [brackets] mark verb forms, U+200B separates Chinese words.
export const clean = s => s.replace(/\d+/g, '').replace(/[\[\]\u200b]/g, '');
export const T = i => clean(packs[state.target].text[i]);
export const K = i => clean(packs[state.known].text[i]);
export const P = i => packs[state.target].phon[i] || '';
export const raw = i => packs[state.target].text[i];
export const note = id => packs[state.known].notes[id]?.[state.target] ?? packs.en?.notes[id]?.[state.target] ?? '';
export const letters = () => packs[state.target].script;
export const verbTable = id => packs[state.target].verbs[id];
export const verbName = (id, code = state.known) => packs[code].verbs[id]?.[0] ?? id;
export const persons = () => packs[state.target].verbs.persons || [];
export const VERBS = ['be', 'have', 'go', 'eat', 'speak', 'work', 'know', 'do', 'think', 'become', 'write', 'choose'];
export const TENSES = ['present', 'past', 'future'];

// "yo como", "j'ai", "у меня есть": person and form as you would say them
export function withPerson(p, form) {
  const code = state.target, who = p.split(' / ')[0], f = form.split(' / ')[0];
  if (f === '—') return who;
  if (code === 'fr' && who === 'je' && /^[aeiouéèêh]/i.test(f)) return `j'${f}`;
  if (code === 'ru' && /^у /.test(f)) return f;
  if (code === 'ar' && /عند/.test(f)) return f;
  return `${who} ${f}`.replace(code === 'zh' ? ' ' : '\0', '');
}

// Story sentence → [{n: link number or 0, s: text}] for one language
export function chunks(i, code) {
  const out = []; let n = 0;
  for (const part of packs[code].text[i].split(/(\d+)/)) {
    if (/^\d+$/.test(part)) n = +part; else if (part) out.push({ n, s: part });
  }
  return out;
}
export const linked = (i, code, n) => {
  const found = chunks(i, code).filter(c => c.n === n).map(c => trim(c.s)).filter(Boolean);
  return found.join(' … ');
};
export const trim = s => s.replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, '');

// Sentence → words, also for Chinese (which has no spaces)
export const words = i => clean(state.target === 'zh' ? raw(i).replace(/\u200b|\d+/g, ' ') : raw(i)).split(' ').reduce((a, w) => {
  if (!w) return a;
  if (!/[\p{L}\p{N}]/u.test(w) && a.length) a[a.length - 1] += w; else a.push(w);
  return a;
}, []);
export const joiner = () => state.target === 'zh' ? '' : ' ';

// All texts of one sort in a lesson: w words, s sentences ...
export const items = (les, kinds) => les.items.filter(it => kinds.includes(it[0]));
