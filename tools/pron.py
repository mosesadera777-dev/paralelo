"""Pronunciation guides: pinyin for Chinese, stress marks and Latin letters for Russian, IPA for the languages in Latin letters."""
import logging, re, subprocess, warnings
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
warnings.simplefilter('ignore')

# readings the dictionary gets wrong or writes without the light tone ("x" = light tone word list)
ZH_FIX = """喜欢 xǐ huan|入行 rù háng|睡不着 shuì bu zháo|扫地 sǎo dì|地上 dì shang|列宁格勒 liè níng gé lè|得好 de hǎo|衣服 yī fu|眼睛 yǎn jing|头发 tóu fa|窗户 chuāng hu|学生 xué sheng|先生 xiān sheng|太太 tài tai|消息 xiāo xi|钥匙 yào shi|葡萄 pú tao|漂亮 piào liang|便宜 pián yi|暖和 nuǎn huo|打扮 dǎ ban|打听 dǎ ting|商量 shāng liang|关系 guān xi|客气 kè qi|力气 lì qi|知识 zhī shi|休息 xiū xi|麻烦 má fan|耳朵 ěr duo|胳膊 gē bo|月亮 yuè liang|石头 shí tou|舌头 shé tou|骨头 gǔ tou|师傅 shī fu|大夫 dài fu|护士 hù shi|觉得 jué de|记得 jì de|值得 zhí de|舍得 shě de|咳嗽 ké sou|收拾 shōu shi|招呼 zhāo hu|热闹 rè nao|糊涂 hú tu|清楚 qīng chu|规矩 guī ju|道理 dào li|主意 zhǔ yi|行李 xíng li|笑话 xiào hua|亲戚 qīn qi|姑娘 gū niang|生意 shēng yi|脾气 pí qi|运气 yùn qi|答应 dā ying|佩服 pèi fu|委屈 wěi qu|打算 dǎ suàn|琢磨 zuó mo|折腾 zhē teng|唠叨 láo dao|吩咐 fēn fu|嘱咐 zhǔ fu|在乎 zài hu|多得多 duō de duō
谢谢 xiè xie|妈妈 mā ma|爸爸 bà ba|倒霉 dǎo méi|价钱 jià qian|走得到 zǒu de dào|落下去 luò xià qù|落下 luò xià|落了下去 luò le xià qù|扑倒 pū dǎo|爹爹 diē die|正月 zhēng yuè|爷爷 yé ye|奶奶 nǎi nai|姐姐 jiě jie|名字 míng zi|东西 dōng xi|时候 shí hou|朋友 péng you|告诉 gào su
事情 shì qing|明白 míng bai|聪明 cōng ming|多少 duō shao|早上 zǎo shang|晚上 wǎn shang|昨晚 zuó wǎn|丈夫 zhàng fu|舒服 shū fu|不好意思 bù hǎo yì si|意思 yì si|起来 qǐ lai
看起来 kàn qǐ lai|笑起来 xiào qǐ lai|出来 chū lai|知道 zhī dào|还是 hái shi|还要 hái yào|还长 hái cháng|还回去 huán huí qu|时长 shí cháng|长达 cháng dá|十一 shí yī|白白地 bái bái de|这儿 zhè r|得到 dé dào
看看 kàn kan|等等 děng deng|想想 xiǎng xiang|说说 shuō shuo|聊聊 liáo liao|试试 shì shi|听听 tīng ting|尝尝 cháng chang|问问 wèn wen|走走 zǒu zou|坐坐 zuò zuo|谈谈 tán tan|哥哥 gē ge|妹妹 mèi mei|姑姑 gū gu|叔叔 shū shu|婶婶 shěn shen|舅舅 jiù jiu|宝宝 bǎo bao|星星 xīng xing|娃娃 wá wa
肚子 dù zi|照片 zhào piàn|用处 yòng chù|冠词 guàn cí|定冠词 dìng guàn cí|切成 qiē chéng|当回事 dàng huí shì|多长时间 duō cháng shí jiān|长时间 cháng shí jiān|大学生 dà xué shēng|有时候 yǒu shí hou|什么时候 shén me shí hou|小时候 xiǎo shí hou|早上好 zǎo shang hǎo|晚上好 wǎn shang hǎo|打招呼 dǎ zhāo hu|称呼 chēng hu|抽屉 chōu ti|帐篷 zhàng peng|合同 hé tong|应付 yìng fu|啰唆 luō suo|苗条 miáo tiao|底下 dǐ xia|里边 lǐ bian|外边 wài bian|那边 nà bian|这边 zhè bian|左边 zuǒ bian|右边 yòu bian|旁边 páng biān|老实 lǎo shi|部分 bù fen|困难 kùn nan|爱人 ài ren|福气 fú qi|快活 kuài huo|指甲 zhǐ jia|价钱 jià qian|任务 rèn wu|大拇指 dà mu zhǐ|玻璃杯 bō li bēi|妻子 qī zi|别人 bié ren
对不起 duì bu qǐ|差不多 chà bu duō|听不懂 tīng bu dǒng|看不懂 kàn bu dǒng|听不清 tīng bu qīng|看不惯 kàn bu guàn|舍不得 shě bu de|经不起 jīng bu qǐ|行不通 xíng bu tōng|意想不到 yì xiǎng bu dào|要不是 yào bu shì|拿不准 ná bu zhǔn|帮不了 bāng bu liǎo|忘不了 wàng bu liǎo|受不了 shòu bu liǎo|买不起 mǎi bu qǐ|算不上 suàn bu shàng|来不及 lái bu jí|了不起 liǎo bu qǐ|用不着 yòng bu zháo|笑一笑 xiào yi xiào|试一试 shì yi shì|想一想 xiǎng yi xiǎng|听一听 tīng yi tīng|看一看 kàn yi kàn|学生证 xué sheng zhèng|待会儿 dāi huì r|外甥 wài sheng|灯笼 dēng long|散散步 sàn san bù|聊聊天 liáo liao tiān|点点头 diǎn dian tóu|摇摇头 yáo yao tóu|帮帮我 bāng bang wǒ|兼得 jiān dé|说得好 shuō de hǎo|变得 biàn de|一会儿 yí huì r|长长的 cháng cháng de|人不可貌相 rén bù kě mào xiàng|兄弟 xiōng di|嗓子 sǎng zi|孩子 hái zi|妻子 qī zi|客户 kè hù|故事 gù shi|地方 dì fang|认识 rèn shi|漂亮 piào liang|便宜 pián yi|麻烦 má fan"""
ZH_SPLIT = '拔 出来|睁开 眼睛|从 树林|外婆 家|吞 了 下去|只 要 了|摔断 了|摔断 了 腿|很 亮|今晚 会|天 一 亮|扑倒 在|落 下去|我 穷|买 马|我 读|人 会|这 是|真 让人|不 做好|好 几天|我 弟弟|还 什么|太 牛 了|太 好 了|太 重|太 小|太 早|新 手机|没 睡好|睡 得|张开 嘴|很 吃|讲 价|有 机油|大 房子|才 会|才 明白|会 想|别 算|旧 墙|堵 墙|两 晚|开 了 门|笑 了 起来|从 那 以后|两 天|两 年'.split('|')
ZH_JOIN = '走得到 道过歉 合上 听一听 还回去 还长 时长 长达 十一 这儿 白白地 长长的 人不可貌相 一座 一只 一杯 一块 一个 一本 一条 一把 一位 一次 一句 一支 一部 一堵 这只 弄丢 喝着 笑着 坐着'.split()
ZH_APART = {x.replace(' ', ''): x.split() for x in ('喝 水|喝 咖啡|多 喝 水|我 想 订|非常 感谢|要 点|再 要|太 重|太 好|太 小|太 牛|很 小|很 甜|很 晚|没 睡|真 会|祝 您|我 会|打 电话|去 看 房|'
    '只 在|吃 药|在 家|做 饭|不 包|拿 错|拿 走|带 回|带 上|有 虫|小 房子|小 杯|走 路|签 两年|认真 对待|竞争 对手|待 在 家里|晚 一点|总 有 一天|面 对 面|那样 的话|吃 了|去 了|喝 了|不 到|会 学|会 说|脑子 里|花园 里|书 里|夜 里').split('|')}
