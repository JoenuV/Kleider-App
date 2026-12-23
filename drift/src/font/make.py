# Baut nightpass.woff2 aus Anton (SIL OFL 1.1): breiter, stark geneigt, Ziffern gleich breit, nur lateinische Zeichen.
# Aufruf: python3 make.py anton-latin-400-normal.woff2   (braucht fonttools und brotli)
import sys
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
f = TTFont(sys.argv[1]); o = subset.Options(); o.layout_features = ['kern']; o.hinting = False; o.notdef_outline = True
s = subset.Subsetter(o); s.populate(unicodes=list(range(32, 127)) + [0xd7, 0xb0, 0xb7, 0x2019, 0x2013]); s.subset(f)
CAP, SX, SLANT, TRACK = 1500, 1.02, .33, 26; k = CAP / f['OS/2'].sCapHeight; sx = k * SX * 1.12
gs, m, new = f.getGlyphSet(), f['hmtx'], {}; digits = {f.getBestCmap()[ord(c)] for c in '0123456789'}; dw = max(m[g][0] for g in digits)
for g in f.getGlyphOrder():
    p = TTGlyphPen(None); shift = (dw - m[g][0]) / 2 if g in digits else 0
    gs[g].draw(TransformPen(p, (sx, 0, k * SLANT, k, shift * sx - CAP * SLANT * .28, 0))); new[g] = (p.glyph(), round((dw if g in digits else m[g][0]) * sx) + TRACK)
for g, (q, w) in new.items(): f['glyf'][g] = q; q.recalcBounds(f['glyf']); m[g] = (w, getattr(q, 'xMin', 0) or 0)
if 'GPOS' in f: del f['GPOS']
a, d = 1774, 274; f['hhea'].ascent, f['hhea'].descent, f['hhea'].lineGap = a, -d, 0; x = f['OS/2']; x.sTypoAscender, x.sTypoDescender, x.sTypoLineGap, x.usWinAscent, x.usWinDescent = a, -d, 0, a, d
for n in f['name'].names:
    if n.nameID in (1, 3, 4, 6, 16): n.string = 'NightpassDisplay'
f.flavor = 'woff2'; f.save('nightpass.woff2')
