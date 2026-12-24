/* ===== 34 · Me: exam voucher, progress, plan, exam-day script, settings, backup, versions ===== */
const UPDATE_URL = 'https://raw.githubusercontent.com/ninjapotato069/Japanese_Language/main/docs/version.json';
const RELEASES_URL = 'https://github.com/ninjapotato069/Japanese_Language/tree/main/releases';
const DATES = [
  ['JLPT, Sunday 4 July 2027', 'In India, registration for July usually opens around March or April. Watch jlpt.jp and your city’s host centre.'],
  ['JLPT, Sunday 5 December 2027', 'Registration for December usually opens in August. The JLPT runs on the first Sunday of July and of December.'],
  ['NAT-TEST 2027, all centres in India', '21 February (register by 22 January), 11 April (12 March), 13 June (14 May), 22 August (23 July), 12 December (12 November).'],
  ['NAT-TEST 2027, some centres', 'Pune, Chennai and Mumbai: 17 October (register by 17 September). Chennai and Kolkata run most other months too.']
];
const SOURCES = [
  ['JLPT official site', 'https://www.jlpt.jp/e/', 'Levels, dates, scoring and pass rules'],
  ['NAT-TEST official site', 'https://www.nat-test.jp/', 'Test dates, centres and the ' + LVINFO[LV].nat + ' format'],
  ['NAT-TEST 2027 dates for India', 'https://nihongofree.com/en/jobs-with-japanese/nat-test-2027-dates-india/', 'Dates, deadlines and centres, from the official schedule'],
  ['Tofugu: Learn Hiragana', 'https://www.tofugu.com/japanese/learn-hiragana/', 'The picture-hook method behind the kana hooks'],
  ['Tae Kim’s Guide to Japanese', 'https://guidetojapanese.org/learn/', 'Plain explanations of the grammar'],
  ['JLPT Sensei', 'https://jlptsensei.com/jlpt-' + LV + '-grammar-list/', 'Cross-check for the ' + LVNAME + ' grammar list'],
  ['Tanos', 'http://www.tanos.co.uk/jlpt/jlpt' + LVN + '/', 'The classic ' + LVNAME + ' word and kanji lists'],
  ['KanjiVG', 'https://kanjivg.tagaini.net/', 'Stroke order for every kana and kanji (CC BY-SA 3.0)'],
  ['JMdict and KANJIDIC', 'https://www.edrdg.org/', 'Meanings and readings for the N4 to N1 packs and the words you tap (CC BY-SA 4.0)'],
  ['Tatoeba and the Tanaka Corpus', 'https://tatoeba.org/', 'Example sentences for N4 to N1 words (CC BY)'],
  ['NHK News Web Easy', 'https://www3.nhk.or.jp/news/easy/', 'News in simple Japanese, for extra reading'],
  ['FSRS', 'https://github.com/open-spaced-repetition', 'The formula that times your reviews'],
  ['LINE Seed JP, Klee One, Shippori Mincho', 'https://openfontlicense.org/', 'The typefaces (SIL Open Font License 1.1)'],
  ['Claude', 'https://claude.ai/', 'Wrote the lessons, the notes and every exam question. No Japanese teacher has checked them, so trust your textbook if one looks wrong']
];
const extLink = (url, label) => h('a', { href: url, target: '_blank', rel: 'noopener' }, label);
const sourcesList = () => h('div', { class: 'list' }, SOURCES.map(s => h('div', { class: 'li' }, h('span', { class: 'body' }, h('b', {}, extLink(s[1], s[0])), h('span', {}, s[2])))));

