// The verb hub: find any verb in either language, see every tense, hear every form, get three real sentences for it, and drill.
import { state, course, masteredVerbs, strength, mastered, addXp, learn } from '../store.js';
import { t, LEVELS, need } from '../content.js';
import { $, $$, esc, tt, kt, btn, icon, tools, play, wire, freePair, reg, toast } from '../ui.js';
import { gsap, arrive, wrong, right } from '../motion.js';
import { frame, quiz, done } from './frame.js';
import { loadVerbs } from '../word.js';
import * as V from '../verbs/index.js';
import { verbQuestions, tenseName } from '../quiz.js';
import { verbHelp, hasAi } from '../ai.js';

const GROUPS = ['ind', 'cond', 'subj', 'inf', 'imp', 'pass'];
let filter = { lv: '', kind: '', q: '' };
export async function verbs(root, { go, sub, refresh }) {
  await Promise.all([loadVerbs(), need('names', 'dict')]); if (!root.isConnected) return; const [a, b] = sub || [];
  if (a === 'drill') return drill(root, { go }, b, sub[2]);
  if (a === 'any') return page(root, { v: decodeURIComponent(sub.slice(1).join('/')) }, go);
  if (a && a !== 'mine') { const i = V.info().findIndex(x => x[0] === a); if (i >= 0) return page(root, { i }, go, b); }
  hub(root, go, a === 'mine');
}
function hub(root, go, mine) {
  const kinds = V.KINDS.filter(k => V.list(state.target).some((_, i) => V.kindsOf(state.target, i).includes(k))), n = masteredVerbs().length, total = V.list(state.target).length;
  root.innerHTML = `<section class="vhero"><div class="wrap"><div><h1>${t('verbhub')}</h1><p class="lead">${t('verblead', { x: total })}</p></div><form class="find" role="search"><label class="fbox">${icon.find}<input id="verb-q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${t('verbsearch')}" aria-label="${t('verbsearch')}" value="${esc(filter.q)}"></label></form></div></section>
  <div class="wrap vh"><div class="tiles three">${tile('speed', icon.verbs, t('speed'), t('speedtip'), '#verbs/drill/speed')}${tile('irr', icon.why, t('irregularc'), t('irregulart'), '#verbs/drill/irregular')}${tile('ten', icon.test, t('tensequiz'), t('tensetip'), '#verbs/drill/tense')}</div>
    <div class="filters"><div class="seg" id="f-lv"><button type="button" data-v="">${t('all')}</button>${LEVELS.map(l => `<button type="button" data-v="${l}">${l}</button>`).join('')}<button type="button" data-v="mine">${icon.tick}${t('mastered')} <span>${n}</span></button></div>
    <div class="seg" id="f-kind"><button type="button" data-v="">${t('all')}</button>${kinds.map(k => `<button type="button" data-v="${k}">${t('k_' + k)}</button>`).join('')}</div></div>
    <div class="vres" aria-live="polite"></div></div>`;
  if (mine) filter.lv = 'mine'; else if (filter.lv === 'mine') filter.lv = '';
  const box = $('.vres', root), q = $('#verb-q', root); let turn = 0, shown = 60;
  const row = (i, form) => { const a = V.list(state.target)[i], b = V.list(state.known)[i], [id, lv] = V.info()[i], p = V.reading(state.target, a), s = strength(id); return `<li><a class="vcard" href="#verbs/${id}"><span class="lvt">${lv}</span><span class="vt">${tt(esc(V.name(state.target, a)))}${p ? `<small class="ph" dir="ltr">${esc(p)}</small>` : ''}</span>${kt(esc(V.name(state.known, b)))}${form ? `<small class="fnd">${t('foundform', { x: `<bdi>${esc(form)}</bdi>` })}</small>` : ''}${s ? `<i class="str" style="--p:${s}" title="${Math.round(s * 100)}%"></i>` : ''}</a></li>`; };
  async function draw(more) {
    const me = ++turn; if (!more) shown = 60; $$('#f-lv button', root).forEach(b => b.classList.toggle('on', b.dataset.v === filter.lv)); $$('#f-kind button', root).forEach(b => b.classList.toggle('on', b.dataset.v === filter.kind));
    const ok = i => (!filter.lv || (filter.lv === 'mine' ? strength(V.info()[i][0]) > 0 : V.info()[i][1] === filter.lv)) && (!filter.kind || V.kindsOf(state.target, i).includes(filter.kind));
    let hits, extra = []; if (filter.q.trim()) { const r = await V.search(filter.q, state.target, state.known); if (me !== turn || !root.isConnected) return; hits = r.hits.filter(h => ok(h.i)); extra = r.more; } else hits = V.list(state.target).map((_, i) => ({ i })).filter(h => ok(h.i));
    box.innerHTML = `${extra.length ? `<div class="newv"><p>${t('notlisted')}</p>${extra.map(x => `<a class="vcard" href="#verbs/any/${encodeURIComponent(x.v)}"><span class="lvt">+</span><span class="vt">${tt(esc(x.v))}</span><span class="kt">${t('makeforms')}</span></a>`).join('')}</div>` : ''}
      ${hits.length ? `<p class="nt">${t('nverbs', { x: hits.length })}</p><ul class="vgrid">${hits.slice(0, shown).map(h => row(h.i, h.form)).join('')}</ul>${hits.length > shown ? btn(t('more'), 'more', 'line') : ''}` : extra.length ? '' : `<p class="nt">${t('noverb')}</p>`}`;
    const m = $('[data-act=more]', box); if (m) m.onclick = () => { shown += 120; draw(true); };
  }
  let wait; q.oninput = () => { filter.q = q.value; clearTimeout(wait); wait = setTimeout(draw, 160); }; $('form', root).onsubmit = async e => { e.preventDefault(); const r = await V.search(q.value, state.target, state.known); if (r.hits[0]?.rank < 2) go('verbs/' + V.info()[r.hits[0].i][0]); else if (r.more[0]) go('verbs/any/' + encodeURIComponent(r.more[0].v)); else wrong(q.closest('.fbox')); };
  for (const [id, key] of [['f-lv', 'lv'], ['f-kind', 'kind']]) $$(`#${id} button`, root).forEach(b => { b.onclick = () => { filter[key] = b.dataset.v; draw(); }; });
  draw();
}
export const tile = (cls, ic, name, tip, href) => `<a class="tilec ${cls}" href="${href}">${ic}<b>${name}</b><small>${tip}</small></a>`;

