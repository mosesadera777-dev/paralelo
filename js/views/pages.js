// The other tabs: Practise, My words, Verbs.
import { state, course, dueCards, drop, day } from '../store.js';
import { t, T, K, P, map, target, VERBS, verbName, verbTable } from '../content.js';
import { $, $$, esc, tt, kt, btn, icon, pair, tools, wire, switches, saveFile, duo } from '../ui.js';
import { scene, arrive, Flip } from '../motion.js';
import { flashcards } from './cards.js';
import { verbPanel, wireForms, startDrill } from './lesson.js';
import { currentLevel } from './path.js';
import { shuffle } from '../quiz.js';

const card = key => key.startsWith('b:') ? { key, t: key.slice(2), k: course().bank[key.slice(2)]?.k ?? '', p: course().bank[key.slice(2)]?.p } : { key, t: T(+key.slice(2)), k: K(+key.slice(2)), p: P(+key.slice(2)) };

export function practise(root) {
  const lv = currentLevel(), lines = shuffle(map.lessons.filter(l => l.level === lv).flatMap(l => l.items).filter(x => 'sdx'.includes(x[0]))).slice(0, 5); let stopCards = () => {};
  root.innerHTML = `<div class="page"><section class="band k"><div class="wrap"><h1>${t('practise')}</h1><div class="rev"></div></div></section><section class="wrap"><header class="hrow"><h2 class="sub">${t('say')}</h2></header><div class="pairs">${lines.map(x => pair(x[1])).join('')}</div></section></div>`;
  const page = $('.page', root), sw = switches(page, lv); $('.hrow', root).insertAdjacentHTML('beforeend', sw.html); sw.bind(root); wire($('.pairs', root));
  const rev = $('.rev', root);
  const home = () => { const n = dueCards().length; rev.innerHTML = n ? `<p class="bign"><b>${n}</b> <span>${t('due')}</span></p>${btn(t('review'), 'review', 'sun big')}` : `${duo('large')}<p class="lead">${t('nodue')}</p>`; if (n) $('[data-act=review]', rev).onclick = () => { stopCards = flashcards(rev, shuffle(dueCards()).slice(0, 20).map(card).filter(c => c.k), home); }; };
  home(); const stop = scene(root, () => arrive('.pairs .pair'));
  return () => { stopCards(); stop(); };
}

export function words(root) {
  const c = course();
  root.innerHTML = `<div class="page"><section class="band l"><div class="wrap"><h1>${t('words')}</h1><p class="bign"><b>${Object.keys(c.bank).length}</b> <span>${t('saved')}</span></p></div></section><section class="wrap"><div class="bankbar"><input type="search" id="bank-search" placeholder="${t('search')}" aria-label="${t('search')}">${btn(t('csv'), 'csv', 'line')}${btn(t('anki'), 'anki', 'line')}</div><div class="pairs kept"></div></section></div>`;
  const list = $('.kept', root), rows = () => Object.entries(course().bank).sort((a, b) => b[1].at.localeCompare(a[1].at));
  const draw = (q = '') => {
    const r = rows().filter(([w, v]) => (w + ' ' + v.k).toLowerCase().includes(q.toLowerCase())); $('.bign b', root).textContent = rows().length;
    list.innerHTML = r.length ? r.map(([w, v]) => `<div class="pair word" data-t="${esc(w)}" data-k="${esc(v.k)}" data-p="${esc(v.p || '')}"><div class="side a">${tt(esc(w), 'tx', 'p')}${v.p ? `<p class="ph" dir="ltr">${esc(v.p)}</p>` : ''}</div><div class="side b">${kt(esc(v.k), 'veil', 'p')}</div><div class="tools">${tools(w).replace(/^<div class="tools">|<\/div>$/g, '').replace(/<button[^>]*data-act="keep"[\s\S]*$/, '')}<button type="button" class="ic" data-rm aria-label="${t('remove')}" title="${t('remove')}">${icon.close}</button></div></div>`).join('') : `<p class="empty">${t('nowords')}</p>`;
    $$('.bankbar .btn', root).forEach(b => { b.disabled = !rows().length; });
  };
  draw(); wire(list);
  $('#bank-search', root).oninput = e => draw(e.target.value);
  list.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; const row = b.closest('.pair'); drop(row.dataset.t); const st = Flip.getState($$('.pair', list)); row.remove(); Flip.from(st, { duration: .35, ease: 'power2.out' }); $('.bign b', root).textContent = rows().length; if (!rows().length) draw(); });
  const q = s => /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s, tab = s => String(s).replace(/[\t\n]/g, ' '), file = `paralelo-${state.target}-${day()}`;
  $('[data-act=csv]', root).onclick = () => saveFile(file + '.csv', '\ufeff' + ['word,translation,pronunciation,saved', ...rows().map(([w, v]) => [w, v.k, v.p || '', v.at].map(q).join(','))].join('\r\n'), 'text/csv');
  $('[data-act=anki]', root).onclick = () => saveFile(file + '-anki.txt', ['#separator:tab', '#html:false', `#deck:Paralelo ${target().name}`, '#columns:Front\tBack\tPronunciation', ...rows().map(([w, v]) => [w, v.k, v.p || ''].map(tab).join('\t'))].join('\n'));
  return () => {};
}

export function verbsPage(root) {
  let v = 'be'; const ex = map.lessons.filter(l => l.kind === 'verbs').flatMap(l => l.items);
  root.innerHTML = `<div class="page"><section class="band l"><div class="wrap"><h1>${t('verbs')}</h1><div class="chips scroll" role="tablist">${VERBS.map(x => `<button type="button" role="tab" data-v="${x}">${tt(esc(verbTable(x)[0]))}<span>${esc(verbName(x))}</span></button>`).join('')}</div></div></section><section class="wrap"><div class="hrow"></div><div class="pane"></div><section class="drillbox"><h2 class="sub">${t('drill')}</h2><div class="stage2"></div></section></section></div>`;
  const page = $('.page', root), sw = switches(page, currentLevel()); $('.hrow', root).innerHTML = sw.html; sw.bind(root); wire(page); wireForms(page);
  const show = x => { v = x; $$('[data-v]', root).forEach(b => { b.classList.toggle('on', b.dataset.v === x); b.setAttribute('aria-selected', b.dataset.v === x); }); $('.pane', root).innerHTML = verbPanel(x, ex); if (!first) arrive($$('.tense', root)); };
  let first = true; show(v); first = false;
  $$('.chips button', root).forEach(b => { b.onclick = () => { show(b.dataset.v); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }; });
  startDrill($('.stage2', root), () => [v]);
  return () => {};
}
