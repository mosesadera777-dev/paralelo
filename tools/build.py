#!/usr/bin/env python3
"""Turns content/*.txt into the data/*.json files the app loads, and checks them on the way.

    python3 tools/build.py            build and check
    python3 tools/build.py --sheet sw Kiswahili   make a worksheet for a new language (content/add/sw.txt)

Needs: pip install pypinyin jieba silero-stress ; apt install espeak-ng
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'content', ROOT / 'data'
CORE = 'en ru es fr de zh ar pt'.split()
META = {  # native name, direction, speech tag, espeak voice (None = pronunciation comes from elsewhere)
    'en': ('English', 'ltr', 'en-US', 'en-us'), 'ru': ('Русский', 'ltr', 'ru-RU', None),
    'es': ('Español', 'ltr', 'es-ES', 'es'), 'fr': ('Français', 'ltr', 'fr-FR', 'fr'),
    'de': ('Deutsch', 'ltr', 'de-DE', 'de'), 'zh': ('中文', 'ltr', 'zh-CN', None),
    'ar': ('العربية', 'rtl', 'ar-SA', None), 'pt': ('Português', 'ltr', 'pt-BR', 'pt-br')}
problems = []
def bad(*a): problems.append(' '.join(map(str, a)))
def lines(name):
    p = SRC / name
    return [l.rstrip('\n') for l in open(p, encoding='utf-8') if l.strip() and not l.startswith('#')] if p.exists() else []

# ---------- 1. read the sources ----------
text = {l: [] for l in CORE}   # text[lang][i] is the same sentence in every language
roman = []                     # Arabic romanisation, by the same number
def add(cols, where, ar_roman=''):
    if len(cols) != 8: bad(where, 'has', len(cols), 'columns'); cols = (cols + [''] * 8)[:8]
    for l, c in zip(CORE, cols):
        if not c.strip(): bad(where, 'is empty in', l)
        text[l].append(c.strip())
    roman.append(ar_roman.strip()); return len(roman) - 1

stories, cur = {}, None
block = None
for l in lines('stories.txt'):
    if l.startswith('@ '):
        _, lvl, sid = l.split(); cur = stories[sid] = {'level': lvl, 's': []}; block = None
    elif l.startswith('t | '): cur['title'] = [c.strip() for c in l[4:].split(' | ')]
    elif l == '>': block = []; cur['s'].append(block)
    else: block.append(l)

course = []
for l in lines('lessons.txt'):
    if l.startswith('@ '):
        _, lvl, kind, lid = l.split()
        les = {'id': lid, 'level': lvl, 'kind': kind, 'items': []}; course.append(les)
        if kind == 'story':
            s = stories[lid]; les['t'] = add(s['title'], lid)
            for n, b in enumerate(s['s']):
                want = 9 if lvl in ('A1', 'A2') else 8
                if len(b) != want: bad(lid, 'sentence', n + 1, 'has', len(b), 'lines')
                les['items'].append(['s', add(b[:8], f'{lid} {n+1}', b[8] if len(b) > 8 else '')])
                ids = [set(re.findall(r'\d+', x)) for x in b[:8]]
                for lang, x in zip(CORE, ids):
                    # a link may be missing where a language has no such word (Russian has no "is"), never be extra
                    if x - set.union(*[y for y in ids if y is not x]): bad(lid, n + 1, lang, 'unknown link', x)
        continue
    head, _, rest = l.partition(' ')
    ar = ''
    if '||' in rest: rest, ar = rest.split('||')
    if head == 't': les['t'] = add([c.strip() for c in rest[2:].split(' | ')], les['id'] + ' title')
    elif head in 'rd': who, rest = rest.split(' ', 1); rest = rest.lstrip('| '); les['items'].append([head, add([c.strip() for c in rest.split(' | ')], l[:40], ar), who])
    elif head == 'v': verb, tense, rest = rest.split(' ', 2); les['items'].append(['v', add([c.strip() for c in rest[2:].split(' | ')], l[:40], ar), verb, tense])
    else: les['items'].append([head, add([c.strip() for c in rest.split(' | ')], l[:40], ar)])
    if les['level'] in ('A1', 'A2') and head in 'wsdxv' and not ar.strip(): bad(l[:50], 'has no Arabic romanisation')

ui = {l: {} for l in CORE}
for l in lines('ui.txt'):
    k, v = l.split(' = ', 1); v = v.split(' | ')
    if len(v) != 8: bad('ui', k, len(v))
    for lang, x in zip(CORE, v): ui[lang][k] = x.strip()

notes = {l: {} for l in CORE}    # notes[known][lesson][target]
lines_ = lines('notes.txt')
for h, body in zip(lines_[::2], lines_[1::2]):
    _, lid, target = h.split()
    for lang, x in zip(CORE, body.split(' | ')):
        if x.strip() != '-': notes[lang].setdefault(lid, {})[target] = x.strip()

script = {l.split(' = ')[0]: [x.rsplit(':', 1) for x in l.split(' = ')[1].split()] for l in lines('script.txt')}

def verb_row(v, n, lang, vid):
    inf, *tenses = [x.strip() for x in v.split(' ; ')]; t = []
    for forms in tenses:
        f = [x.strip() for x in forms.split(',')]
        if len(f) == 1: f = f * n
        elif lang == 'ru' and len(f) == 3: f = [f'{f[0]} / {f[1]}'] * 3 + [f[2]] * 3
        if len(f) != n: bad('verb', lang, vid, 'has', len(f), 'forms, needs', n)
        t.append(f)
    if len(t) != 3: bad('verb', lang, vid, 'tenses', len(t))
    return [inf, *t]
verbs, verb_src = {l: {} for l in CORE}, {}
for l in lines('verbs.txt') + lines('verbs.auto.txt'):
    head, v = l.split(' = ', 1); lang, vid = head.split()
    if lang == 'en': verb_src[vid] = v
    if vid == 'persons': verbs[lang]['persons'] = v.split(',')
    else: verbs[lang][vid] = verb_row(v, len(verbs[lang]['persons']), lang, vid)

# every highlighted form in an example must also be in the verb table
for les in course:
    for it in les['items']:
        if it[0] != 'v': continue
        for lang in CORE:
            s = text[lang][it[1]]; form = ' '.join(re.findall(r'\[(.+?)\]', s))
            if not form:
                if not (it[2] == 'be' and it[3] == 'present' and lang in ('ru', 'ar')): bad('no marked form:', s)
                continue
            allf = {p.lower() for t in verbs[lang][it[2]][1:] for f in t for p in [f, *f.split(' / ')]}
            clean = lambda z: re.sub('[\u064b-\u0652]', '', z)
            if clean(form.lower()) not in {clean(a) for a in allf}: print('  check form', lang, it[2], it[3], '|', form, '|', s)

# ---------- 2. pronunciation guides ----------
plain = lambda s: re.sub(r'\s+([,.!?;:])', r'\1', re.sub(r'\s+', ' ', re.sub(r'[\[\]]|\d+', '', s))).strip()
low = [False] * len(roman)      # sentences of A1 and A2 lessons
for les in course:
    for i in [les['t']] + [it[1] for it in les['items']]: low[i] = les['level'] in ('A1', 'A2')

# readings the dictionary gets wrong or writes without the light tone ("x" = light tone word list)
ZH_FIX = """谢谢 xiè xie|妈妈 mā ma|爸爸 bà ba|爷爷 yé ye|奶奶 nǎi nai|姐姐 jiě jie|名字 míng zi|东西 dōng xi|时候 shí hou|朋友 péng you|告诉 gào su
事情 shì qing|明白 míng bai|聪明 cōng ming|多少 duō shao|早上 zǎo shang|晚上 wǎn shang|昨晚 zuó wǎn|丈夫 zhàng fu|舒服 shū fu|不好意思 bù hǎo yì si|意思 yì si|起来 qǐ lai
看起来 kàn qǐ lai|笑起来 xiào qǐ lai|出来 chū lai|知道 zhī dào|还是 hái shi|还要 hái yào|还长 hái cháng|还回去 huán huí qu|时长 shí cháng|长达 cháng dá|十一 shí yī|白白地 bái bái de|这儿 zhè r|得到 dé dào
兼得 jiān dé|说得好 shuō de hǎo|变得 biàn de|一会儿 yí huì r|长长的 cháng cháng de|人不可貌相 rén bù kě mào xiàng|兄弟 xiōng di|嗓子 sǎng zi|孩子 hái zi|妻子 qī zi|客户 kè hù|故事 gù shi|地方 dì fang|认识 rèn shi|漂亮 piào liang|便宜 pián yi|麻烦 má fan"""
ZH_SPLIT = '我 穷|我 读|人 会|这 是|真 让人|不 做好|好 几天|我 弟弟|还 什么|太 牛 了|太 好 了|太 重|太 小|太 早|新 手机|没 睡好|睡 得|张开 嘴|很 吃|讲 价|有 机油|大 房子|才 会|才 明白|会 想|别 算|旧 墙|堵 墙|两 晚|开 了 门|笑 了 起来|从 那 以后|两 天|两 年'.split('|')
ZH_JOIN = '道过歉 合上 听一听 还回去 还长 时长 长达 十一 这儿 白白地 长长的 人不可貌相 一座 一只 一杯 一块 一个 一本 一条 一把 一位 一次 一句 一支 一部 一堵 这只 弄丢 喝着 笑着 坐着'.split()
ZH_APART = {x.replace(' ', ''): x.split() for x in ('喝 水|喝 咖啡|多 喝 水|我 想 订|非常 感谢|要 点|再 要|还 要|太 重|太 好|太 小|太 牛|很 小|很 甜|很 晚|没 睡|真 会|祝 您|我 会|打 电话|去 看 房|'
    '只 在|吃 药|在 家|做 饭|不 包|拿 错|拿 走|带 回|带 上|有 虫|小 房子|小 杯|走 路|签 两年|认真 对待|竞争 对手|待 在 家里|晚 一点|总 有 一天|面 对 面|那样 的话|吃 了|去 了|喝 了|不 到|会 学|会 说|脑子 里|花园 里|书 里|夜 里').split('|')}
ZH_COUNT = re.compile('(一整|一|两|三|四|五|六|七|八|九|十|二十|三十|四十|八百|几|这|那|每|第一|第二)(个|只|杯|块|条|本|把|位|座|部|堵|辆|棵|家|件|句|章|页|步|年|天|周|岁|遍|次|套|项|楼|片|阵|种|批|夜|分钟)$')
NAMES = {'妮娜': 'Nīnà', '索菲亚': 'Suǒfēiyà', '奥马尔': 'Àomǎ’ěr', '丹尼尔': 'Dānní’ěr', '巴黎': 'Bālí', '柏林': 'Bólín', '罗马': 'Luómǎ'}
def tone(syl):
    for i, marks in enumerate(('āēīōūǖ', 'áéíóúǘ', 'ǎěǐǒǔǚ', 'àèìòùǜ'), 1):
        if any(c in marks for c in syl): return i
    return 4 if syl == 'ge' else 0

def pinyin():
    import warnings; warnings.simplefilter('ignore')
    import jieba, logging; jieba.setLogLevel(logging.ERROR)
    from pypinyin import lazy_pinyin, Style, load_phrases_dict
    fix = [x.split(' ', 1) for x in ZH_FIX.replace('\n', '|').split('|')]
    load_phrases_dict({w: [[y] for y in p.split()] for w, p in fix})
    for w in [w for w, _ in fix] + ZH_JOIN + list(NAMES): jieba.add_word(w, 90000)
    for w in ZH_SPLIT: jieba.suggest_freq(tuple(w.split()), True)
    han = lambda c: '\u4e00' <= c <= '\u9fff'
    P = str.maketrans('，。！？：；、（）“”《》', ',.!?:;,()""""'); out = []
    for i, s in enumerate(text['zh']):
        words = [y for w in jieba.cut(plain(s).replace(' ', '')) for y in ZH_APART.get(w, [w])]
        if not re.search(r'\d', s) and '[' not in s: text['zh'][i] = '\u200b'.join(words)   # invisible word borders for the app
        flat = []                                           # [character, syllable, starts a word]
        for w in words:
            syl = [NAMES[w]] if w in NAMES else lazy_pinyin(w, style=Style.TONE) if all(map(han, w)) else [w]
            cut = (m := ZH_COUNT.match(w)) and w not in ('这个', '那个', '每个', '每天', '每年') and len(m[1])      # yì bēi, liǎng nián: number and counter apart
            for k, y in enumerate(syl): flat.append([w[k] if len(syl) == len(w) else w, {'得': 'de', '地': 'de', '还': 'hái', '长': 'cháng'}.get(w, y), k == 0 or k == cut])
        for k, (c, y, _) in enumerate(flat):                # tone changes of 一 and 不
            nxt = flat[k + 1] if k + 1 < len(flat) else None; prev = flat[k - 1][0] if k else ''
            if not nxt or not han(nxt[0][0]): continue
            if c == '不' and tone(nxt[1]) == 4: flat[k][1] = 'bú'
            if c == '一' and prev not in ('第', '十', '期', '九', '百'): flat[k][1] = 'yí' if tone(nxt[1]) == 4 else 'yì'
        py = ''
        for c, y, first in flat:
            if first: py += ' ' + y
            else: py += ('’' if re.match('[aeoāáǎàēéěèōóǒò]', y) else '') + y
        py = py.translate(P).strip()
        py = re.sub(r'\s+([,.!?:;)]|……)', r'\1', py); py = re.sub(r'"\s*(.*?)\s*"', r'"\1"', py)
        if s[-1:] in '。！？”': py = re.sub(r'(^"?|[.!?] |[.!?]" "|: ")([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])', lambda m: m.group(1) + m.group(2).upper(), py)
        out.append(py)
    return out

