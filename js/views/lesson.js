// One step of a unit. The number in the address says which: a1-greet (a lesson), g: grammar, v: verbs, s: sounds, w: writing, t: unit test, x: level exam.
import { state, finish } from '../store.js';
import { t, T, K, items, needLevel, needRefs, need, units, unitOf, unitGrammar, pairFile, pairData, map, plain, target, words, wordInfo, POS, trim } from '../content.js';
import { $, $$, esc, tt, kt, btn, icon, pair, freePair, tools, play, toast, phon, rich, phrase } from '../ui.js';
import { arrive, unfold, right } from '../motion.js';
import { hush, speakAll } from '../voice.js';
import { frame, goQuiz, quiz, done } from './frame.js';
import { stepInfo, levelUnits } from './path.js';
import { make, test, grammarQuiz, verbQuestions } from '../quiz.js';
import { coloured, loadVerbs } from '../word.js';
import * as V from '../verbs/index.js';
import { checkWriting, hasAi } from '../ai.js';
import { letterDrill, soundsBody, wireSounds } from './sounds.js';

const dictKey = r => 'w:' + wordInfo(r)[0];
export async function lesson(root, { go, id }) {
  const kind = { g: 'grammar', v: 'vkind', s: 'sounds', w: 'write', t: 'test', x: 'exam' }[id.match(/^([gvswtx]):/)?.[1]], rest = id.slice(2);
  await Promise.all([need('names', 'dict'), pairFile('grammar'), pairFile('sounds')]);
  const info = stepInfo(id); if (!info) { location.hash = 'path'; return; }
  const lv = info.lv, G = kind === 'grammar' ? pairData('grammar').filter(g => g.id === rest) : kind === 'test' ? unitGrammar(unitOf(rest)) : kind === 'exam' ? pairData('grammar').filter(g => g.lv === lv) : [];
  await Promise.all([needLevel(lv), loadVerbs(), needRefs(G.flatMap(g => (g.at || []).map(a => a[0])))]); if (!root.isConnected) return;
  const again = () => { root.replaceChildren(); VIEW[kind || info.kind](root, ctx); }, ctx = { go, id, rest, lv, info, again };
  VIEW[kind || info.kind](root, ctx); return () => hush();
}

