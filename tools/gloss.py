"""Links every word of every sentence to the dictionary: which entry, which form, which job in the sentence.

A sentence exists in eight languages, so the languages check each other: of several possible meanings the one wins whose
entry also turns up in most of the other seven versions. Result per sentence: one string, one item per word (words are the parts
between spaces; between invisible borders in Chinese). Item = parts joined by "+", part = role, part of speech, entry, "~" form:

    Sp3f~1s   subject, pronoun, dictionary row 3f (base 36), first person    Vv=12~pres.3m   verb number 12, present, he
    role: S who  V verb  O what  A when, where, how  L linking word  N not  Q question word  - part of the word next to it
"""
import json, os, re, unicodedata
import pron, syntax
from collections import Counter, defaultdict
from pathlib import Path
CORE = 'en ru es fr de zh ar pt'.split(); K = {l: {} for l in CORE}; TOK = {l: {} for l in CORE}              # K: what the app gets ; TOK: the words, for the grammar rules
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
PRON = set('yo tú ele ela eles elas isso isto eu es'.split())
OWN = {**dict.fromkeys('dem das der le el o'.split(), 'the'), 'um': 'a-an', 'este': 'this', 'isto': 'this', 'esse': 'that', 'isso': 'that', 'aquele': 'that', 'yo': 'me', 'eu': 'me', 'tú': 'you-to-you', 'ele': 'him it-that-thing', 'ela': 'her it-that-thing', 'eles': 'them', 'elas': 'them'}      # the second half of zum, du, al, numa, contigo: always this entry ; of several the one that the other languages have
SUBJ = {'je': 'i', 'tu': 'you', 'il': 'he it', 'elle': 'she it', 'on': 'people-one-in-general we', 'nous': 'we', 'vous': 'you-polite you-all', 'ils': 'they', 'elles': 'they', 'ce': 'that it', 'y': 'to-it-there', 'en': 'of-it-some-of-it', 'là': 'there', 'ci': 'here'}          # French: vas-tu
OBJ = {**SUBJ, 'moi': 'me', 'toi': 'you-to-you', 'lui': 'him her', 'leur': 'them', 'le': 'it-that-thing him', 'la': 'it-that-thing her', 'les': 'them', 'nous': 'us', 'vous': 'you-to-you-polite you-to-you-all'}                     # donne-moi
WHO, WHOM = ({'nsubj', 'nsubj:pass', 'nsubjpass', 'nsubj:outer', 'nsubj:xsubj', 'expl:subj', 'sb', 'top'}, {'obj', 'iobj', 'dobj', 'oa', 'da', 'pobj', 'dative', 'obl', 'obl:arg', 'obl:mod', 'obl:agent', 'ao', 'range'})
ONESELF = 'points-back-to-the-same-person'
def own(l, out, plain):
    """small words whose entry is certain from the words next to them ; '*v': surely a verb, '*r': surely a preposition"""
    for i, t in enumerate(out):
        w = ('-' if l in ('fr', 'ru') and t.a and plain[t.a - 1] == '-' and t.text[0] != '-' else '') + low(t.text); p = out[i - 1] if i else None; n = out[i + 1] if i + 1 < len(out) else None; pw, nw = low(p.text) if p else '', low(n.text) if n else ''
        if l == 'en':
            if w == "'s" and pw == 'let': t.own = p.own = 'come-on-lets'
            elif w == "'s" and pw == 'gie': t.own = 'us'; p.pos = 'v'
            elif w == "'s" and t.pos == 'x' and pw in ('everything', 'nothing', 'something', 'that', 'it', 'he', 'she', 'what', 'who', 'how', 'where', 'there', 'here', 'when'): t.text, t.lem, t.pos = "'s", 'be', 'v'
            elif w in ('do', 'does', 'did') and (nw in ("n't", 'not') or t.dep in ('aux', 'auxpass')):
                t.own = 'do-does-did-helper'
                if w == 'do' and nw in ("n't", 'not') and (not p or p.pos == '.' or pw in ('please', 'and', 'but', 'so', 'just', 'or', 'then')) and not any(low(x.text) == '?' for x in out[i:]): t.own = n.own = 'dont'
        if l == 'fr':
            if w == "s'": t.own = 'if whether-if-in-a-question' if nw in ('il', 'ils') else ONESELF
            elif w == "l'" and nw == 'être' and (i + 2 == len(out) or low(out[i + 2].text) not in ('humain', 'vivant', 'aimé', 'cher')): n.pos = 'v'; t.own = 'it-that-thing'            # sans l'être
            elif w == "l'" and n: t.own = 'it-that-thing him her' if n.pos == 'v' or nw in ('y', 'en') else 'the'
            elif w in ("n'", "m'", "t'", "j'") and n and nw not in ('y', 'en', 'importe') and n.pos in 'nad?v': n.pos = 'v'; n.own = n.own or '*v'                  # il m'aide
            elif w in ('en', 'y') and (t.pos in 'pP' or pw in ("m'", "t'", "s'", "l'", "n'", "j'", 'y', 'les', 'lui', 'leur') and w == 'en'): t.own = SUBJ[w]
            elif w[0] == '-' and w.lstrip('-') in OBJ and p:
                p = next((x for x in reversed(out[:i]) if x.pos != '.'), p); h = w.lstrip('-'); ask = p.f.get('Mood') in ('Cnd', 'Sub') or p.f.get('Tense') in ('Fut', 'Imp', 'Past') or next((low(x.text) for x in out[i:] if low(x.text) in ('?', '.', '!', '»', ';')), '') == '?'; t.own = (SUBJ if ask and h in SUBJ else OBJ)[h]
                if t.own == OBJ[h] and (h in ('toi', 'vous') or h == 'nous' and low(p.text).endswith('ons')): t.own = ONESELF           # asseyez-vous
                if h not in ('là', 'ci'): p.pos = 'v'; p.own = p.own or '*v'            # demande-moi, pourriez-vous
        if l == 'ru' and w == 'по' and plain[t.b:t.b + 1] == '-': t.own = 'in-a-language-a-way'                    # по-английски
        if l == 'ru' and w == '-то': t.own = 'stresses-a-word-exactly-surely'                              # она-то
    return out
HANGS = set('je tu il elle on nous vous ils elles moi toi lui leur le la les y en ce'.split())                          # French: vas-tu, donne-moi
NAMED = {l: set() for l in CORE}                                       # the names of the dictionary (kind N), small letters, Arabic without vowels
def bare_verb(l, w):
    """verlo -> ver ; ayudándote -> ayudando ; vê-lo -> ver ; disse-lhe -> disse : the verb without the small words that hang on it"""
    if l == 'es':
        m = re.fullmatch(r'(.{2,}?)(?:me|te|se|nos|os|lo|la|los|las|le|les){1,2}', w); v = m and m[1]
        return v and v.translate(str.maketrans('áéíóú', 'aeiou'))
    m = re.fullmatch(r'(.+?)-(?:(l|n)?(?:o|a|os|as)|me|te|se|nos|lhe|lhes|vos)', w) if l == 'pt' else None
    if not m: return None
    v = m[1]
    return v.translate(str.maketrans('áêôâ', 'aeoa')) + 'r' if m[2] == 'l' else v
# lemmas the analysers write differently from the dictionary
SAME = {'en': {"'s": 'be', "'m": 'be', "'re": 'be', "'ve": 'have', "'ll": 'will', "n't": 'not', "'d": 'would', 'ca': 'can', 'wo': 'will', 'an': 'a'},
        'ru': {}, 'es': {'uno': 'un', 'él': 'él'}, 'fr': {"l'": 'le', "d'": 'de', "j'": 'je', "m'": 'me', "t'": 'te', "s'": 'se', "n'": 'ne', "c'": 'ce', "qu'": 'que', "aujourd'hui": "aujourd'hui"}, 'de': {'eine': 'ein', 'einen': 'ein'}, 'pt': {}, 'zh': {}, 'ar': {}}
ART = {'en': {'the', 'a', 'an', 'to'}, 'es': {'el', 'la', 'los', 'las', 'un', 'una'}, 'fr': {'le', 'la', 'les', "l'", 'un', 'une'}, 'de': {'der', 'die', 'das', 'ein', 'eine', 'sich'}, 'pt': {'o', 'a', 'os', 'as', 'um', 'uma'}, 'ru': set(), 'zh': set(), 'ar': set()}