// ---------- one verb ----------
function page(root, { i = -1, v }, go, want) {
  const l = state.target, cell = i >= 0 ? V.list(l)[i] : { v }, other = i >= 0 ? V.list(state.known)[i] : null, c = V.conj(l, cell); if (!c) { location.hash = 'verbs'; return; }
  const E = V.engine(l), id = i >= 0 ? V.info()[i][0] : '', name = V.name(l, cell), p = V.reading(l, cell), kinds = i >= 0 ? V.kindsOf(l, i) : [], ts = E.tenses.filter(x => c.t[x[0]]), groups = GROUPS.filter(g => ts.some(x => x[3] === g)), s = id ? strength(id) : 0;
  const parts = Object.values(c.parts || {}).flat().filter(x => typeof x === 'string' && x && x !== '-'), irr = kinds.includes('irregular') || Array.isArray(c.irr) && c.irr.length > 0;
  root.innerHTML = `<section class="vhero one"><div class="wrap" data-t="${esc(name)}" data-k="${esc(other ? V.name(state.known, other) : '')}" data-p="${esc(p)}" data-s="${esc(t('verb'))}"><a class="link" href="#verbs">${t('allverbs')}</a><div class="vtop"><div>${tt(esc(name), 'tx', 'h1')}${p ? `<p class="ph" dir="ltr">${esc(p)}</p>` : ''}${other ? kt(esc(V.name(state.known, other)), 'vm', 'p') : '<p class="vm aim"></p>'}</div>${id ? reg(s, `${Math.round(s * 100)}%`, 'big') : ''}</div>
    <div class="vmeta">${i >= 0 ? `<span class="tag">${V.info()[i][1]}</span>` : ''}${kinds.map(k => `<span class="tag">${t('k_' + k)}</span>`).join('')}${irr ? '' : `<span class="tag">${t('regular')}</span>`}${tools(name, { save: true })}</div></div></section>
  <div class="wrap vh"><div class="vinfo">${V.why(l, state.known, c.why) ? `<p>${esc(V.why(l, state.known, c.why))}</p>` : ''}${parts.length ? `<p class="parts"><b>${t('parts')}</b> ${parts.map(x => `<button type="button" class="cell tt" lang="${l}" data-say="${esc(x)}">${esc(x)}</button>`).join(' ')}</p>` : ''}<p class="use"></p></div>
    <div class="acts">${id ? btn(t('drillthis'), 'drill', 'sun') : ''}${id ? btn(course().cards['v:' + id] ? t('incards') : t('tocards'), 'cards', 'line', course().cards['v:' + id] ? 'disabled' : '') : ''}</div>
    <div class="seg" id="v-group" role="tablist">${groups.map((g, n) => `<button type="button" role="tab" data-g="${g}" class="${n ? '' : 'on'}">${t('m_' + g)}</button>`).join('')}</div><div class="tenses"></div></div><div class="panel" hidden></div>`;
  wire(root); $$('.cell', root).forEach(b => { b.onclick = () => play(b, b.dataset.say); });
  const box = $('.tenses', root), panel = $('.panel', root);
  const draw = g => { box.innerHTML = ts.filter(x => x[3] === g).map(x => tense(x)).join(''); arrive($$('.tense', box)); $$('.form', box).forEach(b => { b.onclick = () => showForm(b); }); };
  function tense([tid, own, slot]) {
    const f = c.t[tid], zh = l === 'zh', [who, labels] = E.rowsOf ? E.rowsOf(tid) : /^impn?$/.test(tid) ? [E.impRows, E.impLabels] : [E.rows, E.labels], use = V.use(l, state.known, tid), tr = c.tr?.[tid];
    return `<section class="tense"><h3>${tt(esc(own))}${tenseName(tid) !== own ? `<small>${esc(tenseName(tid))}</small>` : ''}</h3>${use ? `<p class="tuse">${esc(use)}</p>` : ''}<ul>${who.map((w, r) => { const x = [].concat(f[r] ?? '')[0]; if (x === undefined) return ''; const none = !x || x === '-'; return `<li><button type="button" class="form" data-t="${tid}" data-s="${slot}" data-w="${zh ? '3m' : w}" data-m="${zh ? w : 'a'}" data-f="${esc(none ? '' : x)}" ${none ? 'disabled' : ''}><span class="who tt" lang="${l}">${esc(labels[r] || '')}</span><span class="fm tt" lang="${l}">${none ? '—' : esc(x)}${tr?.[r] && !none ? `<small class="ph" dir="ltr">${esc([].concat(tr[r])[0])}</small>` : ''}</span></button></li>`; }).join('')}</ul></section>`;
  }
  // every form: its sound and three sentences, in both languages
  function showForm(b) {
    $$('.form.on', box).forEach(x => x.classList.remove('on')); b.classList.add('on'); play(b, b.dataset.f.split(/\s*[/,;]\s*/)[0]);
    const { s: slot, w, t: tid } = b.dataset, ex = ['a', 'n', 'q'].map(m => [m, i >= 0 ? V.pair(l, state.known, i, slot, w, m) : { T: V.say(l, cell, slot, w, m) }]).filter(([, x]) => x?.T), seen = new Set();
    panel.hidden = false; panel.innerHTML = `<div class="wrap"><button type="button" class="ic x" data-act="shut" aria-label="${t('close')}">${icon.close}</button><p class="pf">${tt(esc(b.dataset.f), 'tx')} <small>${esc(tenseName(tid))} · ${esc($('.who', b).textContent)}</small></p>
      <div class="three">${ex.filter(([, x]) => !seen.has(x.T.t) && seen.add(x.T.t)).map(([m, x]) => `<article class="ex-${m}"><h4>${t({ a: 'says', n: 'saysnot', q: 'asks' }[m])}</h4>${freePair({ t: x.T.t, r: x.T.r, k: x.K?.t })}</article>`).join('')}</div></div>`;
    gsap.from(panel, { yPercent: 40, duration: .35, ease: 'back.out(1.2)', clearProps: 'transform' }); $('[data-act=shut]', panel).onclick = () => { panel.hidden = true; b.classList.remove('on'); b.focus(); };
  }
  $$('#v-group button', root).forEach(b => { b.onclick = () => { $$('#v-group button', root).forEach(x => x.classList.toggle('on', x === b)); draw(b.dataset.g); }; }); draw(groups[0]);
  const d = $('[data-act=drill]', root); if (d) d.onclick = () => go('verbs/drill/one/' + id); const k = $('[data-act=cards]', root); if (k) k.onclick = () => { learn(['v:' + id]); k.disabled = true; k.textContent = t('incards'); right(k); toast(t('newcards', { x: 1 })); };
  if (i < 0) unknown(root, name, ts);
}
/** a verb outside the list: the rules give the forms; meaning and translated sentences come from Claude where he is there */
async function unknown(root, name, ts) {
  const m = $('.aim', root); m.textContent = t('byrules'); if (!await hasAi()) return; m.textContent = t('thinking');
  const a = await verbHelp(name, ts.slice(0, 6).map(x => x[1]).join(', ')).catch(() => null); if (!root.isConnected) return; if (!a) { m.textContent = t('byrules'); return; }
  m.innerHTML = a.exists === false ? t('noverb') : kt(esc(a.means || '')); $('.use', root).innerHTML = a.use ? kt(esc(a.use)) : ''; if (a.examples?.length) $('.vinfo', root).insertAdjacentHTML('beforeend', `<div class="pairs">${a.examples.map(x => freePair({ t: x.t, k: x.k })).join('')}</div>`);
}

