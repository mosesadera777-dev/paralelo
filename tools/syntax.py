"""The job of every word in its sentence, its form, and what causes that form. Used by gloss.py.

role:  S who/what does it   V verb   O whom/what   C what it is or is like   A when, where, how   L linking word   N not   Q question word   X helper word
form:  verbs   tense.person (ids of the verb engines), or inf, part
       others  case + gender + number, "-" where the language has none: afs = accusative feminine singular, -mp = masculine plural ; "+" more, "*" most
cause: p<word> after this preposition   v<word> this verb asks for it   o object   s subject   g<word> belongs to that word   n<word> after this number
       a<word> goes with that word      x there is none / not          c<word> person of the verb comes from that word
"""
import json, re
from pathlib import Path
CACHE = Path(__file__).resolve().parent / '.cache'
MAP = {}                                                                 # relation -> role, one table for the four label sets in use
for role, names in {'S': 'nsubj nsubjpass nsubj:pass csubj csubjpass sb sbp expl expl:subj ep', 'O': 'obj dobj oa oa2 iobj dative da og obl:arg', 'C': 'attr acomp oprd pd',
                    'A': 'prep advmod npadvmod agent mo obl obl:mod obl:agent op cvc ag:x nmod:prep nmod:tmod advmod:loc advmod:rcomp nmod:topic nmod:range pg cc:x ams mnr:x sbp obl:tmod advcl:loc',
                    'V': 'aux auxpass cop prt svp aux:tense aux:pass aux:modal expl:pv expl:comp expl:pass expl:impers aux:caus compound:vc compound:prt pm auxpass', 'N': 'neg ng', 'L': 'cc mark cp cd cm ju preconj',
                    'X': 'discourse aux:asp aux:ba aux:prtmod mark:clf punct dm'}.items():
    for n in names.split(): MAP[n] = role
CLAUSE = set('root ccomp xcomp advcl relcl acl acl:relcl conj cj oc rc re parataxis par csubj sb pcomp dep pd mo sbp cc app advcl:loc'.split())
WHO = {('1', 's'): '1s', ('2', 's'): '2s', ('3', 's'): '3', ('1', 'p'): '1p', ('2', 'p'): '2p', ('3', 'p'): '3p'}
QW = {'en': 'who whom whose what which where when why how', 'ru': 'кто что какой где куда откуда когда почему зачем как сколько чей', 'es': 'quién qué cuál dónde adónde cuándo cómo cuánto', 'fr': "qui que quoi quel où quand pourquoi comment combien lequel qu' quelle quels quelles", 'de': 'wer was welcher wo wohin woher wann warum wie wieso wessen wen wem welche', 'pt': 'quem que qual onde aonde quando como quanto', 'zh': '谁 什么 哪 哪个 哪里 哪儿 什么时候 为什么 怎么 怎么样 多少 几 几点 多久 哪些', 'ar': 'من ما ماذا أين متى لماذا كيف كم أي هل'}
QW = {l: set(x.split()) for l, x in QW.items()}
TIME = {'es': 'mañana tarde noche día semana mes año lunes martes miércoles jueves viernes sábado domingo hora vez fin', 'fr': 'matin soir midi après-midi nuit jour semaine mois an année lundi mardi mercredi jeudi vendredi samedi dimanche heure fois week-end fin',
        'pt': 'manhã tarde noite dia semana mês ano segunda terça quarta quinta sexta sábado domingo hora vez fim', 'de': 'morgen abend nacht tag woche monat jahr montag dienstag mittwoch donnerstag freitag samstag sonntag stunde mal wochenende',
        'en': 'morning evening afternoon night day week month year monday tuesday wednesday thursday friday saturday sunday hour time weekend', 'ru': 'утро вечер ночь день неделя месяц год час раз минута'}
TIME = {l: set(x.split()) for l, x in TIME.items()}
_table = {}
def table(l):
    if l not in _table: p = CACHE / f'forms.{l}.json'; _table[l] = json.loads(p.read_text('utf-8')) if p.exists() else {}
    return _table[l]
