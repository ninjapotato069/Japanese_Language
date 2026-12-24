"""Japanese text helpers for the content build: furigana for kanji above a level, and dictionary data for tap-to-look-up.

Needs  pip install fugashi unidic-lite jamdict-data   (UniDic for word splitting and readings, JMdict for meanings).

Markup produced, understood by rb() in app/src/00-util.js:
  漢字《かんじ》        a reading printed above the kanji (only for kanji the level has not reached yet)
  〔行き¦行く〕ます      a word that can be looked up; the part after ¦ is its dictionary form when it differs
"""
import collections, json, pathlib, re, sqlite3

import fugashi
import jamdict_data

ROOT = pathlib.Path(__file__).resolve().parent.parent
KANJI = re.compile(r'[一-鿿々〆ヶ]')
KRUN = re.compile(r'[一-鿿々〆]+')
k2h = lambda s: ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in s or '')

# ---------------------------------------------------------------- levels
LEVEL = {}
for k in re.findall(r'(?:^|`)([一-鿿])\|', (ROOT / 'app' / 'data' / 'kanji.js').read_text(encoding='utf-8'), re.M):
    LEVEL[k] = 5
for lv in (4, 3, 2, 1):
    for k in json.loads((ROOT / 'app' / 'data' / 'levels' / f'n{lv}.json').read_text(encoding='utf-8'))['kanji']:
        LEVEL.setdefault(k['k'], lv)

# ---------------------------------------------------------------- JMdict
_db = sqlite3.connect(str(pathlib.Path(jamdict_data.__file__).parent / 'jamdict.db'))
ent_kanji, ent_kana, by_kanji, by_kana = (collections.defaultdict(list) for _ in range(4))
fpri = collections.defaultdict(set)
for _id, seq, text in _db.execute('select ID, idseq, text from Kanji'):
    ent_kanji[seq].append(text); by_kanji[text].append(seq)
for _id, seq, text in _db.execute('select ID, idseq, text from Kana'):
    ent_kana[seq].append(text); by_kana[text].append(seq)
for seq, t, p in _db.execute('select k.idseq, k.text, p.text from KJP p join Kanji k on k.ID = p.kid'):
    fpri[(seq, t)].add(p)
for seq, t, p in _db.execute('select k.idseq, k.text, p.text from KNP p join Kana k on k.ID = p.kid'):
    fpri[(seq, t)].add(p)
sense_of, gloss_of, misc_of = (collections.defaultdict(list) for _ in range(3))
for sid, seq in _db.execute('select ID, idseq from Sense order by ID'):
    sense_of[seq].append(sid)
for sid, t in _db.execute("select sid, text from SenseGloss where lang = 'eng' order by rowid"):
    gloss_of[sid].append(t)
for sid, t in _db.execute('select sid, text from misc'):
    misc_of[sid].append(t)


def pri(seq, form):
    s = 0
    for t in fpri[(seq, form)]:
        s += 10 if t in ('ichi1', 'news1', 'spec1') else 3 if t in ('ichi2', 'news2', 'spec2', 'gai1') else max(0, 50 - int(t[2:])) / 5 if t.startswith('nf') else 0
    return s


def entry(word, reading=None):
    """best JMdict entry for a written form -> (idseq, reading) or None"""
    c = by_kanji.get(word)
    if c:
        hit = [i for i in c if reading and reading in ent_kana[i]]
        seq = max(hit or c, key=lambda i: (pri(i, word), sum(pri(i, r) for r in ent_kana[i])))
        rd = reading if reading and reading in ent_kana[seq] else max(ent_kana[seq], key=lambda r: (pri(seq, r), -ent_kana[seq].index(r)))
        return seq, rd
    c = by_kana.get(word) or []
    if not c:
        return None
    uk = lambda i: any('usually written using kana alone' in m for sid in sense_of[i][:1] for m in misc_of[sid])
    seq = max(c, key=lambda i: (pri(i, word) + (4 if uk(i) or not ent_kanji[i] else 0), ent_kana[i][0] == word))
    return seq, word


def gloss(seq, n=2):
    out = []
    for sid in sense_of[seq][:2]:
        for g in gloss_of[sid]:
            prev = None
            while prev != g:
                prev = g; g = re.sub(r'\s*\([^()]*\)', '', g)
            g = g.strip(' ;,')
            if g and g not in out and len(g) <= 34 and len(out) < n:
                out.append(g)
        if out:
            break
    return '; '.join(out)


# ---------------------------------------------------------------- words
OVER = json.loads((ROOT / 'content' / 'readings.json').read_text(encoding='utf-8'))      # {"fix": {surface: reading}, "gloss": {base: [reading, meaning]}}
tagger = fugashi.Tagger()
WORDS = {}                              # dictionary form -> [reading, meaning], filled while annotating
PAIRS = collections.Counter()           # (kanji, reading) printed as furigana, for proofreading
SKIP1 = {'助詞', '助動詞', '補助記号', '記号', '空白'}


def align(surface, reading):
    """split a reading over the kanji runs of a word: 引っこし + ひっこし -> [(引, ひ)]"""
    parts = re.findall(r'[一-鿿々〆]+|[^一-鿿々〆]+', surface)
    rx = ''.join('(.+?)' if KANJI.match(p) and KRUN.match(p) else re.escape(k2h(p)) for p in parts)
    m = re.fullmatch(rx, reading)
    if not m:
        return None
    return list(zip([p for p in parts if KRUN.match(p)], m.groups()))


