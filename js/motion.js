// All movement in one place. The idea: every surface is printed in two inks.
// --o is how far the two inks are out of line. Unsure = apart, right = they snap together.
const { gsap, Flip, SplitText, ScrollTrigger } = window;
gsap.registerPlugin(Flip, SplitText, ScrollTrigger);
gsap.config({ nullTargetWarn: false });
export { gsap, Flip, SplitText, ScrollTrigger };

const still = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => still.matches;
const setSpeed = () => gsap.globalTimeline.timeScale(still.matches ? 100 : 1);   // same end states, no movement
still.addEventListener('change', setSpeed); setSpeed();

/** Runs a view's animations inside gsap.context(); the returned function removes every trace of them. */
export function scene(root, build) { const ctx = gsap.context(build, root); return () => ctx.revert(); }

export const arrive = els => gsap.from(els, { y: 14, duration: .4, stagger: { each: .035, amount: .25 }, ease: 'back.out(1.6)', clearProps: 'transform' });

/** Right answer: the inks snap into line, the tile hops. */
export const right = el => gsap.timeline()
  .to(el, { '--o': '0px', duration: .16, ease: 'power3.in' })
  .to(el, { y: -12, scaleX: .97, scaleY: 1.05, duration: .14, ease: 'power2.out' })
  .to(el, { y: 0, scaleX: 1, scaleY: 1, duration: .55, ease: 'elastic.out(1.1,.45)', clearProps: 'transform' });

/** Wrong answer: a short sideways shake, and the inks slip further apart. */
export const wrong = el => gsap.timeline()
  .to(el, { '--o': '7px', duration: .1 })
  .to(el, { keyframes: { x: [0, -9, 8, -6, 4, 0] }, duration: .42, ease: 'power1.inOut', clearProps: 'transform' }, 0);

/** The pair, Para (coral) and Lelo (blue): they lean together or turn away. */
export function mood(pair, happy) {
  const [a, b] = pair.querySelectorAll('.ch'), rtl = document.dir === 'rtl' ? -1 : 1, tl = gsap.timeline();
  if (happy) tl.to(a, { x: 9 * rtl, rotation: 5 * rtl, duration: .18, ease: 'power2.in' }).to(b, { x: -9 * rtl, rotation: -5 * rtl, duration: .18, ease: 'power2.in' }, 0)
    .to([a, b], { y: -14, duration: .2, ease: 'power2.out', yoyo: true, repeat: 1 }).to([a, b], { rotation: 0, duration: .6, ease: 'elastic.out(1,.4)' });
  else tl.to(a, { x: -8 * rtl, rotation: -7 * rtl, duration: .25 }).to(b, { x: 8 * rtl, rotation: 7 * rtl, duration: .25 }, 0)
    .to(pair.querySelectorAll('.pu'), { keyframes: { x: [0, -3, 3, -2, 0] }, duration: .6 }, .1).to([a, b], { x: 0, rotation: 0, duration: .5, ease: 'power2.inOut' }, '+=.3');
  return tl;
}
export const blink = pair => { if (!calm()) gsap.to(pair.querySelectorAll('.ey'), { scaleY: .1, duration: .07, yoyo: true, repeat: 1, repeatDelay: .04, stagger: { each: .02 } }); };

export const count = (el, to, from = 0) => { const o = { n: from }; return gsap.to(o, { n: to, duration: .9, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.n); } }); };

/** Splits a line into words and lights each one up as the voice reaches it. Returns {at, stop}. */
export function follow(el, text) {
  if (!el || el.querySelector('.wd') || !/\s/.test(text.trim())) return { at() {}, stop() {} };
  const split = new SplitText(el, { type: 'words', wordsClass: 'sw' }), starts = []; let pos = 0;
  for (const w of split.words) { const p = text.indexOf(w.textContent, pos); starts.push(p < 0 ? pos : p); pos = (p < 0 ? pos : p) + w.textContent.length; }
  return {
    at(ci) {
      let k = starts.findLastIndex(s => s <= ci); if (k < 0) k = 0;
      split.words.forEach((w, j) => w.classList.toggle('now', j === k));
      gsap.fromTo(split.words[k], { y: 0 }, { y: -4, duration: .12, yoyo: true, repeat: 1 });
    },
    stop() { gsap.killTweensOf(split.words); split.revert(); },
  };
}
/** Grammar tips arrive word by word, fast enough not to be waited for. */
export function unfold(el) {
  const s = new SplitText(el, { type: 'words' });
  return gsap.from(s.words, { y: 8, opacity: .25, duration: .3, stagger: { amount: .35 }, ease: 'power2.out', onComplete: () => s.revert() });
}
