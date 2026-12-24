#!/usr/bin/env python3
"""Parse the hand-written content in content/ into app/data/levels/content.json."""
import json, pathlib, re, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import jp      # furigana and look-up marks

ROOT = pathlib.Path(__file__).resolve().parent.parent
C = ROOT / 'content'
errors = []


def lines(path):
    for n, raw in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
        s = raw.strip()
        if s and not s.startswith(';'):
            yield n, s


def cells(s, sep='|'):
    return [c.strip() for c in s.split(sep)]


def cut(marked, start, end):
    """replace plain characters start..end of an annotated sentence with a blank"""
    idx, k, i = [], 0, 0
    while i < len(marked):
        c = marked[i]
        if c == '《':
            i = marked.index('》', i) + 1; continue
        idx.append(i); k += 1; i += 1
    idx.append(len(marked))
    a, z = idx[start], idx[end]
    while a > 0 and marked[a - 1] == '》' and False:
        a -= 1
    return marked[:a] + '（　）' + marked[z:]


def grammar(lv):
    path = C / 'grammar' / f'n{lv}.txt'
    units, unit, pt = [], None, None
    for n, s in lines(path):
        if s.startswith('=='):
            c = cells(s[2:])
            unit = {'id': f'n{lv}u{len(units) + 1}', 'title': c[0], 'kanji': c[1] if len(c) > 1 else '文', 'points': []}
            units.append(unit)
        elif s.startswith('#'):
            c = cells(s[1:]) + ['', '', '']
            pt = {'t': c[0], 'p': c[1], 'm': c[2], 'n': c[3], 'ex': [], 'q': []}
            unit['points'].append(pt)
        else:
            c = cells(s)
            p0 = jp.plain(c[0])
            m = re.search(r'\{(.+?)\}', p0)
            if len(c) != 5 or not m:
                errors.append(f'{path.name}:{n}: need "sentence with {{answer}} | en | wrong | wrong | wrong"')
                continue
            opts = [m.group(1)] + c[2:]
            if len(set(opts)) != 4:
                errors.append(f'{path.name}:{n}: duplicate options')
            full = c[0].replace('{', '').replace('}', '')
            pt['ex'].append([jp.annotate(full, lv), c[1]])
            shown = jp.annotate(full, lv, False)
            q = cut(shown, m.start(), m.end() - 2)
            want = p0[:m.start()] + '（　）' + p0[m.end():]
            if jp.plain(q) != want:
                errors.append(f'{path.name}:{n}: blank landed inside a reading: {q}')
            pt['q'].append([q, [jp.annotate(o, lv, False) for o in opts], 0])
    for u in units:
        for p in u['points']:
            if len(p['ex']) < 1:
                errors.append(f'{path.name}: {p["t"]} has no examples')
    return units


SECTIONS = ('kumi', 'bunsho', 'tanbun', 'chubun', 'joho', 'kadai', 'point', 'gaiyou', 'hatsuwa', 'sokuji', 'goi')