def with_ruby(surface, reading, lv):
    """add 《reading》 after kanji runs that contain a kanji above the level"""
    runs = [r for r in KRUN.findall(surface)]
    if not any(LEVEL.get(c, 0) < lv for r in runs for c in r):
        return surface
    al = align(surface, reading) if reading else None
    if not al:
        PAIRS[(surface, '??' + str(reading))] += 1
        return surface
    out, pos = '', 0
    for run, rd in al:
        i = surface.index(run, pos)
        out += surface[pos:i] + run
        if any(LEVEL.get(c, 0) < lv for c in run):
            out += '《' + rd + '》'; PAIRS[(run, rd)] += 1
        pos = i + len(run)
    return out + surface[pos:]


MIDDLE = {'名詞', '接頭辞', '接尾辞', '代名詞', '形状詞', '動詞', '形容詞', '副詞'}


def tokens(text):
    ws = [w for w in tagger(text)]
    out, i, n = [], 0, len(ws)
    while i < n:
        best = 1
        w = ws[i]
        if w.feature.pos1 not in SKIP1 and w.feature.pos2 != '固有名詞':
            for span in range(min(6, n - i), 1, -1):
                seg = ws[i:i + span]; last = seg[-1]
                if last.feature.pos1 in SKIP1 or last.feature.kana is None or any(x.feature.kana is None for x in seg):
                    continue
                stem = ''.join(x.surface for x in seg[:-1])
                base = stem + (last.feature.orthBase or last.surface)
                if not KANJI.search(base):
                    kata = re.fullmatch(r'[ァ-ヺー]+', base)
                    honor = seg[0].surface in ('お', 'ご') and last.surface in ('さん', 'ちゃん')
                    if (kata or honor) and by_kana.get(base) and last.feature.pos1 in ('名詞', '接尾辞', '形状詞'):
                        best = span
                        break
                    continue
                mids = [x.feature.pos1 for x in seg[:-1]]
                phrase = any(p in ('助詞',) for p in mids)
                if any(p not in MIDDLE and p != '助詞' for p in mids):
                    continue
                if seg[0].feature.pos2 == '数詞' or any(x.feature.pos2 == '固有名詞' for x in seg):
                    continue
                if phrase and (last.feature.pos1 not in ('動詞', '形容詞') or not KANJI.match(base)):
                    continue
                seqs = by_kanji.get(base)
                if seqs and max(pri(s, base) for s in seqs) + (5 if not phrase else 0) > 0 and (not phrase or max(pri(s, base) for s in seqs) > 0):
                    best = span
                    break
        out.append(ws[i:i + best]); i += best
    return out


def annotate(text, lv, look=True):
    """furigana for kanji above the level; with look=True also mark words that can be looked up"""
    if not text:
        return text
    # readings set by hand win: cut them out first and put them back
    keep = []
    def hold(m):
        keep.append(m.group(0)); return '\ue000' * 1 + chr(0xe100 + len(keep) - 1)
    src = re.sub(r'[一-鿿々〆]+《[^》]+》', hold, text)
    out = []
    pieces = re.split(r'(\ue000.)', src)
    for pc in pieces:
        if pc.startswith('\ue000'):
            out.append(keep[ord(pc[1]) - 0xe100]); continue
        # the tokenizer drops spaces, so go piece by piece
        for part in re.split(r'(\s+)', pc):
            if not part or part.isspace():
                out.append(part); continue
            for seg in tokens(part):
                surf = ''.join(x.surface for x in seg); last = seg[-1]; f = last.feature
                rd = ''.join(k2h(x.feature.kana) for x in seg) if all(x.feature.kana for x in seg) else None
                if f.pos1 in SKIP1 and len(seg) == 1:
                    out.append(surf); continue
                stem = ''.join(x.surface for x in seg[:-1])
                base = stem + (f.orthBase or last.surface)
                brd = ''.join(k2h(x.feature.kana) for x in seg[:-1] if x.feature.kana) + k2h(f.kanaBase or f.kana)
                if surf in OVER['fix']:
                    rd = OVER['fix'][surf]
                if base in OVER['fix'] and base == surf:
                    brd = OVER['fix'][base]
                e = entry(base, brd) if KANJI.search(base) or len(base) > 1 else None
                if e and len(seg) > 1 and surf not in OVER['fix']:      # compounds: the dictionary knows the sound changes (誕生日 = たんじょうび)
                    al = align(base, e[1])
                    if al and surf.startswith(stem):
                        rr, pos = '', 0
                        for run, r in al:
                            j = surf.find(run, pos)
                            if j < 0:
                                rr = None; break
                            rr += k2h(surf[pos:j]) + r; pos = j + len(run)
                        if rr is not None:
                            rd = rr + k2h(surf[pos:])
                shown = with_ruby(surf, rd, lv)
                proper = f.pos2 == '固有名詞' or any(x.feature.pos2 == '固有名詞' for x in seg)
                light = len(seg) == 1 and not KANJI.search(base) and (f.pos1 in ('接尾辞', '接頭辞', '感動詞', '連体詞') or f.pos2 in ('非自立可能', '数詞') or len(base) < 2)
                if look and e and not proper and not light and f.pos2 != '数詞':
                    g = OVER['gloss'][base] if base in OVER['gloss'] else [e[1], gloss(e[0])]
                    if g and g[1]:
                        WORDS[base] = g
                        out.append('〔' + shown + ('' if base == surf else '¦' + base) + '〕'); continue
                out.append(shown)
    return ''.join(out)


def plain(text):
    """remove all markup"""
    return re.sub(r'《[^》]*》', '', re.sub(r'¦[^〕]*〕', '〕', text or '')).replace('〔', '').replace('〕', '')
