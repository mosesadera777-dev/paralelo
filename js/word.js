// Tap a word: what it means, what it is, why it looks like this. And "Why?": a whole sentence taken apart in colours.
// The data comes from tools/gloss.py: one item per written word, e.g. "Ot1f~ams^a5+...": role, part of speech, dictionary row, form, cause.
// A ' after the row: another word that means much the same as the entry.
import { t, T, K, P, words, links, joiner, trim, plain, first, target, known, map, BIG, POS, pairFile, pairData, ruleNos } from './content.js';
import { state } from './store.js';
import { $, $$, esc, tt, kt, tools, btn, wire, phon, phonOf, rich } from './ui.js';
import { gsap, arrive } from './motion.js';
import * as V from './verbs/index.js';
import { open } from './views/dialogs.js';
import { explainWord, explainSentence, hasAi } from './ai.js';

export const ROLES = ['S', 'V', 'O', 'C', 'A', 'N', 'Q', 'L', 'X'];
export const unpack = item => !item || item === '.' ? [] : item.split(/\+(?=[A-Z-][a-zA-Z?])/).map(p => {
  const m = p.match(/^(.)(.)(=?)([0-9a-z]*)('?)(?:~([^^]*))?(?:\^(.*))?$/); if (!m) return null;
  const n = m[4] ? parseInt(m[4], 36) : -1; return { role: m[1], pos: m[2], verb: m[3] ? n : -1, row: m[3] ? -1 : n, like: !!m[5], form: m[6] || '', cause: m[7] || '' };
}).filter(Boolean);
export const loadVerbs = () => Promise.all([V.load(state.target), V.load(state.known), V.loadAbout(state.target)]);

/** what a part is called and what it means: {base, k, pos, level} */
export function entry(x) {
  if (x.verb >= 0) { const a = V.list(state.target)[x.verb], b = V.list(state.known)[x.verb]; return a && { base: V.name(state.target, a), k: V.name(state.known, b), pos: t('verb'), lv: V.info()[x.verb][1], p: V.reading(state.target, a) }; }
  if (x.row >= 0) { const w = map.words[x.row]; return { base: T(BIG + x.row), k: K(BIG + x.row), pos: t(POS[x.pos === 'N' ? 'N' : w[3]] || 'phrase'), lv: w[1], p: phon(BIG + x.row) }; }
  return null;
}
/** zum, am: two small words, but often one meaning */
const once = l => l.filter(([p, e], i) => !e || l.findIndex(([q]) => q.row === p.row && q.verb === p.verb) === i);
const short = s => first(s).replace(/^(the|a|an|to|el|la|los|las|un|una|le|les|l'|une|der|die|das|ein|eine|o|os|as|um|uma) (?=\S)/i, '');
const CASE = 'ngdail', GEN = 'mfn';
/** "afs" -> "accusative, feminine, singular" ; "pres.3m" -> "present · he/she" */
export function formText(x) {
  const f = x.form; if (!f || f === 'aux' || f === 'svp') return f ? t('f_' + f) : '';
  if (x.pos === 'v' || /^[a-z\d]+\.\d|^(inf|part|ger)$/.test(f)) {
    const [tense, who] = f.split('.'); const name = t('n_' + tense); return who ? `${name === 'n_' + tense ? tense : name} · ${t('w_' + who.replace(/^3[mfn]$/, '3').replace(/^2[tu]$/, '2s'))}` : name;
  }
  const deg = /[+*]$/.test(f) ? f.at(-1) : '', [c, g, n] = f.replace(/[+*]$/, ''), out = [];
  if (c && CASE.includes(c)) out.push(t('c_' + c)); if (g && GEN.includes(g) && n !== 'p') out.push(t('g_' + g)); if (n === 's' && !out.length) out.push(t('n_s')); if (n === 'p') out.push(t('n_p')); if (n === 'd') out.push(t('n_d')); if (deg) out.push(t(deg === '+' ? 'n_cmp' : 'n_sup'));
  return out.join(', ');
}
/** "a5" -> "goes with Garten" */
function causeText(x, w) { const m = x.cause.match(/^([a-z])(\d*)$/); if (!m) return ''; const other = m[2] ? trim(w[+m[2]] || '') : ''; if (m[2] && !other) return ''; return t('y_' + m[1], { x: `<bdi class="tt" lang="${target().code}">${esc(other)}</bdi>` }); }

// ---------- the small window at the word ----------
let closePop = () => {};
export async function pop(el, ref, at) {
  closePop(); await loadVerbs(); const w = words(ref), word = trim(w[at]), parts = unpack(links(ref)[at]), box = document.createElement('div'); box.className = 'pop'; box.setAttribute('role', 'dialog');
  const spoken = target().code === 'ru' ? (P(ref).split(' ')[at] || '') : '', known_ = once(parts.map(p => [p, entry(p)]).filter(([, e]) => e));
  const main = known_[0]?.[1], mean = known_.length > 1 ? known_.map(([, e]) => short(e.k)).join(' + ') : main ? first(main.k) : '';      // Freitagabend: Friday + evening
  const block = ([p, e]) => `<div class="en">${kt(esc(e.k), 'mean', 'p')}<p class="meta"><b>${e.pos}</b> · ${e.lv}</p>${trim(plain(e.base)).toLowerCase() !== word.toLowerCase() ? `<p class="base">${t(p.like ? 'muchlike' : 'baseform')} ${tt(esc(e.base))}${e.p ? ` <span class="ph" dir="ltr">${esc(e.p)}</span>` : ''}</p>` : e.p ? `<p class="ph" dir="ltr">${esc(e.p)}</p>` : ''}${[formText(p), causeText(p, w)].filter(Boolean).length ? `<p class="fo">${[formText(p), causeText(p, w)].filter(Boolean).join(': ')}</p>` : ''}</div>`;
  box.innerHTML = `<div class="popin" data-t="${esc(word)}" data-k="${esc(mean)}" data-p="${esc(spoken ? phonOf(word, spoken) : '')}" data-s="${esc(main?.pos || '')}"><div class="ptop">${tt(esc(word), 'tx', 'p')}${tools(word, { say: false, save: !!main })}</div>
    ${known_.length ? known_.map(block).join('') : parts[0]?.pos === 'N' ? `<p class="meta"><b>${t('name')}</b></p>` : `<p class="nt">${t('noentry')}</p>${kt(esc(K(ref)), '', 'p')}`}
    <div class="pacts">${known_.filter(([p]) => p.verb >= 0).slice(0, 1).map(([p, e]) => `<a class="link" href="#verbs/${V.info()[p.verb][0]}">${t('fulltable')}${p.like ? `: ${tt(esc(e.base))}` : ''}</a>`).join('')}<button type="button" class="link" data-why>${t('whysent')}</button></div></div>`;
  document.body.append(box); el.classList.add('hit'); wire(box);
  const r = el.getBoundingClientRect(), W = Math.min(340, innerWidth - 24), H = box.firstElementChild.offsetHeight; box.style.width = W + 'px';
  const top = r.bottom + 10 + H > innerHeight && r.top > H + 80 ? r.top - H - 10 : r.bottom + 8; box.style.top = scrollY + top + 'px'; box.style.left = Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2)) + 'px';
  gsap.from(box.firstElementChild, { y: 10, scale: .94, duration: .28, ease: 'back.out(2)', clearProps: 'transform' });
  const off = e => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.contains(e.target)) closePop(); };
  closePop = () => { box.remove(); el.classList.remove('hit'); removeEventListener('pointerdown', off, true); removeEventListener('keydown', off, true); removeEventListener('hashchange', closePop); closePop = () => {}; };
  addEventListener('pointerdown', off, true); addEventListener('keydown', off, true); addEventListener('hashchange', closePop);
  $('[data-why]', box).onclick = () => { closePop(); why(ref); };
  if (!known_.length && parts[0]?.pos !== 'N' && await hasAi()) { const a = await explainWord(word, plain(T(ref))).catch(() => null); if (a?.text && box.isConnected) $('.nt', box).innerHTML = `${a.base ? tt(esc(a.base)) + ' · ' : ''}${kt(esc(a.text))}`; }
}

