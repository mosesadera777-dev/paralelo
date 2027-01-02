// Arabic verbs: a root of three (or four) consonants is poured into a pattern. Everything is built with full vowel marks.
// Inside, a word is a string of consonants and vowels: a i u short, A I U long, Y = ā written ى, * = helping alif, _ = silent alif, J = -in, Z = -an, ~ at the end = a last vowel that is dropped in speech.
import { set } from './common.js';

const V = 'aiuAIUYJZ', isV = c => c !== undefined && V.includes(c), mark = { a: '\u064E', i: '\u0650', u: '\u064F', A: '\u064E\u0627', I: '\u0650\u064A', U: '\u064F\u0648', J: '\u064D', Z: '\u064B\u0649' };
const RO = { 'ء': 'ʾ', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'ḥ', 'خ': 'kh', 'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 'ṣ', 'ض': 'ḍ', 'ط': 'ṭ', 'ظ': 'ẓ', 'ع': 'ʿ', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w', 'ي': 'y', 'ة': '', a: 'a', i: 'i', u: 'u', A: 'ā', I: 'ī', U: 'ū', Y: 'ā', J: 'in', Z: 'an', _: '', '*': '' };
/** which letter carries the hamza? */
function seat(t, i, soft) {
  const p = t[i - 1]; let j = i + 1; if (t[j] === 'ء') j++; const n = t[j];
  if (i === 0) return n === 'i' || n === 'I' ? 'إ' : 'أ';
  if (n === undefined || j + 1 === t.length && (n === 'J' || soft && 'aiu'.includes(n))) return p === 'a' ? 'أ' : p === 'i' ? 'ئ' : p === 'u' ? 'ؤ' : 'ء';
  const P = 'iIي'.includes(p) ? 3 : 'uU'.includes(p) ? 2 : p === 'a' ? 1 : 0, N = 'iIJ'.includes(n) ? 3 : 'uU'.includes(n) ? 2 : isV(n) ? 1 : 0, m = Math.max(P, N);
  if (m === 3) return 'ئ'; if (p === 'A' || p === 'U') return N === 2 ? 'ؤ' : 'ء'; return m === 2 ? 'ؤ' : 'أ';
}
export function write(x, noun) {
  const t = x.replace('~', ''), soft = x.endsWith('~'); let o = '';
  for (let i = 0; i < t.length; i++) {
    const c = t[i]; if (c === '*' || c === '_') { o += 'ا'; continue; }
    if (isV(c)) { o += c === 'Y' ? '\u064E' + (t[i - 1] === 'ي' ? 'ا' : 'ى') : mark[c]; continue; }
    const g = c === 'ء' ? seat(t, i, soft) : c; if (g === 'أ' && t[i + 1] === 'A') { o += 'آ'; i++; continue; }
    o += g; if (t[i + 1] === c) { o += '\u0651'; i++; } if (!isV(t[i + 1]) && c !== 'ة' && !(noun && i === t.length - 1)) o += '\u0652';
  }
  return o;
}
/** full = "aktub(u)" for the tables, otherwise as it is said in a sentence: "aktub" */
export function roman(x, full) {
  let t = x, e = ''; if (t.endsWith('~')) { t = t.slice(0, -2); if (full) e = `(${x[x.length - 2]})`; }
  return [...t].map((c, i) => c === 'ء' && i === 0 ? '' : RO[c] ?? c).join('') + e;
}
const BACK = Object.entries(RO).filter(([, v]) => v).map(([k, v]) => [v, k]).filter(([v]) => !/^(in|an)$/.test(v)).sort((a, b) => b[0].length - a[0].length);
/** "kitāba" → كِتَابَة */
export function fromRoman(s) {
  let t = '', r = s.replace(/^(?=[aiuāīū])/, 'ʾ'), fin = ''; const m = r.match(/(ā)!$/); if (m) { r = r.slice(0, -2); fin = 'Y'; }
  while (r) { const h = BACK.find(([v]) => r.startsWith(v)); if (!h) { r = r.slice(1); continue; } t += h[1]; r = r.slice(h[0].length); }
  if (t.endsWith('a')) t += 'ة'; return t.replace(/Y(?=.)/g, 'A').replace(/Y$/, 'A') + fin;
}
const fix = t => t.replace(/ء([aiu])ء(?![aiuAIUYJء])/g, (_, v) => 'ء' + v.toUpperCase()).replace(/u[وي](?=([^aiuAIUYJZ~_]))/g, (m, n, i, s) => s[i + 1] === n ? m : 'U').replace(/i[وي](?=([^aiuAIUYJZ~_]))/g, (m, n, i, s) => s[i + 1] === n ? m : 'I');