low = lambda s: s.lower().replace('’', "'").replace('\u0301', '')

def roles(l, toks, s):
    """relation of the word, or of the word it belongs to, up to the verb of its clause"""
    if l == 'ar': return ar_roles(toks)
    if l == 'zh': return zh_roles(toks)
    T = [t for t in toks]; by = {}
    for t in T: by.setdefault(getattr(t, 'n', None), t)
    base = {id(t): t for t in T}; orig = [t for t in T]
    head = lambda t: HEAD.get(id(t))
    HEAD = heads(l, toks)
    question = '?' in s or '？' in s
    def verbal(t): return t.pos == 'v' or t.dep == 'root'
    def role(t, depth=0):
        d, h = t.dep, head(t)
        if t.pos == '.' or t.pos == 'i': return ''
        kid = [x for x in T if x is not t and HEAD.get(id(x)) is t and (x.dep in ('case', 'mark') or x.pos == 'r')]
        if d in ('nmod', 'appos', 'dep', 'xcomp', 'flat', 'fixed') and t.pos in 'nN' and not kid and t.lem in TIME[l]: return 'A'
        if t.lem in QW[l] and question and (t.f.get('PronType') != 'Rel') and t.pos in 'pdtqcx?a' and d not in ('mark', 'cp'): return 'Q'
        if d in ('neg', 'ng') or low(t.text) in ('не', 'ne', "n'", 'not', "n't", 'nicht', '不', '没', '别') or l == 'fr' and low(t.text) == 'pas' or l in ('es', 'pt') and low(t.text) in ('no', 'não') and h is not t and d == 'advmod': return 'N'
        if d in ('cc', 'mark', 'cp', 'cd', 'cm', 'ju', 'preconj') and t.pos in 'cxdr?' and low(t.text) not in ('zu', 'to', 'à', 'de', 'a'): return 'L'
        if d == 'mark' and t.pos in 'rx': return 'V' if low(t.text) in ('zu', 'to') else role(h, depth + 1) if h is not None and depth < 9 else 'L'
        if t.pos == 'v' and (d in CLAUSE or MAP.get(d) == 'V'): return 'V'
        if h is None or h is t or d == 'root':                                     # no verb: На курсы? In the morning. (but: Du pain, s'il vous plaît.)
            return 'V' if t.pos == 'v' else 'A' if t.pos == 'r' or any(x.dep == 'case' and low(x.text) not in ('de', 'du', 'des', "d'", 'del', 'do', 'da', 'dos', 'das') for x in kid) else 'C'
        if d in ('conj', 'cj', 'cd', 'appos', 'app') and depth < 9:
            while h.dep in ('cd', 'cj') and head(h) is not None and head(h) is not h: h = head(h)     # Hemd und Hose: both belong to the verb
            return role(h, depth + 1) if t.pos != 'v' and h.pos != 'v' or t.pos == '?' else 'V' if t.pos == 'v' else 'O' if t.pos in 'nNp' else 'A'
        if d == 'case' and l == 'zh' and low(t.text) in ('的', '之'): return 'X'
        if MAP.get(d) in ('S', 'O', 'C', 'A', 'V', 'X') and (verbal(h) or MAP.get(d) in 'SVX' or h.dep in CLAUSE and h.pos in 'nNapmd'):
            r = MAP[d]
            if r == 'O' and l == 'de' and h.lem in ('heißen', 'sein', 'bleiben', 'werden'): r = 'C'
            if r == 'O' and l == 'fr' and d == 'obl:arg' and t.pos in 'nN' and any(HEAD.get(id(x)) is t and x.dep == 'case' and x.lem in ('en', 'dans', 'chez', 'sur', 'sous', 'avec') for x in T): r = 'A'
            return r
        if h.pos == 'v' and t.pos in 'nNpP' and d in ('nmod', 'xcomp', 'dep', 'ccomp', 'fixed', 'flat', 'appos', 'punct', 'compound', 'advcl', 'acl', 'amod'):
            return 'O' if not kid or l == 'fr' and all(low(x.text) in ('de', "d'", 'du', 'des') for x in kid) else 'A'
        if d == 'mnr' or d in ('acl', 'relcl', 'rc') and t.pos != 'v': return role(h, depth + 1) if depth < 9 else 'A'
        if h.pos == 'i' and any(x.dep == 'case' for x in kid): return 'A'               # Merci pour le conseil !
        return role(h, depth + 1) if depth < 9 else ''
    for t in T: t.role = role(t)
