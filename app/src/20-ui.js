/* ===== 20 · shell, router, shared components ===== */
const VIEWS = {};
/* view(name, tab it belongs to, builder, { focus: hides the tab bar while you work }) */
function view(name, tabName, fn, o) { fn.tab = tabName; fn.focus = !!(o && o.focus); VIEWS[name] = fn; }
const FOCUS = { focus: true };
const TABS = [['home', '今', 'Today'], ['learn', '学', 'Learn'], ['talk', '話', 'Talk'], ['mocks', '試', 'Exam'], ['me', '私', 'Me']];
const NAV = { stack: [{ name: 'home', p: {} }] };
const cur = () => NAV.stack[NAV.stack.length - 1];
const tabOf = n => (VIEWS[n] && VIEWS[n].tab) || n;
function go(name, p) { cur().y = window.scrollY; NAV.stack.push({ name, p: p || {} }); render(false, 0, 'push'); }
function swap(name, p) { NAV.stack[NAV.stack.length - 1] = { name, p: p || {} }; render(); }
function tab(name) { NAV.stack = [{ name, p: {} }]; render(); }
function back() {
  if (SHEETS.length) { SHEETS[SHEETS.length - 1](); return true; }
  if (NAV.stack.length > 1) { NAV.stack.pop(); render(false, cur().y || 0, 'pop'); return true; }
  if (cur().name !== 'home') { tab('home'); return true; }
  return false;
}
window.__back = back;
function render(keep, y, dir) {
  hideTip();
  runLeave(); TTS.stop(); Hear.stop();
  const c = cur(), V = VIEWS[c.name] || VIEWS.home, main = $('#view'), deep = NAV.stack.length > 1, bk = $('#bar-back');
  const sy = keep ? window.scrollY : (y || 0);
  main.innerHTML = ''; main.className = '';
  $('#bar').className = 'bar' + (deep ? ' sub' : '');
  $('#bar-title').textContent = (TABS.find(t => t[0] === c.name) || [0, 0, ''])[2];
  bk.hidden = !deep; bk.innerHTML = ICON[V.focus ? 'close' : 'back']; bk.setAttribute('aria-label', V.focus ? 'Close' : 'Back');
  document.body.classList.toggle('focus', !!V.focus);
  document.body.classList.remove('herotop');
  let node;
  try { node = V(c.p || {}); }
  catch (e) {
    console.error(e); logErr('screen ' + c.name + ': ' + ((e && e.message) || e));
    node = h('div', { class: 'stack' }, h('h2', {}, 'This screen hit an error'), h('p', { class: 'mute' }, String((e && e.message) || e)), h('button', { class: 'btn', onclick: () => tab('home') }, 'Back to Today'));
  }
  main.appendChild(node);
  if (dir) { void main.offsetWidth; main.className = dir; }
  window.scrollTo(0, sy);
  const t = tabOf(c.name);
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === t ? 'page' : 'false'));
  updateChips(); paintBars();
}
/* a screen that opens with the coloured band calls this, so the title bar and the phone's status bar match it */
function heroTop(band) {
  document.body.classList.add('herotop'); $('#bar').classList.add('hero');
  const tint = () => { if (!band.isConnected) { window.removeEventListener('scroll', tint); return; } const on = window.scrollY < band.offsetHeight - 8; if (on !== document.body.classList.contains('herotop')) { document.body.classList.toggle('herotop', on); $('#bar').classList.toggle('hero', on); paintBars(); } };
  setTimeout(() => window.addEventListener('scroll', tint, { passive: true }), 0);
}
function updateChips() {
  const st = $('#bar-streak'), lv = $('#lvbadge'), n = streakNow(), due = dueKeys().length;
  if (st) { st.innerHTML = ''; st.append(ico('flame'), String(n)); st.title = plural(n, 'day') + ' in a row, best ' + (S.streak.best || 0); st.setAttribute('aria-label', st.title); }
  if (lv && !lv.firstChild) lv.append(LVNAME, Ring());
  const dot = $('#tabs button[data-tab="learn"] .k');
  if (dot) { const old = dot.querySelector('.dot'); if (old) old.remove(); if (due) dot.append(h('span', { class: 'dot' }, due > 99 ? '99+' : String(due))); }
}
/* sets the title in the top bar and returns the one-line introduction, if there is one */
function head(title, sub) {
  $('#bar-title').textContent = title;
  return sub ? h('p', { class: 'lede' }, sub) : h('span', { hidden: true });
}
const markEl = (m, plain) => h('span', { class: 'mark' + (plain ? ' plain' : ''), style: m && m.length > 1 ? 'font-size:' + (m.length > 2 ? 13 : 17) + 'px' : null }, m || '・');
const chev = () => h('span', { class: 'end' }, ico('next'));
function stepPill(r) { const n = (r.m ? 1 : 0) + (r.u ? 1 : 0); return h('span', { class: 'pill' }, n ? n + ' of 3 steps' : ''); }
function lessonRow(l) {
  const r = S.les[l.id] || {}, done = lessonDone(l.id);
  return h('button', { class: 'li', type: 'button', onclick: () => go('lesson', { id: l.id }) }, markEl(l.mark),
    h('span', { class: 'body' }, h('b', {}, l.title), h('span', {}, l.sub)),
    h('span', { class: 'end' }, done ? Sumi() : stepPill(r).textContent ? stepPill(r) : h('span', { class: 'pill' }, l.min + ' min')));
}
function row(mark, title, sub, on, end) { return h('button', { class: 'li', type: 'button', onclick: on }, mark ? markEl(mark) : null, h('span', { class: 'body' }, h('b', {}, title), sub ? h('span', {}, sub) : null), end === undefined ? chev() : end ? h('span', { class: 'end' }, end) : null); }
function bar(pct, cls) { return h('div', { class: 'bar-t ' + (cls || '') }, h('i', { style: 'width:' + clamp(Math.round(pct * 100), 0, 100) + '%' })); }
/* choose one: the choice gets circled, as on a Japanese form */
function chipset(options, value, onPick) {
  const box = h('div', { class: 'chipset', role: 'group' });
  options.forEach(o => { const b = h('button', { type: 'button', 'aria-pressed': String(o[0] === value), 'data-v': o[0], onclick: () => { box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); buzz(6); onPick(o[0]); } }, o[1]); b.append(Ring()); box.append(b); });
  return box;
}
function seg(options, value, onPick) { return h('div', { class: 'seg', role: 'group' }, options.map(o => h('button', { type: 'button', 'aria-pressed': String(o[0] === value), onclick: () => onPick(o[0]) }, o[1]))); }