// ---- patterns: past, present (without the person), passive past, passive present, "doing", "done", the noun
const S = {
  1: ['FaEvL', 'aFEoL', 'FuEiL', 'uFEaL', 'FAEiL', 'maFEUL', ''], 2: ['FaEEaL', 'uFaEEiL', 'FuEEiL', 'uFaEEaL', 'muFaEEiL', 'muFaEEaL', 'taFEIL'], 3: ['FAEaL', 'uFAEiL', 'FUEiL', 'uFAEaL', 'muFAEiL', 'muFAEaL', 'muFAEaLaة'],
  4: ['ءaFEaL', 'uFEiL', 'ءuFEiL', 'uFEaL', 'muFEiL', 'muFEaL', 'ءiFEAL'], 5: ['taFaEEaL', 'ataFaEEaL', 'tuFuEEiL', 'utaFaEEaL', 'mutaFaEEiL', 'mutaFaEEaL', 'taFaEEuL'], 6: ['taFAEaL', 'ataFAEaL', 'tuFUEiL', 'utaFAEaL', 'mutaFAEiL', 'mutaFAEaL', 'taFAEuL'],
  7: ['*inFaEaL', 'anFaEiL', '*unFuEiL', 'unFaEaL', 'munFaEiL', 'munFaEaL', '*inFiEAL'], 8: ['*iFXaEaL', 'aFXaEiL', '*uFXuEiL', 'uFXaEaL', 'muFXaEiL', 'muFXaEaL', '*iFXiEAL'], 10: ['*istaFEaL', 'astaFEiL', '*ustuFEiL', 'ustaFEaL', 'mustaFEiL', 'mustaFEaL', '*istiFEAL'],
  11: ['FaELaQ', 'uFaELiQ', 'FuELiQ', 'uFaELaQ', 'muFaELiQ', 'muFaELaQ', 'FaELaQaة'], 12: ['taFaELaQ', 'ataFaELaQ', 'tuFuELiQ', 'utaFaELaQ', 'mutaFaELiQ', 'mutaFaELaQ', 'taFaELuQ'],
};
// a weak letter in the middle: [before a vowel, before a consonant]
const H = {
  1: [['FAL', 'FvL'], ['aFOL', 'aFoL'], ['FIL', 'FiL'], ['uFAL', 'uFaL'], 'FAءiL', 'maFPL', ''], 4: [['ءaFAL', 'ءaFaL'], ['uFIL', 'uFiL'], ['ءuFIL', 'ءuFiL'], ['uFAL', 'uFaL'], 'muFIL', 'muFAL', 'ءiFALaة'],
  7: [['*inFAL', '*inFaL'], ['anFAL', 'anFaL'], ['*unFIL', '*unFiL'], ['unFAL', 'unFaL'], 'munFAL', 'munFAL', '*inFiyAL'], 8: [['*iFXAL', '*iFXaL'], ['aFXAL', 'aFXaL'], ['*uFXIL', '*uFXiL'], ['uFXAL', 'uFXaL'], 'muFXAL', 'muFXAL', '*iFXiyAL'],
  10: [['*istaFAL', '*istaFaL'], ['astaFIL', 'astaFiL'], ['*ustuFIL', '*ustuFiL'], ['ustaFAL', 'ustaFaL'], 'mustaFIL', 'mustaFAL', '*istiFALaة'],
};
// the same letter twice at the end
const K = {
  1: [['FaLL', 'FaLvL'], ['aFoLL', 'aFLoL'], ['FuLL', 'FuLiL'], ['uFaLL', 'uFLaL'], 'FALL', 'maFLUL', ''], 3: [['FALL', 'FALaL'], ['uFALL', 'uFALiL'], ['FULL', 'FULiL'], ['uFALL', 'uFALaL'], 'muFALL', 'muFALL', 'muFALLaة'], 4: [['ءaFaLL', 'ءaFLaL'], ['uFiLL', 'uFLiL'], ['ءuFiLL', 'ءuFLiL'], ['uFaLL', 'uFLaL'], 'muFiLL', 'muFaLL', 'ءiFLAL'],
  6: [['taFALL', 'taFALaL'], ['ataFALL', 'ataFALaL'], null, null, 'mutaFALL', '', 'taFALL'], 7: [['*inFaLL', '*inFaLaL'], ['anFaLL', 'anFaLiL'], ['*unFuLL', '*unFuLiL'], ['unFaLL', 'unFaLaL'], 'munFaLL', 'munFaLL', '*inFiLAL'], 8: [['*iFXaLL', '*iFXaLaL'], ['aFXaLL', 'aFXaLiL'], ['*uFXuLL', '*uFXuLiL'], ['uFXaLL', 'uFXaLaL'], 'muFXaLL', 'muFXaLL', '*iFXiLAL'],
  9: [['*iFEaLL', '*iFEaLaL'], ['aFEaLL', 'aFEaLiL'], null, null, 'muFEaLL', '', '*iFEiLAL'], 10: [['*istaFaLL', '*istaFLaL'], ['astaFiLL', 'astaFLiL'], ['*ustuFiLL', '*ustuFLiL'], ['ustaFaLL', 'ustaFLaL'], 'mustaFiLL', 'mustaFaLL', '*istiFLAL'], 14: [['*iFEaLaQQ', '*iFEaLQaQ'], ['aFEaLiQQ', 'aFEaLQiQ'], null, null, 'muFEaLiQQ', '', '*iFEiLQAQ'],
};
const LIT = { t: 'ت', n: 'ن', s: 'س', m: 'م', y: 'ي', w: 'و' };

// ---- which vowels does a basic (form I) verb take? past + present
const VOW = {}; const put1 = (k, s) => { for (const x of s.split(' ')) VOW[x] ||= k; };
put1('au', 'كتب درس دخل خرج نظر طلب شكر رقص ترك سكن طبخ رسم حضر نشر خلق حكم صدق قتل سقط نقل ذكر حصل رفض بلغ قعد عبر هرب ركض سجد نصر قصد مكث سكت برز كنس سلك نقد نقص سرد أكل أخذ أمر أمل صرخ طرد حلم رقد جمد نبت بصق صدر خنق حشد شعر برد حدث نفذ فقد_ بذل قفل لمس_ حجب ثبت كتم فسد عاد قال كان زار دار ذاق طاف فاز لام ساق قاد رام ثار جاع تاب مات صام قام عام جال جاز فاق حام مد رد عد شد سد صب جر ضم ظن مر دل حل هز دق رش شق حك كف فك غش سر عم ضر خص حث جس قص لف سب دعا شكا رجا نجا تلا خلا محا نما عفا غزا سما بدا صحا علا دنا قسا لها كسا هجا طفا');
put1('ai', 'جلس ضرب غسل كسر حمل عرف رجع نزل سرق كذب حفر قسم ربط عقد حجز عزف قفز هزم غفر صرف كشف عرض فصل قصف ملك حرم سبق عدل شتم غلب خدم فرض قطف نسب حبس دفن حذف عكس خلط غزل نبض قبض ختم نطق نسج كسب فقد حرق عجز صبر لمس قدر عزم هبط نتج عطس وصل وجد وعد وقف وزن ولد وثب وصف ورد وجب وعظ وفد وأد باع سار صار طار غاب ضاع زاد مال قاس عاش شاب جاء ضاق فاض هام خاب طاب بات شاع لان ساح صاح صاد عاب كال هاج قل خف تم صح رن حن فر جف عف حق ضل رمى مشى بكى بنى قضى جرى حكى شفى كفى طوى نوى روى شوى كوى هوى وفى وعى وقى أتى مضى سقى هدى عصى أوى حمى درى ثنى كنى جنى');
put1('aa', 'ذهب فتح قرأ سأل بدأ نجح بحث ظهر سمح صنع جمع دفع منع رفع قطع شرح زرع لمع سحب شحن مدح جرح بعث نصح ذبح نفع خضع نهض سبح مسح رحل طرح فحص فضح شغل قهر طبع خدع نشأ لجأ ملأ سحر صدع خلع لعن دهن وضع وقع وهب ودع سعى نهى رعى رأى نأى أبى طغى');
put1('ia', 'شرب فهم عمل لعب سمع علم ركب لبس حفظ فرح حزن غضب تعب ضحك صعد شهد قبل ندم مرض خسر ربح سلم غرق كره طمع عطش شبع قلق فشل يئس رحم أسف أمن ألف أذن صحب لحق بخل سئم جهل كسل ملل نفد عرج برئ شمل خجل ضجر نشط وجع وجل وسع وطئ خاف نام شاء نال هاب كاد زال غار حار مل ظل مس شم عض ود بر لذ نسي بقي لقي خشي رضي بلي شقي حيي قوي فني خفي عمي غني');
put1('uu', 'كبر صغر حسن بعد قرب كثر سهل صعب ضعف كرم عظم قصر طهر نظف سرع بطؤ ثقل جمل كمل');
put1('ii', 'ورث وثق ولي حسب');
const FORM3 = set('آخذ آزر آنس'), QUAD = set('ترجم تلفز تمتم تلمذ'), NOSH = v => v.replace(/[\u064B-\u0650\u0652\u0670]/g, '');
const F2 = set('فكر غير قرر نظف رتب جرب فضل صور علم_ كلم حدد حول حضر_ قدم_ رحب وصل_ سجل صدق_ شجع شغل_ صلح_ طور عبر_ قلد قلل كرر لون مثل مثل نظم نوع وفر وقع_ وضح عين غنى سمى صلى ضحى ربى غطى أكد أثر أجل أخر أدى أيد أسس ألف_ هنأ حيا');

