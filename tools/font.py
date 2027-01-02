"""The small font for pronunciation lines: one file with phonetic letters AND their accents (ɔ̃, ɐ̯, ṣ, ǚ), so that no accent slips.

   python3 tools/font.py NotoSans[wdth,wght].ttf        writes vendor/fonts/noto-sans-phonetic.woff2

The source is Noto Sans (https://github.com/google/fonts/tree/main/ofl/notosans), SIL Open Font Licence, see vendor/fonts/OFL.txt.
Needs: pip install fonttools brotli"""
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

OUT = Path(__file__).parents[1] / 'vendor/fonts/noto-sans-phonetic.woff2'
span = lambda a, b: set(range(a, b + 1))
SIGNS = (span(0x20, 0x7e) | span(0xa0, 0x17f) | span(0x1cd, 0x1dc)                # Latin letters, pinyin
         | span(0x250, 0x2ff) | span(0x300, 0x361) | {0x3b2, 0x3b8, 0x3c7}        # the phonetic alphabet and its accents
         | span(0x1e00, 0x1eff) | {0x401, 0x451} | span(0x410, 0x44f)             # dots below, Vietnamese; Russian
         | span(0x2010, 0x2027) | {0x2039, 0x203a})

f = TTFont(sys.argv[1])
o = subset.Options(); o.layout_features = ['ccmp', 'mark', 'mkmk', 'kern', 'locl']; o.hinting = False; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
s = subset.Subsetter(o); s.populate(unicodes=SIGNS & set(f.getBestCmap())); s.subset(f)
tmp = OUT.with_suffix('.tmp'); f.save(tmp); f = instancer.instantiateVariableFont(TTFont(tmp), {'wdth': 100, 'wght': (400, 700)}); tmp.unlink()
f.flavor = 'woff2'; f.save(OUT); print(OUT, OUT.stat().st_size, 'bytes,', len(f.getGlyphOrder()), 'signs')
