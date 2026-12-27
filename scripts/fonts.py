"""Makes dist/fonts: the text fonts of pdfLaTeX as web fonts.

    python3 scripts/fonts.py [out]       needs fonttools, brotli and a TeX Live

Latin Modern is Computer Modern with all its letters; TeX Gyre Termes, Pagella
and Heros are the Times, Palatino and Helvetica that pdfLaTeX embeds. These get
the kerning and ligatures of TeX's own metrics (ptmr7t and so on) and small
capitals as TeX makes them (capitals at 80%), so that a line is as wide as in
the PDF. The fonts are under the GUST Font License, Linux Libertine under the
OFL; both ask for another name for a changed font, hence "HaTeX ...".
"""
import re
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.misc.transform import Transform
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.transformPen import TransformPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent.parent / 'dist' / 'fonts'
KEEP = [*range(0x20, 0x7F), *range(0xA0, 0x180), 0x218, 0x219, 0x21A, 0x21B, *range(0x2010, 0x2027), 0x2030, 0x2032, 0x2039, 0x203A, 0x20AC, 0x2122, 0x2212]


def which(name):
    return subprocess.run(['kpsewhich', name], capture_output=True, text=True).stdout.strip()


def names(font, family):
    for n in font['name'].names:
        if n.nameID in (1, 3, 4, 6, 16, 17, 21, 22):
            n.string = family if n.nameID != 6 else re.sub(r'\W', '', family)
    cff = font['CFF '].cff
    cff.fontNames[0] = re.sub(r'\W', '', family)


def copy_caps(font, source, scale, suffix='.sc'):
    """Small capitals: glyphs of `source` (or this font's own capitals) at `scale`."""
    cs = font['CFF '].cff.topDictIndex[0].CharStrings
    private, gsubrs = cs['a'].private, cs['a'].globalSubrs
    order = font.getGlyphOrder()
    cmap, src = font.getBestCmap(), source or font
    from_map, glyphs = src.getBestCmap(), src.getGlyphSet()
    rules = []
    for code, name in sorted(cmap.items()):
        ch = chr(code)
        if not (ch.islower() and code < 0x180):
            continue
        code_from = code if source else (ord(ch.upper()) if len(ch.upper()) == 1 else None)
        if code_from not in from_map:
            continue
        g, new = from_map[code_from], name + suffix
        width = round(glyphs[g].width * scale)
        pen = T2CharStringPen(width, None)
        glyphs[g].draw(TransformPen(pen, Transform(scale, 0, 0, scale, 0, 0)))
        charstring = pen.getCharString(private, gsubrs)
        cs.charStringsIndex.append(charstring)
        cs.charStrings[new] = len(cs.charStringsIndex) - 1
        order.append(new)
        font['hmtx'][new] = (width, 0)
        rules.append(f'sub {name} by {new};')
    font['CFF '].cff.topDictIndex[0].charset = order
    font.setGlyphOrder(order)
    font['maxp'].numGlyphs = len(order)
    return rules


def kerning(font, afm):
    have, pairs = set(font.getGlyphOrder()), []
    for line in Path(which(afm)).read_text(errors='replace').splitlines():
        m = re.match(r'KPX (\S+) (\S+) (-?[\d.]+)', line)
        if m and m[1] in have and round(float(m[3])):
            # TeX kerns before it makes a ligature: before "fi" as before "f"
            for right in [m[2]] + (['fi', 'fl', 'f_i', 'f_l'] if m[2] == 'f' else []):
                if right in have:
                    pairs.append(f'pos {m[1]} {right} {round(float(m[3]))};')
    return pairs


# The places of plain TeX's text fonts (OT1) that are not ASCII's.
OT1 = {**{i: i for i in range(0x21, 0x7B)}, 0x22: 0x201D, 0x27: 0x2019, 0x3C: 0xA1, 0x3E: 0xBF, 0x5C: 0x201C, 0x5F: None, 0x60: 0x2018, 0x7B: 0x2013, 0x7C: 0x2014,
       0x0B: 0xFB00, 0x0C: 0xFB01, 0x0D: 0xFB02, 0x0E: 0xFB03, 0x0F: 0xFB04}


