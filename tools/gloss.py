"""Links every word of every sentence to the dictionary: which entry, which form, which job in the sentence.

A sentence exists in eight languages, so the languages check each other: of several possible meanings the one wins whose
entry also turns up in most of the other seven versions. Result per sentence: one string, one item per word (words are the parts
between spaces; between invisible borders in Chinese). Item = parts joined by "+", part = role, part of speech, entry, "~" form:

    Sp3f~1s   subject, pronoun, dictionary row 3f (base 36), first person    Vvv12~pres.3m   verb number v12, present, he
    role: S who  V verb  O what  A when, where, how  L linking word  N not  Q question word  - part of the word next to it
"""
import json, re, subprocess
from collections import Counter, defaultdict
from pathlib import Path
CORE = 'en ru es fr de zh ar pt'.split(); K = {l: {} for l in CORE}
HARAKA = re.compile('[\u064b-\u0652\u0670\u0640]')
low = lambda s: s.lower().replace('’', "'").replace('\u0301', '')
ab = lambda s: HARAKA.sub('', s).replace('ٱ', 'ا').replace('ى', 'ي') if s else s                      # Arabic without vowels
B36 = lambda n: (B36(n // 36) if n > 35 else '') + '0123456789abcdefghijklmnopqrstuvwxyz'[n % 36]
POS = {'NOUN': 'n', 'PROPN': 'N', 'VERB': 'v', 'AUX': 'v', 'ADJ': 'a', 'ADV': 'd', 'PRON': 'p', 'DET': 't', 'ADP': 'r', 'CCONJ': 'c', 'SCONJ': 'c', 'NUM': 'm', 'PART': 'x', 'INTJ': 'i', 'PUNCT': '.', 'SYM': '.', 'X': '?', 'SPACE': '.'}
CONTR = {  # one written word, two words of grammar
    'de': {'im': 'in dem', 'ins': 'in das', 'am': 'an dem', 'ans': 'an das', 'zum': 'zu dem', 'zur': 'zu der', 'vom': 'von dem', 'beim': 'bei dem', 'aufs': 'auf das', 'fürs': 'für das', 'ums': 'um das', 'durchs': 'durch das', 'hinterm': 'hinter dem', 'überm': 'über dem', 'unterm': 'unter dem', "geht's": 'gehen es', "gibt's": 'geben es'},
    'fr': {'du': 'de le', 'des': 'de le', 'au': 'à le', 'aux': 'à le'},
    'es': {'al': 'a el', 'del': 'de el', 'conmigo': 'con yo', 'contigo': 'con tú'},
    'pt': {**{p + a: f'{q} {b}' for p, q in (('n', 'em'), ('d', 'de'), ('pel', 'por')) for a, b in (('o', 'o'), ('a', 'o'), ('os', 'o'), ('as', 'o'))}, 'ao': 'a o', 'à': 'a o', 'aos': 'a o', 'às': 'a o',
           **{p + a: f'{q} {b}' for p, q in (('n', 'em'), ('d', 'de')) for a, b in (('um', 'um'), ('uma', 'um'), ('este', 'este'), ('esta', 'este'), ('estes', 'este'), ('estas', 'este'), ('esse', 'esse'), ('essa', 'esse'), ('isso', 'isso'), ('isto', 'isto'), ('aquele', 'aquele'), ('aquela', 'aquele'), ('ele', 'ele'), ('ela', 'ela'), ('eles', 'eles'), ('elas', 'elas'))}, 'daqui': 'de aqui', 'comigo': 'com eu', 'dali': 'de ali'}}
# lemmas the analysers write differently from the dictionary
SAME = {'en': {"'s": 'be', "'m": 'be', "'re": 'be', "'ve": 'have', "'ll": 'will', "n't": 'not', "'d": 'would', 'ca': 'can', 'wo': 'will', 'an': 'a'},
        'ru': {}, 'es': {'uno': 'un', 'él': 'él'}, 'fr': {"l'": 'le', "d'": 'de', "j'": 'je', "m'": 'me', "t'": 'te', "s'": 'se', "n'": 'ne', "c'": 'ce', "qu'": 'que', "aujourd'hui": "aujourd'hui"}, 'de': {'eine': 'ein', 'einen': 'ein'}, 'pt': {}, 'zh': {}, 'ar': {}}
ART = {'en': {'the', 'a', 'an', 'to'}, 'es': {'el', 'la', 'los', 'las', 'un', 'una'}, 'fr': {'le', 'la', 'les', "l'", 'un', 'une'}, 'de': {'der', 'die', 'das', 'ein', 'eine', 'sich'}, 'pt': {'o', 'a', 'os', 'as', 'um', 'uma'}, 'ru': set(), 'zh': set(), 'ar': set()}

# ---------- reading the analysis ----------
class Tok:
    __slots__ = 'a b text lem pos f dep head word alt ref role form lat'.split()
    def __init__(s, a, b, text, lem, pos, f, dep, head): s.a, s.b, s.text, s.lem, s.pos, s.f, s.dep, s.head = a, b, text, lem, pos, f, dep, head; s.word = 0; s.alt = (); s.ref = None; s.role = ''; s.form = ''; s.lat = ''
def feats(s): return dict(x.split('=', 1) for x in s.split('|') if '=' in x)
def split(l, s): return s.split('\u200b' if l == 'zh' else ' ')
def tokens(l, s, row):
    """analysis -> list of Tok, each with the number of the written word it belongs to"""
    out = []; plain = s.replace('\u200b', '')
    if l == 'ar': return arabic(s, row)
    for a, b, lem, pos, f, dep, head in row:
        t = plain[a:b]; lem = lem if l == 'zh' else SAME[l].get(low(t), SAME[l].get(low(lem), low(lem)))
        if l == 'en' and low(t) == "'s" and (pos == 'PART' or f and 'Poss' in f): lem = "'s"
        if l == 'fr' and low(t) == 'des' and pos == 'DET': lem = 'un'
        out.append(Tok(a, b, t, lem, POS.get(pos, '?'), {'tag': f} if l == 'zh' else feats(f), dep.lower(), head))
    ends, n = [], 0
    for w in split(l, s): n += len(w) + (l != 'zh'); ends.append(n)
    for t in out: t.word = next((i for i, e in enumerate(ends) if t.a < e), len(ends) - 1)
    return out

LAT = dict(zip('بتثجحخدذرزسشصضطظعغفقكلمنهوي', 'b t th j ḥ kh d dh r z s sh ṣ ḍ ṭ ẓ ʿ gh f q k l m n h w y'.split())); LAT.update({'ء': 'ʾ', 'أ': 'ʾ', 'إ': 'ʾ', 'ؤ': 'ʾ', 'ئ': 'ʾ', 'آ': 'ʾā', 'ة': '', 'ى': 'ā', 'ٱ': ''})
SUN = set('تثدذرزسشصضطظلن')
def latin(d, at=False, final=False):
    """a vowelled Arabic word -> Latin letters in the style of the course; at: ة sounds as t ; final: keep the last short vowel"""
    d = d.replace('\u0670', 'ا').replace('ـ', ''); o = ''; i = 0; V = {'َ': 'a', 'ِ': 'i', 'ُ': 'u'}; T = {'ً': 'an', 'ٍ': 'in', 'ٌ': 'un'}; art = ''
    m = re.match('((?:وَ|فَ)?(?:بِ|كَ|لِ)?)(ال|ل(?=ل))', d)
    if m and re.match('(وَ|فَ)?(بِ|كَ|لِ)?(ال|لِل)', d):
        pre = latin(m[1], final=True) if m[1] else ''; rest = re.sub('^(وَ|فَ)?(بِ|كَ|لِ)?(ال|ل)', '', d); c = rest[:1]; b = latin(rest.replace('\u0651', '', 1) if rest[1:2] == '\u0651' and c in SUN else rest, at, final); x = LAT.get(c, '')
        return (re.sub(r'([iau])$', r'\1-', pre) if pre else 'a') + (x if c in SUN and c != 'ل' else 'l') + '-' + b.lstrip('ʾ')
    n = len(d)
    while i < n:
        c = d[i]; nx = d[i + 1:i + 2]
        if c in 'اٱ':
            if i == 0: pass
            elif o[-1:] == 'a': o = o[:-1] + 'ā'
            elif o.endswith('an'): pass
            else: o += 'ā'
        elif c == 'و' and o[-1:] == 'u' and nx not in V and nx != '\u0651': o = o[:-1] + 'ū'
        elif c == 'ي' and o[-1:] == 'i' and nx not in V and nx != '\u0651': o = o[:-1] + 'ī'
        elif c == 'ى': o = (o[:-1] if o[-1:] == 'a' else o) + 'ā'
        elif c == 'آ': o += ('ʾ' if o else '') + 'ā'
        elif c == 'ة': o = o if not at else o + 't'
        elif c in 'أإ' and i == 0: pass
        elif c in LAT: o += LAT[c] * (2 if nx == '\u0651' or d[i + 2:i + 3] == '\u0651' and nx in V else 1)
        elif c in V: o += V[c]
        elif c in T: o += T[c]
        i += 1
    if not final: o = re.sub(r'(?<=[^aiuāīū])(un|in|an|u|i|a)$', lambda m: 'an' if m[0] == 'an' and d.rstrip('\u064b')[-1:] == 'ا' or d.endswith('اً') else '', o) if not re.search('ة[\u064b-\u0650]?$', d) else re.sub(r't?(un|in|an|u|i|a)$', 't' if at else '', o) if not at else re.sub(r'(un|in|an|u|i|a)$', '', o)
    return re.sub('iyy$', 'ī', o)
def near(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, y in enumerate(b, 1): prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (x != y))
    return row[-1]
APOS = {'noun': 'n', 'noun_prop': 'N', 'noun_num': 'm', 'noun_quant': 't', 'adj': 'a', 'adj_comp': 'a', 'adj_num': 'm', 'adv': 'd', 'adv_interrog': 'q', 'adv_rel': 'q', 'pron': 'p', 'pron_dem': 't', 'pron_exclam': 'p', 'pron_interrog': 'q', 'pron_rel': 'p', 'verb': 'v', 'verb_pseudo': 'x', 'part': 'x', 'part_dem': 'x', 'part_det': 't', 'part_focus': 'x', 'part_fut': 'x', 'part_interrog': 'q', 'part_neg': 'x', 'part_restrict': 'x', 'part_verb': 'x', 'part_voc': 'x', 'prep': 'r', 'abbrev': 'N', 'punc': '.', 'conj': 'c', 'conj_sub': 'c', 'interj': 'i', 'digit': 'm', 'foreign': '?', 'part_emphac': 'x', 'part_rc': 'x', 'part_concat': 'x'}
def arabic(s, row):
    out = []; ws = s.split(' '); pos = 0; w = 0; flat = s
    for word, an in row:
        a = flat.find(word, pos); a = pos if a < 0 else a; pos = a + len(word); w = s[:a].count(' ')
        if not re.search(r'[\u0621-\u064a]', word): out.append(Tok(a, pos, word, word, '.' if not re.search(r'\d', word) else 'm', {}, '', 0)); out[-1].word = w; continue
        t = Tok(a, pos, word, ab(an[0][1]) if an else ab(word), APOS.get(an[0][2], '?') if an else '?', feats(an[0][3].replace(' ', '|')) if an else {}, '', 0); t.word = w; t.alt = an; out.append(t)
    return out

# ---------- the search keys of dictionary rows and verbs ----------
def content(toks): return [t for t in toks if t.pos != '.']
def key(l, toks):
    """lemma and surface keys of a dictionary cell, without its article"""
    t = content(toks)
    while len(t) > 1 and low(t[0].text) in ART[l]: t = t[1:]
    k = {tuple(x.lem for x in t), tuple(low(x.text) for x in t)}
    if l == 'ar': k = {tuple(ab(re.sub('^ال(?=..)', '', x.text)) for x in t), tuple(ab(x.text) for x in t)}; len(t) == 1 and k.update({(ab(a[1]),) for a in t[0].alt[:1] if t[0].alt})
    return k
def verbkeys(l, c):
    v = c['v']
    if l == 'ar': return {(ab(v.split()[0]),)}
    if l == 'zh': return {tuple([v.replace('|', '')]), tuple(v.split('|')), tuple(v.replace('|', ''))} if '|' in v else {(v,)}
    v = c.get('l', v).replace('|', ''); out = set()
    for x in v.split('/') if l == 'ru' else [v]:
        x = re.sub(r"^(se |s'|sich[³]? )", '', low(x)); x = re.sub(r'-?se$', '', x) if l in ('es', 'pt') and re.search('[aeiíô]r-?se$', x) else x
        out.add(tuple(x.split()))
    if l == 'ru' and c.get('l'): out = {tuple(low(p).split()[:1]) + tuple(low(c['l']).split()[1:]) for p in c['v'].split('/')}
    return out
refl = lambda l, v: bool(re.search({'ru': '(ся|сь)(/|$)', 'es': 'rse$', 'pt': '-se$', 'fr': "^(se |s')", 'de': '^sich'}.get(l, '^$'), v))

def run(G):
    """G = the names of build.py"""
    text, CHUNKS, rows, CACHE, border = G['text'], G['CHUNKS'], G['rows'], G['CACHE'], G['border']; global stats
    src = lambda l, s: border[s] if l == 'zh' else s
    want = {l: list(dict.fromkeys(src(l, s) for c in CHUNKS if c != 'names' for s in text[c][l])) for l in CORE}
    nlp = {l: json.loads((CACHE / f'nlp.{l}.json').read_text('utf-8')) if (CACHE / f'nlp.{l}.json').exists() else {} for l in CORE}
    todo = {l: [s for s in want[l] if s not in nlp[l]] for l in CORE}; (CACHE / 'todo.json').write_text(json.dumps(todo, ensure_ascii=False), 'utf-8')
    if any(todo.values()): print('  not analysed yet (run tools/parse.py):', {l: len(x) for l, x in todo.items() if x})
    verbs = {l: json.loads((G['OUT'] / 'verbs' / f'{l}.json').read_text('utf-8')) for l in CORE}; vlv = [x[1] for x in json.loads((G['OUT'] / 'verbs' / 'meta.json').read_text('utf-8'))]
    index = {l: defaultdict(list) for l in CORE}                      # first lemma -> [(key, entry)]
    guess = Counter()
    for i, r in enumerate(rows):
        for l in CORE:
            s = src(l, text['dict'][l][i])
            if re.match(r'[（(]', s): continue                        # "(article)": a remark, not a word
            s2 = re.sub(r'\s*[（(][^)）]*[)）]$', '', s); a = nlp[l].get(s)
            if not a: continue
            tk = [t for t in tokens(l, s, a) if t.a < len(s2.replace('\u200b', ''))]
            for k in key(l, tk): k and index[l][k[0]].append((k, i))
            if not r[3] and l in ('en', 'de', 'ru', 'es'): t = content(tk); t and guess.update([(i, 'n' if l in ('en', 'de', 'es') and low(t[0].text) in ('the', 'der', 'die', 'das', 'el', 'la', 'los', 'las') else 'v' if l == 'en' and low(t[0].text) == 'to' else 'e' if len(t) > 1 and l in ('en', 'es') else t[0].pos)])
        if not r[3]: best = [(n, p) for (j, p), n in guess.items() if j == i]; r[3] = max(best)[1] if best else '?'
    for l in CORE:
        for i, c in enumerate(verbs[l]):
            for k in verbkeys(l, c): index[l][k[0]].append((k, -1 - i))
    lv = lambda e: 'A1 A2 B1 B2 C1 C2'.split().index(vlv[-1 - e] if e < 0 else rows[e][1])
    miss = {l: Counter() for l in CORE}; total = Counter(); hit = Counter()
    def match(l, toks):
        """[(first token, length, entry)] for everything in the sentence that has an entry"""
        out = []; t = [x for x in toks if x.pos != '.']; n = len(t)
        for i, x in enumerate(t):
            first = {x.lem, low(x.text)} if l != 'ar' else {ab(x.text), x.lem, *(ab(a[1]) for a in x.alt)}
            if l == 'ar': first |= {re.sub('^(و|ف)?(ب|ل|ك|س)?(ال)?', '', f) for f in (ab(x.text),)}
            for f in first:
                for k, e in index[l].get(f, ()):
                    if len(k) > 1:                                        # the other words follow, for verbs with a gap
                        at = i; got = [x]
                        for w in k[1:]:
                            j = next((j for j in range(at + 1, min(n, at + (6 if e < 0 else 2))) if w in (t[j].lem, low(t[j].text), ab(t[j].text) if l == 'ar' else '')), None)
                            if j is None: break
                            at = j; got.append(t[j])
                        else: out.append((got, e))
                    elif e >= 0 or x.pos in 'v?' or l in ('zh', 'ar') and (l == 'zh' or any(a[2] == 'verb' and ab(a[1]) == k[0] for a in x.alt)): out.append(([x], e))
        return out
    for c in CHUNKS:
        for l in CORE: K[l][c] = [''] * len(text[c][l])
        if c in ('names', 'dict'): continue
        for n in range(len(text[c]['en'])):
            S = {l: src(l, text[c][l][n]) for l in CORE}; tk = {l: tokens(l, S[l], nlp[l][S[l]]) if S[l] in nlp[l] else [] for l in CORE}
            M = {l: match(l, tk[l]) for l in CORE}; votes = Counter(e for l in CORE for e in {e for _, e in M[l]})
            for l in CORE:
                best = {}
                for got, e in M[l]:
                    score = (len(got) > 1 and votes[e] > 1, votes[e], len(got), -lv(e))
                    for t in got:
                        if id(t) not in best or score > best[id(t)][0]: best[id(t)] = (score, e, got)
                for t in tk[l]:
                    if t.pos in '.N' or not re.search(r'\w', t.text): continue
                    total[l] += 1; b = best.get(id(t))
                    if b: t.ref = b[1]; hit[l] += 1
                    else: miss[l][(t.lem, t.pos)] += 1
                K[l][c][n] = write(l, S[l], tk[l])
    (CACHE / 'missing.txt').write_text('\n'.join(f'{l}: ' + ', '.join(f'{w}/{p} {n}' for (w, p), n in miss[l].most_common()) for l in CORE), 'utf-8')
    print('  words with a dictionary entry: ' + '  '.join(f'{l} {hit[l] * 100 // max(1, total[l])}% of {total[l]}' for l in CORE))

def write(l, s, toks):
    out = [[] for _ in split(l, s)]
    for t in toks:
        if t.pos == '.': continue
        out[t.word].append(f"{t.role or '-'}{t.pos}{'' if t.ref is None else 'v' + B36(-1 - t.ref) if t.ref < 0 else B36(t.ref)}{'~' + t.form if t.form else ''}")
    return ' '.join('+'.join(x) or '.' for x in out)
