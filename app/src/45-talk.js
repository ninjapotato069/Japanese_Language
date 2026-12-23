/* ===== 45 · Talk: speak from day one =====
   Built on the methods government language schools use to get people speaking fast:
   core vocabulary first (the most frequent words), anticipation (say it before you hear it, then check),
   shadowing (repeat straight after the voice), speech islands (prepared monologues about yourself),
   substitution drills (one frame, many fillers) and role-play missions. Talk progress is shared by every level. */
const TK = () => S.talk || (S.talk = {});
const tkPart = k => TK()[k] || (TK()[k] = {});
const READING_N = {};
FREQ.forEach(w => { READING_N[w.r] = (READING_N[w.r] || 0) + 1; });
FREQ.forEach((w, i) => { ITEMS['f:' + w.w] = { kind: 'freq', i, w: w.w, r: w.r, m: w.m, x: w.x, cv: w.cv }; });
const firstMeaning = m => String(m).split(/[;,]/)[0].trim().toLowerCase();
const CORE_BATCH = 20;
const coreBatches = () => Math.ceil(FREQ.length / CORE_BATCH);
const coreKeys = b => FREQ.slice(b * CORE_BATCH, (b + 1) * CORE_BATCH).map(w => 'f:' + w.w);
const coreLearned = () => FREQ.filter(w => S.srs['f:' + w.w]).length;
function talkScore() { return { done: coreLearned(), total: FREQ.length }; }
/* share of everyday Japanese text you can follow: the words learned from the top of the list, without gaps */
function coreCoverage() {
  let n = 0;
  while (n < FREQ.length && S.srs['f:' + FREQ[n].w]) n++;
  return { n, cv: n ? FREQ[n - 1].cv : 0 };
}
const say = (text, alt) => TTS.speak(text, alt ? { alt: true } : {});
const shadowGap = t => 900 + String(t).length * 170;

/* review-deck questions and cards for core words */
function qFreq(it, mode) {
  const key = 'f:' + it.w, fm = firstMeaning(it.m);
  const near = FREQ.slice(Math.max(0, it.i - 60), it.i + 60).filter(x => x.w !== it.w && firstMeaning(x.m) !== fm);
  const rest = FREQ.filter(x => x.w !== it.w && firstMeaning(x.m) !== fm);
  const w = it.w + (it.r !== it.w ? '（' + it.r + '）' : '') + ' = ' + it.m;
  mode = mode || pick(['listen', 'mean', 'jp']);
  if (mode === 'listen' && READING_N[it.r] > 1) mode = 'mean';
  if (mode === 'jp') {
    const ds = fillP(it.w, [near.filter(x => x.r !== it.r).map(x => x.w), rest.map(x => x.w)], 3);
    return mk({ k: key, ask: 'Which word means this?', q: it.m, qc: 'mid', o: [it.w].concat(ds), oc: 'jp', w, say: it.r });
  }
  const ds = fillP(it.m, [near.filter(x => x.r !== it.r).map(x => x.m), rest.map(x => x.m)], 3);
  if (mode === 'listen') return mk({ k: key, ask: 'What does it mean?', q: '', audio: it.r, o: [it.m].concat(ds), w, say: it.r });
  return mk({ k: key, ask: 'What does it mean?', q: it.w, qc: 'large', meta: it.r !== it.w ? it.r : '', o: [it.m].concat(ds), w, say: it.r });
}
function freqCard(k) {
  const it = ITEMS[k];
  return { key: k, front: [h('div', { class: 'mid', style: 'font-size:' + (it.w.length > 3 ? 48 : 68) + 'px' }, it.w), it.r !== it.w ? h('div', { class: 'sub' }, it.r) : null],
    back: [h('div', { class: 'mid', style: 'font:800 26px/1.3 var(--f-ui)' }, it.m), it.r !== it.w ? h('div', { class: 'sub' }, it.w + ' ' + it.r) : null,
      it.x ? h('div', { class: 'ctx', style: 'margin-top:14px;font-size:16px' }, it.x[0], h('span', { class: 'cx-en' }, it.x[1])) : null], say: it.r };
}

/* a microphone button. Listens once, then hands back what it heard and how close it was to the line */
function micButton(line, onHeard, label) {
  const b = h('button', { class: 'mic', type: 'button', 'aria-label': label || 'Say it' }, ico('mic'));
  b.onclick = async () => {
    if (b.classList.contains('on')) { Hear.stop(); return; }
    TTS.stop(); b.classList.add('on');
    const alts = await Hear.listen();
    b.classList.remove('on');
    if (!b.isConnected) return;
    if (alts === null) { S.set.mic = false; save(); toast('The microphone is not available here'); b.remove(); onHeard(null); return; }
    const r = heardScore(alts, line);
    onHeard(alts.length ? { text: r.text, p: r.p, good: r.p >= 0.72 } : { text: '', p: 0, good: false });
  };
  return b;
}
const heardBox = r => h('div', { class: 'heard' }, r.text ? ['Heard: ', h('b', {}, r.text), r.good ? '. That matches.' : r.p > 0.45 ? '. Close.' : ''] : 'Nothing was heard. Try a little louder.');
const micOn = () => S.set.mic === true && Hear.ok();

