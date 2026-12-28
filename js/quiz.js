// The four exercises: choose, gap, build, listen. make() writes the questions, run() plays them.
import { state } from './store.js';
import { map, T, K, P, raw, t, clean, trim, words, joiner, lesson, items, letters, verbTable, persons, TENSES, withPerson, target } from './content.js';
import { $, $$, esc, tt, kt, btn, icon, play, duo } from './ui.js';
import { gsap, Flip, right, wrong, mood } from './motion.js';
import { hush } from './voice.js';

export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
const uniq = a => [...new Set(a.filter(Boolean))];
/** The answer and up to three others that differ from it */
const options = (answer, others) => {
  const seen = new Set([answer.toLowerCase()]), out = [], big = /^\p{Lu}/u.test(answer);
  for (const o of shuffle(uniq(others))) if (!seen.has(o.toLowerCase()) && out.length < 3) { seen.add(o.toLowerCase()); out.push(big ? o[0].toUpperCase() + o.slice(1) : o); }
  return shuffle([answer, ...out]);
};

// ---------- writing questions ----------
const levelTexts = les => map.lessons.filter(l => l.level === les.level && l.kind !== 'script').flatMap(l => l.items);
const sentenceKinds = 'sdxvpf'.split('');

const choose = (i, pool) => ({ type: 'choose', i, prompt: T(i), p: P(i), answer: K(i), options: options(K(i), pool.map(K)), t: T(i), k: K(i) });
const hear = (i, pool) => ({ ...choose(i, pool), type: 'listen' });

function gap(i, pool, more = []) {
  const s = raw(i), marked = s.match(/\[(.+?)\]/);
  let answer, before, after, others;
  if (marked) {                                      // a verb form: the wrong answers are other forms of the same verb
    answer = marked[1]; [before, after] = [s.slice(0, marked.index), s.slice(marked.index + marked[0].length)].map(clean);
    const it = pool.find(x => x[1] === i), split = (s.match(/\[/g) || []).length > 1;
    others = it && it[0] === 'v' ? verbTable(it[2]).slice(1).flat().flatMap(f => f.split(' / ')).map(f => split ? f.split(' ')[0] : f) : [];
    if (new Set(others.map(o => o.toLowerCase())).size < 5) others.push(...shuffle(pool.flatMap(x => words(x[1]).map(trim))).slice(0, 8));
  } else {                                           // any other sentence: hide one longer word
    const w = words(i), zh = target().code === 'zh', ok = w.map(trim).map((x, n) => [x, n]).filter(([x]) => x.length >= (zh ? 1 : 3));
    if (w.length < 3 || !ok.length) return null;
    const [x, n] = pick(ok.sort((a, b) => b[0].length - a[0].length).slice(0, Math.ceil(ok.length / 2))); answer = x; const cut = w[n].indexOf(x), j = joiner();
    before = w.slice(0, n).join(j) + (n ? j : '') + w[n].slice(0, cut); after = w[n].slice(cut + x.length) + (n < w.length - 1 ? j : '') + w.slice(n + 1).join(j);
    const mine = new Set(w.map(y => trim(y).toLowerCase())), same = [...new Map([...pool, ...more].flatMap(y => words(y[1]).map(trim)).filter(y => y.length >= (zh ? 1 : 3) && !mine.has(y.toLowerCase())).map(y => [y.toLowerCase(), y])).values()];
    others = shuffle(same).sort((a, b) => Math.abs(a.length - x.length) - Math.abs(b.length - x.length)).slice(0, 9);
  }
  return { type: 'gap', i, before, after, answer, options: options(answer, others), t: T(i), k: K(i), p: P(i) };
}

function build(i) {
  let w = words(i); const zh = target().code === 'zh';
  if (w.length < 3) return null;
  const max = 8; while (w.length > max) {            // long sentences: glue neighbours so that eight tiles are enough
    let at = 0, best = 1e9; for (let n = 0; n < w.length - 1; n++) { const len = w[n].length + w[n + 1].length; if (len < best) { best = len; at = n; } }
    w.splice(at, 2, w[at] + (zh ? '' : ' ') + w[at + 1]);
  }
  w = w.map(x => x.replace(/^[«„“"¡¿(]+\s?|[\s]*[»“”"!?.,;:。，！？；：؟،)]+$/gu, '')).filter(Boolean);
  let mix = shuffle(w); if (mix.join() === w.join()) mix = [...w].reverse();
  return { type: 'build', i, answer: w, tiles: mix, t: T(i), k: K(i), p: P(i) };
}

