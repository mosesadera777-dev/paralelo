// Everything the learner has done, kept in localStorage under one key.
const KEY = 'paralelo.v1';
const fresh = () => ({ v: 1, known: null, target: null, theme: 'auto', days: {}, courses: {} });
const freshCourse = () => ({ level: 'A1', done: {}, xp: 0, cards: {}, bank: {}, showK: true, showP: null });

let memory = null;                                   // used when the browser blocks localStorage
function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { return memory || fresh(); }
}
export const state = read();
export function save() {
  memory = state;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window: this visit still works */ }
}

// The course for the language being learned. Progress is kept per language, so switching loses nothing.
export const course = () => state.courses[state.target] ||= freshCourse();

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

// ---- spaced repetition: five boxes, each with a longer gap ----
const GAP = [0, 1, 3, 7, 16, 35];
export function rate(key, knew) {
  const c = course().cards, box = knew ? Math.min((c[key]?.b ?? 0) + 1, 5) : 0;
  c[key] = { b: box, d: day(GAP[box]) }; save();
}
export const dueCards = () => Object.entries(course().cards).filter(([, c]) => c.d <= day()).map(([k]) => k);

// ---- word bank: { "text in the new language": {k: translation, p: pronunciation, at: date} } ----
export const inBank = t => t in course().bank;
export function keep(t, k, p = '') {
  if (!inBank(t)) course().bank[t] = { k, p, at: day() };
  course().cards['b:' + t] ||= { b: 0, d: day() }; save();
}
export function drop(t) { delete course().bank[t]; delete course().cards['b:' + t]; save(); }

// ---- backup ----
export const backup = () => JSON.stringify({ app: 'paralelo', ...state }, null, 1);
export function restore(json) {
  const s = JSON.parse(json);
  if (s.app !== 'paralelo' || typeof s.courses !== 'object') throw new Error('not a backup');
  delete s.app; replace(s);
}
export function replace(s = fresh()) { for (const k in state) delete state[k]; Object.assign(state, s); save(); }
