// Exercises. The first half writes questions from lessons, words, verbs and grammar points; the second half plays them.
// Kinds: choose (meaning), pick (the right words), listen, gap, build (word order), match (pairs), type (write it), tf (true or false).
import { state, course, verbAnswer } from './store.js';
import { t, T, K, words, links, items, joiner, trim, plain, first, target, map, wordInfo, wordsOf, drillable, units, LEVELS } from './content.js';
import { $, $$, esc, tt, kt, btn, icon, play, duo, phon } from './ui.js';
import { gsap, Flip, right, wrong, mood } from './motion.js';
import { hush, distance } from './voice.js';
import { unpack } from './word.js';
import * as V from './verbs/index.js';

export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = a => a[Math.random() * a.length | 0];
const uniq = a => [...new Set(a.filter(Boolean))], low = s => s.toLowerCase();
/** the answer and up to three others that differ from it, all with a capital letter or none */
const options = (answer, others, n = 3) => {
  const seen = new Set([low(answer)]), out = [], big = /^\p{Lu}/u.test(answer) && target().code !== 'de';
  for (const o of uniq(others)) if (!seen.has(low(o)) && out.length < n) { seen.add(low(o)); out.push(big ? o[0].toUpperCase() + o.slice(1) : o); }
  return shuffle([answer, ...out]);
};
const isWord = ref => map.chunks[ref / 10000 | 0] === 'dict';

// ---------- writing questions ----------
const base = ref => ({ ref, t: plain(T(ref)), k: K(ref), p: phon(ref) });
/** wrong answers for a word: same part of speech, near level */
function sameKind(ref) {
  const w = wordInfo(ref); if (!w) return []; const at = LEVELS.indexOf(w[1]);
  return shuffle(wordsOf(x => x[3] === w[3] && LEVELS.indexOf(x[1]) <= at + 1 && x[0] !== w[0])).slice(0, 12);
}
const choose = (ref, pool) => ({ ...base(ref), type: 'choose', answer: K(ref), options: options(K(ref), shuffle(pool).map(K)) });
const pickT = (ref, pool) => ({ ...base(ref), type: 'pick', answer: plain(T(ref)), options: options(plain(T(ref)), shuffle(pool).map(x => plain(T(x)))) });
const hear = (ref, pool) => ({ ...choose(ref, pool), type: 'listen' });
const typed = ref => ({ ...base(ref), type: 'type', answer: first(T(ref)) });
const tf = (ref, yes) => ({ ...base(ref), type: 'tf', answer: yes ? '+' : '-', options: ['+', '-'] });
const match = refs => { const seen = new Set(), l = refs.filter(r => { const a = low(first(T(r))), b = low(first(K(r))); if (seen.has(a) || seen.has(b)) return false; seen.add(a); seen.add(b); return true; }).slice(0, 5); return l.length < 4 ? null : { type: 'match', pairs: l.map(r => [first(T(r)), first(K(r)), r]), t: '', k: '' }; };