/* ---------- the hub ---------- */
function voucher() {
  const ex = examInfo(), dl = daysLeft(), st = planStats();
  return h('div', { class: 'stack', style: 'gap:10px' }, h('div', { class: 'voucher' },
    h('div', { class: 'hd' }, '受験票', h('small', {}, 'Exam voucher')),
    h('div', {}, h('small', {}, 'Exam'), h('div', {}, h('b', {}, ex.name))),
    h('div', { class: 'ph' }, dl >= 0 ? h('b', {}, dl === 0 ? '今日' : String(dl)) : h('b', { style: 'font-size:24px' }, '済'), h('small', {}, dl > 1 ? 'days left' : dl === 1 ? 'day left' : dl === 0 ? 'today' : 'date passed')),
    h('div', {}, h('small', {}, 'Date'), h('div', {}, h('b', {}, fmtLong(ex.date)))),
    h('div', {}, h('small', {}, 'Study time'), h('div', {}, h('b', {}, S.set.mins + ' minutes a day'))),
    h('div', { class: 'ft' }, h('div', { class: 'row', style: 'flex-wrap:nowrap' }, h('span', { class: 'small', style: 'white-space:nowrap' }, st.done + ' of ' + st.total + ' lessons'), h('div', { class: 'grow' }, bar(st.pct, 'gold'))))),
    h('button', { class: 'linkish', type: 'button', onclick: () => go('settings') }, 'Change level, exam or study time'));
}
function heatmap() {
  const weeks = Math.min(26, Math.max(14, Math.floor((Math.min(window.innerWidth, 760) - 40) / 19))), t = today(), start = addDays(t, -((weekday(t) + 6) % 7) - (weeks - 1) * 7), g = h('div', { class: 'heat', role: 'img', 'aria-label': 'Study days over the last ' + weeks + ' weeks' }), goal = dailyGoal();
  for (let i = 0; i < weeks * 7; i++) { const d = addDays(start, i), x = (S.days[d] && S.days[d].x) || 0; g.append(h('i', { class: d > t ? 'f' : !x ? '' : x >= goal * 1.5 ? 'c' : x >= goal ? 'b' : 'a', title: fmtDate(d) + ': ' + x + ' XP' })); }
  return g;
}
view('me', 'me', () => {
  const root = h('div', { class: 'stack', style: 'gap:22px' }), c = counts(), lv = level(), deck = Object.keys(S.srs).filter(k => ITEM(k)).length;
  $('#bar-title').textContent = 'Me';
  root.append(voucher());
  const cell = (v, l) => h('div', {}, h('b', {}, String(v)), h('span', {}, l));
  root.append(h('div', { class: 'stats' }, cell(streakNow(), 'day streak'), cell(S.streak.best || 0, 'best streak'), cell(S.xp.toLocaleString('en'), 'XP'), cell(deck.toLocaleString('en'), 'cards in review'), cell(Object.keys(S.wr || {}).length, 'characters written'), cell(c.secs, 'mock sections')));
  root.append(h('div', { class: 'card stack' }, h('div', { class: 'sechead' }, h('h2', {}, lv.jp), h('span', { class: 'small mute' }, 'Rank ' + lv.n + ', ' + lv.en)), bar(lv.pct, 'gold'), h('div', { class: 'small mute' }, lv.hi > lv.lo ? (lv.hi - S.xp).toLocaleString('en') + ' XP to ' + (LEVELS[lv.n] || [0, ''])[1] : 'Top rank'), heatmap()));
  root.append(predictorCard());
  kid(root, weakCard());
  root.append(h('div', { class: 'card' }, h('h2', {}, 'Plan and settings'), h('div', { class: 'list' },
    row('道', 'The plan', 'Every day until your exam', () => go('route')),
    row('当', 'Exam-day script', 'What to pack, when to arrive, how to pace yourself', () => go('script')),
    row('策', 'Ten cheat codes', 'The shortest way to a pass, and tactics for each section', () => go('codes')),
    row('設', 'Settings', 'Level, exam, voice, reminders, backup', () => go('settings')),
    row('新', 'What’s new', 'Version ' + APP_VERSION, () => sheet(whatsNew)))));
  return root;
});

