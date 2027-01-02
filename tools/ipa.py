"""Pronunciation of English, Spanish, French, German and Portuguese in the signs of the International Phonetic Alphabet.

espeak-ng reads the sentence; its habits (wir = viːɾ, casa = kazæ, happy = hapi, nuit = nyi) are then turned into what dictionaries for learners write
and what our own lessons on sounds teach. tools/say.txt holds the single words that it reads wrong.
In the raw output the stress mark stands directly before the vowel (kˈazæ); place() moves it to the start of the syllable (ˈkazɐ)."""
import re, subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

C = 'bdfɡkhlmnpstvxzçðŋɣɲɾʁʃʎʒʝβθ'                                              # consonants
def _r(*pairs): return [(re.compile(a), b) for a, b in pairs]
RULES = {
    'en': _r((r'(?<!s)w([ˈˌ]?)ɒn(s?)(?!\S)', r'w\1ʌn\2'), ('ɹ', 'r'), ('ɐ', 'ə'), (r'a(?![ɪʊ])', 'æ'), ('ɛ', 'e'), (r'(?<=[ˈˌ])iə', 'ɪə'), (r'(?<![aeɔˈˌ])ɪ(?=ə|(?!\S))', 'i'), (r'(?<!\S)([ˈˌ]?ɪ|kə)ŋ(?=[ˈˌ]?k\S)', r'\1n'), (r'(?<!\S)(fr|w)ʌ([mz])(?!\S)', r'\1ə\2')),
    'es': _r(('ː', ''), ('ʎ', 'ʝ'), ('ɛ', 'e'), (r'(?<=[aeou])ɪ', 'j'), (r'(?<=[aeo])ʊ', 'w'), ('ɪ', 'i'), ('ʊ', 'u'), (r'(?<!\S)([ˈˌ]?)j(?=[ˈˌ]?[aeou])', r'\1ʝ'), (r'(?<![ˈˌ])i(?=[ˈˌ]?[aeou])', 'j'),
             (r'(?<![ˈˌ])u(?=[ˈˌ]?[aeio])', 'w'), (r'n(?=[ˈˌ]?[kɡɣx])', 'ŋ'), (r'd(?!\S)', 'ð'), (r'(?<=[ln])ð', 'd'), (r'r(?!\S)', 'ɾ'), (r'ɡ(?=[ˈˌ]?[nm])', 'ɣ')),
    'fr': _r(('ː', ''), (r'w(?!\S)', 'u'), (r'œ(?!\S)', 'ø'), (r'ɔ(?=z|(?!\S))', 'o'), (r'b(?=[ˈˌ]?[stʃ])', 'p'), (r'(?<!\S)pɛ(?=[ˈˌ]i)', 'pe'),
             (r'y(?=[ˈˌ]?i)', 'ɥ'), (r'(?<![bdfɡkptv][ʁl])y(?=[ˈˌ]?[aeɛœøɔoɑə])', 'ɥ'), (r'(?<=[bdfɡkptv][ʁl])i(?=[ˈˌ]?[aeɛœøɔoɑ])', 'ij'), (r'(?<=\S)i(?=[ˈˌ]?[aeɛœøɔoɑ])', 'j'), (r'(?<![bdfɡkptv][ʁl])u(?=[ˈˌ]?[aeɛiɑ])', 'w'),
             (r'(?<=[' + C + 'j])([ˈˌ]?)ø(?=[nvlpbfɡj]|ʁ(?![oɔ]))', r'\1œ')),
    'pt': _r(('ː', ''), (r'mw([ˈˌ]?)iŋ(?=t)', r'm\1ũj̃'), ('ʊ̃', 'w̃'), ('ɐ̃y', 'ɐ̃j̃'), ('õj', 'õj̃'), (r'eɪŋ(?=s?(?!\S)|z(?!\S))', 'ẽj̃'), (r'eɪ(?:ŋ|m(?=[pb]))', 'ẽ'), (r'([aeiouɛɔ])(?:ŋ|m(?=[pb]))', '\\1\u0303'), (r'(?<=\u0303)(?:ŋ|m(?=[pb]))', ''),
             (r'ɾə(?=[ˈˌ]?[' + C + '])', 'ɾ'), (r'æ(?=s?(?!\S)|z(?!\S))', 'ɐ'), ('æ', 'a'), ('y', 'i'), (r'(?<=[aeiouɛɔ])ʊ', 'w'), (r'(?<=[aeouɛɔɐ])ɪ', 'j'), ('ʊ', 'u'), ('ɪ', 'i'), ('x', 'h'), ('r', 'ɾ'),
             (r'l(?=[ˈˌ]?[' + C + r']|(?!\S))', 'w'), (r'(?<=[' + C + r'])j(?!\S)', 'i'), (r'(?<=[' + C + r'])w(?!\S)', 'u')),
    'de': _r((r'\?\?', 'ʊɾ'), ('ɔø', 'ɔʏ'), ('ɜ', 'ɐ'), ('ɑ(?!\u0303)', 'a'), (r'(?<!a)ɪ(?=[əɐ])', 'i'), (r'y(?![ːˈˌ])', 'ʏ'), ('r', 'ɾ'),
             (r'(?<!\S)([dv]?)([ˈˌ]?)ɛɾ(?!\S)', r'\1\2eːɾ'), (r'(?<!\S)f([ˈˌ]?)ɔɾ(?!\S)', r'f\1oːɾ'), (r'([hʃt])([ˈˌ]?)œɾ(?=t)', r'\1\2øːɾ'),
             (r'(?<!\S)(f|ts|)ɛɾ(?=\S*ˈ)', r'\1ɛɐ̯'), (r'ːɾ(?=[' + C + r']|(?!\S))', 'ːɐ̯'), ('ɾ', 'ʁ'),
             (r'(?<=[bɡ])eː(?=\S)(?<=\S\S\S)', 'ə'), (r'(?<![ˈˌ](?:a|ʊ|ɪ)|[aɪ]ɪ)n(?=[kɡ])', 'ŋ'), (r'(?<=ʊn)(f?)ɛʁ(?=[ˈˌ]?[' + C + '])', r'\1ɛɐ̯'), (r'(?<=[nts])fɛʁ(?=[ˈˌ]?[' + C + '])', 'fɛɐ̯'),
             (r'ɡ(?=[ˈˌ]?[tsʃfkp]|nɪs|lɪç)', 'k'), (r'b(?=[ˈˌ]?[tsʃfkpz]|nɪs|lɪç|lɪŋ)', 'p'), (r'd(?=[ˈˌ]?[tsʃçfkpz]|nɪs|lɪç)', 't')),
}

