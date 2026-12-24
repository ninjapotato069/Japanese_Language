#!/usr/bin/env python3
"""Bundle data + app into single-file pages:
  dist/artifact.html              content-only page (published as a Claude artifact)
  docs/index.html                 full page for GitHub Pages (installable web app)
  android/apkdir/assets/www/      full page with fonts embedded, for the Android app
  dist/test.html, dist/app.js     test builds
Run tools/build_levels.py and tools/build_content.py first if the data or content changed."""
import json, os, pathlib, re, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from gloss import tidy_gloss

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = ROOT / 'app'
SRC, DATA = APP / 'src', APP / 'data'
TITLE = 'JLPT Cheat Codes'
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">'
         '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Klee+One:wght@600&family=LINE+Seed+JP:wght@400;700;800'
         '&family=Shippori+Mincho:wght@500;700&display=swap">')
# words and example sentences from the open lists that do not belong in a study app
DROP = {'自殺', 'セックス'}
GRIM = re.compile('自殺|セックス|死刑|死ぬ覚悟|死んでいた|悲惨な死|死に始め|暴力|殺人|銃|裸|出血|刑務所')
# examples where the open list matched the letters inside another word (すると in ひょっとすると): '' drops them all
MISFIT = {'うん': '', 'あ': '', 'それに': '', 'すると': '', 'なお': '', 'そこで': '', '何で': '', 'マイク': '', 'それと': '', 'ばね': '', 'いかに': '', 'ヤング': '',
          'グレー': '', 'さも': '', 'はまる': '', 'もてる': '', 'とって': '', 'だと': '', 'こう': '行こう', '様': '本当に様', 'ビル': 'トムもビル', 'ベル': 'ベル氏',
          'それで': 'それで(?:した|は)', 'と': 'とる', 'ほっと': 'ほっとき', 'うんと': 'うんと言', 'まして': '(?:あり|会い)まして'}
# shown by "Check for updates" in the installed app, before the download link
UPDATE_NOTE = 'It installs as a new app with a yellow icon, next to this one. Tap “Copy progress code” here first, then paste it in the new app under Settings. Remove this app only after that.'
SEARCH = ('A Japanese study app for the JLPT and NAT-TEST, levels N5 to N1. It plans every day until the exam, teaches kana, kanji with stroke order, words '
          'and grammar, reviews them with spaced repetition, and has mock papers, listening drills, cheat sheets with a red sheet and speaking practice. '
          'White paper with a yellow highlighter by day, a green blackboard by night.')
SHELL = '''<div class="shell" id="app">
<header class="bar" id="bar"><button class="bar-back" id="bar-back" type="button" aria-label="Back" hidden></button><h1 id="bar-title"></h1>
<div class="bar-end"><button class="bar-btn" id="bar-streak" type="button"></button><button class="bar-btn lvring" id="lvbadge" type="button" aria-label="Switch level"></button></div></header>
<main id="view"></main>
<nav class="tabs" id="tabs" aria-label="Sections"></nav>
</div>
<div class="toast" id="toast" aria-live="polite"></div>'''


def safe(js):
    return js.replace('</script', '<\\/script')


def app_js():
    parts = []
    for f in sorted(os.listdir(SRC)):
        if not f.endswith('.js'):
            continue
        if f.startswith('25-'):   # the wording file goes just before the code that uses it
            parts.append((SRC / 'editions' / 'neutral.js').read_text() + '\n')
        parts.append((SRC / f).read_text() + '\n')
    return ''.join(parts)