const VIEW = {
  deck(root, c) {
    const its = items(c.id), w = its.filter(x => x[0] === 'w').map(x => x[1]), s = its.filter(x => 'sfip'.includes(x[0])).map(x => x[1]);
    const f = frame(root, { ...c, kind: 'deck', own: c.info.tt, name: c.info.kt, body: `${w.length ? `<div class="wlist">${w.map(wordRow).join('')}</div>` : ''}${s.length ? `<h2 class="sub">${t('examples')}</h2><div class="pairs">${s.map(r => pair(r)).join('')}</div>` : ''}${goQuiz()}` });
    arrive($$('.wrow', f.body)); $('[data-act=quiz]', f.body).onclick = () => quiz(f, make(c.id, c.lv), { ...c, cards: w.map(dictKey) });
  },
  dialogue(root, c) {
    const its = items(c.id), roles = Object.fromEntries(its.filter(x => x[0] === 'r').map(x => [x[2], x[1]])), L = its.filter(x => x[0] === 'd');
    const f = frame(root, { ...c, kind: 'dialogue', own: c.info.tt, name: c.info.kt, body: `${talkBar(roles)}<div class="chat">${L.map(x => bubble(x[1], x[2], roles)).join('')}</div>${goQuiz()}` });
    wireTalk(f.body, L); arrive($$('.msg', f.body)); $('[data-act=quiz]', f.body).onclick = () => quiz(f, make(c.id, c.lv), c);
  },
  story(root, c) {
    const L = items(c.id).filter(x => x[0] === 's').map(x => x[1]), f = frame(root, { ...c, kind: 'story', own: c.info.tt, name: c.info.kt, body: `${readBar()}<div class="tale">${L.map(r => pair(r)).join('')}</div>${goQuiz()}` });
    wireRead(f.body, L); $('[data-act=quiz]', f.body).onclick = () => quiz(f, make(c.id, c.lv), c);
  },
  culture(root, c) {
    const its = items(c.id), says = [], ways = []; for (const x of its) { if (x[0] === 'p') says.push([x[1]]); else if (x[0] === 'm') says.at(-1).push(x[1]); else if (x[0] === 'f') ways.push([x[1]]); else if (x[0] === 'i') ways.at(-1)?.push(x[1]); }
    const f = frame(root, { ...c, kind: 'culture', own: c.info.tt, name: c.info.kt, body: `<div class="says">${says.map(([p, m]) => `<article>${pair(p, { cls: 'say' })}${m ? `<p class="mn"><b>${t('means')}</b> ${kt(esc(K(m)))}</p>` : ''}</article>`).join('')}</div>${ways.length ? `<h2 class="sub">${t('manners')}</h2><div class="ways">${ways.map(([a, b]) => `<article><div class="way f"><h3>${t('formal')}</h3>${pair(a)}</div>${b ? `<div class="way i"><h3>${t('casual')}</h3>${pair(b)}</div>` : ''}</article>`).join('')}</div>` : ''}${goQuiz()}` });
    $('[data-act=quiz]', f.body).onclick = () => quiz(f, make(c.id, c.lv), c);
  },
  grammar(root, c) {
    const g = pairData('grammar').find(x => x.id === c.rest), f = frame(root, { ...c, kind: 'grammar', own: g.own, name: g.t, body: grammarBody(g) + goQuiz(), back: 'path' }), box = $('.rulebox p', f.body);
    unfold(box); wireGrammar(f.body); const qs = grammarQuiz(g, c.lv); const b = $('[data-act=quiz]', f.body); if (qs.length < 3) { b.textContent = t('gotit'); b.onclick = () => done(f, { ...c }); } else b.onclick = () => quiz(f, qs, c);
  },
  vkind(root, c) {
    const list = unitVerbs(unitOf(c.rest)), f = frame(root, { ...c, kind: 'vkind', name: t('unitverbs'), lead: esc(K(c.info.u.t)), body: `<p class="tip">${t('verbtip')}</p><div class="vlist">${list.map(verbRow).join('')}</div>${goQuiz(t('drill'))}` });
    $('[data-act=quiz]', f.body).onclick = () => quiz(f, verbQuestions(list, 10), { ...c, cards: list.map(i => 'v:' + V.info()[i][0]) });
  },
  sounds(root, c) {
    const s = pairData('sounds').find(x => x.id === c.rest), f = frame(root, { ...c, kind: 'sounds', name: s.t, body: soundsBody(s) + goQuiz() }); wireSounds(f.body); const qs = letterDrill(s), b = $('[data-act=quiz]', f.body);
    if (qs.length < 3) { b.textContent = t('gotit'); b.onclick = () => done(f, { ...c }); } else b.onclick = () => quiz(f, qs, c);
  },
  write(root, c) { need('talk').then(() => writing(root, c)); },
  test(root, c) {
    const u = unitOf(c.rest), ids = u.l.map(x => x[0]), f = frame(root, { ...c, kind: 'test', name: t('unittest'), lead: `${esc(K(u.t))}. ${t('testhint')}`, body: goQuiz(t('begin')) });
    $('[data-act=quiz]', f.body).onclick = () => quiz(f, test(ids, c.lv, 14, unitGrammar(u)), { ...c, pass: .8, retry: false });
  },
  exam(root, c) {
    const us = levelUnits(c.lv), f = frame(root, { ...c, kind: 'exam', name: t('exam', { x: c.lv }), lead: t('examhint'), body: goQuiz(t('begin')) });
    $('[data-act=quiz]', f.body).onclick = () => quiz(f, test(us.flatMap(u => u.l.map(x => x[0])), c.lv, 25, pairData('grammar').filter(g => g.lv === c.lv)), { ...c, pass: .8, retry: false, after: (r, score) => { if (score < .8) return false; done(f, { ...c, score, right: r.right, total: r.total, pass: .8, missed: r.missed, extra: card(c.lv, score) }); return true; } });
  },
};
const card = (lv, score) => `<div class="certi"><p class="logo"><i></i><i></i>Paralelo</p><b class="num" style="--o:0px" data-x="${lv}">${lv}</b><p>${esc(target().name)} · ${Math.round(score * 100)}% · ${new Intl.DateTimeFormat(state.known, { dateStyle: 'long' }).format(new Date())}</p><small>${t('notofficial')}</small></div>`;

