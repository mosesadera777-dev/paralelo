// One lesson: first the material (it looks different for each kind), then the quiz, then the result.
import { state, course, save, addXp, rate, keep, inBank } from '../store.js';
import { lesson as find, items, t, T, K, P, raw, note, chunks, linked, target, known, verbTable, verbName, persons, withPerson, TENSES } from '../content.js';
import { $, $$, esc, tt, kt, icon, btn, pair, tools, switches, wire, play, reg, duo } from '../ui.js';
import { gsap, scene, right, mood, arrive, unfold, count, ScrollTrigger } from '../motion.js';
import { speak, hush } from '../voice.js';
import { make, run, drill, letterWords } from '../quiz.js';
import { explainWord } from '../phrases.js';
import { nextLesson, kindName } from './path.js';
import { flashcards } from './cards.js';

const learn = { script, deck, verbs, grammar, dialogue, story, culture };

export function lesson(root, { go, id }) {
  const les = find(id); let stop = () => {}, gone = false;
  const box = document.createElement('div'); box.className = `lesson k-${les.kind}`; root.replaceChildren(box);
  const sw = switches(box, les.level);
  box.innerHTML = `<header class="bar"><button type="button" class="ic" data-act="leave" aria-label="${t('topath')}">${icon.close}</button><div class="twin" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div>${sw.html}</header>
    <div class="stage"><div class="wrap"><header class="head"><p class="kind">${icon[les.kind]}${les.level} · ${kindName(les)}</p>${tt(esc(T(les.t)), '', 'h1')}${kt(esc(K(les.t)), '', 'p')}</header><div class="body"></div><footer class="goquiz">${btn(t('quiz'), 'quiz', 'sun big')}</footer></div></div>`;
  sw.bind(box); wire(box);
  const bar = v => { gsap.to($('.twin i', box), { width: `${v * 100}%`, duration: .5, ease: 'power2.out' }); $('.twin', box).setAttribute('aria-valuenow', Math.round(v * 100)); };
  $('[data-act=leave]', box).onclick = () => go('path');
  const extra = learn[les.kind]($('.body', box), les) || (() => {});
  stop = scene(box, () => {
    arrive('.body > *');
    if ($('.rulebox p', box)) unfold($('.rulebox p', box));
    if (les.kind === 'story') ScrollTrigger.create({ trigger: $('.body', box), start: 'top 60%', end: 'bottom 80%', onUpdate: s => { $('.twin i', box).style.width = s.progress * 40 + '%'; } }); else bar(.08);
  });
  $('[data-act=quiz]', box).onclick = quiz;

  async function quiz() {
    hush(); stop(); stop = () => {}; extra(); box.classList.add('quizzing'); scrollTo(0, 0);
    const r = await run($('.stage', box), make(les), { onProgress: v => bar(.4 + v * .6) });
    if (!gone) result(r);
  }
  function result(r) {
    const score = r.right / r.total, c = course(), gain = r.right * 10 + 20, before = c.xp;
    c.done[les.id] = Math.max(score, c.done[les.id] ?? 0); save(); addXp(gain);
    if (les.kind === 'deck') items(les, 'w').forEach(it => { if (!c.cards['i:' + it[1]]) rate('i:' + it[1], true); });
    const next = nextLesson(les.id);
    $('.stage', box).innerHTML = `<section class="result"><div class="bigreg">${reg(0, `<span>0</span>%`)}</div>${duo('large')}<h2 tabindex="-1">${t('result', { a: r.right, b: r.total })}</h2><p class="gain">+${gain} <span>${t('xp')}</span></p>
      <div class="acts">${btn(t('nextl'), 'next', 'sun big')}${btn(t('retry'), 'retry', 'line')}${btn(t('topath'), 'path', 'line')}</div><p class="upnext">${tt(esc(T(next.t)))} <span class="seam"></span> ${kt(esc(K(next.t)))}</p></section>`;
    const s = $('.result', box); $('h2', s).focus({ preventScroll: true });
    stop = scene(s, () => {                          // the better the score, the closer the two inks end up
      gsap.to('.reg', { '--v': score, duration: 1.1, ease: 'elastic.out(1,.6)', delay: .15 }); count($('.reg span', s), Math.round(score * 100));
      gsap.from('.gain', { scale: .4, duration: .7, delay: .5, ease: 'elastic.out(1.2,.45)' }); mood($('.duo', s), score >= .6);
    });
    $('[data-act=next]', s).onclick = () => go(next.id); $('[data-act=path]', s).onclick = () => go('path');
    $('[data-act=retry]', s).onclick = quiz;
  }
  return () => { gone = true; hush(); extra(); stop(); };
}