/* ---------- plan ---------- */
const taskTag = x => x.t === 'lesson' ? (LMAP[x.id] ? LMAP[x.id].title : 'Lesson') : x.t === 'mock' ? (x.full ? 'Full mock ' + x.p : 'Mock ' + x.p + ', ' + SECNAME[x.s].toLowerCase()) : { review: 'Review', listen: 'Listening', read: 'Reading', vault: 'Cheat sheet', script: 'Exam-day script', talk: 'Speaking' }[x.t];
function sessionRow(se, isToday) {
  const core = se.tasks.filter(x => !x.extra), done = isToday && core.every(taskDone);
  return h('button', { class: 'sess' + (isToday ? ' today' : '') + (done ? ' done' : ''), type: 'button', onclick: () => sessionSheet(se, isToday) },
    h('span', { class: 'd' }, h('b', {}, String(parseYmd(se.date).getDate())), h('span', {}, fmtDate(se.date, { weekday: 'short' }))),
    h('span', { class: 'tags' }, core.map(taskTag).join(', ')), h('span', { class: 'small mute num' }, sum(core, taskMin) + ' min'));
}
function sessionSheet(se, isToday) {
  sheet(close => [h('h2', {}, (isToday ? 'Today, ' : '') + fmtLong(se.date)),
    h('div', { class: 'list' }, se.tasks.map(x => { const lb = taskLabel(x), can = isToday || x.t === 'lesson'; return h(can ? 'button' : 'div', { class: 'li', type: can ? 'button' : null, onclick: can ? () => { close(); openTask(x); } : null }, h('span', { class: 'body' }, h('b', {}, lb[0]), h('span', {}, (lb[1] ? lb[1] + ', ' : '') + taskMin(x) + ' min')), can ? chev() : null); })),
    h('button', { class: 'btn', type: 'button', onclick: close }, 'Close')]);
}
view('route', 'me', p => {
  const root = h('div', { class: 'stack' }), ex = examInfo(), dl = daysLeft(), ts = todaySession(), fp = futurePlan(), whole = genPlan(today(), remainingLessons(), dl, S.set.mins);
  root.append(head('The plan', 'New lessons first, reviews every day, then mock papers until the exam.'));
  if (p.anchor === 'script') later(0, () => swap('script'), root);   // links saved by older versions
  const phases = h('div', { class: 'phasebar', role: 'img', 'aria-label': 'Plan phases' });
  [['p2', 'Lessons', whole.learnDays], ['p3', 'Mocks', whole.mockDays], ['p4', '', whole.tail]].forEach(x => { if (x[2] > 0) phases.append(h('span', { class: x[0], style: 'flex:' + Math.max(x[2], 1) }, x[1] ? x[1] + ', ' + plural(x[2], 'day') : '')); });
  root.append(h('div', { class: 'kv' }, h('span', { class: 'mute' }, 'Exam'), h('b', {}, ex.name + ', ' + fmtLong(ex.date)), h('span', { class: 'mute' }, 'Lessons left'), h('b', {}, whole.lessons + ', about ' + Math.round(whole.total / 60) + ' hours'), h('span', { class: 'mute' }, 'Time a day'), h('b', {}, (whole.need || S.set.mins) + ' minutes needed, ' + S.set.mins + ' set')));
  if (whole.sessions.length > 1) root.append(phases);
  if (whole.compressed) root.append(h('div', { class: 'note small' }, 'This plan needs more than your daily time. Add minutes, or pick a later exam, for a lighter load.'));
  root.append(h('button', { class: 'btn small', type: 'button', style: 'justify-self:start', onclick: () => go('settings') }, 'Change level, exam or time'));
  const list = h('div', { class: 'weekrows' }), all = [{ date: ts.date, tasks: ts.tasks }].concat(fp.sessions), limit = p.all ? all.length : 21;
  let lastWeek = '', shown = 0;
  all.forEach((se, i) => {
    if (shown >= limit) return;
    const d = parseYmd(se.date), mon = addDays(se.date, -((d.getDay() + 6) % 7));
    if (mon !== lastWeek) { lastWeek = mon; list.append(h('h3', {}, 'Week of ' + fmtDate(mon, { day: 'numeric', month: 'long' }))); }
    list.append(sessionRow(se, i === 0)); shown++;
  });
  root.append(list);
  if (all.length > limit) root.append(h('button', { class: 'btn', type: 'button', onclick: () => swap('route', { all: 1 }) }, 'Show all ' + all.length + ' days'));
  if (dl <= 0) root.append(h('div', { class: 'empty' }, 'The exam date has passed. Pick a new one in Settings.'));
  root.append(h('div', { class: 'card stack' }, h('h2', {}, 'Exam dates'), DATES.map(d => h('div', {}, h('b', {}, d[0]), h('div', { class: 'small mute' }, d[1]))), h('div', { class: 'small mute' }, 'Checked on 24 December 2026. Confirm on the official sites before you pay.')));
  return root;
});
view('script', 'me', () => {
  const root = h('div', { class: 'stack' });
  root.append(head('Exam-day script'), examScript().map(s => h('div', { class: 'card' }, h('h2', {}, s[0]), h('ul', { style: 'margin:8px 0 0;padding-left:20px' }, s[1].map(t => h('li', {}, t))))).reduce((f, x) => { f.append(x); return f; }, document.createDocumentFragment()));
  if (!(dayRec().scr)) { dayRec().scr = 1; save(); checkSession(); }
  return root;
});
view('codes', 'me', () => {
  const root = h('div', { class: 'stack' });
  root.append(head('Ten cheat codes', 'Learn what the test asks, review it on a schedule, then train on real-format papers.'));
  root.append(h('div', { class: 'codes' }, levelCodes().map(c => h('div', { class: 'code' }, h('b', {}, c[0]), h('p', {}, c[1])))));
  levelSections().forEach(s => root.append(h('div', { class: 'card' }, h('h2', {}, s[0]), h('ul', { style: 'margin:8px 0 0;padding-left:20px' }, s[1].map(t => h('li', {}, t))))));
  root.append(h('div', { class: 'card stack' }, h('h2', {}, 'The pass line'), h('div', { class: 'math' }, mbar('Vocabulary, grammar and reading', 38, 120, 38), mbar('Listening', 19, 60, 19), mbar('Total', PASSMARK, 180, PASSMARK)), h('p', { class: 'small', style: 'margin:0' }, PASS_TEXT)));
  return root;
});

