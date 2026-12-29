// Windows on top of the page: "How do I say ...?" and "Your course" (languages, level, appearance, backup).
import { state, course, save, replace, restore, backup, day } from '../store.js';
import { t, LEVELS, target, known, map, T, K, need, plain } from '../content.js';
import { $, $$, esc, tt, kt, btn, icon, tools, wire, saveFile, toast, phon } from '../ui.js';
import { gsap, arrive, wrong } from '../motion.js';
import { howToSay } from '../ai.js';

export function open(html, id) {
  $(`#${id}`)?.remove(); const d = document.createElement('dialog'); d.id = id; d.className = 'dlg'; d.innerHTML = `<div class="dlgin"><button type="button" class="ic x" data-act="close" aria-label="${t('close')}">${icon.close}</button>${html}</div>`;
  document.body.append(d); d.showModal(); gsap.from(d.firstElementChild, { y: 40, scale: .95, duration: .4, ease: 'back.out(1.5)', clearProps: 'transform' });
  $('[data-act=close]', d).onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.addEventListener('close', () => d.remove());
  addEventListener('hashchange', () => d.open && d.close(), { once: true }); return d;
}

/** the sentences of the course that share most words with the question */
async function phrasebook(q) {
  await need('dict', 'A1', 'A2', 'B1');
  const cut = s => state.known === 'zh' ? [...s].filter(c => /\p{L}/u.test(c)) : s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean), want = new Set(cut(q)); if (!want.size) return [];
  const hits = [], seen = new Set(), try_ = ref => { const k = K(ref); if (seen.has(k)) return; seen.add(k); const w = new Set(cut(k)), same = [...w].filter(x => want.has(x)).reduce((n, x) => n + (x.length > 3 || state.known === 'zh' ? 1 : .3), 0), score = same / Math.sqrt(w.size * want.size); if (score > .3) hits.push([score, ref]); };
  map.words.forEach((_, i) => try_(10000 + i)); for (const c of [2, 3, 4]) for (let i = 0; K(c * 10000 + i); i++) try_(c * 10000 + i);
  return hits.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([, r]) => ({ text: T(r), k: K(r), say: phon(r) }));
}
let lastPhrase = window.claude?.hot?.data?.phrase || '';
window.claude?.hot?.snapshot?.(() => ({ phrase: lastPhrase }));
export function helper() {
  const row = (r, label) => r?.text ? `<article data-t="${esc(plain(r.text))}" data-k="${esc(r.k)}" data-p="${esc(r.say || '')}">${label ? `<h3>${label}</h3>` : ''}${tt(esc(r.text), 'tx', 'p')}${r.say ? `<p class="ph" dir="ltr">${esc(r.say)}</p>` : ''}${label ? '' : kt(esc(r.k), '', 'p')}${tools(plain(r.text))}</article>` : '';
  const d = open(`<h2>${t('helper')}</h2><form><input id="helper-phrase" type="text" maxlength="200" lang="${known().code}" placeholder="${t('helperph')}" aria-label="${t('helperph')}" autocomplete="off" value="${esc(lastPhrase)}">${btn(t('find'), 'find').replace('type="button"', 'type="submit"')}</form><div class="ans" role="status"></div>`, 'dlg-helper');
  const out = $('.ans', d), input = $('input', d); wire(out); input.focus(); input.oninput = () => { lastPhrase = input.value; };
  $('form', d).onsubmit = async e => {
    e.preventDefault(); const q = input.value.trim(); if (!q) return wrong(input);
    out.innerHTML = `<p class="wait">${t('thinking')}</p>`; let a = null, failed = false;
    try { a = await howToSay(q); } catch { failed = true; }
    if (a?.formal?.text) out.innerHTML = `<div class="twoways">${row({ ...a.formal, k: q }, t('formal'))}${row({ ...a.casual, k: q }, t('casual'))}</div>${a.note ? kt(esc(a.note), 'nt', 'p') : ''}`;
    else { const hits = await phrasebook(q); out.innerHTML = (failed ? `<p class="nt">${t('aifail')}</p>` : '') + (hits.length ? `<p class="nt">${t('offline')}</p>${hits.map(h => row(h)).join('')}` : `<p class="nt">${t('nomatch')}</p>`); }
    arrive($$('article', out));
  };
}

export function setTheme(v = state.theme) { state.theme = v; if (v === 'auto') { const host = setTheme.host; if (host) document.documentElement.dataset.theme = host; else delete document.documentElement.dataset.theme; } else document.documentElement.dataset.theme = v; }
setTheme.host = document.documentElement.dataset.theme;

export function you({ go, refresh }) {
  const c = course(), d = open(`<h2>${t('you')}</h2><p class="langsnow"><b class="k">${known().name}</b><span class="seam"></span><b class="l">${target().name}</b></p>${btn(t('change'), 'change', 'line')}
    <h3>${t('startlevel')}</h3><div class="seg" id="set-level">${LEVELS.map(v => `<button type="button" class="${v === c.level ? 'on' : ''}" data-v="${v}">${v}</button>`).join('')}</div>
    <h3>${t('theme')}</h3><div class="seg" id="set-theme">${['auto', 'light', 'dark'].map(v => `<button type="button" class="${v === state.theme ? 'on' : ''}" data-v="${v}">${t(v)}</button>`).join('')}</div>
    <p class="nt">${t('stored')}</p><div class="acts">${btn(t('backup'), 'backup', 'line')}<label class="btn line">${t('restore')}<input type="file" id="set-restore" accept=".json,application/json" hidden></label>${btn(t('reset'), 'reset', 'line')}</div>`, 'dlg-you');
  const seg = (id, f) => $$(`#${id} button`, d).forEach(b => { b.onclick = () => { $$(`#${id} button`, d).forEach(x => x.classList.toggle('on', x === b)); f(b.dataset.v); save(); }; });
  seg('set-level', v => { c.level = v; refresh(); }); seg('set-theme', setTheme);
  $('[data-act=change]', d).onclick = () => { d.close(); go('start'); };
  $('[data-act=backup]', d).onclick = () => saveFile(`paralelo-${day()}.json`, backup(), 'application/json');
  $('#set-restore', d).onchange = async e => { try { restore(await e.target.files[0].text()); location.hash = ''; location.reload(); } catch { toast(t('badfile')); } };
  const r = $('[data-act=reset]', d); let armed = false; r.onclick = () => { if (!armed) { armed = true; r.textContent = t('sure'); r.classList.add('danger'); wrong(r); setTimeout(() => { armed = false; if (r.isConnected) { r.textContent = t('reset'); r.classList.remove('danger'); } }, 4000); return; } replace(); d.close(); go('start'); };
}
