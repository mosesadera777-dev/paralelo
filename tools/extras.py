"""The parts of the course that are not shared lessons: grammar, sounds and writing, library, conversations with choices, writing tasks.

Called by build.py: read() before the grammar analysis, rules() after it. The formats are described in content/README.md.
Language columns are always en | ru | es | fr | de | zh | ar | pt. A column "-" means: not needed (a language is not explained in itself).
"""
import re
from collections import defaultdict

CORE = 'en ru es fr de zh ar pt'.split()
lib, role, write, talks, grammar, sounds, terms = [], [], {}, {}, {}, {}, {}

def read(B):
    """B = the names of build.py"""
    lines, files, add, name, cols, bad, struct = B['lines'], B['files'], B['add'], B['name'], B['cols'], B['bad'], B['struct']
    head = lambda l: (l.partition(' | ')[0].strip(), l.partition(' | ')[2])
    def eight(rest, where, l=None):
        c = [x.strip() for x in rest.split(' | ')]
        if len(c) != 8: bad(where, 'has', len(c), 'columns:', rest[:80]); c = (c + ['?'] * 8)[:8]
        for x, y in zip(CORE, c):
            if not y or y == '-' and x != l: bad(where, 'has no text in', x, ':', rest[:60])
        return c
    for l in lines('terms.txt'): k, v = l.split(' = ', 1); terms[k] = eight(v, f'terms {k}')
    note = lambda r, where: (eight(r, where), name(r, where))[1]

    # ---- library: tales, songs, poems, proverbs, tongue twisters ----
    for f in files('library'):
        x = None
        for l in lines(f):
            if l.startswith('== '): h, r = head(l[3:]); p = h.split(); x = {'id': p[0], 'lv': p[1], 'kind': p[2], 't': name(r, p[0]), 'i': []}; lib.append(x); new = 1; p[3:] and x.update(lang=p[3]); continue
            where = f'{f} {x["id"]}'; k, _, r = l.partition(' ')
            if k == 'about': x['a'] = note(r.lstrip('| '), where)
            elif k == 'by': x['by'] = r
            elif k == 'bpm': x['bpm'] = int(r)
            elif k == '--': new = 1
            elif k == 'l': x['i'].append([add('lib', r, where), 0, new]); new = 0
            elif k == '~': x['i'][-1][1] = r; melody(r, where, bad)
            else: bad(where, 'unknown line', l[:50])
    # ---- conversations with choices ----
    for f in files('roles'):
        x = None
        for l in lines(f):
            if l.startswith('== '): h, r = head(l[3:]); i, lv, u = h.split(); x = {'id': i, 'lv': lv, 'u': u, 't': name(r, i)}; role.append(x); N = talks[i] = {}; at = None; continue
            where = f'role {x["id"]}'; k, _, r = l.partition(' ')
            if k == 'goal': x['g'] = note(r.lstrip('| '), where)
            elif k == 'who': x['who'] = note(r.lstrip('| '), where)
            elif k in '+~-':
                r, _, why = r.partition(' : '); r, _, to = r.rpartition(' > '); N[at][1].append([add('talk', r, where), to.strip(), '-~+'.index(k), *([note(why, where)] if why else [])])
            else: at = k; N.setdefault(k, [[], []])[0].append(add('talk', r, where))
        for i, N in talks.items():
            for k, (_, a) in N.items():
                for y in a:
                    if y[1] not in N: bad('role', i, 'step', k, 'leads to a missing step:', y[1])
                if a and not any(y[2] == 2 for y in a): bad('role', i, 'step', k, 'has no best answer')
    # ---- writing tasks ----
    for l in lines('writing.txt'):
        if l.startswith('== '): u, n = l[3:].split(); w = write[u] = {'n': int(n), 'h': [], 'm': []}; continue
        k, r = l.split(' ', 1); where = f'writing {u}'
        if k == 'p': w['p'] = note(r, where)
        else: w[k].append(add('talk', r, where))
    # ---- grammar of one language, explained in the others ----
    for l in CORE:
        G = grammar[l] = []; g = None; ids = set()
        for x in lines(f'grammar/{l}.txt'):
            if x.startswith('== '):
                h, r = head(x[3:]); i, lv = h.split(); where = f'grammar/{l} {i}'; T8 = eight(r, where); g = {'id': i, 'lv': lv, 't': T8, 'r': None, 'b': [], 'tb': [], 'no': [], 'g': [], 'q': [], 'x': [], 'own': T8[CORE.index(l)]}; G.append(g)
                if i in ids: bad(where, 'twice')
                ids.add(i); continue
            k, _, r = x.partition(' ')
            if k == 'own': g['own'] = r
            elif k == 'r': g['r'] = eight(r, where, l)
            elif k == 'b': g['b'].append(eight(r, where, l))
            elif k == 'T': g['tb'].append({'h': r.split(' | ') if r else [], 'r': []})
            elif k == '-': g['tb'][-1]['r'].append([c.strip() for c in r.split(' | ')])
            elif k == '!': a, _, b = r.partition(' > '); g['no'].append([a.strip(), b.strip()])
            elif k == '?': g['q'].append(trigger(r, where, bad))
            elif k == 'g': g['g'].append(r.split('|'))
            elif k == 'x': g['x'].append(add(g['lv'], r, where))
            else: bad(where, 'unknown line', x[:50])
        S = sounds[l] = []; s = None
        for x in lines(f'sounds/{l}.txt'):
            if x.startswith('== '): h, r = head(x[3:]); i = h.split()[0]; where = f'sounds/{l} {i}'; s = {'id': i, 't': eight(r, where), 'i': []}; S.append(s); continue
            k, _, r = x.partition(' '); last = s['i'][-1] if s['i'] else {'k': ''}
            def block(kind): return last if last['k'] == kind else s['i'].append({'k': kind, 'l': []}) or s['i'][-1]
            if k in 'brh': s['i'].append({'k': k, 'b': eight(r, where, l)})
            elif k == 'T': s['i'].append({'k': 'T', 'h': r.split(' | ') if r else [], 'r': []})
            elif k == '-': last['r'].append([c.strip() for c in r.split(' | ')])
            elif k == 'l':
                p = [c.strip() for c in r.split(' | ')]; w = B['words'].get(p[2]) if len(p) > 2 and p[2] else None
                if len(p) > 2 and p[2] and w is None: bad(where, 'example word is not in the dictionary:', p[2])
                block('l')['l'].append([p[0], p[1], w is not None and B['BIG'] + w or 0, *p[3:4]])
            elif k == 'm': r, _, c = r.rpartition(' ~ '); block('m')['l'].append([add('A1', r, where), c])
            elif k == 's': block('s')['l'].append(add('A1', r, where))
            else: bad(where, 'unknown line', x[:50])

