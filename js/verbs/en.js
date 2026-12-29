// English verbs: spelling rules, the irregular list, and "do/be/have" for questions and negatives. British spelling.
import { set, join, cap, tidy } from './common.js';

// verb past participle   (one word = past and participle are the same)
const IRR = Object.fromEntries(`arise arose arisen|awake awoke awoken|bear bore borne|beat beat beaten|become became become|befall befell befallen|beget begot begotten|begin began begun|behold beheld|bend bent|beset beset|bet bet|bid bid|bind bound|bite bit bitten|bleed bled|blow blew blown|break broke broken|breed bred|bring brought|broadcast broadcast|build built|burn burnt|burst burst|buy bought|cast cast|catch caught|choose chose chosen|cling clung|come came come|cost cost|creep crept|cut cut|deal dealt|dig dug|do did done|draw drew drawn|dream dreamt|drink drank drunk|drive drove driven|dwell dwelt|eat ate eaten|fall fell fallen|feed fed|feel felt|fight fought|find found|flee fled|fling flung|fly flew flown|forbid forbade forbidden|forecast forecast|foresee foresaw foreseen|forget forgot forgotten|forgive forgave forgiven|forsake forsook forsaken|freeze froze frozen|get got|give gave given|go went gone|grind ground|grow grew grown|hang hung|have had|hear heard|hide hid hidden|hit hit|hold held|hurt hurt|keep kept|kneel knelt|know knew known|lay laid|lead led|lean leant|leap leapt|learn learnt|leave left|lend lent|let let|lie lay lain|light lit|lose lost|make made|mean meant|meet met|mow mowed mown|pay paid|plead pleaded|prove proved proven|put put|quit quit|read read|rend rent|rid rid|ride rode ridden|ring rang rung|rise rose risen|run ran run|saw sawed sawn|say said|see saw seen|seek sought|sell sold|send sent|set set|sew sewed sewn|shake shook shaken|shear sheared shorn|shed shed|shine shone|shoot shot|show showed shown|shrink shrank shrunk|shut shut|sing sang sung|sink sank sunk|sit sat|slay slew slain|sleep slept|slide slid|sling slung|slink slunk|slit slit|smell smelt|sow sowed sown|speak spoke spoken|speed sped|spell spelt|spend spent|spill spilt|spin spun|spit spat|split split|spoil spoilt|spread spread|spring sprang sprung|stand stood|steal stole stolen|stick stuck|sting stung|stink stank stunk|strew strewed strewn|stride strode stridden|strike struck|string strung|strive strove striven|swear swore sworn|sweep swept|swell swelled swollen|swim swam swum|swing swung|take took taken|teach taught|tear tore torn|tell told|think thought|throw threw thrown|thrust thrust|tread trod trodden|undergo underwent undergone|understand understood|undertake undertook undertaken|upset upset|wake woke woken|wear wore worn|weave wove woven|weep wept|wet wet|win won|wind wound|withdraw withdrew withdrawn|withhold withheld|withstand withstood|wring wrung|write wrote written`.split('|').map(l => { const [v, p, q] = l.split(' '); return [v, [p, q || p]]; }));
const PRE = /^(under|re|un|over|out|mis|fore|up|down|inter|in|by|with|sub|counter|cross|proof|type|hand|pre|spoon|baby|house|back|par|way|brow|rough|tele|lip|sight|test|force|deep|cross)-?(?=[a-z]{2})/, REG = set('welcome outline rewind_ retreat unwind_ research relight');
const STRESS = set('begin refer prefer occur admit permit commit submit omit regret forget control patrol equip compel expel propel rebel transmit upset confer defer infer transfer acquit allot annul recur incur deter abhor remit emit befit outfit kidnap worship program format handicap overlap unzip inter abet concur demur disbar extol fulfil enrol instil distil appal repel dispel impel unplug outwit reset input output_ offset untap unwrap rewrap rerun abut rebut leapfrog zigzag duet');
const V1 = /^[^aeiou]*[aeiou][^aeiouwxy]$|^[^aeiou]*qu[aeiou][^aeiouwxy]$/, ONE = /^[^aeiouy]*[aeiouy]+[^aeiouy]*e?$/;
export const STATE = set('know believe belong contain cost_ deserve exist hate like love mean need own possess prefer resemble seem understand want wish_ be doubt agree depend matter owe recognise appear_ consist concern involve lack satisfy suppose adore dislike fear envy signify fit equal remember include own trust forget realise');