# ---------- reading the analysis ----------
class Tok:
    __slots__ = 'a b text lem pos f dep head word alt ref role form cause i seg quo bos eos like pre more own'.split()
    def __init__(s, a, b, text, lem, pos, f, dep, head, i=-1): s.a, s.b, s.text, s.lem, s.pos, s.f, s.dep, s.head, s.i = a, b, text, lem, pos, f, dep, head, i; s.word = 0; s.alt = (); s.ref = None; s.role = s.form = s.cause = s.like = s.own = ''; s.pre = s.more = ()
def feats(s): return dict(x.split('=', 1) for x in s.split('|') if '=' in x)
def split(l, s): return s.split('\u200b' if l == 'zh' else ' ')
def tokens(l, s, row):
    """analysis -> list of Tok, each with the number of the written word it belongs to"""
    out = []; plain = s.replace('\u200b', '')
    if l == 'ar': return arabic(s, row)
    for i, (a, b, lem, pos, f, dep, head) in enumerate(row):
        t = plain[a:b]; lem = lem if l == 'zh' else SAME[l].get(low(t), SAME[l].get(low(lem), low(lem)))
        if l in ('es', 'pt') and ' ' in lem and pos in ('VERB', 'AUX'): lem = lem.split(' ')[0]                   # ayudarme: "ayudar yo"
        if l == 'en' and low(t) in ("'s", "'") and (pos == 'PART' or f and 'Poss' in f): t, lem, pos = ("'s", "'s", pos) if len(t) > 1 or plain[a - 1:a] == 's' else (t, lem, 'PUNCT')          # Anna's, two months' rent ; not: cup o' kindness
        if l == 'pt' and low(t) in ('foi-se', 'foram-se'): lem = 'ir'
        if l == 'fr' and (m := re.fullmatch('(?i)(.{2,})-(moi|toi|lui|leur|nous|vous|les?|la|y|en)', t)) and low(t) != 'rendez-vous':                    # Garde-moi
            c = a + len(m[1]); out += [Tok(a, c, t[:len(m[1])], low(m[1]), 'v', {}, dep.lower(), head, i), Tok(c, b, t[len(m[1]):], m[2], 'p', {}, 'iobj', i, i)]; continue
        if l == 'fr' and low(t) == 'des' and pos == 'DET': lem = 'un'
        if l == 'fr' and low(t).strip('-') == 't' and '-' in t or not re.search(r'\w', t): pos = 'PUNCT'       # a-t-il
        if l == 'fr' and t[0] == '-' and low(t[1:]) in HANGS: pos = 'PRON'
        f = {'tag': f} if l == 'zh' else feats(f); two = CONTR.get(l, {}).get(low(t))
        if l == 'pt' and low(t) in ('no', 'na', 'nos', 'nas') and pos == 'PRON': two = None                     # nos viu: us, not em + os
        if two and not (low(t) in ('du', 'des') and lem == 'un'):         # im = in + dem
            for w, q in zip(two.split(), ('r', 't') if l != 'de' or "'" not in t else ('v', 'p')): out.append(Tok(a, b, w, w, 'p' if q == 't' and w in PRON else q, f, dep.lower(), head, i)); out[-1].own = OWN.get(w, '') if q == 't' else ('with' if low(t) in ('conmigo', 'contigo', 'comigo', 'consigo', 'conosco') else '*r') if q == 'r' else ''
        else: out.append(Tok(a, b, t, lem, POS.get(pos, '?'), f, dep.lower(), head, i))
    ends, n = [], 0
    for w in split(l, s): n += len(w) + (l != 'zh'); ends.append(n)
    if l == 'zh' and plain in pron.CUT:                                       # the words of a poem are given by hand: cut there too
        at = {0}; [at.add(max(at) + len(w)) for w in pron.CUT[plain][0]]; new = []
        for t in out:
            b = [t.a, *sorted(c for c in at if t.a < c < t.b), t.b]
            new += [Tok(x, y, plain[x:y], plain[x:y] if len(b) > 2 else t.lem, t.pos, t.f, t.dep, t.head, t.i) for x, y in zip(b, b[1:])]
        out = new
    for t in out: t.word = next((i for i, e in enumerate(ends) if t.a < e), len(ends) - 1)
    return own(l, out, plain)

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
ENC = {'1s': 'ي ني', '2ms': 'ك', '2fs': 'ك', '2mp': 'كم', '2fp': 'كن', '2d': 'كما', '3ms': 'ه', '3fs': 'ها', '3mp': 'هم', '3fp': 'هن', '3d': 'هما', '1p': 'نا'}
PRC = {'wa': ('و', 'c'), 'fa': ('ف', 'c'), 'bi': ('ب', 'r'), 'li': ('ل', 'r'), 'la': ('ل', 'x'), 'ka': ('ك', 'r'), 'sa': ('س', 'v'), 'Al': ('ال', 't'), '>a': ('أ', 'x'), 'A': ('أ', 'x'), 'lA': ('لا', 'x'), 'mA': ('ما', 'x')}
def ar_parts(t):
    """وبيتها -> و + بيت + ها"""
    f = t.f; pre = [PRC[k] for x in ('prc3', 'prc2', 'prc1', 'prc0') if (k := f.get(x, '').split('_')[0]) in PRC]; e = f.get('enc0', ''); out = []
    for w, q in pre: x = Tok(t.a, t.a, w, w, q, {}, '', 0); x.word = t.word; x.role = '-'; out.append(x)
    out.append(t)
    if e: per, _, kind = e.partition('_'); w = ENC.get(per, '').split(); x = Tok(t.b, t.b, w[-1] if w and kind != 'poss' else w[0] if w else '', '', 't' if kind == 'poss' else 'P', {}, '', 0); x.word = t.word; x.lem = x.text; w and out.append(x)
    return out
# words that the analyser reads as something rarer: the lemma that is meant (without vowels), or N = a name
AR_WORD = {'فتاة': 'فتاة', 'أتمكن': 'تمكن', 'نساء': 'نساء', 'النساء': 'نساء', 'حوالي': 'حوالى', 'كراسي': 'كرسي', 'صحفي': 'صحفي', 'بطني': 'بطن', 'معك': 'مع', 'معكِ': 'مع', 'معكَ': 'مع', 'السبت': 'سبت', 'سدى': 'سدى', 'أمري': 'أمر', 'أيضًا': 'أيضا', 'جدًا': 'جدا', 'أبدًا': 'أبدا', 'غدًا': 'غدا', 'فعلًا': 'فعل', 'بلحية': 'لحية', 'خطية': 'خطي', 'فستانًا': 'فستان', 'تخيلي': 'تخيل', 'أذني': 'أذن', 'أمينة': 'N', 'كريم': 'N', 'جدي': 'جد', 'فيرا': 'N', 'نوفاك': 'N'}
AR_OUR = {'أرضنا', 'كلانا', 'بيتنا', 'أهلنا', 'عمرنا', 'وقتنا', 'حقنا', 'صوتنا', 'ملكنا', 'شعرنا'}                             # ... our land, not: we ...
def better(word, an, before=''):
    """the readings of an Arabic word, the likeliest first"""
    want = AR_WORD.get(word); ours = any('per=1' in x[3] and 'num=p' in x[3] and 'enc0' not in x[3] and x[2] == 'verb' for x in an)
    mine = {x[1] for x in an if 'num=s' in x[3] and 'enc0=1s_poss' in x[3]} if word not in ('زجاجتي', 'ألفي') else ()
    def cost(k):
        d, lem, pos, f, _ = an[k]; n = k
        if want and want != 'N': n += 0 if ab(lem) == want else 200; n -= 50 * (pos in ('adv', 'prep') or word == 'السبت' and pos == 'noun_prop')
        if 'enc0' in f and (word[-1] == 'ة' or '\u064b' in word): n += 100
        if '\u064b' in word and (pos == 'verb' or 'num=d' in f): n += 100                      # tanwin: neither a verb nor a pair
        if lem in mine and 'num=d' in f: n += 60                                               # my two bags -> my bag
        if ours and ('enc0=1p_dobj' in f and 'asp=p' in f or 'enc0=1p_poss' in f and word not in AR_OUR): n += 60      # he took us -> we went
        if word.endswith('\u0650') and '=2ms' in f or word.endswith('\u064e') and '=2fs' in f: n += 60
        if pos == 'noun_prop' and not {ab(word), ab(lem), re.sub('^[وفبلك]?(ال)?', '', ab(word))} & NAMED['ar']: n += 30                  # a beautiful house, not Mr Beautiful
        if word == 'الأحد' and before in ('يوم', 'مساء', 'صباح', 'ليلة', 'كل') and pos != 'noun_prop': n += 60
        return n
    an = [an[k] for k in sorted(range(len(an)), key=cost)]
    if want and want != 'N': an = [x for x in an if ab(x[1]) == want] or an
    if 'enc0=1s_poss' in an[0][3] and word[-2:] != 'اي': an[0] = [*an[0][:3], an[0][3].replace('num=d', 'num=s'), an[0][4]]
    return [[an[0][0], an[0][1], 'noun_prop', an[0][3], ''], *an[1:]] if want == 'N' else an
