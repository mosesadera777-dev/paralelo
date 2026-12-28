// Starts the app and switches between screens. Each screen is a function (root, tools) that returns its own clean-up.
import { state, save } from './store.js';
import { loadMap, loadPack, lesson as find, lang, t } from './content.js';
import { $, icon } from './ui.js';
import { hush } from './voice.js';
import { ScrollTrigger } from './motion.js';
import { start } from './views/start.js';
import { path } from './views/path.js';
import { lesson } from './views/lesson.js';
import { practise, words, verbsPage } from './views/pages.js';
import { helper, you, setTheme } from './views/dialogs.js';

const tabs = { path, practise, words, verbs: verbsPage };
let leave = () => {}, turn = 0;
const go = name => { if (location.hash.slice(1) === name) show(); else location.hash = name; };

async function show() {
  const me = ++turn; let name = location.hash.slice(1); leave(); leave = () => {}; hush(); ScrollTrigger.getAll().forEach(s => s.kill());
  if (!state.known || !state.target || !lang(state.known) || !lang(state.target)) name = 'start';
  else await Promise.all([loadPack(state.known), loadPack(state.target)]);
  if (me !== turn) return;
  const main = $('#app'), les = find(name); if (name !== 'start' && !les && !tabs[name]) name = 'path';
  const root = document.createElement('div'); main.replaceChildren(root); scrollTo(0, 0);
  document.body.className = name === 'start' ? 'v-start' : les ? 'v-lesson' : 'v-tab';
  if (name !== 'start') { document.documentElement.lang = state.known; document.documentElement.dir = lang(state.known).dir; nav(name); }
  const tools = { go, id: name, refresh: show };
  leave = (name === 'start' ? start : les ? lesson : tabs[name])(root, tools) || (() => {});
}

function nav(now) {
  const el = $('#nav');
  el.innerHTML = `<a class="logo" href="#path"><i></i><i></i><span>Paralelo</span></a><div class="tabs">${Object.keys(tabs).map(k => `<a href="#${k}" class="${k === now ? 'on' : ''}" ${k === now ? 'aria-current="page"' : ''}>${icon[k]}<span>${t(k)}</span></a>`).join('')}</div>
    <button type="button" class="asknav" id="open-helper">${icon.helper}<span>${t('helper')}</span></button><button type="button" class="ic" id="open-you" aria-label="${t('you')}" title="${t('you')}">${icon.you}</button>`;
  $('#open-helper').onclick = helper; $('#open-you').onclick = () => you({ go, refresh: show });
}

addEventListener('hashchange', show);
setTheme(state.theme); save();
loadMap().then(() => loadPack('en')).then(show).catch(() => { $('#app').innerHTML = '<p class="fail">The lessons did not load. Check your connection and reload the page.</p>'; });
