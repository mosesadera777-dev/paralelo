"""Pronunciation guides: pinyin for Chinese, stress marks and Latin letters for Russian, IPA for the languages in Latin letters."""
import logging, re, subprocess, warnings
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
warnings.simplefilter('ignore')

# readings the dictionary gets wrong or writes without the light tone ("x" = light tone word list)
ZH_FIX = """喜欢 xǐ huan|衣服 yī fu|眼睛 yǎn jing|头发 tóu fa|窗户 chuāng hu|学生 xué sheng|先生 xiān sheng|太太 tài tai|消息 xiāo xi|钥匙 yào shi|葡萄 pú tao|漂亮 piào liang|便宜 pián yi|暖和 nuǎn huo|打扮 dǎ ban|打听 dǎ ting|商量 shāng liang|关系 guān xi|客气 kè qi|力气 lì qi|知识 zhī shi|休息 xiū xi|麻烦 má fan|耳朵 ěr duo|胳膊 gē bo|月亮 yuè liang|石头 shí tou|舌头 shé tou|骨头 gǔ tou|师傅 shī fu|大夫 dài fu|护士 hù shi|觉得 jué de|记得 jì de|值得 zhí de|舍得 shě de|咳嗽 ké sou|收拾 shōu shi|招呼 zhāo hu|热闹 rè nao|糊涂 hú tu|清楚 qīng chu|规矩 guī ju|道理 dào li|主意 zhǔ yi|行李 xíng li|笑话 xiào hua|亲戚 qīn qi|姑娘 gū niang|生意 shēng yi|脾气 pí qi|运气 yùn qi|答应 dā ying|佩服 pèi fu|委屈 wěi qu|打算 dǎ suàn|琢磨 zuó mo|折腾 zhē teng|唠叨 láo dao|吩咐 fēn fu|嘱咐 zhǔ fu|在乎 zài hu|多得多 duō de duō
谢谢 xiè xie|妈妈 mā ma|爸爸 bà ba|爷爷 yé ye|奶奶 nǎi nai|姐姐 jiě jie|名字 míng zi|东西 dōng xi|时候 shí hou|朋友 péng you|告诉 gào su
事情 shì qing|明白 míng bai|聪明 cōng ming|多少 duō shao|早上 zǎo shang|晚上 wǎn shang|昨晚 zuó wǎn|丈夫 zhàng fu|舒服 shū fu|不好意思 bù hǎo yì si|意思 yì si|起来 qǐ lai
看起来 kàn qǐ lai|笑起来 xiào qǐ lai|出来 chū lai|知道 zhī dào|还是 hái shi|还要 hái yào|还长 hái cháng|还回去 huán huí qu|时长 shí cháng|长达 cháng dá|十一 shí yī|白白地 bái bái de|这儿 zhè r|得到 dé dào
兼得 jiān dé|说得好 shuō de hǎo|变得 biàn de|一会儿 yí huì r|长长的 cháng cháng de|人不可貌相 rén bù kě mào xiàng|兄弟 xiōng di|嗓子 sǎng zi|孩子 hái zi|妻子 qī zi|客户 kè hù|故事 gù shi|地方 dì fang|认识 rèn shi|漂亮 piào liang|便宜 pián yi|麻烦 má fan"""
ZH_SPLIT = '我 穷|我 读|人 会|这 是|真 让人|不 做好|好 几天|我 弟弟|还 什么|太 牛 了|太 好 了|太 重|太 小|太 早|新 手机|没 睡好|睡 得|张开 嘴|很 吃|讲 价|有 机油|大 房子|才 会|才 明白|会 想|别 算|旧 墙|堵 墙|两 晚|开 了 门|笑 了 起来|从 那 以后|两 天|两 年'.split('|')
ZH_JOIN = '道过歉 合上 听一听 还回去 还长 时长 长达 十一 这儿 白白地 长长的 人不可貌相 一座 一只 一杯 一块 一个 一本 一条 一把 一位 一次 一句 一支 一部 一堵 这只 弄丢 喝着 笑着 坐着'.split()
ZH_APART = {x.replace(' ', ''): x.split() for x in ('喝 水|喝 咖啡|多 喝 水|我 想 订|非常 感谢|要 点|再 要|还 要|太 重|太 好|太 小|太 牛|很 小|很 甜|很 晚|没 睡|真 会|祝 您|我 会|打 电话|去 看 房|'
    '只 在|吃 药|在 家|做 饭|不 包|拿 错|拿 走|带 回|带 上|有 虫|小 房子|小 杯|走 路|签 两年|认真 对待|竞争 对手|待 在 家里|晚 一点|总 有 一天|面 对 面|那样 的话|吃 了|去 了|喝 了|不 到|会 学|会 说|脑子 里|花园 里|书 里|夜 里').split('|')}