/** cuts one word out of a sentence: {before, answer, after} */
function cut(ref, from, to = from) {
  const w = words(ref), j = joiner(), x = w.slice(from, to + 1).join(j), core = trim(x), at = x.indexOf(core);
  return { before: w.slice(0, from).join(j) + (from ? j : '') + x.slice(0, at), answer: core, after: x.slice(at + core.length) + (to < w.length - 1 ? j : '') + w.slice(to + 1).join(j) };
}
/** a verb form left out; the wrong answers are other forms of the same verb */
export function verbGap(ref) {
  const L = links(ref), w = words(ref), can = [];
  L.forEach((x, i) => { const p = unpack(x); if (p.length === 1 && p[0].verb >= 0 && /^[a-z\d]+\.\d/.test(p[0].form)) can.push([i, p[0]]); });
  for (const [i, p] of shuffle(can)) {
    const cell = V.list(state.target)[p.verb], c = V.conj(state.target, cell), [tense, who] = p.form.split('.'), c1 = cut(ref, i), forms = c?.t?.[tense]; if (!forms) continue;
    const flat = f => [].concat(f || []).flatMap(y => String(y).split(/\s*[/,;]\s*/)), one = f => flat(f).filter(y => y && y !== '-' && !/\s/.test(y)), mine = one(forms); if (!mine.some(f => low(f) === low(c1.answer))) continue;
    const others = [...shuffle(mine).slice(0, 2), ...shuffle(Object.entries(c.t).filter(([k]) => k !== tense && !['imp', 'impn', 'pass', 'passp'].includes(k)).flatMap(([, f]) => one(f))).slice(0, 5), ...one([].concat(c.inf || []))];
    const o = options(c1.answer, others.map(x => low(c1.answer) === c1.answer ? low(x) : x)); if (o.length < 3) continue;
    return { ...base(ref), type: 'gap', ...c1, options: o, hint: `${tt(esc(V.name(state.target, cell)))} · ${esc(tenseName(tense))}`, verb: [V.info()[p.verb][0], tense] };
  }
  return null;
}
export const tenseName = id => { const s = t('n_' + id); return s === 'n_' + id ? id : s; };
/** any other word left out */
function gap(ref, pool) {
  const w = words(ref), L = links(ref), ok = w.map((x, i) => [i, unpack(L[i])[0]]).filter(([i, p]) => p && (p.row >= 0 || p.verb >= 0) && 'navdrcqP'.includes(p.pos) && trim(w[i]).length > (target().code === 'zh' ? 0 : 2)); if (w.length < 3 || !ok.length) return null;
  const good = ok.filter(([, p]) => 'nav'.includes(p.pos)), [i, p] = pick(good.length ? good : ok), c = cut(ref, i), near = shuffle(pool.filter(r => r !== ref)).flatMap(r => { const M = links(r); return words(r).map((x, n) => [trim(x), unpack(M[n])[0]]).filter(([x, q]) => x && q && q.pos === p.pos && (q.row !== p.row || q.verb !== p.verb)).map(([x]) => x); });
  const mine = new Set(w.map(x => low(trim(x)))), o = options(c.answer, uniq(near).filter(x => !mine.has(low(x)))); return o.length < 3 ? null : { ...base(ref), type: 'gap', ...c, options: o };
}
export function build(ref) {
  let w = words(ref).filter(x => /[\p{L}\p{N}]/u.test(x)); const zh = target().code === 'zh'; if (w.length < 3 || w.length > 16) return null;
  while (w.length > 8) { let at = 0, best = 1e9; for (let n = 0; n < w.length - 1; n++) { const len = w[n].length + w[n + 1].length; if (len < best) { best = len; at = n; } } w.splice(at, 2, w[at] + joiner() + w[at + 1]); }      // long sentences: neighbours stick together
  w = w.map(x => x.replace(/^[«„“"¡¿(]+\s?|[\s]*[»“”"!?.,;:。，！？；：؟،؛)]+$/gu, '')).filter(Boolean); if (w.length < 3) return null;
  let mix = shuffle(w); if (mix.join() === w.join()) mix = [...w].reverse(); return { ...base(ref), type: 'build', answer: w, tiles: mix, zh };
}
/** the part a grammar rule is about, left out */
export function ruleGap(g, [ref, from, to]) {
  const c = cut(ref, from, to), set = (g.g || []).find(s => s.some(x => low(x) === low(c.answer))) || []; let others = set.filter(x => low(x) !== low(c.answer));
  if (others.length < 2) others = [...others, ...shuffle(g.at || []).filter(a => a[0] !== ref).map(a => cut(...a).answer)]; const o = options(c.answer, others); return o.length < 2 ? null : { ...base(ref), type: 'gap', ...c, options: o };
}