function parse(s, code) {
  const L = [], d = []; for (const c of s) { if (c === 'ّ') d[L.length - 1] = 1; else if (c === 'آ') L.push('ء', 'ا'); else L.push('أإؤئ'.includes(c) ? 'ء' : c); }
  const n = L.length, R = (form, F, E, l, x = {}) => { const hol = E === 'ا', def = 'ىاي'.includes(l) && l !== undefined; const wk = l === 'ا' && form === 1 ? 'و' : 'ي'; return { form, F, E: hol ? 'و' : E, L: def ? wk : l, hol, def, gem: x.gem || !hol && !def && E === l && ![2, 5].includes(form), ...x }; };
  if (n === 2 && d[1]) return one(R(1, L[0], L[1], L[1], { gem: true }), s, code);
  if (n === 3) { if (d[1]) return R(2, L[0], L[1], L[2]); if (d[2]) return L[0] === 'ء' ? R(4, L[1], L[2], L[2], { gem: true }) : L[1] === 'ا' ? R(3, L[0], L[2], L[2], { gem: true }) : null; return one(R(1, L[0], L[1], L[2]), s, code); }
  if (L[0] === 'ا') {
    if (L[1] === 'س' && L[2] === 'ت' && (n === 6 || n === 5 && d[4])) return n === 5 ? R(10, L[3], L[4], L[4], { gem: true }) : R(10, L[3], L[4], L[5]);
    if (L[1] === 'ن' && L[2] !== 'ت' && (n === 5 || n === 4 && d[3])) return n === 4 ? R(7, L[2], L[3], L[3], { gem: true }) : R(7, L[2], L[3], L[4]);
    if (d[1] && n === 4) return R(8, L[1], L[2], L[3], { X: L[1], first: L[1] === 'ت' ? 'و' : L[1] });
    if (d[1] && n === 3 && d[2]) return R(8, L[1], L[2], L[2], { X: L[1], gem: true });
    const inf = L[2] === 'ت' || L[2] === 'ط' && 'صضط'.includes(L[1]) || L[2] === 'د' && 'زد'.includes(L[1]);
    if (inf && n === 5 && !d[4]) return R(8, L[1], L[3], L[4], { X: L[2] }); if (inf && n === 4 && d[3]) return R(8, L[1], L[3], L[3], { X: L[2], gem: true });
    if (n === 4 && d[3]) return R(9, L[1], L[2], L[3], { gem: true }); if (n === 5 && d[4]) return R(14, L[1], L[2], L[3], { Q: L[4], gem: true, def: false }); return null;
  }
  if (L[0] === 'ت' && n >= 4) {
    if (n === 4 && d[2]) return R(5, L[1], L[2], L[3]); if (n === 5 && L[2] === 'ا') return R(6, L[1], L[3], L[4]); if (n === 4 && L[2] === 'ا' && d[3]) return R(6, L[1], L[3], L[3], { gem: true });
    if (n === 5) return R(12, L[1], L[2], L[3], { Q: L[4], def: false, gem: false }); if (n === 4 && !QUAD.has(s) && L[1] !== 'ا') return R(5, L[1], L[2], L[3]);
  }
  if (n === 4) {
    if (L[1] === 'ا') return L[0] === 'ء' && !FORM3.has(s) ? R(4, 'ء', L[2], L[3]) : R(3, L[0], L[2], L[3]); if (L[0] === 'ء') return R(4, L[1], L[2], L[3]);
    return R(11, L[0], L[1], L[2], { Q: 'ىا'.includes(L[3]) ? 'ي' : L[3], def: false, gem: false });
  }
  return null;
}
/** the vowels of a form I verb */
function one(r, s, code) {
  const k = s.replace('ّ', ''), g = 'ءهعحغخ'; r.known = !!(code || VOW[k]); r.code = code || VOW[k] || (r.gem ? 'au' : r.hol ? 'au' : r.def ? { 'ي': 'ia' }[s.slice(-1)] || (r.L === 'و' ? 'au' : 'ai') : r.F === 'و' ? 'ai' : g.includes(r.E) || g.includes(r.L) ? 'aa' : 'au');
  if (r.hol && r.code[0] === 'a' && r.code[1] === 'i') r.E = 'ي'; return r;
}
export function norm(text) {
  const s = text.trim().replace(/[\u0640]/g, '').replace(/^ات([^ّ\s])([^ّ\s])(?=\s|$)/, 'اتّ$1$2');  const [w, ...x] = s.split(/\s+/), k = NOSH(w); if (!/^[\u0621-\u064A\u0651]+$/.test(k) || k.replace(/ّ/g, '').length > 7) return null;
  return x.length && !/^(aa|ai|au|ia|ii|uu)$/.test(x[0]) && !/^[a-zāīūḥṣḍṭẓʿʾ!]+$/.test(x[0]) ? null : [k, ...x].join(' ');
}
export const WHO = ['1s', '2s', '2f', '3m', '3f', '2d', '3md', '3fd', '1p', '2p', '2fp', '3p', '3fp'];
const PR = [...'ءتتيتتيتنتتيي'], LAYSA = ['لasتu', 'لasتa', 'لasتi', 'لayسa~', 'لayسaت', 'لasتumA', 'لayسA', 'لayسaتA', 'لasنA', 'لasتum', 'لasتuننa', 'لayسU_', 'لasنa'].map(x => x.replace(/s/g, 'س').replace(/y/g, 'ي').replace(/m/g, 'م'));
const pastS = (x, c) => [c + 'تu', c + 'تa', c + 'تi', x + 'a~', x + 'aت', c + 'تuمA', x + 'A', x + 'aتA', c + 'نA', c + 'تuم', c + 'تuننa', x + 'U_', c + 'نa'];
const pastW = (b, k) => k === 'i' ? [b + 'Iتu', b + 'Iتa', b + 'Iتi', b + 'iيa', b + 'iيaت', b + 'IتuمA', b + 'iيA', b + 'iيaتA', b + 'IنA', b + 'Iتuم', b + 'Iتuننa', b + 'U_', b + 'Iنa'] : (w => [b + w + 'تu', b + w + 'تa', b + w + 'تi', b + (k === 'w' ? 'A' : 'Y'), b + 'aت', b + w + 'تuمA', b + w + 'A', b + 'aتA', b + w + 'نA', b + w + 'تuم', b + w + 'تuننa', b + 'aو_', b + w + 'نa'])(k === 'w' ? 'aو' : 'aي');
const ends = (x, c, e) => ({ ind: [x + 'u~', x + 'u~', x + 'Iنa~', x + 'u~', x + 'u~', x + 'Aنi~', x + 'Aنi~', x + 'Aنi~', x + 'u~', x + 'Uنa~', c + 'نa', x + 'Uنa~', c + 'نa'], sub: [x + 'a~', x + 'a~', x + 'I', x + 'a~', x + 'a~', x + 'A', x + 'A', x + 'A', x + 'a~', x + 'U_', c + 'نa', x + 'U_', c + 'نa'], jus: [e, e, x + 'I', e, e, x + 'A', x + 'A', x + 'A', e, x + 'U_', c + 'نa', x + 'U_', c + 'نa'] });
const endsW = (b, k) => { const D = { I: ['I', 'Iنa~', 'iيAنi~', 'Uنa~', 'Iنa', 'iيa', 'I', 'iيA', 'U_', 'i'], U: ['U', 'Iنa~', 'uوAنi~', 'Uنa~', 'Uنa', 'uوa', 'I', 'uوA', 'U_', 'u'], A: ['Y', 'aينa~', 'aيAنi~', 'aونa~', 'aينa', 'Y', 'aي', 'aيA', 'aو_', 'a'] }[k].map(x => b + x), f = (s, fs, du, pl, fp) => [s, s, fs, s, s, du, du, du, s, pl, fp, pl, fp]; return { ind: f(D[0], D[1], D[2], D[3], D[4]), sub: f(D[5], D[6], D[7], D[8], D[4]), jus: f(D[9], D[6], D[7], D[8], D[4]) }; };
const pre = (x, k) => { const o = {}; for (const m in x) o[m] = x[m].map((s, i) => fix(PR[i] + s)); return o; };