ZH_APART.update({'首歌': ['首', '歌'], '本书': ['本', '书'], '封信': ['封', '信'], '杯茶': ['杯', '茶'], '个词': ['个', '词']})
ZH_COUNT = re.compile('(一整|半|好几|几|这|那|每|哪|某|另一|(?:第|好)?[一二两三四五六七八九十百]+[多几]?|几十)(个|盘|级|圈|袋|只|杯|块|条|本|把|位|座|部|堵|辆|棵|家|件|句|章|页|步|年|天|周|岁|遍|次|套|项|楼|片|阵|种|批|夜|分钟|段|轮|颗|度|幅|碗|瓶|双|张|条|座|篇|首|间|堆|声|口|阵|代人|世纪|年代|公里|块钱|点|号|枚)$')
NAMES = {'巴什基尔': 'Bāshíjī’ěr', '妮娜': 'Nīnà', '索菲亚': 'Suǒfēiyà', '奥马尔': 'Àomǎ’ěr', '丹尼尔': 'Dānní’ěr', '莱拉': 'Láilā', '阿米娜': 'Āmǐnà', '巴黎': 'Bālí', '柏林': 'Bólín', '罗马': 'Luómǎ', '巴西': 'Bāxī'}
ZH_GAP = {x.replace(' ', ''): x.split() for x in """很 快|年 复 一 年|走 得 到|你 好|您 好|很 少|不 难|更 好|早上 好|晚上 好|不 好意思|什么 时候|怎么 办|所有 人|从来 不|从来 没有|从来 没|吃 晚饭|打 招呼|电话 号码|工作 人员|同 一 个|好 极了|妙 极了|有些 人|上 个 月|下 个 月|上 个 星期|有 意思|有 道理|房东 太太|也 就是 说|帮帮 我|世界 各地|全国 各地|解决 办法|有 时候
多 长 时间|没 什么|没 问题|是 不 是|有 没 有|比如 说|旅途 愉快|踢 足球|受 欢迎|说 实话|弹 钢琴|跳蚤 市场|侦探 小说|有 价值|严格 说来|动 脑子|绝 不会|十字 路口|某 件 事|不 诚实|自我 介绍|航空 公司|能 看懂|职业 生涯|图表 说明|文字 游戏|全 世界|紧急 情况|气候 变化|搜索 引擎|人工 智能|一 代 人
得出 结论|自然 灾害|移居 国外|细微 差别|不可 避免|喜剧 演员|好 几 个|其他 人|公共 汽车|学 法语|兄弟 姐妹|老 房子|热 汤面|吃 水果|太阳 升|老 样子|晒 太阳|白 衬衫|很 久 以前|留 胡子|白 胡子|亲身 经历|别 忘了|一月 底|贵重 物品|生日 蛋糕|小 女孩|不 礼貌|新年 快乐|不会 错|大年 初一|任何 人|上班 时间
有 一 次|研究 人员|不 耐烦|物价 上涨|奥斯曼 帝国|暂缓 执行|仔细 听|不是 故意|最佳 时机|说 真的|真实 情况|聚在 一起|没 想到|大 程度|七十 年代|赶 时间|公平 贸易|万 公顷|挑 毛病|长 时间|镇民 大会|事实 胜于 雄辩|深浅 不同|落成 典礼|最 出色|闭上 眼睛|后 半辈子|奇怪 的 是|一切 照旧|当 回 事|干 什么|伤心 事|毫无 根据|有 学问
环顾 四周|村里 人|静水 流|鱼 与 熊掌|随处 可见|坏 主意|道过 歉|一去 不 复返 了|国家 元首|记录 下来|十 块 钱|看完 书|活到 老|学到 老|打 灯笼|打 电话|还 回去|物 以 类 聚|人 以 群 分|为 人 所 知|人 心 齐|泰山 移|三 分 之 一|百分 之 十|百分 之 四|说 起来|大 小|买 卖""".replace('\n', '|').split('|')}
ZH_CAP = set("""黄河 孟姜女 朱哈 巴格达 帕霍姆 小梅 埃及 林肯 肯尼亚 中国 安娜 纳斯尔丁 卡洛斯 埃塞俄比亚 弗莱明 斯宾塞 荷兰 洪堡 阿图雷 雅克 开罗 内罗毕 墨西哥 德国 法国 桑托斯 保罗 摩洛哥 朱莉娅 莫斯科 卡里姆 挪威 克莱因 哈达德 维克托 诺拉 里斯本 里昂 日内瓦 西班牙 丹麦 俄罗斯 那不勒斯 珀西 路易 巴斯德 葡萄牙 阿姆斯特丹 奥斯曼 哈勒姆 土耳其 日本 保加利亚
奥卡福 列宁格勒 尼古拉 埃琳娜 葛底斯堡 爱德华 亚伯拉罕 英国 新西兰 约旦河 西播列 示播列 美国 北京 上海 中文 汉语 普通话 英语 法语 俄语 德语 西班牙语 葡萄牙语 阿拉伯语 阿拉伯 意大利 埃弗里特 优素福 卢卡斯 瓦维洛夫 亚历山大 黎凡特 克拉拉 萨米尔 维克多 埃里克 伊琳娜 科斯塔 奎斯特 阿米尔 拉斐尔 斯特丽 尤莉娅
奥里诺科河 毛利 毛利人 怀唐伊 英国人 中国人 法国人 俄罗斯人 以法莲 欧洲 非洲 亚洲 美洲 伦敦 纽约 马德里 莫扎特 圣彼得堡 长城 泰山 春节 圣诞节 元旦 新年""".split())
ZH_GE = {'个人', '个性', '个子', '高个子', '个别', '个体', '整个', '各个', '个个'}
ZH_ER = {'儿', '女儿', '婴儿', '幼儿', '孤儿', '新生儿', '婴幼儿'}                 # 儿 is a syllable of its own only here
ZH_ONE = {'地': 'de', '还': 'hái', '谁': 'shéi', '个': 'ge', '教': 'jiāo', '切': 'qiē', '待': 'dāi', '调': 'tiáo', '挣': 'zhèng', '着': 'zhe'}       # words of one character
def heard(w, a, b):
    """how a word of one character sounds here; a = the words before it, b = the words after it"""
    p, n = a[-1] if a else '', b[0] if b else ''
    if w == '得': return 'děi' if not p or not HAN(p[0]) or p[-1] == '们' or p in '我 你 您 他 她 它 谁 人 大家 都 还 就 也 又 只 先 总 以前 之后 必须 可能 所有人 每个人'.split() else 'de'
    if w == '地' and (p in ('的', '扫', '拖') or n[:1] in tuple('。，！？；：”') or p[:1] in tuple('。，！？；：“') or n in ('上', '里', '下', '啊', '吗', '呢', '吧')) and (p or n): return 'dì'       # land, floor ; 慢慢地走: de
    if w == '种': return 'zhǒng' if p[-1:] in tuple('这那哪几两一二三四五六七八九十百千万亿每各某多另、') or n in ('种', '类', '、') or not p else 'zhòng'
    if w == '当' and n == '路费': return 'dàng'
    if w == '长': return 'zhǎng' if (n.startswith('什么') or n in ('得', '了', '什么', '出', '满', '着', '高', '成', '在')) and p and HAN(p[0]) and p not in ('太', '很', '更', '最', '不', '那么', '这么') else 'cháng'
    if w == '发' and p == '了' and a[-2:-1] == ['理']: return 'fà'
    if w == '干' and n in ('面包', '衣服', '毛巾'): return 'gān'
    if w == '系' and n in ('着', '上', '好', '了'): return 'jì'
    if w == '弹' and HAN((n or ' ')[0]): return 'tán'
    if w == '为' and (n in ('盼', '人', '荣') or '所' in b[:6]): return 'wéi'
    if w == '只' and (p[-1:] in tuple('这那哪几两一三四五六七八九十每另半整') or (p, n) == ('、', '、')): return 'zhī'
    if w == '觉' and p.startswith('睡'): return 'jiào'
    return ZH_ONE.get(w)