// ---------- words ----------
export function wordRow(ref) {
  const p = phon(ref), w = wordInfo(ref), text = plain(T(ref)); return `<div class="wrow pair" data-i="${ref}" data-s="${esc(w ? t(POS[w[3]] || 'phrase') : '')}"><div class="side a">${tt(esc(T(ref)), 'tx', 'p')}${p ? `<p class="ph" dir="ltr">${esc(p)}</p>` : ''}</div><div class="side b">${kt(esc(K(ref)), 'veil', 'p')}</div>${tools(text)}</div>`;
}
// ---------- conversations ----------
export const bubble = (ref, who, roles) => `<div class="msg ${who === 'A' ? 'A' : 'B'}" data-who="${who}">${roles[who] !== undefined ? `<p class="nm">${tt(esc(T(roles[who])))}${T(roles[who]) !== K(roles[who]) ? ' ' + kt(esc(K(roles[who]))) : ''}</p>` : ''}${pair(ref)}<button type="button" class="cover" data-act="reveal">${t('yourline')}</button></div>`;
export const talkBar = roles => `<div class="talkbar">${btn(icon.play + t('playall'), 'all', 'line')}<div class="seg" role="group" aria-label="${t('role')}"><button type="button" class="on" data-role="">${t('readall')}</button>${Object.entries(roles).map(([k, r]) => `<button type="button" data-role="${k}">${icon.say}${tt(esc(T(r)))}</button>`).join('')}</div></div>`;
export function wireTalk(root, L) {
  const msgs = $$('.msg', root); $$('[data-role]', root).forEach(b => { b.onclick = () => { $$('[data-role]', root).forEach(x => x.classList.toggle('on', x === b)); msgs.forEach(m => m.classList.toggle('mine', !!b.dataset.role && m.dataset.who === b.dataset.role)); if (b.dataset.role) toast(t('roletip')); }; });
  $$('.cover', root).forEach(b => { b.onclick = () => { const m = b.closest('.msg'); m.classList.remove('mine'); right($('.pair', m)); play(null, plain(T(+$('.pair', m).dataset.i)), 1, $('.tx', m)); }; });
  wirePlay(root, L.map(x => x[1]), i => msgs[i]);
}
const readBar = () => `<div class="talkbar">${btn(icon.play + t('playall'), 'all', 'line')}</div>`;
export const wireRead = (root, L) => wirePlay(root, L, i => $$('.tale .pair', root)[i]);
/** "play all" becomes "stop" while it runs, and follows the text */
export function wirePlay(root, L, el) {
  const b = $('[data-act=all]', root); if (!b) return; let on = false;
  b.onclick = async () => {
    if (on) { hush(); return; } on = true; b.innerHTML = icon.stop + t('stop'); const { follow } = await import('../motion.js');
    const ok = await speakAll(L.map(r => plain(T(r))), { each: i => { $$('.playing', root).forEach(x => x.classList.remove('playing')); const e = el(i); if (!e) return; e.classList.add('playing'); const r = e.getBoundingClientRect(); if (r.bottom > innerHeight - 40 || r.top < 90) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); return follow($('.tx', e), plain(T(L[i]))); } });
    on = false; if (!root.isConnected) return; b.innerHTML = icon.play + t('playall'); $$('.playing', root).forEach(x => x.classList.remove('playing')); if (!ok) toast(t('novoice'));
  };
}
// ---------- grammar ----------
export const table = tb => `<div class="gtab"><table>${tb.h ? `<thead><tr>${tb.h.map(x => `<th scope="col">${rich(x)}</th>`).join('')}</tr></thead>` : ''}<tbody>${tb.r.map(r => `<tr>${r.map((x, i) => x[0] === '~' ? `<th ${i ? '' : 'scope="row"'}>${rich(x.slice(1), false)}</th>` : !/\p{L}/u.test(x) || !i && /^-/.test(x) ? `<th>${esc(x)}</th>` : `<td><button type="button" class="cell tt" lang="${target().code}" dir="${target().dir}" data-say="${esc(x.replace(/\*/g, ''))}">${phrase(x).join('')}</button></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
export function grammarBody(g) {
  const at = g.at || [];
  return `<div class="rulebox"><h2>${t('rule')}</h2>${kt(rich(g.r), 'rl', 'p')}</div>${g.b?.length ? `<div class="gbody">${g.b.map(x => kt(rich(x), '', 'p')).join('')}</div>` : ''}${(g.tb || []).map(table).join('')}
    ${g.no?.length ? `<div class="slips">${g.no.map(([a, b, w]) => `<p><span class="bad">${tt(esc(a))}</span><span class="good">${tt(phrase(b)[0])}${phrase(b)[1]}</span>${w ? kt(rich(w)) : ''}</p>`).join('')}</div>` : ''}
    ${at.length ? `<h2 class="sub">${t('examples')}</h2>${at.length > 1 ? legend() : ''}<div class="pairs">${at.slice(0, 8).map(([r, a, b], i) => i < 2 ? `<div class="pair cl" data-i="${r}"><div class="side a">${coloured(r)}${phon(r) ? `<p class="ph" dir="ltr">${esc(phon(r))}</p>` : ''}</div><div class="side b">${kt(esc(K(r)), 'veil', 'p')}</div>${tools(plain(T(r)), { why: true })}</div>` : pair(r, { mark: [a, b] })).join('')}</div>` : ''}`;
}
const legend = () => '';
export const wireGrammar = root => { $$('.cell', root).forEach(b => { b.onclick = () => play(b, b.dataset.say); }); };
// ---------- verbs of a unit ----------
export function unitVerbs(u) { const all = V.info().map((x, i) => [i, x]).filter(([, x]) => x[1] === u.lv).map(([i]) => i), n = units(u.lv).length; return all.slice(Math.round(all.length * u.n / n), Math.round(all.length * (u.n + 1) / n)); }
export function verbRow(i) {
  const a = V.list(state.target)[i], b = V.list(state.known)[i], id = V.info()[i][0], p = V.reading(state.target, a), s = V.pair(state.target, state.known, i, 'pres', '3m');
  return `<article class="vrow"><header data-t="${esc(V.name(state.target, a))}" data-k="${esc(V.name(state.known, b))}" data-p="${esc(p)}" data-s="${esc(t('verb'))}"><div><a href="#verbs/${id}">${tt(esc(V.name(state.target, a)), 'tx', 'h3')}</a>${p ? `<p class="ph" dir="ltr">${esc(p)}</p>` : ''}</div>${kt(esc(V.name(state.known, b)), 'veil')}${tools(V.name(state.target, a), { say: false })}</header>${s?.T ? freePair({ t: s.T.t, r: s.T.r, k: s.K?.t }) : ''}</article>`;
}
// ---------- writing ----------
export function writing(root, c) {
  const w = map.write[c.rest], u = unitOf(c.rest), key = 'paralelo.draft.' + state.target + c.rest; let draft = ''; try { draft = sessionStorage.getItem(key) || ''; } catch { /* no storage: the draft lives only on the page */ }
  const f = frame(root, { ...c, kind: 'write', own: T(u.t), name: K(u.t), body: `<div class="rulebox"><h2>${t('task')}</h2>${kt(esc(K(w.p)), '', 'p')}</div>
    <h2 class="sub">${t('helpful')}</h2><div class="hints">${w.h.map(r => `<button type="button" class="hintb" data-r="${r}"><span>${tt(esc(T(r)))}${phon(r) ? `<span class="ph" dir="ltr">${esc(phon(r))}</span>` : ''}${kt(esc(K(r)))}</span></button>`).join('')}</div>
    <label class="paper"><span>${t('yourtext')}</span><textarea class="tt" lang="${target().code}" dir="${target().dir}" rows="7" spellcheck="true" placeholder="…">${esc(draft)}</textarea></label><p class="nt count"></p><div class="acts">${btn(t('compare'), 'compare', 'sun big', 'disabled')}</div><div class="after"></div>` });
  const a = $('textarea', f.body), b = $('[data-act=compare]', f.body), cnt = $('.count', f.body), n = () => (a.value.match(/[^.!?。！？؟]+[.!?。！？؟]*/g) || []).filter(x => x.trim().length > 1).length;
  const look = () => { try { sessionStorage.setItem(key, a.value); } catch { /* see above */ } const k = n(), low = a.value.toLowerCase(); cnt.textContent = t('sentences', { x: k, y: w.n }); b.disabled = a.value.trim().length < 3; $$('.hintb', f.body).forEach(x => x.classList.toggle('used', plain(T(+x.dataset.r)).toLowerCase().split(/[\s…]+/).filter(y => y.length > 2).slice(0, 2).every(y => low.includes(trim(y))) && a.value.length > 2)); };
  a.oninput = look; look(); $$('.hintb', f.body).forEach(x => { x.onclick = () => { const s = plain(T(+x.dataset.r)).replace(/…/g, ' '); a.setRangeText(s, a.selectionStart, a.selectionEnd, 'end'); a.focus(); look(); play(null, plain(T(+x.dataset.r)), 1, undefined, undefined, true); }; });
  b.onclick = async () => {
    const box = $('.after', f.body); b.disabled = true; box.innerHTML = `<h2 class="sub">${t('model')}</h2><p class="tip">${t('modeltip')}</p><div class="pairs">${w.m.map(r => pair(r)).join('')}</div><div class="fixes"></div>${goQuiz(t('finish'))}`; arrive($$('.pair', box));
    $('[data-act=quiz]', box).onclick = () => done(f, { ...c, score: Math.min(1, n() / w.n) });
    if (await hasAi()) { const x = $('.fixes', box); x.innerHTML = `<p class="wait">${t('thinking')}</p>`; const r = await checkWriting(K(w.p), a.value, c.lv).catch(() => null); if (!box.isConnected) return; x.innerHTML = r ? `<h2 class="sub">${t('feedback')}</h2>${r.good ? kt(esc(r.good), 'lead', 'p') : ''}${(r.fixes || []).map(y => `<p class="fix"><span class="bad">${tt(esc(y.was))}</span> <span class="good">${tt(esc(y.better))}</span> ${kt(esc(y.why))}</p>`).join('')}${r.text ? freePair({ t: r.text }) : ''}` : `<p class="nt">${t('aifail')}</p>`; }
  };
}
