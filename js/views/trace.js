// Writing practice: a pale letter to go over with finger or mouse. The app measures how much of the letter was covered.
import { t, target } from '../content.js';
import { $, $$, esc, btn } from '../ui.js';
import { open } from './dialogs.js';
import { right, wrong } from '../motion.js';

const SIZE = 640, FONT = { ar: "'Noto Naskh Arabic', serif", zh: "'Noto Sans SC', 'PingFang SC', sans-serif" };
/** letters: what to write ; hand = show them as handwriting (Russian cursive) */
export function trace(letters, hand = false) {
  const list = letters.flatMap(x => x.split(/\s+/)).filter(Boolean); if (!list.length) return;
  const d = open(`<h2>${t('trace')}</h2><div class="pad"><div class="seg">${list.map((x, i) => `<button type="button" data-n="${i}" class="tt" lang="${target().code}">${esc(x)}</button>`).join('')}</div>
    <canvas width="${SIZE}" height="${SIZE}" aria-label="${t('trace')}"></canvas><p class="nt" role="status">${t('tracetip')}</p>
    <div class="acts">${btn(t('clear'), 'clear', 'line')}${btn(t('next'), 'nx', 'sun')}</div></div>`, 'dlg-trace');
  const cv = $('canvas', d), g = cv.getContext('2d', { willReadFrequently: true }), says = $('.nt', d);
  const ink = name => getComputedStyle(cv).getPropertyValue(name).trim() || '#2f43e6';
  const probe = document.createElement('i'); cv.after(probe); const color = name => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color || ink(name); };
  let at = 0, strokes = [], now = null, mask = null;

  const face = hand ? 'Georgia, "Times New Roman", serif' : FONT[target().code] || 'Rubik, sans-serif', cut = hand ? 'italic 500' : '600';
  function letter(fill) {
    const x = list[at]; let px = 460; g.font = `${cut} ${px}px ${face}`; const w = g.measureText(x).width; if (w > 520) px = Math.round(px * 520 / w);
    g.font = `${cut} ${px}px ${face}`; g.fillStyle = fill; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const m = g.measureText(x); g.fillText(x, SIZE / 2, SIZE / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  }
  function lines(to, width) {
    to.lineWidth = width; to.lineCap = 'round'; to.lineJoin = 'round';
    for (const s of strokes) { to.beginPath(); to.moveTo(s[0][0], s[0][1]); for (const p of s) to.lineTo(p[0], p[1]); if (s.length < 2) to.lineTo(s[0][0] + .1, s[0][1]); to.stroke(); }
  }
  function paint() {
    g.clearRect(0, 0, SIZE, SIZE); g.strokeStyle = color('--rule'); g.lineWidth = 2; g.setLineDash([8, 10]);
    g.beginPath(); g.moveTo(SIZE / 2, 20); g.lineTo(SIZE / 2, SIZE - 20); g.moveTo(20, SIZE / 2); g.lineTo(SIZE - 20, SIZE / 2); g.stroke(); g.setLineDash([]);
    g.globalAlpha = .22; letter(color('--ink')); g.globalAlpha = 1; g.strokeStyle = color('--l'); lines(g, 30);
  }
  function shape() {
    g.clearRect(0, 0, SIZE, SIZE); letter('#000'); const a = g.getImageData(0, 0, SIZE, SIZE).data; mask = new Uint8Array(SIZE * SIZE);
    for (let i = 0; i < mask.length; i++) mask[i] = a[i * 4 + 3] > 100 ? 1 : 0;
  }
  /** covered = share of the letter that was reached ; clean = share of the ink that stays near the letter */
  function score() {
    const c = document.createElement('canvas'); c.width = SIZE; c.height = SIZE; const h = c.getContext('2d');
    const draw = w => { h.clearRect(0, 0, SIZE, SIZE); lines(h, w); return h.getImageData(0, 0, SIZE, SIZE).data; };
    const wide = draw(64); let all = 0, hit = 0; for (let i = 0; i < mask.length; i += 3) if (mask[i]) { all++; if (wide[i * 4 + 3]) hit++; }
    const thin = draw(8); let total = 0, off = 0;
    for (let y = 28; y < SIZE - 28; y += 4) for (let x = 28; x < SIZE - 28; x += 4) {
      const i = y * SIZE + x; if (!thin[i * 4 + 3]) continue; total++;
      if (![0, 12, 24].some(r => mask[i - r] || mask[i + r] || mask[i - r * SIZE] || mask[i + r * SIZE])) off++;
    }
    return { covered: hit / Math.max(1, all), clean: 1 - off / Math.max(1, total) };
  }
  function choose(i) { at = i; strokes = []; $$('.seg button', d).forEach((b, n) => b.classList.toggle('on', n === i)); shape(); paint(); says.textContent = t('tracetip'); }
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * SIZE, (e.clientY - r.top) / r.height * SIZE]; };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); now = [pos(e)]; strokes.push(now); paint(); };
  cv.onpointermove = e => { if (now) { now.push(pos(e)); paint(); } };
  cv.onpointerup = cv.onpointercancel = () => {
    if (!now) return; now = null; const s = score(); if (s.covered < .88) return;
    says.textContent = t(s.clean > .8 ? 'tracegood' : 'tracemore'); if (s.clean > .8) right(cv);
  };
  $$('.seg button', d).forEach((b, n) => { b.onclick = () => choose(n); });
  $('[data-act=clear]', d).onclick = () => { strokes = []; paint(); wrong(says); };
  $('[data-act=nx]', d).onclick = () => choose((at + 1) % list.length);
  choose(0); document.fonts?.ready.then(() => { if (d.isConnected && !strokes.length) choose(at); });
}
