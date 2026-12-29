// The dashboard: what to do next, how it is going, and every unit from A1 to C2 with its steps.
import { state, course, streak, day, dueCards, masteredVerbs, knownCards } from '../store.js';
import { map, t, T, K, LEVELS, units, steps, findLesson, unitOf, need, pairFile } from '../content.js';
import { $, $$, esc, tt, kt, icon, btn, reg, duo, num } from '../ui.js';
import { gsap, scene, count, arrive, blink, calm } from '../motion.js';

export const kindName = k => t({ verbs: 'vkind' }[k] || k);
export const isDone = id => id in course().done;
export const unitDone = u => { const s = steps(u); return s.filter(x => isDone(x.id)).length / s.length; };
const full = (lv, u, n) => ({ ...u, lv, n });
export const levelUnits = lv => units(lv).map((u, n) => full(lv, u, n));
export const levelDone = lv => { const s = levelUnits(lv).flatMap(steps); return (s.filter(x => isDone(x.id)).length + isDone('x:' + lv)) / (s.length + 1); };
/** the step after another one, or the first open one from the chosen level on */
export function nextStep(after) {
  const from = LEVELS.indexOf(after ? levelOf(after) || course().level : course().level);
  for (const lv of LEVELS.slice(from)) {
    const all = [...levelUnits(lv).flatMap(u => steps(u).map(s => ({ ...s, u, lv }))), { id: 'x:' + lv, kind: 'exam', tt: '', kt: t('exam', { x: lv }), lv }], at = after ? all.findIndex(s => s.id === after) : -1;
    const open = all.slice(at + 1).find(s => !isDone(s.id)); if (open) return open; after = null;
  }
  return { id: 'a1-greet', kind: 'deck', tt: '', kt: '', lv: 'A1', ...findLesson('a1-greet') };
}
export function levelOf(id) {
  const m = id.match(/^([gvrwtxs]):(.+)$/); if (!m) return findLesson(id)?.lv; if (m[1] === 'x') return m[2]; if ('vwt'.includes(m[1])) return unitOf(m[2])?.lv; if (m[1] === 'r') return map.role.find(r => r.id === m[2])?.lv;
  for (const lv of LEVELS) if (levelUnits(lv).some(u => steps(u).some(s => s.id === id))) return lv;
}
export const stepInfo = id => { const lv = levelOf(id); if (!lv) return null; if (id.startsWith('x:')) return { id, kind: 'exam', tt: '', kt: t('exam', { x: lv }), lv }; for (const u of levelUnits(lv)) { const s = steps(u).find(x => x.id === id); if (s) return { ...s, u, lv }; } return null; };

