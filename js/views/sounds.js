// Letters, stress and melody of the new language. One lesson = blocks: text, letters with an example word, pairs that sound alike, sentences with a melody line.
import { t, T, K, target, plain, first } from '../content.js';
import { $, $$, esc, tt, kt, pair, play, icon, rich } from '../ui.js';
import { table } from './lesson.js';
import { shuffle } from '../quiz.js';

/** the voice going up and down over a sentence: "2 2 3 1" = heights per word */
function curve(c) {
  const v = c.split(' ').map(Number), W = 300, H = 56, x = i => v.length < 2 ? W / 2 : 10 + i * (W - 20) / (v.length - 1), y = n => H - 8 - (n - 1) * (H - 16) / 3; let d = `M${x(0)} ${y(v[0])}`; for (let i = 1; i < v.length; i++) { const m = (x(i - 1) + x(i)) / 2; d += ` C${m} ${y(v[i - 1])} ${m} ${y(v[i])} ${x(i)} ${y(v[i])}`; }
  return `<svg class="curve" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
}
const WRITE = { ru: 1, ar: 1, zh: 1 };
export function soundsBody(s) {
  return s.i.map(x => x.k === 'b' ? kt(rich(x.b), 'gp', 'p') : x.k === 'r' ? `<div class="rulebox"><h2>${t('rule')}</h2>${kt(rich(x.b), '', 'p')}</div>` : x.k === 'h' ? `<h2 class="sub">${esc(x.b)}</h2>` : x.k === 'T' ? table(x) :
    x.k === 'l' ? `<div class="glyphs">${x.l.map(([ch, sound, ref, form]) => `<button type="button" class="glyph" data-say="${esc(ref ? first(T(ref)) : ch.split(' ')[0])}"><span class="gl tt" lang="${target().code}">${esc(ch)}</span><span class="sd" dir="ltr">${esc(sound)}</span>${form ? `<span class="fm2 tt" lang="${target().code}">${esc(form)}</span>` : ''}${ref ? tt(esc(first(T(ref)))) + kt(esc(first(K(ref)))) : ''}</button>`).join('')}</div>${WRITE[target().code] ? `<button type="button" class="btn line trace" data-act="trace">${icon.write}${t('trace')}</button>` : ''}` :
    x.k === 'm' ? `<div class="melos">${x.l.map(([ref, c]) => `<div class="melo">${curve(c)}${pair(ref)}</div>`).join('')}</div>` : `<div class="pairs">${x.l.map(r => pair(r)).join('')}</div>`).join('');
}
export function wireSounds(root) {
  $$('.glyph,.cell', root).forEach(b => { b.onclick = () => play(b, b.dataset.say); });
  $$('.trace', root).forEach(b => { b.onclick = async () => (await import('./trace.js')).trace([...b.previousElementSibling.querySelectorAll('.gl')].map(x => x.textContent)); });
}
/** which sound, which letter: questions from the letters of a lesson */
export function letterDrill(s) {
  const L = s.i.filter(x => x.k === 'l').flatMap(x => x.l), out = []; if (L.length < 5) return [];
  const opts = (a, all) => shuffle([a, ...shuffle([...new Set(all)].filter(x => x !== a)).slice(0, 3)]);
  shuffle(L).slice(0, 8).forEach(([ch, sound, ref], i) => {
    const word = ref ? first(T(ref)) : ch.split(' ')[0], big = ch.split(' ')[0];
    if (i % 2) out.push({ type: 'choose', big: true, prompt: big, t: `${big}${ref ? ' · ' + first(T(ref)) : ''}`, k: ref ? first(K(ref)) : sound, say: word, answer: sound, options: opts(sound, L.map(x => x[1])), ask: 'qsound' });
    else out.push({ type: 'listen', big: true, t: word, k: ref ? first(K(ref)) : sound, answer: big, options: opts(big, L.map(x => x[0].split(' ')[0])), ask: 'qletter' });
  });
  return out;
}