RU = dict(zip('абвгдежзийклмнопрстуфхцчшщъыьэю', 'a b v g d e zh z i y k l m n o p r s t u f kh ts ch sh shch _ y ’ e yu'.split())); RU.update({'я': 'ya', 'ё': 'yo', 'ъ': ''})
def russian():
    from silero_stress import load_accentor
    acc = load_accentor(); V = 'аеёиоуыэюя'; out = []
    def word(m):
        w = m.group(0); many = sum(c.lower() in V for c in w) > 1; r = ''; stress = False; prev = ''
        for c in w:
            if c == '+': stress = many; continue
            k = c.lower(); t = RU.get(k, k)
            if k == 'е' and (not prev or prev in V + 'ъь'): t = 'ye'
            if stress and k in V: t = t[:-1] + t[-1] + '\u0301'; stress = False
            r += t.capitalize() if c.isupper() else t; prev = k
        for a, b in (('yego', 'yevo'), ('segódnya', 'sevódnya'), ('Segódnya', 'Sevódnya'), ('Chto', 'Shto'), ('chto', 'shto'), ('konéchno', 'konéshno'), ('Konéchno', 'Konéshno')): r = r.replace(a, b)
        return re.sub(r'(ogo|ego|ógo|égo|ogó|egó|o\u0301go|e\u0301go|ogo\u0301|ego\u0301)$', lambda x: x.group(0).replace('g', 'v') if len(w) > 4 and not w.lower().endswith('много') else x.group(0), r)
    for s in text['ru']:
        out.append(re.sub(r'[А-Яа-яЁё+]+', word, acc(plain(s)).replace('б+ольшим +умом', 'больш+им ум+ом').replace('б+ольшим ум+ом', 'больш+им ум+ом')))
    return out

