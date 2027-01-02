#!/usr/bin/env python3
"""Turns content/ into the data/ files the app loads, and checks everything on the way.

    python3 tools/verbs.py     verbs (content/verbs)            -> data/verbs/
    python3 tools/build.py     everything else                  -> data/
    python  tools/parse.py     grammar analysis of new sentences (see there), then build.py again

Every text has one number in all languages: 10000 x chunk + position. Chunks are files, so the app loads only what a screen needs.
Needs: pip install pypinyin jieba silero-stress pymorphy3 ; apt install espeak-ng
"""
import json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import pron

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT, CACHE = ROOT / 'content', ROOT / 'data', ROOT / 'tools' / '.cache'
CORE = 'en ru es fr de zh ar pt'.split(); LEVELS = 'A1 A2 B1 B2 C1 C2'.split()
CHUNKS = ['names', 'dict', *LEVELS, 'lib', 'talk']; BIG = 10000
META = {  # native name, direction, speech tag, espeak voice (None = pronunciation comes from elsewhere)
    'en': ('English', 'ltr', 'en-GB', 'en-gb-x-rp', 'Hello'), 'ru': ('Русский', 'ltr', 'ru-RU', None, 'Привет'),
    'es': ('Español', 'ltr', 'es-ES', 'es', 'Hola'), 'fr': ('Français', 'ltr', 'fr-FR', 'fr', 'Salut'),
    'de': ('Deutsch', 'ltr', 'de-DE', 'de', 'Hallo'), 'zh': ('中文', 'ltr', 'zh-CN', None, '你好'),
    'ar': ('العربية', 'rtl', 'ar-SA', None, 'مرحبًا'), 'pt': ('Português', 'ltr', 'pt-BR', 'pt-br', 'Olá')}
problems, notes_ = [], []
def bad(*a): problems.append(' '.join(map(str, a)))
def lines(name):
    p = SRC / name
    return [l.rstrip('\n') for l in open(p, encoding='utf-8') if l.strip() and not l.startswith('#')] if p.exists() else []
def files(folder): return sorted(p.relative_to(SRC).as_posix() for p in (SRC / folder).glob('*.txt')) if (SRC / folder).exists() else []
def dump(name, x): p = OUT / name; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(json.dumps(x, ensure_ascii=False, separators=(',', ':')), 'utf-8')

# ---------- 1. texts ----------
text = {c: {l: [] for l in CORE} for c in CHUNKS}                       # text[chunk][language][i]
roman = {c: [] for c in CHUNKS}                                         # Arabic in Latin letters, written by hand where given
def cols(rest, where):
    """'a | b | ... || roman' -> ([8 texts], roman)"""
    rest, _, ar = rest.partition(' || '); c = [x.strip() for x in rest.split(' | ')]
    if len(c) != 8: bad(where, 'has', len(c), 'columns:', rest[:70]); c = (c + ['?'] * 8)[:8]
    for l, x in zip(CORE, c):
        if not x: bad(where, 'is empty in', l, ':', rest[:60])
    return c, ar.strip()
def add(chunk, rest, where):
    c, ar = cols(rest, where) if isinstance(rest, str) else rest
    for l, x in zip(CORE, c): text[chunk][l].append(x)
    roman[chunk].append(ar); return CHUNKS.index(chunk) * BIG + len(roman[chunk]) - 1
