"""Grammar analysis of every sentence, needed for "tap any word" and "Why?".

    python3 tools/build.py       writes tools/.cache/todo.json with the sentences that have no analysis yet
    python  tools/parse.py [de]  analyses them (needs spaCy 3.8 with the *_core_*_lg models, and camel-tools for Arabic)
    python3 tools/build.py       again: now with the analysis

Results are kept per text in tools/.cache/nlp.<language>.json, so only new sentences take time.
One token = [start, end, lemma, part of speech, features, relation, head]; Arabic = [word, [[vowelled, lemma, pos, features], ...]]
"""
import json, os, sys, warnings
from multiprocessing import Pool
from pathlib import Path
warnings.simplefilter('ignore')
CACHE = Path(__file__).resolve().parent / '.cache'
MODELS = {'en': 'en_core_web_lg', 'ru': 'ru_core_news_lg', 'es': 'es_core_news_lg', 'fr': 'fr_core_news_lg', 'de': 'de_core_news_lg', 'pt': 'pt_core_news_lg', 'zh': 'zh_core_web_lg'}
def load(p): return json.loads(p.read_text('utf-8')) if p.exists() else {}

def spacy_lang(lang, texts):
    import spacy
    from spacy.tokens import Doc
    nlp = spacy.load(MODELS[lang], exclude=['ner']); out = {}
    def docs():
        for t in texts:
            if lang == 'zh':                                            # keep the word borders of the course
                w = [x for x in t.split('\u200b') if x]; yield Doc(nlp.vocab, words=w, spaces=[False] * len(w))
            else: yield t.replace('\u200b', '')
    if lang == 'zh':
        for t, d in zip(texts, docs()):
            for _, pipe in nlp.pipeline: d = pipe(d)
            pos = 0; row = []
            for w in d: row.append([pos, pos + len(w.text), w.text, w.pos_, w.tag_, w.dep_, w.head.i]); pos += len(w.text)
            out[t] = row
        return out
    for t, d in zip(texts, nlp.pipe(docs(), batch_size=64)):
        out[t] = [[w.idx, w.idx + len(w.text), w.lemma_, w.pos_, str(w.morph), w.dep_, w.head.i] for w in d if not w.is_space]
    return out

def arabic(texts):
    from camel_tools.disambig.mle import MLEDisambiguator
    from camel_tools.tokenizers.word import simple_word_tokenize
    dis = MLEDisambiguator.pretrained('calima-msa-r13', top=12); out = {}
    keep = 'per gen num cas stt asp mod vox prc0 prc1 prc2 prc3 enc0'.split()
    for t in texts:
        row = []
        for x in dis.disambiguate(simple_word_tokenize(t)):
            seen, a = set(), []
            for y in x.analyses:
                q = y.analysis; f = {k: q[k] for k in keep if q.get(k) not in (None, '0', 'na', 'u')}; k = (q['diac'], q['lex'], q['pos'])
                if k in seen: continue
                seen.add(k); a.append([q['diac'], q['lex'], q['pos'], ' '.join(f'{k}={v}' for k, v in f.items()), q.get('gloss', '') or ''])
            row.append([x.word, a])
        out[t] = row
    return out

def work(lang):
    todo = load(CACHE / 'todo.json').get(lang, []); p = CACHE / f'nlp.{lang}.json'; have = load(p); todo = [t for t in todo if t not in have]
    if not todo: return lang, 0
    have.update(arabic(todo) if lang == 'ar' else spacy_lang(lang, todo)); p.write_text(json.dumps(have, ensure_ascii=False, separators=(',', ':')), 'utf-8')
    return lang, len(todo)

if __name__ == '__main__':
    langs = sys.argv[1:] or [*MODELS, 'ar']
    with Pool(min(3, os.cpu_count() or 1), maxtasksperchild=1) as pool:
        for lang, n in pool.imap_unordered(work, langs, chunksize=1): print(lang, n, 'analysed', flush=True)