export async function path(root, { go }) {
  await Promise.all([need('names', 'dict'), pairFile('grammar'), pairFile('sounds')]);
  const c = course(), last = c.last && !isDone(c.last) && stepInfo(c.last), next = last || nextStep(), lv = next.lv, pc = Math.round(levelDone(lv) * 100), days = streak(), verbs = masteredVerbs().length, due = dueCards().length;
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { on: !!state.days[day(i - 6)], n: new Intl.DateTimeFormat(state.known, { weekday: 'narrow' }).format(d) }; });
  const stat = (n, label, href) => `<${href ? `a href="${href}"` : 'div'} class="st"><b data-n="${n}">${n}</b><span>${label}</span></${href ? 'a' : 'div'}>`;
  root.innerHTML = `<section class="now"><div class="wrap"><div class="nowtx"><p class="kind">${icon[next.kind]}${next.lv}${next.u ? ` · ${esc(K(next.u.t))}` : ''} · ${kindName(next.kind)}</p>${next.tt ? tt(esc(next.tt), '', 'h1') + kt(esc(next.kt), '', 'p') : kt(esc(next.kt), '', 'h1')}${btn(t(last ? 'cont' : Object.keys(c.done).length ? 'cont' : 'start'), 'cont', 'sun big')}</div>${duo('large')}</div></section>
  <section class="stats"><div class="wrap">
    <div class="ring" role="img" aria-label="${lv} ${pc}%"><svg viewBox="0 0 120 120"><circle class="r0" cx="60" cy="60" r="52"/><circle class="r1" cx="60" cy="60" r="52" pathLength="100"/><circle class="r0" cx="60" cy="60" r="41"/><circle class="r2" cx="60" cy="60" r="41" pathLength="100"/></svg><b>${lv}</b></div>
    <div class="st"><b><span data-n="${pc}">${pc}</span>%</b><span>${lv} · ${t(lv)}</span></div>
    <div class="st"><b data-n="${days}">${days}</b><span>${t('streak')}</span><div class="week">${week.map(w => `<span class="${w.on ? 'on' : ''}"><i></i>${w.n}</span>`).join('')}</div></div>
    ${stat(c.xp, t('xp'))}${stat(verbs, t('verbsdone'), '#verbs/mine')}${stat(knownCards(), t('wordsdone'), '#book/mine')}${stat(due, t('due'), '#practise/cards')}</div></section>
  <nav class="lvnav" aria-label="${t('path')}"><div class="wrap scroll">${LEVELS.map(v => `<button type="button" data-lv="${v}" class="${v === lv ? 'on' : ''}">${v}</button>`).join('')}</div></nav><div class="lvbox"></div>`;
  $('[data-act=cont]', root).onclick = () => go(next.id);
  const box = $('.lvbox', root), draw = v => { box.innerHTML = level(v, next); $$('[data-lv]', root).forEach(b => b.classList.toggle('on', b.dataset.lv === v)); };
  draw(lv);
  $$('[data-lv]', root).forEach(b => { b.onclick = () => { draw(b.dataset.lv); arrive($$('.unit', box)); const y = $('.lvnav', root).offsetTop - 61; if (scrollY > y) scrollTo({ top: y, behavior: calm() ? 'auto' : 'smooth' }); }; });
  const stop = scene(root, () => {
    gsap.fromTo('.r1', { strokeDashoffset: 100 }, { strokeDashoffset: 100 - pc, duration: 1, ease: 'power3.out' });
    gsap.fromTo('.r2', { strokeDashoffset: 100 }, { strokeDashoffset: 100 - pc, duration: 1.2, ease: 'power3.out' });
    $$('[data-n]', root).forEach(el => +el.dataset.n && count(el, +el.dataset.n)); arrive('.now .ch');
  });
  const wink = setInterval(() => blink($('.duo', root)), 4200);
  return () => { clearInterval(wink); stop(); };
}

function level(v, next) {
  const done = levelDone(v), us = levelUnits(v), here = next.lv === v ? next.u?.id : us.find(u => unitDone(u) < 1)?.id;
  return `<section class="level"><div class="wrap"><header>${num(v, (1 - done) * 7)}<div><h2>${t(v)}</h2><p>${t('c' + v)}</p></div></header>
    ${us.map((u, i) => unit(u, i, u.id === here, next.id)).join('')}
    <a class="exam ${isDone('x:' + v) ? 'done' : ''}" href="#x:${v}">${reg(course().done['x:' + v] ?? 0, icon.exam)}<span><b>${t('exam', { x: v })}</b><small>${t('examhint')}</small></span></a></div></section>`;
}
function unit(u, i, open, nextId) {
  const s = steps(u), n = s.filter(x => isDone(x.id)).length;
  return `<details class="unit" ${open ? 'open' : ''}><summary><span class="un">${i + 1}</span><span class="ut">${tt(esc(T(u.t)), '', 'strong')}${kt(esc(K(u.t)))}<small>${esc(K(u.g))}</small></span><span class="up" style="--p:${n / s.length}"><i></i><small>${n}/${s.length}</small></span></summary>
    <ol class="cards">${s.map(x => step(x, nextId)).join('')}</ol></details>`;
}
const step = (x, nextId) => { const r = course().done[x.id]; return `<li><a class="card ${x.id === nextId ? 'next' : ''} ${r !== undefined ? 'done' : ''}" href="#${x.id}">${reg(r ?? 0, icon[x.kind])}<span class="ct">${x.tt ? tt(esc(x.tt)) + kt(esc(x.kt)) : kt(esc(x.kt), 'solo')}<small>${kindName(x.kind)}${r !== undefined ? ` · ${Math.round(r * 100)}%` : ''}</small></span></a></li>`; };