const cache = {};
/** "to have" is said with لدى (at) and an ending for the person; the time is shown by كان */
const LADA = ['لَدَيَّ', 'لَدَيْكَ', 'لَدَيْكِ', 'لَدَيْهِ', 'لَدَيْهَا', 'لَدَيْكُمَا', 'لَدَيْهِمَا', 'لَدَيْهِمَا', 'لَدَيْنَا', 'لَدَيْكُمْ', 'لَدَيْكُنَّ', 'لَدَيْهِمْ', 'لَدَيْهِنَّ'], LADAR = ['ladayya', 'ladayka', 'ladayki', 'ladayhi', 'ladayhā', 'ladaykumā', 'ladayhimā', 'ladayhimā', 'ladaynā', 'ladaykum', 'ladaykunna', 'ladayhim', 'ladayhinna'];
const LADAT = { past: ['كَانَ', 'kāna'], pres: null, fut: ['سَيَكُونُ', 'sa-yakūnu'], subj: ['يَكُونَ', 'yakūna'], juss: ['يَكُنْ', 'yakun'] };
function lada1() { const t = {}, tr = {}; for (const k in LADAT) { const h = LADAT[k]; t[k] = LADA.map(x => h ? `${h[0]} ${x}` : x); tr[k] = LADAR.map(x => h ? `${h[1]} ${x}` : x); } return { base: 'لدى', refl: false, t, tr, tok: {}, inf: 'لَدَى', infr: 'ladā', parts: ['لَدَى'], partsr: ['ladā'], root: '', form: 0, code: '', irr: true, why: 'lada', guess: false, known: true }; }
export function conj(text) {
  if (/^\s*ل\u064E?د\u064E?ى(\s|$)/.test(text)) return cache['لدى'] ||= lada1();
  const kn = norm(text), pasv = /^\s*[\u0621-\u064A]\u064F/.test(text), k0 = kn && (pasv ? kn + ' *' : kn); if (!k0) return null; if (cache[k0]) return cache[k0]; const [w0, ...ex] = kn.split(' '); let code = /^(aa|ai|au|ia|ii|uu)$/.test(ex[0]) ? ex.shift() : '', masdar = ex[0] || '';
  let word = w0; if (!code && !masdar && F2.has(w0) && !VOW[w0]) word = w0.slice(0, 2) + 'ّ' + w0.slice(2);
  const laysa = word === 'ليس', r = laysa ? { form: 1, F: 'ل', E: 'ي', L: 'س', code: 'ai', known: true } : parse(word, code); if (!r) return null;
  const { form, F, E, L, Q = '', X = 'ت' } = r, v = r.code?.[0], o = r.code?.[1], UP = { a: 'A', i: 'I', u: 'U' };
  const T = (s, vv = v, oo = o) => s == null ? s : fix([...s].map(c => c === 'F' ? F : c === 'E' ? E : c === 'L' ? L : c === 'Q' ? Q : c === 'X' ? X : c === 'v' ? vv : c === 'o' ? oo : c === 'O' ? UP[oo] : c === 'P' ? (E === 'ي' ? 'I' : 'U') : LIT[c] || c).join(''));
  const tb = r.hol ? H[form] : r.gem ? K[form] : S[form]; if (!tb) return null; const see = word === 'رأى' ? 1 : word === 'أرى' ? 4 : 0;
  // a first radical w disappears in the present: waṣala → yaṣilu
  const drop = form === 1 && F === 'و' && !r.gem && !r.hol && (o === 'i' || /^(وضع|وقع|وهب|ودع|وسع|وطئ)$/.test(word));
  const past = {}, pr = {}, cut = s => s.slice(0, -1), C = i => T(tb[i][1]), A = i => T(tb[i][0]); let imp;
  const kind = { 1: L === 'و' && v === 'a' ? 'w' : v === 'i' ? 'i' : 'y' }[form] || 'y', pk = form === 1 ? UP[o] : form === 5 || form === 6 ? 'A' : 'I';
  if (r.def) {
    const B = i => { const s = T(tb[i].replace(/[aiuvo]L$/, '')); return s; }; let b1 = B(1); if (drop) b1 = 'a' + E; if (see) b1 = (see === 1 ? 'a' : 'u') + 'ر';
    past.act = pastW(see === 4 ? 'ءaر' : B(0), kind); past.pas = tb[2] && pastW(see === 4 ? 'ءuر' : B(2), 'i'); pr.act = pre(endsW(b1, pk)); pr.pas = tb[3] && pre(endsW(see ? 'uر' : B(3), 'A'));
    const rest = b1.slice(1), h = help(rest); imp = { I: ['i', 'I', 'iيA', 'U_', 'Iنa'], U: ['u', 'I', 'uوA', 'U_', 'Uنa'], A: ['a', 'aي', 'aيA', 'aو_', 'aينa'] }[pk].map(e => fix(h + e));
  } else if (r.hol || r.gem) {
    const j = r.gem; let vC = r.hol && form === 1 ? T('FvL', v === 'a' && o === 'u' ? 'u' : 'i') : C(0); if (j && form === 1) vC = T('FaLvL', v === 'i' ? 'i' : 'a');
    past.act = pastS(A(0), vC); past.pas = tb[2] && pastS(A(2), C(2)); pr.act = pre(ends(A(1), C(1), j ? A(1) + 'a~' : C(1))); pr.pas = tb[3] && pre(ends(A(3), C(3), j ? A(3) + 'a~' : C(3)));
    const a = help(cut2(A(1))), c = help(cut2(C(1))); imp = [j ? a + 'a~' : c, a + 'I', a + 'A', a + 'U_', c + 'نa'].map(fix);
  } else {
    let a1 = T(tb[1]); if (drop) a1 = T('aEoL'); past.act = pastS(T(tb[0]), T(tb[0])); past.pas = pastS(T(tb[2]), T(tb[2])); pr.act = pre(ends(a1, a1, a1)); pr.pas = pre(ends(T(tb[3]), T(tb[3]), T(tb[3])));
    let h = help(cut2(a1)); if (/^(أكل|أخذ|أمر)$/.test(word)) h = E + 'u' + L; imp = [h, h + 'I', h + 'A', h + 'U_', h + 'نa'].map(fix);
  }
  function cut2(s) { return s.slice(1); }
  function help(s) { return form === 4 ? 'ءa' + (F + s.slice(s.startsWith(F) ? 1 : 0)) : isV(s[1]) || s.length < 2 ? s : '*' + (form === 1 && o === 'u' ? 'u' : 'i') + s; }
  if (word === 'جاء') imp = ['تaعAلa~', 'تaعAلaي', 'تaعAلaيA', 'تaعAلaو_', 'تaعAلaيْنa'.replace('ْ', '')]; if (/^(رأى|استطاع|ودّ|كاد)$/.test(word)) imp = ['-', '-', '-', '-', '-'];
  if (pasv && past.pas && pr.pas) { past.act = past.pas; pr.act = pr.pas; past.pas = null; imp = ['-', '-', '-', '-', '-']; }          // أُعجب: "to be impressed"
  // the participles and the noun
  let ap = T(tb[4]), mp = T(tb[5]), md = masdar ? fromRoman(masdar) : T(tb[6]);
  if (r.def) { ap = T(tb[4].replace(/[ai]L$/, '')) + 'J'; mp = form === 1 ? T('maFE') + (L === 'و' && v === 'a' ? 'uوو' : 'iيي') : T(tb[5].replace(/aL$/, '')) + 'Z'; if (!masdar) md = { 1: '', 2: T('taFEiyaة'), 3: T('muFAEAة'), 4: T('ءiFEAء'), 5: T('taFaEEJ'), 6: T('taFAEJ'), 7: T('*inFiEAء'), 8: T('*iFXiEAء'), 10: T('*istiFEAء') }[form]; if (see === 4) { ap = 'مuرJ'; mp = 'مuرZ'; md = 'ءiرAءaة'; } }
  if (r.hol && form === 1 && L === 'ء') ap = F + 'AءJ'; if (form === 2 && L === 'ء' && !masdar) md = T('taFEiLaة'); if (form === 1 && v === 'u' && !r.known) ap = ''; if (r.hol && !masdar && [4, 10].includes(form) === false && form === 1) md = '';
  if (laysa) { const none = LAYSA.map(() => '-'); return cache[k0] = pack({ past: LAYSA }, ['لayسa~'.replace('y', 'ي')], { form: 1, F, E, L, code }, word); }
  const kan = word === 'كان' ? null : conj('كان'), both = (a, b, x = '') => a.map((y, i) => [y, x, b[i]].filter(Boolean).join(' ')), fut = pr.act.ind.map(x => 'سa+' + x), t = { past: past.act, pres: pr.act.ind, fut };
  if (kan) { t.impf = both(kan.tok.past, pr.act.ind); t.plup = both(kan.tok.past, past.act, 'قaد'); t.futp = both(kan.tok.fut, past.act, 'قaد'); }
  t.subj = pr.act.sub; t.juss = pr.act.jus; t.imp = imp; if (past.pas && word !== 'كان') { t.passp = [past.pas[3], past.pas[4], past.pas[11]]; t.pass = [pr.pas.ind[3], pr.pas.ind[4], pr.pas.ind[11]]; }
  const c = pack(t, [past.act[3], pr.act.ind[3], md, ap, mp].filter(Boolean), r, word); c.pj = pr.pas?.jus; c.ps = pr.pas?.sub; c.md = md; return cache[k0] = c;
}
const words = (x, f) => x.split(' ').map(f).join(' ');
export const show = x => x === '-' ? '-' : words(x, y => y.startsWith('سa+') ? 'سَ' + write(y.slice(3)) : write(y));
export const say1 = (x, full) => x === '-' ? '-' : words(x, y => y.startsWith('سa+') ? 'sa-' + roman(y.slice(3), full).replace(/^(?=[aiuāīū])/, 'ʾ') : roman(y, full));
function pack(t, parts, r, word) {
  const o = { base: word, refl: false, t: {}, tr: {}, tok: t }; for (const k in t) { o.t[k] = t[k].map(show); o.tr[k] = t[k].map(x => say1(x, true)); }
  const root = [r.first || r.F, r.E, r.L, r.Q].filter(Boolean); return { ...o, inf: show(parts[0]), infr: say1(parts[0], false) + (/a~$/.test(parts[0]) ? 'a' : ''), parts: parts.map((x, i) => i < 2 ? show(x) : write(x, true)), partsr: parts.map(x => say1(x, true)), root: root.join(' '), form: r.form, code: r.code, irr: !!(r.hol || r.def || r.gem || 'وي'.includes(r.F) || root.includes('ء')), why: r.gem && r.form < 9 ? 'doubled' : r.hol ? 'hollow' : r.def ? 'defective' : 'وي'.includes(r.F) || r.first === 'و' ? 'assim' : root.includes('ء') ? 'hamza' : 'sound', guess: r.known === false, known: r.known !== false };
}