const tryMany = (list, f) => { for (const x of shuffle(list)) { const q = f(x); if (q) return q; } return null; };
const refs = (list, kinds) => list.filter(x => kinds.includes(x[0])).map(x => x[1]);
/** the words of a text that are in the dictionary, longest words first */
const textWords = list => uniq(list.flatMap(r => links(r).flatMap(x => unpack(x)).filter(p => p.row >= 0 && 'nad'.includes(p.pos)).map(p => 10000 + p.row).filter(drillable)));
/** ten questions for a lesson */
export function make(id, lv) {
  const own = items(id), near = units(lv).flatMap(u => u.l).flatMap(l => items(l[0])), w = refs(own, 'w'), long = refs(own, 'sdpfix'.split('')), all = refs(near, 'sdpfix'.split('')), s = long.length ? long : all, claims = own.filter(x => x[0] === 'q');
  const out = [], used = new Set(), fresh = l => { const f = l.filter(x => !used.has(x)); return f.length ? f : l; }, add = q => { if (q) { out.push(q); used.add(q.ref); } return q; };
  const ws = w.length ? w : textWords(s), len = n => r => words(r).length >= n && words(r).length <= 14;
  if (claims.length) shuffle(claims).slice(0, 4).forEach(q => add(tf(q[1], q[2] === '+')));
  if (ws.length > 3) add(match(shuffle(ws)));
  if (w.length) { const a = pick(w); add(choose(a, sameKind(a))); const b = pick(fresh(w)); add(pickT(b, sameKind(b))); const c = pick(fresh(w)); add(typed(c)); } else { const a = pick(s); add(choose(a, all)); }
  add(tryMany(fresh(s).filter(len(3)), verbGap)); add(tryMany(fresh(s).filter(len(3)), r => gap(r, all))); add(tryMany(fresh(s).filter(len(3)), build)); { const a = pick(fresh(s)); add(hear(a, all)); }
  if (!claims.length) { add(tryMany(fresh(s).filter(len(3)), verbGap) || tryMany(fresh(s).filter(len(3)), r => gap(r, all))); add(tryMany(fresh(s).filter(len(3)), build)); }
  return out.filter(Boolean);
}
/** a longer check over several lessons: unit test and level exam */
export function test(ids, lv, n, grammar = []) {
  const own = ids.flatMap(id => items(id)), w = shuffle(refs(own, 'w')), s = shuffle(refs(own, 'sdpfix'.split(''))), out = [], put = q => q && out.push(q); let wi = 0, si = 0; const word = () => w[wi++ % w.length], sent = f => { for (let k = 0; k < s.length; k++) { const q = f(s[si++ % s.length]); if (q) return q; } return null; };
  const plan = [() => w.length > 4 && match(w.splice(0, 5)), () => sent(verbGap), () => { const a = w.length ? word() : null; return a && choose(a, sameKind(a)); }, () => sent(build), () => sent(r => hear(r, s)), () => { const g = pick(grammar); return g?.at?.length ? ruleGap(g, pick(g.at)) : null; }, () => { const a = w.length ? word() : null; return a && pickT(a, sameKind(a)); }, () => sent(r => gap(r, s)), () => { const a = w.length ? word() : null; return a && typed(a); }];
  for (let i = 0; out.length < n && i < n * 4; i++) put(plan[i % plan.length]()); return out.slice(0, n);
}
export function grammarQuiz(g, lv) {
  const at = shuffle(g.at || []), out = at.slice(0, 5).map(a => ruleGap(g, a)), r = at.map(a => a[0]); for (const f of [build, x => hear(x, r), build]) out.push(tryMany(r.filter(x => words(x).length > 2), f)); return out.filter(q => q && (q.type !== 'listen' || q.options.length > 2)).slice(0, 8);
}

// ---------- verbs: the drill, the speed round, the irregular challenge ----------
/** "nosotros ___ (comer · past)"; kind: forms from the table */
export function verbQuestions(list, n, { tenses, irregular } = {}) {
  const E = V.engine(state.target), zh = state.target === 'zh', out = [];
  for (let k = 0; k < n * 8 && out.length < n; k++) {
    const i = pick(list), cell = V.list(state.target)[i], c = V.conj(state.target, cell); if (!c?.t) continue;
    const ts = E.tenses.filter(x => c.t[x[0]] && (tenses ? tenses.includes(x[0]) : LEVELS.indexOf(x[4]) <= Math.max(1, LEVELS.indexOf(course().level)))), T0 = pick(ts); if (!T0) continue;
    const [id, , slot] = T0, [who, labels] = E.rowsOf ? E.rowsOf(id) : /^impn?$/.test(id) ? [E.impRows, E.impLabels] : [E.rows, E.labels], r = Math.random() * who.length | 0, form = String([].concat(c.t[id][r] || '')[0] || '').split(/\s*[/,;]\s*/)[0]; if (!form || form === '-') continue;
    if (irregular && Array.isArray(c.irr) && !c.irr.length) continue;
    const s = V.pair(state.target, state.known, i, slot, zh ? pick(['1s', '2s', '3m', '1p']) : who[r], zh ? ['a', 'n', 'q'][r] || 'a' : 'a'), other = [...c.t[id], ...Object.entries(c.t).filter(([x]) => x !== id && ts.some(y => y[0] === x)).flatMap(([, f]) => shuffle(f).slice(0, 2))].flatMap(f => String([].concat(f)[0] || '').split(/\s*[/,;]\s*/)[0]).filter(f => f && f !== '-');
    const o = zh ? options(form, shuffle(other)) : options(form, shuffle(other)); if (o.length < 3) continue;
    out.push({ type: 'gap', before: zh ? '' : `${labels[r]} `, after: '', answer: form, options: o, t: s?.T?.t || `${zh ? '' : labels[r] + ' '}${form}`, k: s?.K?.t || '', p: s?.T?.r || '', hint: `${tt(esc(V.name(state.target, cell)))} · ${esc(tenseName(id))}`, verb: [V.info()[i][0], id], drill: true });
  }
  return out;
}
/** placement: one question per level, A1 to C1 (needs those levels loaded) */
export function placement() {
  return ['A1', 'A2', 'B1', 'B2', 'C1'].map((lv, n) => { const all = refs(units(lv).flatMap(u => u.l).flatMap(l => items(l[0])), 'sd'.split('')).filter(r => words(r).length > 3 && words(r).length < 16); return n % 2 ? tryMany(all, verbGap) || choose(pick(all), all) : choose(pick(all), all); });
}

