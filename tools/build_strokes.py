#!/usr/bin/env python3
"""Pack KanjiVG stroke paths for every kana and kanji the app teaches into app/data/levels/strokes.json.

    python3 tools/build_strokes.py <kanjivg folder>      # https://github.com/KanjiVG/kanjivg (CC BY-SA 3.0)

Each character becomes one string: strokes separated by a space; each stroke is a start point followed by cubic curves
(three points each). A point is three characters in base 90, which holds x and y in a 0-849 grid (the KanjiVG box is 109
units wide). The app decodes it in 15-ink.js."""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
KVG = pathlib.Path(sys.argv[1]) / 'kanji'
ALPHA = ''.join(chr(c) for c in range(35, 127) if chr(c) not in '\\<')      # 90 characters that are safe inside a JSON string in a <script>
assert len(ALPHA) == 90
G = 850
NUM = re.compile(r'[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?')
TOK = re.compile(r'([MmCcSsLlHhVvQqTtZz])([^MmCcSsLlHhVvQqTtZz]*)')


def cubics(d):
    """absolute cubic segments of an SVG path: [(x0,y0), (x1,y1,x2,y2,x,y), ...]"""
    x = y = 0.0
    out, last = [], None
    for cmd, rest in TOK.findall(d):
        n = [float(v) for v in NUM.findall(rest)]
        rel = cmd.islower()
        c = cmd.upper()
        if c == 'M':
            x, y = (x + n[0], y + n[1]) if rel and out else (n[0], n[1])
            out.append((x, y)); last = None
            n = n[2:]
            c = 'L'
            if not n:
                continue
        step = {'C': 6, 'S': 4, 'L': 2, 'H': 1, 'V': 1, 'Q': 4}.get(c)
        if not step:
            if c == 'Z':
                continue
            raise ValueError('unhandled ' + cmd)
        for i in range(0, len(n), step):
            v = n[i:i + step]
            if len(v) < step:
                break
            if c == 'H':
                nx, ny = (x + v[0] if rel else v[0]), y
                seg = (x, y, nx, ny, nx, ny)
            elif c == 'V':
                nx, ny = x, (y + v[0] if rel else v[0])
                seg = (x, y, nx, ny, nx, ny)
            else:
                a = [(q + (x if k % 2 == 0 else y)) if rel else q for k, q in enumerate(v)]
                if c == 'C':
                    seg = tuple(a)
                elif c == 'S':
                    cx, cy = (2 * x - last[0], 2 * y - last[1]) if last else (x, y)
                    seg = (cx, cy, a[0], a[1], a[2], a[3])
                elif c == 'Q':
                    seg = (x + 2 / 3 * (a[0] - x), y + 2 / 3 * (a[1] - y), a[2] + 2 / 3 * (a[0] - a[2]), a[3] + 2 / 3 * (a[1] - a[3]), a[2], a[3])
                else:
                    seg = (x, y, a[0], a[1], a[0], a[1])
            out.append(seg)
            last = (seg[2], seg[3]) if c in 'CS' else None
            x, y = seg[4], seg[5]
    return out


def enc(x, y):
    q = lambda v: max(0, min(G - 1, round(v / 109 * (G - 1))))
    n = q(x) * G + q(y)
    return ALPHA[n // 8100] + ALPHA[n // 90 % 90] + ALPHA[n % 90]


def char_strokes(ch):
    f = KVG / f'{ord(ch):05x}.svg'
    if not f.exists():
        return None
    out = []
    for d in re.findall(r'<path id="[^"]*-s\d+"[^>]*\sd="([^"]+)"', f.read_text(encoding='utf-8')):
        segs = cubics(d)
        s = enc(*segs[0])
        for g in segs[1:]:
            s += enc(g[0], g[1]) + enc(g[2], g[3]) + enc(g[4], g[5])
        out.append(s)
    return ' '.join(out)


def wanted():
    js = (ROOT / 'app/data/kanji.js').read_text(encoding='utf-8')
    need = [c for c in dict.fromkeys(js) if '一' <= c <= '鿿']
    for a, b in ((0x3041, 0x3096), (0x30A1, 0x30FA)):
        need += [chr(c) for c in range(a, b + 1)]
    need += ['ー']
    for lv in ('n4', 'n3', 'n2', 'n1'):
        need += [k['k'] for k in json.loads((ROOT / f'app/data/levels/{lv}.json').read_text(encoding='utf-8'))['kanji']]
    # marks used on lesson rows and buttons
    for p in list((ROOT / 'app/src').rglob('*.js')) + list((ROOT / 'content').rglob('*.txt')) + [ROOT / 'app/data/vocab.js', ROOT / 'app/data/grammar.js', ROOT / 'app/data/core.js']:
        need += re.findall(r"'([一-鿿])'", p.read_text(encoding='utf-8')) + re.findall(r'^==.*\|\s*([一-鿿])\s*$', p.read_text(encoding='utf-8'), re.M)
    return list(dict.fromkeys(need))


if __name__ == '__main__':
    out, missing = {}, []
    for ch in wanted():
        s = char_strokes(ch)
        if s:
            out[ch] = s
        else:
            missing.append(ch)
    p = ROOT / 'app/data/levels/strokes.json'
    p.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(len(out), 'characters,', p.stat().st_size // 1024, 'KB; missing:', ''.join(missing) or 'none')