/* ---------- versions ---------- */
const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
function whatsNew(close) {
  return [h('h2', {}, 'What’s new in ' + APP_VERSION), h('ul', { style: 'margin:0;padding-left:20px;display:grid;gap:7px' }, CHANGES[0][1].map(t => h('li', {}, t))),
    h('details', {}, h('summary', {}, 'Earlier versions'), CHANGES.slice(1).map(c => h('div', { style: 'margin-top:10px' }, h('b', {}, c[0]), h('ul', { class: 'small', style: 'margin:2px 0 0;padding-left:20px' }, c[1].map(t => h('li', {}, t)))))),
    h('button', { class: 'btn pink block', type: 'button', onclick: close }, 'Got it')];
}
function whatsNewOnce() {
  if (S.lv.ver === APP_VERSION) return false;
  const fresh = !S.lv.ver && !S.xp;
  S.lv.ver = APP_VERSION; save(true);
  if (fresh || SHEETS.length) return false;
  whenCalm(() => sheet(whatsNew));
  return true;
}
function updateRow() {
  if (!window.AndroidApp) return h('p', { class: 'small mute', style: 'margin:0' }, 'Version ' + APP_VERSION + '. The web version updates itself.');
  const out = h('div', { class: 'small' });
  const check = h('button', { class: 'btn small', type: 'button', style: 'justify-self:start', onclick: async () => {
    out.textContent = 'Checking…';
    try {
      const r = await fetch(UPDATE_URL, { cache: 'no-store' }), v = await r.json();
      if (v && v.version && newer(v.version, APP_VERSION)) {
        out.innerHTML = '';
        out.append(h('b', {}, 'Version ' + v.version + ' is out. '), v.notes ? v.notes + ' ' : 'Install it over this one; your progress stays. ', extLink('https://github.com/ninjapotato069/Japanese_Language/raw/main/' + v.apk, 'Download it'));
      } else out.textContent = 'You have the latest version.';
    } catch (e) { out.innerHTML = ''; out.append('Could not check right now. ', extLink(RELEASES_URL, 'Open the releases page')); }
  } }, 'Check for updates');
  return h('div', { class: 'stack', style: 'gap:8px' }, h('div', {}, 'Version ' + APP_VERSION + ', Android'), check, out);
}