/** Letters lesson: sounds and spelling instead of sentences */
export function letterWords() {
  const pool = map.lessons.filter(l => l.kind === 'deck' && ['A1', 'A2'].includes(l.level)).flatMap(l => items(l, 'w')).map(x => x[1]);
  const used = new Set(), low = i => T(i).toLowerCase(), one = i => !/\s/.test(T(i));
  return letters().map(([ch, sound]) => {            // best: a new single word that starts with the letter
    const tests = [i => one(i) && low(i).startsWith(ch), i => one(i) && low(i).includes(ch), i => low(i).includes(ch)];
    let i; for (const ok of tests) if ((i = pool.find(x => !used.has(x) && ok(x))) !== undefined) break;
    i ??= pool.find(tests[2]); used.add(i);
    return { ch, sound, i };
  });
}
function letterQuiz() {
  const all = letterWords().filter(l => l.i !== undefined), some = shuffle(all), pool = all.map(l => l.i), out = [];
  const spell = shuffle(uniq(pool)).filter(i => { const n = [...trim(T(i)).split(' ').pop()].length; return n >= 2 && n <= 7; });
  for (let n = 0; n < 2; n++) {
    const a = some[n], b = some[n + 2], c = spell[n];
    out.push({ type: 'choose', prompt: a.ch, answer: a.sound, options: options(a.sound, all.map(l => l.sound)), t: `${a.ch} · ${T(a.i)}`, k: K(a.i), say: T(a.i), big: true, ask: 'qsound' });
    const w = T(b.i), at = w.toLowerCase().indexOf(b.ch);
    out.push({ type: 'gap', i: b.i, before: w.slice(0, at), after: w.slice(at + b.ch.length), answer: w.slice(at, at + b.ch.length), options: options(w.slice(at, at + b.ch.length), all.map(l => l.ch)), t: w, k: K(b.i), p: P(b.i), ask: 'qletter' });
    if (c !== undefined) { const ls = [...trim(T(c)).split(' ').pop()]; out.push({ type: 'build', i: c, answer: ls, tiles: shuffle(ls), t: T(c), k: K(c), p: P(c), ask: 'qspell' }); }
    out.push(hear(some[n + 4].i, pool.map(i => i)));
  }
  return out;
}

export function make(les) {
  if (les.kind === 'script') return letterQuiz();
  const own = les.items.filter(x => x[0] !== 'r' && x[0] !== 'm'), near = levelTexts(les).filter(x => x[0] !== 'r' && x[0] !== 'm');
  const sentence = x => sentenceKinds.includes(x[0]) || x[0] === 'i', w = own.filter(x => x[0] === 'w');
  let s = own.filter(sentence); if (!s.length) s = w;                  // phrase decks have no separate sentences
  const spare = near.filter(sentence);                                 // same level, used when the lesson itself is too short
  const same = kinds => { const a = [...own, ...near].filter(x => kinds.includes(x[0])).map(x => x[1]); return new Set(a.map(K)).size > 5 ? a : [...a, ...[...s, ...spare].map(x => x[1])]; };
  const qs = [], used = new Set();
  const next = list => { const free = list.filter(x => !used.has(x[1])), x = pick(free.length ? free : list); used.add(x[1]); return x; };
  for (let n = 0; n < 2; n++) {
    const a = next(w.length ? w : s); qs.push(choose(a[1], a[0] === 'w' ? same(['w']) : same([a[0]])));
    let g = null; for (let k = 0; k < 12 && !g; k++) { const x = next(les.kind === 'verbs' ? own.filter(y => raw(y[1]).includes('[')) : s); g = gap(x[1], own, spare); } for (let k = 0; k < 20 && !g; k++) g = gap(pick(spare)[1], near); if (g) qs.push(g);
    let b = null; const short = [...s].sort((x, y) => words(x[1]).length - words(y[1]).length).filter(x => words(x[1]).length >= 3).slice(0, Math.max(5, s.length / 2 | 0)); for (let k = 0; k < 12 && !b; k++) b = build(next(short.length ? short : s)[1]); for (let k = 0; k < 20 && !b; k++) b = build(pick(spare)[1]); if (b) qs.push(b);
    const h = next(w.length && n ? w : s); qs.push(hear(h[1], h[0] === 'w' ? same(['w']) : same([h[0]])));
  }
  return qs;
}