def tone(syl):
    for i, marks in enumerate(('āēīōūǖ', 'áéíóúǘ', 'ǎěǐǒǔǚ', 'àèìòùǜ'), 1):
        if any(c in marks for c in syl): return i
    return 4 if syl in ('ge', 'Ge') else 0

HAN = lambda c: '\u4e00' <= c <= '\u9fff'
_zh = {}
def _load():
    if _zh: return
    import jieba; jieba.setLogLevel(logging.ERROR)
    from pypinyin import lazy_pinyin, Style, load_phrases_dict
    fix = [x.split(' ', 1) for x in ZH_FIX.replace('\n', '|').split('|') if x.strip()]
    load_phrases_dict({w: [[y] for y in p.split()] for w, p in fix})
    for w in [w for w, _ in fix] + ZH_JOIN + list(NAMES): jieba.add_word(w, 90000)
    for w in KEEP: len(w) > 1 and jieba.add_word(w)
    for w in ZH_CAP: jieba.add_word(w, 90000)
    for w in ZH_SPLIT: jieba.suggest_freq(tuple(w.split()), True)
    _zh.update(cut=lambda s: jieba.cut(s, HMM=False), py=lambda w: lazy_pinyin(w, style=Style.TONE))
KEEP = set()                                                                # filled by build.py: content/words/zh.txt, words that are never cut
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
CUT = {}                                                                    # lines of poems and songs whose words, and rare readings, are written by hand: 白日|依|山|尽=jìn，
VERSE = {}                                                                  # line of a song or poem -> does a sentence begin here?
def given(cell):
    """白日|依|山|尽=jìn， -> the plain line; its words and readings are remembered"""
    words, read = [], {}
    for x in cell.split('|'):
        m = re.match('([\u4e00-\u9fff]+)(?:=([^，。！？；：、]+))?(.*)$', x)
        if not m: words.append(x); continue
        if m[2]: read[len(words)] = m[2].split()
        words += [m[1], *m[3]]
    s = ''.join(words); CUT[s] = words, read; return s
