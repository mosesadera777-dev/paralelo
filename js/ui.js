// Small building blocks shared by every screen.
import { course, save, extra, keep, drop, inBank, addXp } from './store.js';
import { t, T, K, P, raw, words, joiner, known, target, plain, sound } from './content.js';
import { speak, listen, canListen, compare, stopListening } from './voice.js';
import { gsap, right, wrong, follow } from './motion.js';
import { latin } from './roman.js';

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];

const line = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const icon = {
  listen: line('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="wv" d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path class="wv" d="M18.3 6.5a8 8 0 0 1 0 11"/>'),
  say: line('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'),
  save: line('<path d="M7 4h10v16l-5-4-5 4z"/>'),
  why: line('<path d="M9 9.200c.4-2.400 5.900-2.700 5.900.6 0 2-2.900 2-2.900 4.200M12 17.400v.1"/><circle cx="12" cy="12" r="9.200"/>'),
  close: line('<path d="M6 6l12 12M18 6L6 18"/>'),
  back: line('<path d="M14.5 5.5L8 12l6.5 6.5"/>'),
  more: line('<path d="M9.500 5.500L16 12l-6.500 6.500"/>'),
  find: line('<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>'),
  tick: line('<path d="M5 12.500l4.500 4.500L19 7.500"/>'),
  path: line('<path d="M8 21C8 15 5 14 5 9.500S8 3 8 3"/><path d="M16 21c0-6 3-7 3-11.500S16 3 16 3"/>'),
  practise: line('<rect x="4" y="7" width="11" height="13" rx="2"/><path d="M9 4h9a2 2 0 0 1 2 2v10"/>'),
  book: line('<path d="M6 4h11a2 2 0 0 1 2 2v14H7.500A2.500 2.500 0 0 1 5 17.500V5a1 1 0 0 1 1-1zM5 17.500A2.500 2.500 0 0 1 7.500 15H19M9 8h6"/>'),
  library: line('<path d="M5 5.500c3-1 5.500-.5 7 1 1.500-1.500 4-2 7-1V18c-3-1-5.500-.5-7 1-1.500-1.500-4-2-7-1zM12 6.500V19"/>'),
  verbs: line('<path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/>'),
  helper: line('<path d="M4 5h16v11h-8l-4 4v-4H4z"/><path d="M10 8.800c.3-1.300 3.800-1.500 3.800.4 0 1.300-1.800 1.300-1.800 2.500M12 13.800v.1"/>'),
  you: line('<circle cx="12" cy="8" r="4"/><path d="M4.500 20c1-4.500 4-6 7.500-6s6.500 1.500 7.500 6"/>'),
  // kinds of lesson
  sounds: line('<path d="M5 19l5-13 5 13M7 14.500h6M17 11.500c4-1 3.500 1.500 3.500 7.500-3 0-4.500-.5-4.500-2.200 0-2 2-2.300 4.500-2.300"/>'),
  deck: line('<rect x="4" y="7" width="11" height="13" rx="2"/><path d="M9 4h9a2 2 0 0 1 2 2v10"/>'),
  grammar: line('<path d="M4 6h7v5H4zM13 6h7v5h-7zM4 14h10v5H4zM16.500 16.500h3.500"/>'),
  dialogue: line('<path d="M3 5h11v8H8l-3 3v-3H3z"/><path d="M17 9h4v8h-2v3l-3-3h-6v-1"/>'),
  story: line('<path d="M5 5.500c3-1 5.500-.5 7 1 1.500-1.500 4-2 7-1V18c-3-1-5.500-.5-7 1-1.500-1.500-4-2-7-1zM12 6.500V19"/>'),
  culture: line('<path d="M4 10h13v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 11h2a2 2 0 0 1 0 4h-2M8 3v3M13 3v3"/>'),
  role: line('<path d="M12 21v-7M12 14c0-4-6-3-6-8M12 14c0-4 6-3 6-8M3.500 8.500L6 5.500l2.500 3M15.500 8.500L18 5.500l2.500 3"/>'),
  write: line('<path d="M5 19l1-4L16.500 4.500l3 3L9 18zM14.500 6.500l3 3M5 21.500h14"/>'),
  test: line('<path d="M6 3h12v18l-6-3.500L6 21zM9.500 9.500l2 2 3.500-3.500"/>'),
  exam: line('<circle cx="12" cy="9.500" r="6"/><path d="M8.500 14.500L7 21.500l5-2.500 5 2.500-1.500-7M9.500 9.500l2 2 3-3.500"/>'),
  song: line('<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>'),
  poem: line('<path d="M5 6h11M5 10h8M5 14h11M5 18h6M20 4c-3 3-4 8-4 14"/>'),
  tale: line('<path d="M12 3c-5 3-6 8-5 13h10c1-5 0-10-5-13zM9 16l-2 5M15 16l2 5M12 8v3"/>'),
  twister: line('<path d="M4 7h16M6 11h12M8 15h8M11 19h3"/>'),
  play: line('<path d="M8 5.500v13l10.500-6.500z"/>'),
  stop: line('<rect x="7" y="7" width="10" height="10" rx="1.500"/>'),
};
icon.vkind = icon.verbs; icon.talk = icon.dialogue; icon.proverbs = icon.culture; icon.script = icon.sounds;