/* ---------- level, exam and time ---------- */
const examKind = id => /^jlpt/.test(id) ? 'jlpt' : /^nat/.test(id) ? 'nat' : 'custom';
function examPick(draft) {
  const box = h('div', { class: 'stack', style: 'gap:8px' });
  const open = kind => Object.keys(EXAMS).filter(id => examKind(id) === kind && EXAMS[id][1] >= today());
  const draw = () => {
    const kind = examKind(draft.exam); box.innerHTML = '';
    box.append(chipset([['jlpt', 'JLPT'], ['nat', 'NAT-TEST'], ['custom', 'Another date']], kind, v => { draft.exam = v === 'custom' ? 'custom' : open(v)[0] || 'custom'; draw(); }));
    if (kind === 'custom') box.append(h('input', { class: 'field', id: 'exam-date', type: 'date', value: draft.date || EXAMS.jlpt27[1], min: today(), 'aria-label': 'Exam date', onchange: e => { draft.date = e.target.value; } }));
    else {
      const note = h('div', { class: 'small mute' });
      const upd = () => { const e = EXAMS[draft.exam]; note.textContent = e && e[2] ? e[2] : ''; };
      if (open(kind).indexOf(draft.exam) < 0) draft.exam = open(kind)[0];
      box.append(chipset(open(kind).map(id => [id, fmtDate(EXAMS[id][1], { day: 'numeric', month: 'short', year: 'numeric' })]), draft.exam, v => { draft.exam = v; upd(); }), note);
      upd();
    }
  };
  draw();
  return box;
}
function settingsControls(draft) {
  const kanaWrap = h('div', { class: 'stack', style: 'gap:6px', hidden: draft.lv !== 'n5' }, h('h3', {}, 'Can you read kana?'), chipset([['none', 'Not yet'], ['hira', 'Hiragana'], ['both', 'Both']], draft.kana, v => { draft.kana = v; }));
  const blurb = h('div', { class: 'small mute' }, LVINFO[draft.lv].blurb);
  const group = (t, x) => h('div', { class: 'stack', style: 'gap:6px' }, h('h3', {}, t), x);
  return [group('Your level', [levelPicker(draft.lv, v => { draft.lv = v; kanaWrap.hidden = v !== 'n5'; blurb.textContent = LVINFO[v].blurb; }), blurb]), group('Your exam', examPick(draft)),
    group('Minutes a day', chipset([20, 30, 45, 60, 90].map(x => [String(x), String(x)]), String(draft.mins), v => { draft.mins = +v; })), kanaWrap];
}
function levelPicker(now, on) {
  const box = h('div', { class: 'lvpick', role: 'group', 'aria-label': 'JLPT level' });
  LVS.forEach(lv => { const b = h('button', { type: 'button', 'data-lv': lv, 'aria-pressed': String(lv === now), disabled: lv !== 'n5' && !PACKS[lv], onclick: () => { box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); buzz(6); on(lv); } }, LVINFO[lv].name); b.append(Ring()); box.append(b); });
  return box;
}
const planDraft = () => ({ exam: S.set.exam, mins: S.set.mins, kana: S.set.kana, date: S.set.date, lv: LV });
function applySettings(draft) {
  S.set.exam = draft.exam; S.set.mins = draft.mins; S.set.kana = draft.kana;
  if (draft.exam === 'custom' && draft.date) S.set.date = draft.date;
  S.today = null; save();
  if (draft.lv && draft.lv !== LV) { setLevel(draft.lv); return true; }   // saves and reloads the page at the new level
  return false;
}
function levelSheet() {
  sheet(close => [h('h2', {}, 'Switch level'), h('p', { class: 'small mute', style: 'margin:0' }, 'Each level keeps its own lessons, reviews and scores.'),
    h('div', { class: 'list' }, LVS.map(lv => { const m = h('span', { class: 'mark' }, LVINFO[lv].name); if (lv === LV) m.append(Ring());
      return h('button', { class: 'li lvrow' + (lv === LV ? ' on' : ''), type: 'button', 'data-lv': lv, disabled: lv !== 'n5' && !PACKS[lv], onclick: () => { close(); if (lv !== LV) setLevel(lv); } }, m, h('span', { class: 'body' }, h('b', {}, LVINFO[lv].blurb.split(':')[0]), h('span', {}, LVINFO[lv].blurb.split(':')[1]))); })),
    h('button', { class: 'btn', type: 'button', onclick: close }, 'Close')]);
}
function setupSheet() {
  if (SHEETS.length) return;
  const draft = planDraft();
  sheet(close => ED.setup().concat([settingsControls(draft),
    h('button', { class: 'btn pink block', type: 'button', onclick: () => { S.setup = true; S.lv.hello = today(); if (applySettings(draft)) return; close(); render(); toast(ED.setupToast()); Notify.sync(); } }, 'Build my plan'),
    h('button', { class: 'linkish', type: 'button', style: 'justify-self:center', onclick: () => moveSheet() }, 'I have progress in an older version')]));
}