P = str.maketrans('，。！？：；、（）“”《》—', ',.!?:;,()""""–')
def pinyin(s, words=None):
    """one sentence -> (the same with invisible word borders, its pinyin). Words can be given with | between them."""
    _load(); read = {}
    if words is None and s in CUT: words, read = CUT[s]
    if words is None: words = s.split('|') if '|' in s else s.split() if ' ' in s else [z for w in _zh['cut'](s.replace(' ', '')) for y in ZH_APART.get(w, [w]) for z in pieces(y)]
    flat = []                                                   # [character, syllable, starts a word]
    for i, w in enumerate(words):
        syl = read[i] if i in read else [NAMES[w]] if w in NAMES else _zh['py'](w) if all(map(HAN, w)) else [w]
        cut = {len(m[1])} if (m := ZH_COUNT.match(w)) and w not in ('这个', '那个', '每个', '哪个', '某个', '每天', '每年', '一点') else set()      # yì bēi, liǎng nián: number and counter apart
        if w in ZH_GAP: n = 0; cut = {n := n + len(x) for x in ZH_GAP[w]}
        elif len(w) == 3 and w[0] == w[2] and w[1] in '不一了': cut = {1, 2}                                          # qù bu qù, shì yi shì
        if len(syl) == len(w) > 1:
            if w[-1] == '儿' and w not in ZH_ER and i not in read: syl[-1] = 'r'                                                        # nǎr, yìdiǎnr
            if '个' in w and w not in ZH_GE: syl[w.index('个')] = 'ge'                                                 # the counter is light: yí ge, zhège
            if m and m[2] == '只': syl[-1] = 'zhī'
        elif i not in read and len(w) == 1 and (y := heard(w, words[max(0, i - 2):i], words[i + 1:i + 8])): syl = [y]
        if w in ZH_CAP: syl[0] = syl[0].capitalize()
        syl = [{'yí': 'yī', 'yì': 'yī', 'bú': 'bù'}.get(y, y) if len(syl) == len(w) and w[k] in '一不' else y for k, y in enumerate(syl)]
        for k, y in enumerate(syl): flat.append([w[k] if len(syl) == len(w) else w, y, k == 0 and not (w == '们' and i and HAN(words[i - 1][0])) or k in cut, k and k == len(w) - 1])      # 农民 们: nóngmínmen
    for k, (c, y, _, end) in enumerate(flat):                   # tone changes of 一 and 不; 第一, 星期一, 万一 keep yī
        nxt = flat[k + 1] if k + 1 < len(flat) else None; prev = flat[k - 1][0] if k else ''
        if not nxt or not HAN(nxt[0][0]): continue
        if c == '不' and y != 'bu' and tone(nxt[1]) == 4: flat[k][1] = 'bú'
        if c == '不' and prev and prev == nxt[0] and flat[k - 1][2]: flat[k][1] = 'bu'                                                   # qù bu qù
        if c == '一' and y != 'yi' and not end and prev not in ('第', '十', '期', '九', '百', '初') and nxt[0] != '月': flat[k][1] = 'yí' if tone(nxt[1]) == 4 else 'yì'
    py = ''
    for c, y, first, _ in flat:
        if first: py += ' ' + y
        else: py += ('’' if re.match('[aeoāáǎàēéěèōóǒò]', y) else '') + y
    py = py.translate(P).strip()
    py = re.sub(r'\s+([,.!?:;)]|……)', r'\1', py); py = re.sub(r'"\s*(.*?)\s*"', r'"\1"', py)
    if s in VERSE: py = py[:1].upper() + py[1:] if VERSE[s] else py
    elif s[-1:] in '。！？”' and s: py = re.sub(r'(^"?|[.!?] "?|[.!?]" "|: ")([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])', lambda m: m.group(1) + m.group(2).upper(), py)
    return '\u200b'.join(words), py

