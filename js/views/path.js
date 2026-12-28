// The dashboard: what to do next, how it is going, and every lesson from A1 to C2.
import { state, course, streak, day, dueCards } from '../store.js';
import { map, t, T, K, LEVELS, levelLessons } from '../content.js';
import { $, $$, esc, tt, kt, icon, btn, reg, duo } from '../ui.js';
import { gsap, scene, ScrollTrigger, count, arrive, blink } from '../motion.js';

export const kindName = l => t(l.kind === 'verbs' ? 'vkind' : l.kind);
export function nextLesson(after) {
  const c = course(), all = map.lessons, from = after ? all.findIndex(l => l.id === after) + 1 : all.findIndex(l => l.level === c.level);
  return all.slice(from).find(l => !(l.id in c.done)) || all.find(l => !(l.id in c.done)) || all[from] || all[0];
}
export const levelDone = lv => { const ls = levelLessons(lv); return ls.filter(l => l.id in course().done).length / ls.length; };
export const currentLevel = () => LEVELS.slice(LEVELS.indexOf(course().level)).find(v => levelDone(v) < 1) || 'C2';

export function path(root, { go }) {
  const c = course(), next = nextLesson(), lv = currentLevel(), pc = Math.round(levelDone(lv) * 100), days = streak();
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { on: !!state.days[day(i - 6)], n: new Intl.DateTimeFormat(state.known, { weekday: 'narrow' }).format(d) }; });
  root.innerHTML = `<section class="now"><div class="wrap"><div class="nowtx"><p class="kind">${icon[next.kind === 'verbs' ? 'verbs' : next.kind]}${next.level} · ${kindName(next)}</p>${tt(esc(T(next.t)), '', 'h1')}${kt(esc(K(next.t)), '', 'p')}${btn(t('cont'), 'cont', 'sun big')}</div>${duo('large')}</div></section>
  <section class="stats"><div class="wrap">
    <div class="ring" role="img" aria-label="${lv} ${pc}%"><svg viewBox="0 0 120 120"><circle class="r0" cx="60" cy="60" r="52"/><circle class="r1" cx="60" cy="60" r="52" pathLength="100"/><circle class="r0" cx="60" cy="60" r="41"/><circle class="r2" cx="60" cy="60" r="41" pathLength="100"/></svg><b>${lv}</b></div>
    <div class="st"><b><span data-n="${pc}">${pc}</span>%</b><span>${lv} · ${t(lv)}</span></div>
    <div class="st"><b data-n="${days}">${days}</b><span>${t('streak')}</span><div class="week">${week.map(w => `<span class="${w.on ? 'on' : ''}"><i></i>${w.n}</span>`).join('')}</div></div>
    <div class="st"><b data-n="${c.xp}">${c.xp}</b><span>${t('xp')}</span></div>
    <a class="st" href="#words"><b data-n="${Object.keys(c.bank).length}">${Object.keys(c.bank).length}</b><span>${t('saved')}</span></a>
    <a class="st" href="#practise"><b data-n="${dueCards().length}">${dueCards().length}</b><span>${t('due')}</span></a></div></section>
  <nav class="lvnav" aria-label="${t('path')}"><div class="wrap scroll">${LEVELS.map(v => `<button type="button" data-lv="${v}">${v}</button>`).join('')}</div></nav>
  ${LEVELS.map(v => section(v, next.id)).join('')}`;

  $('[data-act=cont]', root).onclick = () => go(next.id);
  $$('[data-lv]', root).forEach(b => { b.onclick = () => $(`#lv-${b.dataset.lv}`, root).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); });
  const stop = scene(root, () => {
    gsap.fromTo('.r1', { strokeDashoffset: 100 }, { strokeDashoffset: 100 - pc, duration: 1, ease: 'power3.out' });
    gsap.fromTo('.r2', { strokeDashoffset: 100 }, { strokeDashoffset: 100 - pc, duration: 1.2, ease: 'power3.out' });
    $$('[data-n]', root).forEach(el => +el.dataset.n && count(el, +el.dataset.n));
    $$('.level', root).forEach(s => ScrollTrigger.create({ trigger: s, start: 'top 45%', end: 'bottom 45%', onToggle: x => { const b = $(`[data-lv="${s.dataset.level}"]`, root); b.classList.toggle('on', x.isActive); } }));
    arrive('.now .ch');
  });
  const wink = setInterval(() => blink($('.duo', root)), 4200);
  return () => { clearInterval(wink); stop(); };
}

function section(v, nextId) {
  const ls = levelLessons(v), done = levelDone(v), c = course();
  return `<section class="level" id="lv-${v}" data-level="${v}"><div class="wrap"><header><b class="num" data-x="${v}" style="--o:${(1 - done) * 7}px">${v}</b><div><h2>${t(v)}</h2><p>${t('c' + v)}</p></div></header>
    <ol class="cards">${ls.map(l => { const s = c.done[l.id]; return `<li><a class="card ${l.id === nextId ? 'next' : ''} ${s !== undefined ? 'done' : ''}" href="#${l.id}">${reg(s ?? 0, icon[l.kind])}<span class="ct">${tt(esc(T(l.t)))}${kt(esc(K(l.t)))}<small>${kindName(l)}${s !== undefined ? ` · ${Math.round(s * 100)}%` : ''}</small></span></a></li>`; }).join('')}</ol></div></section>`;
}
