// Small building blocks shared by every screen.
import { course, save, extra, keep, drop, inBank, addXp } from './store.js';
import { t, T, K, P, known, target } from './content.js';
import { speak, listen, canListen, compare, stopListening } from './voice.js';
import { gsap, right, wrong, follow } from './motion.js';

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];

const line = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const icon = {
  listen: line('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="wv" d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path class="wv" d="M18.3 6.5a8 8 0 0 1 0 11"/>'),
  say: line('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'),
  save: line('<path d="M7 4h10v16l-5-4-5 4z"/>'),
  close: line('<path d="M6 6l12 12M18 6L6 18"/>'),
  back: line('<path d="M14.5 5.5L8 12l6.5 6.5"/>'),
  path: line('<path d="M8 21C8 15 5 14 5 9.5S8 3 8 3"/><path d="M16 21c0-6 3-7 3-11.5S16 3 16 3"/>'),
  practise: line('<rect x="4" y="7" width="11" height="13" rx="2"/><path d="M9 4h9a2 2 0 0 1 2 2v10"/>'),
  words: line('<path d="M5 5.5c3-1 5.5-.5 7 1 1.5-1.5 4-2 7-1V18c-3-1-5.5-.5-7 1-1.5-1.5-4-2-7-1zM12 6.5V19"/>'),
  verbs: line('<path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/>'),
  helper: line('<path d="M4 5h16v11h-8l-4 4v-4H4z"/><path d="M10 8.800c.3-1.3 3.8-1.5 3.8.4 0 1.3-1.8 1.3-1.8 2.5M12 13.800v.1"/>'),
  you: line('<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1-4.5 4-6 7.5-6s6.5 1.5 7.5 6"/>'),
  // kinds of lesson
  script: line('<path d="M5 19l5-13 5 13M7 14.5h6M17 11.5c4-1 3.5 1.5 3.5 7.5-3 0-4.5-.5-4.5-2.2 0-2 2-2.3 4.5-2.3"/>'),
  deck: line('<rect x="4" y="7" width="11" height="13" rx="2"/><path d="M9 4h9a2 2 0 0 1 2 2v10"/>'),
  grammar: line('<path d="M5 7h14M5 12h6M14 12h5M5 17h14"/>'),
  dialogue: line('<path d="M3 5h11v8H8l-3 3v-3H3z"/><path d="M17 9h4v8h-2v3l-3-3h-6v-1"/>'),
  story: line('<path d="M5 5.5c3-1 5.5-.5 7 1 1.5-1.5 4-2 7-1V18c-3-1-5.5-.5-7 1-1.5-1.5-4-2-7-1zM12 6.5V19"/>'),
  culture: line('<path d="M4 10h13v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 11h2a2 2 0 0 1 0 4h-2M8 3v3M13 3v3"/>'),
};
icon.vkind = icon.verbs;

/** Text in the language being learned / the known language, with the right lang and direction. */
export const tt = (s, cls = '', tag = 'span') => `<${tag} class="tt ${cls}" lang="${target().code}" dir="${target().dir}">${s}</${tag}>`;
export const kt = (s, cls = '', tag = 'span') => `<${tag} class="kt ${cls}" lang="${known().code}" dir="${known().dir}">${s}</${tag}>`;
export const btn = (label, act, cls = '', extra = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;

// Pronunciation shows by itself in A1 and A2 lessons; the learner's own choice wins after that
export const showsP = level => course().showP ?? ['A1', 'A2'].includes(level);

/** The heart of the app: one line in both languages with listen, slow, say and save. */
export function pair(i, { cls = '', html } = {}) {
  const text = T(i), p = P(i);
  return `<div class="pair ${cls}" data-i="${i}"><div class="side a">${tt(html || esc(text), 'tx', 'p')}${p ? `<p class="ph" dir="ltr">${esc(p)}</p>` : ''}</div>
    <div class="side b">${kt(esc(K(i)), 'veil', 'p')}</div>${tools(text)}</div>`;
}
export const tools = (text, say = true) => `<div class="tools"><button type="button" class="ic" data-act="hear" aria-label="${t('listen')}" title="${t('listen')}">${icon.listen}</button>
  <button type="button" class="ic slow" data-act="slow" aria-label="${t('slow')}" title="${t('slow')}">0.7×</button>
  ${say ? `<button type="button" class="ic" data-act="say" aria-label="${t('say')}" title="${t('say')}">${icon.say}</button>` : ''}
  <button type="button" class="ic ${inBank(text) ? 'on' : ''}" data-act="keep" aria-pressed="${inBank(text)}" aria-label="${t('save')}" title="${t('save')}">${icon.save}</button></div>`;

/** The pair of speech-bubble characters, Para and Lelo. */
export const duo = (cls = '') => `<div class="duo ${cls}" aria-hidden="true"><i class="ch para"><b class="ey"><u class="pu"></u></b><b class="ey"><u class="pu"></u></b></i><i class="ch lelo"><b class="ey"><u class="pu"></u></b><b class="ey"><u class="pu"></u></b></i></div>`;
/** Two circles, one per ink. value 0 = side by side, 1 = in line. */
export const reg = (value, inner = '', cls = '') => `<span class="reg ${cls}" style="--v:${value}"><i></i><i></i><b>${inner}</b></span>`;

export function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  gsap.fromTo(el, { y: 20 }, { y: 0, duration: .4, ease: 'back.out(2)' });
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 4200);
}