def melody(s, where, bad):
    p = s.split()
    for n, d in zip(p[::2], p[1::2]):
        if not re.fullmatch(r'-|[A-G][#b]?\d', n) or not re.fullmatch(r'\d*\.?\d+', d): bad(where, 'melody:', n, d)
    if len(p) % 2: bad(where, 'melody has an odd number of parts')

# ---------- trigger lines: which sentences show a grammar point ----------
POSN = {'NOUN': 'nN', 'NAME': 'N', 'VERB': 'v', 'ADJ': 'a', 'ADV': 'd', 'PRON': 'pP', 'DET': 't', 'PREP': 'r', 'CONJ': 'c', 'NUM': 'm', 'PART': 'x', 'QW': 'q'}
def trigger(s, where, bad):
    """'[=ser|=estar] ADJ' -> (tests, from, to) ; see content/README.md"""
    items = []; a = b = None
    for w in s.split():
        while w.startswith('['): a = len(items); w = w[1:]
        end = w.endswith(']'); w = w.rstrip(']')
        if w: items.append(w)
        if end: b = len(items) - 1
    return items, 0 if a is None else a, len(items) - 1 if b is None else b
def words(toks):
    """the words of a text without its signs; each knows its sentence (seg), its place in quotes (quo) and whether it starts or ends a sentence"""
    out = []; seg = quo = 0
    for t in toks:
        if t.pos != '.': t.seg, t.quo = seg, quo; out.append(t)
        elif re.fullmatch(r'[.?!…:;。？！：；؟؛]+', t.text): seg += bool(out and out[-1].seg == seg)
        elif t.text and t.text[0] in '"«»“”„《》「」': quo += 1
    for i, t in enumerate(out): t.bos = i == 0 or out[i - 1].seg != t.seg; t.eos = i == len(out) - 1 or out[i + 1].seg != t.seg
    return out