export const rows = WHO, labels = ['أنا', 'أنتَ', 'أنتِ', 'هو', 'هي', 'أنتما', 'هما (م.)', 'هما (ف.)', 'نحن', 'أنتم', 'أنتنّ', 'هم', 'هنّ'], impRows = ['2s', '2f', '2d', '2p', '2fp'], impLabels = ['أنتَ', 'أنتِ', 'أنتما', 'أنتم', 'أنتنّ'];
export const rowsOf = id => id === 'imp' ? [impRows, impLabels] : /^pass/.test(id) ? [['3m', '3f', '3p'], ['هو', 'هي', 'هم']] : [rows, labels];
export const tenses = [
  ['past', 'الماضي', 'past', 'ind', 'A1'], ['pres', 'المضارع', 'pres', 'ind', 'A1'], ['fut', 'المستقبل', 'fut', 'ind', 'A1'], ['impf', 'كان + المضارع', 'pcont', 'ind', 'A2'], ['plup', 'كان قد + الماضي', 'plup', 'ind', 'B1'], ['futp', 'سيكون قد + الماضي', 'futp', 'ind', 'B2'],
  ['subj', 'المضارع المنصوب', 'subj', 'subj', 'A2'], ['juss', 'المضارع المجزوم', 'juss', 'subj', 'A2'], ['imp', 'الأمر', 'imp', 'imp', 'A1'], ['passp', 'الماضي المبني للمجهول', 'passp', 'pass', 'B2'], ['pass', 'المضارع المبني للمجهول', 'pass', 'pass', 'B2'],
];