def heads(l, toks):
    """token -> its head token (heads are numbers in the analyser's own count)"""
    n = {}
    for t in toks: n.setdefault(t.i, t)
    return {id(t): n.get(t.head) for t in toks}

CASE = {'Nom': 'n', 'Gen': 'g', 'Dat': 'd', 'Acc': 'a', 'Ins': 'i', 'Loc': 'l', 'Par': 'g', 'Voc': 'n'}
GEN = {'Masc': 'm', 'Fem': 'f', 'Neut': 'n'}
def nominal(l, t):
    f = t.f; c = CASE.get(f.get('Case', ''), '-') if l in ('ru', 'de') else '-'; g = GEN.get(f.get('Gender', ''), '-'); n = {'Sing': 's', 'Plur': 'p'}.get(f.get('Number', ''), '-')
    if l == 'ru' and n == 'p' and t.pos in 'atp': g = '-'
    d = {'Cmp': '+', 'Sup': '*'}.get(f.get('Degree', ''), ''); x = c + g + n
    return ('' if x == '---' else x) + d
DE_ART = {'der': 'nms dfs gfs g-p', 'die': 'nfs afs n-p a-p', 'das': 'nns ans', 'den': 'ams d-p', 'dem': 'dms dns', 'des': 'gms gns', 'ein': 'nms nns ans', 'eine': 'nfs afs', 'einen': 'ams', 'einem': 'dms dns', 'einer': 'dfs gfs', 'eines': 'gms gns'}
for w in 'mein dein sein ihr unser euer kein'.split():
    st = 'eur' if w == 'euer' else w
    DE_ART.update({w: 'nms nns ans', st + 'e': 'nfs afs n-p a-p', st + 'en': 'ams d-p', st + 'em': 'dms dns', st + 'er': 'dfs gfs g-p', st + 'es': 'gms gns'})
for w in 'dies jed welch manch solch jen'.split(): DE_ART.update({w + 'er': 'nms dfs gfs g-p', w + 'e': 'nfs afs n-p a-p', w + 'es': 'nns ans gms gns', w + 'en': 'ams d-p', w + 'em': 'dms dns'})
DE_PREP = {**dict.fromkeys('mit nach bei seit von zu aus gegenüber außer'.split(), 'd'), **dict.fromkeys('für um durch gegen ohne bis entlang'.split(), 'a'), **dict.fromkeys('wegen trotz während statt anstatt innerhalb außerhalb'.split(), 'g'), **dict.fromkeys('in an auf über unter vor hinter neben zwischen'.split(), 'da')}
def verb_form(l, group, main, who):
    """the words of a verb group -> (tense, person) from the engine's own tables"""
    w = []
    for t in group: w += re.sub(r"(^|\s)(j|m|t|s|l|d|n|qu)'", r"\1\2' ", low(t.text)).split()
    T = table(l)
    for words in (w, [low(main.text)]):
        c = [x.split(' ') for x in T.get(' '.join(sorted(words)), [])]; c = [x for x in c if len(x) == 3 or len(x) == 2]
        c = [x + [''] * (3 - len(x)) for x in c if main.ref is not None and x[0] == str(-1 - main.ref) or main.ref is None and x[0] == '=' + main.lem]
        if c: return c
    return []