def test(t, q):
    for part in q.split('&'):
        neg = part.startswith('!') and len(part) > 1; part = part[neg:]
        if any(one(t, x) for x in part.split('|')) == neg: return False
    return True
def one(t, x):
    if x == '_': return True
    if x in POSN: return t.pos in POSN[x]
    if x[0] == '=': y = x[1:].lower(); return low(t.lem) == y or any(low(a[1]) == y for a in t.alt[:1])
    if x[0] == '~': return re.fullmatch(x[1:].replace('.', r'\.').replace('*', '.*'), t.form or '') is not None
    if x[0] == '@': return (t.role or '') == x[1:]
    if x == '^': return t.bos
    if x == '$': return t.eos
    if '=' in x[1:]: k, v = x.split('=', 1); g = t.f.get(k, ''); return v in g.split(',') or v == '*' and g != ''
    x = x.lower()
    if x[0] == '*' and x[-1] == '*' and len(x) > 2: return x[1:-1] in low(t.text)
    if x[0] == '*': return low(t.text).endswith(x[1:])
    if x[-1] == '*': return low(t.text).startswith(x[:-1])
    return low(t.text) == x
HARAKA = re.compile('[\u064b-\u0652\u0670\u0640]')
def low(s): return HARAKA.sub('', s).replace('\u0301', '').replace('’', "'").lower()
def find(trig, toks):
    """[first word, last word] of the highlighted part of the first place that fits, or None"""
    q, a, b = trig; n = len(toks)
    def go(k, i, got):
        if k == len(q): return got
        if q[k] == '..':
            for j in range(i, min(n, i + 8)):
                if toks[j].seg != toks[i - 1].seg or toks[j].quo != toks[i - 1].quo: return None
                if (r := go(k + 1, j, got + [None])): return r
            return None
        if i < n and (not got or toks[i].seg == toks[i - 1].seg) and test(toks[i], q[k]): return go(k + 1, i + 1, got + [toks[i]])
        return None
    for i in range(n):
        if (got := go(0, i, [])):
            x = [t for t in got[a:b + 1] if t is not None]
            if x: return min(t.word for t in x), max(t.word for t in x)
    return None