// ---------- why is this sentence the way it is ----------
/** the sentence in coloured pieces, each with its job written under it */
export function coloured(ref, small = false) {
  const w = words(ref), L = links(ref), out = []; let run = null;
  w.forEach((x, i) => {
    const role = unpack(L[i]).map(p => p.role).find(r => ROLES.includes(r)) || (/[\p{L}\p{N}]/u.test(x) ? '' : run?.role ?? ''); if (/[\p{L}\p{N}]/u.test(x) === false && run) { run.w.push(x); return; }
    if (run && run.role === role && !'NQ'.includes(role) && !/[.,;:!?…。，；：！？،؛؟]["”»']?$/.test(run.w.at(-1))) run.w.push(x); else out.push(run = { role, w: [x] });
  });
  return `<p class="roles tt ${small ? 'small' : ''}" lang="${target().code}" dir="${target().dir}">${out.map(r => `<span class="rl ${r.role ? 'r' + r.role : ''}"><span>${esc(r.w.join(joiner()))}</span>${r.role ? `<small lang="${known().code}">${t('r_' + r.role)}</small>` : ''}</span>`).join(joiner() || '')}</p>`;
}
/** the grammar points at work in a sentence: the trigger lines of the grammar book, tested by tools/build.py */
export const rulesFor = ref => { const G = pairData('grammar'); return ruleNos(ref).map(n => G[n]).filter(Boolean); };

export async function why(ref) {
  if (typeof ref !== 'number') return whyFree(ref);
  await Promise.all([loadVerbs(), pairFile('grammar')]); const w = words(ref), L = links(ref), text = plain(T(ref));
  const row = (x, i) => {
    const ps = unpack(L[i]), word = trim(x); if (!word) return '';
    const es = once(ps.map(p => [p, entry(p)])), mean = es.map(([p, e]) => e ? short(e.k) : p.pos === 'N' ? t('name') : '').filter(Boolean), note = es.map(([p]) => [formText(p), causeText(p, w)].filter(Boolean).join(': ')).filter(Boolean);
    const bases = es.map(([, e]) => e?.base).filter(Boolean), base = bases.length > 1 ? bases.map(b => first(b)).join(' + ') : bases[0], role = ps.map(p => p.role).find(r => ROLES.includes(r));
    return `<li class="${role ? 'r' + role : ''}"><span class="ww">${tt(esc(word))}${base && trim(plain(base)).toLowerCase() !== word.toLowerCase() ? tt(esc(base), 'bs') : ''}</span><span class="wm">${mean.length ? kt(esc(mean.join(' + '))) : ''}${note.length ? `<small>${note.join(' + ')}</small>` : ''}</span></li>`;
  };
  const rules = rulesFor(ref).slice(0, 6), p = phon(ref);
  const d = open(`<div data-i="${ref}"><h2>${t('whyt')}</h2>${coloured(ref)}${p ? `<p class="ph" dir="ltr">${esc(p)}</p>` : ''}${kt(esc(K(ref)), 'wk', 'p')}${tools(text, { say: false })}</div>
    <h3>${t('wordbyword')}</h3><ul class="wbw">${w.map(row).join('')}</ul>
    ${rules.length ? `<h3>${t('rulesat')}</h3><ul class="rules">${rules.map(g => `<li><a href="#book/grammar/${g.id}"><b>${esc(g.t)}</b><span>${rich(g.r, false)}</span></a></li>`).join('')}</ul>` : ''}<div class="aiw"></div>`, 'dlg-why');
  wire(d); arrive($$('.wbw li', d)); $$('.rules a', d).forEach(a => a.addEventListener('click', () => d.close()));
  moreFromClaude(d, text, K(ref));
}
/** sentences made by the verb hub: no word data, so the rules come from the verb itself, and more from Claude where he is there */
async function whyFree({ text, k }) {
  const d = open(`<div data-t="${esc(text)}" data-k="${esc(k || '')}"><h2>${t('whyt')}</h2>${tt(esc(text), 'tx big', 'p')}${k ? kt(esc(k), 'wk', 'p') : ''}${tools(text, { say: false })}</div><div class="aiw"></div>`, 'dlg-why'); wire(d); moreFromClaude(d, text, k, true);
}
async function moreFromClaude(d, text, k, now) {
  const box = $('.aiw', d); if (!await hasAi()) { if (now) box.innerHTML = `<p class="nt">${t('aifail')}</p>`; return; }
  const run = async () => { box.innerHTML = `<p class="wait">${t('thinking')}</p>`; const a = await explainSentence(text, k).catch(() => null); if (d.isConnected) box.innerHTML = a?.points?.length ? `<h3>${t('moreexpl')}</h3><ul class="ainotes">${a.points.map(x => `<li>${kt(esc(x))}</li>`).join('')}</ul>` : `<p class="nt">${t('aifail')}</p>`; };
  if (now) return run(); box.innerHTML = btn(t('moreexpl'), 'ai', 'line'); $('[data-act=ai]', box).onclick = run;
}