def forms(l, toks):
    if l == 'ar': return ar_forms(toks)
    if l == 'zh': return
    HEAD = heads(l, toks); kids = {}
    for t in toks:
        h = HEAD.get(id(t))
        if h is not None and h is not t: kids.setdefault(id(h), []).append(t)
    K = lambda t: kids.get(id(t), [])
    def prep(t):
        """the preposition in front of a noun group"""
        h = HEAD.get(id(t))
        if l in ('en', 'de') and h is not None and h.pos == 'r' and t.dep in ('pobj', 'nk'): return h
        return next((x for x in K(t) if x.dep == 'case' and x.pos == 'r' and x.a <= t.a), None)
    for t in toks:
        h = HEAD.get(id(t))
        if t.f.get('svp'): t.form = 'svp'; t.cause = f'v{h.word}' if h is not None else ''; continue
        if t.pos == 'v':
            if l == 'en' and low(t.text) == 'to': continue
            fin = t.f.get('VerbForm') in (None, 'Fin') or 'Person' in t.f
            aux = [x for x in K(t) if x.dep in ('aux', 'auxpass', 'aux:tense', 'aux:pass', 'svp', 'prt', 'expl:pv', 'expl:comp', 'compound:prt') and x.pos in 'vrpxd'] if l != 'de' else [x for x in K(t) if x.dep == 'svp']
            if l == 'de' and h is not None and t.dep == 'oc' and h.pos == 'v': aux.append(h)
            if l == 'en': aux = [x for x in aux if x.lem not in ('to', 'do')]
            group = sorted([t, *aux], key=lambda x: x.a); c = verb_form(l, group, t, '')
            subj = next((x for x in K(t) + (K(h) if h is not None and l == 'de' and t.dep == 'oc' else []) if x.dep in ('nsubj', 'sb', 'nsubj:pass', 'nsubjpass')), None); a = next((x for x in [t, *aux] if x.f.get('Person')), t)
            p = WHO.get((a.f.get('Person', ''), {'Sing': 's', 'Plur': 'p'}.get(a.f.get('Number', ''), '')), ''); ten = a.f.get('Tense', ''); mood = a.f.get('Mood', '')
            if l == 'en' and subj is not None: p = {'i': '1s', 'you': '2', 'he': '3', 'she': '3', 'it': '3', 'we': '1p', 'they': '3p'}.get(low(subj.text), '3p' if subj.f.get('Number') == 'Plur' or any(x.dep == 'conj' for x in K(subj)) else '3')
            def fit(x):
                _, k, w = x; n = 0
                if p: n += 3 * (w[:len(p)] == p or w[:2] == p)
                if k in ('inf', 'part'): n -= 0 if t.f.get('VerbForm') in ('Inf', 'Part', 'Ger', 'Conv') and len(group) == 1 else 4
                if mood == 'Sub': n += 3 * k.startswith(('sub', 'k1', 'k2'))
                elif mood == 'Imp': n += 3 * k.startswith('imp')
                elif mood == 'Cnd': n += 3 * k.startswith('cond')
                else: n -= 2 * k.startswith(('sub', 'k1', 'imp', 'k2'))
                n += {'Pres': 2 * (k in ('pres', 'perf', 'pc', 'prog', 'perfc', 'ppc')), 'Past': 2 * (k in ('past', 'pasti', 'pastp', 'pret', 'prt', 'impf', 'simp', 'plup', 'pprog', 'plupc')), 'Imp': 2 * (k in ('impf', 'pprog', 'plup')), 'Fut': 2 * (k in ('fut', 'futi', 'futp'))}.get(ten, 0)
                return n
            if c:
                b = max(c, key=fit); t.form = b[1] + ('.' + b[2] if b[2] and b[1] not in ('part', 'inf') else '')
                if fit(b) < 0 and b[1] not in ('inf', 'part'): t.form = ''
            vf = t.f.get('VerbForm', ''); pas = next((x for x in aux if x.dep in ('auxpass', 'aux:pass') or l == 'de' and x is h and x.lem == 'werden'), None) if vf == 'Part' else None
            if pas is not None: t.form = 'pass' + ('.' + p if p else '')                      # was built, wurde gebaut, fue construido
            elif l == 'de' and vf in ('Part', 'Inf') and t.form.split('.')[0] in ('pres', 'prt', 'imp', 'k1') and len(group) > 1: t.form = vf.lower()
            if not t.form: t.form = {'Inf': 'inf', 'Part': 'part', 'Ger': 'ger', 'Conv': 'ger'}.get(t.f.get('VerbForm', ''), '')
            if subj is not None and t.form and '.' in t.form: t.cause = f'c{subj.word}'
            for x in aux:
                if not x.form: x.form = 'aux'; x.cause = f'v{t.word}'
            continue
        if t.pos not in 'nNatpm': continue
        x = nominal(l, t)
        if l == 'de' and x and x[0] != '-' and t.pos in 'nNa':         # the article or the preposition must agree with the analyser
            det = next((d for d in K(t) + (K(h) if h is not None and t.pos == 'a' else []) if low(d.text) in DE_ART and d.a < t.a), None); q = prep(t)
            if det is not None and not any(y[0] == x[0] for y in DE_ART[low(det.text)].split()):
                ok = [y for y in DE_ART[low(det.text)].split() if y[1] in (x[1], '-') and (q is None or y[0] in DE_PREP.get(q.lem, 'nadg'))]; x = (ok[0][0] if len(ok) == 1 else '-') + x[1:]
            elif det is None and q is not None and q.lem in DE_PREP and x[0] not in DE_PREP[q.lem]: x = (DE_PREP[q.lem] if len(DE_PREP[q.lem]) == 1 else '-') + x[1:]
        if l == 'de' and x[:1] == 'n' and h is not None and h.lem == 'geben' and low(t.text) != 'es' and any(low(z.text) == 'es' for z in K(h)): x = 'a' + x[1:]; t.role = 'O'     # es gibt + accusative
        if l == 'en': x = '--p' if t.f.get('Number') == 'Plur' and t.pos in 'n' else {'Cmp': '+', 'Sup': '*'}.get(t.f.get('Degree', ''), '')
        t.form = '' if x.replace('-', '') == '' else x
        c = t.form[:1]; q = prep(t)
        if t.pos in 'at' and t.dep in ('amod', 'det', 'nk', 'poss', 'nummod') and h is not None and h.pos in 'nNp': t.cause = f'a{h.word}'
        elif l in ('es', 'fr', 'pt') and t.pos == 'a' and (y := next((z for z in K(t) if z.dep in ('nsubj', 'nsubj:pass')), None)) is not None: t.cause = f'a{y.word}'
        elif l in ('ru', 'de') and c in 'gdail' and c:
            num = next((z for z in K(t) if z.dep in ('nummod:gov', 'nummod') and l == 'ru'), None)
            neg = l == 'ru' and c == 'g' and h is not None and (h.lem in ('нет',) or any(z.lem == 'не' for z in K(h)))
            if q is not None: t.cause = f'p{q.word}'
            elif num is not None and c == 'g': t.cause = f'n{num.word}'
            elif neg: t.cause = 'x'
            elif t.dep in ('nmod', 'ag') and h is not None and c == 'g': t.cause = f'g{h.word}'
            elif c == 'a' and t.role in 'OA': t.cause = 'o' if t.role == 'O' else ''
            elif c in 'dgi' and h is not None and h.pos in 'va' and t.role in 'OSA': t.cause = f'v{h.word}'
        elif l in ('ru', 'de') and c == 'n' and t.role == 'S': t.cause = 's'