/* ---------- the red sheet: answers are printed in red-orange, and the sheet makes them vanish ----------
   rows: [{ a: prompt, b: answer, say }]. Pull the edge down to reveal answers one by one. */
function RedSheet(rows) {
  const lines = () => rows.map(r => h('div', { class: 'vrow' }, h('div', { class: 'a' }, r.say ? sayBtn(r.say) : null, h('span', {}, r.a)), h('div', { class: 'b' }, r.b)));
  const base = h('div', {}, lines()), under = h('div', { class: 'under', 'aria-hidden': 'true' }, lines());
  const grip = h('button', { class: 'grip', type: 'button', 'aria-label': 'Red sheet. Press the down arrow key to reveal the next answer' }, h('i'), h('b', {}, 'Pull down'));
  const box = h('div', { class: 'rs' }, base, under, grip);
  let y = 0;
  const edges = () => Array.from(base.children).map(x => x.offsetTop + x.offsetHeight);
  const set = v => { y = clamp(v, 0, box.offsetHeight); box.style.setProperty('--y', y + 'px'); };
  const step = d => { const e = edges(); if (d > 0) { const i = e.findIndex(v => v > y + 6); set(i < 0 ? box.offsetHeight : e[i]); const el = base.children[Math.min(base.children.length - 1, i < 0 ? 0 : i + 1)]; if (i >= 0) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } else set([0].concat(e).filter(v => v < y - 6).pop() || 0); buzz(6); };
  let drag = null;
  grip.addEventListener('pointerdown', e => { drag = { at: e.clientY, y, moved: false }; try { grip.setPointerCapture(e.pointerId); } catch (x) {} });
  grip.addEventListener('pointermove', e => { if (!drag) return; if (Math.abs(e.clientY - drag.at) > 3) drag.moved = true; set(drag.y + e.clientY - drag.at); });
  grip.addEventListener('pointerup', () => { if (drag && !drag.moved) step(1); drag = null; });
  grip.addEventListener('pointercancel', () => { drag = null; });
  grip.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); step(1); } if (e.key === 'ArrowUp') { e.preventDefault(); step(-1); } });
  return h('div', { class: 'stack', style: 'gap:10px' }, h('div', { class: 'row' },
    h('button', { class: 'btn small primary', type: 'button', onclick: () => step(1) }, 'Next answer'),
    h('button', { class: 'btn small', type: 'button', onclick: () => set(0) }, 'Cover all'), h('button', { class: 'btn small', type: 'button', onclick: () => set(box.offsetHeight) }, 'Show all')), box);
}