RU = dict(zip('абвгдежзийклмнопрстуфхцчшщъыьэю', 'a b v g d e zh z i y k l m n o p r s t u f kh ts ch sh shch _ y ’ e yu'.split())); RU.update({'я': 'ya', 'ё': 'yo', 'ъ': ''})
_ru = {}
RU_LET = '[А-Яа-яЁё+]+'
def _fixes():
    out = {}
    for n, line in enumerate((Path(__file__).parent / 'stress-ru.txt').read_text('utf-8').splitlines()):
        w = re.sub('(.)\u0301', r'+\1', line.split('#')[0]).split()
        for i, x in enumerate(w):
            if '+' in x or x[0] == '-': out.setdefault(x.lower().replace('+', '').strip('-'), []).append((n, i, [y.lower().replace('+', '').strip('-') if len(y) > 1 else y for y in w], x.strip('-').lower()))
    return out
FIX_RU = _fixes()
def _readings(s):
    """the corrections of stress-ru.txt"""
    at = [(m.start(), m.end(), m[0].lower().replace('+', '')) for m in re.finditer(RU_LET, s)]; w = ['^', *(x for *_, x in at), '$']; new = {}
    for j, x in enumerate(w):
        for n, i, want, form in FIX_RU.get(x, ()):
            a = j - i
            if a >= 0 and a + len(want) <= len(w) and all(y in ('*', w[a + k]) for k, y in enumerate(want)): new[j - 1] = form
    for j in sorted(new, reverse=True):
        a, b, _ = at[j]; old = s[a:b].replace('+', ''); f = new[j]; k = f.find('+')
        s = s[:a] + (old if k < 0 else old[:k] + '+' + old[k:]) + s[b:]
    return s
def accent(s):
    """Russian text -> the same with + before every stressed vowel"""
    if not _ru:
        from silero_stress import load_accentor
        _ru['a'] = load_accentor()
    own = [w if '\u0301' in w else '' for w in re.findall('[А-Яа-яЁё\u0301]+', s)] if '\u0301' in s else []       # stress written by the author: за́мок, замо́к
    src = s.replace('\u0301', ''); s = _ru['a'](src); i = 0; out = ''
    for c in s:          # the tool may not change a letter: все (everybody) is not всё (everything)
        if c == '+' and (i == len(src) or src[i] != '+'): out += c; continue
        out += src[i] if i < len(src) and c in 'ёЁ' and src[i] in 'еЕ' else c; i += 1
    s = _readings(out)
    if any(own): own = iter(own); s = re.sub('[А-Яа-яЁё+]+', lambda m: re.sub('(.)\u0301', r'+\1', w) if (w := next(own, '')) else m[0], s)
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
        r = ' '.join(_place(w) for w in re.sub(r'\(.*?\)', '', r).split()); return f"/{r.replace('ɐ', 'ə') if voice.startswith('en') else r}/" if r else ''
    with ThreadPoolExecutor(8) as ex: return list(ex.map(one, lines))