AR_LEMMA = {'راوَنْد': 'رَأَى', 'وَرَى': 'رَأَى', 'أَرْأَى': 'رَأَى'}                                       # أرى, يرى: the analyser's lexicon has "to see" under the wrong name
def arabic(s, row):
    out = []; ws = s.split(' '); pos = 0; w = 0; flat = s; last = ''
    for word, an in row:
        an = [[a[0], AR_LEMMA.get(a[1], a[1]), *a[2:]] for a in an] if an else an
        an = better(word, an, last) if an else an; last = word
        a = flat.find(word, pos); a = pos if a < 0 else a; pos = a + len(word); w = s[:a].count(' ')
        if not re.search(r'[\u0621-\u064a]', word): out.append(Tok(a, pos, word, word, '.' if not re.search(r'\d', word) else 'm', {}, '', 0)); out[-1].word = w; continue
        t = Tok(a, pos, word, ab(an[0][1]) if an else ab(word), APOS.get(an[0][2], '?') if an else '?', feats(an[0][3].replace(' ', '|')) if an else {}, '', 0); t.word = w; t.alt = an; out.append(t)
    return out
DIGITS = set('一二三四五六七八九十百千万亿零两')
def zh_cut(t, known, keep=()):
    """不会 -> 不 + 会 ; 六点 -> 六 + 点, when the whole is not in the dictionary ; keep: words that belong together (得到), they only lose a part like 们 or 里"""
    s = t.text; n = len(s)
    if n < 2 or (s,) in known: return [t]
    best = [None] * (n + 1); best[0] = (0, [])
    for i in range(n):
        if best[i] is None: continue
        for j in range(i + 1, n + 1):
            w = s[i:j]; ok = (w,) in known or all(c in DIGITS for c in w)
            if len(w) > 1 and w[0] == '十' and i and s[i - 1] in DIGITS: ok = False                                     # 三十一: 30 + 1, not 3 + 11
            if (ok or j == i + 1) and (best[j] is None or best[i][0] + (1 if ok else 5) < best[j][0]): best[j] = (best[i][0] + (1 if ok else 5), best[i][1] + [w])
    cut = best[n] if not re.fullmatch('.得到', s) else (2, [s[0], '得', '到'])
    if cut[0] >= 5 or len(cut[1]) < 2 or s in keep and max(map(len, cut[1])) < 2: return [t]
    out = []; a = t.a
    for w in cut[1]: x = Tok(a, a + len(w), w, w, 'm' if all(c in DIGITS for c in w) else t.pos, t.f, t.dep, t.head, t.i); x.word = t.word; a += len(w); out.append(x)
    return out

# ---------- the search keys of dictionary rows and verbs ----------
_job = None
def _call(a): return _job(*a)
def side_by_side(f, jobs):
    """f(*job) for every job, on all processors at once (Linux, macOS) ; the results come in the order of the jobs"""
    global _job
    import multiprocessing as mp, os
    if (os.cpu_count() or 1) < 2 or 'fork' not in mp.get_all_start_methods(): yield from (f(*a) for a in jobs); return
    _job = f
    with mp.get_context('fork').Pool(min(4, os.cpu_count())) as pool: yield from pool.imap(_call, jobs)
def content(toks): return [t for t in toks if t.pos != '.']
def variants(s):
    """a cell -> [(start, end)] of its variants; remarks in brackets are left out ; a whole sentence (Estoy bien, gracias.) is one"""
    if re.search(r'[.!?。！？؟]$', s): return [(0, len(s))]
    out, depth, a = [], 0, 0
    for i, c in enumerate(s + ','):
        depth += (c in '(（') - (c in ')）')
        if c in ',，、،/' and not depth: out.append((a, i)); a = i + 1
    return [(a, b) for a, b in out if not re.match(r'\s*[(（]', s[a:b])]
def keys(l, toks, s, pos):
    """lemma and surface keys of a dictionary cell, without its article"""
    out = set(); plain = s.replace('\u200b', '')
    for a, b in variants(plain):
        m = re.search(r'\s*[(（]', plain[a:b]); b = a + m.start() if m else b
        t = [x for x in toks if a <= x.a < b and x.pos != '.' and x.text != '…']
        while len(t) > 1 and low(t[0].text) in ART[l] and pos not in 'tPpdr': t = t[1:]
        if pos == 'v' and len(t) > 1 and low(t[0].text) in ('se', "s'"): t = t[1:]                                # se garer
        if not t: continue
        if pos == 'v' and len(t) == 1 and l in ('es', 'pt') and (m := re.fullmatch('(.*[aeiíô]r)-?se', low(t[0].text))): out.add((m[1],))      # aburrirse
        if l == 'ar':
            w = [ab(x.text) for x in t]; out |= {tuple(w), tuple(re.sub('^ال(?=..)', '', x) for x in w)}
            if len(t) == 1 and pos not in 'tPpqrcxdi': out.update((ab(z[1]),) for z in t[0].alt[:1])
            continue
        if l == 'pt' and pos == 'P' and ' ' not in plain[a:b].strip(): out.add((low(plain[a:b].strip()),)); continue                     # nos = us, not em + os
        out.add(tuple(low(x.text) for x in t))
        if '-' in plain[a:b] and ' ' not in plain[a:b].strip(): out.add((low(plain[a:b].strip()),))                      # week-end, из-за
        if l == 'fr' and "'" in plain[a:b] and ' ' not in plain[a:b].strip(): out.add((low(plain[a:b].strip()),))      # j', n'
        if pos != 'P' and not (pos in 'rcqxi' and len(t) == 1 and l != 'ru') and not (pos in 'nad' and len(t) == 1 and t[0].pos == 'v' and l in ENDS) and not any(x.f.get('Degree') in ('Cmp', 'Sup') for x in t): out.add(tuple(x.lem for x in t))
        elif pos == 'a' and len(t) == 1 and l in ENDS: w = low(t[0].text); out |= {(w + e,) for e in ENDS[l]} if not (l in ('es', 'pt') and w[-1] == 'o') else {(w[:-1] + e,) for e in ('a', 'os', 'as')}          # fermé: fermée, fermés
    return out