// ---------- playing questions ----------
const title = { choose: 'qchoose', pick: 'qpick', gap: 'qgap', build: 'qbuild', listen: 'qlisten', match: 'qmatch', type: 'qtype', tf: 'qtf' };
/** Plays the questions inside root. Wrong ones come back at the end. Resolves {right, total, answers, missed}. */
export function run(root, questions, { onProgress, again = true, feedback = true } = {}) {
  return new Promise(finish => {
    const queue = questions.map(q => ({ q, first: true })), total = questions.length; let good = 0, solved = 0; const answers = [], missed = [];
    const step = () => {
      const now = queue.shift(); onProgress?.(solved / total);
      if (!now) return finish({ right: good, total, answers, missed });
      show(root, now.q, feedback, ok => {
        if (now.first) { answers.push(ok); if (ok) good++; else missed.push(now.q); if (now.q.verb) verbAnswer(...now.q.verb, ok); }
        if (ok || !again) solved++; else queue.push({ q: remix(now.q), first: false });
        onProgress?.(solved / total);
      }, step);
    };
    step();
  });
}
const remix = q => q.type === 'tf' ? q : q.options ? { ...q, options: shuffle(q.options) } : q.tiles ? { ...q, tiles: shuffle(q.tiles) } : q;
/** what was typed against what was meant: right, almost (accents, one letter), wrong */
export function judge(input, answer) {
  const n = s => low(s).normalize('NFC').replace(/[’`]/g, "'").replace(/[^\p{L}\p{N}' ]/gu, '').replace(/\s+/g, ' ').replace(/ё/g, 'е').trim(), bare = s => n(s).normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ß/g, 'ss'), art = s => s.replace(/^(the|a|an|to|el|la|los|las|un|una|le|les|une|der|die|das|ein|eine|o|os|as|um|uma) /, '');
  const a = n(input), b = n(answer); if (!a) return 0; if (a === b || art(a) === art(b)) return 2; const x = art(bare(a)), y = art(bare(b)); return x === y || y.length > 5 && distance(x, y) <= 1 ? 1 : 0;
}

function show(root, q, feedback, onAnswer, onNext) {
  const old = $('.q', root);
  const draw = () => {
    root.innerHTML = `<section class="q q-${q.type}" ${q.ref !== undefined ? `data-i="${q.ref}"` : `data-t="${esc(q.say || q.t)}" data-k="${esc(q.k)}" data-p="${esc(q.p || '')}"`}><h2 tabindex="-1">${t(q.ask || title[q.type])}</h2>${body(q)}</section><div class="fb" role="status"></div>`;
    const sec = $('.q', root); $('h2', sec).focus({ preventScroll: true });
    gsap.from(sec.children, { x: document.dir === 'rtl' ? -40 : 40, duration: .35, stagger: .04, ease: 'power3.out', clearProps: 'transform' });
    bind(sec);
  };
  if (old) gsap.to(old, { x: document.dir === 'rtl' ? 60 : -60, opacity: 0, duration: .16, ease: 'power2.in', onComplete: draw }); else draw();

  let done = false;
  const answer = (ok, el, extra = '') => {
    if (done) return; done = true; hush(); onAnswer(ok); $$('.opt,.tile,.field', root).forEach(b => { b.disabled = true; });
    $('[data-act=check]', root)?.remove();
    if (!feedback) { gsap.to(el, { '--o': '0px', duration: .2, onComplete: () => setTimeout(onNext, 160) }); return; }
    (ok ? right : wrong)(el);
    if (!ok) { const sol = $$('.opt', root).find(b => b.dataset.v === q.answer); if (sol) { sol.classList.add('good'); gsap.to(sol, { '--o': '0px', delay: .35, duration: .3 }); } }
    const fb = $('.fb', root), text = q.type === 'tf' && q.fix !== undefined ? q.fix : q.t; fb.className = `fb on ${ok ? 'yes' : 'no'}`;
    fb.innerHTML = `<div class="fbin">${duo('small')}<div class="fbtx" ${q.ref !== undefined ? `data-i="${q.ref}"` : `data-t="${esc(q.say || q.t)}" data-k="${esc(q.k)}"`}><b>${t(ok ? 'right' : 'wrong')}</b>${extra ? `<p>${extra}</p>` : ''}${text ? `<p>${ok || q.type === 'tf' ? '' : `<span>${t('answer')}</span> `}${tt(esc(text))}${q.k ? ` <span class="seam"></span> ${kt(esc(q.k))}` : ''}</p>` : ''}</div>
      ${text ? `<div class="fbtools" ${q.ref !== undefined ? `data-i="${q.ref}"` : `data-t="${esc(q.say || q.t)}" data-k="${esc(q.k)}"`}><button type="button" class="ic" data-act="hear" aria-label="${t('listen')}">${icon.listen}</button>${q.ref !== undefined && !isWord(q.ref) ? `<button type="button" class="ic wy" data-act="why" aria-label="${t('why')}" title="${t('why')}">${icon.why}</button>` : ''}</div>` : ''}${btn(t('next'), 'go', ok ? 'sun' : '')}</div>`;
    gsap.from(fb.firstElementChild, { yPercent: 100, duration: .4, ease: 'back.out(1.3)', clearProps: 'transform' }); mood($('.duo', fb), ok);
    const go = $('[data-act=go]', fb); go.focus({ preventScroll: true }); go.onclick = () => { go.disabled = true; onNext(); };
  };

  function bind(sec) {
    if (q.type === 'listen' || q.ear) setTimeout(async () => {
      const b = $('.ear', sec); if (!b?.isConnected || done) return;
      if (!await play(b, q.t)) sec.classList.add('mute');              // no voice on this device: show the text instead
    }, 350);
    $$('.opt', sec).forEach(b => { b.onclick = () => {
      const ok = b.dataset.v === q.answer; b.classList.add(ok ? 'good' : 'bad');
      const hole = $('.hole', sec); if (hole) { hole.textContent = q.answer; hole.classList.add(ok ? 'good' : 'bad'); }
      answer(ok, b);
    }; });
    if (q.type === 'build') builder(sec);
    if (q.type === 'match') matcher(sec);
    if (q.type === 'type') {
      const f = $('.field', sec), form = $('form', sec); f.focus({ preventScroll: true });
      form.onsubmit = e => { e.preventDefault(); if (!f.value.trim()) return wrong(f); const r = judge(f.value, q.answer); f.classList.add(r ? 'good' : 'bad'); answer(r > 0, f, r === 1 ? t('almost') : ''); };
    }
  }

  // Word tiles: each tile has a fixed slot below, so nothing jumps when it leaves for the answer line
  function builder(sec) {
    const row = $('.row', sec), check = $('[data-act=check]', sec);
    const move = tile => {
      const all = $$('.tile', sec), from = Flip.getState(all), home = $(`[data-slot="${tile.dataset.n}"]`, sec);
      if (tile.parentElement === row) home.append(tile); else row.append(tile);
      Flip.from(from, { duration: .38, ease: 'back.out(1.5)', absolute: false, nested: true, zIndex: 5 });
      gsap.fromTo(tile, { '--o': '7px' }, { '--o': '3px', duration: .4 });
      check.disabled = row.children.length !== q.answer.length;
    };
    $$('.slot', sec).forEach(s => { const r = s.getBoundingClientRect(); s.style.width = Math.ceil(r.width) + 1 + 'px'; s.style.height = Math.ceil(r.height) + 'px'; });
    $$('.tile', sec).forEach(b => { b.onclick = () => move(b); });
    check.onclick = () => { const ok = [...row.children].map(b => b.dataset.v).join('|') === q.answer.join('|'); row.classList.add(ok ? 'good' : 'bad'); if (ok) $$('.tile', row).forEach((b, n) => gsap.to(b, { '--o': '0px', y: -8, duration: .12, delay: n * .05, yoyo: true, repeat: 1 })); answer(ok, row); };
  }
  function matcher(sec) {
    let a = null, left = q.pairs.length, slips = 0;
    $$('.mt', sec).forEach(b => { b.onclick = () => {
      if (b.dataset.s === 't') play(null, b.textContent);
      if (!a || a.dataset.s === b.dataset.s) { a?.classList.remove('sel'); a = a === b ? null : b; a?.classList.add('sel'); return; }
      const x = a; a = null; x.classList.remove('sel');
      if (x.dataset.n === b.dataset.n) { [x, b].forEach(y => { y.disabled = true; y.classList.add('good'); right(y); }); if (!--left) { gsap.delayedCall(.4, () => answer(slips < 2, sec)); } } else { slips++; wrong([x, b]); }
    }; });
  }
}

function body(q) {
  const known_ = q.type === 'choose' || q.type === 'listen';
  const opts = q.options && `<div class="opts ${q.options.some(o => o.length > 34) ? 'long' : ''}">${q.options.map((o, n) => `<button type="button" class="opt" data-v="${esc(o)}"><kbd>${n + 1}</kbd>${q.type === 'tf' ? `<span>${t(o === '+' ? 'yes' : 'no')}</span>` : q.big ? `<span dir="ltr">${esc(o)}</span>` : known_ ? kt(esc(o)) : tt(esc(o))}</button>`).join('')}</div>`;
  if (q.type === 'choose' || q.type === 'tf') return `<div class="ask">${tt(esc(q.prompt || q.t), 'tx ' + (q.big ? 'giant' : ''), 'p')}${q.p && !q.big ? `<p class="ph" dir="ltr">${esc(q.p)}</p>` : ''}${ears()}</div>${opts}`;
  if (q.type === 'pick') return `<div class="ask">${kt(esc(q.k), 'big', 'p')}</div>${opts}`;
  if (q.type === 'listen') return `<div class="ask"><button type="button" class="btn ear" data-act="hear" aria-label="${t('listen')}">${icon.listen}</button><button type="button" class="ic slow" data-act="slow" aria-label="${t('slow')}">0.7×</button>${tt(esc(q.t), 'fallback', 'p')}</div>${opts}`;
  if (q.type === 'gap') return `<div class="ask">${tt(`${esc(q.before)}<span class="hole">${esc(q.answer).replace(/./gu, '\u2007')}</span>${esc(q.after)}`, 'gapline', 'p')}${q.hint ? `<p class="hint">${q.hint}</p>` : ''}${q.drill ? '' : kt(esc(q.k), 'hint', 'p')}</div>${opts}`;
  if (q.type === 'match') return `<div class="match"><div>${shuffle(q.pairs.map((p, n) => `<button type="button" class="opt mt" data-s="t" data-n="${n}">${tt(esc(p[0]))}</button>`)).join('')}</div><div>${shuffle(q.pairs.map((p, n) => `<button type="button" class="opt mt" data-s="k" data-n="${n}">${kt(esc(p[1]))}</button>`)).join('')}</div></div>`;
  if (q.type === 'type') return `<div class="ask">${q.ear ? `<div class="earbox"><button type="button" class="btn ear" data-act="hear" aria-label="${t('listen')}">${icon.listen}</button><button type="button" class="ic slow" data-act="slow" aria-label="${t('slow')}">0.7×</button></div>` : ''}${q.ear ? kt(esc(q.k), 'hint fallback', 'p') : kt(esc(q.k), 'big', 'p')}</div><form class="typing"><input class="field tt" lang="${target().code}" dir="${target().dir}" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="${t('qtype')}">${btn(t('check'), 'check', '').replace('type="button"', 'type="submit"')}</form>`;
  return `<div class="ask">${kt(esc(q.k), 'big', 'p')}</div><div class="row tt" lang="${target().code}" dir="${target().dir}"></div>
    <div class="bank tt" lang="${target().code}" dir="${target().dir}">${q.tiles.map((w, n) => `<span class="slot" data-slot="${n}"><button type="button" class="tile" data-n="${n}" data-v="${esc(w)}">${esc(w)}</button></span>`).join('')}</div>${btn(t('check'), 'check', '', 'disabled')}`;
}
const ears = () => `<div class="tools"><button type="button" class="ic" data-act="hear" aria-label="${t('listen')}">${icon.listen}</button><button type="button" class="ic slow" data-act="slow" aria-label="${t('slow')}">0.7×</button></div>`;

// number keys choose an answer
addEventListener('keydown', e => { if (/^[1-4]$/.test(e.key) && !/input|textarea/i.test(e.target.tagName)) $$('.q .opt:not(.mt)')[e.key - 1]?.click(); });
