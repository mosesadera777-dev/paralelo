// Everything the learner has done, kept in localStorage under one key.
const KEY = 'paralelo.v1';
const fresh = () => ({ v: 2, known: null, target: null, theme: 'auto', me: '', days: {}, courses: {} });
// done: step id -> best result 0..1 ; cards: spaced repetition ; bank: saved words ; verbs: verb id -> { tense: strength 0..3 } ; last: where to continue
const freshCourse = () => ({ level: 'A1', done: {}, xp: 0, cards: {}, bank: {}, verbs: {}, last: '', showK: true, showP: null });

let memory = null;                                   // used when the browser blocks localStorage
function read() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); return s ? { ...fresh(), ...s } : fresh(); } catch { return memory || fresh(); }
}
export const state = read();
export function save() {
  memory = state;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window: this visit still works */ }
}

// The course for the language being learned. Progress is kept per language, so switching loses nothing.
export const course = () => { const c = state.courses[state.target] ||= freshCourse(); c.verbs ||= {}; c.last ||= ''; return c; };

// ---- extras inside claude.ai (null everywhere else, and null when the answer takes too long) ----
const extras = {};
export const extra = name => Promise.race([extras[name] ||= Promise.resolve(window.claude?.use?.(name)).catch(() => null), new Promise(r => setTimeout(r, 4000, null))]).then(x => x || null);
if (window.claude) ['downloads', 'tts', 'sample'].forEach(extra);

// ---- dates (local, never UTC) ----
export const day = (plus = 0) => {
  const d = new Date(); d.setDate(d.getDate() + plus);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export function addXp(n) {
  course().xp += n; state.days[day()] = (state.days[day()] || 0) + n; save();
}
export function streak() {                           // today may still be empty without breaking the streak
  let n = 0, i = state.days[day()] ? 0 : -1;
  while (state.days[day(i)]) { n++; i--; }
  return n;
}
/** a finished step keeps its best result and earns points: more for the first time */
export function finish(id, score = 1) {
  const c = course(), first = !(id in c.done), xp = Math.round((first ? 10 : 4) + score * (first ? 10 : 6));
  c.done[id] = Math.max(c.done[id] || 0, score); addXp(xp); return xp;
}

// ---- spaced repetition with four answers. A card = { i: days until next time, e: ease, n: times known in a row, d: next date } ----
// keys: "w:slug" dictionary word, "v:id" verb, "b:text" saved from a text
export const ANSWERS = ['again', 'hard', 'good', 'easy'];
export function next(card, answer) {
  const { i = 0, e = 2.5, n = 0 } = card || {};
  if (answer === 'again') return { i: 0, e: Math.max(1.3, e - .2), n: 0 };
  if (answer === 'hard') return { i: Math.max(1, Math.round(i * 1.2)), e: Math.max(1.3, e - .15), n: n + 1 };
  if (answer === 'good') return { i: n === 0 ? 1 : n === 1 ? 3 : Math.max(i + 1, Math.round(i * e)), e, n: n + 1 };
  return { i: n === 0 ? 4 : Math.max(i + 2, Math.round(Math.max(i, 1) * e * 1.3)), e: e + .15, n: n + 1 };
}
export function rate(key, answer) { const c = course().cards, x = next(c[key], answer); c[key] = { ...x, d: day(x.i) }; save(); return x; }
export const learn = keys => { const c = course().cards; let n = 0; for (const k of keys) if (!c[k]) { c[k] = { i: 0, e: 2.5, n: 0, d: day() }; n++; } save(); return n; };
export const dueCards = () => { const t = day(); return Object.entries(course().cards).filter(([, c]) => c.d <= t).sort((a, b) => a[1].d < b[1].d ? -1 : 1).map(([k]) => k); };
export const knownCards = () => Object.values(course().cards).filter(c => c.i >= 7).length;

// ---- word bank: { "text in the new language": {k: translation, p: pronunciation, s: part of speech, at: date} } ----
export const inBank = t => t in course().bank;
export function keep(t, k, p = '', s = '') {
  if (!inBank(t)) course().bank[t] = { k, p, s, at: day() };
  course().cards['b:' + t] ||= { i: 0, e: 2.5, n: 0, d: day() }; save();
}
export function drop(t) { delete course().bank[t]; delete course().cards['b:' + t]; save(); }

// ---- verbs: every tense of a verb has a strength from 0 to 3; right answers add one, wrong ones take one ----
export function verbAnswer(id, tense, ok) {
  const v = course().verbs[id] ||= {}, was = mastered(id); v[tense] = Math.max(0, Math.min(3, (v[tense] || 0) + (ok ? 1 : -1))); save(); return !was && mastered(id);
}
export const strength = id => { const v = Object.values(course().verbs[id] || {}).sort((a, b) => b - a).slice(0, 4); return Math.min(1, v.reduce((a, b) => a + b, 0) / 9); };
export const mastered = id => strength(id) >= 1;       // nine points spread over at least three tenses
export const masteredVerbs = () => Object.keys(course().verbs).filter(mastered);

// ---- backup ----
export const backup = () => JSON.stringify({ app: 'paralelo', ...state }, null, 1);
export function restore(json) {
  const s = JSON.parse(json);
  if (s.app !== 'paralelo' || typeof s.courses !== 'object') throw new Error('not a backup');
  delete s.app; replace({ ...fresh(), ...s });
}
export function replace(s = fresh()) { for (const k in state) delete state[k]; Object.assign(state, s); save(); }

// ---- progress made with the first version: flashcard boxes become intervals, card numbers become words ----
export const isOld = () => state.v < 2;
export function upgrade(slugs) {                       // slugs: old text number -> dictionary word
  const GAP = [0, 1, 3, 7, 16, 35];
  for (const c of Object.values(state.courses)) {
    const cards = {};
    for (const [k, x] of Object.entries(c.cards || {})) { const key = k.startsWith('i:') ? slugs[k.slice(2)] && 'w:' + slugs[k.slice(2)] : k; if (key) cards[key] = 'b' in x ? { i: GAP[x.b] || 0, e: 2.5, n: x.b, d: x.d } : x; }
    c.cards = cards; c.verbs ||= {};
  }
  state.v = 2; save();
}