def ipa(lang):
    idx = [i for i in range(len(low)) if low[i]]; out = [''] * len(low)
    # espeak writes the stress mark before the vowel (pˈan); the usual place is before the syllable (ˈpan)
    con = 'bdfɡghkmnpstvxzçðŋɟɣɲɹɾʀʁʃʎʒʝβθrlwjɥɱɭɫʔ'
    def stress(w):
        w = re.sub(rf'^([{con}ːʲ]+)([ˈˌ])', r'\2\1', w.replace('-', ''))
        return re.sub(rf'((?:tʃ|dʒ|dz|ts|pf|[{con}])?[jwɥɹɾʁrl]?)([ˈˌ])', r'\2\1', w) if not re.match(r'[ˈˌ]', w) or re.search(r'.[ˈˌ]', w) else w
    from concurrent.futures import ThreadPoolExecutor
    def one(i):
        r = subprocess.run(['espeak-ng', '-q', '--ipa', '-v', META[lang][3], plain(text[lang][i])], capture_output=True, text=True).stdout
        return i, ' '.join(stress(w) for w in re.sub(r'\(.*?\)', '', r).split())
    with ThreadPoolExecutor(8) as ex:
        for i, r in ex.map(one, idx): out[i] = '/' + r + '/'
    return out

phon = {'zh': pinyin(), 'ru': russian(), 'ar': [r if low[i] else '' for i, r in enumerate(roman)]}
for l in ('en', 'es', 'fr', 'de', 'pt'): phon[l] = ipa(l)