# ---------- Chinese: the order of the words says who does what ----------
ZTIME = re.compile('^(今天|明天|昨天|后天|前天|现在|以前|以后|然后|早上|上午|中午|下午|晚上|夜里|今晚|昨晚|今年|明年|去年|每天|每年|每周|星期.|周末|周.|.*点半?|半|刻|分|平时|有时候?|小时候|当时|从前|将来|后来|最近|同时|.月|.*号|后|前|之前|之后|时候|天|年|月)$')
ZPREP = set('在 从 跟 和 与 给 对 把 被 用 到 比 往 向 为 为了 按 离 由 沿着 关于 除了 根据 随着 通过 当 以 于 自'.split()); ZLOC = set('里 上 下 后 前 旁边 中 外 边 里面 外面 上面 下面 后面 前面 对面 中间 左边 右边 附近 旁 之间 内 时 的时候 以后 以前 之后 之前 间'.split())
ZASP = set('了 过 着 吗 呢 吧 啊 的 地 得 呀 嘛 啦 哦'.split()); ZNEG = set('不 没 没有 别 不要 不用 无 未 甭 从不 从来不'.split()); ZLINK = set('和 但是 但 可是 因为 所以 如果 虽然 不过 而且 或者 还是 就 要是 然而 因此 于是 即使 只要 只有 除非 而 并且 或 以及 尽管 既然 无论 不管 那么 也 都 却 才'.split())
def zh_roles(toks):
    clause = []; clauses = [clause]
    for t in toks:
        if t.pos == '.' or not re.search(r'\w', t.text): clause = []; clauses.append(clause); t.role = ''
        else: clause.append(t)
    for C in clauses:
        n = len(C); seen = ''; i = 0                                       # seen: '' before the subject, S, V after the verb
        verb = lambda t: t.pos == 'v' or t.ref is not None and t.ref < 0
        head = [None] * n                                                # words before 的 + noun belong to that noun
        while i < n:
            t = C[i]; x = t.text; nx = C[i + 1].text if i + 1 < n else ''
            if t.pos == 'i': t.role = ''; i += 1; continue
            if t.lem in QW['zh'] or x in QW['zh']: r = 'Q'; seen = seen or 'S'
            elif x in ZNEG and (x not in ('没有',) or i + 1 < n and verb(C[i + 1])): r = 'N'
            elif x in ('吗', '呢', '吧', '啊', '呀', '嘛', '啦'): r = 'X'
            elif x in ZASP and x not in ('的', '地', '得'): r = 'X'
            elif x in ('的', '地', '得'): r = 'X' if x != '得' else 'X'
            elif x in ('和', '跟', '与') and i and C[i - 1].pos in 'nNpP' and seen in ('', 'S', 'V') and (seen != '' or not any(verb(c) for c in C[i + 1:i + 2])) and x != '跟': r = 'L'
            elif x in ZPREP and not (x in ('到', '在', '用', '给', '对', '比') and (i + 1 >= n or x in ('到', '在', '给', '用') and not any(verb(c) or c.pos == 'a' for c in C[i + 1:]) and seen != 'V' and x not in ('从',))):
                j = i + 1; t.role = 'O' if x == '把' else 'A'                 # preposition + its noun (+ 里 / 上 ...)
                while j < n and not verb(C[j]) and C[j].text not in ZNEG and C[j].pos not in 'd' and not (C[j].text in ZPREP and j > i + 1): C[j].role = 'O' if x == '把' and C[j].text != '的' else 'A' if C[j].text != '的' else 'X'; j += 1; 
                i = j; continue
            elif x in ZLINK and t.pos in 'cxd' and x not in ('也', '都', '就', '才', '却', '还是'): r = 'L'
            elif ZTIME.match(x) and not (seen == 'V' and t.pos == 'n' and x in ('天', '年', '月') and False): r = 'A'
            elif verb(t): r = 'V'; seen = 'V'; last = x
            elif t.pos == 'a' and (i + 1 >= n or C[i + 1].text in ('吗', '呢', '吧', '了', '啊', '的') and i + 2 >= n) : r = 'C'; seen = 'V'; last = ''
            elif t.pos == 'd': r = 'A' if seen != 'V' or x not in ('起来', '下来', '出来', '出去', '进来') else 'V'
            elif x in ZLOC: r = C[i - 1].role if i and C[i - 1].role in 'AOS' else 'A'
            elif seen == 'V': r = 'C' if last in ('是', '叫', '像', '成为', '当', '做为') else 'O'
            else: r = 'S'; seen = 'S'
            t.role = r; i += 1
        for i, t in enumerate(C):                                          # 我 的 书: everything up to the noun has the job of the noun
            if t.text == '的' and i and i + 1 < n and C[i + 1].role in ('S', 'O', 'C', 'A'):
                r = C[i + 1].role; j = i - 1
                while j >= 0 and C[j].role in ('S', 'O', 'C', 'A') and not (C[j].role == 'A' and C[j].pos == 'd' and r in 'SO' and False) and not (C[j].role == 'A' and ZTIME.match(C[j].text)): C[j].role = r; j -= 1
        if n and not any(c.role in 'VC' for c in C) and any(c.role == 'S' for c in C) and n < 4: 
            for c in C: c.role = 'C' if c.role == 'S' else c.role