def at(ref, l): return text[CHUNKS[ref // BIG]][l][ref % BIG]
names = {}
def name(rest, where):                                                  # titles; the same title is stored once
    c, ar = cols(rest, where); k = '|'.join(c)
    if k not in names: names[k] = add('names', (c, ar), where)
    return names[k]

# the dictionary: every word of the course and of content/words, one row = one meaning in eight languages
words, rows, alias = {}, [], {}                                                    # slug -> row number ; [slug, level, group, part of speech]
def slug(s): return re.sub(r"[^a-z0-9]+", '-', re.sub(r'^(the|a|an) (?=\w)', '', s.lower().replace("'", ''))).strip('-')
def word(rest, lv, group, where, pos=''):
    c, ar = cols(rest, where); k = slug(c[0]); c[5] = c[5].replace(', ', '、'); c[6] = c[6].replace(', ', '، ')
    if k in words:
        i = words[k]; old = [text['dict'][l][i] for l in CORE]
        if old != c and where.startswith('words/small'): alias.setdefault(i, []).append(c)      # more forms of the same word
        elif old != c: bad(where, 'another row has the same English:', ' | '.join(c), ' <> ', ' | '.join(old))
        if group not in rows[i][2]: rows[i][2].append(group)
        return BIG + i
    words[k] = len(rows); rows.append([k, lv, [group], pos]); return add('dict', (c, ar), where)

# ---------- 2. the course ----------
course, struct = [], {}                                                 # units per level ; lesson id -> items
def head(l): h, _, r = l.partition(' | '); return h, r
for lv in LEVELS:
    units = []; course.append([lv, units]); u = les = None
    for n, l in enumerate(lines(f'course/{lv}.txt'), 1):
        where = f'course/{lv} {les or (u or {}).get("id", "")}'
        if l.startswith('== '): h, r = head(l[3:]); u = {'id': h.strip(), 't': name(r, where), 'l': []}; units.append(u); les = None; continue
        if l.startswith('goal | '): u['g'] = name(l[7:], where); continue
        if l.startswith('@ '): _, kind, les = l.split(); items = struct[les] = {'k': kind, 'lv': lv, 'u': u['id'], 'i': []}; kind != 'bank' and u['l'].append(les); continue
        k = l[0]; r = l[2:]
        if k == 't': items['t'] = name(r[2:], where)
        elif k == 'w': items['i'].append(['w', word(r, lv, les, where)])
        elif k == 'r': who, r = r.split(' | ', 1); items['i'].append(['r', name(r, where), who])
        elif k in 'dq': who, r = r.split(' ', 1); items['i'].append([k, add(lv, r, where), who])
        elif k in 'spmfi': items['i'].append([k, add(lv, r, where)])
        else: bad(where, 'unknown line', l[:50])
        if lv in ('A1', 'A2') and k in 'wsd' and ' || ' not in l: bad(where, 'no Arabic romanisation:', l[:60])
    for u in units:
        if 'g' not in u: bad(u['id'], 'has no goal')

# ---------- 3. more words: themes, small words, extra vocabulary, word partners ----------
topics, also = [], []
for f in [x for x in files('words') if x != 'words/zh.txt']:
    if f.endswith(('chunks.txt', 'forms.txt')): continue
    for l in lines(f):
        if l.startswith('== '): h, r = head(l[3:]); tid, lv = h.split(); topics.append([tid, name(r, f)]); continue
        k, r = l.split(' ', 1); m = re.match(r'([ABC][12]) ', r)
        if k == '+': also += [(x, tid, f) for x in r.split()]; continue                    # words of the course that belong to this theme too
        if m: r = r[3:]
        word(r, m[1] if m else lv, tid, f'{f} {tid}', '' if k == 'w' else k)
for x, tid, f in also:
    if x not in words: bad(f, tid, 'no such word:', x)
    elif tid not in rows[words[x]][2]: rows[words[x]][2].append(tid)
pairs = []                                                              # collocations: "make a mistake ~do" = not with "do"
for l in lines('words/chunks.txt'):
    lv, r = l.split(' ', 1); c, ar = cols(r, 'chunks'); no = [x.partition(' ~')[2] for x in c]
    pairs.append([add('dict', ([x.partition(' ~')[0] for x in c], ar), 'chunks'), lv, no])
import extras
extras.read(globals())                                                   # grammar, sounds, library, conversations with choices, writing tasks

# ---------- 4. texts of the interface ----------
ui = {l: {} for l in CORE}
for l in lines('ui.txt'):
    k, v = l.split(' = ', 1); v = v.split(' | ')
    if len(v) != 8: bad('ui', k, len(v), 'columns')
    if k in ui['en']: bad('ui', k, 'twice')
    for lang, x in zip(CORE, v): ui[lang][k] = x.strip()
used = set(re.findall(r"""\bt\(\s*['"]([\w-]+)['"]\s*[,)]""", ' '.join(p.read_text('utf-8') for p in (ROOT / 'js').rglob('*.js'))))
for k in sorted(used - set(ui['en'])): bad('ui text missing:', k)

# ---------- 5. pronunciation ----------
CACHE.mkdir(exist_ok=True)
def cached(name):
    p = CACHE / f'{name}.json'; d = json.loads(p.read_text('utf-8')) if p.exists() else {}
    return d, lambda: p.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')), 'utf-8')
plain = lambda s: re.sub(r'\s*\([^)]*\)$', '', s).replace('\u200b', '')
stamp = str(hash_) if (hash_ := __import__('zlib').crc32((ROOT / 'tools' / 'pron.py').read_bytes())) else ''
every = lambda l: dict.fromkeys(x for c in CHUNKS for x in text[c][l])
phon = {l: {} for l in CORE}
zh_words = {v for s in text['dict']['zh'] + [a[5] for x in alias.values() for a in x] for v in re.split('[、，, /…]+', re.sub(r'[（(][^）)]*[）)]', '', s)) if v}
for v in json.loads((OUT / 'verbs' / 'zh.json').read_text('utf-8')): zh_words |= {v['v'].replace('|', ''), *v['v'].split('|')}
forms = []                                                              # more base forms of the same word, only for finding it in a sentence
for l in lines('words/forms.txt'):
    k, _, r = l.partition(': '); c = [x.strip() for x in (r + ' ').split('|')]
    if len(c) != 8: bad('words/forms', k, len(c), 'columns instead of 8')
    else: forms.append((k, c))
zh_keep = {w for l in lines('words/zh.txt') for w in l.split()}; pron.KEEP = zh_keep; pron.KNOWN = zh_words | zh_keep                   # words/zh.txt: more words that belong together
zh, keep = cached(f"zh-{stamp}-{__import__('zlib').crc32(' '.join(sorted(pron.KNOWN)).encode())}")
for s in every('zh'):
    if s not in zh or s in pron.CUT or s in pron.VERSE: zh[s] = pron.pinyin(s)
keep(); phon['zh'] = {s: zh[s][1] for s in every('zh')}; border = {s: zh[s][0] for s in every('zh')}
ru, keep = cached(f'ru-{stamp}')
for s in every('ru'):
    if s not in ru: ru[s] = pron.marks(pron.accent(s))
keep(); phon['ru'] = {s: ru[s] for s in every('ru')}
import ipa
for l in ipa.RULES:
    d, keep = cached(f'espeak-{META[l][3]}'); S = {s: ipa.spell(l, plain(s)) for s in every(l)}          # the raw output is kept; rules and exceptions are applied each time
    new = [x for x in dict.fromkeys(S.values()) if x not in d]; d.update(zip(new, ipa.read(META[l][3], new))); new and keep()
    phon[l] = {s: ipa.ipa(l, d[x], plain(s)) for s, x in S.items()}

# ---------- 6. what every word is: dictionary entry, form, job in the sentence ----------
import gloss
gloss.run(globals())

# ---------- 7. write ----------
for p in OUT.glob('*'):
    if p.is_file() and p.name != 'v1.json': p.unlink()
G = extras.rules(globals(), gloss.TOK)
dump('course.json', {'languages': [{'code': l, 'name': META[l][0], 'dir': META[l][1], 'speech': META[l][2], 'hello': META[l][4]} for l in CORE], 'chunks': CHUNKS,
                     'levels': [[lv, [{'id': u['id'], 't': u['t'], 'g': u.get('g', 0), 'l': [[i, struct[i]['k'], struct[i].get('t', u['t'])] for i in u['l']]} for u in us]] for lv, us in course],
                     'words': rows, 'topics': topics, 'pairs': pairs, 'lib': extras.lib, 'role': extras.role, 'write': extras.write})
for lv in LEVELS: dump(f's/{lv}.json', {i: x['i'] for i, x in struct.items() if x['lv'] == lv})
for l in CORE:
    dump(f'{l}/ui.json', ui[l])
    for c in CHUNKS:
        dump(f'{l}/{c}.json', [border[s] for s in text[c][l]] if l == 'zh' else text[c][l])
        mine = lambda i: extras.only.get(i, l) == l if c == 'lib' else c != 'names' or i not in extras.mute          # a text that nobody learns from needs no word data
        dump(f'{l}/{c}.x.json', {'p': [(roman[c][i] if l == 'ar' else phon[l][s]) if mine(i) else '' for i, s in enumerate(text[c][l])], 'k': [k if mine(i) else '' for i, k in enumerate(gloss.K[l][c])], **({'g': G[l][c]} if any(G[l][c]) else {})})
print('\n'.join(problems)); size = sum(p.stat().st_size for p in OUT.rglob('*.json')) / 1e6
print(f'{sum(len(u) for _, u in course)} units, {sum(len(x["i"]) for x in struct.values())} items, {len(rows)} words, {len(pairs)} word partners, {size:.1f} MB; problems: {len(problems)}')
sys.exit(1 if problems and '--strict' in sys.argv else 0)