def exam(lv):
    path = C / 'exam' / f'n{lv}.txt'
    out = {k: [] for k in SECTIONS}
    sec, seen = None, set()
    R = lambda t: jp.annotate(t, lv, False)      # furigana only
    W = lambda t: jp.annotate(t, lv)             # furigana and look-up marks
    for n, s in lines(path):
        if s.startswith('[') and s.endswith(']'):
            sec = s.strip('[]')
            if sec not in out:
                errors.append(f'{path.name}:{n}: unknown section {sec}'); sec = None
            continue
        if not sec:
            continue
        where = f'{path.name}:{n}'
        if s in seen:
            errors.append(where + ': duplicate line')
        seen.add(s)

        def options(o, k=4):
            if len(o) != k or len(set(o)) != k or not all(o):
                errors.append(where + f': needs {k} different options: {o}')
            return [R(x) for x in o]
        if sec == 'kumi':
            c = cells(s)
            if len(c) != 7:
                errors.append(where + f': kumi needs 7 fields, has {len(c)}'); continue
            if len(set(c[1:5])) != 4:
                errors.append(where + ': kumi pieces repeat')
            out['kumi'].append({'pre': R(c[0]), 'p': [R(x) for x in c[1:5]], 'post': R(c[5]), 'en': c[6]})
        elif sec in ('tanbun', 'chubun', 'bunsho'):
            parts = [x.strip() for x in s.split('||')]
            text = [W(t.strip()) for t in parts[0].split('／') if t.strip()]
            qs = []
            for qp in parts[1:]:
                c = cells(qp)
                if sec == 'bunsho':
                    if len(c) != 5:
                        errors.append(where + ': blank needs "right | w | w | w | note"'); continue
                    qs.append({'o': options(c[:4]), 'w': c[4]})
                else:
                    if len(c) != 6:
                        errors.append(where + f': question needs "q | right | w | w | w | note", has {len(c)}'); continue
                    qs.append({'q': R(c[0]), 'o': options(c[1:5]), 'w': c[5]})
            if not qs:
                errors.append(where + ': no questions'); continue
            if sec == 'bunsho':
                nums = re.findall(r'［(\d)］', parts[0])
                if nums != [str(i + 1) for i in range(len(qs))]:
                    errors.append(where + f': blanks {nums} do not match {len(qs)} questions')
            out[sec].append({'text': text, 'qs': qs})
        elif sec == 'joho':
            parts = [x.strip() for x in s.split('||')]
            c = cells(parts[0])
            if len(c) != 4:
                errors.append(where + f': notice needs "title | lead | table | notes", has {len(c)}'); continue
            table = [[W(re.sub(r'(?<=\d)，(?=\d)', ',', x.strip())) for x in re.split(r'(?<!\d),|,(?!\d{3}(?!\d))', r)] for r in c[2].split(';')]
            if len({len(r) for r in table}) != 1:
                errors.append(where + f': table rows differ in length {[len(r) for r in table]}')
            qs = []
            for qp in parts[1:]:
                q = cells(qp)
                if len(q) != 6:
                    errors.append(where + ': question needs 6 fields'); continue
                qs.append({'q': R(q[0]), 'o': options(q[1:5]), 'w': q[5]})
            out['joho'].append({'title': W(c[0]), 'lead': W(c[1]), 'table': table, 'notes': [W(x.strip()) for x in c[3].split('／') if x.strip()], 'qs': qs})
        elif sec == 'sokuji':
            c = cells(s)
            if len(c) != 6 or c[0] not in ('男', '女'):
                errors.append(where + ': sokuji needs "男/女 | line | right | w | w | note"'); continue
            out['sokuji'].append({'spk': c[0], 'u': W(c[1]), 'o': options(c[2:5], 3), 'w': c[5]})
        elif sec == 'hatsuwa':
            c = cells(s)
            if len(c) != 5:
                errors.append(where + ': hatsuwa needs "scene | right | w | w | note"'); continue
            out['hatsuwa'].append({'scene': R(c[0]), 'o': options(c[1:4], 3), 'w': c[4]})
        elif sec == 'goi':
            c = cells(s)
            m = re.search(r'\{(.+?)\}', c[0])
            if len(c) != 6 or not m:
                errors.append(where + ': goi needs "sentence with {answer} | en | w | w | w | note"'); continue
            out['goi'].append({'s': c[0][:m.start()] + '（　）' + c[0][m.end():], 'o': options([m.group(1)] + c[2:5]), 'w': c[5] + '. ' + c[1]})
        else:      # kadai, point, gaiyou
            c = cells(s)
            if len(c) != 8:
                errors.append(where + f': {sec} needs 8 fields, has {len(c)}'); continue
            ls = []
            for l in c[2].split('／'):
                sp, _, tx = l.partition(':')
                if sp.strip() not in ('男', '女', '男A', '男B', '女A', '女B') or not tx:
                    errors.append(where + f': bad speaker line {l[:20]}')
                ls.append([sp.strip(), W(tx.strip())])
            out[sec].append({'set': R(c[0]), 'q': R(c[1]), 'lines': ls, 'o': options(c[3:7]), 'w': c[7]})
    return out


