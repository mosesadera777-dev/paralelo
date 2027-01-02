// The library: every conversation and story of the course, tales, songs with their melody, poems, proverbs and tongue twisters.
import { state, course, finish } from '../store.js';
import { t, T, K, map, LEVELS, units, need, pairFile } from '../content.js';
import { $, $$, esc, tt, kt, btn, icon, pair, toast } from '../ui.js';
import { arrive } from '../motion.js';
import { frame } from './frame.js';
import { wirePlay } from './lesson.js';
import { kindName } from './path.js';
import { playMelody, stopMusic } from '../music.js';

const SHOW = ['song', 'tale', 'dialogue', 'poem', 'story', 'proverbs', 'twister', 'culture'];
const KINDS = ['dialogue', 'story', 'tale', 'song', 'poem', 'proverbs', 'twister', 'culture'];
let filter = { kind: '', lv: '' };
function shelf() {
  const own = LEVELS.flatMap(lv => units(lv).flatMap(u => u.l.filter(l => ['dialogue', 'story', 'culture'].includes(l[1])).map(l => ({ id: l[0], kind: l[1], lv, t: l[2], href: '#' + l[0] }))));
  const all = [...map.lib.filter(x => !x.lang || x.lang === state.target).map(x => ({ ...x, href: '#library/' + x.id })), ...own], at = LEVELS.indexOf(course().level);
  // your own level first, then the next one up, then one down ... ; inside a level one of each kind in turn
  const far = x => { const d = LEVELS.indexOf(x.lv) - at; return d > 0 ? 2 * d - 1 : -2 * d; }, seen = {}, turn = new Map(all.map(x => [x, seen[x.lv + x.kind] = (seen[x.lv + x.kind] ?? -1) + 1]));
  return all.sort((a, b) => far(a) - far(b) || turn.get(a) - turn.get(b) || SHOW.indexOf(a.kind) - SHOW.indexOf(b.kind));
}
export async function library(root, { go, sub }) {
  await Promise.all([need('names', 'dict', 'lib'), pairFile('grammar'), pairFile('sounds')]); if (!root.isConnected) return; if (sub?.[0]) return item(root, sub[0], go);
  const all = shelf(), kinds = KINDS.filter(k => all.some(x => x.kind === k));
  root.innerHTML = `<div class="wrap page"><h1 class="t">${t('library')}</h1><p class="lead">${t('librarylead')}</p><div class="filters"><div class="seg" id="l-kind"><button type="button" data-v="">${t('all')}</button>${kinds.map(k => `<button type="button" data-v="${k}">${icon[k]}${t('l_' + k)}</button>`).join('')}</div><div class="seg" id="l-lv"><button type="button" data-v="">${t('all')}</button>${LEVELS.map(l => `<button type="button" data-v="${l}">${l}</button>`).join('')}</div></div><div class="shelf"></div></div>`;
  const draw = () => {
    for (const [id, k] of [['l-kind', 'kind'], ['l-lv', 'lv']]) $$(`#${id} button`, root).forEach(b => b.classList.toggle('on', b.dataset.v === filter[k])); const list = all.filter(x => (!filter.kind || x.kind === filter.kind) && (!filter.lv || x.lv === filter.lv));
    $('.shelf', root).innerHTML = list.length ? `<ol class="books">${list.map(x => `<li><a class="bookc b-${x.kind} ${course().done[x.id] !== undefined || course().done['l:' + x.id] !== undefined ? 'done' : ''}" href="${x.href}"><span class="bi">${icon[x.kind]}</span><span class="lvt">${x.lv}</span>${tt(esc(T(x.t)), '', 'strong')}${kt(esc(K(x.t)))}<small>${kindName(x.kind)}</small></a></li>`).join('')}</ol>` : `<p class="nt">${t('nothing')}</p>`; arrive($$('.bookc', root).slice(0, 14));
  };
  for (const [id, k] of [['l-kind', 'kind'], ['l-lv', 'lv']]) $$(`#${id} button`, root).forEach(b => { b.onclick = () => { filter[k] = b.dataset.v; draw(); }; }); draw();
}
function item(root, id, go) {
  const x = map.lib.find(y => y.id === id); if (!x) { location.hash = 'library'; return; } const L = x.i.map(y => y[0]), mel = x.i.map(y => y[1]).filter(Boolean), stops = x.i.map((y, i) => !i || !!y[2]);
  const f = frame(root, { kind: x.kind, lv: x.lv, own: T(x.t), name: K(x.t), back: 'library', body: `${x.a ? kt(esc(K(x.a)), 'lead', 'p') : ''}${x.by ? `<p class="nt">${esc(x.by)}</p>` : ''}<div class="talkbar">${btn(icon.play + t('playall'), 'all', 'line')}${mel.length ? btn(icon.song + t('melody'), 'mel', 'sun') : ''}</div><div class="tale ${x.kind}">${L.map((r, i) => `${stops[i] ? `${i ? '</div>' : ''}<div class="stanza">` : ''}${pair(r)}`).join('')}</div></div><div class="goquiz">${btn(t('finish'), 'fin', 'sun big')}</div>` });
  const row = i => $$('.tale .pair', f.body)[i]; wirePlay(f.body, L, row);
  const m = $('[data-act=mel]', f.body); if (m) { let on = false; m.onclick = async () => { if (on) return stopMusic(); on = true; m.innerHTML = icon.stop + t('stop'); const at = x.i.map((y, i) => y[1] ? i : -1).filter(i => i >= 0); const ok = await playMelody(mel, { bpm: x.bpm || 100, each: i => { $$('.playing', f.body).forEach(p => p.classList.remove('playing')); const r = row(at[i]); r?.classList.add('playing'); if (r) { const b = r.getBoundingClientRect(); if (b.bottom > innerHeight - 40 || b.top < 90) r.scrollIntoView({ block: 'center', behavior: 'smooth' }); } } }); on = false; if (!m.isConnected) return; m.innerHTML = icon.song + t('melody'); $$('.playing', f.body).forEach(p => p.classList.remove('playing')); if (ok === false && !(window.AudioContext || window.webkitAudioContext)) toast(t('novoice')); }; }
  $('[data-act=fin]', f.body).onclick = () => { const xp = finish('l:' + x.id, 1); toast(`+${xp} ${t('xp')}`); go('library'); }; return () => stopMusic();
}
