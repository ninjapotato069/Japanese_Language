/* ===== 30 · Today: the next thing to do, today's list, the week, a word, the pass forecast ===== */
const KANA_TOTAL = KANA_ALL.h.length + KANA_ALL.k.length;
function counts() {
  let kana = 0, kj = 0, vo = 0, gr = 0, secs = 0;
  LESSONS.forEach(l => { if (!lessonDone(l.id)) return; const n = l.items.length; if (l.kind === 'kana') kana += n; else if (l.kind === 'kanji') kj += n; else if (l.kind === 'vocab') vo += n; else if (l.kind === 'grammar') gr += n; });
  Object.keys(S.mocks).forEach(p => { secs += Object.keys(S.mocks[p]).length; });
  return { kana, kj, vo, gr, secs, due: dueKeys().length };
}
function planStats() {
  const all = planOrder(), done = all.filter(l => lessonDone(l.id)).length;
  const fp = genPlan(today(), remainingLessons(), daysLeft(), S.set.mins);
  return { done, total: all.length, pct: all.length ? done / all.length : 1, fp };
}
function openTask(x) {
  switch (x.t) {
    case 'review': return go('review');
    case 'lesson': return go('lesson', { id: x.id });
    case 'listen': return go('listenset', { type: 'mix', task: 1 });
    case 'read': return go('readset', { type: pick(READ_TYPES()), task: 1 });
    case 'talk': return go('talkdaily', { task: 1 });
    case 'mock': return go('exam', x.full ? { p: x.p, s: 1, mode: 'exam', full: /^nat/.test(S.set.exam) ? 'nat' : 'jlpt' } : { p: x.p, s: x.s, mode: 'exam' });
    case 'vault': return x.id === 'all' ? go('vault', { task: 1 }) : go('vaultset', { id: x.id, task: 1 });
    case 'script': return go('script');
  }
}
const taskMark = x => (x.t === 'lesson' && LMAP[x.id] ? Array.from(LMAP[x.id].mark)[0] : { review: '復', listen: '聞', read: '読', talk: '話', mock: '試', vault: '暗', script: '当' }[x.t]) || '学';
const nextTask = ts => ts.tasks.filter(x => !x.extra).find(x => !taskDone(x)) || null;
function getAhead() {
  const ts = todaySession(), nl = nextLesson(ts.tasks.filter(x => x.t === 'lesson').map(x => x.id));
  return nl ? { title: nl.title, on: () => { S.today.tasks.push({ t: 'lesson', id: nl.id, extra: 1 }); save(); go('lesson', { id: nl.id }); } } : null;
}
function nextTaskButtons() {
  const ts = todaySession(), nx = nextTask(ts) || ts.tasks.find(x => !taskDone(x));
  return [nx ? h('button', { class: 'btn pink block', type: 'button', onclick: () => { NAV.stack = [{ name: 'home', p: {} }]; openTask(nx); } }, 'Next: ' + taskLabel(nx)[0]) : null,
    h('button', { class: nx ? 'btn ghost' : 'btn pink block', type: 'button', onclick: () => tab('home') }, 'Back to Today')];
}
function predict() {
  const rec = s => S.hist.filter(x => x.s === s).slice(-3);
  const avg = a => a.length ? sum(a, x => x.sc / x.mx) / a.length : null;
  const tsAvg = sec => { let r = 0, n = 0; Object.keys(TYPES).filter(t => TYPES[t][0] === sec).forEach(t => { const v = S.ts[t]; if (v) { r += v[0]; n += v[1]; } }); return n >= 6 ? r / n : null; };
  let a1 = avg(rec(1)), a2 = avg(rec(2)), a3 = avg(rec(3));
  if (a1 == null) a1 = tsAvg(1);
  if (a2 == null) a2 = tsAvg(2);
  if (a3 == null) a3 = tsAvg(3);
  const known = [a1, a2, a3].filter(x => x != null);
  if (!known.length) return null;
  const fb = sum(known) / known.length, partial = known.length < 3;
  const s12 = Math.round((a1 != null ? a1 : fb) * 42 + (a2 != null ? a2 : fb) * 78), s3 = Math.round((a3 != null ? a3 : fb) * 60), tot = s12 + s3;
  return { s12, s3, tot, partial, pass: s12 >= 38 && s3 >= 19 && tot >= PASSMARK, safe: s12 >= 60 && s3 >= 30 && tot >= Math.max(100, PASSMARK + 10) };
}
function mbar(label, v, max, min) {
  return h('div', { class: 'mbar' }, h('span', {}, label), h('span', { class: 'num' }, v + ' of ' + max),
    h('div', { class: 'track', role: 'img', 'aria-label': 'Pass line at ' + min }, h('i', { class: v >= min ? '' : 'low', style: 'width:' + clamp(v / max * 100, 0, 100) + '%' }), h('b', { style: 'left:' + (min / max * 100) + '%' })));
}
function predictorCard() {
  const P = predict(), card = h('div', { class: 'card stack' }, h('h2', {}, 'Pass forecast'));
  if (!P) { card.append(h('p', { class: 'mute', style: 'margin:0' }, 'Take one mock section and you get a forecast for each part of the exam, measured against the real pass lines.'), h('button', { class: 'btn small', type: 'button', style: 'justify-self:start', onclick: () => tab('mocks') }, 'Open the mock papers')); return card; }
  card.append(h('div', { class: 'verdict' }, P.safe ? h('span', { class: 'mk' }, 'On track to pass') : P.pass ? 'Just over the line' : 'Below the pass line for now'),
    h('div', { class: 'math' }, mbar('Vocabulary, grammar and reading', P.s12, 120, 38), mbar('Listening', P.s3, 60, 19), mbar('Total', P.tot, 180, PASSMARK)),
    h('div', { class: 'small mute' }, 'The red line is the minimum to pass. ' + (P.partial ? 'Take all three sections for a full forecast.' : 'Based on your last three attempts at each section.')));
  return card;
}
function weakCard() {
  const rows = Object.keys(S.ts).filter(t => TYPES[t] && hasType(t) && S.ts[t][1] >= 4).map(t => ({ t, acc: S.ts[t][0] / S.ts[t][1], n: S.ts[t][1] })).filter(r => r.acc < 0.85).sort((a, b) => a.acc - b.acc).slice(0, 3);
  const items = Object.keys(S.srs).filter(k => S.srs[k][3] >= 2 && ITEM(k)).sort((a, b) => S.srs[b][3] - S.srs[a][3]).slice(0, 8);
  if (!rows.length && !items.length) return null;
  return h('div', { class: 'card' }, h('h2', {}, 'Fix these first'), h('div', { class: 'list' },
    items.length ? row('直', 'Your ' + items.length + ' most-missed cards', 'A quick round with only these', () => go('review', { keys: items.join(',') })) : null,
    rows.map(r => row(TYPES[r.t][3] || '問', TYPES[r.t][1], Math.round(r.acc * 100) + '% right over ' + r.n + ' questions', () => openDrill(r.t)))));
}
function weekStrip() {
  const t = today(), mon = addDays(t, -((weekday(t) + 6) % 7));
  return h('div', { class: 'week7', role: 'img', 'aria-label': 'Study days this week' }, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => {
    const day = addDays(mon, i), on = !!(S.days[day] && S.days[day].x > 0);
    return h('span', { class: (on ? 'on' : '') + (day === t ? ' now' : '') }, d, h('i', {}, on ? '○' : String(parseYmd(day).getDate())));
  }));
}
function wordCard() {
  const w = wordOfDay(), cx = contextFor(w), it = ITEMS['v:' + w.id];
  return h('div', { class: 'card stack', style: 'gap:8px' }, h('div', { class: 'sechead' }, h('h2', {}, 'Word of the day')),
    h('div', { class: 'wod' }, h('div', {}, h('div', { class: 'w' }, w.kanji || w.kana), h('div', { class: 'r' }, (w.kanji ? w.kana + ', ' : '') + w.en)), sayBtn(w.kana), cx ? h('div', { class: 'cx ctx', html: cx }) : null),
    it && !S.srs['v:' + w.id] ? h('button', { class: 'linkish', type: 'button', onclick: e => { srsAdd('v:' + w.id); save(); e.currentTarget.replaceWith(h('span', { class: 'small mute' }, 'In your review deck.')); updateChips(); } }, 'Add to my review deck') : null);
}
function taskRow(x) {
  const d = taskDone(x), lb = taskLabel(x), r = x.t === 'lesson' ? S.les[x.id] || {} : {}, part = !d && !!(r.m || r.u);
  return h('button', { class: 'task' + (d ? ' done' : ''), type: 'button', onclick: () => openTask(x) },
    d ? Sumi() : h('span', { class: 'bub' + (x.extra ? ' extra' : '') + (part ? ' part' : '') }, x.extra ? '+' : ''),
    h('span', { class: 't' }, h('b', {}, lb[0]), h('small', {}, d ? 'Done' : part ? (r.u ? 'Only the test is left' : 'Next step: understand') : (x.extra ? 'Bonus. ' : '') + lb[1])), h('span', { class: 'min' }, taskMin(x) + ' min'));
}
view('home', 'home', () => {
  const root = h('div', { class: 'stack', style: 'gap:22px' }), ex = examInfo(), dl = daysLeft(), ts = todaySession(), g = greetLine(), nx = nextTask(ts), ahead = nx ? null : getAhead();
  const core = ts.tasks.filter(x => !x.extra), left = core.filter(x => !taskDone(x)), name = dayNick();
  $('#bar-title').textContent = 'Today';
  const lb = nx ? taskLabel(nx) : null, mark = dl < 0 ? '次' : nx ? taskMark(nx) : '済';
  const big = dl < 0 ? 'Choose your next exam' : nx ? lb[0] : 'Done for today';
  const sub = dl < 0 ? 'Your ' + ex.name + ' date has passed. Pick the next one and the plan rebuilds around it.' : nx ? lb[1] + (lb[1] ? ', ' : '') + taskMin(nx) + ' minutes' : (streakNow() > 1 ? streakNow() + ' days in a row. ' : '') + 'Rest, or get ahead while it is fresh.';
  const band = h('div', { class: 'band hero' }, h('div', { class: 'today-hero' },
    h('p', { class: 'greet' }, h('span', {}, withName(g.jp, name) + (name ? '' : '。') + ' ' + fmtDate(today(), { weekday: 'long', day: 'numeric', month: 'long' })), dl > 0 ? h('span', {}, h('b', { class: 'num' }, dl), (dl === 1 ? ' day to ' : ' days to ') + ex.name) : dl === 0 ? h('b', {}, 'Exam day') : null),
    h('div', {}, h('h2', {}, big), h('p', { class: 'sub' }, sub)), GlyphCell(mark, { ghost: false }),
    h('div', { class: 'cta' }, dl < 0 ? h('button', { class: 'btn primary block', type: 'button', onclick: () => go('settings') }, 'Pick a date')
      : nx ? h('button', { class: 'btn primary block', type: 'button', onclick: () => openTask(nx) }, nx.t === 'lesson' && (S.les[nx.id] || {}).m ? 'Continue' : 'Start')
      : ahead ? h('button', { class: 'btn primary block', type: 'button', onclick: ahead.on }, 'Get ahead: ' + ahead.title) : h('button', { class: 'btn primary block', type: 'button', onclick: () => tab('mocks') }, 'Try a mock paper'))));
  root.append(band);
  heroTop(band);
  const note = ED.homeNote ? todayNote(name) : (dl >= 0 && PEP.countdown[dl]) || (lastActiveGap() >= 2 ? dayPick(PEP.back, 'back') : '');
  if (note && loveOn()) root.append(h('p', { class: 'pep', style: 'font-size:17px' }, tpl(note, name)));
  const st = planStats(), fp = st.fp;
  root.append(h('section', {}, h('div', { class: 'sechead' }, h('h2', {}, 'Today’s session'), h('span', { class: 'small mute' }, left.length ? sum(left, taskMin) + ' min left' : 'all done')), h('div', { class: 'list' }, ts.tasks.map(taskRow))));
  if (fp.compressed && dl > 0) root.append(h('div', { class: 'note small' }, 'To cover everything by ' + fmtDate(ex.date) + ' you need about ' + fp.need + ' minutes a day, and you set ' + S.set.mins + '. ', h('button', { class: 'linkish', type: 'button', style: 'display:inline;min-height:0;padding:0', onclick: () => go('settings') }, 'Change the plan')));
  const n = streakNow();
  root.append(h('div', { class: 'card stack' }, h('div', { class: 'sechead' }, h('h2', {}, 'This week'), n ? h('span', { class: 'small mute', style: 'display:inline-flex;gap:8px;align-items:center' }, plural(n, 'day') + ' in a row', Tally(n)) : null), weekStrip()));
  root.append(h('div', { class: 'band field stack' }, h('h2', {}, 'A spare five minutes'), h('div', { class: 'quick' },
    h('button', { type: 'button', onclick: () => go('listenset', { type: 'mix' }) }, h('b', {}, 'Listening'), h('span', {}, 'A few exam questions')),
    LV === 'n5' ? h('button', { type: 'button', onclick: () => go('game', { id: 'kana' }) }, h('b', {}, 'Kana Rush'), h('span', {}, 'One-minute warm-up')) : h('button', { type: 'button', onclick: () => go('readset', { type: 'tanbun' }) }, h('b', {}, 'Reading'), h('span', {}, 'One short text')),
    h('button', { type: 'button', onclick: () => go('write') }, h('b', {}, 'Writing'), h('span', {}, 'Trace five characters')),
    h('button', { type: 'button', onclick: () => go('talkdaily') }, h('b', {}, 'Speaking'), h('span', {}, 'The daily workout')))));
  root.append(wordCard(), predictorCard());
  kid(root, weakCard());
  cloudReady.then(() => { if (!root.isConnected) return; if (!S.setup) setupSheet(); else { if (!whatsNewOnce() && ED.dailySheet) helloSheet(); streakPop(); notifyAsk(); } });
  return root;
});
