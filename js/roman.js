// Russian with stress marks -> Latin letters, the way the lessons write it: "сего́дня" -> "sevódnya".
const RU = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '’', э: 'e', ю: 'yu', я: 'ya' };
const V = 'аеёиоуыэюя', A = '\u0301';
const SWAP = [['yego', 'yevo'], ['segódnya', 'sevódnya'], ['Segódnya', 'Sevódnya'], ['Chto', 'Shto'], ['chto', 'shto'], ['konéchno', 'konéshno'], ['Konéchno', 'Konéshno']].map(p => p.map(x => x.normalize('NFD')));
function word(w) {
  let r = '', prev = '';
  for (const c of w) {
    if (c === A) { r += A; continue; }
    const k = c.toLowerCase(); let t = RU[k] ?? k; if (k === 'е' && (!prev || (V + 'ъь').includes(prev))) t = 'ye';
    r += c !== k ? t.charAt(0).toUpperCase() + t.slice(1) : t; prev = k;
  }
  for (const [a, b] of SWAP) r = r.replace(a, b);
  if (w.length > 4 && !/много$/i.test(w.replaceAll(A, ''))) r = r.replace(/([oe]\u0301?)g(o\u0301?)$/, '$1v$2');
  return r;
}
export const latin = s => s.replace(/[А-Яа-яЁё\u0301]+/g, word).normalize('NFC');