const rule = (key, text) => text ? `<aside class="rulebox"><h2>${t(key)}</h2>${kt(esc(text), '', 'p')}</aside>` : '';

function script(el, les) {
  el.innerHTML = `${rule('manners', note(les.id))}<div class="glyphs">${letterWords().map(l => `<button type="button" class="glyph" ${l.i !== undefined ? `data-i="${l.i}"` : `data-t="${esc(l.ch)}"`}>${tt(l.ch, 'gl')}<span class="sd" dir="ltr">${esc(l.sound)}</span>${l.i !== undefined ? `${tt(esc(T(l.i)))}<span class="kt veil" lang="${known().code}">${esc(K(l.i))}</span>` : ''}</button>`).join('')}</div>`;
  $$('.glyph', el).forEach(b => { b.onclick = () => { gsap.fromTo($('.gl', b), { scale: .75 }, { scale: 1, duration: .6, ease: 'elastic.out(1.2,.4)', clearProps: 'transform' }); play(b, b.dataset.t ?? T(+b.dataset.i)); }; });
}

function deck(el, les) {
  const w = items(les, 'w').map(x => x[1]);
  el.innerHTML = `<div class="seg" role="group"><button type="button" class="on" data-m="cards">${t('cards')}</button><button type="button" data-m="list">${t('list')}</button></div><div class="pane"></div>
    ${items(les, 's').length ? `<h2 class="sub">${t('examples')}</h2><div class="pairs">${items(les, 's').map(x => pair(x[1])).join('')}</div>` : ''}`;
  const pane = $('.pane', el); let stop = () => {};
  const show = m => { stop(); stop = () => {}; $$('.seg button', el).forEach(b => b.classList.toggle('on', b.dataset.m === m)); if (m === 'list') pane.innerHTML = `<div class="pairs">${w.map(i => pair(i, { cls: 'word' })).join('')}</div>`; else stop = flashcards(pane, w.map(i => ({ key: 'i:' + i, t: T(i), k: K(i), p: P(i) })), () => show('list')); };
  $$('.seg button', el).forEach(b => { b.onclick = () => show(b.dataset.m); }); show('cards');
  return () => stop();
}

/** Verb tables: three tenses, each with a real sentence. Tap a form to hear it. */
export function verbPanel(v, examples = []) {
  const tab = verbTable(v), who = persons();
  const same = TENSES.map((_, n) => new Set(tab[n + 1]).size === 1);
  return `<div class="tenses">${TENSES.map((ten, n) => { const ex = examples.find(x => x[2] === v && x[3] === ten); return `<section class="tense"><h3>${t(ten)}</h3><ul>${(same[n] && who.length > 5 && target().code === 'zh' ? [who.join(' ')] : who).map((p, j) => { const f = tab[n + 1][j], full = withPerson(who[j], f); return `<li><button type="button" class="form" data-t="${esc(full)}">${tt(esc(p), 'who')}${tt(esc(f), 'fm')}</button></li>`; }).join('')}</ul>${ex ? pair(ex[1], { cls: 'ex', html: esc(raw(ex[1])).replace(/\u200b/g, '').replace(/\[(.+?)\]/g, '<mark>$1</mark>') }) : ''}</section>`; }).join('')}</div>`;
}
export function wireForms(el) { el.addEventListener('click', e => { const b = e.target.closest('.form'); if (b) { gsap.fromTo($('.fm', b), { x: 0 }, { x: document.dir === 'rtl' ? -8 : 8, duration: .12, yoyo: true, repeat: 1 }); play(b, b.dataset.t); } }); }

