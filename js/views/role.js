// Conversations with choices: the learner picks what to say, the other person reacts, and different choices lead to different ends.

import { t, T, K, map, need, plain, pairFile } from '../content.js';
import { $, $$, esc, tt, kt, btn, pair, play, phon } from '../ui.js';
import { gsap, right, wrong } from '../motion.js';
import { frame, done } from './frame.js';
import { shuffle } from '../quiz.js';
import { hush } from '../voice.js';

let all = null;
export async function role(root, { go, id }) {
  const r = map.role.find(x => x.id === id.slice(2)); if (!r) { location.hash = 'path'; return; }
  await Promise.all([need('names', 'dict', 'talk'), pairFile('grammar'), pairFile('sounds')]); all ||= await (await fetch('data/role.json')).json(); if (!root.isConnected) return;
  const N = all[r.id], f = frame(root, { id, kind: 'role', lv: r.lv, own: T(r.t), name: K(r.t), lead: '', body: `<div class="rulebox"><h2>${t('yourgoal')}</h2>${kt(esc(K(r.g)), '', 'p')}</div><div class="chat live"></div><div class="replies" aria-live="polite"></div>` });
  const chat = $('.chat', f.body), rep = $('.replies', f.body), steps = Object.keys(N).length; let points = 0, asked = 0, seen = 0, auto = false; const again = () => { root.replaceChildren(); role(root, { go, id }); };
  const say = (ref, me, note, cls = '') => { chat.insertAdjacentHTML('beforeend', `<div class="msg ${me ? 'B me' : 'A'}"><p class="nm">${me ? t('youare') : kt(esc(K(r.who)))}</p>${pair(ref)}${note ? `<p class="note ${cls}">${note}</p>` : ''}</div>`); const m = chat.lastElementChild; gsap.from(m, { y: 18, scale: .97, duration: .35, ease: 'back.out(1.6)', clearProps: 'transform' }); return m; };
  const show = async key => {
    const node = N[key]; if (!node) return end(); gsap.to(f.bar, { width: Math.min(95, ++seen / steps * 100) + '%', duration: .4 }); let m; for (const ref of node[0]) m = say(ref); if (!node[1]?.length) return end(key);
    rep.innerHTML = `<h2>${t('yourreply')}</h2>${shuffle(node[1].map((x, n) => [x, n])).map(([x, n]) => `<button type="button" class="reply" data-n="${n}">${tt(esc(T(x[0])), '', 'p')}${phon(x[0]) ? `<p class="ph" dir="ltr">${esc(phon(x[0]))}</p>` : ''}${kt(esc(K(x[0])), 'veil', 'p')}</button>`).join('')}`;
    gsap.from($$('.reply', rep), { y: 16, duration: .3, stagger: .05, ease: 'back.out(1.6)', clearProps: 'transform' }); (m || rep).scrollIntoView({ block: 'center', behavior: 'smooth' }); if (auto) play($('[data-act=hear]', m), plain(T(node[0].at(-1))), 1, $('.tx', m), undefined, true); auto = true;
    $$('.reply', rep).forEach(b => { b.onclick = e => { if (e.target.closest('.veil') && f.page.classList.contains('hidek') && !e.target.closest('.veil').classList.contains('open')) return; choose(node[1][+b.dataset.n], b, key); }; });
  };
  // the best answer goes on, an acceptable one goes on with a remark, a poor one costs a second try or takes the talk somewhere else
  const choose = (x, b, key) => {
    const [ref, next, q, why] = x; hush(); asked++; points += q / 2; $$('.reply', rep).forEach(y => { y.disabled = true; });
    const on = () => { rep.innerHTML = ''; say(ref, true, why ? esc(K(why)) : '', ['no', 'ok', 'yes'][q]); setTimeout(() => show(next), 650); };
    if (q) { right(b); setTimeout(on, 420); return; }
    wrong(b); if (next !== key && N[next]) { setTimeout(on, 620); return; }
    rep.insertAdjacentHTML('beforeend', `<div class="note no"><p>${why ? esc(K(why)) : t('tryother')}</p>${btn(t('tryagain'), 'more', 'line')}</div>`);
    $('[data-act=more]', rep).onclick = () => { $('.note', rep).remove(); b.classList.add('used'); $$('.reply', rep).forEach(y => { y.disabled = y.classList.contains('used'); }); };
  };
  const end = key => { const bad = String(key || '').startsWith('x'); rep.innerHTML = `<div class="goquiz"><p class="lead">${t(bad ? 'rolebad' : 'rolegood')}</p>${btn(t('finish'), 'fin', 'sun big')}</div>`; rep.scrollIntoView({ block: 'center', behavior: 'smooth' }); $('[data-act=fin]', rep).onclick = () => done(f, bad ? { id, go, score: 0, pass: 1, why: t('rolebad'), again } : { id, go, score: asked ? points / asked : 1, again }); };
  show(Object.keys(N)[0]); return () => hush();
}