// ---- sentences: every piece is [Arabic, romanisation]
const PRON = { '1s': ['أنا', 'anā'], '2s': ['أنتَ', 'anta'], '2f': ['أنتِ', 'anti'], '3m': ['هو', 'huwa'], '3f': ['هي', 'hiya'], '2d': ['أنتما', 'antumā'], '3md': ['هما', 'humā'], '3fd': ['هما', 'humā'], '1p': ['نحن', 'naḥnu'], '2p': ['أنتم', 'antum'], '2fp': ['أنتنّ', 'antunna'], '3p': ['هم', 'hum'], '3fp': ['هنّ', 'hunna'] };
const SUF = { '1s': ['ني', 'nī'], '2s': ['كَ', 'ka'], '2f': ['كِ', 'ki'], '3m': ['ه', 'hu'], '3f': ['ها', 'hā'], '2d': ['كما', 'kumā'], '3md': ['هما', 'humā'], '3fd': ['هما', 'humā'], '1p': ['نا', 'nā'], '2p': ['كم', 'kum'], '2fp': ['كنّ', 'kunna'], '3p': ['هم', 'hum'], '3fp': ['هنّ', 'hunna'] };
const TS = { '1s': 'نI', '2s': 'كa', '2f': 'كi', '3m': 'هu', '3f': 'هA', '2d': 'كumA'.replace('m', 'م'), '3md': 'هuمA', '3fd': 'هuمA', '1p': 'نA', '2p': 'كuم', '2fp': 'كuننa', '3p': 'هuم', '3fp': 'هuننa' };
const LI = { '1s': ['لي', 'lī'], '2s': ['لكَ', 'laka'], '2f': ['لكِ', 'laki'] }, on = w => w === '1s' ? ['عليّ', 'ʿalayya'] : ['علي' + SUF[w][0], 'ʿalay' + SUF[w][1].replace(/^hu/, 'hi')], li = w => LI[w] || ['ل' + SUF[w][0], 'la' + SUF[w][1]], lada = w => w === '1s' ? ['لديّ', 'ladayya'] : ['لدي' + SUF[w][0], 'laday' + SUF[w][1].replace(/^hu/, 'hi')];
const glue = (a, b) => !a ? b : a + ' ' + (/[aiuāīū]$/.test(a) && /^a[a-zḥṣḍṭẓ]+-/.test(b) ? b.slice(1) : b), put = (...x) => x.reduce(([t, r], p) => p && p[0] ? [t ? link(t, p[0]) + ' ' + p[0] : p[0], glue(r, p[1])] : [t, r], ['', '']);
// two consonants would meet before "al-": a helping vowel comes in (لم تَكْتُبِ الرسالة)
function link(t, n) { return !/^ال/.test(n) ? t : /تُمْ$/.test(t) ? t.slice(0, -1) + '\u064F' : /َوْا$/.test(t) ? t.slice(0, -2) + '\u064Fا' : /ْ$/.test(t) ? t.slice(0, -1) + '\u0650' : t; }
const K1 = { LA: ['لا', 'lā'], LAM: ['لم', 'lam'], LAN: ['لن', 'lan'], HAL: ['هل', 'hal'], QAD: ['قد', 'qad'], LAQAD: ['لقد', 'laqad'], NOW: ['الآن', 'al-ān'], YEST: ['أمس', 'ams'], DAY: ['في ذلك اليوم', 'fī dhālika l-yawm'], ONCE: ['في السابق', 'fī s-sābiq'], PHONE: ['عندما رن الهاتف', 'ʿindamā rann al-hātif'], DONE: ['بالفعل', 'bi-l-fiʿl'], EVER: ['من قبل', 'min qabl'], YET: ['بعد', 'baʿd'], LATE: ['في الآونة الأخيرة', 'fī l-āwina l-akhīra'], SOON: ['قريبًا', 'qarīban'], TOM: ['غدًا', 'ghadan'], THEN: ['بحلول ذلك الوقت', 'bi-ḥulūl dhālika l-waqt'], SAWFA: ['سوف', 'sawfa'], IF: ['لو كان الأمر كذلك', 'law kān al-amr ka-dhālika'], AGO: ['آنذاك', 'ānadhāk'], BEF: ['قبل أن يرن الهاتف', 'qabla an yarinn al-hātif'], TIME: ['في مثل هذا الوقت غدًا', 'fī mithl hādhā l-waqt ghadan'], AN: ['أن', 'an'], ALLA: ['ألّا', 'allā'], PLEASE: ['من فضلك', 'min faḍlik'] };
export function say(v, slot, who0, mode = 'a', own = '') {
  if (v.on && v.i) return say({ ...v, i: undefined, ...(mode === 'n' ? { c: v.i, r: v.ir } : {}) }, slot, who0, mode === 'n' ? 'a' : mode, own); const st = v.st && own !== 'loose';   // "must not" is يجب عليّ عدم الذهاب
  const who = { '2u': '2s', '3n': '3m' }[who0] || who0, neg = mode === 'n', q = mode === 'q', end = ([t, r], x = q ? '؟' : '.') => t ? `${t.replace(/ اِ/g, ' ا')}${x}||${r}${x === '؟' ? '?' : x}` : '', kn = v.i && (neg || !['pres', 'cont', 'late', 'rep'].includes(slot)), C0 = v.c ? kn ? [v.i, v.ir] : [v.c, v.r || ''] : null, k = K1, C = v.su && ['story', 'impf', 'futc', 'cond', 'condp', 'subj', 'subl', 'subi', 'subpp', 'when'].includes(slot) || v.su && slot === 'plupc' || v.su && !neg && ['perf', 'ever'].includes(slot) ? put([v.su, v.sur], C0) : C0;
  if (v.have) return have(v, slot, who, mode, end); const c = conj(v.v); if (!c) return ''; const kan = conj('كان'), be = c.base === 'كان', g = v.g || 'm', w = v.it || v.dat || v.on ? (v.on ? '3m' : v.dat ? (g === 'f' || g === 'p' ? '3f' : '3m') : g === 'f' ? '3f' : '3m') : who, i = WHO.indexOf(w);
  const S = v.su ? [v.su, v.sur] : v.it || v.dat || v.on ? null : PRON[who], S3 = v.su ? S : /^3/.test(who) ? S : null;
  // a verb form; with "like" the person hangs on the verb: يعجبني
  const X = (tb, id) => { const x = tb.tok[id][i]; if (!v.dat || tb !== c) { const p = [show(x), say1(x)]; return v.on && tb === c ? put(p, on(who)) : p; } const y = x.replace('~', '').replace(/^سa\+/, '') + TS[who], s = id === 'fut'; return [(s ? 'سَ' : '') + write(y), (s ? 'sa-' : '') + roman(y).replace(/^(?=[aiuāīū])/, s ? 'ʾ' : '')]; };
  const Ve = id => X(c, id), Ka = id => X(kan, id), nop = be && ['pres', 'cont', 'late', 'rep', 'when'].includes(slot) && slot !== 'when', noV = neg ? [show(LAYSA[i]), say1(LAYSA[i])] : null, P = nop ? noV : neg ? put(k.LA, Ve('pres')) : Ve('pres');
  const la = ([t, r]) => /^ا[ُِ]/.test(t) ? ['لَا' + t.slice(2), 'la-' + r.slice(1)] : ['لَ' + t, 'la-' + r.replace(/^(?=[aiuāīū])/, 'ʾ')], pro = (a, b) => v.su ? put([a, b], S) : v.dat ? put([a, b], C) : [a + (w === '1s' ? 'ني' : SUF[w][0]), b + SUF[w][1]], c2 = v.dat && ['rep', 'subp'].includes(slot) ? null : C, H1 = q ? k.HAL : null;
  const pa = neg ? put(k.LAM, Ve('juss')) : Ve('past');
  switch (slot) {
    case 'pres': return end(put(H1, q && !nop && !v.su ? null : S, P, C)); case 'cont': return end(put(H1, q && !nop && !v.su ? null : S, P, C, k.NOW)); case 'late': return st ? '' : end(put(H1, q && !nop && !v.su ? null : S, P, C, k.LATE));
    case 'rep': return end(put(H1, ['يقولون', 'yaqūlūn'], pro('إن', 'inna'), P, c2)); case 'past': return end(put(H1, q && !v.su ? null : S3, pa, C, k.YEST)); case 'juss': return end(put(S3, k.LAM, Ve('juss'), C, k.YEST), '.');
    case 'story': return end(q ? put(H1, pa, C, k.DAY) : put(k.DAY, pa, C)); case 'impf': return end(q ? put(H1, Ka('past'), be ? null : Ve('pres'), C, k.ONCE) : be ? put(k.ONCE, pa, C) : put(k.ONCE, neg ? put(k.LAM, Ka('juss')) : Ka('past'), Ve('pres'), C));
    case 'pcont': case 'plupc': { if (st && slot === 'plupc') return ''; const x = be ? pa : put(neg ? put(k.LAM, Ka('juss')) : Ka('past'), Ve('pres')); return end(slot === 'pcont' ? put(H1, q && !v.su ? null : S3, x, C, k.PHONE) : q ? put(H1, x, C, k.BEF) : put(k.BEF, x, C)); }
    case 'perf': return end(neg ? put(S3, k.LAM, Ve('juss'), C, k.YET) : put(q ? k.HAL : k.LAQAD, Ve('past'), C, k.DONE)); case 'plup': return end(neg ? be ? put(S3, k.LAM, Ka('juss'), C, k.YET) : put(S3, k.LAM, Ka('juss'), k.QAD, Ve('past'), C, k.YET) : put(H1, q && !v.su ? null : S3, Ka('past'), be ? null : put(k.QAD, Ve('past')), C, k.DONE));
    case 'ever': return st ? '' : end(neg ? put(S3, k.LAM, Ve('juss'), C, k.EVER) : put(q ? k.HAL : k.LAQAD, Ve('past'), C, k.EVER)); case 'near': return end(neg ? put(S3, k.LAN, Ve('subj'), C, k.SOON) : q ? put(k.HAL, Ve('fut'), C, k.SOON) : put(S3, k.SAWFA, Ve('pres'), C, k.SOON)); case 'fut': return end(neg ? put(S3, k.LAN, Ve('subj'), C, k.TOM) : put(H1, q && !v.su ? null : S3, Ve('fut'), C, k.TOM));
    case 'futc': return st ? '' : v.st ? end(put(H1, q ? null : k.TIME, neg ? put(k.LAN, Ve('subj')) : Ve('fut'), C, q ? k.TIME : null)) : end(q ? put(k.HAL, Ka('fut'), be ? null : Ve('pres'), C, k.TIME) : put(k.TIME, neg ? put(k.LAN, Ka('subj')) : Ka('fut'), be ? null : Ve('pres'), C)); case 'futp': return end(put(H1, q && !v.su ? null : S3, neg ? put(k.LAN, Ka('subj')) : Ka('fut'), be ? null : put(k.QAD, Ve('past')), C, k.THEN));
    case 'cond': return end(q ? put(k.HAL, Ka('past'), Ve('fut'), C, k.IF) : put(k.IF, neg ? put(['لما', 'la-mā'], Ve('past')) : la(Ve('past')), C)); case 'condp': return end(q ? put(k.HAL, Ka('past'), Ve('fut'), C, k.IF, k.AGO) : put(k.IF, k.AGO, neg ? put(['لما', 'la-mā'], Ka('past')) : la(Ka('past')), be ? null : put(k.QAD, Ve('past')), C));
    case 'subj': return end(put(H1, ['من المهم', 'min al-muhimm'], neg ? k.ALLA : k.AN, Ve('subj'), C)); case 'subl': return end(put(H1, ['كان من المهم', 'kān min al-muhimm'], neg ? k.ALLA : k.AN, Ve('subj'), C)); case 'subi': return end(put(H1, ['سيكون من الجيد', 'sa-yakūn min al-jayyid'], neg ? k.ALLA : k.AN, Ve('subj'), C));
    case 'subp': return end(put(H1, ['من الجيد', 'min al-jayyid'], pro('أن', 'anna'), pa, c2)); case 'subpp': return end(put(H1, ['كان من الأفضل لو', 'kān min al-afḍal law'], pa, C)); case 'when': return end(put(q ? /^1/.test(who) ? ['هل ستخبرهم عندما', 'hal sa-tukhbiruhum ʿindamā'] : ['هل ستخبرني عندما', 'hal sa-tukhbirunī ʿindamā'] : /^1/.test(who) ? ['أخبرهم عندما', 'akhbirhum ʿindamā'] : ['أخبرني عندما', 'akhbirnī ʿindamā'], P, C));
    case 'pinf': return v.on ? '' : end(put(H1, ['من الأفضل', 'min al-afḍal'], v.it || v.dat ? null : li(who), neg ? k.ALLA : k.AN, Ve('subj'), C));
    case 'imp': { if (v.dat || v.it || v.on || v.su) return ''; const w2 = { '1s': '2s', '3m': '2s', '3f': '2f', '3p': '2p' }[who] || who; if (who === '1p') return end(neg ? put(['دعونا', 'daʿūnā'], k.LA, Ve('pres'), C) : put(['هيّا', 'hayyā'], Ve('pres'), C), q ? '؟' : '!'); const j = WHO.indexOf(w2), n = impRows.indexOf(w2), s = c.tok.imp[n]; if (s === '-') return ''; const F = id => [show(c.tok[id][j]), say1(c.tok[id][j])]; if (q) return end(put(k.HAL, ['يمكن' + SUF[w2][0], 'yumkinu' + SUF[w2][1]], k.AN, F('subj'), C, w2 === '2p' ? ['من فضلكم', 'min faḍlikum'] : k.PLEASE)); return end(neg ? put(k.LA, F('juss'), C) : put([show(s), say1(s)], C), '!'); }
    case 'pass': case 'passp': case 'passf': { if (!v.p || !c.tok.passp) return ''; const j = g === 'f' || g === 'p' ? 1 : 0, id = slot === 'pass' ? 'pass' : 'passp', f = [c.t[id][j], say1(c.tok[id][j])]; if (slot === 'pass') return end(put(H1, neg ? k.LA : null, f, C)); if (slot === 'passf') { const s = c.ps[j ? 4 : 3]; return end(put(H1, neg ? put(k.LAN, [show(s), say1(s)]) : ['سَ' + c.t.pass[j], 'sa-' + say1(c.tok.pass[j])], C, k.TOM)); } const jj = c.pj[j ? 4 : 3]; return end(put(H1, neg ? put(k.LAM, [show(jj), say1(jj)]) : f, C, k.YEST)); }
  }
  return '';
}
/** "يجب عليّ", "يعجبني": the person hangs on the verb or on على; the form itself is always "he / she / it" */
export function mine(v, c, id, who) {
  const i = v.on ? 3 : v.g === 'f' || v.g === 'p' ? 4 : 3, x = c.tok[id][i]; if (!x || x === '-') return ''; if (v.on) return put([show(x), say1(x)], on(who)).join('||');
  const w = x.split(' '), y = w.pop(), fut = y.startsWith('سa+'), z = y.replace('~', '').replace(/^سa\+/, '') + TS[who]; return put(...w.map(t => [show(t), say1(t)]), [(fut ? 'سَ' : '') + write(z), (fut ? 'sa-' : '') + roman(z).replace(/^(?=[aiuāīū])/, fut ? 'ʾ' : '')]).join('||');
}
/** "لديّ سيارة": the thing one has is the subject */
function have(v, slot, who, mode, end) {
  const neg = mode === 'n', q = mode === 'q', k = K1, C = [v.c, v.r || ''], f = v.g === 'f' || v.g === 'p', i = f ? 4 : 3, kan = conj('كان'), L = lada(who), Ka = id => { const x = kan.tok[id][i]; return [show(x), say1(x)]; }, H1 = q ? k.HAL : null, N = [show(LAYSA[3]), 'laysa'];
  const P = put(neg ? N : null, L, C), D = put(neg ? put(k.LAM, Ka('juss')) : Ka('past'), L, C), F = put(neg ? put(k.LAN, Ka('subj')) : Ka('fut'), L, C), A = put(neg ? k.ALLA : k.AN, Ka('subj'), L, C), la = ([t, r]) => ['لَ' + t, 'la-' + r];
  switch (slot) {
    case 'late': return end(put(H1, P, k.LATE)); case 'plupc': return end(q ? put(H1, D, k.BEF) : put(k.BEF, D));
    // the partner of "have patience!", "don't be afraid!"
    case 'imp': { const n = who === '1p' ? 2 : /^2[pdf]p?$|^3p/.test(who) && who !== '2f' ? 1 : 0; return end(q ? [['هل يمكنك أن تتحلّى بالصبر', 'hal yumkinuka an tataḥallā bi-ṣ-ṣabr'], ['هل يمكنكم أن تتحلّوا بالصبر', 'hal yumkinukum an tataḥallaw bi-ṣ-ṣabr'], ['هل يمكننا أن نتحلّى بالصبر', 'hal yumkinunā an nataḥallā bi-ṣ-ṣabr']][n] : neg ? [['لا تَخَفْ', 'lā takhaf'], ['لا تَخَافُوا', 'lā takhāfū'], ['دعونا لا نَخَافُ', 'daʿūnā lā nakhāf']][n] : [['تَحَلَّ بالصبر', 'taḥalla bi-ṣ-ṣabr'], ['تَحَلَّوْا بالصبر', 'taḥallaw bi-ṣ-ṣabr'], ['لِنَتَحَلَّ بالصبر', 'li-nataḥalla bi-ṣ-ṣabr']][n], q ? '؟' : '!'); }
    case 'pres': return end(put(H1, P)); case 'cont': return end(put(H1, P, k.NOW)); case 'rep': return end(put(H1, neg ? ['يقولون إنه', 'yaqūlūn innahu'] : ['يقولون إن', 'yaqūlūn inna'], neg ? N : null, put(L, C))); case 'past': return end(put(H1, D, k.YEST)); case 'juss': return end(put(k.LAM, Ka('juss'), L, C, k.YEST), '.'); case 'story': return end(q ? put(H1, D, k.DAY) : put(k.DAY, D)); case 'impf': return end(q ? put(H1, D, k.ONCE) : put(k.ONCE, D)); case 'pcont': return end(put(H1, D, k.PHONE));
    case 'perf': return end(neg ? put(D, k.YET) : put(q ? k.HAL : k.LAQAD, D, k.DONE)); case 'ever': return end(neg ? put(D, k.EVER) : put(q ? k.HAL : k.LAQAD, D, k.EVER)); case 'plup': return end(put(H1, D, neg ? k.YET : k.DONE)); case 'near': return end(put(H1, F, k.SOON)); case 'fut': case 'futc': return end(put(H1, F, k.TOM)); case 'futp': return end(put(H1, F, k.THEN));
    case 'cond': case 'condp': { const I = slot === 'cond' ? k.IF : put(k.IF, k.AGO); return end(q ? put(H1, Ka('past'), Ka('fut'), L, C, I) : put(I, neg ? put(['لما', 'la-mā'], Ka('past')) : la(Ka('past')), L, C)); }
    case 'subj': return end(put(H1, ['من المهم', 'min al-muhimm'], A)); case 'subl': return end(put(H1, ['كان من المهم', 'kān min al-muhimm'], A)); case 'subi': return end(put(H1, ['سيكون من الجيد', 'sa-yakūn min al-jayyid'], A)); case 'subp': return end(put(H1, ['من الجيد أنه', 'min al-jayyid annahu'], D)); case 'subpp': return end(put(H1, ['كان من الأفضل لو', 'kān min al-afḍal law'], D));
    case 'when': return end(put(q ? /^1/.test(who) ? ['هل ستخبرهم عندما', 'hal sa-tukhbiruhum ʿindamā'] : ['هل ستخبرني عندما', 'hal sa-tukhbirunī ʿindamā'] : /^1/.test(who) ? ['أخبرهم عندما', 'akhbirhum ʿindamā'] : ['أخبرني عندما', 'akhbirnī ʿindamā'], neg ? put(k.LA, Ka('pres')) : Ka('pres'), L, C)); case 'pinf': return end(put(H1, ['من الأفضل', 'min al-afḍal'], A));
  }
  return '';
}