def jdump(x):
    return json.dumps(x, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')


def build():
    css = (SRC / 'style.css').read_text()
    data = ''.join((DATA / f).read_text() + '\n' for f in ['kana.js', 'kanji.js', 'vocab.js', 'grammar.js', 'core.js'])
    pj = jdump(json.loads((DATA / 'papers.json').read_text()))
    content = json.loads((DATA / 'levels' / 'content.json').read_text())
    fixes = json.loads((ROOT / 'content' / 'vocab_fixes.json').read_text(encoding='utf-8'))
    levels = {}
    for lv in ('n4', 'n3', 'n2', 'n1'):
        pack = json.loads((DATA / 'levels' / f'{lv}.json').read_text())
        pack['vocab'] = [w for w in pack['vocab'] if (w['k'] or w['r']) not in DROP]
        for w in pack['vocab']:
            if w.get('x'):
                bad = MISFIT.get(w['k'] or w['r'])
                w['x'] = [x for x in w['x'] if not GRIM.search(pack['sent'][x[0]][0]) and (bad is None or not re.search(bad, pack['sent'][x[0]][0]))]
                if not w['x']:
                    del w['x']
            fix = fixes.get(lv, {}).get(w['k'] or w['r'])
            w['m'] = fix or tidy_gloss(w['m'])
            w.pop('h', None); w.pop('s', None)      # look-alike kanji and synonyms: the papers are hand-written now
        used = sorted({x[0] for w in pack['vocab'] for x in w.get('x') or []})      # ship only the sentences still in use
        at = {n: i for i, n in enumerate(used)}
        pack['sent'] = [pack['sent'][n] for n in used]
        for w in pack['vocab']:
            if w.get('x'):
                w['x'] = [[at[x[0]]] + x[1:] for x in w['x']]
        pack['grammar'] = content['grammar'][lv]
        pack['exam'] = content['exam'][lv]
        levels[lv] = pack
    strokes = json.loads((DATA / 'levels' / 'strokes.json').read_text())
    words = json.loads((DATA / 'levels' / 'words.json').read_text())
    freq = json.loads((DATA / 'levels' / 'freq.json').read_text())
    extra = 'window.LEVELS=' + jdump(levels) + ';\nwindow.TALK=' + jdump(content['talk']) + ';\nwindow.FREQ=' + jdump(freq) + ';\nwindow.STROKES=' + jdump(strokes) + ';\nwindow.WORDS=' + jdump(words) + ';'
    fontcss = (APP / 'fonts' / 'fonts.css').read_text() if (APP / 'fonts' / 'fonts.css').exists() else ''
    app = app_js()
    version = re.search(r"APP_VERSION = '([^']+)'", app).group(1)
    rescue = (APP / 'shell' / 'rescue.js').read_text().replace('__VERSION__', version)
    # rescue screen first (plain ES5), then data and app; the last line shows the rescue screen if the app never drew a screen
    scripts = ('<script>' + safe(rescue) + '</script>\n'
               '<script>' + safe(data) + '</script>\n<script>window.PAPERS=' + pj + ';</script>\n<script>' + extra + '</script>\n'
               '<script>(function(){"use strict";\n' + safe(app) + '\n})();</script>\n'
               '<script>if(!window.__booted&&window.__rescue)window.__rescue();</script>')
    head = f'<!DOCTYPE html>\n<html lang="ja"><head><meta charset="utf-8"><title>{TITLE}</title>\n<meta name="claude:search" content="{SEARCH}">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<meta name="claude:viewport-fit-sides" content="cover">\n{FONTS}\n<style>\n{css}\n</style></head>\n<body>\n'
    page = head + SHELL + '\n' + scripts + '\n</body></html>\n'
    (ROOT / 'dist').mkdir(exist_ok=True)
    (ROOT / 'dist' / 'artifact.html').write_text(page)

    def full(head_extra, fonts, tail=''):
        return ('<!doctype html>\n<html lang="ja"><head><meta charset="utf-8">'
                '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
                f'<title>{TITLE}</title>{head_extra}<style>\n{fonts}\nhtml{{-webkit-text-size-adjust:100%}}\n{css}\n</style></head>\n<body>\n'
                + SHELL + '\n' + scripts + '\n' + tail + '</body></html>\n')

    www = ROOT / 'android' / 'apkdir' / 'assets' / 'www'
    www.mkdir(parents=True, exist_ok=True)
    (www / 'index.html').write_text(full('', fontcss))
    # the outlines for PDF reports: loaded only when someone saves one
    pdffont = (APP / 'fonts' / 'pdffont.js').read_text()
    for d in (www, ROOT / 'dist', ROOT / 'docs'):
        d.mkdir(exist_ok=True)
        (d / 'pdffont.js').write_text(pdffont)
    pwa_head = ('<meta name="theme-color" content="#FFE600"><link rel="manifest" href="manifest.webmanifest">'
                '<link rel="icon" href="favicon.png" type="image/png"><link rel="apple-touch-icon" href="icon-192.png">' + FONTS
                # installed on an iPhone, the page also covers the strip under the clock (claude.ai adds the same padding itself)
                + '<style>:root{box-sizing:border-box;padding-block:env(safe-area-inset-top,0px) env(safe-area-inset-bottom,0px)}</style>')
    pwa_tail = "<script>if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(function(){});</script>\n"
    docs = ROOT / 'docs'
    docs.mkdir(exist_ok=True)
    (docs / 'index.html').write_text(full(pwa_head, '', pwa_tail))
    (docs / 'version.json').write_text(json.dumps({'version': version, 'apk': f'releases/JLPT-Cheat-Codes-v{version}.apk', 'notes': UPDATE_NOTE}, indent=1, ensure_ascii=False) + '\n')
    sw = (APP / 'shell' / 'sw.js').read_text().replace('__VERSION__', version)
    (docs / 'sw.js').write_text(sw)
    hook = ('window.__T={INK:INK,CLAUDE:CLAUDE,restoreProgress:restoreProgress,attemptOf:attemptOf,partsOf:partsOf,recordAttempt:recordAttempt,reportPDF:reportPDF,latestThree:latestThree,predict:predict,go:go,tab:tab,swap:swap,back:back,model:model,render:render,get S(){return S},set S(v){S=v},LESSONS:LESSONS,GAMES:GAMES,TTS:TTS,'
            'genPlan:genPlan,todaySession:todaySession,planOrder:planOrder,sessionPop:sessionPop,streakPop:streakPop,paperPassPop:paperPassPop,'
            'helloSheet:helloSheet,pepTalk:pepTalk,PEP:PEP,checkSession:checkSession,NOTIFY:NOTIFY,Notify:Notify,ED:ED,EDITION:EDITION,notifyAsk:notifyAsk,'
            'LV:LV,PAPERS:PAPERS,ITEMS:ITEMS,VOCAB:VOCAB,KANJI:KANJI,GRAMMAR:GRAMMAR,testQs:testQs,qFor:qFor,setLevel:setLevel,mergeStates:mergeStates,switchLevelState:switchLevelState,TALK:TALK,FREQ:FREQ,VIEWS:VIEWS,VSET:VSET,DECK:DECK,qFreq:qFreq,ITEM:ITEM,dueKeys:dueKeys,INK:INK,Glyph:Glyph,WritePad:WritePad,strokeOk:strokeOk,toKana:toKana,soundOf:soundOf,heardScore:heardScore,srsGrade:srsGrade,srsAdd:srsAdd,srsDue:srsDue,dueSoonest:dueSoonest,rb:rb,bare:bare,jx:jx,find5:find5,WORDS:WORDS,dropOldPapers:dropOldPapers,PAPERPLAN:PAPERPLAN,EXAMS:EXAMS,examInfo:examInfo,daySteps:daySteps,CLAUDE:CLAUDE,Hear:Hear,TYPES:TYPES,setS:x=>{S=x;}};')
    test = page.replace('\n})();</script>', '\n' + hook + '\n})();</script>').replace(FONTS, '<style>' + fontcss + '</style>')
    (ROOT / 'dist' / 'test.html').write_text(test)
    (ROOT / 'dist' / 'app.js').write_text(data + '\nwindow.PAPERS=' + pj + ';\n' + extra + '\n(function(){"use strict";\n' + app + '\n})();\n')
    print('v' + version, '· artifact', len(page.encode()) // 1024, 'KB · android', len((www / 'index.html').read_bytes()) // 1024, 'KB · web', len((docs / 'index.html').read_bytes()) // 1024, 'KB')


if __name__ == '__main__':
    build()