# ---------- Arabic: no tree, only word classes, so plain rules ----------
def ar_roles(toks):
    seen_verb = seen_subj = False; group = ''; prev = None
    for t in toks:
        if t.pos == '.':
            if t.text in '.!؟?؛:': seen_verb = seen_subj = False; group = ''
            else: group = ''
            prev = None; continue
        x = t.lem or t.text
        if t.pos == 'i': t.role = ''; continue
        if t.pos == 'q': t.role = 'Q'; group = ''
        elif x in ('لا', 'لم', 'لن', 'ليس', 'ما') and t.pos in 'xv': t.role = 'N'; group = ''
        elif t.pos == 'c' or t.pos == 'x' and x in ('إن', 'أن', 'لأن', 'لكن'): t.role = 'L'; group = ''
        elif t.pos == 'v': t.role = 'V'; seen_verb = True; seen_subj = False; group = 'V'
        elif t.pos == 'x': t.role = 'V' if x in ('قد', 'لقد', 'سوف', 'س') else 'X'
        elif t.pos == 'r': t.role = group = 'A'
        elif t.pos == 'd': t.role = 'A'; group = 'A'
        elif t.pos == 'P': t.role = prev.role if prev is not None and prev.pos != 'v' else 'O'
        elif t.pos == 't' and group and t.word == (prev.word if prev is not None else -1): t.role = group
        elif t.pos in 'nNaptm?':
            if group == 'A' and (prev is None or prev.pos in 'rtnNam'): t.role = 'A'
            elif group in 'SOC' and group and t.pos in 'at': t.role = group
            elif group in 'SOC' and group and prev is not None and prev.pos in 'nt' and prev.f.get('stt') == 'c': t.role = group
            elif t.f.get('cas') == 'a' and t.f.get('stt') == 'i' and not seen_verb and t.text.endswith('ًا'): t.role = group = 'A'
            elif not seen_subj and (not seen_verb or t.f.get('cas') != 'a' or t.pos == 'p'): t.role = group = 'S'; seen_subj = True
            elif seen_verb: t.role = group = 'O'
            else: t.role = group = 'C'
        prev = t