/* ---------- Anticipation: see the English, say the Japanese in the pause, then hear it and grade yourself ----------
   items: { cue, jp, kana?, say?, note?, key?, fresh? }. A fresh item is first heard and repeated (shadowing),
   then comes back three items later as a real anticipation prompt. */
function Anticipate(items, o) {
  o = o || {};
  const queue = items.map(x => Object.assign({}, x)), total = items.length, root = h('div', { class: 'antic' }), gap = o.gap || 3500;
  let done = 0, said = 0, cur = null, revealed = false;
  function grade(good) {
    const it = queue.shift();
    if (it.fresh) { it.fresh = false; queue.splice(Math.min(3, queue.length), 0, it); draw(); return; }
    if (it.key) { if (!S.srs[it.key]) { if (good) srsAdd(it.key); } else srsGrade(it.key, good); }
    if (!good && !it.again) { it.again = true; queue.splice(Math.min(4, queue.length), 0, it); }
    else { done++; if (good) said++; }
    if (good) { SFX.ok(); buzz(8); gainXP(1, true); } else SFX.tick();
    save(true);
    draw();
  }
  function reveal(heard) {
    if (revealed || !cur) return;
    revealed = true;
    cur.ans.hidden = false; cur.go.hidden = true; cur.grade.hidden = false;
    if (heard) { cur.box.append(heardBox(heard)); if (heard.text) cur.box.prepend(Mark(heard.good ? 'maru' : 'batsu')); }
    if (!heard || !heard.good) TTS.say(cur.it.say || cur.it.kana || cur.it.jp);
  }
  function draw() {
    root.innerHTML = ''; revealed = false; TTS.stop();
    if (!queue.length) return finish();
    const it = queue[0], mic = !it.fresh && micOn();
    const top = h('div', { class: 'qhead' }, bar(done / total), it.again ? h('span', { class: 'pill gold' }, 'Again') : null, h('span', { class: 'cnt' }, Math.min(done + 1, total) + ' of ' + total));
    const ans = h('div', { class: 'ans', hidden: true }, h('div', { class: 'jp' }, it.jp), it.kana && it.kana !== it.jp ? h('div', { class: 'kana' }, it.kana) : null, sayBtn(it.say || it.kana || it.jp));
    const box = h('div', { class: 'stage' + (it.fresh ? ' fresh' : '') }, h('div', { class: 'mode' }, it.fresh ? 'New. Listen, then repeat it out loud' : 'Say it in Japanese'), h('div', { class: 'cue' }, it.cue), it.note ? h('div', { class: 'note-in' }, it.note) : null,
      mic ? micButton({ jp: it.jp, kana: it.kana, say: it.say }, r => { if (r) reveal(r); }) : it.fresh ? null : h('div', { class: 'meter', 'aria-hidden': 'true' }, h('i', { style: 'animation-duration:' + gap + 'ms' })), ans);
    const go = h('button', { class: 'btn' + (mic ? '' : ' primary'), type: 'button', onclick: () => reveal() }, 'Show me');
    const gradeRow = h('div', { class: 'row grade', hidden: true }, it.fresh ? h('button', { class: 'btn primary', type: 'button', onclick: () => grade(true) }, 'I repeated it')
      : [h('button', { class: 'btn', type: 'button', onclick: () => grade(false) }, 'Missed it'), h('button', { class: 'btn primary', type: 'button', onclick: () => grade(true) }, 'I said it')]);
    cur = { it, box, ans, go, grade: gradeRow };
    root.append(top, box, h('div', { class: 'ctl' }, go, gradeRow));
    if (it.fresh) reveal(); else if (!mic) later(gap, reveal, box);
  }
  function finish() {
    TTS.stop();
    const extra = o.onDone ? o.onDone(said, total) : null;
    root.append(h('div', { class: 'result' }, said === total ? Mark('hana') : null, h('div', { class: 'score' }, said + '/' + total), h('div', { class: 'mute' }, 'said in time, on the first or second try'), extra || null));
    SFX.win(); window.scrollTo(0, 0);
  }
  onKey(root, e => {
    if (!cur || !queue.length) return;
    if ((e.key === ' ' || e.key === 'Enter') && !revealed) { e.preventDefault(); reveal(); }
    else if (revealed && (e.key === 'ArrowRight' || e.key === 'g')) grade(true);
    else if (revealed && (e.key === 'ArrowLeft' || e.key === 'a') && !cur.it.fresh) grade(false);
  });
  draw();
  return root;
}

/* hands-free: the voice reads each line, then leaves a pause for you to repeat it */
function ShadowPlayer(lines, label) {
  const list = h('ol', { class: 'shadow-list' }, lines.map(l => h('li', {}, h('span', { class: 'jp' }, l.jp), l.en ? h('span', { class: 'en' }, l.en) : null)));
  const btn = h('button', { class: 'btn', type: 'button' }, ico('play'), label || 'Play hands-free');
  let playing = false;
  btn.onclick = async () => {
    if (playing) { TTS.stop(); return; }
    playing = true; btn.innerHTML = ''; btn.append(ico('stop'), 'Stop');
    const seq = lines.map(l => ({ t: l.say || l.jp, gap: shadowGap(l.jp), alt: l.alt }));
    await TTS.play(seq, i => list.querySelectorAll('li').forEach((li, j) => li.classList.toggle('on', j === i)));
    playing = false; btn.innerHTML = ''; btn.append(ico('play'), label || 'Play hands-free');
    list.querySelectorAll('li').forEach(li => li.classList.remove('on'));
  };
  return h('div', { class: 'stack', style: 'gap:8px' }, h('div', { class: 'row' }, btn, h('span', { class: 'small mute' }, 'Repeat each line in the pause after it.')), list);
}

