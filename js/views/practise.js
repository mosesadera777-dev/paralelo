// The practice studio: flashcards, listening, speaking, sentence building, word partners, matching, roleplays and writing.
import { state, course, dueCards, rate, next, ANSWERS, addXp, learn, save } from '../store.js';
import { t, T, K, map, LEVELS, need, needLevel, units, items, wordRef, wordsOf, words, plain, first } from '../content.js';
import { $, $$, esc, tt, kt, btn, icon, pair, tools, play, sayIt, phon, wire } from '../ui.js';
import { gsap, right, wrong, arrive } from '../motion.js';
import { frame, quiz, done } from './frame.js';
import { build, shuffle, pick } from '../quiz.js';
import { loadVerbs } from '../word.js';
import * as V from '../verbs/index.js';
import { tile } from './verbs.js';
import { isDone } from './path.js';

let lv = '';
export async function practise(root, { go, sub }) {
  await Promise.all([need('names', 'dict'), loadVerbs()]); lv ||= course().level; const at = sub?.[0]; if (at) { await needLevel(lv); if (!root.isConnected) return; const f = STUDIO[at]; if (f) return f(root, { go }); }
  const due = dueCards().length, roles = map.role.length;
  root.innerHTML = `<div class="wrap page"><h1 class="t">${t('practise')}</h1>
    <a class="duebar ${due ? '' : 'none'}" href="#practise/cards"><b>${due}</b><span><strong>${t('review')}</strong>${due ? t('duetip', { x: due }) : t('nodue')}</span>${icon.more}</a>
    <h2 class="sub">${t('studio')}</h2><div class="seg" id="p-lv" role="group" aria-label="${t('startlevel')}">${LEVELS.map(l => `<button type="button" data-v="${l}" class="${l === lv ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="tiles">${tile('a', icon.listen, t('p_listen'), t('p_listent'), '#practise/listen')}${tile('b', icon.say, t('p_speak'), t('p_speakt'), '#practise/speak')}${tile('c', icon.grammar, t('p_build'), t('p_buildt'), '#practise/build')}${tile('d', icon.path, t('p_match'), t('p_matcht'), '#practise/match')}
      ${map.pairs.length ? tile('e', icon.culture, t('p_partners'), t('p_partnerst'), '#practise/partners') : ''}${roles ? tile('f', icon.role, t('p_roles'), t('p_rolest'), '#practise/roles') : ''}${tile('g', icon.write, t('p_write'), t('p_writet'), '#practise/write')}${tile('h', icon.verbs, t('p_verbs'), t('p_verbst'), '#verbs')}</div></div>`;
  $$('#p-lv button', root).forEach(b => { b.onclick = () => { lv = b.dataset.v; $$('#p-lv button', root).forEach(x => x.classList.toggle('on', x === b)); }; }); arrive($$('.tilec', root));
}
const lines = (min, max) => units(lv).flatMap(u => u.l).flatMap(l => items(l[0])).filter(x => 'sd'.includes(x[0])).map(x => x[1]).filter(r => { const n = words(r).length; return n >= min && n <= max; });

const STUDIO = {
  cards,
  listen(root, c) {                                    // hear a sentence, write it down
    const f = frame(root, { kind: 'dialogue', lv, name: t('p_listen'), sw: false, back: 'practise' }), all = shuffle(lines(2, 9)), again = () => { root.replaceChildren(); STUDIO.listen(root, c); };
    const qs = all.slice(0, 8).map((r, i) => i % 2 ? { ref: r, t: plain(T(r)), k: K(r), p: phon(r), type: 'type', ear: true, answer: plain(T(r)), ask: 'qdict' } : { ref: r, t: plain(T(r)), k: K(r), type: 'listen', answer: K(r), options: shuffle([K(r), ...shuffle(all.filter(x => x !== r).map(K)).slice(0, 3)]) });
    quiz(f, qs, { go: c.go, again });
  },
  build(root, c) { const f = frame(root, { kind: 'grammar', lv, name: t('p_build'), sw: false, back: 'practise' }), again = () => { root.replaceChildren(); STUDIO.build(root, c); }; quiz(f, shuffle(lines(3, 14)).map(build).filter(Boolean).slice(0, 8), { go: c.go, again }); },
  match(root, c) {
    const w = shuffle(wordsOf(x => x[1] === lv && 'nvad'.includes(x[3]))), pool = w.length > 20 ? w : shuffle(wordsOf(x => LEVELS.indexOf(x[1]) <= LEVELS.indexOf(lv) && 'nvad'.includes(x[3]))), qs = [], again = () => { root.replaceChildren(); STUDIO.match(root, c); };
    for (let i = 0; i < 4; i++) { const seen = new Set(), p = []; while (p.length < 5 && pool.length) { const r = pool.pop(), a = first(T(r)), b = first(K(r)); if (seen.has(a) || seen.has(b)) continue; seen.add(a); seen.add(b); p.push([a, b, r]); } if (p.length > 3) qs.push({ type: 'match', pairs: p, t: '', k: '' }); }
    quiz(frame(root, { kind: 'deck', lv, name: t('p_match'), sw: false, back: 'practise' }), qs, { go: c.go, again });
  },
  partners(root, c) {                                  // make a mistake, not do a mistake
    const near = map.pairs.filter(p => LEVELS.indexOf(p[1]) <= Math.max(1, LEVELS.indexOf(lv))), qs = shuffle(near.length > 6 ? near : map.pairs).slice(0, 10).map(p => partnerQ(p)).filter(Boolean), again = () => { root.replaceChildren(); STUDIO.partners(root, c); };
    quiz(frame(root, { kind: 'culture', lv, name: t('p_partners'), sw: false, back: 'practise' }), qs, { go: c.go, again, cards: [] });
  },
  speak(root, c) {
    const L = shuffle(lines(2, 10)).slice(0, 8), f = frame(root, { kind: 'dialogue', lv, name: t('p_speak'), sw: true, back: 'practise' }), again = () => { root.replaceChildren(); STUDIO.speak(root, c); }; let i = 0; const got = [];
    const step = () => {
      if (i >= L.length) { const s = got.length ? got.reduce((a, b) => a + b, 0) / L.length : 1; return done(f, { go: c.go, score: Math.max(.5, s), again }); }
      const r = L[i]; f.page.classList.add('quizzing'); gsap.set(f.bar, { width: i / L.length * 100 + '%' });
      f.stage.innerHTML = `<section class="q speakq" data-i="${r}"><h2>${t('p_speakt')}</h2>${pair(r, { cls: 'bigp' })}<div class="micbox">${btn(icon.say + t('say'), 'mic', 'sun big')}</div><div class="acts">${btn(t('next'), 'go', 'line')}</div></section>`;
      const box = $('.pair', f.stage); $('[data-act=mic]', f.stage).onclick = async e => { const s = await sayIt(e.currentTarget, plain(T(r)), box); if (s !== undefined) got[i] = Math.max(got[i] || 0, s); }; $('[data-act=go]', f.stage).onclick = () => { i++; step(); }; setTimeout(() => box.isConnected && play($('[data-act=hear]', box), plain(T(r)), 1, $('.tx', box)), 300);
    };
    step();
  },
  roles(root) {
    root.innerHTML = `<div class="wrap page"><a class="link" href="#practise">${t('practise')}</a><h1 class="t">${t('p_roles')}</h1><p class="lead">${t('p_rolest')}</p>${LEVELS.map(l => [l, map.role.filter(r => r.lv === l)]).filter(([, x]) => x.length).map(([l, x]) => `<h2 class="sub">${l} · ${t(l)}</h2><ol class="cards">${x.map(r => `<li><a class="card ${isDone('r:' + r.id) ? 'done' : ''}" href="#r:${r.id}"><span class="reg" style="--v:${course().done['r:' + r.id] ?? 0}"><i></i><i></i><b>${icon.role}</b></span><span class="ct">${tt(esc(T(r.t)))}${kt(esc(K(r.t)))}<small>${esc(K(r.g))}</small></span></a></li>`).join('')}</ol>`).join('')}</div>`;
  },
  async write(root) {
    await need('talk'); root.innerHTML = `<div class="wrap page"><a class="link" href="#practise">${t('practise')}</a><h1 class="t">${t('p_write')}</h1><p class="lead">${t('p_writet')}</p>${LEVELS.map(l => [l, units(l).filter(u => map.write[u.id])]).filter(([, x]) => x.length).map(([l, x]) => `<h2 class="sub">${l} · ${t(l)}</h2><ol class="cards">${x.map(u => `<li><a class="card ${isDone('w:' + u.id) ? 'done' : ''}" href="#w:${u.id}"><span class="reg" style="--v:${course().done['w:' + u.id] ?? 0}"><i></i><i></i><b>${icon.write}</b></span><span class="ct">${kt(esc(K(u.t)), 'solo')}<small>${esc(K(map.write[u.id].p))}</small></span></a></li>`).join('')}</ol>`).join('')}</div>`;
  },
};
/** "make a mistake", not "do a mistake": the learner picks the right one */
export function partnerQ([ref, , wrong_]) {
  const good = plain(T(ref)), i = map.languages.findIndex(l => l.code === state.target), bad = (wrong_[i] || '').split(/\s*[/;]\s*/).filter(Boolean); if (!bad.length) return null;
  return { ref, type: 'pick', t: good, k: K(ref), p: phon(ref), answer: good, options: shuffle([good, ...bad.slice(0, 3)]) };
}

// ---------- flashcards with four answers ----------
export function cardFace(key) {
  const kind = key[0], v = key.slice(2);
  if (kind === 'w') { const r = wordRef(v); return r < 0 ? null : { t: T(r), k: K(r), p: phon(r) }; }
  if (kind === 'v') { const i = V.info().findIndex(x => x[0] === v); if (i < 0) return null; const a = V.list(state.target)[i], s = V.pair(state.target, state.known, i, 'pres', '3m'); return { t: V.name(state.target, a), k: V.name(state.known, V.list(state.known)[i]), p: V.reading(state.target, a), ex: s?.T?.t, exk: s?.K?.t }; }
  const b = course().bank[v]; return b ? { t: v, k: b.k, p: b.p } : null;
}
function cards(root, { go }) {
  const f = frame(root, { kind: 'deck', name: t('review'), sw: false, back: 'practise' }), due = dueCards().filter(k => cardFace(k)), all = due.slice(0, 30), total = all.length, queue = [...all]; let seen = 0, good = 0; const c = course(), back = () => c.flipK;
  if (!total) {
    const more = wordsOf(w => w[1] === lv && 'nvade'.includes(w[3]) && !c.cards['w:' + w[0]]).slice(0, 10);
    f.body.innerHTML = `<p class="lead">${t('nodue')}</p><div class="goquiz">${more.length ? btn(t('addten', { x: lv }), 'ten', 'sun big') : ''}</div>`; const b = $('[data-act=ten]', f.body); if (b) b.onclick = () => { learn(more.map(r => 'w:' + map.words[r - 10000][0])); root.replaceChildren(); cards(root, { go }); }; return;
  }
  f.page.classList.add('quizzing');
  const step = () => {
    const key = queue.shift(); if (!key) { addXp(seen * 2); return done(f, { go, score: good / Math.max(1, seen), right: good, total: seen, again: dueCards().length ? () => { root.replaceChildren(); cards(root, { go }); } : null }); }
    const x = cardFace(key), now = c.cards[key], flip = !!back(); gsap.to(f.bar, { width: (total - queue.length - 1) / total * 100 + '%', duration: .3 });
    const side = (own, cls) => own ? `<div class="face ${cls}">${tt(esc(x.t), 'fw ' + (x.t.length > 22 ? 'long' : x.t.length > 11 ? 'mid' : ''), 'p')}${x.p ? `<p class="ph" dir="ltr">${esc(x.p)}</p>` : ''}${x.ex ? tt(esc(x.ex), 'fx', 'p') : ''}<div class="tools"><button type="button" class="ic" data-act="hear" aria-label="${t('listen')}">${icon.listen}</button><button type="button" class="ic slow" data-act="slow" aria-label="${t('slow')}">0.7×</button></div></div>` : `<div class="face ${cls}">${kt(esc(x.k), 'fw ' + (x.k.length > 22 ? 'long' : x.k.length > 11 ? 'mid' : ''), 'p')}${x.exk ? kt(esc(x.exk), 'fx', 'p') : ''}</div>`;
    f.stage.innerHTML = `<div class="fc" data-left="${queue.length + 1}"><p class="cnt">${total - queue.length} / ${total}</p><div class="pile"><i class="under two"></i><i class="under"></i><div class="flip" tabindex="0" role="button" aria-label="${t('flip')}" data-t="${esc(plain(x.t))}" data-k="${esc(x.k)}">${side(!flip, 'front')}${side(flip, 'rear')}</div></div>
      <div class="judges" hidden><p class="tip">${t('howwell')}</p><div class="judge4">${ANSWERS.map((a, n) => `<button type="button" class="btn j-${a}" data-a="${a}"><kbd>${n + 1}</kbd>${t('s_' + a)}<small>${gapText(next(now, a).i)}</small></button>`).join('')}</div></div><div class="showit">${btn(t('flip'), 'flip', 'big')}<button type="button" class="link" data-act="dir">${t('otherway')}</button></div></div>`;
    const card = $('.flip', f.stage), judges = $('.judges', f.stage); let open = false; const say = () => play(null, plain(x.t), 1, undefined, undefined, true); gsap.from(card, { y: 30, rotation: 2, duration: .35, ease: 'back.out(1.5)' });
    const turn = () => { open = !open; gsap.to(card, { rotationY: open ? 180 : 0, duration: .5, ease: 'back.out(1.2)' }); if (open && judges.hidden) { judges.hidden = false; $('.showit', f.stage).hidden = true; $('.j-good', judges).focus({ preventScroll: true }); } if (open !== flip) say(); };
    card.onclick = e => { if (!e.target.closest('.ic')) turn(); }; card.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); turn(); } }; $('[data-act=flip]', f.stage).onclick = turn; $('[data-act=dir]', f.stage).onclick = () => { c.flipK = !c.flipK; save(); queue.unshift(key); step(); };
    $$('.judge4 button', f.stage).forEach(b => { b.onclick = () => { const a = b.dataset.a, r = rate(key, a); seen++; if (a !== 'again') good++; if (r.i === 0) queue.push(key); (a === 'again' ? wrong : right)(card); gsap.to(card, { x: a === 'again' ? -260 : 260, opacity: 0, rotation: a === 'again' ? -8 : 8, delay: .12, duration: .25, ease: 'power2.in', onComplete: step }); }; });
    if (!flip) setTimeout(() => card.isConnected && !open && say(), 250);
  };
  step(); wire(f.page);
}
const gapText = d => d === 0 ? t('soon1') : d < 31 ? t('days', { x: d }) : t('months', { x: Math.round(d / 30) });
addEventListener('keydown', e => { if (/^[1-4]$/.test(e.key)) $$('.judges:not([hidden]) .judge4 button')[e.key - 1]?.click(); });