def rules(B, TOK):
    """files data/<new>/grammar.<known>.json and sounds.<known>.json ; returns {language: {chunk: [numbers of the rules per sentence]}}"""
    CHUNKS, BIG, bad, dump, LEVELS = B['CHUNKS'], B['BIG'], B['bad'], B['dump'], B['LEVELS']; out = {}; few = defaultdict(list); term = lambda c, k: ('~' if re.match(r'\{[^}]+\}', c) else '') + re.sub(r'\{([\w:.-]+)\}', lambda m: word(m[1], k), c)      # ~ = text in the known language, not to be spoken
    def word(x, k):
        if x in terms: return terms[x][k]
        i = B['words'].get(x[2:] if x.startswith('w:') else x)
        if i is None: bad('grammar table: unknown term', x); return '?'
        return re.sub(r'\s*\([^)]*\)', '', re.split('[,،、]', B['text']['dict'][CORE[k]][i])[0]).replace('\u200b', '')
    for l in CORE:
        G = grammar[l]; R = out[l] = {c: [''] * len(B['text'][c][l]) for c in CHUNKS}; hits = [[] for _ in G]
        for c in CHUNKS:
            if c in ('names', 'dict'): continue
            for n, toks in enumerate(TOK[l][c]):
                t = words(toks); mine = []
                for gi, g in enumerate(G):
                    for qi, q in enumerate(g['q']):
                        if (h := find(q, t)): mine.append(gi); hits[gi].append((c, n, *h, len(t), qi)); break
                R[c][n] = mine
        rare = {gi: len(h) for gi, h in enumerate(hits)}
        for c in R: R[c] = [' '.join(map(str, sorted(x, key=lambda gi: (rare[gi], gi))[:8])) if x else '' for x in R[c]]
        made = []
        for gi, g in enumerate(G):
            own = {B['CHUNKS'].index(g['lv']) * BIG + (x % BIG) for x in g['x']}; at = LEVELS.index(g['lv']); size = {'A1': 6, 'A2': 8, 'B1': 10, 'B2': 13, 'C1': 16, 'C2': 18}[g['lv']]
            rank = lambda h: (CHUNKS.index(h[0]) * BIG + h[1] not in own, h[0] in ('lib', 'talk'), abs(LEVELS.index(h[0]) - at) * 3 if h[0] in LEVELS else 9, (h[0] in LEVELS and LEVELS.index(h[0]) > at) * 6, abs(h[4] - size))
            best, seen, lines = [], set(), defaultdict(list)
            for h in sorted(hits[gi], key=lambda h: (rank(h)[0], sum(rank(h)[1:]))):
                key = B['text'][h[0]][l][h[1]]
                if key in seen or h[4] > size * 2 and len(seen) > 2: continue
                seen.add(key); lines[-1 if not rank(h)[0] else h[5]].append([CHUNKS.index(h[0]) * BIG + h[1], h[2], h[3]])
            best = lines.pop(-1, [])          # own examples first, then in turn from every trigger line
            for turn in range(12): best += [lines[q][turn] for q in sorted(lines) if turn < len(lines[q])]
            del best[12:]
            found = {b[0] for b in best}
            for x in sorted(own - found): bad(f'grammar/{l} {g["id"]}: own example does not fit the trigger:', B['text'][g['lv']][l][x % BIG])
            if len(best) < 4: few[l].append(f'{g["id"]} {len(best)}')
            made.append(best)
        for k, kn in enumerate(CORE):
            if kn == l: continue
            tables = lambda tb: [{**({'h': [term(c, k).lstrip('~') for c in x['h']]} if x['h'] else {}), 'r': [[term(c, k) for c in r] for r in x['r']]} for x in tb]
            dump(f'{l}/grammar.{kn}.json', [{'id': g['id'], 'lv': g['lv'], 't': g['t'][k], **({'own': g['own']} if g['own'] else {}), 'r': (g['r'] or ['?'] * 8)[k], **({'b': [b[k] for b in g['b']]} if g['b'] else {}), **({'tb': tables(g['tb'])} if g['tb'] else {}), **({'no': g['no']} if g['no'] else {}), **({'g': g['g']} if g['g'] else {}), 'at': made[gi]} for gi, g in enumerate(G)])
            dump(f'{l}/sounds.{kn}.json', [{'id': s['id'], 't': s['t'][k], 'i': [{**x, 'b': x['b'][k]} if 'b' in x else {**x, **tables([x])[0]} if x['k'] == 'T' else x for x in s['i']]} for s in sounds[l]])
    dump('role.json', talks)
    print('  grammar points: ' + '  '.join(f'{l} {len(grammar[l])}' for l in CORE)); few and print('  fewer than 4 examples:', dict(few))
    return out