// ---------- drills ----------
function pool(kind) {
  const at = LEVELS.indexOf(course().level), all = V.info().map((x, i) => [x, i]).filter(([x]) => LEVELS.indexOf(x[1]) <= Math.max(0, at)).map(([, i]) => i);
  if (kind === 'irregular') { const r = all.filter(i => V.kindsOf(state.target, i).includes('irregular')); return r.length > 8 ? r : V.info().map((_, i) => i).filter(i => V.kindsOf(state.target, i).includes('irregular')); }
  return all;
}
function drill(root, c, kind, one) {
  const list = kind === 'one' ? [V.info().findIndex(x => x[0] === one)] : pool(kind), name = kind === 'one' ? V.name(state.target, V.list(state.target)[list[0]]) : t({ speed: 'speed', irregular: 'irregularc', tense: 'tensequiz' }[kind] || 'drill');
  if (!list.length || list[0] < 0) { location.hash = 'verbs'; return; }
  const f = frame(root, { kind: 'vkind', name, sw: false, back: kind === 'one' ? 'verbs/' + one : 'verbs' }), again = () => { root.replaceChildren(); drill(root, c, kind, one); };
  if (kind === 'speed') return speed(f, list, again);
  if (kind === 'tense') {
    const E = V.engine(state.target), ts = E.tenses.filter(x => x[3] !== 'pass'); f.body.innerHTML = `<p class="tip">${t('tensepick')}</p><div class="seg wrapit">${ts.map(x => `<button type="button" data-v="${x[0]}">${tt(esc(x[1]))} <span>${x[4]}</span></button>`).join('')}</div><div class="goquiz">${btn(t('start'), 'quiz', 'sun big', 'disabled')}</div>`;
    const on = new Set(), b = $('[data-act=quiz]', f.body); $$('.seg button', f.body).forEach(x => { x.onclick = () => { x.classList.toggle('on'); x.classList.contains('on') ? on.add(x.dataset.v) : on.delete(x.dataset.v); b.disabled = !on.size; }; }); b.onclick = () => quiz(f, verbQuestions(list, 12, { tenses: [...on] }), { go: c.go, again }); return;
  }
  quiz(f, verbQuestions(list, kind === 'one' ? 12 : 10, { irregular: kind === 'irregular', tenses: kind === 'one' ? V.engine(state.target).tenses.map(x => x[0]) : undefined }), { go: c.go, again });
}
/** one minute, as many right forms as possible */
function speed(f, list, again) {
  f.body.innerHTML = `<p class="lead">${t('speedtip')}</p><div class="goquiz">${btn(t('start'), 'go1', 'sun big')}</div>`;
  $('[data-act=go1]', f.body).onclick = () => {
    f.page.classList.add('quizzing'); let hits = 0, left = 60, qs = verbQuestions(list, 40), n = 0, over = false; f.stage.innerHTML = `<div class="race"><b class="clock">60</b><b class="hits">0</b></div><div class="rq"></div>`;
    const box = $('.rq', f.stage), clock = $('.clock', f.stage), timer = setInterval(() => { if (!f.page.isConnected) return clearInterval(timer); left--; clock.textContent = left; gsap.set(f.bar, { width: (60 - left) / .6 + '%' }); if (left <= 10) gsap.fromTo(clock, { scale: 1.3 }, { scale: 1, duration: .4 }); if (left <= 0) { clearInterval(timer); end(); } }, 1000);
    const ask = () => {
      const q = qs[n++]; if (!q || over) return over || (clearInterval(timer), end()); box.innerHTML = `<div class="ask">${tt(`${esc(q.before)}<span class="hole">\u2007\u2007\u2007</span>`, 'gapline', 'p')}<p class="hint">${q.hint}</p></div><div class="opts">${q.options.map((o, k) => `<button type="button" class="opt" data-v="${esc(o)}"><kbd>${k + 1}</kbd>${tt(esc(o))}</button>`).join('')}</div>`; box.classList.add('q');
      $$('.opt', box).forEach(b => { b.onclick = () => { const ok = b.dataset.v === q.answer; import('../store.js').then(s => s.verbAnswer(...q.verb, ok)); $$('.opt', box).forEach(x => { x.disabled = true; }); b.classList.add(ok ? 'good' : 'bad'); if (!ok) { const g = $$('.opt', box).find(x => x.dataset.v === q.answer); g?.classList.add('good'); } else { hits++; $('.hits', f.stage).textContent = hits; right(b); } setTimeout(ask, ok ? 260 : 1100); }; });
    };
    const end = () => { over = true; if (!f.page.isConnected) return; const c = course(), best = c.speed || 0; c.speed = Math.max(best, hits); addXp(hits); done(f, { go: () => {}, score: 1, again, extra: `<p class="score2"><b data-n="${hits}">${hits}</b> ${t('rightforms')}</p><p class="nt">${t('best', { x: c.speed })}</p>` }); $('[data-act=next]', f.stage)?.remove(); };
    ask();
  };
}