/** Conjugation drill: "nosotros ___ (comer · past)" */
export function drill(verbs, n = 6) {
  const who = persons();
  const skips = v => v === 'be' && ['ru', 'ar'].includes(state.target);   // no present-tense "be" in these two
  return Array.from({ length: n }, () => {
    const v = pick(verbs), ti = skips(v) ? 1 + (Math.random() * 2 | 0) : Math.random() * 3 | 0, tab = verbTable(v), pi = Math.random() * who.length | 0;
    const form = tab[ti + 1][pi].split(' / ')[0], full = withPerson(who[pi], tab[ti + 1][pi]);
    const pool = tab.slice(1).flat().map(f => f.split(' / ')[0]); let o = options(form, pool);
    if (o.length < 4) o = shuffle(uniq([...o, ...shuffle(verbs.concat('go', 'eat', 'write', 'speak')).flatMap(x => verbTable(x)[ti + 1]).map(f => f.split(' / ')[0])])).filter(x => x !== form).slice(0, 3).concat(form);
    const pre = full.endsWith(form) ? full.slice(0, -form.length) : '';
    return { type: 'gap', before: pre, after: '', hint: `${tt(esc((pre ? '' : who[pi] + ' · ') + tab[0]))} · ${esc(t(TENSES[ti]))}`, answer: form, options: shuffle(o), t: full, k: '', drill: true };
  });
}

/** Placement: one question per level, A1 to C1 */
export function placement() {
  const at = (lv, kind, sort) => { const l = pick(map.lessons.filter(x => x.level === lv && x.kind === kind)), x = pick(l.items.filter(y => y[0] === sort)); return [x[1], l.items]; };
  const mc = (lv, kind, sort) => { const [i] = at(lv, kind, sort), pool = map.lessons.filter(x => x.level === lv && x.kind === kind).flatMap(l => l.items).filter(y => y[0] === sort).map(y => y[1]); return choose(i, pool); };
  const vb = lv => { const l = lesson(lv.toLowerCase() + '-verbs'); return gap(pick(l.items.filter(x => raw(x[1]).includes('[')))[1], l.items); };
  return [mc('A1', 'deck', 'w'), mc('A2', 'grammar', 'x'), vb('B1'), vb('B2'), mc('C1', 'dialogue', 'd')];
}

// ---------- playing questions ----------
const title = { choose: 'qchoose', gap: 'qgap', build: 'qbuild', listen: 'qlisten' };
/** Plays the questions inside root. Wrong ones come back at the end. Resolves {right, total, answers}. */
export function run(root, questions, { onProgress, again = true, feedback = true } = {}) {
  return new Promise(finish => {
    const queue = questions.map(q => ({ q, first: true })), total = questions.length; let good = 0, solved = 0; const answers = [];
    const step = () => {
      const now = queue.shift(); onProgress?.(solved / total);
      if (!now) return finish({ right: good, total, answers });
      show(root, now.q, feedback, ok => {
        if (now.first) { answers.push(ok); if (ok) good++; }
        if (ok || !again) solved++; else queue.push({ q: remix(now.q), first: false });
        onProgress?.(solved / total);
      }, step);
    };
    step();
  });
}
const remix = q => q.options ? { ...q, options: shuffle(q.options) } : { ...q, tiles: shuffle(q.tiles) };

