// The flashcard: blue side in the new language, coral side in yours. Know it → next box, Practise again → back into the pile.
import { rate, inBank, keep, drop, addXp } from '../store.js';
import { t } from '../content.js';
import { $, esc, tt, kt, btn, icon, play } from '../ui.js';
import { gsap } from '../motion.js';

export function flashcards(root, cards, onDone) {
  let pile = [...cards], turned = false, busy = false, known = 0; const total = cards.length, rtl = () => document.dir === 'rtl' ? -1 : 1;
  root.innerHTML = `<div class="fc"><p class="cnt" aria-live="polite"></p><div class="pile"><i class="under two"></i><i class="under"></i><div class="flip" role="button" tabindex="0"><div class="face front"></div><div class="face rear"></div></div></div>
    <p class="tip">${t('flip')}</p><div class="judge">${btn(t('again'), 'again', 'line')}${btn(t('know'), 'know', '')}</div></div>`;
  const flip = $('.flip', root), front = $('.front', root), rear = $('.rear', root);
  const bars = c => `<div class="tools"><button type="button" class="ic" data-c="hear" aria-label="${t('listen')}">${icon.listen}</button><button type="button" class="ic slow" data-c="slow" aria-label="${t('slow')}">0.7×</button><button type="button" class="ic ${inBank(c.t) ? 'on' : ''}" data-c="keep" aria-label="${t('save')}">${icon.save}</button></div>`;
  function show() {
    const c = pile[0]; if (!c) return onDone(known, total);
    turned = false; gsap.set(flip, { clearProps: 'all' }); const long = c.t.length > 22 ? 'long' : c.t.length > 11 ? 'mid' : '';
    front.innerHTML = `${tt(esc(c.t), 'fw ' + long, 'p')}${c.p ? `<p class="ph" dir="ltr">${esc(c.p)}</p>` : ''}${bars(c)}`; rear.innerHTML = `${kt(esc(c.k), 'fw ' + (c.k.length > 22 ? 'long' : c.k.length > 11 ? 'mid' : ''), 'p')}${tt(esc(c.t), '', 'p')}${bars(c)}`;
    front.inert = false; rear.inert = true; $('.cnt', root).textContent = `${Math.min(known + 1, total)} / ${total}`; root.firstElementChild.dataset.left = Math.min(pile.length, 3);
    gsap.from(flip, { y: 10, scale: .96, duration: .3, ease: 'back.out(2)', clearProps: 'transform' }); busy = false;
  }
  function turn() {
    if (busy || !pile.length) return; turned = !turned; front.inert = turned; rear.inert = !turned;
    gsap.timeline().to(flip, { rotationY: turned ? 180 : 0, duration: .55, ease: 'back.out(1.2)' }).to(flip, { z: 60, duration: .2, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0);
  }
  function judge(ok) {
    if (busy || !pile.length) return; busy = true; const c = pile.shift(); rate(c.key, ok);
    if (ok) { known++; addXp(2); } else pile.splice(Math.min(3, pile.length), 0, c);
    const tl = gsap.timeline({ onComplete: show });
    if (ok) tl.to(flip, { y: -16, duration: .12, ease: 'power2.out' }).to(flip, { x: 420 * rtl(), rotation: 14 * rtl(), opacity: 0, duration: .32, ease: 'power2.in' });
    else tl.to(flip, { keyframes: { x: [0, -10, 9, -6, 0] }, duration: .34 }).to(flip, { y: 40, scale: .9, opacity: 0, duration: .22, ease: 'power2.in' });
  }
  flip.onclick = e => {
    const b = e.target.closest('[data-c]'), c = pile[0]; if (!b) return turn();
    if (b.dataset.c === 'keep') { inBank(c.t) ? drop(c.t) : keep(c.t, c.k, c.p); b.classList.toggle('on', inBank(c.t)); } else play(b, c.t, b.dataset.c === 'slow' ? .7 : 1);
  };
  flip.onkeydown = e => { if (e.target === flip && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); turn(); } };
  $('[data-act=know]', root).onclick = () => judge(true); $('[data-act=again]', root).onclick = () => judge(false);
  show(); return () => gsap.killTweensOf(flip);
}