/* ---------- islands ---------- */
function islandVal(isl, slotId) {
  const v = (tkPart('isl')[isl.id] || {}).v || {}, sl = isl.slots.find(s => s.id === slotId);
  if (v[slotId]) return v[slotId];
  if (sl && sl.opts.length) return { jp: sl.opts[0][0], en: sl.opts[0][1], auto: true };
  return { jp: '', en: '' };
}
function islandLines(isl) {
  const fill = (t, part) => t.replace(/\{(\w+)\}/g, (m, id) => { const v = islandVal(isl, id); return (part === 'jp' ? v.jp : v.en) || '＿＿'; });
  return isl.lines.map(l => ({ jp: fill(l[0], 'jp'), en: fill(l[1], 'en') }));
}
function islandReady(isl) { return ((tkPart('isl')[isl.id] || {}).r || 0) >= 3; }

/* ---------- missions: a role-play, partner lines spoken, your lines prompted in English ---------- */
function Mission(M, o) {
  o = o || {};
  const root = h('div', { class: 'stack' }), chat = h('div', { class: 'chat', 'aria-live': 'polite' }), showJp = o.showJp !== false, total = M.lines.filter(l => l[0] === 'B').length;
  let k = 0, mine = 0, said = 0, stopped = false;
  root.append(chat);
  onLeave(() => { stopped = true; });
  const down = el => el.scrollIntoView({ block: 'end', behavior: 'smooth' });
  async function step() {
    if (stopped || !root.isConnected) return;
    if (k >= M.lines.length) return finish();
    const [who, jp, en] = M.lines[k];
    if (who === 'A') {
      const jpEl = h('div', { class: 'jp', hidden: !showJp }, jp), enEl = h('div', { class: 'en', hidden: !showJp }, en);
      const b = h('div', { class: 'msg them' }, h('div', { class: 'who' }, 'Them'), jpEl, enEl, showJp ? null : h('button', { class: 'linkish', type: 'button', onclick: e => { jpEl.hidden = false; enEl.hidden = false; e.currentTarget.remove(); } }, 'Show what they said'));
      chat.append(b); down(b);
      await say(jp, true);
      await sleep(350);
      k++; step();
    } else {
      mine++;
      const ans = h('div', { class: 'jp', hidden: true }, jp), ctl = h('div', { class: 'row' });
      const b = h('div', { class: 'msg me pending' }, h('div', { class: 'who' }, 'You, line ' + mine + ' of ' + total), h('div', { class: 'en' }, en), ans, ctl);
      const done = good => { if (good) said++; ctl.remove(); b.classList.remove('pending'); b.classList.add(good ? 'ok' : 'miss'); buzz(8); k++; step(); };
      const show = heard => { ans.hidden = false; ctl.innerHTML = ''; if (heard && heard.good) { b.insertBefore(heardBox(heard), ctl); later(900, () => done(true), b); return; } if (heard) b.insertBefore(heardBox(heard), ctl); say(jp);
        ctl.append(h('button', { class: 'btn small', type: 'button', onclick: () => done(false) }, 'Missed it'), h('button', { class: 'btn small primary', type: 'button', onclick: () => done(true) }, 'I said it')); down(b); };
      if (micOn()) { const m = micButton({ jp }, r => { if (r) show(r); }); m.style.width = m.style.height = '56px'; ctl.append(m, h('button', { class: 'btn small', type: 'button', onclick: () => show() }, 'Check')); }
      else ctl.append(h('button', { class: 'btn small primary', type: 'button', onclick: () => show() }, 'Check'), h('span', { class: 'small mute' }, 'after you say it'));
      chat.append(b); down(b);
    }
  }
  function finish() {
    const r = tkPart('mis')[M.id] || (tkPart('mis')[M.id] = {});
    r.best = Math.max(r.best || 0, said); r.n = (r.n || 0) + 1; r.d = today(); r.of = total;
    gainXP(10); save();
    const extra = o.onDone ? o.onDone(said, total) : null, res = h('div', { class: 'result' }, said === total ? Mark('hana') : h('div', { class: 'stamp pop' + (said >= total * 0.8 ? '' : ' fail'), style: 'font-size:23px' }, said >= total * 0.8 ? '任務完了' : 'もう一回'),
      h('div', { class: 'score' }, said + '/' + total), h('div', { class: 'mute' }, 'of your lines said without looking'), h('div', { class: 'row', style: 'justify-content:center' }, h('button', { class: 'btn', type: 'button', onclick: () => root.replaceWith(Mission(M, o)) }, 'Run it again'), extra));
    root.append(res); down(res);
    SFX.win();
  }
  later(250, step, root);
  return root;
}