def talk():
    path = C / 'talk.txt'
    T = {'islands': [], 'tactics': [], 'drills': [], 'missions': []}
    sec, cur = None, None
    for n, s in lines(path):
        if s.startswith('['):
            sec = s.strip('[]'); cur = None
            continue
        where = f'{path.name}:{n}'
        if s.startswith('='):
            c = cells(s[1:])
            if sec == 'islands':
                cur = {'id': c[0], 'title': c[1], 'why': c[2], 'mark': c[3], 'slots': [], 'lines': []}
            elif sec == 'tactics':
                cur = {'id': c[0], 'title': c[1], 'why': c[2], 'mark': c[3], 'lines': []}
            elif sec == 'drills':
                cur = {'f': c[0], 'en': c[1], 'subs': []}
            elif sec == 'missions':
                cur = {'id': c[0], 'title': c[1], 'set': c[2], 'lv': int(c[3]), 'mark': c[4], 'lines': []}
            T[sec].append(cur)
            continue
        if cur is None:
            errors.append(where + ': line before a "=" header'); continue
        if sec == 'islands':
            if s.startswith('@'):
                c = cells(s[1:])
                cur['slots'].append({'id': c[0], 'label': c[1], 'opts': [o.split('=') for o in c[2:] if o != '*'], 'free': '*' in c[2:]})
            else:
                c = cells(s)
                cur['lines'].append([c[0], c[1]])
        elif sec == 'tactics':
            c = cells(s) + ['']
            cur['lines'].append(c[:3])
        elif sec == 'drills':
            cur['subs'] = [o.split('=') for o in cells(s)]
            if '＿' not in cur['f'] or '_' not in cur['en'] or any(len(o) != 2 for o in cur['subs']):
                errors.append(where + ': drill needs ＿ in the frame, _ in English and jp=en pairs')
        elif sec == 'missions':
            who, _, rest = s.partition(':')
            c = cells(rest)
            if who not in ('A', 'B') or len(c) != 2:
                errors.append(where + ': mission line must be "A: jp | en" or "B: jp | en"'); continue
            cur['lines'].append([who, c[0], c[1]])
    for isl in T['islands']:
        ids = {s['id'] for s in isl['slots']}
        for jp, en in isl['lines']:
            for m in re.findall(r'\{(\w+)\}', jp + en):
                if m not in ids:
                    errors.append(f'talk.txt: island {isl["id"]} uses unknown slot {m}')
    return T


out = {'grammar': {f'n{lv}': grammar(lv) for lv in (4, 3, 2, 1)}, 'exam': {f'n{lv}': exam(lv) for lv in (4, 3, 2, 1)}, 'talk': talk()}
if errors:
    print('\n'.join(errors)); sys.exit(1)
DATA = ROOT / 'app' / 'data' / 'levels'
(DATA / 'content.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
(DATA / 'words.json').write_text(json.dumps(dict(sorted(jp.WORDS.items())), ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
for lv in ('n4', 'n3', 'n2', 'n1'):
    g, e = out['grammar'][lv], out['exam'][lv]
    print(lv, 'grammar', sum(len(u['points']) for u in g), 'patterns,', sum(len(p['q']) for u in g for p in u['points']), 'questions; exam', {k: len(v) for k, v in e.items() if v})
t = out['talk']
print('talk', {k: len(v) for k, v in t.items()}, 'look-up words', len(jp.WORDS))
if '--pairs' in sys.argv:      # every printed reading, for proofreading
    print(' '.join(f'{k}={r}' for (k, r), n in sorted(jp.PAIRS.items())))