# ---------- 3. languages added later: one file each, "key<TAB>English<TAB>translation" ----------
def sheet_rows():
    for i, x in enumerate(text['en']): yield f'text.{i}', x
    for k, v in ui['en'].items(): yield f'ui.{k}', v
    for k, v in verb_src.items(): yield f'verb.{k}', v
    yield 'letters', ' '.join(':'.join(x) for x in script['es'])
    for lid, by in notes['en'].items(): yield f'about.{lid}', by['es']      # notes about Spanish, as a model: write the same kind of note about the new language, in English
if '--sheet' in sys.argv:
    code, name = sys.argv[sys.argv.index('--sheet') + 1:][:2]
    (SRC / 'add').mkdir(exist_ok=True); f = SRC / 'add' / f'{code}.txt'
    if f.exists(): sys.exit(f'{f} already exists')
    f.write_text(f'meta\t{name}\tltr\t{code}\n' + ''.join(f'{k}\t{v}\t\n' for k, v in sheet_rows()), encoding='utf-8'); print('wrote', f); sys.exit()
extra = {}
for f in sorted((SRC / 'add').glob('*.txt')):
    rows = [l.rstrip('\n').split('\t') for l in open(f, encoding='utf-8') if l.strip()]; code = f.stem
    got = {r[0]: r[2].strip() for r in rows[1:] if len(r) > 2 and r[2].strip()}
    miss = [k for k, _ in sheet_rows() if k not in got]
    if miss: print(f'  {code}: {len(miss)} of {len(list(sheet_rows()))} lines still to translate; left out of the site. First: {miss[0]}'); continue
    META[code] = (rows[0][1], rows[0][2], rows[0][3], code); extra[code] = 1
    text[code] = [got[f'text.{i}'] for i in range(len(roman))]; ui[code] = {k: got[f'ui.{k}'] for k in ui['en']}
    for i, x in enumerate(text[code]):                      # the word links and gaps have to match the English line
        if set(re.findall(r'\d+', x)) - set.union(*[set(re.findall(r'\d+', text[l][i])) for l in CORE]): bad(code, f'text.{i}', 'has a link number no other language has')
        if '[' in text['en'][i] and '[' not in x: bad(code, f'text.{i}', 'needs [brackets] round the verb')
    verbs[code] = {'persons': got['verb.persons'].split(',')}
    for vid in verb_src:
        if vid != 'persons': verbs[code][vid] = verb_row(got[f'verb.{vid}'], len(verbs[code]['persons']), code, vid)
    script[code] = [x.rsplit(':', 1) for x in got['letters'].split()]
    notes[code] = {}                                        # until they are translated, its speakers read the notes in English
    for lid in notes['en']: notes['en'][lid][code] = got[f'about.{lid}']
    phon[code] = [x if x != '//' else '' for x in ipa(code)]   # empty when espeak has no such voice