/** Text in the language being learned / the known language, with the right lang and direction. */
export const tt = (s, cls = '', tag = 'span', attr = '') => `<${tag} class="tt ${cls}" lang="${target().code}" dir="${target().dir}" ${attr}>${s}</${tag}>`;
export const kt = (s, cls = '', tag = 'span') => `<${tag} class="kt ${cls}" lang="${known().code}" dir="${known().dir}">${s}</${tag}>`;
export const btn = (label, act, cls = '', more = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${more}>${label}</button>`;

// Pronunciation shows by itself in A1 and A2; the learner's own choice wins after that
let level = 'A1';
export const setLevel = lv => { level = lv; };
export const showsP = (lv = level) => course().showP ?? ['A1', 'A2'].includes(lv);
/** the line under the text: pinyin, Latin letters or phonetic signs */
export const phon = ref => { const p = P(ref); return target().code === 'ru' ? latin(p) : p; };
export const phonOf = (text, p) => target().code === 'ru' ? latin(p || text) : p || '';

/** A sentence with every word clickable. mark = [from, to] numbers of words to highlight */
export function wordLine(ref, mark) {
  const w = words(ref), stress = target().code === 'ru' && showsP() ? P(ref).split(' ') : [];
  return w.map((x, i) => { const s = stress.length === w.length ? stress[i] : x, on = mark && i >= mark[0] && i <= mark[1]; return /[\p{L}\p{N}]/u.test(x) ? `<span class="wd ${on ? 'mk' : ''}" data-w="${i}">${esc(s)}</span>` : esc(s); }).join(joiner());
}
/** The heart of the app: one line in both languages with listen, slow, say, save and why. */
export function pair(ref, { cls = '', html, mark, why = true } = {}) {
  const p = phon(ref), text = plain(T(ref));
  return `<div class="pair ${cls}" data-i="${ref}"><div class="side a">${tt(html || wordLine(ref, mark), 'tx', 'p')}${p ? `<p class="ph" dir="ltr">${esc(p)}</p>` : ''}</div>
    <div class="side b">${kt(esc(K(ref)), 'veil', 'p')}</div>${tools(text, { why: why && /[\s\u200b]/.test(raw(ref)) })}</div>`;
}
/** the same for text that has no number: verb sentences, answers from the helper */
export const freePair = ({ t: text, r = '', k = '' }, cls = '', why = false) => `<div class="pair ${cls}" data-t="${esc(text)}" data-k="${esc(k)}" data-p="${esc(r)}"><div class="side a">${tt(esc(text), 'tx', 'p')}${r ? `<p class="ph" dir="ltr">${esc(r)}</p>` : ''}</div>${k ? `<div class="side b">${kt(esc(k), 'veil', 'p')}</div>` : ''}${tools(text, { why })}</div>`;
const ic = (act, label, inner, cls = '') => `<button type="button" class="ic ${cls}" data-act="${act}" aria-label="${label}" title="${label}">${inner}</button>`;
export const tools = (text, { say = true, why = false, save: keepIt = true } = {}) => `<div class="tools">${ic('hear', t('listen'), icon.listen)}${ic('slow', t('slow'), '0.7×', 'slow')}${say ? ic('say', t('say'), icon.say) : ''}${keepIt ? ic('keep', t('save'), icon.save, inBank(text) ? 'on' : '') : ''}${why ? ic('why', t('why'), icon.why, 'wy') : ''}</div>`;

/** The pair of speech-bubble characters, Para and Lelo. */
export const duo = (cls = '') => `<div class="duo ${cls}" aria-hidden="true"><i class="ch para"><b class="ey"><u class="pu"></u></b><b class="ey"><u class="pu"></u></b></i><i class="ch lelo"><b class="ey"><u class="pu"></u></b><b class="ey"><u class="pu"></u></b></i></div>`;
/** Two circles, one per ink. value 0 = side by side, 1 = in line. */
export const reg = (value, inner = '', cls = '') => `<span class="reg ${cls}" style="--v:${value}"><i></i><i></i><b>${inner}</b></span>`;
export const num = (s, o = 4) => `<b class="num" style="--o:${o}px" data-x="${s}">${s}</b>`;

export function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  gsap.fromTo(el, { y: 20 }, { y: 0, duration: .4, ease: 'back.out(2)' });
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 4200);
}

/** Plays a text from a button: the button pulses, the line lights up word by word. */
const told = new Set(); // a line that plays by itself mentions a missing voice only once
export async function play(button, text, rate = 1, lineEl, code, auto = false) {
  const f = follow(lineEl, plain(text)); button?.classList.add('busy');
  const ok = await speak(text, { rate, onWord: f.at, code });
  f.stop(); button?.classList.remove('busy'); if (!ok && !(auto && told.has(code))) { told.add(code); toast(t('novoice')); }
  return ok;
}

const praised = new Set();
/** "Say it": listens, marks every word, and falls back to compare-by-ear where the browser can't listen. Resolves the score. */
export async function sayIt(button, text, box) {
  let out = $('.sayout', box); if (!out) { out = document.createElement('div'); out.className = 'sayout'; out.setAttribute('role', 'status'); box.append(out); }
  if (button.classList.contains('rec')) return stopListening();
  const cannot = () => { out.innerHTML = `<p>${t('nomic')}</p>`; };
  if (!canListen()) return cannot();
  button.classList.add('rec'); out.innerHTML = `<p>${t('listening')}</p>`;
  const r = await listen(); button.classList.remove('rec');
  if (r.error === 'refused') return cannot();
  if (r.error) { out.innerHTML = `<p>${t('nosound')}</p>`; return; }
  const best = r.all.map(a => ({ ...compare(text, a), a })).sort((x, y) => y.score - x.score)[0], good = best.score >= .8;
  out.innerHTML = `${tt(best.marks.map(m => `<span class="${m.ok ? 'ok' : 'no'}">${esc(m.w)}</span>`).join(joiner()), 'said', 'p')}<p><b>${t(good ? 'great' : 'close2')}</b> ${t('heard', { x: `<bdi>${esc(best.a)}</bdi>` })}</p>`;
  (good ? right : wrong)(out);
  if (good && !praised.has(text)) { praised.add(text); addXp(5); }
  return best.score;
}

/** A phrase of the new language as it stands in a rule or table: [text, pronunciation]. *part* = highlighted, Russian gets its stress marks. */
export function phrase(x) {
  const r = sound(x), ru = target().code === 'ru'; let s = x;
  if (ru && r.replace(/\u0301/g, '') === x.replace(/\*/g, '')) { let i = 0; s = ''; for (const c of x) { if (c === '*') { s += c; continue; } s += r[i++]; if (r[i] === '\u0301') s += r[i++]; } }
  return [esc(s).replace(/\*([^*]+)\*/g, '<mark>$1</mark>'), r ? `<i class="rp" dir="ltr">${esc(ru ? latin(r) : r)}</i>` : ''];
}
const aloud = x => /\p{L}/u.test(x) && !/^[-–ـ]|[-–ـ]$|[…+→=/]/.test(x);
/** An explanation with *phrases* of the new language in it: each can be heard with a tap (not inside a link: tap = false). */
export const rich = (s, tap = true) => s.split(/\*([^*]+)\*/).map((x, i) => {
  if (i % 2 === 0) return esc(x);
  const [a, p] = phrase(x); return `<bdi class="tt${tap && aloud(x) ? ' sayp" role="button" tabindex="0" data-say="' + esc(x) : ''}" lang="${target().code}">${a}</bdi>${p}`;
}).join('');
document.addEventListener('click', e => { const p = e.target.closest?.('.sayp'); if (p) play(p, p.dataset.say); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('sayp')) { e.preventDefault(); e.target.click(); } });

/** One listener per screen handles the buttons that look the same everywhere. */
export function wire(root) {
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'), wd = e.target.closest('.wd'), veil = e.target.closest('.veil');
    if (wd && !b && !e.target.closest('.nopop')) { const box = wd.closest('[data-i]'); if (box) (await import('./word.js')).pop(wd, +box.dataset.i, +wd.dataset.w); return; }
    if (!b) { if (veil?.closest('.hidek')) veil.classList.toggle('open'); return; }
    const box = b.closest('[data-i],[data-t]'); if (!box || !root.contains(box)) return;
    const ref = box.dataset.i ? +box.dataset.i : null, text = box.dataset.t ?? plain(T(ref)), tx = $('.tx', box), act = b.dataset.act;
    if (act === 'hear') play(b, text, 1, tx);
    if (act === 'slow') play(b, text, .7, tx);
    if (act === 'say') sayIt(b, text, box);
    if (act === 'why') (await import('./word.js')).why(ref ?? { text, k: box.dataset.k });
    if (act === 'keep') {
      if (inBank(text)) drop(text); else { keep(text, box.dataset.k ?? K(ref), box.dataset.p ?? (ref !== null ? phon(ref) : ''), box.dataset.s || ''); toast(t('kept')); }
      const on = inBank(text); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      gsap.fromTo(b, { scale: .7 }, { scale: 1, duration: .5, ease: 'elastic.out(1.2,.4)', clearProps: 'transform' });
    }
  });
}

/** Translation and pronunciation switches, remembered per course. */
export function switches(root, lv = level) {
  level = lv; const c = course();
  const apply = () => { root.classList.toggle('hidek', !c.showK); root.classList.toggle('hidep', !showsP(lv)); };
  apply();
  return {
    html: `<div class="sw"><label><input type="checkbox" class="sw-k" ${c.showK ? 'checked' : ''}><i></i>${t('showtr')}</label><label><input type="checkbox" class="sw-p" ${showsP(lv) ? 'checked' : ''}><i></i>${t('showph')}</label></div>`,
    bind(el = root) {
      $('.sw-k', el)?.addEventListener('change', e => { c.showK = e.target.checked; save(); $$('.veil.open', root).forEach(v => v.classList.remove('open')); apply(); if (!c.showK) toast(t('peek')); });
      $('.sw-p', el)?.addEventListener('change', e => { c.showP = e.target.checked; save(); apply(); if (target().code === 'ru') $$('.pair[data-i] .tx', root).forEach(x => { x.innerHTML = wordLine(+x.closest('[data-i]').dataset.i); }); });
    },
  };
}

/** Saves a file: a normal download on a website, Claude's save dialog inside claude.ai, the clipboard as a last resort. */
export async function saveFile(name, data, type = 'text/plain') {
  const downloads = await extra('downloads');
  if (downloads) { try { await downloads.save({ filename: name, data }); } catch (e) { if (e?.code !== 'declined') await copy(data); } return; }
  if (window.claude) return copy(data);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: type + ';charset=utf-8' })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function copy(data) { try { await navigator.clipboard.writeText(data); toast(t('copied')); } catch { /* the browser said no */ } }