ZH_APART.update({'首歌': ['首', '歌'], '本书': ['本', '书'], '封信': ['封', '信'], '杯茶': ['杯', '茶'], '个词': ['个', '词']})
ZH_COUNT = re.compile('(一整|一|两|三|四|五|六|七|八|九|十|二十|三十|四十|八百|几|这|那|每|第一|第二)(个|只|杯|块|条|本|把|位|座|部|堵|辆|棵|家|件|句|章|页|步|年|天|周|岁|遍|次|套|项|楼|片|阵|种|批|夜|分钟)$')
NAMES = {'妮娜': 'Nīnà', '索菲亚': 'Suǒfēiyà', '奥马尔': 'Àomǎ’ěr', '丹尼尔': 'Dānní’ěr', '莱拉': 'Láilā', '阿米娜': 'Āmǐnà', '巴黎': 'Bālí', '柏林': 'Bólín', '罗马': 'Luómǎ', '巴西': 'Bāxī'}
def tone(syl):
    for i, marks in enumerate(('āēīōūǖ', 'áéíóúǘ', 'ǎěǐǒǔǚ', 'àèìòùǜ'), 1):
        if any(c in marks for c in syl): return i
    return 4 if syl == 'ge' else 0

HAN = lambda c: '\u4e00' <= c <= '\u9fff'
_zh = {}
def _load():
    if _zh: return
    import jieba; jieba.setLogLevel(logging.ERROR)
    from pypinyin import lazy_pinyin, Style, load_phrases_dict
    fix = [x.split(' ', 1) for x in ZH_FIX.replace('\n', '|').split('|') if x.strip()]
    load_phrases_dict({w: [[y] for y in p.split()] for w, p in fix})
    for w in [w for w, _ in fix] + ZH_JOIN + list(NAMES): jieba.add_word(w, 90000)
    for w in ZH_SPLIT: jieba.suggest_freq(tuple(w.split()), True)
    _zh.update(cut=jieba.cut, py=lambda w: lazy_pinyin(w, style=Style.TONE))
KNOWN = set()                                                               # filled by build.py: every Chinese word of the course; words outside it are cut into known ones
def pieces(w):
    n = len(w)
    if n < 2 or w in KNOWN or w in NAMES or w in ZH_JOIN or not KNOWN or not all(map(HAN, w)): return [w]
    best = [None] * (n + 1); best[0] = (0, [])
    for i in range(n):
        for j in range(i + 1, n + 1):
            x = w[i:j]; c = 1 if x in KNOWN or x in NAMES or all(k in '一二三四五六七八九十百千万零两' for k in x) else 4 if j == i + 1 else None
            if c and best[i] and (best[j] is None or best[i][0] + c < best[j][0]): best[j] = (best[i][0] + c, best[i][1] + [x])
    return best[n][1] if best[n][0] <= max(2, n) else [w]
P = str.maketrans('，。！？：；、（）“”《》—', ',.!?:;,()""""–')
def pinyin(s, words=None):
    """one sentence -> (the same with invisible word borders, its pinyin). Words can be given with | between them."""
    _load()
    if words is None: words = s.split('|') if '|' in s else s.split() if ' ' in s else [z for w in _zh['cut'](s.replace(' ', '')) for y in ZH_APART.get(w, [w]) for z in pieces(y)]
    flat = []                                                   # [character, syllable, starts a word]
    for w in words:
        syl = [NAMES[w]] if w in NAMES else _zh['py'](w) if all(map(HAN, w)) else [w]
        cut = (m := ZH_COUNT.match(w)) and w not in ('这个', '那个', '每个', '每天', '每年') and len(m[1])      # yì bēi, liǎng nián: number and counter apart
        for k, y in enumerate(syl): flat.append([w[k] if len(syl) == len(w) else w, {'得': 'de', '地': 'de', '还': 'hái', '长': 'cháng'}.get(w, y), k == 0 or k == cut])
    for k, (c, y, _) in enumerate(flat):                        # tone changes of 一 and 不
        nxt = flat[k + 1] if k + 1 < len(flat) else None; prev = flat[k - 1][0] if k else ''
        if not nxt or not HAN(nxt[0][0]): continue
        if c == '不' and tone(nxt[1]) == 4: flat[k][1] = 'bú'
        if c == '一' and prev not in ('第', '十', '期', '九', '百'): flat[k][1] = 'yí' if tone(nxt[1]) == 4 else 'yì'
    py = ''
    for c, y, first in flat:
        if first: py += ' ' + y
        else: py += ('’' if re.match('[aeoāáǎàēéěèōóǒò]', y) else '') + y
    py = py.translate(P).strip()
    py = re.sub(r'\s+([,.!?:;)]|……)', r'\1', py); py = re.sub(r'"\s*(.*?)\s*"', r'"\1"', py)
    if s[-1:] in '。！？”' and s: py = re.sub(r'(^"?|[.!?] |[.!?]" "|: ")([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])', lambda m: m.group(1) + m.group(2).upper(), py)
    return '\u200b'.join(words), py