function verbs(el, les) {
  const ex = items(les, 'v'), vs = [...new Set(ex.map(x => x[2]))]; let drilling = false;
  el.innerHTML = `<div class="seg" role="group">${vs.map((v, n) => `<button type="button" class="${n ? '' : 'on'}" data-v="${v}">${tt(esc(verbName(v, state.target)))} <span>${esc(verbName(v))}</span></button>`).join('')}</div><div class="pane"></div><section class="drillbox"><h2 class="sub">${t('drill')}</h2><div class="stage2"></div></section>`;
  const show = v => { $$('.seg button', el).forEach(b => b.classList.toggle('on', b.dataset.v === v)); $('.pane', el).innerHTML = verbPanel(v, ex); };
  $$('.seg button', el).forEach(b => { b.onclick = () => show(b.dataset.v); }); show(vs[0]); wireForms(el);
  startDrill($('.stage2', el), () => vs);
}
/** The quick drill, used in lessons and on the Verbs screen */
export function startDrill(box, verbsNow) {
  const button = () => { box.innerHTML = btn(t('practise'), 'drill', 'line'); $('[data-act=drill]', box).onclick = play_; };
  async function play_() {
    requestAnimationFrame(() => box.parentElement.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    const r = await run(box, drill(verbsNow()), {}); if (!box.isConnected) return;
    addXp(r.right * 5); box.innerHTML = `<p class="drres"><b>${t('result', { a: r.right, b: r.total })}</b> +${r.right * 5}</p>${btn(t('retry'), 'drill', 'line')}`; right($('.drres', box)); $('[data-act=drill]', box).onclick = play_;
  }
  button();
}

function grammar(el, les) { el.innerHTML = `${rule('rule', note(les.id))}<h2 class="sub">${t('examples')}</h2><div class="pairs">${items(les, 'x').map(x => pair(x[1])).join('')}</div>`; }

function dialogue(el, les) {
  const roles = Object.fromEntries(items(les, 'r').map(x => [x[2], x[1]])), lines = items(les, 'd'); let run_ = 0;
  el.innerHTML = `<div class="seg" role="group"><button type="button" class="on" data-r="">${t('readall')}</button>${Object.entries(roles).map(([r, i]) => `<button type="button" data-r="${r}">${t('role', { x: esc(K(i)) })}</button>`).join('')}</div>
    <div class="chat">${lines.map(([, i, r]) => `<div class="msg ${r}" data-r="${r}"><p class="nm">${tt(esc(T(roles[r])))} <span class="kt">${esc(K(roles[r]))}</span></p>${pair(i, { cls: 'bub' })}<button type="button" class="cover">${t('yourline')}</button></div>`).join('')}</div>`;
  const msgs = $$('.msg', el);
  $$('.seg button', el).forEach(b => { b.onclick = () => {
    $$('.seg button', el).forEach(x => x.classList.toggle('on', x === b)); msgs.forEach(m => m.classList.toggle('mine', m.dataset.r === b.dataset.r));
    run_++; hush(); if (!b.dataset.r) playAll(run_);
  }; });
  $$('.cover', el).forEach(b => { b.onclick = () => { const m = b.parentElement; m.classList.remove('mine'); right($('.bub', m)); const nx = m.nextElementSibling; if (nx && !nx.classList.contains('mine')) play(null, T(+$('.pair', nx).dataset.i), 1, $('.tx', nx)); }; });
  async function playAll(me) { for (const m of msgs) { if (me !== run_ || !m.isConnected) return; m.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (!await play($('[data-act=hear]', m), T(+$('.pair', m).dataset.i), 1, $('.tx', m))) return; await new Promise(r => setTimeout(r, 300)); } }
  return () => { run_++; };
}

function story(el, les) {
  const lines = items(les, 's').map(x => x[1]);
  // every word belongs to a numbered link; its partner in the other column carries the same number
  const side = (i, code) => chunks(i, code).map(c => { const [, a, w, b] = c.s.match(/^([\s\p{P}]*)([\s\S]*?)([\s\p{P}]*)$/u); return `${esc(a)}${c.n && w ? w.split(/(\s+)/).map(x => /\S/.test(x) ? `<span class="wd" data-n="${c.n}">${esc(x)}</span>` : x).join('') : esc(w)}${esc(b)}`; }).join('');
  el.innerHTML = `<p class="tip">${t('tapword')}</p><div class="pairs tale">${lines.map(i => { const p = pair(i, { html: side(i, state.target) }), k = esc(K(i)); return p.replace(`>${k}</p></div>`, () => `>${side(i, state.known)}</p></div>`); }).join('')}</div><div class="pop" role="dialog" aria-live="polite" hidden></div>`;
  const pop = $('.pop', el); let now = null;
  const close = () => { pop.hidden = true; $$('.wd.hit', el).forEach(w => w.classList.remove('hit')); now = null; };
  el.addEventListener('click', async e => {
    const w = e.target.closest('.side.a .wd'); if (!w) { if (!e.target.closest('.pop')) close(); return; }
    const row = w.closest('.pair'), i = +row.dataset.i, n = +w.dataset.n, tx = linked(i, state.target, n), kx = linked(i, state.known, n) || K(i);
    close(); now = w; $$(`.wd[data-n="${n}"]`, row).forEach(x => x.classList.add('hit'));
    const was = inBank(tx); keep(tx, kx);
    pop.innerHTML = `<div class="popin" data-t="${esc(tx)}" data-k="${esc(kx)}">${tt(esc(tx), 'tx', 'p')}${kt(esc(kx), '', 'p')}${tools(tx, false)}<button type="button" class="link" data-act="why" ${window.claude ? '' : 'hidden'}>${t('explain')}</button><div class="why" role="status"></div></div>`;
    pop.hidden = false; const r = w.getBoundingClientRect(), b = el.getBoundingClientRect(), wide = Math.min(300, b.width);
    pop.style.width = wide + 'px'; pop.style.left = Math.max(0, Math.min(r.left - b.left + r.width / 2 - wide / 2, b.width - wide)) + 'px'; pop.style.top = r.bottom - b.top + 10 + 'px';
    gsap.from(pop.firstElementChild, { y: -8, scale: .92, transformOrigin: '50% 0', duration: .35, ease: 'back.out(2.2)', clearProps: 'transform' });
    if (!was) gsap.fromTo($('[data-act=keep]', pop), { scale: .3 }, { scale: 1, duration: .7, delay: .15, ease: 'elastic.out(1.3,.4)' });
    speak(tx);
    $('[data-act=why]', pop).onclick = async ev => { const out = $('.why', pop); ev.target.hidden = true; out.textContent = t('thinking'); try { const a = await explainWord(tx, T(i)); if (!a) throw 0; out.innerHTML = `${a.base ? tt(esc(a.base)) + ' ' : ''}${kt(esc(a.text || ''))}`; } catch { out.textContent = t('aifail'); } };
  });
  const esc_ = e => { if (e.key === 'Escape') close(); }; document.addEventListener('keydown', esc_);
  return () => document.removeEventListener('keydown', esc_);
}

function culture(el, les) {
  const it = les.items, says = [], ways = [];
  it.forEach((x, n) => { if (x[0] === 'p') says.push([x[1], it[n + 1][1]]); if (x[0] === 'f') ways.push([x[1], it[n + 1][1]]); });
  el.innerHTML = `${rule('manners', note(les.id))}<div class="says">${says.map(([p, m]) => `<article>${pair(p, { cls: 'say' })}<h3>${t('means')}</h3>${pair(m, { cls: 'mean' })}</article>`).join('')}</div>
    <div class="ways">${ways.map(([f, i]) => `<article><div class="way f"><h3>${t('formal')}</h3>${pair(f)}</div><div class="way i"><h3>${t('casual')}</h3>${pair(i)}</div></article>`).join('')}</div>`;
}