/* ---------- flashcards: tap to flip, swipe right for "got it", left for "again" ---------- */
function Cards(cards, onDone, doneLabel, onComplete) {
  const root = h('div', { class: 'fc-wrap' }), total = cards.length;
  let queue = cards.slice(), got = 0, flipped = false, flipper = null;
  const prog = bar(0), count = h('span', { class: 'cnt' }), stage = h('div', { class: 'fc-stage' });
  const top = h('div', { class: 'fc-top' }, prog, count);
  const acts = h('div', { class: 'fc-actions' }, h('button', { class: 'btn', type: 'button', onclick: () => again() }, 'Again'), h('button', { class: 'btn primary', type: 'button', onclick: () => gotIt() }, 'Got it'));
  const tip = h('p', { class: 'mute small center', style: 'margin:0' }, 'Say it out loud, then tap to flip. Swipe right if you knew it, left to see it again.');
  root.append(top, stage, acts, tip);
  function draw() {
    prog.firstChild.style.width = Math.round(got / total * 100) + '%'; count.textContent = got + ' of ' + total;
    stage.innerHTML = ''; flipped = false;
    if (!queue.length) return finish();
    const c = queue[0], lazy = typeof c.back === 'function', rear = h('div', {}, lazy ? null : c.back);
    const card = h('button', { class: 'fc ' + (c.cls || ''), type: 'button', 'aria-label': 'Flip the card' },
      h('div', { class: 'in' }, h('div', { class: 'face' }, h('div', {}, c.front)), h('div', { class: 'face rear' }, rear)),
      h('span', { class: 'sw l' }, Mark('batsu')), h('span', { class: 'sw r' }, Mark('maru')));
    let d = null, swiped = false;
    const mk = card.querySelectorAll('.sw');
    const lean = x => { card.style.transform = x ? 'translateX(' + x + 'px) rotate(' + (x / 22).toFixed(2) + 'deg)' : ''; mk[0].style.opacity = clamp(-x / 90, 0, 1); mk[1].style.opacity = clamp(x / 90, 0, 1); };
    card.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY, on: false, t: e.timeStamp, lx: e.clientX, lt: e.timeStamp, v: 0 }; swiped = false; card.style.transition = ''; });
    card.addEventListener('pointermove', e => {
      if (!d) return;
      const dx = e.clientX - d.x, dt = e.timeStamp - d.lt;
      if (dt > 0) { d.v = d.v * 0.4 + (e.clientX - d.lx) / dt * 0.6; d.lx = e.clientX; d.lt = e.timeStamp; }
      if (!d.on && Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(e.clientY - d.y)) { d.on = true; swiped = true; try { card.setPointerCapture(e.pointerId); } catch (x) {} }
      if (d.on) { d.dx = dx; lean(dx); }
    });
    const end = () => {
      if (!d) return;
      const dx = d.on ? d.dx || 0 : 0, v = d.v; d = null;
      if (Math.abs(dx) > 84 || (Math.abs(dx) > 28 && Math.abs(v) > 0.45 && Math.sign(v) === Math.sign(dx))) { const s = Math.sign(dx); card.style.transition = 'transform .16s ease-in'; card.style.transform = 'translateX(' + s * (window.innerWidth * 0.9) + 'px) rotate(' + s * 16 + 'deg)'; setTimeout(() => { if (card.isConnected) (s > 0 ? gotIt : again)(); }, 130); }
      else if (dx) { card.style.transition = 'transform .18s'; lean(0); }
    };
    card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
    flipper = () => { flipped = !flipped; if (flipped && lazy && !rear.firstChild) kid(rear, c.back()); card.classList.toggle('flip', flipped); if (flipped && c.say) TTS.say(c.say); };
    card.addEventListener('click', () => { if (swiped) { swiped = false; return; } flipper(); });
    stage.append(card);
  }
  function again() { if (!queue.length) return; const c = queue.shift(); queue.splice(Math.min(3, queue.length), 0, c); buzz(10); SFX.tick(); draw(); }
  function gotIt() { if (!queue.length) return; const c = queue.shift(); got++; if (c.key) srsAdd(c.key); buzz(8); gainXP(1, true); draw(); }
  function finish() {
    if (onComplete) onComplete();
    save(); SFX.win();
    acts.remove(); top.remove(); tip.remove();
    stage.append(h('div', { class: 'result' }, Mark('hana'), h('h2', {}, plural(total, 'card') + ' memorised'), h('p', { class: 'mute', style: 'margin:0' }, 'They are in your review deck and come back just before you would forget them.'),
      onDone ? h('button', { class: 'btn pink block', type: 'button', onclick: onDone }, doneLabel || 'Next: understand') : null));
  }
  onKey(root, e => {
    if (!queue.length) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (flipper) flipper(); }
    else if (e.key === 'ArrowRight' || e.key === 'g') gotIt();
    else if (e.key === 'ArrowLeft' || e.key === 'a') again();
  });
  draw();
  return root;
}

