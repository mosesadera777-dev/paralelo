"""content/verbs/*.txt -> data/verbs/meta.json + data/verbs/<language>.json (stress marks, pinyin and gender are added here)."""
import json, re, subprocess, sys
from pathlib import Path
import pron
ROOT = Path(__file__).resolve().parent.parent; SRC = ROOT / 'content' / 'verbs'; OUT = ROOT / 'data' / 'verbs'
LANGS = 'en ru es fr de zh ar pt'.split(); LEVELS = 'A1 A2 B1 B2 C1 C2'.split(); errors = []
def bad(*a): errors.append(' '.join(map(str, a)))
_m = {}
def morph():
    if not _m: import pymorphy3; _m['m'] = pymorphy3.MorphAnalyzer()
    return _m['m']
def ru_subject(acc, hint=''):
    """книгу -> (книга, f): the thing in the accusative as the subject of a passive"""
    w = acc.split(); head = None
    for i, x in enumerate(w):
        ps = [p for p in morph().parse(x) if 'accs' in p.tag and p.tag.POS in ('NOUN', 'ADJF', 'NPRO')]
        if hint: ps = [p for p in ps if (p.tag.number == 'plur') == (hint == 'p')] or ps
        if not ps: continue
        if head is None or ps[0].tag.POS == 'ADJF' or i and w[i - 1] == w[i - 1]:
            n = next((p for p in ps if p.tag.POS == 'NOUN'), None)
            if n and head is None:
                head = n; f = n.inflect({'nomn', n.tag.number}); w[i] = f.word if f else x
            elif ps[0].tag.POS == 'ADJF' and head is None:
                f = ps[0].inflect({'nomn'}); w[i] = f.word if f else x
    if head is None: return acc, 'm'
    return ' '.join(w), 'p' if head.tag.number == 'plur' else {'masc': 'm', 'femn': 'f', 'neut': 'n'}[head.tag.gender]
def ru_stress(s):
    if s and '{' in s: return re.sub(r'(^|(?<=[{|}]))[^{|}]+', lambda m: ru_stress(m[0]), s)          # {учителем|учительницей|учителями}
    return s if not s else pron.marks(s) if "+" in s else pron.marks(pron.accent(s))
def gender(lang, c):
    m = re.search(r'~(fp|mp|f|m|n|p)$', c)
    if m: return c[:m.start()], m[1]
    w = c.split(' ')[0].lower()
    if lang == 'es': return c, {'la': 'f', 'una': 'f', 'esta': 'f', 'las': 'fp', 'los': 'mp', 'estas': 'fp', 'estos': 'mp', 'unas': 'fp', 'unos': 'mp'}.get(w, 'm')
    if lang == 'fr': return c, {'la': 'f', 'une': 'f', 'cette': 'f', 'les': 'p', 'des': 'p', 'ces': 'p'}.get(w, 'm')
    if lang == 'pt': return c, {'a': 'f', 'uma': 'f', 'esta': 'f', 'as': 'fp', 'os': 'mp', 'estas': 'fp', 'estes': 'mp'}.get(w, 'm')
    if lang == 'de': return c, 'p' if w == 'die' and re.search(r'(en|er|e|s|ln|rn)$', c) and c.split()[-1] in DE_PL else 'x'
    if lang == 'ar': return c, 'f' if c and re.search(r'ة$', c.split()[0]) else 'm'
    return c, 'x'