/* ---------- moving progress between devices and versions ---------- */
function restoreProgress(text) {
  let s = null;
  try { s = JSON.parse(String(text).trim()); } catch (e) {}
  if (!s || s.v !== 1) { toast('That is not a progress code. Copy the whole code and try again.'); return; }
  const put = () => { SHEETS.slice().forEach(cl => cl()); S = normalize(s); S.setup = true; S.lv.ver = APP_VERSION; S.resetAt = Date.now(); save(); if (levelOf(S) !== LV) { reopen(); return; } applyTheme(); Notify.sync(); tab('home'); toast('Progress restored: ' + S.xp.toLocaleString('en') + ' XP'); };
  if (pristine()) put(); else confirmSheet('Replace the progress on this device?', 'The code holds ' + (s.xp || 0).toLocaleString('en') + ' XP. This device has ' + S.xp.toLocaleString('en') + ' XP.', 'Replace', put);
}
function moveSheet() {
  sheet(close => {
    const box = h('textarea', { class: 'field', id: 'move-code', placeholder: 'Paste the progress code here', 'aria-label': 'Progress code' });
    const clip = !!(window.AndroidApp && AndroidApp.clip);
    return [h('h2', {}, 'Bring your progress over'), h('ol', { style: 'margin:0;padding-left:22px;display:grid;gap:6px' }, h('li', {}, 'Open the older app and go to Settings.'), h('li', {}, 'Tap “Copy progress code”.'), h('li', {}, 'Come back here and paste it.')),
      clip ? h('button', { class: 'btn pink block', type: 'button', onclick: () => { let t = ''; try { t = AndroidApp.clip() || ''; } catch (e) {} if (!/"v":1/.test(t)) { toast('No progress code on the clipboard yet'); return; } restoreProgress(t); } }, 'Paste the code') : null, box,
      h('div', { class: 'row' }, h('button', { class: 'btn' + (clip ? '' : ' pink'), type: 'button', onclick: () => restoreProgress(box.value) }, 'Restore'), h('button', { class: 'btn ghost', type: 'button', onclick: close }, 'Cancel')), h('p', { class: 'small mute', style: 'margin:0' }, 'Keep the older app installed until you see your progress here.')];
  });
}
function copyText(t, done) {
  const fail = () => toast('Select the text and copy it');
  if (window.AndroidApp && AndroidApp.copy) { try { AndroidApp.copy(t); toast(done); return; } catch (e) {} }
  try { navigator.clipboard.writeText(t).then(() => toast(done), fail); } catch (e) { fail(); }
}