def computer_modern(font, tfm):
    """Widths and kerning of the TeX font itself: Latin Modern's are rounded to a
    thousandth and it has pairs of its own, enough to break a line elsewhere."""
    from fontTools.ttLib.scaleUpem import scale_upem
    scale_upem(font, UPM)
    text = subprocess.run(['tftopl', which(tfm + '.tfm')], capture_output=True, text=True).stdout
    code = lambda kind, c: ord(c) if kind == 'C' else int(c, 8)
    cmap, metrics = font.getBestCmap(), font['hmtx']
    glyph = lambda n: cmap.get(OT1.get(n) or -1)
    for m in re.finditer(r'\(CHARACTER ([OC]) (\S+)\s+\(CHARWD R ([\d.-]+)\)', text):
        g = glyph(code(m[1], m[2]))
        if g:
            metrics[g] = (round(float(m[3]) * UPM), metrics[g][1])
    pairs, labels = [], []
    table = text[text.index('(LIGTABLE'):text.index('(CHARACTER')] if '(LIGTABLE' in text else ''
    done = set()
    for m in re.finditer(r'\((LABEL|KRN|LIG|STOP|SKIP)\b(?: ([OCD]) ([^\s()]+)(?: R ([\d.-]+))?)?', table):
        if m[1] == 'LABEL':
            if m[2] in 'OC':
                labels.append(glyph(code(m[2], m[3])))
        elif m[1] == 'KRN':
            right = glyph(code(m[2], m[3]))
            for left in labels:
                if left and right and (left, right) not in done:
                    done.add((left, right))
                    pairs.append(f'pos {left} {right} {round(float(m[4]) * UPM)};')
        elif m[1] == 'STOP':
            labels = []
    del font['GPOS']
    return pairs


def make(out, src, family, afm=None, caps=None, tfm=None):
    font = TTFont(which(src))
    options = Options()
    options.layout_features = ['kern', 'liga', 'smcp'] if not afm else []
    options.name_IDs = ['*']
    options.notdef_outline = True
    options.desubroutinize = True
    options.hinting = False
    sub = Subsetter(options)
    sub.populate(unicodes=KEEP)
    sub.subset(font)
    fea = ''
    pairs = computer_modern(font, tfm) if tfm else None
    if afm:
        for t in ('GPOS', 'GSUB', 'GDEF'):
            if t in font:
                del font[t]
        rules = copy_caps(font, None, 0.8)
        fea = ('languagesystem DFLT dflt; languagesystem latn dflt;\n'
               f'feature liga {{ sub f i by {NAME(font, 0xFB01)}; sub f l by {NAME(font, 0xFB02)}; }} liga;\n'
               f'feature smcp {{ {" ".join(rules)} }} smcp;\n'
               f'feature kern {{ {" ".join(kerning(font, afm))} }} kern;')
        addOpenTypeFeaturesFromString(font, fea)
    elif caps:
        rules = copy_caps(font, TTFont(which(caps)), UPM / 1000)
        addOpenTypeFeaturesFromString(font, 'languagesystem DFLT dflt; languagesystem latn dflt;\n'
                                      'feature liga { sub f f i by f_f_i; sub f f l by f_f_l; sub f f by f_f; sub f i by fi; sub f l by fl; } liga;\n'.replace('f_f_i', NAME(font, 0xFB03)).replace('f_f_l', NAME(font, 0xFB04)).replace('f_f', NAME(font, 0xFB00)).replace('by fi', 'by ' + NAME(font, 0xFB01)).replace('by fl', 'by ' + NAME(font, 0xFB02))
                                      + f'feature smcp {{ {" ".join(rules)} }} smcp;', tables=['GSUB'])
    if pairs:
        addOpenTypeFeaturesFromString(font, 'languagesystem DFLT dflt; languagesystem latn dflt;\nfeature kern { ' + ' '.join(pairs) + ' } kern;', tables=['GPOS'])
    names(font, family)
    font.flavor = 'woff2'
    path = OUT / f'{out}.woff2'
    font.save(path)
    return path.stat().st_size


def monospaced(out, src, family):
    """Inconsolata, a TrueType font: cut down and renamed, nothing else."""
    path = subprocess.run(['fc-match', '-f', '%{file}', src], capture_output=True, text=True).stdout
    font = TTFont(path)
    options = Options()
    options.layout_features, options.name_IDs, options.hinting = [], ['*'], False
    sub = Subsetter(options)
    sub.populate(unicodes=KEEP)
    sub.subset(font)
    for n in font['name'].names:
        if n.nameID in (1, 3, 4, 6, 16, 17, 21, 22):
            n.string = family if n.nameID != 6 else re.sub(r'\W', '', family)
    font.flavor = 'woff2'
    path = OUT / f'{out}.woff2'
    font.save(path)
    return path.stat().st_size