DE_PL = set('Wörter Blumen Kinder Regeln Pläne Daten Dokumente Steuern Kosten Nachbarn Schuhe Kleider Ergebnisse Unterlagen Zahlen Preise Rechte Gäste Tiere Bäume Haare Zähne Koffer Fenster Fragen Gründe Fakten Beweise Lichter Möbel Hände Bücher Karten Grenzen Folgen Pflichten Quellen Gefühle Tatsachen Vorwürfe'.split())
EN_PL = re.compile(r'(s|children|people|teeth)$')
def cell(lang, text, tags, where):
    v, _, c = (x.strip() for x in (text + ' ::').replace(' :: ', '\x00', 1).partition('\x00')); v = v.removesuffix('::').strip(); c = c.removesuffix('::').strip(); o = {}
    if v.startswith('<<'): o['acc'] = 1; v = v[1:]
    if v.startswith('<'): o['dat'] = 1; v = v[1:]
    if v.startswith('!'): o['flip'] = 1; v = v[1:]             # не хватает = lack: yes and no change places
    m = re.match(r'\^(.+?)\^\s*', c)                       # ^the film^: the subject is always this thing
    if m:
        su, _, sr = m[1].partition('='); g = re.search(r'~(\w)$', su); c = c[m.end():]
        if g: su = su[:g.start()]
        o['su'] = ru_stress(su) if lang == 'ru' else pron.pinyin(su)[0] if lang == 'zh' else su
        if lang == 'zh': sr = pron.pinyin(su)[1]
        if sr: o['sur'] = sr
        if not g and lang in ('fr', 'es', 'pt'):          # the article shows the gender
            w0 = su.split()[0].lower(); fem = {'fr': 'la une cette', 'es': 'la una esta', 'pt': 'a uma esta'}[lang].split()
            if w0 in fem: g = re.match('(f)', 'f')
            elif lang == 'fr' and su.startswith("l'"): bad(where, 'fr: gender of', su)
        n = next((p for p in morph().parse(su) if 'nomn' in p.tag and p.tag.POS == 'NOUN'), None) if lang == 'ru' and not g else None
        o['sw'] = '3' + (g[1] if g else ('p' if n.tag.number == 'plur' else {'masc': 'm', 'femn': 'f', 'neut': 'n'}[n.tag.gender]) if n else 'f' if lang == 'ar' and su.endswith('ة') else 'm')
    m = re.search(r'\s*\(([^)]*)\)$', v)
    if m: o['h'] = m[1]; v = v[:m.start()]
    if lang == 'es' and c.startswith('+le'): o['le'], c = c[1:].split(' ', 1)     # le digo la verdad a la policía
    g = re.search(r'~([mfnp])$', v); vg = g[1] if g else ''
    if g and '_' not in v: v = v[:g.start()]
    if lang == 'zh' and '>' in v: v, o['pv'] = v.split('>')
    if lang == 'de' and '>' in v: v, o['vn'] = v.split('>')
    if '_' in v and lang != 'ar':
        v, fixed = v.split('_', 1); g = re.search(r'~\w+$', fixed); plain = fixed[:g.start()] if g else fixed
        o['l'] = re.sub(r'\{([^|}]*)[^}]*\}', r'\1', f'{plain} {v}' if lang == 'de' else f'{v} {plain}'); bare = c; c = f'{fixed} {c}'.strip()
        if 'P' in tags: o['s'] = bare; o['fx'] = plain
        if g and c.endswith(g[0]) is False: c = c.replace(g[0], '') + g[0]
    o['v'] = v
    if lang == 'ar':
        if v.endswith('_على') or '_على ' in v: o['on'] = 1; v = v.replace('_على', ''); o['v'] = v; o['l'] = v.split()[0] + ' على'
        c, _, r = c.partition('='); r2 = ''
        if '}>{' in c or ('>' in c): c, o['i'] = c.split('>'); r, r2 = r.split('>') if '>' in r else (r, r); o['ir'] = r2
        if c and not r: bad(where, 'no Arabic romanisation', c)
        if v == 'لدى': o['have'] = 1; o['v'] = 'لدى'
        c, g = gender('ar', c)
        if 'P' in tags and re.match(r'(لل|بال|(على|إلى|عن|في|من|مع) )', c): g = 'm'          # يُخطَّط للرحلة: nothing for the passive to agree with
        if o.get('dat') or o.get('have') or 'P' in tags: o['g'] = {'fp': 'f'}.get(g, g)
        if 'P' in tags: o['p'] = 1
        if c: o['c'] = c; o['r'] = r
        return o
    if lang == 'ru':
        if '>' in c: c, x = c.split('>'); (o.__setitem__('s', ru_stress(x)) if v == 'есть' else o.__setitem__('i', ru_stress(x)))
        hint = vg; m = re.search(r'~([mfnp])$', c)
        if m: c, hint = c[:m.start()], m[1]
        if v == 'есть': o['have'] = 1
        if v == 'есть' or o.get('dat'):
            n = next((p for p in morph().parse(c.split()[-1]) if 'nomn' in p.tag and p.tag.POS == 'NOUN'), None) if c else None
            o['g'] = hint or ('n' if not n else 'p' if n.tag.number == 'plur' else {'masc': 'm', 'femn': 'f', 'neut': 'n'}[n.tag.gender])
        elif 'P' in tags: s, g = ru_subject(c, hint); o['s'] = ru_stress(s); o['g'] = hint or g; o['p'] = 1
        elif 'w' in tags: o['it'] = 1; o['g'] = hint or ({'дождь': 'm', 'снег': 'm', 'град': 'm'}.get(c, 'n'))
        if c: o['c'] = ru_stress(c)
        return o
    if lang == 'zh':
        parts = v.split('|'); syl = pron.pinyin(''.join(parts), [''.join(parts)])[1].replace('’', '')
        _, py = pron.pinyin(''.join(parts), list(''.join(parts))); one = py.split(); n = len(parts[0])
        word = pron.pinyin(parts[0], [parts[0]])[1]; o['vr'] = word + ('|' + pron.pinyin(parts[1], [parts[1]])[1] if len(parts) > 1 else '')
        if 'pv' in o: o['pvr'] = pron.pinyin(o['pv'], [o['pv']])[1]
        b = ''
        if c.startswith('<'): b, _, c = c[1:].partition('~')
        if b: o['b'], o['br'] = pron.pinyin(b)
        if c: o['c'], o['cr'] = pron.pinyin(c)
        for k in ('cr', 'br'):
            if k in o: o[k] = re.sub(r'^\W+', '', o[k])
        if 'P' in tags and b and not c:          # 把这张纸翻过来: the paper is what was turned
            o['p'] = 1; o['pv'], o['pvr'] = '被' + parts[0], 'bèi ' + word; o['ps'], o['psr'] = pron.pinyin(b[1:]); o['psr'] = re.sub(r'^\W+', '', o['psr'])
        if 'P' in tags and c:          # 信写好了; two syllables without a result: 被 + verb
            o['p'] = 1; two = len(parts) == 1 and len(parts[0]) == 2 and 'pv' not in o
            o.setdefault('pv', '被' + parts[0] if two else parts[0]); o.setdefault('pvr', 'bèi ' + word if two else word)
        return o
    c, g = (c, '') if not c else gender(lang, c)
    if lang == 'de' and '~' in c: pass
    if lang == 'de' and g in ('m', 'f', 'n') and 'P' not in tags and not o.get('dat'): c = f'{c}~{g}'
    if c: o['c'] = c
    if 'P' in tags:
        if lang == 'en': o['p'] = 1; (EN_PL.search(c) and not c.endswith('ss') and not c.endswith('news')) and o.__setitem__('pl', 1)
        else: o['p'] = gender(lang, o['s'])[1] if 's' in o else g
    if o.get('dat') and lang == 'de' and g == 'p': o['pl'] = 1
    return o