function show(root, q, feedback, onAnswer, onNext) {
  const old = $('.q', root);
  const draw = () => {
    root.innerHTML = `<section class="q q-${q.type}" ${q.i !== undefined ? `data-i="${q.i}"` : `data-t="${esc(q.say || q.t)}"`}><h2 tabindex="-1">${t(q.ask || title[q.type])}</h2>${body(q)}</section><div class="fb" role="status"></div>`;
    const sec = $('.q', root); $('h2', sec).focus({ preventScroll: true });
    gsap.from(sec.children, { x: document.dir === 'rtl' ? -40 : 40, duration: .4, stagger: .04, ease: 'power3.out', clearProps: 'transform' });
    bind(sec);
  };
  if (old) gsap.to(old, { x: document.dir === 'rtl' ? 60 : -60, opacity: 0, duration: .18, ease: 'power2.in', onComplete: draw }); else draw();

  let done = false;
  const answer = (ok, el) => {
    if (done) return; done = true; hush(); onAnswer(ok); $$('.opt,.tile', root).forEach(b => { b.disabled = true; });
    $('[data-act=check]', root)?.remove();
    if (!feedback) { gsap.to(el, { '--o': '0px', duration: .2, onComplete: () => setTimeout(onNext, 160) }); return; }
    (ok ? right : wrong)(el);
    if (!ok) { const sol = $$('.opt', root).find(b => b.dataset.v === q.answer); if (sol) { sol.classList.add('good'); gsap.to(sol, { '--o': '0px', delay: .35, duration: .3 }); } }
    const fb = $('.fb', root); fb.className = `fb on ${ok ? 'yes' : 'no'}`;
    fb.innerHTML = `<div class="fbin">${duo('small')}<div class="fbtx" data-t="${esc(q.say || q.t)}"><b>${t(ok ? 'right' : 'wrong')}</b><p>${ok ? '' : `<span>${t('answer')}</span> `}${tt(esc(q.t))}${q.k ? ` <span class="seam"></span> ${kt(esc(q.k))}` : ''}</p>
      <button type="button" class="ic" data-act="hear" aria-label="${t('listen')}">${icon.listen}</button></div>${btn(t('next'), 'go', ok ? 'sun' : '')}</div>`;
    gsap.from(fb.firstElementChild, { yPercent: 100, duration: .4, ease: 'back.out(1.3)', clearProps: 'transform' }); mood($('.duo', fb), ok);
    const go = $('[data-act=go]', fb); go.focus({ preventScroll: true }); go.onclick = () => { go.disabled = true; onNext(); };
  };

  function bind(sec) {
    if (q.type === 'listen') setTimeout(async () => {
      const b = $('.ear', sec); if (!b?.isConnected || done) return;
      if (!await play(b, q.t)) sec.classList.add('mute');              // no voice on this device: show the text instead
    }, 350);
    $$('.opt', sec).forEach(b => { b.onclick = () => {
      const ok = b.dataset.v === q.answer; b.classList.add(ok ? 'good' : 'bad');
      const hole = $('.hole', sec); if (hole) { hole.textContent = q.answer; hole.classList.add(ok ? 'good' : 'bad'); }
      answer(ok, b);
    }; });
    if (q.type === 'build') builder(sec);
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
}

function body(q) {
  const target_ = q.type === 'choose' || q.type === 'listen';
  const opts = q.options && `<div class="opts ${q.options.some(o => o.length > 34) ? 'long' : ''}">${q.options.map((o, n) => `<button type="button" class="opt" data-v="${esc(o)}"><kbd>${n + 1}</kbd>${q.big ? `<span dir="ltr">${esc(o)}</span>` : target_ ? kt(esc(o)) : tt(esc(o))}</button>`).join('')}</div>`;
  if (q.type === 'choose') return `<div class="ask">${tt(esc(q.prompt), 'tx ' + (q.big ? 'giant' : ''), 'p')}${q.p ? `<p class="ph" dir="ltr">${esc(q.p)}</p>` : ''}${ears()}</div>${opts}`;
  if (q.type === 'listen') return `<div class="ask"><button type="button" class="btn ear" data-act="hear" aria-label="${t('listen')}">${icon.listen}</button><button type="button" class="ic slow" data-act="slow" aria-label="${t('slow')}">0.7×</button>${tt(esc(q.t), 'fallback', 'p')}</div>${opts}`;
  if (q.type === 'gap') return `<div class="ask">${tt(`${esc(q.before)}<span class="hole">${esc(q.answer).replace(/./gu, '\u2007')}</span>${esc(q.after)}`, 'gapline', 'p')}${kt(q.hint || esc(q.k), 'hint', 'p')}</div>${opts}`;
  return `<div class="ask">${kt(esc(q.k), 'big', 'p')}</div><div class="row tt" lang="${target().code}" dir="${target().dir}"></div>
    <div class="bank tt" lang="${target().code}" dir="${target().dir}">${q.tiles.map((w, n) => `<span class="slot" data-slot="${n}"><button type="button" class="tile" data-n="${n}" data-v="${esc(w)}">${esc(w)}</button></span>`).join('')}</div>${btn(t('check'), 'check', '', 'disabled')}`;
}
const ears = () => `<div class="tools"><button type="button" class="ic" data-act="hear" aria-label="${t('listen')}">${icon.listen}</button><button type="button" class="ic slow" data-act="slow" aria-label="${t('slow')}">0.7×</button></div>`;

// number keys choose an answer
addEventListener('keydown', e => { if (/^[1-4]$/.test(e.key) && !/input|textarea/i.test(e.target.tagName)) $$('.q .opt')[e.key - 1]?.click(); });
