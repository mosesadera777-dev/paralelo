// The reference book: dictionary by theme and level, my words with export, the whole grammar, sounds and writing, words that go together.
import { state, course, learn, masteredVerbs, strength, day, inBank } from '../store.js';
import { t, T, K, map, LEVELS, need, needLevel, needRefs, pairFile, pairData, BIG, plain, target, known, drillable } from '../content.js';
import { $, $$, esc, tt, kt, btn, icon, saveFile, toast, wire, phon, freePair, switches } from '../ui.js';
import { right } from '../motion.js';
import { frame, quiz, goQuiz } from './frame.js';
import { wordRow, grammarBody, wireGrammar } from './lesson.js';
import { soundsBody, wireSounds, letterDrill } from './sounds.js';
import { grammarQuiz } from '../quiz.js';
import { loadVerbs } from '../word.js';
import * as V from '../verbs/index.js';
import { isDone } from './path.js';

const PAGES = ['words', 'mine', 'grammar', 'sounds', 'partners'];
let filter = { q: '', lv: '', topic: '' };
export async function book(root, { go, sub }) {
  const [at = 'words', id] = sub || []; await Promise.all([need('names', 'dict'), pairFile('grammar'), pairFile('sounds'), loadVerbs()]); if (!root.isConnected) return;
  if (at === 'grammar' && id) return grammarPage(root, id, go); if (at === 'sounds' && id) return soundsPage(root, id, go);
  const list = PAGES.filter(p => p !== 'partners' || map.pairs.length);
  root.innerHTML = `<div class="wrap page"><h1 class="t">${t('book')}</h1><nav class="seg subnav">${list.map(p => `<a class="${p === at ? 'on' : ''}" href="#book/${p}" ${p === at ? 'aria-current="page"' : ''}>${t('b_' + p)}</a>`).join('')}</nav><div class="bk"></div></div>`;
  const box = $('.bk', root); wire(root); (SHOW[at] || SHOW.words)(box, root, go);
}
const search = (id, ph, v = '') => `<label class="fbox">${icon.find}<input id="${id}" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ph}" aria-label="${ph}" value="${esc(v)}"></label>`;
const SHOW = {
  words(box, root) {
    const s = switches(box); box.innerHTML = `${search('w-q', t('search'), filter.q)}<div class="filters"><div class="seg" id="w-lv"><button type="button" data-v="">${t('all')}</button>${LEVELS.map(l => `<button type="button" data-v="${l}">${l}</button>`).join('')}</div><label class="pickt"><span>${t('theme2')}</span><select id="w-topic"><option value="">${t('all')}</option>${map.topics.map(([id, r]) => `<option value="${id}" ${filter.topic === id ? 'selected' : ''}>${esc(K(r))}</option>`).join('')}</select></label>${s.html}</div><div class="wout" aria-live="polite"></div>`; s.bind(box);
    let shown = 80; const q = $('#w-q', box), out = $('.wout', box), key = s => plain(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '');
    const draw = () => {
      $$('#w-lv button', box).forEach(b => b.classList.toggle('on', b.dataset.v === filter.lv)); const s = key(filter.q.trim());
      let l = map.words.map((w, i) => [w, BIG + i]).filter(([w]) => (!filter.lv || w[1] === filter.lv) && (!filter.topic || w[2].includes(filter.topic)));
      if (s) l = l.map(x => { const a = key(T(x[1])), b = key(K(x[1])), c = key(phon(x[1]) || ''), r = [a, b, c].map(y => y === s ? 0 : y.split(/[\s,،、]+/).includes(s) ? 1 : y.startsWith(s) ? 2 : s.length > 2 && y.includes(s) ? 3 : 9); return [...x, Math.min(...r)]; }).filter(x => x[2] < 9).sort((a, b) => a[2] - b[2]);
      out.innerHTML = l.length ? `<div class="wcount"><p class="nt">${t('nwords', { x: l.length })}</p>${filter.topic || filter.lv ? btn(t('learnthese'), 'learn', 'line') : ''}</div><div class="wlist">${l.slice(0, shown).map(x => wordRow(x[1])).join('')}</div>${l.length > shown ? btn(t('more'), 'more', 'line') : ''}` : `<p class="nt">${t('nothing')}</p>`;
      const m = $('[data-act=more]', out); if (m) m.onclick = () => { shown += 200; draw(); }; const a = $('[data-act=learn]', out); if (a) a.onclick = () => { const n = learn(l.filter(x => drillable(x[1])).slice(0, 20).map(x => 'w:' + x[0][0])); toast(t('newcards', { x: n })); right(a); };
    };
    let wait; q.oninput = () => { filter.q = q.value; shown = 80; clearTimeout(wait); wait = setTimeout(draw, 140); }; $$('#w-lv button', box).forEach(b => { b.onclick = () => { filter.lv = b.dataset.v; shown = 80; draw(); }; }); $('#w-topic', box).onchange = e => { filter.topic = e.target.value; shown = 80; draw(); }; draw(); root.dataset.on = 'words';
  },
  mine(box) {
    const c = course(), bank = Object.entries(c.bank).sort((a, b) => a[1].at < b[1].at ? 1 : -1), vs = Object.keys(c.verbs).filter(id => strength(id) > 0).sort((a, b) => strength(b) - strength(a)), n = masteredVerbs().length;
    box.innerHTML = `<div class="acts">${btn(t('csv'), 'csv', 'line', bank.length + vs.length ? '' : 'disabled')}${btn(t('anki'), 'anki', 'line', bank.length + vs.length ? '' : 'disabled')}${bank.length ? `<a class="btn sun" href="#practise/cards">${t('review')}</a>` : ''}</div>
      <h2 class="sub">${t('mywords')} · ${bank.length}</h2>${bank.length ? `<div class="wlist">${bank.map(([x, b]) => freePair({ t: x, r: b.p, k: b.k })).join('')}</div>` : `<p class="nt">${t('nowords')}</p>`}
      <h2 class="sub">${t('myverbs')} · ${n}</h2>${vs.length ? `<ul class="vgrid">${vs.map(id => { const i = V.info().findIndex(x => x[0] === id); return i < 0 ? '' : `<li><a class="vcard" href="#verbs/${id}"><span class="lvt">${V.info()[i][1]}</span><span class="vt">${tt(esc(V.name(state.target, V.list(state.target)[i])))}</span>${kt(esc(V.name(state.known, V.list(state.known)[i])))}<i class="str" style="--p:${strength(id)}"></i></a></li>`; }).join('')}</ul>` : `<p class="nt">${t('noverbsyet')}</p>`}`;
    const rows = () => [...bank.map(([x, b]) => [x, b.p || '', b.k, b.s || '']), ...vs.map(id => { const i = V.info().findIndex(x => x[0] === id), a = V.list(state.target)[i]; return i < 0 ? null : [V.name(state.target, a), V.reading(state.target, a), V.name(state.known, V.list(state.known)[i]), t('verb')]; }).filter(Boolean)], file = `paralelo-${state.target}-${day()}`;
    $('[data-act=csv]', box).onclick = () => saveFile(file + '.csv', '\ufeff' + [[target().name, t('showph'), known().name, t('kindw')], ...rows()].map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\r\n'), 'text/csv');
    $('[data-act=anki]', box).onclick = () => saveFile(file + '-anki.txt', `#separator:tab\n#html:false\n#notetype:Basic\n#tags column:3\n` + rows().map(r => [r[0] + (r[1] ? ` (${r[1]})` : ''), r[2], 'paralelo ' + state.target].join('\t')).join('\n'), 'text/plain');
    box.addEventListener('click', e => { const b = e.target.closest('[data-act=keep]'); if (b) setTimeout(() => { const x = b.closest('[data-t]'); if (x && !inBank(x.dataset.t)) x.remove(); }, 250); });
  },
  grammar(box) {
    const G = pairData('grammar'); box.innerHTML = G.length ? `<p class="lead">${t('grammarlead', { x: G.length })}</p>${search('g-q', t('search'))}${LEVELS.map(l => [l, G.filter(g => g.lv === l)]).filter(([, x]) => x.length).map(([l, x]) => `<section data-lv="${l}"><h2 class="sub">${l} · ${t(l)}</h2><ol class="glist">${x.map(g => `<li data-s="${esc((g.t + ' ' + (g.own || '') + ' ' + g.r).toLowerCase())}"><a href="#book/grammar/${g.id}" class="${isDone('g:' + g.id) ? 'done' : ''}"><b>${esc(g.t)}</b>${g.own ? tt(esc(g.own)) : ''}<small>${esc(g.r.replace(/\*/g, ''))}</small></a></li>`).join('')}</ol></section>`).join('')}` : `<p class="nt">${t('nothing')}</p>`;
    const q = $('#g-q', box); if (q) q.oninput = () => { const s = q.value.trim().toLowerCase(); $$('.glist li', box).forEach(li => { li.hidden = s && !li.dataset.s.includes(s); }); $$('section', box).forEach(x => { x.hidden = !$('li:not([hidden])', x); }); };
  },
  sounds(box) { const S = pairData('sounds'); box.innerHTML = S.length ? `<p class="lead">${t('soundslead')}</p><ol class="glist">${S.map(s => `<li><a href="#book/sounds/${s.id}" class="${isDone('s:' + s.id) ? 'done' : ''}"><b>${esc(s.t)}</b><small>${esc((s.i.find(x => x.k === 'b' || x.k === 'r')?.b || '').replace(/\*/g, ''))}</small></a></li>`).join('')}</ol>` : `<p class="nt">${t('nothing')}</p>`; },
  partners(box) {
    const i = map.languages.findIndex(l => l.code === state.target); box.innerHTML = `<p class="lead">${t('p_partnerst')}</p><div class="acts"><a class="btn sun" href="#practise/partners">${t('quiz')}</a></div>${LEVELS.map(l => [l, map.pairs.filter(p => p[1] === l)]).filter(([, x]) => x.length).map(([l, x]) => `<h2 class="sub">${l} · ${t(l)}</h2><div class="wlist">${x.map(p => `${wordRow(p[0])}${p[2][i] ? `<p class="notso">${t('notso')} ${tt(esc(p[2][i]))}</p>` : ''}`).join('')}</div>`).join('')}`;
  },
};
async function grammarPage(root, id, go) {
  const G = pairData('grammar'), n = G.findIndex(x => x.id === id), g = G[n]; if (!g) { location.hash = 'book/grammar'; return; } await needRefs((g.at || []).map(a => a[0])); if (!root.isConnected) return;
  const f = frame(root, { kind: 'grammar', lv: g.lv, own: g.own, name: g.t, back: 'book/grammar', body: `${grammarBody(g)}${goQuiz()}<nav class="prevnext">${G[n - 1] ? `<a class="link" href="#book/grammar/${G[n - 1].id}">${icon.back}${esc(G[n - 1].t)}</a>` : '<span></span>'}${G[n + 1] ? `<a class="link" href="#book/grammar/${G[n + 1].id}">${esc(G[n + 1].t)}${icon.more}</a>` : ''}</nav>` }); wireGrammar(f.body);
  const qs = grammarQuiz(g, g.lv), b = $('[data-act=quiz]', f.body); if (qs.length < 3) b.remove(); else b.onclick = () => quiz(f, qs, { id: 'g:' + g.id, go });
}
async function soundsPage(root, id, go) {
  const s = pairData('sounds').find(x => x.id === id); if (!s) { location.hash = 'book/sounds'; return; } await needLevel('A1'); if (!root.isConnected) return; const f = frame(root, { kind: 'sounds', lv: 'A1', name: s.t, back: 'book/sounds', body: soundsBody(s) + goQuiz() }); wireSounds(f.body);
  const qs = letterDrill(s), b = $('[data-act=quiz]', f.body); if (qs.length < 3) b.remove(); else b.onclick = () => quiz(f, qs, { id: 's:' + s.id, go });
}