/** Plays a text from a button: the button pulses, the line lights up word by word. */
export async function play(button, text, rate = 1, lineEl) {
  const f = follow(lineEl, text); button?.classList.add('busy');
  const ok = await speak(text, { rate, onWord: f.at });
  f.stop(); button?.classList.remove('busy'); if (!ok) toast(t('novoice'));
  return ok;
}

const praised = new Set();
/** "Say it": listens, marks every word, and falls back to compare-by-ear where the browser can't listen. */
async function say(button, text, box) {
  let out = $('.sayout', box); if (!out) { out = document.createElement('div'); out.className = 'sayout'; out.setAttribute('role', 'status'); box.append(out); }
  if (button.classList.contains('rec')) return stopListening();
  const cannot = () => { out.innerHTML = `<p>${t('nomic')}</p>`; };
  if (!canListen()) return cannot();
  button.classList.add('rec'); out.innerHTML = `<p>${t('listening')}</p>`;
  const r = await listen(); button.classList.remove('rec');
  if (r.error === 'refused') return cannot();
  if (r.error) { out.innerHTML = `<p>${t('nosound')}</p>`; return; }
  const best = r.all.map(a => ({ ...compare(text, a), a })).sort((x, y) => y.score - x.score)[0], good = best.score >= .8;
  out.innerHTML = `${tt(best.marks.map(m => `<span class="${m.ok ? 'ok' : 'no'}">${esc(m.w)}</span>`).join(target().code === 'zh' ? '' : ' '), 'said', 'p')}<p><b>${t(good ? 'great' : 'close2')}</b> ${t('heard', { x: `<bdi>${esc(best.a)}</bdi>` })}</p>`;
  (good ? right : wrong)(out);
  if (good && !praised.has(text)) { praised.add(text); addXp(5); }
}

/** One listener per screen handles the buttons that look the same everywhere. */
export function wire(root) {
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'), veil = e.target.closest('.veil');
    if (!b) { if (veil?.closest('.hidek')) veil.classList.toggle('open'); return; }
    const box = b.closest('[data-i],[data-t]'); if (!box) return;
    const text = box.dataset.t ?? T(+box.dataset.i), tx = $('.tx', box);
    if (b.dataset.act === 'hear') play(b, text, 1, tx);
    if (b.dataset.act === 'slow') play(b, text, .7, tx);
    if (b.dataset.act === 'say') say(b, text, box);
    if (b.dataset.act === 'keep') {
      if (inBank(text)) drop(text); else keep(text, box.dataset.k ?? K(+box.dataset.i), box.dataset.p ?? (box.dataset.i ? P(+box.dataset.i) : ''));
      const on = inBank(text); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      gsap.fromTo(b, { scale: .7 }, { scale: 1, duration: .5, ease: 'elastic.out(1.2,.4)', clearProps: 'transform' });
    }
  });
}

/** Translation and pronunciation switches, remembered per course. */
export function switches(root, level) {
  const c = course(), apply = () => { root.classList.toggle('hidek', !c.showK); root.classList.toggle('hidep', !showsP(level)); };
  apply();
  return {
    html: `<div class="sw"><label><input type="checkbox" id="sw-k" ${c.showK ? 'checked' : ''}><i></i>${t('showtr')}</label><label><input type="checkbox" id="sw-p" ${showsP(level) ? 'checked' : ''}><i></i>${t('showph')}</label></div>`,
    bind(el) {
      $('#sw-k', el)?.addEventListener('change', e => { c.showK = e.target.checked; save(); $$('.veil.open', root).forEach(v => v.classList.remove('open')); apply(); if (!c.showK) toast(t('peek')); });
      $('#sw-p', el)?.addEventListener('change', e => { c.showP = e.target.checked; save(); apply(); });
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