RU = dict(zip('абвгдежзийклмнопрстуфхцчшщъыьэю', 'a b v g d e zh z i y k l m n o p r s t u f kh ts ch sh shch _ y ’ e yu'.split())); RU.update({'я': 'ya', 'ё': 'yo', 'ъ': ''})
_ru = {}
FIX_RU = (('б+ольшим +умом', 'больш+им ум+ом'), ('б+ольшим ум+ом', 'больш+им ум+ом'))
def accent(s):
    """Russian text -> the same with + before every stressed vowel"""
    if not _ru:
        from silero_stress import load_accentor
        _ru['a'] = load_accentor()
    s = _ru['a'](s)
    for a, b in FIX_RU: s = s.replace(a, b)
    return s
def marks(s):
    one = lambda m: m[0].replace('+', '') if len(re.findall('[аеёиоуыэюя]', m[0].lower())) < 2 else m[0]        # no mark on words of one syllable
    return re.sub(r'\+([аеиоуыэюяАЕИОУЫЭЮЯ])', '\\1\u0301', re.sub(r'\+([ёЁ])', r'\1', re.sub('[А-Яа-яЁё+]+', one, s)))
def latin(s):
    """Russian with + before stressed vowels -> Latin letters"""
    V = 'аеёиоуыэюя'
    def word(m):
        w = m.group(0); many = sum(c.lower() in V for c in w) > 1; r = ''; stress = False; prev = ''
        for c in w:
            if c == '+': stress = many; continue
            k = c.lower(); t = RU.get(k, k)
            if k == 'е' and (not prev or prev in V + 'ъь'): t = 'ye'
            if stress and k in V: t = t[:-1] + t[-1] + '\u0301'; stress = False
            r += t.capitalize() if c.isupper() else t; prev = k
        for a, b in (('yego', 'yevo'), ('segódnya', 'sevódnya'), ('Segódnya', 'Sevódnya'), ('Chto', 'Shto'), ('chto', 'shto'), ('konéchno', 'konéshno'), ('Konéchno', 'Konéshno')): r = r.replace(a, b)
        return re.sub(r'(ogo|ego|ógo|égo|ogó|egó|o\u0301go|e\u0301go|ogo\u0301|ego\u0301)$', lambda x: x.group(0).replace('g', 'v') if len(w) > 4 and not w.lower().replace('+', '').endswith('много') else x.group(0), r)
    return re.sub(r'[А-Яа-яЁё+]+', word, s)

# espeak writes the stress mark before the vowel (pˈan); the usual place is before the syllable (ˈpan)
CON = 'bdfɡghkmnpstvxzçðŋɟɣɲɹɾʀʁʃʎʒʝβθrlwjɥɱɭɫʔ'
def _place(w):
    w = re.sub(rf'^([{CON}ːʲ]+)([ˈˌ])', r'\2\1', w.replace('-', ''))
    return re.sub(rf'((?:tʃ|dʒ|dz|ts|pf|[{CON}])?[jwɥɹɾʁrl]?)([ˈˌ])', r'\2\1', w) if not re.match(r'[ˈˌ]', w) or re.search(r'.[ˈˌ]', w) else w
def ipa(voice, lines):
    def one(s):
        if not s: return ''
        r = subprocess.run(['espeak-ng', '-q', '--ipa', '-v', voice, s], capture_output=True, text=True).stdout
        r = ' '.join(_place(w) for w in re.sub(r'\(.*?\)', '', r).split()); return f'/{r}/' if r else ''
    with ThreadPoolExecutor(8) as ex: return list(ex.map(one, lines))