def NAME(font, code):
    return font.getBestCmap()[code]


UPM = 8000 # of Computer Modern: TeX's widths are finer than a thousandth
LIGATURES = range(0xFB00, 0xFB05)
KEEP.extend(LIGATURES)
CAPS = 'lmromancaps10-regular.otf'
FONTS = [
    *[(f'roman{n}', f'lmroman{n}-regular.otf', f'HaTeX Roman {n}', None, CAPS if n >= 8 else None, f'cmr{n}') for n in (5, 6, 7, 8, 9, 10, 12, 17)],
    *[(f'roman{n}-bold', f'lmroman{n}-bold.otf', f'HaTeX Roman {n} Bold', None, None, f'cmbx{n}') for n in (7, 8, 9, 10, 12)],
    *[(f'roman{n}-italic', f'lmroman{n}-italic.otf', f'HaTeX Roman {n} Italic', None, None, f'cmti{n}') for n in (8, 9, 10, 12)],
    ('roman10-bolditalic', 'lmroman10-bolditalic.otf', 'HaTeX Roman 10 Bold Italic', None, None, 'cmbxti10'),
    *[(f'sans{n}', f'lmsans{n}-regular.otf', f'HaTeX Sans {n}', None, None, f'cmss{n}') for n in (8, 9, 10, 12, 17)],
    ('sans10-bold', 'lmsans10-bold.otf', 'HaTeX Sans 10 Bold', None, None, 'cmssbx10'), ('sans10-italic', 'lmsans10-oblique.otf', 'HaTeX Sans 10 Italic', None, None, 'cmssi10'),
    *[(f'mono{n}', f'lmmono{n}-regular.otf', f'HaTeX Mono {n}') for n in (8, 9, 10)],
    ('mono10-bold', 'lmmonolt10-bold.otf', 'HaTeX Mono 10 Bold'), ('mono10-italic', 'lmmono10-italic.otf', 'HaTeX Mono 10 Italic'),
    *[(f'times{s}', f'texgyretermes-{t}.otf', f'HaTeX Times {t}', f'ptm{a}8a.afm') for s, t, a in (('', 'regular', 'r'), ('-bold', 'bold', 'b'), ('-italic', 'italic', 'ri'), ('-bolditalic', 'bolditalic', 'bi'))],
    *[(f'palatino{s}', f'texgyrepagella-{t}.otf', f'HaTeX Palatino {t}', f'ppl{a}8a.afm') for s, t, a in (('', 'regular', 'r'), ('-bold', 'bold', 'b'), ('-italic', 'italic', 'ri'), ('-bolditalic', 'bolditalic', 'bi'))],
    *[(f'helvetica{s}', f'texgyreheros-{t}.otf', f'HaTeX Helvetica {t}', f'phv{a}8a.afm') for s, t, a in (('', 'regular', 'r'), ('-bold', 'bold', 'b'), ('-italic', 'italic', 'ro'), ('-bolditalic', 'bolditalic', 'bo'))],
    ('courier', 'texgyrecursor-regular.otf', 'HaTeX Courier'), ('courier-bold', 'texgyrecursor-bold.otf', 'HaTeX Courier Bold'),
    *[(f'libertine{s}', f'LinLibertine_{t}.otf', f'HaTeX Libertine {t}') for s, t in (('', 'R'), ('-bold', 'RB'), ('-italic', 'RI'), ('-bolditalic', 'RBI'))],
    *[(f'biolinum{s}', f'LinBiolinum_{t}.otf', f'HaTeX Biolinum {t}') for s, t in (('', 'R'), ('-bold', 'RB'), ('-italic', 'RI'))],
]
MONO = [('inconsolata', 'Inconsolata:style=Regular:width=100', 'HaTeX Inconsolata'), ('inconsolata-bold', 'Inconsolata:style=Bold:width=100', 'HaTeX Inconsolata Bold')]


def run(args):
    return args[0], (monospaced if args in MONO else make)(*args)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(8) as pool:
        sizes = list(pool.map(run, FONTS + MONO))
    for name, size in sizes:
        print(f'{name:22}{size / 1024:6.1f} KB')
    print(f'{sum(s for _, s in sizes) / 1024:.0f} KB in all')
