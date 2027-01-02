// The frame around every lesson: a bar with progress, the title, and at the end the exercises and the result.
import { course, save, finish, learn } from '../store.js';
import { t } from '../content.js';
import { $, $$, esc, tt, kt, btn, icon, reg, switches, wire, duo } from '../ui.js';
import { gsap, right, mood, count } from '../motion.js';
import { hush } from '../voice.js';
import { run } from '../quiz.js';
import { nextStep, kindName } from './path.js';

/** draws the frame; body is html. Returns the elements the lesson fills */
export function frame(root, { id, kind, lv, own = '', name = '', lead = '', body = '', sw = true, back = 'path' }) {
  const page = document.createElement('div'); page.className = 'lesson k-' + kind; root.append(page); const s = switches(page, lv);
  page.innerHTML = `<header class="bar"><a class="ic" href="#${back}" aria-label="${t('back')}" title="${t('back')}">${icon.close}</a><div class="twin"><i></i></div>${sw ? s.html : ''}</header>
    <div class="stage"><div class="head wrap"><p class="kind">${icon[kind]}${lv ? lv + ' · ' : ''}${kindName(kind)}</p>${own ? tt(esc(own), '', 'h1') + (name && name !== own ? kt(esc(name), '', 'p') : '') : kt(esc(name), '', 'h1')}${lead ? `<p class="lead">${lead}</p>` : ''}</div><div class="body wrap">${body}</div></div>`;
  s.bind(page); wire(page); if (id) { course().last = id; save(); }
  return { page, body: $('.body', page), stage: $('.stage', page), bar: $('.twin i', page) };
}
export const goQuiz = (label = t('quiz')) => `<div class="goquiz">${btn(label, 'quiz', 'sun big')}</div>`;

/** plays questions in the frame, then shows the result. words = card keys that enter the flashcards */
export async function quiz(f, questions, { id, go, pass = 0, cards = [], again, retry = true, after }) {
  hush(); if (!questions.length) return done(f, { id, go, score: 1, cards, again });
  f.page.classList.add('quizzing'); f.stage.innerHTML = ''; scrollTo(0, 0);
  const r = await run(f.stage, questions, { again: retry, feedback: true, onProgress: v => gsap.to(f.bar, { width: v * 100 + '%', duration: .4 }) });
  if (!f.page.isConnected) return; const score = r.total ? r.right / r.total : 1;
  if (after && after(r, score)) return; done(f, { id, go, score, right: r.right, total: r.total, pass, cards, again, missed: r.missed });
}
export function done(f, { id, go, score = 1, right: good, total, pass = 0, cards = [], again, missed = [], extra = '', why = '' }) {
  const ok = score >= pass, xp = ok && id ? finish(id, score) : 0, added = ok ? learn(cards) : 0, next = nextStep(id); f.page.classList.add('quizzing');
  f.stage.innerHTML = `<section class="res">${duo('large')}<h2 tabindex="-1">${t(ok ? score === 1 ? 'perfect' : score < .6 ? 'through' : 'donet' : 'notyet')}</h2>${total ? `<div class="score">${reg(score, `${good}/${total}`, 'big')}</div>` : ''}
    ${ok ? `<p class="xpgot"><b data-n="${xp}">${xp}</b> ${t('xp')}</p>` : `<p>${why || t('passneed', { x: Math.round(pass * 100) })}</p>`}${added ? `<p class="nt">${t('newcards', { x: added })}</p>` : ''}${extra}
    ${missed.length ? `<div class="missed"><h3>${t('lookagain')}</h3>${missed.filter(q => q.t).slice(0, 5).map(q => `<p>${tt(esc(q.t))} <span class="seam"></span> ${kt(esc(q.k))}</p>`).join('')}</div>` : ''}
    <div class="acts">${ok ? btn(`${t('nextl')}`, 'next', 'sun big') : ''}${again ? btn(t('retry'), 'again', ok ? 'line' : 'sun big') : ''}<a class="btn line" href="#path">${t('topath')}</a></div>${ok && next ? `<p class="nt">${[...new Set([kindName(next.kind), esc(next.kt || next.tt)])].join(': ')}</p>` : ''}</section>`;
  gsap.to(f.bar, { width: '100%', duration: .4 }); mood($('.duo', f.stage), ok); right($('.reg', f.stage)); $$('[data-n]', f.stage).forEach(x => count(x, +x.dataset.n)); $('h2', f.stage).focus({ preventScroll: true }); scrollTo(0, 0);
  const n = $('[data-act=next]', f.stage); if (n) n.onclick = () => go(next.id); const a = $('[data-act=again]', f.stage); if (a) a.onclick = again;
}