# The program runs small words together (in the = ɪnðə); every word gets its own place again.
JOINED = {
    'en': _r((r'(?<!\S)(fə|ɪn|ɒn|ɒv|əv|fɹʌm|wɪð|wʌz|ðæt)(ð[əɪ])(?!\S)', r'\1 \2'), (r'(?<!\S)(fəɹ|əv|wʌz|ðˌæn|ðˌæt|nˌɒt|ˌɪn|æt)(ɐ|ən)(?!\S)', r'\1 \2'), (r'(?<!\S)(tə|aɪ|h[ɐæ][dv]|wʊd|həz)(bɪ|ɐm|bɪn|hɐv|tə|nɒt)(?!\S)', r'\1 \2'),
             (r'(?<!\S)(ðeə)(ɹ?)(wˌ?ˈ?ɒz|wˌ?ˈ?ɜːɹ?|[ˌˈ]ɑːɹ?|ˈɪz)(?!\S)', r'\1\2 \3'), (r'(?<!\S)(ˌaʊt|mˈɛnɪ|ʃˌʊd|kˌʊd|wˌʊdənt|mˈʌst|nˌɒt|mˌaɪt|mˌeɪ)h?([əɐ]v)(?!\S)', r'\1 \2'), (r'(?<!\S)(dʌz|dɪd|duː|hɐv)(nˌɒt)(?!\S)', r'\1 \2'),
             (r'(?<!\S)(hˈæz)(biːn)(?!\S)', r'\1 \2'), (r'(?<!\S)ðˌɐtɪt(?!\S)', 'ðˌæt ɪt'), (r'(?<!\S)ɐt(wˈ\w+)(?!\S)', r'ɐt \1'), (r'(?<!\S)(nˈəʊ|ðˈɪs|ðˈæt)(wˈɒn|wˌɒn|mˌɔː)(?!\S)', r'\1 \2'), (r'(?<!\S)(aɪ)(ʃˌɐl)(?!\S)', r'\1 \2'),
             (r'(?<!\S)(aɪv|juːv|wʊd)(hˌæd|hˌæv)(tə)?(?!\S)', r'\1 \2 \3'), (r'(?<!\S)ɪnwˌɪtʃ(?!\S)', 'ɪn wˌɪtʃ'), (r'(?<!\S)(hˌæd|ˌæz)(ɪt|ˌɪz)(?!\S)', r'\1 \2'), (r' {2,}', ' ')),
    'fr': _r((r'(?<!\S)(kɛs|paʁs)k[ˈˌ]?(?=\S*(?<=k|ˈ|ˌ)(?:ə|il|ɛl|ɔ̃|œ̃)z?(?!\S))', r'\1 k'), (r'(?<!\S)tulmˈɔ̃d', 'tu lə mˈɔ̃d'), (r'(?<!\S)tɑ̃zɑ̃tˈɑ̃', 'tɑ̃z ɑ̃ tˈɑ̃')),
    'de': _r((r'(?<!\S)([ˈˌ]?ɛs)([ˈˌ]?ɪst)(?!\S)', r'\1 \2'), (r'(?<!\S)(ɡ[ˈˌ]?ɑːɾ)(n[ˈˌ]?ɪçt)(?!\S)', r'\1 \2')),
    'pt': _r((r'(?<!\S)(dˈesdʒi|pˌaɾæ|ˈɐ̃ŋtʃis|dˌepˈoɪs|lˈɔɡu)k[ˈˌ]?([ij])(?!\S)', r'\1 k\2')),
}