ENDS = {'en': (), 'fr': ('e', 's', 'es'), 'es': ('s', 'es'), 'pt': ('s', 'es'), 'de': ('e', 'er', 'es', 'em', 'en')}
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
    text, CHUNKS, rows, CACHE, border, alias = G['text'], G['CHUNKS'], G['rows'], G['CACHE'], G['border'], G['alias']
    src = lambda l, s: border.get(s, s) if l == 'zh' else s
    want = {l: list(dict.fromkeys(src(l, s) for c in CHUNKS if c != 'names' for s in text[c][l] + ([a[CORE.index(l)] for v in alias.values() for a in v] if c == 'dict' else []))) for l in CORE}
    nlp = {l: json.loads((CACHE / f'nlp.{l}.json').read_text('utf-8')) if (CACHE / f'nlp.{l}.json').exists() else {} for l in CORE}
    todo = {l: [s for s in want[l] if s not in nlp[l]] for l in CORE}; (CACHE / 'todo.json').write_text(json.dumps(todo, ensure_ascii=False), 'utf-8')
    if any(todo.values()): print('  not analysed yet (run tools/parse.py):', {l: len(x) for l, x in todo.items() if x})
    verbs = {l: json.loads((G['OUT'] / 'verbs' / f'{l}.json').read_text('utf-8')) for l in CORE}; meta = json.loads((G['OUT'] / 'verbs' / 'meta.json').read_text('utf-8')); vlv = [x[1] for x in meta]; vid = {x[0]: i for i, x in enumerate(meta)}
    asverb = {i: vid[r[0][3:]] for i, r in enumerate(rows) if r[0].startswith('to-') and r[0][3:] in vid}
    index = {l: defaultdict(list) for l in CORE}                      # first lemma -> [(key, entry)]
    guess = Counter(); avail = Counter(); also = {l: set() for l in CORE}
    for i, r in enumerate(rows):
        for l in CORE:
            ks = set(); tk = []
            for s in [src(l, text['dict'][l][i])] + [src(l, a[CORE.index(l)]) for a in alias.get(i, ())]:
                if s in nlp[l]: tk_ = tokens(l, s, nlp[l][s]); tk = tk or tk_; ks |= keys(l, tk_, s, r[3] or 'e')
            avail[i] += bool(ks)
            own = keys(l, tk, src(l, text['dict'][l][i]), r[3] or 'e') if tk and alias.get(i) else ks
            for k in sorted(ks): index[l][k[0]].append((k, -1 - asverb[i] if i in asverb else i)); k in own or also[l].add((k, -1 - asverb[i] if i in asverb else i))
            if not r[3] and l in ('en', 'de', 'ru', 'es'): t = content(tk); t and guess.update([(i, 'n' if l in ('en', 'de', 'es') and low(t[0].text) in ('the', 'der', 'die', 'das', 'el', 'la', 'los', 'las') else 'v' if l == 'en' and low(t[0].text) == 'to' else 'e' if len(t) > 1 and l in ('en', 'es') else t[0].pos)])
        if not r[3]: best = [(n, p) for (j, p), n in guess.items() if j == i]; r[3] = max(best)[1] if best else '?'; en = text['dict']['en'][i]; r[3] = r[3] if en[-1] not in '.!?' or r[3] == 'x' else 'e' if ' ' in en else 'i'
        if r[3] == 'N': [NAMED[l].add(k[0]) for l in CORE for k in keys(l, tokens(l, src(l, text['dict'][l][i]), nlp[l].get(src(l, text['dict'][l][i]), [])), src(l, text['dict'][l][i]), 'N') if len(k) == 1]
    for l in CORE:
        for i, c in enumerate(verbs[l]):
            for k in sorted(verbkeys(l, c)): index[l][k[0]].append((k, -1 - i)); avail[-1 - i] = 8; also[l].discard((k, -1 - i))
    weak = {l: set() for l in CORE}                                   # words/forms.txt: get = receive, only if the other languages say so
    other = also                                                      # ... and the keys that are another word with much the same meaning
    for name, cells in G['forms']:
        e = -1 - vid[name[3:]] if name.startswith('to-') and name[3:] in vid else G['words'].get(name)
        if e is None: G['bad']('words/forms', 'no such entry:', name); continue
        for l, c in zip(CORE, cells):
            for x in filter(None, (x.strip() for x in c.split(','))):
                w = x.lstrip('?='); k = tuple(ab(w).split()) if l == 'ar' else (w,) if l == 'zh' else tuple(w.split()); (k, e) in index[l][k[0]] or (index[l][k[0]].append((k, e)), x[0] == '=' or other[l].add((k, e))); x[0] == '?' and weak[l].add((k, e))
    POLITE = G['words'].get('you-polite')
    lv = lambda e: 'A1 A2 B1 B2 C1 C2'.split().index(vlv[-1 - e] if e < 0 else rows[e][1])
    known = {k for v in index['zh'].values() for k, _ in v if len(k) == 1}
    def whole(l, toks):
        """week-end, из-за, что-нибудь: one word again, where the analyser has cut it and the dictionary has it whole"""
        out, i = [], 0
        while i < len(toks):
            for j in range(len(toks), i + 1, -1):
                g = toks[i:j]; w = low(''.join(t.text for t in g))
                if '-' in w and all(x.b == y.a for x, y in zip(g, g[1:])) and any(k == (w,) for k, _ in index[l].get(w, ())): break
            else: out.append(toks[i]); i += 1; continue
            ids = {t.i for t in g}; h = min((t for t in g if t.pos != '.'), key=lambda t: t.head in ids and t.head != t.i); x = Tok(g[0].a, g[-1].b, ''.join(t.text for t in g), w, h.pos, h.f, h.dep, h.head, h.i); x.word = g[0].word; out.append(x); i = j
            for t in toks:
                if t.head in ids: t.head = h.i
        return out
    def parts(l, toks):
        if l != 'zh' and l != 'ar' and any('-' in t.text for t in toks): toks = whole(l, toks)
        for t in toks:
            if l in ('ru', 'de') and t.text[0].isupper() and t.pos in 'Nn?' and not {low(t.text), t.lem} & index[l].keys(): t.lem = next((n for n in NAMED[l] if (len(n) > 3 and abs(len(t.text) - len(n)) < 3 and low(t.text).startswith(n[:-1]) if l == 'ru' else low(t.text) == n + 's')), t.lem)          # Лейлы, Харлеме, Annas
            if l == 'ru' and low(t.text) == 'тому': t.lem, t.pos = 'тот', 'p'
            if t.pos == 'N' and (t.text[0].islower() or not {low(t.text), t.lem, ab(t.text), re.sub('^[وفبلك]?(ال)?', '', ab(t.text))} & NAMED[l]): t.pos = 'n' if l == 'zh' else '?'                       # Duermo mal: not a name
        if l == 'ar': return [p for t in toks for p in (ar_parts(t) if t.alt else [t])]
        if l == 'de':
            by = {t.i: t for t in toks}
            for t in toks:
                h = by.get(t.head)
                if t.dep == 'svp' and h is not None and h.pos == 'v' and (low(t.text) + h.lem,) in {k for k, _ in index['de'].get(low(t.text) + h.lem, ())}: h.lem = low(t.text) + h.lem; t.lem = h.lem; t.pos = 'v'; t.f = {'svp': '1'}
        return [p for t in toks for p in zh_cut(t, known, G['zh_keep'])] if l == 'zh' else toks
    miss = {l: Counter() for l in CORE}; total = Counter(); hit = Counter()
    SUBJECTS, OBJECTS = ({G['words'][x] for x in y.split()} for y in ('i he she it we they you you-polite you-all', 'me him her it-that-thing us them you-to-you you-to-you-polite you-to-you-all'))
    YESNO, GIVE, AWAY, PILL = G['words']['makes-a-yes-no-question'], -1 - vid['give-back'], G['words']['away-off'], -1 - vid['take-medicine']; RARE = {G['words'][x] for x in ('on-a-day', 'at-a-time', 'per')}
    HAD, WENT = (G['words'][x] for x in ('have-helper-for-the-past-i-have-seen', 'have-helper-for-the-past-of-verbs-like-go-and-become')); HAVE, BE = {-1 - vid['have']}, {-1 - vid[x] for x in ('be-someone', 'be-somewhere')}
    SELF, COUNT, POSS = (G['words'][x] for x in ('points-back-to-the-same-person', 'counting-word-stands-between-number-and-noun', 's')); MEASURE = {k[0] for v in index['zh'].values() for k, e in v if e == COUNT}
    def counted(p): return p is not None and (p.pos == 'm' or all(c in DIGITS for c in p.text) or p.text in ('这', '那', '哪', '几', '每', '某', '半', '整', '多少', '好几', '另', '同', '前', '后', '第', '上', '下') or p.text[0] == '第' or p.text in MEASURE)      # three, this, every ... + counting word
    THE, LINK, THERE, JOBLESS, YOU = (G['words'][x] for x in ('the', 'who-which-that-linking', 'there-is-there-are', 'unemployed-person', 'you-to-you-polite')); ONDAY, ATTIME, PER = (G['words'][x] for x in ('on-a-day', 'at-a-time', 'per'))
    names = lambda w: {G['words'][x] for x in w.split()}; known_as = lambda what: {l: {f for f, v in index[l].items() if any(e in what and len(k) == 1 for k, e in v)} for l in CORE}
    DAYS = known_as(names('monday tuesday wednesday thursday friday saturday sunday day date weekend birthday christmas new-years-eve anniversary holiday')); UNITS = known_as(names('day week month year hour minute second-of-time night'))
    HOURS = known_as({e for e, r in enumerate(rows) if 'time' in r[2] and r[3] == 'n'})
    def timely(l, T, got, k, e):
        """am, el, at, im: on (a day), at (a time), per only if such a word follows"""
        i = next(j for j, x in enumerate(T) if x is got[-1]); n = next((x for x in T[i + 1:i + 5] if x.pos in 'nNm' or {x.lem, low(x.text)} & HOURS[l]), None)
        if n is None: return False
        w = {n.lem, low(n.text)}
        if e == ONDAY: return n.pos == 'm' or bool(w & DAYS[l]) or l == 'de' and bool(re.search('(tag|morgen|mittag|abend|wochenende)s?$', low(n.text)))
        if e == ATTIME: return n.pos == 'm' or bool(w & HOURS[l])
        if len(k) == 1 and low(got[0].text) in ('par', 'por'): return T[i + 1:i + 2] == [n] and (bool(w & UNITS[l]) or n.lem in ('personne', 'persona', 'pessoa', 'enfant', 'cabeza', 'cabeça'))
        if len(k) == 1 and low(got[0].text) not in ('al', 'ao', 'à'): return True
        j = next(j for j, x in enumerate(T) if x is got[0]); return bool(w & UNITS[l]) and j > 0 and (T[j - 1].pos in 'mn' or low(T[j - 1].text) in ('mal', 'veces', 'vez', 'vezes', 'fois') or low(T[j - 1].text).endswith('mal'))
    verbs_with = lambda l, name: {w.rstrip('_') for w in re.search(rf"const {name} = set\('([^']*)'", (Path(__file__).resolve().parent.parent / f'js/verbs/{l}.js').read_text(encoding='utf-8'))[1].split()}
    TO_BE = {'fr': verbs_with('fr', 'ETRE'), 'de': verbs_with('de', 'SEIN')}
    def helper(l, x, T):
        """have, haber, ter, avoir, être, haben, sein in front of a participle: 'had', or 'went' for the verbs with être and sein ; '' = a full verb (I have time, c'est bon)"""
        i = next((j for j, y in enumerate(T) if y is x), 0); part = lambda y: y is not None and y.f.get('VerbForm') == 'Part' and not (l == 'fr' and y.f.get('Tense') == 'Pres')
        if l == 'en': return 'had' if x.dep == 'aux' and x.lem == 'have' else ''
        if l == 'de':
            m = next((y for y in T if y is not x and y.head == x.i and y.dep in ('oc', 'pd') and part(y)), None)
            if m is None: return ''
            return 'had' if x.lem == 'haben' else 'went' if x.lem == 'sein' and (m.lem in TO_BE[l] or re.match('(?!be|ver|zer|ge)', m.lem) and any(len(b) > 4 and m.lem.endswith(b) for b in TO_BE[l])) else ''
        m = next((y for y in T if y.i == x.head), None) if x.dep.startswith('aux') else None
        if not part(m):
            m = None
            for y in T[i + 1:i + 5]:
                if part(y): m = y; break
                if not (y.pos in 'dpPx' or low(y.text) in ('pas', 'plus', 'jamais', 'rien', 'bien', 'já', 'sempre', 'nunca', 'não', 'été')) or l == 'es': break
        if m is None or low(x.text) in ('hay', 'há'): return ''
        if l != 'fr': return 'had' if x.lem in ('haber', 'ter', 'haver') else ''
        if x.lem == 'avoir': return 'had'
        before = [low(y.text) for y in T[max(0, i - 3):i] if low(y.text) not in ('y', 'en', 'ne', "n'")]; own = before[-1:] and (before[-1] in ('me', "m'", 'te', "t'", 'se', "s'") or before[-1] in ('nous', 'vous') and before[-2:-1] == before[-1:])
        return 'went' if x.lem == 'être' and x.f.get('VerbForm') != 'Part' and (own or m.lem in TO_BE[l]) else ''
    def match(l, toks):
        """[(first token, length, entry)] for everything in the sentence that has an entry"""
        out = []; t = [x for x in toks if x.pos != '.']; n = len(t)
        for i, x in enumerate(t):
            form = low(x.text) if l != 'fr' else re.sub('^-(t-)?', '', low(x.text))       # -vous, -t-il
            first = {x.lem, form} if l != 'ar' else {ab(x.text), x.lem, *(ab(a[1]) for a in x.alt)}
            if l == 'ar': first |= {re.sub('^(و|ف)?(ب|ل|ك|س)?(ال)?', '', f) for f in (ab(x.text),)}
            for f in sorted(first):
                for k, e in index[l].get(f, ()):
                    if e == SELF and x.dep.startswith('nsubj') or e == POSS and l in ('es', 'fr', 'de', 'pt'): continue                          # allez-vous ? ; de, von: of
                    if x.own == '*r' and len(k) == 1 and (e < 0 or rows[e][3] != 'r'): continue                # zum: to, not too
                    if x.own == '*v' and len(k) == 1 and e >= 0 and rows[e][3] != 'v': continue                 # demande-moi: ask, not request
                    if e == YESNO and l == 'fr' and form != 'est': continue                                     # ne serait-ce que
                    if e == GIVE and l == 'zh' and x.text == '还' and (x.f.get('tag') != 'VV' or i + 1 < n and t[i + 1].i == x.i and t[i + 1].text not in ('给', '回', '回去', '清', '钱', '书')): continue          # 还要: still
                    if l == 'zh' and (e == AWAY and not (i and t[i - 1].pos == 'v') or e == PILL and not any('药' in y.text or '片' in y.text for y in t)): continue      # 拿走: away ; 吃药: take, not eat
                    if len(k) == 1 and (x.dep in WHO and e in OBJECTS or x.dep in WHOM and e in SUBJECTS): continue
                    if e >= 0 and rows[e][3] == 'N' and x.text[0].islower(): continue                          # klein, brown, rosa: not a name
                    if e == COUNT and not counted(t[i - 1] if i else None) and not (x.f.get('tag') == 'M' and i and t[i - 1].pos == 'v'): continue
                    if len(k) == 1 and (e in (HAD, WENT, THERE) or e in HAVE or e in BE) and l in ('en', 'es', 'fr', 'de', 'pt'):
                        h = helper(l, x, t)
                        if (e in (HAD, WENT)) != bool(h) or h and e != (WENT if h == 'went' else HAD): continue
                    if e == THE and (x.pos == 'p' and l in ('es', 'fr', 'pt', 'de') and not (l in ('es', 'pt') and i + 1 < n and low(t[i + 1].text) in ('de', 'do', 'da', 'dos', 'das', 'del')) or l == 'de' and low(x.text) in ('dessen', 'deren', 'denen')): continue      # la veo: her, not the
                    if l == 'de' and (e == LINK and x.pos == 't' and low(x.text) not in ('dessen', 'deren', 'denen') and x.lem not in ('welcher', 'welch') or e in (POLITE, YOU) and (x.text[0].islower() or x.f.get('Number') == 'Sing')): continue
                    if l == 'es' and e == JOBLESS and x.pos != 'n': continue                                    # el tren está parado
                    if e >= 0 and rows[e][3] in 'Prcqxi' and l not in ('ru', 'ar', 'zh') and form != k[0] and len(k) == 1: continue
                    if e >= 0 and rows[e][3] == 'i' and len(k) == 1 and x.pos == 'a' and i + 1 < n and t[i + 1].pos in 'nN': continue
                    if len(k) > 1:                                        # the other words follow, for verbs with a gap
                        at = i; got = [x]
                        for w in k[1:]:
                            j = next((j for j in range(at + 1, min(n, at + (6 if e < 0 else 2))) if w in (t[j].lem if l != 'en' or t[j].lem != 'do' else '', low(t[j].text), ab(t[j].text) if l == 'ar' else '')), None)
                            if j is None: break
                            at = j; got.append(t[j])
                        else: out.append((got, e, k))
                    elif l == 'ar' and not x.alt and x.pos in 'tPcrxv' and (e < 0 or (rows[e][3] == 'P') != (x.pos == 'P')): pass
                    elif e >= 0 or x.pos in 'v?' or l in ('zh', 'ar') and (l == 'zh' or k[0] == 'لدي' and re.match('[وف]?لد', ab(x.text)) or any(a[2] == 'verb' and ab(a[1]) == k[0] for a in x.alt)): out.append(([x], e, k))
        return out
    PERSON = {'en': {'i', 'you', 'he', 'she', 'it', 'we', 'they'}, 'ru': {'я', 'ты', 'он', 'она', 'мы', 'вы', 'они'}, 'es': {'yo', 'tú', 'él', 'ella'}, 'fr': {'je', "j'", 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles'}, 'de': {'ich', 'du', 'er', 'es', 'wir', 'ihr'}, 'pt': {'eu', 'você', 'ele', 'ela'}}
    def byform(l, w):
        """the analyser knew no base form (posso, hast): the verb engine's own table does ; the easiest verb wins, whole phrases (zur Welt kommen) don't count"""
        c = {int(x.split(' ')[0]) for x in syntax.table(l).get(w, ()) if x[0] != '='}
        return min((i for i in c if not verbs[l][i].get('l')), default=None, key=lambda i: ('A1 A2 B1 B2 C1 C2'.split().index(vlv[i]), i))
    FORMS = {l: defaultdict(set) for l in ('en', 'ru', 'es', 'fr', 'de', 'pt', 'ar')}                          # written form -> verbs ; Arabic: nouns of action, participles
    INSIDE = {l: defaultdict(set) for l in FORMS}                     # every word of every form, also gegessen in "hat gegessen" -> verbs
    for l in FORMS:
        for k, v in syntax.table(l).items():
            for x in v:
                i, _, what = x.partition(' '); i[0] != '=' and [INSIDE[l][ab(w) if l == 'ar' else w].add(int(i)) for w in k.split(' ')]
                if i[0] != '=' and ' ' not in k and not verbs[l][int(i)].get('l') and (l != 'ar' or re.fullmatch('part [234]', what)): FORMS[l][ab(k) if l == 'ar' else k].add((int(i), what.split(' ')[0]))
    BASE = {}
    def akin(l, k, e):
        """is the key only another form of the entry's own word (gegessen, mejor nicht: besser), or a different word (конь for лошадь) ?"""
        if (l, k, e) not in BASE:
            if e >= 0 and rows[e][3] in 'tPpmqrcx': BASE[l, k, e] = True
            else:
                own = {x for v in index[l].values() for x, y in v if y == e and (x, e) not in other[l]}; flat = lambda s: ab(s) if l == 'ar' else ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c))
                a = [flat(''.join(x)) for x in own]; w = flat(''.join(k)); bones = lambda s: re.sub('^ال|[اويأإآءةىؤئ]', '', s)
                BASE[l, k, e] = any(x == w or (x in w or w in x if l == 'zh' else bones(x) == bones(w) and len(bones(w)) > 1 if l == 'ar' else len(os.path.commonprefix([x, w])) >= max(3, len(w) - 4, len(x) - 4)) for x in a) or e < 0 and l in FORMS and len(k) == 1 and -1 - e in INSIDE[l].get(k[0], ())
        return BASE[l, k, e]
    def spare(l, t, prev, votes):
        """a word without an entry is often a form of a verb (Schau! written like a noun, verlo, المشي): then another language has this verb, too"""
        w = ab(t.text) if l == 'ar' else low(t.text)
        ks = {w, t.lem, re.sub('^(و|ف)?(ب|ل|ك)?(ال)?', '', w)} if l == 'ar' else {w, bare_verb(l, w)} if l in ('es', 'pt') else {w}
        fit = lambda k, x: k == w or l != 'es' or x[1] in ('inf', 'imp', 'part')                              # dale, verlo ; not: es+te+las
        c = {x for k in ks if k for x in FORMS[l].get(k, ()) if votes[-1 - x[0]] and fit(k, x)} or {(v, 'part') for v in INSIDE[l].get(w, ()) if votes[-1 - v]}
        if not c and l in ('es', 'pt') and t.pos in 'v?' and ks != {w}: c = {x for x in FORMS[l].get(bare_verb(l, w), ()) if fit('', x)}        # pruébalo: no other language has the verb, but the form is clear
        if l in ('es', 'pt') and (k := bare_verb(l, w)) and k != w and w.rstrip('s')[-2:] in ('me', 'te', 'se', 'no', 'o'): c |= {(v, 'self') for v in INSIDE[l].get(k, ()) if votes[-1 - v] > 1 and refl(l, verbs[l][v]['v'])}          # levanto-me
        if not c: return None
        v, what = max(sorted(c), key=lambda x: (votes[-1 - x[0]], -'A1 A2 B1 B2 C1 C2'.split().index(vlv[x[0]])))
        if l != 'ar' and what not in ('part', 'inf', 'pinf') and (prev is None or prev.pos not in 'tranm'): t.pos = 'v'; t.lem = low(re.sub(r"^(se |s'|sich[³]? )", '', verbs[l][v]['v'].split('/')[0]))
        return v
    NONE = Counter(); W = G['words']; EN = set()                          # EN: the words of the English sentence; him, her, it and you are four words there
    ENGLISH = {'him': 'him his', 'her': 'her', 'it-that-thing': 'it', 'them': 'them', 'us': 'us', 'me': 'me', 'you-to-you': 'you', 'you-to-you-polite': 'you', 'you-to-you-all': 'you', 'he': 'he', 'she': 'she', 'it': 'it', 'we': 'we us', 'they': 'they', 'you': 'you', 'you-polite': 'you', 'you-all': 'you'}
    def pick(names, votes): return max((W[x] for x in names), key=lambda e: (bool(EN & set(ENGLISH.get(rows[e][0], '').split())), votes[e]))
    def single(l, w, kinds, votes=NONE):
        """the entry of one plain word: the one that other languages have here, too, or the easiest"""
        c = [((k, e) in other[l], not votes[e], lv(e), abs(e), e) for k, e in index[l].get(w, ()) if k == (w,) and (k, e) not in weak[l] and ((rows[e][3] in kinds) if e >= 0 else 'v' in kinds)]
        return min(c)[-1] if c else None
    def chain(l, w, kinds):
        """zweihundertsechzehn -> zweihundert sechzehn, 四十二 -> 四十 二: the fewest parts that all have an entry, the longest first"""
        best = [[]] + [None] * len(w)
        for i in range(len(w)):
            for j in range(i + 1, len(w) + 1):
                if best[i] is not None and (best[j] is None or len(best[i]) < len(best[j])) and (e := single(l, {'ein': 'eins'}.get(w[i:j], w[i:j]) if l == 'de' else w[i:j], kinds + 'c' * (w[i:j] == 'und'))) is not None: best[j] = best[i] + [e]
        return best[-1] if best[-1] and len(best[-1]) > 1 else None
    WITH = {'mit', 'weg', 'zurück', 'weiter', 'hinein', 'hinaus', 'herein', 'heraus', 'hinauf', 'hinunter', 'herunter', 'vorbei', 'hinterher', 'her', 'hin', 'zusammen', 'dabei', 'nebeneinander'}          # the first parts of German verbs that keep their plain meaning
    WHOLE = {'mitteilen', 'zurückstellen', 'zusammensetzen', 'zusammentragen', 'herstellen', 'hinrichten', 'zusammenfassen', 'zusammenbrechen', 'weitergeben', 'hergeben', 'herrichten', 'mitbekommen', 'hinnehmen'}       # ... but not here
    def compound(l, t, votes):
        """a word without an entry that is made of words with one: Freitag+abend, vingt-cinq, 二十+五 -> their entries"""
        w = low(t.text)
        if l == 'zh': return chain(l, w, 'm') if all(c in DIGITS for c in w) else None
        if l in ('de', 'en') and (t.pos in 'ad?' or t.f.get('Degree')) and (m := re.fullmatch('(.{2,}?)(er|e?st)(e|en|er|es|em)?' if l == 'de' else '(.{2,}?)(er|est)', w)):            # größeres, billigere, harsher, fitter
            x = m[1]; c = [single(l, y, 'ad', votes) for y in ((x, x.translate(str.maketrans('äöü', 'aou'))) if l == 'de' else (x, x + 'e', x[:-1], x[:-1] + 'y'))]; c = [e for e in c if e is not None]
            if c: return c[:1]
        if l == 'es' and (m := re.fullmatch('veinti(.+)', w)): x = {'ún': 'uno', 'un': 'uno', 'una': 'uno'}.get(m[1]) or m[1].translate(str.maketrans('áéíóú', 'aeiou')); u = single(l, x, 'm'); return u is not None and [single(l, 'veinte', 'm'), u]
        if l == 'ru' and (m := re.fullmatch('по-(.+)', w)) and (e := single(l, m[1], 'nmatP', votes)) is not None: return [W['in-a-language-a-way'], e]                  # по-английски, по-твоему
        if '-' in w.strip('-') and l in ('fr', 'pt', 'de', 'ru'): c = [single(l, x, 'nmadrcP', votes) for x in w.strip('-').split('-')]; return c if None not in c else None
        if l != 'de': return None
        if (c := chain(l, w, 'm')): return c
        if (m := re.fullmatch('(.+?)s?te[nrsm]?', w)) and (c := chain(l, m[1], 'm') or [x for x in [single(l, m[1], 'm')] if x is not None]): return c                       # am neunzehnten
        pos = 'n' if t.pos == '?' and t.text[:1].isupper() else t.pos
        if pos not in 'nva' or pos in 'na' and re.search('end(e[nmrs]?)?$', w): return None
        found = []
        for word in {t.lem, w}:
            for i in range(3, len(word) - 2):
                a, b = word[:i], word[i:]; h = single(l, b, pos, votes); late = 0
                if h is None and pos == 'n' and b.endswith('n'): h = single(l, b, 'v', votes); late = 20           # das Suppekochen
                if h is None or a in ('her', 'hin') and re.match('unter|auf|ab|aus|ein|über|vor|an', b): continue                  # herunter + gehen, not her + untergehen
                if pos == 'v': e = single(l, a, 'dr', votes) if a in WITH and word not in WHOLE else None; e is not None and found.append((0, -len(b), e, h)); continue
                for cost, (cut, add) in enumerate((('', ''), ('s', ''), ('n', ''), ('', 'e'), ('es', ''), ('en', ''), ('er', ''), ('e', ''), ('', 'en'), ('', 'n'))):      # Geburtstag-s-kuchen, Küche-n-tisch, Schul(e)-jahr, Schlaf(en)-zimmer
                    if cut and not a.endswith(cut) or len(a) - len(cut) < 2: continue
                    e = single(l, a[:len(a) - len(cut)] + add, 'v' if add in ('en', 'n') else 'nam' + 'v' * (not cut and not add and a.endswith('en')), votes); e is not None and found.append((cost + late, -len(b), e, h))
        return list(min(found)[2:]) if found else None
    HANG = {'me': 'me', 'te': 'you-to-you', 'se': 'points-back-to-the-same-person', 'nos': 'us', 'os': 'you-to-you-all' , 'lo': 'it-that-thing him you-to-you-polite', 'la': 'it-that-thing her you-to-you-polite', 'le': 'him her you-to-you-polite', 'los': 'them', 'las': 'them', 'les': 'them you-to-you-all',
            'o': 'it-that-thing him you-to-you-polite', 'a': 'it-that-thing her you-to-you-polite', 'as': 'them', 'lhe': 'him her you-to-you-polite', 'lhes': 'them you-to-you-all', 'vos': 'you-to-you-all'}
    def hanging(l, t, votes):
        """the pronouns written onto a Spanish or Portuguese verb: darle -> dar + le"""
        w = low(t.text); m = re.fullmatch(r'(.{2,}?)((?:me|te|se|nos|os|lo|la|los|las|le|les){1,2})', w) if l == 'es' else re.fullmatch(r'(.+)-([ln]?(?:o|a|os|as)|me|te|se|nos|lhe|lhes|vos)', w); v = -1 - t.ref
        if not m or t.f.get('VerbForm') == 'Part' or re.search('[ai]d[oa]s$', w) or any(x[0] == v for x in FORMS[l].get(w, ())) or not any(x[0] == v and (l != 'es' or x[1] in ('inf', 'imp', 'part')) for x in FORMS[l].get(bare_verb(l, w), ())): return ()
        ps = re.findall('me|te|se|nos|os|los|las|les|lo|la|le', m[2]) if l == 'es' else ['nos'] if m[2] == 'nos' and not re.search('m$|ão$|õe$', m[1]) else [re.sub('^[ln](?=[oa])', '', m[2])]
        if m[2] == 'nos' and ps == ['os']: return [pick(('us', 'them'), votes)]                     # dizem-nos
        me = {'me': '1s', 'te': '2s', 'nos': '1p', 'os': '2p'}; here = t.f.get('Person', '') + {'Sing': 's', 'Plur': 'p'}.get(t.f.get('Number'), '')
        return [SELF if p in me and (l == 'es' or p != 'os') and (refl(l, verbs[l][v]['v']) or (here == me[p] if l == 'pt' else t.f.get('Mood') == 'Imp' and p in ('te', 'os'))) else pick((HANG[p] if l == 'es' or p != 'os' else 'them').split(), votes) for p in ps]
    MINE = {'fr': {"m'": '1s', 'me': '1s', "t'": '2s', 'te': '2s', 'toi': '2s', 'nous': '1p', 'vous': '2p'}, 'es': {'me': '1s', 'te': '2s', 'nos': '1p', 'os': '2p'}, 'pt': {'me': '1s', 'te': '2s', 'nos': '1p'}, 'de': {'mich': '1s', 'mir': '1s', 'dich': '2s', 'dir': '2s', 'uns': '1p', 'euch': '2p'}}
    OTHER = {'1s': ('me',), '2s': ('you-to-you',), '1p': ('us',), '2p': ('you-to-you-polite', 'you-to-you-all')}
    PRO = {'fr': {'je': '1s', "j'": '1s', 'tu': '2s', 'nous': '1p', 'vous': '2p', **dict.fromkeys(('il', 'elle', 'on', 'ils', 'elles', 'qui', 'ce', "c'", 'ça', 'cela'), '3')}}
    CLING = {'fr': set("ne n' y en le la les l' lui leur me m' te t' se s' nous vous".split()), 'es': set('no lo la los las le les se ya me te nos os'.split()), 'pt': set('não o a os as lhe se me te nos'.split()), 'de': set()}
    def oneself(l, toks, votes):
        """me, te, nous, mir: back to the subject (je me lève), or somebody else's (tu me vois) ?"""
        T = [t for t in toks if t.pos != '.']; by = {t.i: t for t in T}
        who = lambda t: t.f['Person'] + {'Sing': 's', 'Plur': 'p'}.get(t.f.get('Number'), '') if t.f.get('Person') and t.pos == 'v' and t.f.get('VerbForm') != 'Inf' else ''
        for i, t in enumerate(T):
            p = MINE[l].get(low(t.text))
            if not p or t.own or t.ref in SUBJECTS: continue
            if l == 'de':
                h = by.get(t.head); g = h; k = 0
                while g is not None and not who(g) and k < 4 and by.get(g.head) is not g: g = by.get(g.head); k += 1
                q = who(g) if g is not None else ''
                if not q: q = next((who(x) for x in T if who(x)), '')
            else:
                h = next((x for x in T[i + 1:i + 6] if x.pos == 'v'), None); back = [x for x in T[:i] if low(x.text) not in CLING[l] or x.ref in SUBJECTS]
                if l == 'fr':
                    q = PRO[l].get(low(back[-1].text), '') if back else ''
                    if not q and h is not None and (h.f.get('VerbForm') == 'Inf' or re.search('(er|ir|re|oir)$', low(h.text)) and not h.f.get('Person')): q = next((PRO[l][low(x.text)] for x in reversed(back) if low(x.text) in PRO[l]), '')
                    elif not q and h is not None: q = p if p[0] == '2' and (not back or T[i - 1].a > T[i - 1].b - 9 and low(T[i - 1].text) in ('ne', "n'") and (len(back) == 0 or back[-1].b < T[i - 1].a - 1)) else '3'           # ne t'inquiète pas
                else:
                    w = next((low(x.text) for x in T[i + 1:i + 5] if low(x.text) not in CLING[l]), '') if l == 'es' else ''; q = who(h) if h is not None else ''             # the Spanish ending says who: hubieras, levantamos, acompaño
                    q = '1p' if w.endswith('mos') else '2p' if re.search('[áéaeí]is$|ís$', w) else '2s' if w.endswith('s') and w != 'es' else '3p' if w.endswith('n') else '1s' if re.search('..o$', w) or w in ('he', 'soy', 'doy', 'voy', 'estoy', 'sé') else q
                    if h is not None and h.f.get('VerbForm') in ('Inf', 'Ger') and low(h.text) == w: q = ''
                    q = q or next((who(x) for x in reversed(T[:i]) if who(x)), '')
            own = h is not None and h.ref is not None and h.ref < 0 and refl(l, verbs[l][-1 - h.ref]['v'])
            if h is not None and t.ref is not None and t.ref == h.ref and not own: continue                   # s'il vous plaît
            if l in ('es', 'pt') and own and p == '1s' and q in ('', '3s') and re.search('(ía|aba|ra|se|ia|ava)$', low(h.text)): q = p   # me aburría: I or it, and the verb is reflexive
            t.ref = SELF if q == p or own and (not q or h.f.get('VerbForm') == 'Inf') else pick(OTHER[p], votes)
    GREET = {W[x] for x in 'hi hello good-morning good-afternoon good-evening good-night see-you-soon see-you-tomorrow bye goodbye welcome thanks thank-you-very-much please pleased-to-meet-you'.split()}
    YES = {W['yes'], W['no']}; CALL = GREET | {W[x] for x in 'hey oh oh-ah hmm haha well-so ok-all-right congratulations cheers bless-you help'.split()}
    def calls(l, t, toks, e):
        """Hola!, Привет!, Gut.: a call, not a noun or a verb ; but "dar las gracias", "谢谢你的帮助", "so good" """
        i = next(j for j, x in enumerate(toks) if x is t); stop = lambda x: not x or x[0].pos == '.'; first, last = stop(toks[max(0, i - 1):i]), stop(toks[i + 1:i + 2])
        if (last or l != 'zh' or t.text == '请') and (first or toks[i - 1].pos != 't' and (last or e in GREET)): t.pos = 'i'; t.f = {}
    def work(c, lo, hi):
        """sentences lo ... hi of a chunk ; runs in several processes side by side"""
        k_, tok_ = {l: [] for l in CORE}, {l: [] for l in CORE}; miss.update({l: Counter() for l in CORE}); total.clear(); hit.clear()
        for n in range(lo, hi):
            S = {l: src(l, text[c][l][n]) for l in CORE}; tk = {l: parts(l, tokens(l, S[l], nlp[l][S[l]])) if S[l] in nlp[l] else [] for l in CORE}
            M = {l: match(l, tk[l]) for l in CORE}; votes = Counter(e for l in CORE for e in {m[1] for m in M[l]})
            for l in CORE: M[l] = [m for m in M[l] if ((m[2], m[1]) not in weak[l] and not (m[1] in RARE and len(m[2]) == 1)) or votes[m[1]] > 2]; T = [t for t in tk[l] if t.pos != '.']; M[l] = [m for m in M[l] if m[1] not in RARE or timely(l, T, m[0], m[2], m[1])]
            EN.clear(); EN.update(low(t.text) for t in tk['en'])
            for l in CORE:
                best = {}; mine = {id(got[0]) for got, e, k in M[l] if (k, e) not in other[l] and votes[e] > 1}        # words that have an entry of their own
                for got, e, k in M[l]:
                    same = e >= 0 and rows[e][3] == got[0].pos or e < 0 and got[0].pos == 'v'; score = (round(votes[e] / (avail[e] + 1) + .12 * (len(got) - 1) + .15 * same + .3 * (e < 0 and l in ('es', 'pt') and bool(re.search('[aeiíêéô]rse$|ndose$|[ae]se$' if l == 'es' else '-se$|o-me$', low(got[0].text))) and refl(l, verbs[l][-1 - e]['v'])) - .25 * ((k, e) in other[l] and len(got) == 1 and id(got[0]) in mine), 1), sum(low(t.text) == w for t, w in zip(got, k)), votes[e], -lv(e))
                    for t in got:
                        if id(t) not in best or score > best[id(t)][0]: best[id(t)] = (score, e, got, (k, e) in other[l] and not akin(l, k, e))
                for w in {t.word for t in tk[l]} if l not in ('zh', 'ar') else ():             # an expression that covers both halves of a word (am = a day, s'il vous plaît) is their meaning
                    g = [t for t in tk[l] if t.word == w and t.pos != '.']; b = max((best[id(t)] for t in g if id(t) in best and best[id(t)][1] >= 0 and sum(u.word == w for u in best[id(t)][2]) > 1), key=lambda x: x[0], default=None) if len(g) > 1 else None
                    for u in b[2] if b else ():
                        if u.word == w: best[id(u)] = b
                prev = None
                for t in tk[l]:
                    if t.pos == '.' or not re.search(r'\w', t.text): continue
                    b = best.get(id(t))
                    if t.own and t.own[0] != '*' and not (b and len(b[2]) > 1 and b[1] >= 0): b = (0, pick(t.own.split(), votes), [t])
                    if l == 'zh' and t.text in MEASURE and counted(prev) and (not b or b[1] != COUNT and len(b[2]) == 1 and votes[b[1]] < 3): b = (0, COUNT, [t])
                    if t.pos == 'N' and (not b or (b[1] < 0 or rows[b[1]][3] != 'N') and votes[b[1]] < 4): prev = t; continue
                    if t.pos in 'N?' and b: k = 'v' if b[1] < 0 else rows[b[1]][3]; t.pos = k if k in 'nNadivmrcpPqtx' else 'i' if k == 'e' else t.pos
                    total[l] += 1
                    if l == 'de' and t.a and t.text in ('Sie', 'Ihnen') and S[l][t.a - 2] not in '.!?„' and POLITE is not None: b = (0, POLITE, [t])
                    if not b and l in ('en', 'ru', 'es', 'fr', 'de', 'pt') and (t.pos in 'v?' or t.pos in 'nat' and prev is not None and low(prev.text) in PERSON[l]) and (v := byform(l, low(t.text))) is not None: b = (0, -1 - v, [t]); t.lem = low(re.sub(r"^(se |s'|sich[³]? )", '', verbs[l][v]['v'].split('/')[0])); t.pos = 'v'
                    if not b and l != 'zh' and (v := spare(l, t, prev, votes)) is not None: b = (0, -1 - v, [t])
                    if not b and l != 'ar' and (made := compound(l, t, votes)): b = (0, made[-1], [t]); t.pre = made[:-1]
                    prev = t
                    if b and b[1] in CALL and len(b[2]) == 1 and t.pos in 'nNadvx?': calls(l, t, tk[l], b[1])
                    if b: t.ref = b[1]; t.more = hanging(l, t, votes) if l in ('es', 'pt') and t.ref < 0 else (); hit[l] += 1; t.like = "'" if b[3:] and b[3] and not (b[1] < 0 and l in INSIDE and -1 - b[1] in INSIDE[l].get(ab(t.text) if l == 'ar' else low(t.text), ())) else ''
                    else: miss[l][(t.lem, t.pos)] += 1
                syntax.roles(l, tk[l], S[l]); syntax.forms(l, tk[l])
                if l in MINE: oneself(l, tk[l], votes)
                for t in T if l in ('en', 'es', 'fr', 'de', 'pt') else ():             # j'ai vu, ich bin gegangen: helpers ; j'ai faim, ich bin da: full verbs
                    if t.ref in HAVE or t.ref in BE or t.ref in (HAD, WENT):
                        h = helper(l, t, T)
                        if h: t.ref = WENT if h == 'went' else HAD
                        elif not h and t.ref == HAD: t.ref = THERE if l == 'es' else next(iter(HAVE))
                        elif not h and t.ref == WENT: t.ref = THERE if l == 'es' else max(sorted(BE), key=lambda e: votes[e]) if t.lem in ('être', 'sein') else next(iter(HAVE))
                for j, t in enumerate(tk[l]):                            # a greeting, a thank-you, yes and no have no job in the sentence
                    if t.ref in GREET and not (l == 'zh' and t.pos == 'v') and (len(tk[l]) == 1 or t.pos == 'i' or any(x is not t and x.ref == t.ref for x in tk[l][max(0, j - 2):j + 3])) or t.ref in YES and t.role != 'N' and tk[l][j + 1:j + 2] and tk[l][j + 1].pos == '.': t.role = ''
                k_[l].append(write(l, S[l], tk[l], rows)); tok_[l].append(tk[l])
        return c, k_, tok_, {l: dict(x) for l, x in miss.items()}, dict(total), dict(hit)
    for c in ('names', 'dict'):
        for l in CORE: K[l][c] = [''] * len(text[c][l]); TOK[l][c] = [[] for _ in text[c][l]]
    for l in CORE:
        syntax.table(l)
        for c in CHUNKS[2:]: K[l][c] = []; TOK[l][c] = []
    jobs = [(c, a, min(a + 120, len(text[c]['en']))) for c in CHUNKS[2:] for a in range(0, len(text[c]['en']), 120)]; sums = {l: Counter() for l in CORE}; T, H = Counter(), Counter()
    for c, k_, tok_, m, t, h in side_by_side(work, jobs):
        T.update(t); H.update(h)
        for l in CORE: K[l][c] += k_[l]; TOK[l][c] += tok_[l]; sums[l].update(m[l])
    miss, total, hit = sums, T, H
    (CACHE / 'missing.txt').write_text('\n'.join(f'{l}: ' + ', '.join(f'{w}/{p} {n}' for (w, p), n in miss[l].most_common()) for l in CORE), 'utf-8')
    print('  words with a dictionary entry: ' + '  '.join(f'{l} {hit[l] * 100 // max(1, total[l])}% of {total[l]}' for l in CORE))

def write(l, s, toks, rows):
    out = [[] for _ in split(l, s)]; rows_pos = lambda e: 'v' if e < 0 else rows[e][3]
    for t in toks:
        if t.pos == '.': continue
        out[t.word] += [f"-{rows_pos(e)}{'=' + B36(-1 - e) if e < 0 else B36(e)}" for e in t.pre]
        out[t.word].append(f"{t.role or '-'}{t.pos}{'' if t.ref is None else '=' + B36(-1 - t.ref) if t.ref < 0 else B36(t.ref)}{t.like if t.form[-1:] not in ('+', '*') else ''}{'~' + t.form if t.form else ''}{'^' + t.cause if t.cause else ''}")
        out[t.word] += [f'-P{B36(e)}' for e in t.more]
    return ' '.join('+'.join(x) or '.' for x in out)