# ---------- 4. write ----------
OUT.mkdir(exist_ok=True)
def dump(name, obj): (OUT / name).write_text(json.dumps(obj, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
def dump_lang(l):   # one line per sentence, so that a change shows up as one line
    j = lambda x: json.dumps(x, ensure_ascii=False)
    body = '{\n"ui":' + j(ui[l]) + ',\n"notes":' + j(notes[l]) + ',\n"script":' + j(script.get(l, [])) + ',\n"verbs":{' + ',\n'.join(j(k) + ':' + j(v) for k, v in verbs.get(l, {}).items()) + '},\n'
    body += '"text":[\n' + ',\n'.join(j(x) for x in text[l]) + '\n],\n"phon":[\n' + ',\n'.join(j(x) for x in phon[l]) + '\n]}\n'
    json.loads(body); (OUT / f'{l}.json').write_text(body, encoding='utf-8')
langs = CORE + list(extra)
for l in langs: dump_lang(l)
(OUT / 'course.json').write_text('{"languages":[\n' + ',\n'.join(json.dumps({'code': l, 'name': META[l][0], 'dir': META[l][1], 'speech': META[l][2], 'hello': text[l][course[1]['items'][0][1]].replace('\u200b', '')}, ensure_ascii=False) for l in langs)
    + '\n],\n"lessons":[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in course) + '\n]}\n', encoding='utf-8')
print(f'{len(langs)} languages, {len(course)} lessons, {len(roman)} texts each, {sum(len(n) for v in notes.values() for n in v.values())} notes')
print('PROBLEMS:' if problems else 'no problems', *problems, sep='\n  ' if problems else ' ')
sys.exit(bool(problems))