/* ---------- diagnostics ---------- */
function taskWhy(x) {
  const d = dayRec();
  if (x.t === 'lesson') { const r = S.les[x.id] || {}; return r.p ? 'test finished, ' + (r.t || 0) + '% right first time' : r.u ? 'test not finished yet' : r.m ? 'understand and test left' : 'not started'; }
  if (x.t === 'review') return d.rev ? 'review round done' : dueKeys().length + ' cards due';
  if (x.t === 'listen') return (d.lis || 0) + ' listening sets today';
  if (x.t === 'read') return (d.rd || 0) + ' reading sets today';
  if (x.t === 'mock') return taskDone(x) ? 'submitted' : 'not submitted yet';
  if (x.t === 'talk') return d.tk ? 'workout done' : 'bonus, not done yet';
  return taskDone(x) ? 'done' : 'not done';
}
function storageCheck() {
  const out = [];
  if (window.AndroidApp && AndroidApp.load) { try { const raw = AndroidApp.load(), s = raw ? JSON.parse(raw) : null; out.push('phone storage ' + (s && s.updated === S.updated ? 'OK' : s ? 'behind' : 'empty')); } catch (e) { out.push('phone storage error: ' + e.message); } }
  try { const raw = localStorage.getItem(KEY), s = raw ? JSON.parse(raw) : null; out.push('browser storage ' + (s && s.updated === S.updated ? 'OK' : s ? 'behind' : 'empty')); } catch (e) { out.push('browser storage blocked'); }
  if (window.claude) out.push('account sync ' + (Cloud.on ? 'on' : 'off'));
  return out.join(', ');
}
function saveTest() {
  const probe = 'probe-' + Date.now();
  S.probe = probe; save();
  const found = [];
  if (window.AndroidApp && AndroidApp.load) { try { found.push(['phone storage', JSON.parse(AndroidApp.load() || '{}').probe === probe]); } catch (e) { found.push(['phone storage', false]); } }
  try { found.push(['browser storage', JSON.parse(localStorage.getItem(KEY) || '{}').probe === probe]); } catch (e) { found.push(['browser storage', false]); }
  delete S.probe; save(true);
  if (!found.some(f => f[1])) return '✗ Nothing could be saved on this device.';
  return found.map(f => (f[1] ? '✓ ' : '✗ ') + f[0]).join('  ');
}
function diagReport() {
  const ts = todaySession(), L = [];
  L.push('JLPT Cheat Codes v' + APP_VERSION + ', level ' + LVNAME + (window.AndroidApp ? ', Android app ' : ', web ') + (navigator.userAgent.match(/Android [\d.]+|iPhone OS [\d_]+|Windows NT [\d.]+|Mac OS X [\d_]+/) || [''])[0] + ' ' + (navigator.userAgent.match(/Chrome\/\d+/) || [''])[0]);
  L.push('Study day ' + today() + ', now ' + new Date().toLocaleString('en-GB'));
  L.push('Last saved ' + (S.updated ? new Date(S.updated).toLocaleString('en-GB') : 'never') + ', ' + storageCheck());
  L.push('Japanese voice ' + (TTS.can() ? 'found' : 'missing') + ', microphone ' + (Hear.ok() ? 'available' : 'not available'));
  if (Notify.ok()) L.push('Notifications ' + Notify.state() + ', ' + NOTIFY.slots.map(s => { const p = Notify.pref(s.id); return s.id + ' ' + p.t + (p.on ? '' : ' off'); }).join(', '));
  L.push(Object.keys(S.les).filter(k => S.les[k].p).length + ' lessons complete, ' + S.xp + ' XP, ' + streakNow() + '-day streak');
  L.push("Today's session:");
  ts.tasks.forEach(x => L.push('  ' + (taskDone(x) ? '✓' : '-') + ' ' + taskLabel(x)[0] + (x.extra ? ' (bonus)' : '') + ': ' + taskWhy(x)));
  const errs = S.diag || [];
  L.push('Recent errors: ' + (errs.length ? '' : 'none'));
  errs.slice(-6).forEach(e => L.push('  ' + e.t + ' v' + e.v + ' [' + e.at + '] ' + e.m));
  return L.join('\n');
}
view('diag', 'me', () => {
  const root = h('div', { class: 'stack' }), rep = h('pre', { class: 'diag' }, diagReport()), res = h('div', { class: 'small' });
  root.append(head('Diagnostics', 'If something does not save, copy this report and send it over.'), rep, res, h('div', { class: 'row' },
    h('button', { class: 'btn small', type: 'button', onclick: () => { const ok = saveTest(); res.textContent = ok; res.style.color = ok.indexOf('✗') >= 0 ? 'var(--bad)' : 'var(--good)'; rep.textContent = diagReport(); } }, 'Run save test'),
    h('button', { class: 'btn small', type: 'button', onclick: () => copyText(diagReport(), 'Report copied') }, 'Copy report'),
    h('button', { class: 'btn small ghost', type: 'button', onclick: () => { S.diag = []; save(true); rep.textContent = diagReport(); } }, 'Clear error log')));
  return root;
});