def ar_forms(toks):
    prev = None
    for i, t in enumerate(toks):
        f = t.f
        if t.pos == 'v' and f.get('asp') in ('p', 'i', 'c'):
            who = f.get('per', '3') + {'s': {'m': 's', 'f': 'f'}, 'd': {'m': 'd', 'f': 'd'}, 'p': {'m': 'p', 'f': 'fp'}}.get(f.get('num', 's'), {}).get(f.get('gen', 'm'), 's')
            who = {'1f': '1s', '1fp': '1p', '1d': '1p', '3s': '3m', '3d': '3md'}.get(who, who); pre = prev.text if prev is not None else ''
            k = {'p': 'past', 'i': 'pres', 'c': 'imp'}[f['asp']]; k = 'fut' if k == 'pres' and pre in ('س', 'سوف') else 'juss' if k == 'pres' and pre == 'لم' else 'subj' if k == 'pres' and pre in ('أن', 'لن', 'كي', 'لكي') else k
            if f.get('vox') == 'p': k = 'passp' if k == 'past' else 'pass'
            t.form = f'{k}.{who}'
        elif t.pos in 'nNam' and f.get('gen'):
            t.form = f"{'+' if t.f.get('pos') == 'adj_comp' else ''}-{f['gen']}{f.get('num', 's')}"
            if t.pos == 'a' and prev is not None: n = next((x for x in reversed(toks[:i]) if x.pos in 'nN'), None); t.cause = f'a{n.word}' if n is not None and n.f.get('gen') == f['gen'] else ''
        if t.pos not in '.tP' or t.pos == 't' and t.alt: prev = t
        elif t.pos == 'v' or t.text == 'س': prev = t
