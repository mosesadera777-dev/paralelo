// A small music box for the songs of the library: plays "G4 1 A4 .5 - 1" (note, beats; "-" is a rest) without any sound files.
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const freq = n => { const m = n.match(/^([A-G])([#b]?)(\d)$/); return m ? 440 * 2 ** ((STEP[m[1]] + (m[2] === '#') - (m[2] === 'b') + (m[3] - 4) * 12 - 9) / 12) : 0; };
let ctx = null, stopNow = () => {};
export const stopMusic = () => stopNow();
/** plays the lines one after the other; each(i) is called when a line starts. Resolves true at the end, false when stopped */
export function playMelody(lines, { bpm = 100, each } = {}) {
  stopNow(); const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return Promise.resolve(false);
  ctx ||= new AC(); ctx.resume?.(); const beat = 60 / bpm, out = ctx.createGain(), timers = []; out.gain.value = .5; out.connect(ctx.destination); let at = ctx.currentTime + .12;
  return new Promise(done => {
    stopNow = () => { timers.forEach(clearTimeout); try { out.gain.setTargetAtTime(0, ctx.currentTime, .03); setTimeout(() => out.disconnect(), 200); } catch { /* already gone */ } stopNow = () => {}; done(false); };
    lines.forEach((line, i) => {
      timers.push(setTimeout(() => each?.(i), (at - ctx.currentTime) * 1000)); const p = line.trim().split(/\s+/);
      for (let k = 0; k + 1 < p.length; k += 2) { const f = freq(p[k]), d = +p[k + 1] * beat; if (f) note(f, at, d, out); at += d; }
    });
    timers.push(setTimeout(() => { stopNow = () => {}; out.disconnect(); done(true); }, (at - ctx.currentTime + .3) * 1000));
  });
}
function note(f, at, d, out) {                         // a soft plucked sound: a triangle with a quiet octave above it
  for (const [type, mul, vol] of [['triangle', 1, .5], ['sine', 2, .14]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f * mul; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .015); g.gain.exponentialRampToValueAtTime(vol * .35, at + Math.max(.05, d * .6)); g.gain.exponentialRampToValueAtTime(.0008, at + d * .98);
    o.connect(g).connect(out); o.start(at); o.stop(at + d);
  }
}