const dbl = v => STRESS.has(v) || V1.test(v) && ONE.test(v) || /[aeiou]l$/.test(v) && !/[aeiou]{2}l$/.test(v) && !ONE.test(v) && !/(parallel|unveil)$/.test(v) || /(^dial|uel|^quiz)$/.test(v);
const s3 = v => /^(have|do|go|be)$/.test(v) ? { have: 'has', do: 'does', go: 'goes', be: 'is' }[v] : /^(quiz|gas)$/.test(v) ? v + v.slice(-1) + 'es' : /stomach$/.test(v) ? v + 's' : /([sxz]|ch|sh|[^aeiou]o)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v + 's';
const ing = v => /ie$/.test(v) ? v.slice(0, -2) + 'ying' : /(ee|oe|ye|inge|be)$/.test(v) && !/(scribe|bribe|[aoiu]be|binge|cringe|hinge|fringe|infringe|[^aeiou]be)$/.test(v) || v === 'age' || v === 'be' ? v + 'ing' : /e$/.test(v) ? v.slice(0, -1) + 'ing' : /ic$/.test(v) ? v + 'king' : dbl(v) ? v + v.slice(-1) + 'ing' : v + 'ing';
const ed = v => /e$/.test(v) ? v + 'd' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ied' : /ic$/.test(v) ? v + 'ked' : dbl(v) ? v + v.slice(-1) + 'ed' : v + 'ed';
function parts(v) {
  let r = IRR[v], p = ''; if (!r && !REG.has(v)) { const m = v.match(PRE); if (m && IRR[v.slice(m[0].length)] && !/^(rebel|report|result|rest|represent|reset_|underlie_)$/.test(v)) { p = m[0]; r = IRR[v.slice(p.length)]; } }
  if (v === 'be') return { past: 'was', part: 'been', irr: true };
  return { past: r ? p + r[0] : ed(v), part: r ? p + r[1] : ed(v), irr: !!r };
}
const SELF = ['myself', 'yourself', 'himself', 'ourselves', 'yourselves', 'themselves'], OWN = ['my', 'your', 'his', 'our', 'your', 'their'], BE = ['am', 'are', 'is', 'are', 'are', 'are'], WAS = ['was', 'were', 'was', 'were', 'were', 'were'];
const MODAL = { can: ['can', 'could', 'be able to'], must: ['must', 'had to', 'have to'], should: ['should', 'should have', 'should'], may: ['may', 'might', 'be allowed to'], might: ['might', 'might have', 'might'] };
const cache = {}, w6 = f => [0, 1, 2, 3, 4, 5].map(f);