# ---------- rules that need the spelling of the word: w = word, t = its transcription ----------
def _de(w, t):                                                                    # long vowels are long only where the stress is: muˈzeːʊm, ˈaʊto
    if 'ˈ' not in t and 'ˌ' not in t: return t
    a, m, b = t.partition('ˈ') if 'ˈ' in t else t.partition('ˌ')
    return re.sub(r'(?<![ˈˌ])([iyueoøa])ː(?!ɐ)', r'\1', a) + m + re.sub(r'(?<=.)(?<![ˈˌ])([iyueoøa])ː$', r'\1', b)
def _en(w, t):                                                                    # cities ends like city; possible = pɒsəbəl
    if w.endswith('ies'): t = re.sub('ɪz$', 'iz', t)
    return re.sub('ɪb(əl|li)$', r'əb\1', t) if re.search('ibl[ey]$', w) else t
def _fr(w, t):                                                                    # soleil = sɔlɛj but beau = bo, signer = siɲe but dernier = dɛʁnje
    if 'gn' in w: t = re.sub(r'n([ˈˌ]?)j', r'ɲ\1', t)
    if re.search('[éeiau]rer(ai|as|a|ons|ez|ont|ais|ait|ions|iez|aient)$', w): t = re.sub('ʁ([ˈˌ]?)ʁ', r'ʁə\1ʁ', t)
    if not re.search('au|ô', w): t = re.sub(r'o(?=[ˈˌ]?[' + C + r']+(?!\S))(?!z)' if re.search(r'[ˈˌ]o', t) else r'(?!)', 'ɔ', t); t = re.sub(r'(?<![ˈˌ])o(?!z|sj|ˈz|ˈsj|(?!\S)|\u0303)', 'ɔ', t)
    return t
def _pt(w, t): return re.sub(r'(?:lj|l(?=[ˈˌ]?i))(?=[ˈˌ]?[aeiouɐɛɔ])', 'ʎ', t) if 'lh' in w else t
BY_WORD = {'en': _en, 'de': _de, 'fr': _fr, 'pt': _pt}

# ---------- exceptions ----------
def _exceptions():
    read, known = {}, {}                                                          # another spelling for the program to read | the transcription itself
    for s in (Path(__file__).parent / 'say.txt').read_text('utf-8').split('\n'):
        if not s.strip() or s.startswith('#'): continue
        l, _, x = s.partition(' '); w, _, y = x.partition(' = '); w = w.lower().split(); y = y.strip()
        k = next((i for i, x in enumerate(w) if x[0] == '*'), len(w) - 1); near = [(i - k, x.split('|')) for i, x in enumerate(w) if i != k]
        if y.startswith('/'): known.setdefault(l, {}).setdefault(w[k].strip('*'), []).append((near, y.strip('/')))
        else: read.setdefault(l, {})[w[k]] = y
    for d in known.values():
        for x in d.values(): x.sort(key=lambda c: -len(c[0]))                     # the line that names more neighbours comes first
    return read, known
READ, KNOWN = _exceptions()
WORD = re.compile(r"[^\W\d_]+(?:[-'’][^\W\d_]+)*")
ELIDED = {'l': 'l', 'd': 'd', 'qu': 'k', 'j': 'ʒ', 'n': 'n', 's': 's', 't': 't', 'c': 's', 'm': 'm'}          # French l'aspect, qu'Edward
def spell(l, s):
    """the text that the program gets to read"""
    return WORD.sub(lambda m: READ[l].get(m[0].lower(), m[0]), s) if l in READ else s
