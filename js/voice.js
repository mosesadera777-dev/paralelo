// Speaking (speechSynthesis) and listening (SpeechRecognition), both built into the browser.
import { target, plain, clean } from './content.js';
import { extra } from './store.js';

const synth = window.speechSynthesis;
const voiceFor = tag => {
  const list = synth?.getVoices() || [], short = tag.slice(0, 2);
  const same = list.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(short));
  return same.find(v => v.lang.replace('_', '-') === tag && /natural|premium|enhanced|google/i.test(v.name))
    || same.find(v => v.lang.replace('_', '-') === tag) || same[0];
};
synth?.getVoices();                                  // some browsers only load the list once asked
const voicesReady = () => new Promise(ok => {
  if (!synth || synth.getVoices().length) return ok();
  synth.addEventListener('voiceschanged', ok, { once: true }); setTimeout(ok, 700);
});

let stopLast = () => {}, queue = 0;
export function hush() { queue++; stopLast(); synth?.cancel(); }
/** reads several texts one after the other; each(i) is called before every text. Stops when anything else speaks. */
export async function speakAll(texts, { rate = 1, each, gap = 350, code } = {}) {
  hush(); let me = queue;
  for (let i = 0; i < texts.length; i++) {
    const line = each?.(i); const p = speak(texts[i], { rate, code: code?.(i) || target().speech, onWord: line?.at }); me = queue; const ok = await p; line?.stop?.();
    if (!ok) return false; if (me !== queue) return true; await new Promise(r => setTimeout(r, gap)); if (me !== queue) return true;
  }
  return true;
}

/** Reads text aloud. rate 1 or 0.7. onWord(charIndex) follows along. Resolves true when it was spoken. */
export async function speak(text, { rate = 1, code = target().speech, onWord } = {}) {
  hush(); await voicesReady();
  const voice = voiceFor(code), say = plain(text);
  if (!synth || (!voice && synth.getVoices().length)) return speakWithClaude(say, code, rate);
  return new Promise(done => {
    const u = new SpeechSynthesisUtterance(say);
    u.lang = code; u.rate = rate; if (voice) u.voice = voice;
    let heard = false; const end = ok => { clearTimeout(guard); done(ok); };
    const guard = setTimeout(() => { if (!heard) { synth.cancel(); speakWithClaude(say, code, rate).then(end); } }, 2500);
    u.onstart = () => { heard = true; };
    u.onboundary = e => { if (e.name !== 'sentence') onWord?.(e.charIndex); };
    u.onend = () => end(true); u.onerror = e => end(heard || e.error === 'interrupted' || e.error === 'canceled');
    stopLast = () => end(true); synth.speak(u);
  });
}
// Inside claude.ai a device without the right voice can borrow Claude's.
async function speakWithClaude(text, code, rate) {
  const tts = await extra('tts');
  if (!tts) return false;
  try { stopLast = () => tts.stop(); await tts.speak(text, { rate, language: code === 'zh-CN' ? 'zh' : code }); return true; } catch { return false; }
}

// ---------- listening ----------
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = () => !!Rec && !listenRefused;
let listenRefused = false, recNow = null;
/** Resolves {text} or {error: 'refused' | 'silent'} */
export function listen() {
  hush(); recNow?.abort();
  return new Promise(done => {
    const r = recNow = new Rec(); r.lang = target().speech; r.maxAlternatives = 3; r.interimResults = false;
    let out = { error: 'silent' };
    r.onresult = e => { out = { all: [...e.results[0]].map(a => a.transcript), text: e.results[0][0].transcript }; };
    r.onerror = e => { if (['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(e.error)) { listenRefused = true; out = { error: 'refused' }; } };
    r.onend = () => { recNow = null; done(out); };
    try { r.start(); } catch { done({ error: 'refused' }); }
  });
}
export const stopListening = () => recNow?.stop();

// Compare what was heard with the line, word by word (character by character in Chinese)
const bare = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
export function distance(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { let prev = row[0]; row[0] = i; for (let j = 1; j <= b.length; j++) { const keep = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] !== b[j - 1])); prev = keep; } }
  return row[b.length];
}
export function compare(line, heard) {
  const zh = target().code === 'zh', split = s => zh ? [...s].filter(c => /[\p{L}\p{N}]/u.test(c)) : s.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w));
  const pool = split(zh ? heard : bare(heard)).map(bare);
  const marks = split(clean(line)).map(w => {
    const p = bare(w).replace(/\s/g, ''), at = pool.findIndex(h => h === p || (!zh && p.length > 3 && distance(h, p) <= Math.floor(p.length / 4)));
    if (at >= 0) pool.splice(at, 1);
    return { w, ok: at >= 0 };
  });
  return { marks, score: marks.filter(m => m.ok).length / (marks.length || 1) };
}
