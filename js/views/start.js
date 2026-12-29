// First visit: choose the two languages, then a level (or take the test).
import { state, course, save } from '../store.js';
import { map, lang, t, loadUi, LEVELS, need, needLevel } from '../content.js';
import { loadVerbs } from '../word.js';
import { $, $$, esc, btn, icon } from '../ui.js';
import { gsap, scene, right, arrive, blink, calm } from '../motion.js';
import { run, placement } from '../quiz.js';

export function start(root, { go }) {
  const guess = map.languages.find(l => navigator.language?.startsWith(l.code))?.code || 'en';
  let k = state.known || guess, l = state.target || (k === 'es' ? 'en' : 'es');
  state.known = k; let stop = () => {};

  const bubble = (code, cls) => `<div class="ch hello ${cls}"><span class="eyes"><b class="ey"><u class="pu"></u></b><b class="ey"><u class="pu"></u></b></span><span class="word" lang="${code}" dir="${lang(code).dir}">${esc(lang(code).hello)}</span></div>`;
  const list = (name, on) => `<div class="langs" role="radiogroup" aria-labelledby="h-${name}">${map.languages.map(x => `<button type="button" role="radio" class="lang ${x.code === on ? 'on' : ''}" aria-checked="${x.code === on}" data-${name}="${x.code}" lang="${x.code}">${x.name}</button>`).join('')}</div>`;

  async function languages(first) {
    await loadUi(k); state.known = k; document.documentElement.lang = k; document.documentElement.dir = lang(k).dir;
    stop(); root.innerHTML = `<div class="start"><header class="hero"><p class="logo"><i></i><i></i>Paralelo</p><div class="hellos">${bubble(k, 'para')}${bubble(l, 'lelo')}</div><h1>${t('tagline')}</h1></header>
      <div class="picks"><section class="pick k"><h2 id="h-k">${t('speak')}</h2>${list('k', k)}</section><section class="pick l"><h2 id="h-l">${t('learn')}</h2>${list('l', l)}<p class="soon">${t('monthly')}</p></section></div>
      <footer class="dock">${btn(t('next'), 'next', 'sun big')}</footer></div>`;
    stop = scene(root, () => {
      if (first) gsap.timeline().from('.hello.para', { xPercent: -60, rotation: -14, duration: .8, ease: 'back.out(1.5)' }).from('.hello.lelo', { xPercent: 60, rotation: 14, duration: .8, ease: 'back.out(1.5)' }, .08);
      gsap.to('.hello.para', { y: -7, rotation: -1.5, duration: 2.4, yoyo: true, repeat: -1, ease: 'sine.inOut' }); gsap.to('.hello.lelo', { y: 7, rotation: 1.5, duration: 2.8, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    });
    $$('[data-k]', root).forEach(b => { b.onclick = () => choose('k', b.dataset.k); });
    $$('[data-l]', root).forEach(b => { b.onclick = () => choose('l', b.dataset.l); });
    let shown = false;
    $('[data-act=next]', root).onclick = async () => {
      const below = $('.pick.l .langs', root).getBoundingClientRect().bottom - $('.dock', root).getBoundingClientRect().top;
      if (below > 60 && !shown) { shown = true; $('.pick.l', root).scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); return; }   // small phones: show the second choice first
      state.target = l; save(); levels(); need('names', 'dict').catch(() => {});
    };
  }
  async function choose(side, code) {                // picking the same language twice swaps the two
    const oldK = k, oldL = l;
    if (side === 'k') { k = code; if (l === k) l = oldK; } else { l = code; if (k === l) k = oldL; }
    if (k !== oldK) await languages(false);          // the page now speaks the chosen language
    else { $$('[data-l]', root).forEach(b => { b.classList.toggle('on', b.dataset.l === l); b.setAttribute('aria-checked', b.dataset.l === l); }); $('.hello.lelo', root).outerHTML = bubble(l, 'lelo'); }
    $(`[data-${side}="${code}"]`, root)?.focus({ preventScroll: true });
    right($(`.hello.${side === 'k' ? 'para' : 'lelo'} .word`, root)); blink($('.hellos', root));
  }

  function levels(suggest) {
    stop(); const c = course(), now = suggest || c.level;
    root.innerHTML = `<div class="start"><header class="bar"><button type="button" class="ic" data-act="back" aria-label="${t('back')}">${icon.back}</button><p class="logo"><i></i><i></i>Paralelo</p></header>
      <div class="wrap"><h1 class="t">${t('levelq')}</h1>${suggest ? `<p class="lead">${t('placeres', { x: `<b>${suggest}</b>` })}</p>` : btn(t('place'), 'test', 'line')}
      <div class="lvls" role="radiogroup">${LEVELS.map(v => `<button type="button" role="radio" class="lvl ${v === now ? 'on' : ''}" aria-checked="${v === now}" data-v="${v}"><b class="num" style="--o:${v === now ? 0 : 4}px" data-x="${v}">${v}</b><span><strong>${t(v)}</strong>${t('c' + v)}</span></button>`).join('')}</div></div>
      <footer class="dock">${btn(t('start'), 'start', 'sun big')}</footer></div>`;
    scrollTo(0, 0); stop = scene(root, () => arrive('.lvl'));
    let level = now;
    $$('.lvl', root).forEach(b => { b.onclick = () => { level = b.dataset.v; $$('.lvl', root).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); gsap.to($('.num', x), { '--o': x === b ? '0px' : '4px', duration: .4, ease: 'back.out(3)' }); }); }; });
    $('[data-act=back]', root).onclick = () => languages(false);
    if ($('[data-act=test]', root)) $('[data-act=test]', root).onclick = test;
    $('[data-act=start]', root).onclick = () => { c.level = level; save(); go('path'); };
  }

  async function test() {
    stop(); stop = () => {};
    root.innerHTML = `<div class="lesson quizzing"><header class="bar"><button type="button" class="ic" data-act="back" aria-label="${t('back')}">${icon.close}</button><div class="twin"><i></i></div></header><div class="stage"></div></div>`;
    $('.bar [data-act=back]', root).onclick = () => levels();
    $('.stage', root).innerHTML = `<p class="wait">${t('thinking')}</p>`; await Promise.all([need('names', 'dict'), needLevel('A1', 'A2', 'B1', 'B2', 'C1'), loadVerbs()]); if (!$('.quizzing', root)) return; $('.stage', root).innerHTML = '';
    const bar = $('.twin i', root), r = await run($('.stage', root), placement(), { again: false, feedback: false, onProgress: v => gsap.to(bar, { width: v * 100 + '%', duration: .4 }) });
    if (!root.isConnected || !$('.quizzing', root)) return;
    const n = r.answers.indexOf(false); levels(LEVELS[n < 0 ? 5 : n]);
  }
  languages(true);
  return () => stop();
}