/* ---------- multiple-choice quiz: tests, reviews, drills ---------- */
const PRAISE = ['Correct.', 'Yes.', 'Right.', 'そうです！', 'いいですね。', '正解！'];
function optText(t, oc, oh) {
  if (oh) return h('span', { html: rb(t) });
  if (oc === 'jpbig') return h('span', { style: 'font:600 26px/1.2 var(--f-glyph)' }, t);
  if (oc === 'glyphbig') return h('span', { style: 'font:600 36px/1.2 var(--f-glyph)' }, t);
  return h('span', {}, t);
}
function promptEl(Q) {
  const box = h('div', { class: 'prompt' });
  if (Q.ask) box.append(h('div', { class: 'ask' }, Q.ask));
  if (Q.pre) box.append(h('div', { class: 'pre', html: Q.pre }));
  if (Q.audio || Q.seq) {
    const seq = Q.seq || [{ t: Q.audio }], pb = h('button', { class: 'playbtn', type: 'button' }, ico('play'), Q.seq ? 'Play audio' : 'Play');
    const playIt = async () => { pb.classList.add('playing'); await TTS.play(seq); pb.classList.remove('playing'); };
    pb.onclick = playIt;
    box.append(pb);
    if (Q.autoplay !== false) later(300, playIt, box);
    const vh = voiceHelp();
    if (vh) { box.append(vh); if (Q.scriptText) box.append(h('div', { class: 'script', style: 'text-align:left' }, Q.scriptText)); }
  }
  if (Q.q) {
    const qc = Q.qc || '', cls = 'q' + (qc.indexOf('huge') >= 0 ? ' huge' : qc.indexOf('large') >= 0 ? ' large' : qc === 'stem' ? ' stem' : '');
    box.append(Q.qh ? h('div', { class: cls, html: Q.q }) : h('div', { class: cls }, Q.q));
  }
  if (Q.meta) box.append(h('div', { class: 'meta' }, Q.meta));
  return box;
}
function regen(Q) { if (Q.k && Q.k.slice(0, 3) !== MQ) { const n = qFor(Q.k); if (n) return n; } return Object.assign({}, Q); }
function reshuffle(Q) { const right = Q.o[Q.a], o = shuffle(Q.o); return Object.assign({}, Q, { o, a: o.indexOf(right) }); }
function retryOf(Q) {
  let n = null;
  if (Q.k && Q.k.slice(0, 3) !== MQ) { try { n = qFor(Q.k); } catch (e) { n = null; } }
  n = n || (Q.fixed ? Object.assign({}, Q) : reshuffle(Q));
  n._retry = (Q._retry || 0) + 1;
  return n;
}
function mistakesList(ws) {
  return h('div', { class: 'list', style: 'text-align:left;width:100%' }, ws.slice(0, 12).map(Q => h('div', { class: 'li' },
    h('span', { class: 'body' }, h('b', { html: Q.qh ? Q.q : esc(Q.q || Q.audio || Q.ask || '') }), h('span', { style: 'color:var(--ink)' }, Q.o[Q.a])), Q.say && TTS.can() ? sayBtn(Q.say) : null)));
}
function Quiz(qs, o) {
  o = o || {};
  qs = qs.slice();
  const total = qs.length, root = h('div', { class: 'quiz' });
  const st = { i: 0, right: 0, first: 0, combo: 0, max: 0, wrong: [], locked: false, xp: 0, miss: 0 };
  let card = null, opts = null, fb = null, nextBtn = null, fin = null;
  function finalize() {
    if (fin) return fin;
    const n = total, pct = n ? Math.round(st.first / n * 100) : 0, graded = o.pass != null, pass = !graded || !!o.loop || pct >= o.pass;
    const res = { right: st.first, n, pct, pass, wrong: st.wrong.slice(), xp: st.xp, max: st.max };
    fin = { res, n, pct, graded, pass };
    fin.extra = o.onFinish ? o.onFinish(res) : null;
    return fin;
  }
  function draw() {
    root.innerHTML = '';
    if (st.i >= qs.length) return finish();
    const Q = qs[st.i];
    st.locked = false;
    root.append(h('div', { class: 'qhead' }, bar(st.i / qs.length), Q._retry ? h('span', { class: 'pill gold' }, 'Again') : null, h('span', { class: 'cnt' }, (st.i + 1) + ' of ' + qs.length), st.combo >= 3 ? h('span', { class: 'combo' }, st.combo + '×') : null));
    card = promptEl(Q);
    const short = Q.o.every(t => strip(t).length <= 7);
    opts = h('div', { class: 'opts' + (short ? ' two' : '') });
    Q.o.forEach((t, i) => opts.append(h('button', { class: 'opt', type: 'button', onclick: () => choose(i) }, h('span', { class: 'o' }, String(i + 1)), Q.hide ? h('span', { class: 'hidden-opt' }, 'Option ' + (i + 1)) : optText(t, Q.oc, Q.oh))));
    fb = h('div');
    nextBtn = h('button', { class: 'btn primary', type: 'button', hidden: true, onclick: next }, st.i + 1 < qs.length ? 'Next' : 'See result');
    root.append(card, opts, fb, h('div', { class: 'foot' }, nextBtn), o.quit ? h('button', { class: 'btn ghost small', type: 'button', onclick: () => { st.i = qs.length; finish(true); } }, 'End early') : '');
  }
  function choose(i) {
    if (st.locked) return;
    st.locked = true;
    const Q = qs[st.i], ok = i === Q.a, firstTry = !Q._retry;
    opts.querySelectorAll('.opt').forEach((b, j) => { b.disabled = true; if (j === Q.a) b.classList.add('ok'); else if (j === i) b.classList.add('no'); const hx = b.querySelector('.hidden-opt'); if (hx) { hx.textContent = Q.o[j]; hx.className = ''; } });
    card.append(Mark(ok ? 'maru' : 'batsu'));
    if (ok) { st.right++; if (firstTry) st.first++; st.combo++; st.miss = 0; st.max = Math.max(st.max, st.combo); SFX.ok(); buzz(9); const x = (o.xpEach || 2) + (st.combo >= 5 ? 1 : 0); st.xp += x; gainXP(x, true); if (st.combo === 5 || st.combo === 10 || st.combo === 20) loveToast(pick(PEP.combo), { c: st.combo }); }
    else { st.combo = 0; st.miss++; if (firstTry) st.wrong.push(Q); if (o.loop && !Q._retry) qs.push(retryOf(Q)); SFX.bad(); buzz([20, 40, 20]); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); if (st.miss === 3) loveToast(pick(PEP.wrongRun)); }
    if (Q.k && o.srs !== false) srsGrade(Q.k, ok);
    if (o.onAnswer) o.onAnswer(Q, ok, i);
    fb.innerHTML = '';
    fb.append(h('div', { class: 'feedback ' + (ok ? 'ok' : 'no') }, h('b', {}, ok ? (loveOn() && Math.random() < 0.3 ? tpl(pick(PEP.right)) : pick(PRAISE)) : (loveOn() && Math.random() < 0.4 ? tpl(pick(PEP.wrong)) : 'Not quite.')), ' ', Q.wh ? h('span', { html: Q.w || '' }) : (Q.w || ''), ' ',
      Q.say && TTS.can() ? h('div', { style: 'margin-top:8px' }, sayBtn(Q.say)) : null, !ok && o.loop && !Q._retry ? h('div', { class: 'small mute', style: 'margin-top:6px' }, 'It comes back once at the end.') : null));
    if (Q.script) fb.append(Q.script());
    nextBtn.textContent = st.i + 1 < qs.length ? 'Next' : 'See result';
    nextBtn.hidden = false;
    save();
    if (st.i === qs.length - 1) finalize();
    if (ok && !o.waitRight && !Q.wait) later(1050, next, nextBtn);
    else if (!ok) later(60, () => fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), fb);
  }
  function next() { if (!st.locked) return; st.i++; draw(); }
  function finish() {
    root.innerHTML = '';
    const f = finalize(), n = f.n, pct = f.pct, graded = f.graded, pass = f.pass, extra = f.extra, mastered = !o.loop || pct >= (o.pass || 80);
    updateChips();
    root.append(h('div', { class: 'result' },
      pct === 100 && n > 2 ? Mark('hana') : graded ? h('div', { class: 'stamp pop' + (pass ? '' : ' fail'), style: pass && mastered ? null : 'font-size:23px' }, pass ? (mastered ? '合格' : '完了') : 'もう少し') : null,
      h('div', { class: 'score' }, st.first + '/' + n), h('div', { class: 'mute' }, pct === 100 && n > 2 ? 'Every one right first time. The flower circle is what Japanese teachers draw on perfect work.' : pct + '%' + (o.loop ? ' right first time' : '')),
      graded ? h('p', { style: 'margin:0' }, pass ? (typeof o.passText === 'function' ? o.passText(f.res) : (o.passText || 'Passed.')) : (o.failText || 'You need ' + o.pass + '%. Look at the misses, then try again.')) : null,
      st.wrong.length ? mistakesList(st.wrong) : null,
      h('div', { class: 'row', style: 'justify-content:center' },
        st.wrong.length ? h('button', { class: 'btn', type: 'button', onclick: () => root.replaceWith(Quiz(shuffle(st.wrong.map(regen)), { srs: o.srs, waitRight: o.waitRight, title: 'Mistakes' })) }, 'Retry mistakes') : null,
        extra)));
    if (graded && pass && mastered || pct === 100) { SFX.win(); buzz([12, 40, 12]); }
    window.scrollTo(0, 0);
  }
  root.__st = st; root.__qs = qs;
  onKey(root, e => {
    if (!card || st.i >= qs.length) return;
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= qs[st.i].o.length && !st.locked) choose(n - 1);
    else if ((e.key === 'Enter' || e.key === ' ') && st.locked) { e.preventDefault(); next(); }
  });
  draw();
  return root;
}