/* ---------- screens ---------- */
const TALK_SECTIONS = [
  ['核', 'Core 1,000 words', 'core', () => coreLearned().toLocaleString('en') + ' learned. The words people use most'],
  ['島', 'Speech islands', 'islands', () => TALK.islands.filter(islandReady).length + ' of ' + TALK.islands.length + ' ready. Short talks about you'],
  ['術', 'Survival tactics', 'tactics', () => 'Stall, ask again, rephrase, steer'],
  ['型', 'Pattern drills', 'tdrills', () => 'One frame, five fillers, said fast'],
  ['任', 'Missions', 'missions', () => Object.keys(tkPart('mis')).length + ' of ' + TALK.missions.length + ' run. Role-plays of real situations']
];
view('talk', 'talk', () => {
  const root = h('div', { class: 'stack', style: 'gap:22px' }), d = dayRec(), c = coreCoverage();
  $('#bar-title').textContent = 'Talk';
  const band = h('div', { class: 'band hero stack' }, h('div', {}, h('h2', { style: 'font-size:30px;line-height:1.15' }, d.tk ? 'Workout done today' : 'Ten minutes out loud'), h('p', { class: 'lede', style: 'margin-top:6px' }, 'Core words, one drill and one role-play. Whispering counts, thinking it does not.')),
    h('button', { class: 'btn primary block', type: 'button', onclick: () => go('talkdaily') }, d.tk ? 'Run it again' : 'Start the workout'), coverageBand(c));
  root.append(band); heroTop(band);
  if (CLAUDE.sample) root.append(h('div', { class: 'list' }, h('button', { class: 'li next', type: 'button', onclick: () => go('freetalk') }, markEl('話'), h('span', { class: 'body' }, h('b', {}, 'Free talk with Claude'), h('span', {}, 'A real conversation, with your mistakes explained')), chev())));
  root.append(h('div', { class: 'list' }, TALK_SECTIONS.map(s => row(s[0], s[1], s[3](), () => go(s[2])))));
  if (Hear.ok()) root.append(h('div', { class: 'card' }, h('label', { class: 'toggle' }, h('input', { type: 'checkbox', id: 'talk-mic', checked: S.set.mic === true, onchange: e => { S.set.mic = e.target.checked; save(); } }), 'Check my speaking with the microphone')));
  root.append(h('details', { class: 'card method' }, h('summary', {}, 'Why it works'),
    h('dl', {},
      h('dt', {}, 'Core words first'), h('dd', {}, 'A few hundred words make up most of what people say. The list is ranked by how often each word really appears, so every word pays off at once.'),
      h('dt', {}, 'Say it before you hear it'), h('dd', {}, 'Pulling a word out of memory fixes it far better than reading it again. Paul Pimsleur built his courses on this, with spaced reviews.'),
      h('dt', {}, 'Speech islands'), h('dd', {}, 'Short talks about yourself, learned until they come out without thinking. Boris Shekhtman trained diplomats this way: steer the talk to your island and rest there.'),
      h('dt', {}, 'Pattern drills'), h('dd', {}, 'One frame, many fillers, said fast until it is automatic. This is the Army Method, which trained US soldiers in the Second World War.'),
      h('dt', {}, 'Missions'), h('dd', {}, 'Play your part in a real situation with no script in front of you.'))));
  return root;
});
function coverageBand(c) {
  const pct = Math.round(c.cv * 100), marks = [100, 300, 600, 1000].filter(n => n <= FREQ.length).map(n => [n, FREQ[n - 1].cv]);
  return h('div', { class: 'cov', role: 'img', 'aria-label': 'You know about ' + pct + '% of the words in everyday Japanese text' },
    h('div', { class: 'cov-bar' }, h('i', { style: 'width:' + pct + '%' }), marks.map(m => h('b', { style: 'left:' + Math.round(m[1] * 100) + '%' }))),
    h('div', { class: 'small' }, c.n ? 'The ' + c.n + ' words you know in a row make up about ' + pct + '% of everyday Japanese text.' : 'The first 100 words make up about ' + Math.round(marks[0][1] * 100) + '% of everyday Japanese text, the first 1,000 about ' + Math.round(marks[marks.length - 1][1] * 100) + '%.'));
}
view('core', 'talk', () => {
  const root = h('div', { class: 'stack' }), list = h('div', { class: 'list' });
  root.append(head('Core 1,000 words', 'Ranked by how often they are used. Twenty at a time: listen, say, check.'), coverageBand(coreCoverage()));
  for (let b = 0; b < coreBatches(); b++) {
    const keys = coreKeys(b), got = keys.filter(k => S.srs[k]).length, done = (tkPart('cb')[b] || 0) || got === keys.length;
    list.append(h('button', { class: 'li', type: 'button', onclick: () => go('coreset', { b }) }, markEl(String(b * CORE_BATCH + 1), true), h('span', { class: 'body' }, h('b', { style: 'font:600 19px/1.4 var(--f-glyph)' }, FREQ.slice(b * CORE_BATCH, b * CORE_BATCH + 5).map(w => w.w).join('　')), got && !done ? h('span', {}, got + ' of ' + keys.length + ' learned') : null), h('span', { class: 'end' }, done ? Sumi() : ico('next'))));
  }
  root.append(list);
  return root;
});
view('coreset', 'talk', p => {
  const b = clamp(+p.b || 0, 0, coreBatches() - 1), keys = coreKeys(b), root = h('div', { class: 'stack' });
  root.append(head('Words ' + (b * CORE_BATCH + 1) + ' to ' + Math.min(FREQ.length, (b + 1) * CORE_BATCH)));
  const steps = h('div', { class: 'steps', role: 'tablist' }), body = h('div', { class: 'stack' });
  root.append(steps, body);
  const names = [['聞く', 'Listen'], ['言う', 'Say'], ['確認', 'Check']];
  let step = p.step || 1;
  function drawSteps() {
    steps.innerHTML = '';
    names.forEach((nm, i) => steps.append(h('button', { role: 'tab', type: 'button', class: i + 1 < step ? 'ok' : '', 'aria-selected': String(i + 1 === step), onclick: () => show(i + 1) }, h('b', {}, nm[1]), h('span', {}, nm[0]))));
  }
  function show(n) {
    step = n; drawSteps(); body.innerHTML = ''; TTS.stop();
    if (n === 1) body.append(Cards(keys.map(freqCard), () => show(2), 'Next: say them'));
    else if (n === 2) body.append(Anticipate(shuffle(keys).map(k => { const it = ITEMS[k]; return { key: k, cue: it.m, jp: it.w, kana: it.r, say: it.r }; }), { onDone: () => [h('button', { class: 'btn pink', type: 'button', onclick: () => show(3) }, 'Next: check by ear')] }));
    else body.append(Quiz(shuffle(keys).map(k => qFreq(ITEMS[k], READING_N[ITEMS[k].r] > 1 ? 'mean' : 'listen')), { pass: 80, loop: true, passText: 'Set complete. These words now come back in your review deck.',
      onFinish: () => { tkPart('cb')[b] = 1; keys.forEach(srsAdd); save(); return [b + 1 < coreBatches() ? h('button', { class: 'btn pink', type: 'button', onclick: () => swap('coreset', { b: b + 1 }) }, 'Next 20 words') : null, h('button', { class: 'btn', type: 'button', onclick: () => back() }, 'Back to Core 1,000')]; } }));
    window.scrollTo(0, 0);
  }
  show(step);
  return root;
}, FOCUS);
view('islands', 'talk', () => {
  const root = h('div', { class: 'stack' });
  root.append(head('Speech islands', 'Fill in your details once, then rehearse each talk until it comes out without thinking.'));
  root.append(h('div', { class: 'list' }, TALK.islands.map(isl => { const r = (tkPart('isl')[isl.id] || {}).r || 0; return row(isl.mark || '島', isl.title, isl.why, () => go('island', { id: isl.id }), islandReady(isl) ? Sumi() : r ? h('span', { class: 'pill' }, r + ' of 3 runs') : undefined); })));
  return root;
});
view('island', 'talk', p => {
  const isl = TALK.islands.find(x => x.id === p.id) || TALK.islands[0], root = h('div', { class: 'stack' }), rec = () => tkPart('isl')[isl.id] || (tkPart('isl')[isl.id] = {});
  root.append(head(isl.title, isl.why));
  const script = h('div');
  const drawScript = () => { script.innerHTML = ''; islandLines(isl).forEach(l => script.append(h('div', { class: 'line' }, sayBtn(l.jp), h('div', { style: 'min-width:0' }, h('div', { class: 'jp' }, l.jp), h('div', { class: 'small mute' }, l.en))))); };
  const form = h('div', { class: 'card stack' }, h('h2', {}, 'Your details'));
  isl.slots.forEach(sl => {
    const v = islandVal(isl, sl.id);
    form.append(h('label', { class: 'fl', for: 'isl-' + isl.id + '-' + sl.id }, sl.label));
    if (sl.free) form.append(h('input', { class: 'field', id: 'isl-' + isl.id + '-' + sl.id, value: v.jp || '', placeholder: sl.id === 'name' ? 'Your name, in katakana if you can' : 'Type it as you would say it', oninput: e => { const r = rec(); r.v = r.v || {}; r.v[sl.id] = { jp: e.target.value.trim(), en: e.target.value.trim() }; save(true); drawScript(); } }));
    else form.append(chipset(sl.opts.map(o => [o[0], o[1]]), v.auto ? null : v.jp, val => { const o = sl.opts.find(x => x[0] === val), r = rec(); r.v = r.v || {}; r.v[sl.id] = { jp: o[0], en: o[1] }; save(); drawScript(); }));
  });
  drawScript();
  const n = rec().r || 0;
  root.append(form, h('div', { class: 'card' }, h('h2', {}, 'Your talk'), script), h('button', { class: 'btn pink block', type: 'button', onclick: () => practise() }, 'Rehearse line by line'),
    h('p', { class: 'small mute', style: 'margin:0' }, islandReady(isl) ? 'Ready. One run a week keeps it warm.' : 'Three clean runs and it counts as ready. So far: ' + n + '.'), ShadowPlayer(islandLines(isl), 'Play it hands-free'));
  function practise() {
    document.body.classList.add('focus'); root.innerHTML = '';
    root.append(head(isl.title), Anticipate(islandLines(isl).map(l => ({ cue: l.en, jp: l.jp })), { gap: 5000, onDone: (said, total) => { const x = rec(); if (said >= total - 1) x.r = (x.r || 0) + 1; x.d = today(); gainXP(5); save(); return [h('button', { class: 'btn pink block', type: 'button', onclick: () => swap('island', { id: isl.id }) }, 'Back to the talk')]; } }));
    window.scrollTo(0, 0);
  }
  return root;
});
view('tactics', 'talk', () => {
  const root = h('div', { class: 'stack' });
  root.append(head('Survival tactics', 'What fluent speakers do when they get stuck. Learn these first and no conversation leaves you frozen.'));
  root.append(h('div', { class: 'list' }, TALK.tactics.map(t => row(t.mark || '術', t.title, t.why, () => go('tactic', { id: t.id }), tkPart('tac')[t.id] ? Sumi() : undefined))));
  return root;
});
view('tactic', 'talk', p => {
  const t = TALK.tactics.find(x => x.id === p.id) || TALK.tactics[0], root = h('div', { class: 'stack' });
  root.append(head(t.title, t.why), h('div', {}, t.lines.map(l => h('div', { class: 'line' }, sayBtn(l[0]), h('div', { style: 'min-width:0' }, h('div', { class: 'jp' }, l[0]), h('div', { class: 'small' }, l[1]), l[2] ? h('div', { class: 'small mute' }, l[2]) : null)))));
  root.append(h('button', { class: 'btn pink block', type: 'button', onclick: () => { document.body.classList.add('focus'); root.innerHTML = ''; root.append(head(t.title), Anticipate(shuffle(t.lines).map(l => ({ cue: l[1], note: l[2], jp: l[0] })), { onDone: () => { tkPart('tac')[t.id] = 1; save(); return [h('button', { class: 'btn pink block', type: 'button', onclick: () => back() }, 'Back to tactics')]; } })); window.scrollTo(0, 0); } }, 'Drill these'));
  root.append(ShadowPlayer(t.lines.map(l => ({ jp: l[0], en: l[1] }))));
  return root;
});
const drillLines = d => d.subs.map(s => ({ jp: d.f.replace('＿', s[0]), en: d.en.replace(/\s*\([^)]*\)\s*$/, '').replace('_', s[1]).replace(/^./, c => c.toUpperCase()) }));
const frameJp = d => d.f.replace('＿', '〇〇'), frameEn = d => d.en.replace('_', '…');
view('tdrills', 'talk', () => {
  const root = h('div', { class: 'stack' });
  root.append(head('Pattern drills', 'Say the whole sentence each time, fast, until the frame comes out by itself.'));
  root.append(h('div', { class: 'list' }, TALK.drills.map((d, i) => row(null, frameJp(d), frameEn(d), () => go('tdrill', { i }), tkPart('drl')[i] ? Sumi() : undefined))));
  return root;
});
view('tdrill', 'talk', p => {
  const i = clamp(+p.i || 0, 0, TALK.drills.length - 1), d = TALK.drills[i], root = h('div', { class: 'stack' });
  root.append(head(frameJp(d)), Anticipate(shuffle(drillLines(d)).map(l => ({ cue: l.en, jp: l.jp })), { onDone: () => { tkPart('drl')[i] = 1; save(); return [i + 1 < TALK.drills.length ? h('button', { class: 'btn pink block', type: 'button', onclick: () => swap('tdrill', { i: i + 1 }) }, 'Next drill') : null, h('button', { class: 'btn ghost', type: 'button', onclick: () => back() }, 'All drills')]; } }));
  root.append(h('details', { class: 'card' }, h('summary', {}, 'All five sentences, hands-free'), ShadowPlayer(drillLines(d))));
  return root;
}, FOCUS);
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
view('missions', 'talk', () => {
  const root = h('div', { class: 'stack' });
  root.append(head('Missions', 'The other person speaks. You play your part from an English prompt, out loud, then check.'));
  root.append(h('div', { class: 'list' }, TALK.missions.map(m => { const r = tkPart('mis')[m.id]; return row(m.mark || '任', m.title, stars(m.lv) + '  ' + m.set, () => go('mission', { id: m.id }), r ? (r.best >= (r.of || 1) ? Sumi() : h('span', { class: 'pill' }, r.best + ' of ' + r.of)) : undefined); })));
  return root;
});
view('mission', 'talk', p => {
  const M = TALK.missions.find(x => x.id === p.id) || TALK.missions[0], root = h('div', { class: 'stack' });
  root.append(head(M.title, M.set), seg([['play', 'Play your part'], ['hard', 'Ears only'], ['listen', 'Listen through']], p.mode || 'play', v => swap('mission', { id: M.id, mode: v, hard: v === 'hard' ? 1 : 0 })));
  if (p.mode === 'listen') root.append(ShadowPlayer(M.lines.map(l => ({ jp: l[1], en: (l[0] === 'A' ? 'Them: ' : 'You: ') + l[2], alt: l[0] === 'A' })), 'Play the conversation'));
  else root.append(Mission(M, { showJp: !p.hard }));
  return root;
}, FOCUS);

