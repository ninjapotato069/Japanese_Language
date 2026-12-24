#!/usr/bin/env python3
"""Subset the Google Fonts families (from @fontsource npm packages) to the characters the app uses.
Writes fonts/*.woff2 and fonts/fonts.css (data: URIs) for the offline Android build."""
import base64, io, pathlib, sys
from fontTools import subset
from fontTools.ttLib import TTFont

FS = pathlib.Path(sys.argv[1])            # node_modules/@fontsource
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'app' / 'fonts'
html = (ROOT / 'dist' / 'artifact.html').read_text(encoding='utf-8')
used = set(ord(c) for c in html)
for a, b in [(0x20, 0x7E), (0xA0, 0xFF), (0x2000, 0x206F), (0x2190, 0x21FF), (0x3000, 0x30FF), (0xFF01, 0xFF5E)]:
    used.update(range(a, b + 1))
used.update(ord(c) for c in '★☆♥♡✓×・→➡〜ー〇')
# the heaviest weight only sets headings, so it gets the characters of the app's own code, grammar titles and deck names
ui_text = ''.join(f.read_text(encoding='utf-8') for f in list((ROOT / 'app' / 'src').rglob('*.js')) + [ROOT / 'app' / 'data' / 'grammar.js', ROOT / 'app' / 'data' / 'vocab.js', ROOT / 'content' / 'talk.txt', ROOT / 'tools' / 'build.py'])
ui_text += ''.join(l for f in (ROOT / 'content' / 'grammar').glob('*.txt') for l in f.read_text(encoding='utf-8').splitlines() if l[:1] in '=#')
ui = set(ord(c) for c in ui_text) | {c for c in used if c < 0x3100 or 0xFF00 <= c <= 0xFFEF}
FACES = [('LINE Seed JP', 'line-seed-jp', 400, used), ('LINE Seed JP', 'line-seed-jp', 700, used), ('LINE Seed JP', 'line-seed-jp', 800, ui),
         ('Klee One', 'klee-one', 600, used)]
for old in OUT.glob('*.woff2'):
    old.unlink()

def ranges(cps):
    cps = sorted(cps); out = []; s = p = cps[0]
    for c in cps[1:]:
        if c == p + 1: p = c; continue
        out.append((s, p)); s = p = c
    out.append((s, p))
    return ','.join(('U+%X' % a) if a == b else ('U+%X-%X' % (a, b)) for a, b in out)

def sub(path, chars):
    f = TTFont(str(path))
    cmap = f.getBestCmap() or {}
    keep = sorted(c for c in chars if c in cmap)
    if not keep: return None, []
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['*']; opts.name_IDs = ['*']; opts.notdef_outline = True
    s = subset.Subsetter(options=opts); s.populate(unicodes=keep); s.subset(f)
    buf = io.BytesIO(); f.flavor = 'woff2'; f.save(buf)
    return buf.getvalue(), keep

css = []
total = 0
for fam, pkg, w, chars in FACES:
    latin = FS / pkg / 'files' / f'{pkg}-latin-{w}-normal.woff2'
    jap = FS / pkg / 'files' / f'{pkg}-japanese-{w}-normal.woff2'
    remaining = set(chars)
    for part, path in [('latin', latin), ('ja', jap)]:
        if not path.exists(): continue
        data, keep = sub(path, remaining)
        if not data: continue
        remaining -= set(keep)
        name = f'{pkg}-{w}-{part}.woff2'
        (OUT / name).write_bytes(data)
        total += len(data)
        b64 = base64.b64encode(data).decode()
        css.append("@font-face{font-family:'%s';font-style:normal;font-weight:%d;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}" % (fam, w, b64, ranges(keep)))
        print(name, len(data) // 1024, 'KB', len(keep), 'glyphs')
(OUT / 'fonts.css').write_text('\n'.join(css))
print('total', total // 1024, 'KB')


def pdf_font():
    """app/fonts/pdffont.js: the regular weight as plain outlines, for the PDF reports (app/src/41-pdf.js embeds only the glyphs a report uses).
    Layout, little-endian, deflated, base64: 'JPF1', upm u16, ascent descent i16, bbox 4 x i16, max points, max contours u16, count u32,
    then per glyph: code point u32, advance u16, left bearing i16, offset u32, length u32; then the glyf records."""
    import struct, zlib
    from fontTools.ttLib.tables._g_l_y_f import Glyph
    from fontTools.ttLib.tables import ttProgram
    recs, blob, seen = [], b'', set()
    box, mp, mc = [0, 0, 0, 0], 0, 0
    def add(cp, f, name):
        nonlocal blob, mp, mc
        glyf = f['glyf']; adv, lsb = f['hmtx'][name]; k = 1000 / f['head'].unitsPerEm; adv = round(adv * k)
        co, ends, flags = glyf[name].getCoordinates(glyf)[:3]
        data = b''
        if len(co):
            g = Glyph(); g.numberOfContours = len(ends); g.endPtsOfContours = list(ends); g.flags = flags
            co = co.copy(); co.scale((k, k)); co.toInt(); g.coordinates = co
            g.program = ttProgram.Program(); g.program.fromBytecode(b'')
            g.recalcBounds(glyf)
            data = g.compile(glyf); data += b'\0' * (-len(data) % 4)
            lsb = g.xMin; mp, mc = max(mp, len(co)), max(mc, len(ends))
            for i, v in enumerate((g.xMin, g.yMin)): box[i] = min(box[i], v)
            for i, v in enumerate((g.xMax, g.yMax)): box[i + 2] = max(box[i + 2], v)
        recs.append(struct.pack('<IHhII', cp, adv, lsb, len(blob), len(data))); blob += data
    # signs such as → ★ ※ ○ ① sit in the numbered part files of the packages
    part = lambda pkg, name, w: TTFont(str(FS / pkg / 'files' / f'{pkg}-{name}-{w}-normal.woff2'))
    fonts = [part('line-seed-jp', 'latin', 400), part('line-seed-jp', 'japanese', 400)] + [part('line-seed-jp', n, 400) for n in (107, 108, 113, 56, 67, 86, 87, 91, 92, 97, 98)] + [part('klee-one', 58, 600)]
    add(0, fonts[0], '.notdef')
    for f in fonts:
        cmap = f.getBestCmap()
        for c in sorted(used):
            if c in cmap and c not in seen:
                seen.add(c); add(c, f, cmap[c])
    h = fonts[1]['hhea']
    raw = b'JPF1' + struct.pack('<Hhh4hHHI', 1000, h.ascent, h.descent, *box, mp, mc, len(recs)) + b''.join(recs) + blob
    b64 = base64.b64encode(zlib.compress(raw, 9)).decode()
    (OUT / 'pdffont.js').write_text('window.PDFFONT="' + b64 + '";\n')
    missing = [chr(c) for c in sorted(used) if c > 0x20 and c not in seen and not 0x2000 <= c <= 0x206F and chr(c).isprintable()]
    print('pdffont.js', len(b64) // 1024, 'KB', len(recs), 'glyphs, not in the font:', ''.join(missing)[:80])


pdf_font()