rows, seen = [], set()
for lv in LEVELS:
    f = SRC / f'{lv}.txt'
    if not f.exists(): continue
    for n, line in enumerate(f.read_text('utf-8').splitlines(), 1):
        if not line.strip() or line.startswith('#'): continue
        head, *cells = [x.strip() for x in line.split(' | ')]; tags = head.split(); where = f'{lv}:{n}'
        if head.startswith('!'):          # "! have | patience>fear | …": another object in commands, yes>no
            out = next((r for k, _, _, r in rows if k == head[1:].strip()), None)
            if not out or len(cells) != 8: bad(where, 'no verb for', head); continue
            for lang, x in zip(LANGS, cells):
                if x != '-': y = [cell(lang, f"{'有' if lang == 'zh' else 'x'} :: {z}", [], where) for z in x.split('>')]; out[lang]['ci'] = [z['c'] for z in y]; out[lang].update({'cir': [z.get('cr') or z.get('r') for z in y]} if lang in ('zh', 'ar') else {})
            continue
        if len(cells) != 8: bad(where, len(cells), 'cells:', line[:60]); continue
        out = {}
        for lang, x in zip(LANGS, cells):
            try: out[lang] = cell(lang, x, tags, where)
            except Exception as e: bad(where, lang, x, repr(e)); out[lang] = {'v': '?'}
            if 'w' in tags: out[lang]['it'] = 1
            if 's' in tags: out[lang]['st'] = 1
            if 'x' in tags: out[lang]['ach'] = 1
        if 'e' in tags: out['en'].pop('st', None)
        en = out['en']; key = (en.get('l') or en['v']) + (f" {en['h']}" if 'h' in en else ''); key = re.sub(r'\W+', '-', key.lower()).strip('-')
        if key in seen: bad(where, 'twice:', key)
        seen.add(key); rows.append((key, lv, ''.join(t[0] for t in tags if t in ('a', 's', 'm', 'v', 'w', 'h', 'g', 'z')), out))
if errors: print('\n'.join(errors)); sys.exit(1) if '--strict' in sys.argv else None
OUT.mkdir(parents=True, exist_ok=True)
dump = lambda p, x: p.write_text(json.dumps(x, ensure_ascii=False, separators=(',', ':')), 'utf-8')
dump(OUT / 'meta.json', [[k, lv, t] for k, lv, t, _ in rows])
for l in LANGS: dump(OUT / f'{l}.json', [o[l] for *_, o in rows])
# what each tense is for and why a verb is irregular: content/verbs/about/*.txt -> data/verbs/about-<language>.json
COLS = ['en', 'ru', 'es', 'fr', 'de', 'zh', 'ar', 'pt']; ABOUT = ROOT / 'content/verbs/about'
lines = lambda f: [l.split(' | ') for l in (ABOUT / f).read_text('utf-8').split('\n') if l.strip() and not l.startswith('#')]
fit = lambda c: {k: x.strip() for k, x in zip(COLS, c[1:]) if x.strip() != '-'}
whys = lines('why.txt')
for l in LANGS: dump(OUT / f'about-{l}.json', {'use': {c[0]: fit(c) for c in lines(f'{l}.txt')}, 'why': {c[0].split()[1]: fit(c) for c in whys if c[0].split()[0] in ('*', l)}})
if subprocess.run(['node', str(ROOT / 'tools/names.mjs')]).returncode: errors.append('names')
print(len(rows), 'verbs;', '  '.join(f"{l} {len({o[l]['v'] + '|' + o[l].get('l', '') for *_, o in rows})}" for l in LANGS), ' errors', len(errors))