/* ---------- free talk: a conversation partner, on the claude.ai version only ----------
   Each turn sends the scene, the learner's level and the last few turns, and gets back one short reply with a reading, a translation,
   a correction when one is needed, and three things the learner could say next. */
const SCENES = [
  ['friend', '友', 'Meeting someone new', 'You are Yuki, a friendly office worker the learner has just met at a language exchange. Get to know each other: name, home, work, hobbies.'],
  ['school', '学', 'Language school interview', 'You are an interviewer at a Japanese language school. Ask the learner, politely and one question at a time, why they want to study Japanese in Japan, what they did before, how they will pay for it and what they plan to do afterwards.'],
  ['izakaya', '酒', 'Ordering at an izakaya', 'You are a cheerful waiter at an izakaya. Seat the learner, take drinks and food, recommend something, handle the bill.'],
  ['station', '駅', 'Lost at the station', 'You are a passer-by near Shinjuku station. The learner asks the way. Give directions they have to understand and check.'],
  ['clinic', '医', 'At the clinic', 'You are a receptionist and then a doctor at a small clinic. Ask what is wrong, since when, and explain the medicine. Keep it to everyday complaints.'],
  ['flat', '家', 'Viewing a flat', 'You are an estate agent in Tokyo showing the learner a small flat. Talk about rent, the station, rules and moving in.'],
  ['job', '職', 'Part-time job interview', 'You are the manager of a convenience store interviewing the learner for a part-time job. Ask about shifts, experience and their Japanese.'],
  ['free', '雑', 'Anything you like', 'You are Haru, a relaxed friend. Talk about whatever the learner brings up. Ask a question back every time.']
];
view('freetalk', 'talk', p => {
  const root = h('div', { class: 'stack' }), sc = SCENES.find(x => x[0] === p.s);
  if (!sc) {
    root.append(head('Free talk', 'Pick a scene. Claude plays the other person, at ' + LVNAME + ' level.'), h('div', { class: 'list' }, SCENES.map(x => row(x[1], x[2], '', () => swap('freetalk', { s: x[0] })))),
      h('p', { class: 'small mute', style: 'margin:0' }, 'This uses your Claude account and counts towards its usage. Claude is asked only when you send a line.'));
    return root;
  }
  const rules = 'You are playing a part in a spoken Japanese role-play for a learner preparing for JLPT ' + LVNAME + '. ' + sc[3] + '\n\nRules:\n- Stay in character. One or two short spoken sentences per turn, ending with something the learner can answer.\n- Use only grammar and words a JLPT ' + LVNAME + ' learner knows, plus what the scene needs.\n- If the learner writes in English or romaji, understand it, answer in Japanese, and put the natural Japanese for what they meant in "better".\n- "fix" is null when the learner’s Japanese was natural enough. Otherwise give the natural version and one short plain-English reason. Correct only what matters.\n- "ideas" holds three different short things the learner could say next, at their level.\n\nReply with only this JSON: {"jp": "your line in normal Japanese script", "kana": "the same line in hiragana and katakana with spaces between words", "en": "English translation", "fix": null or {"better": "...", "why": "..."}, "ideas": [{"jp": "...", "en": "..."}]}';
  const turns = [], chat = h('div', { class: 'chat', 'aria-live': 'polite' }), sugg = h('div', { class: 'sugg' }), box = h('input', { class: 'field', id: 'ft-in', type: 'text', placeholder: '日本語で…', 'aria-label': 'Your line', autocomplete: 'off' });
  let busy = false, ctl = null, n = 0;
  onLeave(() => { if (ctl) ctl.abort(); });
  const send = h('button', { class: 'btn primary', type: 'button', 'aria-label': 'Send', onclick: () => post(box.value) }, ico('send'));
  const COPY = { rate_limited: 'Claude is busy or your usage limit is reached. Try again later.', session_expired: 'Sign in to Claude again to carry on.', not_granted: 'Free talk needs your permission to use Claude.', refused: 'Claude would not answer that. Try saying something else.' };
  async function post(text, opening) {
    text = String(text || '').trim();
    if (busy || (!text && !opening)) return;
    busy = true; send.disabled = true; sugg.innerHTML = ''; TTS.stop();
    if (!opening) { chat.append(h('div', { class: 'msg me' }, h('div', { class: 'jp' }, text))); box.value = ''; }
    turns.push({ role: 'user', content: opening ? 'Start the scene with your first line.' : text });
    const wait = h('div', { class: 'msg them mute' }, '…'); chat.append(wait); wait.scrollIntoView({ block: 'end', behavior: 'smooth' });
    ctl = new AbortController();
    try {
      const r = await CLAUDE.sample.json([{ role: 'user', content: rules }].concat(turns.slice(-13)), { cache: false, signal: ctl.signal });
      const str = v => (typeof v === 'string' ? v.trim() : ''), jp = str(r && r.jp);
      if (!jp) throw { code: 'invalid_json' };
      turns.push({ role: 'assistant', content: JSON.stringify({ jp }) });
      wait.remove();
      const fix = r.fix && str(r.fix.better) ? r.fix : null;
      if (fix && !opening) chat.append(h('div', { class: 'msg fix' }, h('div', {}, 'More natural: ', h('b', {}, str(fix.better))), str(fix.why) ? h('div', { class: 'small mute' }, str(fix.why)) : null));
      const en = h('div', { class: 'en', hidden: true }, str(r.en));
      const m = h('div', { class: 'msg them' }, h('div', { class: 'jp' }, jp), str(r.kana) && str(r.kana) !== jp ? h('div', { class: 'kana' }, str(r.kana)) : null, en,
        h('div', { class: 'row', style: 'gap:12px' }, sayBtn(jp), h('button', { class: 'linkish', type: 'button', onclick: e => { en.hidden = false; e.currentTarget.remove(); } }, 'Translate')));
      chat.append(m); say(jp, true);
      (Array.isArray(r.ideas) ? r.ideas : []).slice(0, 3).forEach(x => { if (x && str(x.jp)) sugg.append(h('button', { type: 'button', onclick: () => { box.value = str(x.jp); box.focus(); } }, h('b', {}, str(x.jp)), h('span', {}, str(x.en)))); });
      if (!opening) { n++; gainXP(2, true); if (n === 6) { dayRec().tk = 1; save(); toast('Six turns. That counts as today’s speaking workout'); } }
      m.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (e) {
      wait.remove(); turns.pop();
      const code = e && e.code;
      if (code !== 'cancelled') { if (!opening) box.value = text; chat.append(h('div', { class: 'note bad small' }, COPY[code] || 'That did not go through. Send it again.')); }
      if (code === 'not_granted' || code === 'sampling_disabled' || code === 'not_declared') CLAUDE.sample = null;
    }
    busy = false; send.disabled = false;
  }
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); post(box.value); } });
  root.append(head(sc[2]), chat, sugg, h('div', { class: 'say-row' }, box, Hear.ok() ? (() => { const m = micButton({ jp: '' }, r => { if (r && r.text) { box.value = r.text; box.focus(); } }); m.style.width = m.style.height = '46px'; m.style.flex = 'none'; return m; })() : null, send));
  chat.append(h('div', { class: 'row' }, h('button', { class: 'btn pink block', type: 'button', onclick: e => { e.currentTarget.parentNode.remove(); post('', true); } }, 'Start the conversation')));
  return root;
}, FOCUS);

