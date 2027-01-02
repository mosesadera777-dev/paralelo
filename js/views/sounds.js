// Letters, stress and melody of the new language. One lesson = blocks: text, letters with an example word, pairs that sound alike, sentences with a melody line.
import { t, T, K, target, plain, first } from '../content.js';
import { $, $$, esc, tt, kt, pair, play, phon, icon, rich } from '../ui.js';
import { table } from './lesson.js';
import { shuffle } from '../quiz.js';

/** the voice going up and down over a sentence: "2 2 3 1" = heights per word */
function curve(c) {
  const v = c.split(' ').map(Number), W = 300, H = 56, x = i => v.length < 2 ? W / 2 : 10 + i * (W - 20) / (v.length - 1), y = n => H - 8 - (n - 1) * (H - 16) / 3; let d = `M${x(0)} ${y(v[0])}`; for (let i = 1; i < v.length; i++) { const m = (x(i - 1) + x(i)) / 2; d += ` C${m} ${y(v[i - 1])} ${m} ${y(v[i])} ${x(i)} ${y(v[i])}`; }
  return `<svg class="curve" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
}
/** letters worth tracing with the finger: only those of a script that is new to the learner, never pinyin */
const SCRIPT = { ru: /\p{Script=Cyrillic}/u, ar: /\p{Script=Arabic}/u, zh: /\p{Script=Han}/u }, traced = l => SCRIPT[target().code]?.test(l[0][0]);
export function soundsBody(s) {
  return s.i.map(x => x.k === 'b' ? kt(rich(x.b), 'gp', 'p') : x.k === 'r' ? `<div class="rulebox"><h2>${t('rule')}</h2>${kt(rich(x.b), '', 'p')}</div>` : x.k === 'h' ? `<h2 class="sub">${esc(x.b)}</h2>` : x.k === 'T' ? table(x) :
    x.k === 'l' ? `<div class="glyphs">${x.l.map(([ch, sound, ref, form]) => `<button type="button" class="glyph" data-say="${esc(ref ? first(T(ref)) : ch.split(' ')[0])}"><span class="gl tt" lang="${target().code}">${esc(ch)}</span><span class="sd" dir="ltr">${esc(sound)}</span>${form ? `<span class="fm2 tt" lang="${target().code}">${esc(form)}</span>` : ''}${ref ? tt(esc(first(T(ref)))) + kt(esc(first(K(ref)))) : ''}</button>`).join('')}</div>${traced(x.l) ? `<button type="button" class="btn line trace" data-act="trace">${icon.write}${t('trace')}</button>` : ''}` :
    x.k === 'm' ? `<div class="melos">${x.l.map(([ref, c]) => `<div class="melo">${curve(c)}${pair(ref)}</div>`).join('')}</div>` : `<div class="pairs">${x.l.map(r => pair(r)).join('')}</div>`).join('');
}
export function wireSounds(root) {
  $$('.glyph,.cell', root).forEach(b => { b.onclick = () => play(b, b.dataset.say); });
  $$('.trace', root).forEach(b => { b.onclick = async () => { const hand = target().code === 'ru' && $$('.fm2', b.previousElementSibling); (await import('./trace.js')).trace((hand?.length ? hand : $$('.gl', b.previousElementSibling)).map(x => x.textContent), !!hand?.length); }; });
}
/** which sound, which letter: questions from the letters of a lesson */
export function letterDrill(s) {
  const L = s.i.filter(x => x.k === 'l').flatMap(x => x.l), out = []; if (L.length < 5) return [];
  const big = x => x[0].split(' ')[0], pick = (right, wrong) => shuffle([right, ...shuffle([...new Set(wrong)].filter(x => x !== right)).slice(0, 3)]);
  shuffle(L).slice(0, 8).forEach((x, i) => {
    const [, sound, ref] = x, word = ref ? first(T(ref)) : big(x), flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), bare = flat(word + ' ' + (ref ? phon(ref) : ''));
    const other = L.filter(y => y[1] !== sound && big(y) !== big(x) && (i % 2 || !y[0].split(' ').some(c => bare.includes(flat(c))))); if (new Set(other.map(big)).size < 2) return;       // "ee" and "ea" sound the same: never ask to tell them apart ; nor two letters of the same word
    if (i % 2) out.push({ type: 'choose', big: true, prompt: big(x), t: `${big(x)}${ref ? ' · ' + first(T(ref)) : ''}`, k: ref ? first(K(ref)) : sound, say: word, answer: sound, options: pick(sound, other.map(y => y[1])), ask: 'qsound' });
    else out.push({ type: 'listen', big: true, t: word, k: ref ? first(K(ref)) : sound, answer: big(x), options: pick(big(x), other.map(big)), ask: 'qletter' });
  });
  return out;
}

