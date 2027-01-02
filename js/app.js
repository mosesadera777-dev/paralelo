// Starts the app and switches between screens. The address decides: #path, #verbs/be, #library/kalinka, #a1-greet (a lesson), #g:es-ser (a step) ...
// Each screen is a function (root, tools) that may return its own clean-up.
import { state, save, isOld, upgrade } from './store.js';
import { loadMap, loadUi, findLesson, lang, t } from './content.js';
import { $, icon } from './ui.js';
import { hush } from './voice.js';
import { stopMusic } from './music.js';
import { ScrollTrigger } from './motion.js';
import { start } from './views/start.js';
import { path } from './views/path.js';
import { lesson } from './views/lesson.js';
import { role } from './views/role.js';
import { verbs } from './views/verbs.js';
import { practise } from './views/practise.js';
import { library } from './views/library.js';
import { book } from './views/book.js';
import { helper, you, setTheme } from './views/dialogs.js';

const tabs = { path, verbs, practise, library, book };
let leave = () => {}, turn = 0;
const go = name => { if (location.hash.slice(1) === name) show(); else location.hash = name; };

async function show() {
  const me = ++turn; let name = location.hash.slice(1); leave(); leave = () => {}; hush(); stopMusic(); ScrollTrigger.getAll().forEach(s => s.kill());
  if (!state.known || !state.target || !lang(state.known) || !lang(state.target)) name = 'start'; else await loadUi(state.known); if (me !== turn) return;
  let [tab, ...sub] = name.split('/'); const step = findLesson(name) || /^[gvswtx]:/.test(name), talk = /^r:/.test(name); if (name !== 'start' && !step && !talk && !tabs[tab]) [tab, sub] = ['path', []];
  const root = document.createElement('div'); $('#app').replaceChildren(root); scrollTo(0, 0); document.body.className = name === 'start' ? 'v-start' : step || talk ? 'v-lesson' : 'v-tab v-' + tab;
  if (name !== 'start') { document.documentElement.lang = state.known; document.documentElement.dir = lang(state.known).dir; nav(tab); }
  const tools = { go, id: name, sub: sub.length ? sub : null, refresh: show }, slow = setTimeout(() => { if (me === turn && !root.firstChild) root.innerHTML = '<div class="load" role="status"><i></i><i></i></div>'; }, 300);
  try { const bye = await (name === 'start' ? start : talk ? role : step ? lesson : tabs[tab])(root, tools); $('.load', root)?.remove(); if (me === turn) leave = typeof bye === 'function' ? bye : () => {}; else if (typeof bye === 'function') bye(); }
  catch (e) { console.error(e); if (me === turn) { root.innerHTML = `<div class="fail"><p>${t('loadfail')}</p><button type="button" class="btn">${t('retry')}</button></div>`; $('button', root).onclick = show; } } finally { clearTimeout(slow); }
  if (me === turn && name !== 'start') { const h = document.body; h.classList.toggle('inlesson', !!$('.lesson', root)); }
}

function nav(now) {
  const el = $('#nav');
  el.innerHTML = `<a class="logo" href="#path"><i></i><i></i><span>Paralelo</span></a><div class="tabs">${Object.keys(tabs).map(k => `<a href="#${k}" class="${k === now ? 'on' : ''}" ${k === now ? 'aria-current="page"' : ''}>${icon[k]}<span>${t(k)}</span></a>`).join('')}</div>
    <button type="button" class="asknav" id="open-helper">${icon.helper}<span>${t('helper')}</span></button><button type="button" class="ic" id="open-you" aria-label="${t('you')}" title="${t('you')}">${icon.you}</button>`;
  $('#open-helper').onclick = helper; $('#open-you').onclick = () => you({ go, refresh: show }); fit();
}
/** long words (Библиотека) on a narrow window: the labels move under the icons */
function fit() { const el = $('#nav'); el.classList.remove('tight'); el.classList.toggle('tight', innerWidth > 760 && el.scrollWidth > el.clientWidth + 1); }
addEventListener('resize', fit); document.fonts?.ready.then(fit);

addEventListener('hashchange', show);
setTheme(state.theme); save();
loadMap().then(() => loadUi('en')).then(async () => {
  if (isOld()) { const slugs = await fetch('data/v1.json').then(r => r.json()).catch(() => null); if (slugs) upgrade(slugs); }       // progress made with the first version ; no connection: next time
  await show();
}).catch(e => { console.error(e); $('#app').innerHTML = '<p class="fail">The lessons did not load. Check your connection and reload the page.</p>'; });