/* ---------- today's ten-minute workout ---------- */
function workoutWords() {
  const t = dayNo(today());
  const due = FREQ.filter(w => { const r = S.srs['f:' + w.w]; return r && r[1] <= t; }).slice(0, 6).map(w => 'f:' + w.w);
  const fresh = FREQ.filter(w => !S.srs['f:' + w.w]).slice(0, Math.max(3, 8 - due.length)).map(w => 'f:' + w.w);
  return due.map(k => ({ k, fresh: false })).concat(fresh.map(k => ({ k, fresh: true })));
}
view('talkdaily', 'talk', p => {
  const root = h('div', { class: 'stack' }), n = dayNo(today());
  const drill = TALK.drills[n % TALK.drills.length];
  const mis = TALK.missions.slice().sort((a, b) => ((tkPart('mis')[a.id] || {}).n || 0) - ((tkPart('mis')[b.id] || {}).n || 0) || a.lv - b.lv)[0];
  root.append(head('Speaking workout'));
  const box = h('div', { class: 'stack' });
  root.append(box);
  const rounds = [
    ['Core words', () => Anticipate(workoutWords().map(x => { const it = ITEMS[x.k]; return { key: x.k, cue: it.m, jp: it.w, kana: it.r, say: it.r, fresh: x.fresh }; }), { onDone: () => nextBtn(1) })],
    ['Pattern drill: ' + frameJp(drill), () => Anticipate(shuffle(drillLines(drill)).map(l => ({ cue: l.en, jp: l.jp })), { onDone: () => nextBtn(2) })],
    ['Mission: ' + mis.title, () => Mission(mis, { onDone: () => { finish(); return [h('button', { class: 'btn pink', type: 'button', onclick: () => tab('talk') }, 'Done')]; } })]
  ];
  const dots = h('ol', { class: 'rounds' }, rounds.map((r, i) => h('li', { 'data-i': i }, r[0])));
  root.insertBefore(dots, box);
  function nextBtn(i) { return [h('button', { class: 'btn pink', type: 'button', onclick: () => run(i) }, 'Round ' + (i + 1) + ': ' + rounds[i][0], ico('next'))]; }
  function run(i) {
    box.innerHTML = ''; TTS.stop();
    dots.querySelectorAll('li').forEach((li, j) => { li.classList.toggle('on', j === i); li.classList.toggle('ok', j < i); });
    box.append(rounds[i][1]());
    window.scrollTo(0, 0);
  }
  function finish() {
    const d = dayRec();
    dots.querySelectorAll('li').forEach(li => { li.classList.remove('on'); li.classList.add('ok'); });
    if (!d.tk) { d.tk = 1; gainXP(15); save(); toast('Talk workout done · +15 XP', 'xp'); checkSession(); }
  }
  run(0);
  return root;
});
