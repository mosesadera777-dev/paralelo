// Chinese verbs never change. What other languages say with endings, Chinese says with small words around the verb: 在 了 过 会 不 没.
// A verb is written 吃|饭 when it carries its own object (the small words go in between); a piece is [characters, pinyin].
const first = p => { const m = (p || '').match(/[āēīōūǖáéíóúǘǎěǐǒǔǚàèìòùǜ]/); return m ? 'àèìòùǜ'.includes(m[0]) : false; };
const T = (h, p) => [h, p], bu = n => T('不', first(n[1]) ? 'bú' : 'bù');
const put = (...x) => x.reduce(([h, p], y) => {
  if (!y || !y[0]) return [h, p]; if (/在$/.test(h) && /^在/.test(y[0])) y = [y[0].replace(/^在\u200b?/, ''), y[1].replace(/^zài ?/, '')];          // 正在 + 在公园 = 正在公园
  return [h ? h + '\u200b' + y[0] : y[0], p ? p + ' ' + y[1] : y[1]];
}, ['', '']);
const MODAL = '能 会 可以 想 要 应该 必须 得 敢 愿意 肯 能够 需要 不用 打算'.split(' '), STATE = '是 有 在 喜欢 爱 恨 讨厌 知道 认识 认为 觉得 相信 记得 希望 需要 像 属于 等于 缺 怕 害怕 懂 明白 住 姓 叫 当 担心 羡慕 尊重 信任 值得 意味着 包括 包含 存在 拥有 具有 适合 依靠 依赖 取决于 符合 代表 享受 懒得 了解 理解 想要 充满 位于 来自 具备 面临 相当于 无视 惦记 显得 劝'.split(' ');
const ADJ = /^(饿|渴|累|忙|困|冷|热|高兴|着急|难过|惊讶|失望|满意|骄傲|好奇|激动|紧张|无聊|孤独|羞愧|感动)$/, POST = /^(站|躺|坐|住|待|戴|穿|留|靠|蹲|挂|藏|漂|照|拿|指)$/;
const cache = {};
export function norm(text) { const s = text.trim().replace(/\s+/g, '').replace(/[了过着]$/, m => text.trim().length > 2 && !/^(受过|难过|经过|通过|超过|错过|路过|度过|跟着|意味着|为了|除了)/.test(text) ? '' : m); return /^[\u4e00-\u9fff]{1,4}(\|[\u4e00-\u9fff]{1,4})?$/.test(s) ? s : null; }
/** v = "写" or "吃|饭"; py = the same in pinyin ("chī|fàn"); each pattern has three forms: yes, no, question */
export function conj(text, py = '', x = {}) {
  const k = norm(text); if (!k) return null; const id = k + '|' + py + (x.pv || '') + (x.st ? 's' : ''); if (cache[id]) return cache[id];
  const [V, O = ''] = k.split('|'), [vp, op = ''] = py.split('|'), v = T(V, vp), o = O ? T(O, op) : null, st = x.st || STATE.includes(k) || MODAL.includes(k), modal = MODAL.includes(k), you = V === '有', shi = V === '是';
  const no = you ? T('没', 'méi') : bu(v), mei = T('没', 'méi'), ma = T('吗', 'ma'), le = T('了', 'le'), G = (a, n, q) => [a, n, q], t = {};
  t.pres = G(put(v, o), put(no, v, o), put(v, o, ma));
  if (!st && !x.ach) t.prog = G(put(T('在', 'zài'), v, o), put(mei, T('在', 'zài'), v, o), put(T('在', 'zài'), v, o, ma));
  if (!st) { t.le = G(put(v, le, o), put(mei, v, o), put(v, o, le, ma)); t.guo = G(put(v, T('过', 'guo'), o), put(mei, v, T('过', 'guo'), o), put(v, T('过', 'guo'), o, ma)); }
  if (!modal) t.will = G(put(T('会', 'huì'), v, o), put(T('不', 'bú'), T('会', 'huì'), v, o), put(T('会', 'huì'), v, o, ma));
  if (!st) t.plan = G(put(T('打算', 'dǎsuàn'), v, o), put(T('不', 'bù'), T('打算', 'dǎsuàn'), v, o), put(T('打算', 'dǎsuàn'), v, o, ma));
  if (x.pv && !/^被/.test(x.pv)) { const r = T(x.pv, x.pvr || ''); t.res = G(put(r, le), put(mei, r), put(r, le, ma)); }
  if (x.pv) { const b = /^被/.test(x.pv) ? T(x.pv, x.pvr || '') : null; if (b) t.bei = G(put(b, le), put(mei, b), put(b, le, ma)); }
  if (!modal && !shi && !x.it) t.imp = G(put(v, o, T('吧', 'ba')), put(T('别', 'bié'), v, o), put(T('能', 'néng'), v, o, ma));
  const tb = {}, tr = {}; for (const i in t) { tb[i] = t[i].map(y => y[0].replace(/\u200b/g, '') + (/吗$/.test(y[0]) ? '？' : '')); tr[i] = t[i].map(y => y[1].trim() + (/吗$/.test(y[0]) ? '?' : '')); }
  return cache[id] = { inf: V + O, base: k, V, O, vp, op, refl: false, t: tb, tr, parts: [V + O], irr: you || shi, why: you ? 'you' : shi ? 'shi' : modal ? 'modal' : O ? 'object' : st ? 'state' : 'action', st, modal, known: true };
}
export const rows = ['a', 'n', 'q'], labels = ['肯定 +', '否定 −', '疑问 ?'], impRows = rows, impLabels = labels, rowsOf = () => [rows, labels];
export const tenses = [
  ['pres', '一般', 'pres', 'ind', 'A1'], ['prog', '在（进行）', 'cont', 'ind', 'A1'], ['le', '了（完成）', 'past', 'ind', 'A1'], ['guo', '过（经历）', 'ever', 'ind', 'A2'], ['will', '会（将来）', 'fut', 'ind', 'A1'], ['plan', '打算（计划）', 'near', 'ind', 'A2'], ['res', '结果补语', 'perf', 'ind', 'B1'], ['bei', '被（被动）', 'passp', 'pass', 'B1'], ['imp', '祈使', 'imp', 'imp', 'A1'],
];
const SU = { '1s': ['我', 'wǒ'], '2s': ['你', 'nǐ'], '2u': ['您', 'nín'], '3m': ['他', 'tā'], '3f': ['她', 'tā'], '3n': ['它', 'tā'], '3np': ['它们', 'tāmen'], '1p': ['我们', 'wǒmen'], '2p': ['你们', 'nǐmen'], '3p': ['他们', 'tāmen'] };
const W = Object.fromEntries('now 现在 xiànzài|yest 昨天 zuótiān|day 那天 nàtiān|once 以前 yǐqián|often 常 cháng|phone 电话响的时候， diànhuà_xiǎng_de_shíhou,|before 电话响之前， diànhuà_xiǎng_zhīqián,|done 已经 yǐjīng|yet 还没 hái_méi|still 还 hái|then 那时候 nà_shíhou|late 最近 zuìjìn|always 一直 yìzhí|plan 打算 dǎsuàn|tom 明天 míngtiān|time 明天这个时候， míngtiān_zhège_shíhou,|by 到那时 dào_nàshí|so 那样的话， nàyàng_dehuà,|back 当时 dāngshí|imp 重要的是， zhòngyào_de_shì,|good 真好 zhēn_hǎo|soon 很快就 hěn_kuài_jiù|le 了 le|ma 吗 ma|guo 过 guo|mei 没 méi|zai 在 zài|zz 正在 zhèngzài|hui 会 huì|yao 要 yào|ba 吧 ba|bie 别 bié|ruo 要是 yàoshi|jiuhao 就好了 jiù_hǎo_le|say 人们说 rénmen_shuō|best 最好 zuì_hǎo|never 从来 cónglái|quick 快要 kuàiyào|ren 人们 rénmen'.split('|').map(x => { const [k, h, p] = x.split(' '); return [k, [h, p.replace(/_/g, ' ')]]; }));
/** v: {v, r: pinyin, c, cr, st, ach, mv (motion), it, pv, pvr (result: 写完 or 被打破), su, sur} */
export function say(v, slot, who, mode = 'a', own = '') {
  const c = conj(v.v, v.vr, v); if (!c) return ''; const neg = mode === 'n', q = mode === 'q', loose = own === 'loose', w = W, S = v.su ? T(v.su, v.sur) : v.it ? null : SU[{ '2t': '2s', '2f': '2s', '2d': '2p', '2fp': '2p', '3md': '3p', '3fd': '3p', '3fp': '3p' }[who] || who];
  // 看见, 找到, 听懂: the result is part of the verb, so "can't / doesn't" goes in the middle: 看不见
  const res = /^.[见到懂着]$/.test(c.V) && !/^(遇见|迟到|报到|想到|感到|受到|收到|得到|达到|做到|提到|看到了)$/.test(c.V) && c.vp ? c.vp.match(/^(\S*?[āēīōūǖáéíóúǘǎěǐǒǔǚàèìòùǜ][aeioun]*(?:ng(?![aeiouāēīōūáéíóúǎěǐǒǔàèìòù]))?)(\S+)$/) : null;
  const post = POST.test(c.V) && (/^(在|着)/.test(v.c || '') || v.st), adj = ADJ.test(c.V), st = (v.st || c.st || adj) && !res && !post, ach = v.ach || res, V = T(c.V, c.vp), O = c.O ? T(c.O, c.op) : null, C = v.c ? T(v.c, v.cr) : null, B = v.b ? T(v.b, v.br) : null, you = c.V === '有', VO = put(B, adj && !q && !neg ? T('很', 'hěn') : null, V, O, C), ma = q ? w.ma : null;
  // must / have to: the negative is another word (不能, 不用)
  const NO = { 必须: T('不能', 'bù néng'), 得: T('不用', 'búyòng'), 合得来: T('合不来', 'hé bù lái'), 有效: T('无效', 'wúxiào') }[c.V], N = NO ? put(B, NO, O, C) : post && /^着/.test(v.c || '') ? put(w.mei, VO) : you ? put(B, w.mei, V, O, C) : res ? put(T(c.V[0] + '不' + c.V[1], `${res[1]} bú ${res[2]}`.replace(/bú (?!\S*[àèìòùǜ])/, 'bù ')), C) : B && st && v.b[0] === '对' ? put(B, bu(V), V, O, C) : put(bu(B || V), VO), X = neg ? N : VO, M = c.modal;
  // 了 goes to the end after a simple object, but right behind the verb before "this", "that" or a number
  const fixed = C && /^[这那一两二三四五六七八九十几每]/.test(v.c), did = !fixed ? put(VO, w.le) : O ? put(B, V, w.le, O, C) : put(B, V, w.le, C), hui = neg ? put(T('不', 'bú'), w.hui) : w.hui;
  const end = (x, e = q ? '？' : '。') => { let [h, p] = typeof x[0] === 'string' ? x : put(...x); if (!h) return ''; p = p.replace(/ ,/g, ',').trim(); return `${h}${e}||${p[0].toUpperCase()}${p.slice(1)}${{ '？': '?', '。': '.', '！': '!' }[e]}`; };
  const past = neg ? st || M ? N : put(w.mei, VO) : (st || M || post) && !/[到上]$/.test(c.V) ? VO : did;          // 察觉到了, 撞上了
  switch (slot) {
    case 'pres': return end([S, X, ma]); case 'rep': return end([w.say, S, X, q ? put(T('，', ','), T('是', 'shì'), T('真的', 'zhēn de'), ma) : null]);
    case 'cont': if (post) return end([S, w.now, neg ? w.mei : null, VO, ma]); return ach ? loose ? end(neg ? [S, w.now, hui, VO] : [S, w.now, w.quick, VO, w.le, ma]) : '' : end(st || M ? [S, w.now, X, ma] : neg ? [S, w.now, w.mei, w.zai, VO] : q ? [S, w.now, w.zai, VO, ma] : [S, w.now, w.zz, VO]);
    case 'past': return end(q ? [S, w.yest, past, ma] : [w.yest, S, past]); case 'story': return end([w.day, S, past, ma]); case 'impf': return end([S, w.once, st || M || neg ? X : put(w.often, VO), ma]);
    case 'pcont': case 'plupc': if (post && slot === 'pcont') return end([w.phone, S, neg ? w.mei : null, VO, ma]); if (post || ach || (st || M) && slot === 'plupc') return !loose ? '' : end([slot === 'pcont' ? w.phone : w.before, S, slot === 'plupc' ? (ach ? put(neg ? T('不', 'bù') : null, w.often, VO) : X) : neg ? put(w.yet, VO) : put(w.quick, VO, w.le), ma]); return end([slot === 'pcont' ? w.phone : w.before, S, st || M ? X : neg ? put(w.mei, w.zai, VO) : put(slot === 'plupc' ? put(w.always, w.zai) : q ? w.zai : w.zz, VO), ma]);
    case 'perf': case 'plup': case 'futp': { const t = slot === 'plup' ? w.then : slot === 'futp' ? w.by : null; if (v.pv && !/^被/.test(v.pv) && !st && slot === 'perf' && own === 'res') return end([S, neg ? w.yet : w.done, T(v.pv, v.pvr), C, neg ? null : w.le, ma]); return end([t, S, neg ? (st || M) && !you ? put(w.still, N) : put(w.yet, VO) : put(w.done, st || M ? put(VO, w.le) : post ? VO : did), ma]); }
    case 'ever': return st || M ? '' : end(neg ? [S, w.never, w.mei, B, V, w.guo, O, C] : [S, w.once, B, V, w.guo, O, C, ma]);
    case 'late': return ach || st || M || post ? !loose ? '' : end([S, w.late, ach ? put(neg ? T('不', 'bù') : null, w.often, VO) : X, ma]) : end([S, w.late, neg ? (v.mv ? w.mei : put(w.mei, w.zai)) : v.mv ? T('常常', 'chángcháng') : put(w.always, w.zai), VO, ma]);
    case 'near': if (c.V === '打算') return ''; return end(v.it ? (neg ? [hui, VO] : [w.quick, VO, w.le, ma]) : st || M ? [S, M ? (neg ? N : put(w.soon, VO)) : neg ? put(hui, VO) : put(w.soon, w.hui, VO), ma] : [S, neg ? T('不', 'bù') : null, w.plan, VO, ma]);
    case 'fut': { const x = M ? X : put(hui, VO); return end(q ? [S, w.tom, x, ma] : [w.tom, S, x]); } case 'futc': return ach || v.mv || st || M || post ? !loose ? '' : end([w.time, S, M ? X : put(hui, VO), ma]) : end([w.time, S, hui, w.zai, VO, ma]);
    case 'cond': return end([w.so, S, M ? X : put(hui, VO), ma]); case 'condp': return end([w.so, S, w.back, M ? X : put(q ? null : T('就', 'jiù'), hui, VO), q || M ? ma : w.le]);
    case 'subj': case 'subl': { const t = slot === 'subl' ? w.back : null; return end(q ? [t, S, VO, T('重要', 'zhòngyào'), ma] : [t, w.imp, S, M || v.it ? X : put(neg ? T('不要', 'búyào') : w.yao, VO)]); }
    case 'subi': return end(q ? [T('如果', 'rúguǒ'), S, VO, T('，', ','), T('那样', 'nàyàng'), T('好', 'hǎo'), ma] : [w.ruo, S, X, w.jiuhao]); case 'subp': return end([S, past, T('，', ','), q ? put(T('这样', 'zhèyàng'), T('好', 'hǎo'), ma) : w.good]);
    case 'subpp': return end(q ? [T('如果', 'rúguǒ'), w.back, S, past, T('，', ','), T('会', 'huì'), T('更', 'gèng'), T('好', 'hǎo'), ma] : [w.ruo, w.back, S, past, w.jiuhao]);
    case 'when': { const to = /^1/.test(who) ? T('他们', 'tāmen') : T('我', 'wǒ'); return end([S, X, T('的', 'de'), T('时候', 'shíhou'), T('，', ','), q ? T('能', 'néng') : null, T('告诉', 'gàosu'), to, T('一声', 'yì shēng'), ma]); }
    case 'pinf': return v.it || M ? '' : end(q ? [S, VO, T('会', 'huì'), T('更', 'gèng'), T('好', 'hǎo'), ma] : [S, w.best, neg ? (st ? N : put(w.bie, VO)) : VO]);
    case 'imp': { if (v.it || v.su || M || adj || c.V === '是') return ''; const pl = who === '1p' ? SU['1p'] : who === '2p' ? SU['2p'] : null; if (q) return end([pl || SU['2s'], T('能', 'néng'), VO, ma]); return end([pl, neg ? w.bie : null, VO, neg ? null : w.ba], '！'); }
    case 'pass': return v.p ? end([w.ren, X, ma]) : ''; case 'passp': case 'passf': { const pv = v.pv ? T(v.pv, v.pvr) : c.V.length === 2 && !O ? T('被' + c.V, 'bèi ' + c.vp) : null; return !v.p || !pv ? '' : slot === 'passf' ? end([v.ps ? T(v.ps, v.psr) : C, w.tom, hui, pv, ma]) : end([v.ps ? T(v.ps, v.psr) : C, w.yest, neg ? w.mei : null, pv, neg ? null : w.le, ma]); }
  }
  return '';
}
