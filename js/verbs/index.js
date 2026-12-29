// The verb hub's brain: one engine per language behind one door. Engines are fetched only for the two languages in use.
import { agree } from './common.js';
const mod = {}, data = {}; let meta = null;
const FALL = { '2f': '2s', '2d': '2p', '3md': '3p', '3fd': '3p', '2fp': '2p', '3fp': '3p', '2t': '2s', '3n': '3m' };
export async function load(lang, base = '') {
  if (!mod[lang]) mod[lang] = await import(`./${lang}.js`);
  if (!data[lang]) data[lang] = await (await fetch(`${base}data/verbs/${lang}.json`)).json(); if (!meta) meta = await (await fetch(`${base}data/verbs/meta.json`)).json();
  return mod[lang];
}
export function put(lang, engine, list, m) { mod[lang] = engine; data[lang] = list; if (m) meta = m; }       // for tests and tools
export const engine = lang => mod[lang], list = lang => data[lang] || [], info = () => meta || [];
/** the sentence of one language: {t: text, r: pinyin or Latin letters when the engine knows them} */
export function say(lang, cell, slot, who, mode = 'a', own = '') {
  const E = mod[lang]; if (!E || !cell) return null; const w = lang === 'ar' ? who : FALL[who] && !(lang === 'pt' && who === '2t') ? FALL[who] : who, c = {}; for (const k in cell) c[k] = typeof cell[k] === 'string' ? agree(cell[k], w) : cell[k];
  const x = E.say(c, slot, c.sw || w, mode, own); if (!x) return null; const [t, r = ''] = x.split('||'); return /(^|[\s'’])-(?=[\s.?!]|$)/.test(t) ? null : { t, r };          // a form that doesn't exist
}