export function norm(text) {
  const s = text.trim().toLowerCase().replace(/’/g, "'").replace(/^to /, '').replace(/\s+/g, ' ');
  return /^[a-z][a-z'-]*( [a-z'-]+)*$/.test(s) && (s.split(' ')[0].length > 1) ? s : null;
}
export function conj(text) {
  const inf = norm(text); if (!inf) return null; if (cache[inf]) return cache[inf];
  const [v, ...rest] = inf.split(' '), more = i => rest.map(x => x === 'oneself' ? SELF[i] : x === "one's" ? OWN[i] : x).join(' '), M = MODAL[v] && !rest.length ? MODAL[v] : null;
  if (M && M[2] !== v) { const b = conj(M[2]), t = { ...b.t, pres: w6(() => M[0]), past: w6(() => M[1]) }; delete t.imp; return cache[inf] = { ...b, inf, base: v, modal: M, t, parts: [M[0], M[1], M[2]], irr: true, why: 'modal' }; }
  if (M) return cache[inf] = { inf, base: v, modal: M, t: { pres: w6(() => M[0]), condp: w6(() => M[1] + ' …') }, parts: [v], irr: true, why: 'modal', part: '', ing: '' };
  const { past, part, irr } = parts(v), g = ing(v), be = v === 'be', P = (a, i) => join(a, more(i));
  const T = { pres: w6(i => P(be ? BE[i] : i === 2 ? s3(v) : v, i)), prog: w6(i => P(`${BE[i]} ${g}`, i)), past: w6(i => P(be ? WAS[i] : past, i)), pprog: w6(i => P(`${WAS[i]} ${g}`, i)), used: w6(i => P(`used to ${v}`, i)),
    perf: w6(i => P(`${i === 2 ? 'has' : 'have'} ${be ? 'been' : part}`, i)), perfc: w6(i => P(`${i === 2 ? 'has' : 'have'} been ${g}`, i)), plup: w6(i => P(`had ${be ? 'been' : part}`, i)), plupc: w6(i => P(`had been ${g}`, i)), fut: w6(i => P(`will ${v}`, i)), near: w6(i => P(`${BE[i]} going to ${v}`, i)),
    futc: w6(i => P(`will be ${g}`, i)), futp: w6(i => P(`will have ${be ? 'been' : part}`, i)), cond: w6(i => P(`would ${v}`, i)), condp: w6(i => P(`would have ${be ? 'been' : part}`, i)), imp: [P(v, 1), P(v, 4), P(`let's ${v}`, 3)] };
  return cache[inf] = { inf, base: v, more, t: T, state: STATE.has(v), ing: be ? 'being' : g, part: be ? 'been' : part, past: be ? 'was' : past, parts: [inf, be ? 'was / were' : past, be ? 'been' : part, be ? 'being' : g], irr, why: irr ? 'irregular' : rest.length ? 'phrasal' : /(ied|[^aeiou]y)$/.test(ed(v)) && /y$/.test(v) && /[^aeiou]y$/.test(v) ? 'y' : dbl(v) ? 'double' : /e$/.test(v) ? 'e' : '' };
}
export const rows = ['1s', '2s', '3m', '1p', '2p', '3p'], labels = ['I', 'you', 'he / she / it', 'we', 'you (all)', 'they'], impRows = ['2s', '2p', '1p'], impLabels = ['you', 'you (all)', 'we'];
export const tenses = [
  ['pres', 'Present simple', 'pres', 'ind', 'A1'], ['prog', 'Present continuous', 'cont', 'ind', 'A1'], ['past', 'Past simple', 'past', 'ind', 'A1'], ['pprog', 'Past continuous', 'pcont', 'ind', 'A2'], ['used', 'Used to', 'impf', 'ind', 'B1'], ['perf', 'Present perfect', 'perf', 'ind', 'A2'], ['perfc', 'Present perfect continuous', 'late', 'ind', 'B1'],
  ['plup', 'Past perfect', 'plup', 'ind', 'B1'], ['plupc', 'Past perfect continuous', 'plupc', 'ind', 'B2'], ['near', 'Going to', 'near', 'ind', 'A2'], ['fut', 'Future with will', 'fut', 'ind', 'A2'], ['futc', 'Future continuous', 'futc', 'ind', 'B2'], ['futp', 'Future perfect', 'futp', 'ind', 'B2'],
  ['cond', 'Conditional with would', 'cond', 'cond', 'B1'], ['condp', 'Past conditional', 'condp', 'cond', 'B2'], ['imp', 'Imperative', 'imp', 'imp', 'A1'], ['pass', 'Passive', 'pass', 'pass', 'B1'],
];
const SU = { '1s': 'I', '2s': 'you', '2u': 'you', '3m': 'he', '3f': 'she', '1p': 'we', '2p': 'you', '3p': 'they' }, OB = { '1s': 'me', '2s': 'you', '2u': 'you', '3m': 'him', '3f': 'her', '1p': 'us', '2p': 'you', '3p': 'them' }, IDX = { '1s': 0, '2s': 1, '2u': 1, '3m': 2, '3f': 2, '1p': 3, '2p': 4, '3p': 5 };
const base0 = x => x.trim().split(' ')[0];
export function say(v, slot, who, mode = 'a', own = '') {
  const c = conj(v.v); if (!c) return ''; const i = v.it || who === '3n' ? 2 : IDX[who], neg = mode === 'n', q = mode === 'q', S = v.su || (v.it ? 'it' : SU[who]), st = v.st || c.state, he = i === 2, M = c.modal;
  let obj = v.c || ''; if (who === '3f') obj = obj.replace(/\bhis\b/, 'her');
  const X = M ? conj(neg && base0(v.v) === 'must' ? 'be allowed to' : M[2]) : c, more = (X.more?.(i) || '').replace(/^himself$/, who === '3f' ? 'herself' : v.it ? 'itself' : 'himself'), base = X.base, part = X.part, g = X.ing, be = base === 'be', end = join(more, obj), wrap = x => tidy(cap(x) + (q ? '?' : '.'));
  // aux + (not) + rest, with the subject in its place
  const NOT = { am: 'am not', are: "aren't", is: "isn't", was: "wasn't", were: "weren't", have: "haven't", has: "hasn't", had: "hadn't", will: "won't", would: "wouldn't", do: "don't", does: "doesn't", did: "didn't", can: "can't", could: "couldn't", must: "mustn't", should: "shouldn't", may: 'may not', might: "might not" };
  const cl = (aux, r, ask = q) => ask ? join(aux, S, r) : join(S, neg ? NOT[aux] : aux, r), have = he ? 'has' : 'have';
  const simple = (t, tail, ask = q) => {
    if (M && t === 'pres') return cl(M[0], join(obj, tail), ask); if (M && t === 'past' && M[1] === 'could') return cl('could', join(obj, tail), ask);
    if (be) return cl((t === 'pres' ? BE : WAS)[i], join(end, tail), ask);
    if (ask || neg) return cl(t === 'past' ? 'did' : he ? 'does' : 'do', join(base, end, tail), ask); return join(S, t === 'past' ? X.past : he ? s3(base) : base, end, tail);
  };
  const front = (t, x) => q ? join(x, t) : join(t, x);
  if (M && M[2] === base && !['pres', 'cond'].includes(slot) && !['subj', 'when', 'rep'].includes(slot)) return '';
  switch (slot) {
    case 'pres': return wrap(simple('pres')); case 'cont': return own === 'prog' && st ? '' : wrap(st || M ? simple('pres', 'right now') : cl(BE[i], join(g, end, 'right now')));
    case 'past': return wrap(front('yesterday', simple('past'))); case 'story': return wrap(front('that day', simple('past')));
    case 'pcont': return own === 'pprog' && st ? '' : wrap(join(st || M ? simple('past') : cl(WAS[i], join(g, end)), 'when the phone rang')); case 'impf': return wrap(q || neg ? cl('did', join('use to', base, end)) : join(S, 'used to', base, end));
    case 'perf': return wrap(neg ? cl(have, join(part, end, 'yet')) : cl(have, join('already', part, end))); case 'plup': return wrap(neg ? cl('had', join(part, end, 'yet')) : cl('had', join('already', part, end)));
    case 'late': return st || M ? '' : wrap(front('lately', cl(have, join('been', g, end)))); case 'plupc': return st || M ? '' : wrap(q ? join(cl('had', join('been', g, end)), 'before the phone rang') : 'before the phone rang ' + cl('had', join('been', g, end))); case 'futc': return st || M ? '' : wrap(front('this time tomorrow', cl('will', join('be', g, end))));
    case 'near': return wrap(cl(BE[i], join('going to', base, end))); case 'fut': return wrap(front('tomorrow', cl('will', join(base, end)))); case 'futp': return wrap(front('by then', neg ? cl('will', join('have', part, end)) : cl('will', join('have already', part, end))));
    case 'ever': return st || M ? '' : wrap(neg ? join(S, have, 'never', part, end) : q ? join(have, S, 'ever', part, end) : join(S, have, part, end, 'before')); case 'cond': return wrap(front('in that case', M?.[0] === 'can' ? cl('could', obj) : cl('would', join(base, end)))); case 'condp': return wrap(front('in that case', M?.[0] === 'can' ? cl('could', join('have', 'been able to', obj)).replace('could have been able to', 'would have been able to').replace(/could(n't)? /, 'would$1 ') : cl('would', join('have', part, end))));
    case 'subj': return wrap(`${q ? 'is it' : 'it is'} important that ${simple('pres', '', false)}`); case 'subl': return wrap(`${q ? 'was it' : 'it was'} important that ${simple('past', '', false)}`); case 'subp': return wrap(`${q ? 'is it' : 'it is'} good that ${cl(have, join(part, end), false)}`);
    case 'subi': return wrap(`${q ? 'would it' : 'it would'} be good if ${simple('past', '', false)}`); case 'subpp': return wrap(`${q ? 'would it' : 'it would'} have been better if ${cl('had', join(part, end), false)}`);
    case 'when': { const to = i === 0 || i === 3 ? 'them' : 'me'; return wrap(`${q ? `will you let ${to}` : `let ${to}`} know when ${simple('pres', '', false)}`); }
    case 'rep': return wrap(`${q ? 'do they' : 'they'} say that ${simple('pres', '', false)}`); case 'pinf': return wrap(`${q ? 'is it' : 'it is'} better for ${v.it ? 'it' : OB[who]} ${neg ? 'not ' : ''}to ${join(base, end)}`);
    case 'imp': { if (M || v.it || v.su || /^(have to|need to|be able|be called)/.test(v.v)) return ''; const k = i === 3 ? 3 : i === 4 ? 4 : 1, e = join((X.more?.(k) || ''), v.c || ''); if (q) return tidy(cap(`${k === 3 ? 'can we' : 'can you'} ${join(base, e)}, please?`)); return tidy(cap(k === 3 ? join("let's", neg ? 'not' : '', base, e) : join(neg ? "don't" : '', base, e)) + '!'); }
    case 'pass': case 'passp': { if (!v.p) return ''; const pl = v.pl, a = slot === 'pass' ? (pl ? 'are' : 'is') : pl ? 'were' : 'was', sub = v.s || v.c, r = join(part, more), x = q ? join(a, sub, r) : join(sub, neg ? NOT[a] : a, r); return wrap(slot === 'pass' ? x : q ? join(x, 'yesterday') : join('yesterday', x)); }
  }
  return '';
}