/* ---------- settings ---------- */
view('settings', 'me', () => {
  const root = h('div', { class: 'stack' }), draft = planDraft();
  root.append(head('Settings'));
  root.append(h('div', { class: 'stack', style: 'gap:20px' }, settingsControls(draft), h('button', { class: 'btn pink block', type: 'button', onclick: () => { S.setup = true; if (applySettings(draft)) return; toast('Plan rebuilt'); back(); } }, 'Save and rebuild the plan')));
  const rl = h('span', { class: 'num' }, S.set.rate.toFixed(2) + '×');
  const rate = h('input', { type: 'range', id: 'tts-rate', min: '0.6', max: '1.2', step: '0.05', value: String(S.set.rate), 'aria-label': 'Speech speed', oninput: e => { S.set.rate = +e.target.value; rl.textContent = S.set.rate.toFixed(2) + '×'; save(); } });
  const voice = TTS.android || !TTS.list.length ? null : h('select', { class: 'sel', id: 'tts-voice', 'aria-label': 'Voice', onchange: e => { S.set.voice = e.target.value; save(); TTS.pickVoice(); } },
    h('option', { value: '' }, 'Best Japanese voice'), TTS.list.map(v => h('option', { value: v.voiceURI, selected: v.voiceURI === S.set.voice }, v.name)));
  const sw = (id, label, on, set) => h('label', { class: 'toggle' }, h('input', { type: 'checkbox', id, checked: on, onchange: e => { set(e.target.checked); save(); } }), label);
  root.append(h('div', { class: 'card stack' }, h('h2', {}, 'Voice'), h('div', { class: 'row' }, h('label', { for: 'tts-rate' }, 'Speed'), rate, rl), voice, voiceHelp(),
    h('button', { class: 'btn small', type: 'button', style: 'justify-self:start', onclick: () => TTS.say('こんにちは。わたしの なまえは たなかです。どうぞ よろしく おねがいします。') }, ico('speak'), 'Test the voice'),
    Hear.ok() ? sw('mic', 'Check my speaking with the microphone', S.set.mic === true, v => { S.set.mic = v; }) : null));
  root.append(notifyCard() || '');
  root.append(h('div', { class: 'card stack', style: 'gap:6px' }, h('h2', {}, 'App'), sw('sfx', 'Sound effects', S.set.sfx, v => { S.set.sfx = v; }), PACK ? sw('furi', 'Readings above difficult kanji', S.set.furi !== false, v => { S.set.furi = v; applyTheme(); }) : null, navigator.vibrate ? sw('hap', 'Vibration', S.set.hap !== false, v => { S.set.hap = v; buzz(12); }) : null, sw('love', ED.loveLabel, S.set.love !== false, v => { S.set.love = v; updateChips(); }),
    h('h3', { style: 'margin-top:8px' }, 'Look'), chipset([['auto', 'Match phone'], ['light', 'Paper'], ['dark', 'Blackboard']], S.set.theme, v => { S.set.theme = v; save(); applyTheme(); })));
  const box = h('textarea', { class: 'field', id: 'progress-code', 'aria-label': 'Progress code', hidden: true });
  root.append(h('div', { class: 'card stack' }, h('h2', {}, 'Your progress'), h('p', { class: 'small mute', id: 'sync-state', style: 'margin:0' }, ''), h('p', { class: 'small', style: 'margin:0' }, 'To move to another phone or between the app and the web, copy the code here and paste it there.'),
    h('div', { class: 'row' }, h('button', { class: 'btn small', type: 'button', onclick: () => { box.hidden = false; box.value = JSON.stringify(S); box.select(); copyText(box.value, 'Progress code copied'); } }, 'Copy progress code'), h('button', { class: 'btn small', type: 'button', onclick: moveSheet }, 'Paste a code')), box,
    h('button', { class: 'linkish', type: 'button', style: 'color:var(--bad)', onclick: () => confirmSheet('Erase everything?', 'Lessons, reviews, streak and mock scores will be gone. Copy a progress code first if you might want them back.', 'Erase', () => { const keep = S.set; S = blankState(); S.set = keep; S.setup = true; S.mig = 3; S.lv.ver = APP_VERSION; S.resetAt = Date.now(); save(); tab('home'); toast('Progress erased'); }) }, 'Erase my progress')));
  root.append(h('div', { class: 'card stack' }, h('h2', {}, 'About'), updateRow(), h('div', { class: 'list' }, row(null, 'What’s new', 'Changes in every version', () => sheet(whatsNew)), row(null, 'Diagnostics', 'When something goes wrong', () => go('diag'))), h('details', {}, h('summary', {}, 'Sources and licences'), sourcesList())));
  later(10, updateSync, root);
  return root;
});