def _known(l, W, i):
    def near(n, x): return ('^' in x and n == -1 and (i == 0 or W[i - 1][-1] in '.?!:')) or (0 <= i + n < len(W) and W[i + n].rstrip('.?!:') in x)
    w = W[i].rstrip('.?!:'); a, _, b = w.rpartition("'")
    if l == 'fr' and a in ELIDED and (k := _known(l, [b], 0)): return re.sub('^(ˈ?)', r'\1' + ELIDED[a], k)
    return next((y for c, y in KNOWN.get(l, {}).get(w, ()) if all(near(n, x) for n, x in c)), None)
def tidy(l, raw, text):
    r = ' '.join(re.sub(r'\(.*?\)', '', raw).replace('-', '').split())
    for a, b in JOINED.get(l, []) + RULES[l]: r = a.sub(b, r)
    W = [re.sub(r'^[^\w]+', '', re.sub(r'[^\w.?!:]+', '', w) if (w := x.lower()).strip('.?!:')[-1:] != "'" and not re.search(r"\w['-]\w", x) else re.sub(r"[^\w.?!:'-]+", '', w)) for x in text.replace('’', "'").split() if re.search(r'\w', x)]; T = r.split(' ')
    if len(T) > len(W) and len(N := [i for i, w in enumerate(W) if re.search(r'\d', w)]) == 1: W[N[0]:N[0] + 1] = ['0'] * (len(T) - len(W) + 1)          # a number is read as several words
    if len(W) == len(T):
        for i, w in enumerate(W):
            k = _known(l, W, i); w = w.rstrip('.?!:')
            T[i] = ('=' if re.search('[ˈˌ]', T[i]) else '~') + k if k else BY_WORD[l](w, T[i]) if l in BY_WORD else T[i]
    return ' '.join(T)

# ---------- the stress mark belongs before the syllable ----------
PAIR = {'en': 'bdfɡkptθʃs', 'es': 'bdfɡkptβðɣ', 'pt': 'bdfɡkptv', 'fr': 'bdfɡkptv', 'de': 'bdfɡkptvʃ'}          # consonants that can begin a syllable together with l or r
TEAM = {'en': 's[ptk]|tʃ|dʒ', 'de': 'ʃ[ptmnv]|kn|ɡn|kv|tsv|ts|pf'}                 # other sounds that begin a syllable together: ɪnˈsted, ɡəˈʃtɛlt
START = {l: re.compile(rf'(?:(?:{TEAM.get(l, "tʃ|dʒ")}|[{PAIR[l]}])(?:(?<![tdð])l|[rɾʁ])|{TEAM.get(l, "tʃ|dʒ")}|[{C}rɹʁɾ])?[jwɥ]?$') for l in PAIR}
VOWELS = 'aeiouyɑɐɒɔəɛɜɪøœʊʌʏæãẽĩõũỹ'
def place(l, w):
    if w[:1] in '~=': return w[1:].replace('ˈ', 'ˌ') if w[:1] == '~' else w[1:]   # from say.txt (~ = weak in this sentence)
    while m := re.search(rf'([^{VOWELS}ːˈˌ\u0303\u032f]+)([ˈˌ])(?=[{VOWELS}])', w):
        a = '' if not m.start() else m[1][:START[l].search(m[1]).start()]; w = w[:m.start()] + a + m[2] + '\u0001' + m[1][len(a):] + w[m.end():]
    return w.replace('\u0001', '')

def read(voice, lines):
    def one(s): return ' '.join(subprocess.run(['espeak-ng', '-q', '--ipa', '-v', voice, s], capture_output=True, text=True).stdout.split()) if s else ''
    with ThreadPoolExecutor(8) as ex: return list(ex.map(one, lines))
def light(l, w):                                                                  # one strong syllable a word is enough; German and English compounds keep their second one
    if l == 'fr' and 'ˈ' in w:                                                    # the last full syllable, also in rendez-vous and dites-moi
        w = re.sub('[ˈˌ]', '', w); v = [m.start() for m in re.finditer('[aeiouyɑɔɛœø]', w)] or [w.find('ə')]; return place(l, w[:v[-1]] + 'ˈ' + w[v[-1]:])
    if l in ('es', 'pt') and 'ˈ' in w: a, _, b = w.rpartition('ˈ'); w = re.sub('[ˈˌ]', '', a) + 'ˈ' + b
    return w
def ipa(l, raw, text):
    r = ' '.join(light(l, place(l, w)) for w in tidy(l, raw, text).split(' ')) if raw else ''
    return f'/{r}/' if r else ''
