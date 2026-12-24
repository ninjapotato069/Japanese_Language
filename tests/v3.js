// What version 3 added: answers at the end or as you go, reports, PDF, history, the self-running recording, exam day,
// look-ups, the writing pad, free talk, and progress moving over from version 2.
// Run: node tests/v3.js   (after python3 tools/build.py)
const { chromium } = require(process.env.PW || 'playwright');
const path = require('path'), fs = require('fs');
const DIST = path.resolve(__dirname, '..', 'dist'), serve = require('./serve'); let PAGE = '';
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  pass ' : '  FAIL ') + m); };

(async () => {
  PAGE = await serve();
  const browser = await chromium.launch();
  // one phone with a level, optionally sped up, with a Japanese voice that says nothing
  async function phone(lv, o) {
    o = o || {};
    const ctx = await browser.newContext({ viewport: { width: o.w || 393, height: 851 }, reducedMotion: 'reduce', acceptDownloads: true }), page = await ctx.newPage();
    page.errs = []; page.on('pageerror', e => page.errs.push(e.message));
    await page.route('**/*', r => /^(http:\/\/127\.0\.0\.1|blob:|data:)/.test(r.request().url()) ? r.continue() : r.abort());
    await page.addInitScript(({ lv, o }) => {
      if (!localStorage.getItem('n5cc.v1')) localStorage.setItem('n5cc.v1', JSON.stringify(o.state || { v: 1, gen: 3, setup: true, created: '2026-11-01', updated: 5, xp: 10, set: { lv, love: false, exam: 'jlpt27', mins: 45 }, lv: { hello: '2099-01-01', nAsk: 'x', pp: {}, ver: '3.0.0' } }));
      window.__speed = o.speed || 1; const T0 = window.setTimeout; window.setTimeout = (f, ms, ...a) => T0(f, (ms || 0) / window.__speed, ...a);
      window.__said = []; const voice = { lang: 'ja-JP', name: 'Test', voiceURI: 't', localService: true };
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [voice], speak: u => { window.__said.push(u.text); T0(() => u.onend && u.onend({}), 3); }, cancel() {}, addEventListener() {}, pause() {}, resume() {} } });
      window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      if (o.claude) window.claude = { use: async n => n === 'sample' ? { json: async turns => { window.__asked = turns; return { jp: 'いらっしゃいませ。<b>何名</b>様ですか。', kana: 'いらっしゃいませ。なんめいさまですか。', en: 'Welcome. How many people?', fix: turns.length > 3 ? { better: '二人です。', why: 'Use the counter for people.' } : null, ideas: [{ jp: '二人です。', en: 'Two people.' }] }; } } : null };
    }, { lv, o });
    await page.goto(PAGE); await page.waitForTimeout(500);
    page.tap = (t, sel) => page.evaluate(([t, sel]) => { const l = [...document.querySelectorAll(sel || 'button')].filter(b => b.offsetParent && b.textContent.trim().startsWith(t)); if (!l.length) throw new Error('no button: ' + t); l[l.length - 1].click(); }, [t, sel]);
    page.text = () => page.evaluate(() => document.querySelector('#view').innerText);
    page.done = async name => { const log = await page.evaluate(() => (__T.S.diag || []).map(d => d.m)); ok(!page.errs.length && !log.length, name + ': no errors ' + JSON.stringify(page.errs.concat(log).slice(0, 3))); await ctx.close(); };
    return page;
  }

  /* ---- mocks: answers at the end ---- */
  let p = await phone('n4');
  await p.evaluate(() => __T.tab('mocks'));
  ok(await p.evaluate(() => /At the end/.test(document.querySelector('.anstog button[aria-pressed="true"], .anstog button.on, .anstog .on').textContent)), 'answers come at the end by default');
  await p.evaluate(() => __T.go('exam', { p: 3, s: 1 })); await p.tap('Start'); await p.waitForTimeout(150);
  await p.evaluate(() => { const m = __T.model(3, 1); m.flat.forEach((q, i) => { if (i === 5) return; document.querySelectorAll('#eq' + q.k + ' .opt')[(i % 3 === 1 ? q.a % q.o.length + 1 : q.a) - 1].click(); }); });
  ok(await p.evaluate(() => !document.querySelector('#view .opt.ok, #view .opt.no, #view .why') && document.querySelectorAll('#view .opt.sel').length === __T.model(3, 1).flat.length - 1), 'nothing is marked while the section runs');
  await p.evaluate(() => document.querySelector('.exambar .btn.pink').click()); await p.waitForTimeout(100); await p.tap('Hand in', '.sheet button'); await p.waitForTimeout(300);
  let r = await p.evaluate(() => { const m = __T.model(3, 1), h = __T.S.hist[0], right = m.flat.filter((q, i) => i !== 5 && i % 3 !== 1).length; return { right, label: document.querySelector('.tokuten').getAttribute('aria-label'), n: m.flat.length, h, marks: ['ok', 'no', 'blank'].map(c => document.querySelectorAll('.mgrid button.' + c).length), cards: document.querySelectorAll('#view .qcard').length }; });
  ok(r.label === 'Score: ' + r.right + ' of ' + r.n && r.h.r === r.right && r.h.n === r.n, 'the score is worked out at the end: ' + r.label);
  ok(r.marks[0] === r.right && r.marks[2] === 1 && r.marks[0] + r.marks[1] + r.marks[2] === r.n && r.cards === r.n - r.right, 'marked answer sheet and the list of mistakes agree: ' + r.marks.join('/'));
  await p.tap('Right '); ok(await p.evaluate(() => document.querySelectorAll('#view .qcard.right').length) === r.right, 'the report also lists every right answer');
  /* pdf */
  for (const [btn, name] of [['Only the', 'mistakes'], ['All ', 'all']]) {
    await p.tap('Save as PDF'); await p.waitForTimeout(100);
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.tap(btn)]), f = path.join(DIST, 'test-' + name + '.pdf'); await d.saveAs(f);
    const b = fs.readFileSync(f); ok(b.slice(0, 5).toString() === '%PDF-' && /%%EOF\s*$/.test(b.slice(-8).toString()) && b.length > 8000 && /\.pdf$/.test(d.suggestedFilename()), 'PDF, ' + name + ': ' + d.suggestedFilename() + ', ' + Math.round(b.length / 1024) + ' KB'); await p.waitForTimeout(700);
  }
  /* a second attempt; the first stays in the history with its own answers */
  await p.evaluate(() => { __T.recordAttempt(3, 1, 'exam', __T.model(3, 1).flat.map(q => q.a), 700); __T.tab('mocks'); }); await p.tap('History'); await p.waitForTimeout(100);
  await p.evaluate(() => { const l = document.querySelectorAll('#view .list .li'); l[l.length - 1].click(); }); await p.waitForTimeout(150);
  ok(await p.evaluate(() => document.querySelector('.tokuten').getAttribute('aria-label')) === r.label, 'an older attempt opens from the history with its own answers');
  /* two devices */
  const mg = await p.evaluate(() => { const a = JSON.parse(JSON.stringify(__T.S)), b = JSON.parse(JSON.stringify(__T.S)); b.hist.push({ p: 1, s: 2, sc: 40, mx: 78, d: '2026-12-01', m: 'exam', t: 123, a: '1', r: 1, n: 24, el: 9 }); b.updated = a.updated + 5; const x = __T.mergeStates(a, b); return [x.hist.length, a.hist.length, x.hist[0].t]; });
  ok(mg[0] === mg[1] + 1 && mg[2] === 123, 'merging two devices keeps every attempt once, in order');
  /* ---- mocks: answers after each question ---- */
  await p.evaluate(() => __T.tab('mocks')); await p.tap('8 papers'); await p.tap('After each question'); await p.evaluate(() => __T.go('exam', { p: 4, s: 1 })); await p.waitForTimeout(120);
  await p.evaluate(() => { const q = __T.model(4, 1).flat[0]; document.querySelectorAll('#eq0 .opt')[q.a % 4].click(); });
  ok(await p.evaluate(() => !!document.querySelector('#eq0 .opt.ok') && !!document.querySelector('#eq0 .opt.no') && /Answer:/.test(document.querySelector('#eq0 .why').textContent) && !document.querySelector('#eq1 .opt.ok')), 'with answers as you go, a tap marks that question at once');
  await p.done('mocks');

  /* ---- the recording runs by itself ---- */
  p = await phone('n5', { speed: 60 });
  await p.evaluate(() => __T.go('exam', { p: 1, s: 3 })); await p.tap('Start'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !document.querySelector('#view .playbtn')), 'no play or replay buttons in a listening mock');
  await p.evaluate(() => { const s = __T.S.drafts['1-3']; window.__n = s ? Object.keys(s.played).length : 0; __T.back(); window.__said = []; __T.go('exam', { p: 1, s: 3 }); }); await p.tap('Resume');
  await p.waitForFunction(() => /answered/.test(document.querySelector('.exambar .num').textContent), null, { timeout: 60000 });
  r = await p.evaluate(() => [window.__n, Object.keys(__T.S.drafts['1-3'].played).length, __T.model(1, 3).flat.length]);
  ok(r[1] === r[2], 'left after ' + r[0] + ' questions, resumed, and the recording reached the end (' + r[1] + ' of ' + r[2] + ')');
  await p.done('recording');

  /* ---- exam day ---- */
  for (const [lv, kind] of [['n3', 'jlpt'], ['n2', 'nat']]) {
    p = await phone(lv, { speed: 80 });
    await p.evaluate(k => __T.go('exam', { p: 1, s: 1, full: k }), kind); let steps = 0;
    while (steps++ < 8 && !(await p.evaluate(() => !!document.querySelector('.stamp')))) {
      await p.evaluate(() => { const b = [...document.querySelectorAll('#view button')].filter(b => /^(Start|Continue|End the break|Go on|Next)/.test(b.textContent.trim())); if (b.length && !document.querySelector('.exambar')) b[b.length - 1].click(); }); await p.waitForTimeout(150);
      if (await p.evaluate(() => !!document.querySelector('.exambar'))) { await p.evaluate(() => { [1, 2, 3].forEach(s => __T.model(1, s).flat.forEach(q => { const o = document.querySelectorAll('#eq' + q.k + ' .opt'); if (s === 1 && o.length && !document.querySelector('#eq' + q.k + ' .opt.sel')) o[0].click(); })); document.querySelector('.exambar .btn.pink').click(); }); await p.waitForTimeout(100); await p.tap('Hand in', '.sheet button'); await p.waitForTimeout(250); }
    }
    r = await p.evaluate(() => ({ h: __T.S.hist.map(x => x.s + (x.f || '')).join(' '), stamp: !!document.querySelector('.stamp'), pdf: /Save the full report as PDF/.test(document.querySelector('#view').innerText) }));
    ok(r.stamp && r.pdf && r.h.split(' ').length === 3, lv + ' ' + kind + ' exam day ends in one result: ' + r.h);
    await p.done('exam day');
  }

  /* ---- scoring in the parts of the real exam ---- */
  p = await phone('n3');
  r = await p.evaluate(() => { const mk = f => [1, 2, 3].map(s => ({ P: 1, sec: s, ans: __T.model(1, s).flat.map(f(s)) })), all = __T.partsOf(1, mk(() => q => q.a)), noRead = __T.partsOf(1, mk(() => q => /tanbun|chubun|joho/.test(q.type) ? 0 : q.a)); return { all: [all.parts.length, Math.round(all.tot), all.pass], no: [Math.round(noRead.tot), noRead.pass] }; });
  ok(r.all[0] === 3 && r.all[1] === 180 && r.all[2] && r.no[0] === 120 && !r.no[1], 'N3 has three parts, and a zero in reading fails even with 120 points');
  /* ---- look-ups and readings ---- */
  await p.evaluate(() => { __T.S.set.fb = 'now'; __T.go('exam', { p: 2, s: 2 }); }); await p.waitForTimeout(150);
  r = await p.evaluate(() => { const w = document.querySelector('#view .pbox .w, #view .pre .w'); if (!w) return null; w.click(); const t = document.getElementById('wtip'); return { word: w.dataset.w, tip: t && t.innerText.replace(/\n/g, ' '), ruby: document.querySelectorAll('#view ruby').length }; });
  ok(r && r.tip && r.tip.length > 5 && r.ruby > 5, 'N3: tapping a word in a text explains it: ' + (r && r.tip));
  await p.done('N3 look-ups');
  p = await phone('n5'); await p.evaluate(() => { __T.S.set.fb = 'now'; __T.go('exam', { p: 2, s: 2 }); }); await p.waitForTimeout(150);
  r = await p.evaluate(() => { const l = [...document.querySelectorAll('#view .w')]; const hits = l.slice(0, 40).map(w => { w.click(); const t = document.getElementById('wtip'); return t ? t.innerText.replace(/\n/g, ' ') : ''; }); return { n: l.length, bad: hits.filter(x => x.length < 4).length, first: hits[0] }; });
  ok(r.n > 10 && !r.bad, 'N5: ' + r.n + ' words can be tapped: ' + r.first);
  /* ---- writing pad ---- */
  await p.evaluate(() => __T.go('write', { c: 'あ日' })); await p.waitForTimeout(150);
  for (const ch of 'あ日') for (let pass = 0; pass < 2; pass++) {
    const st = await p.evaluate(c => __T.INK.strokes(c).map(s => s.pts), ch);
    for (const pts of st) { const b = await p.locator('.pad').boundingBox(), at = q => [b.x + q[0] / 109 * b.width, b.y + q[1] / 109 * b.height]; await p.mouse.move(...at(pts[0])); await p.mouse.down(); for (const q of pts.slice(1)) await p.mouse.move(...at(q)); await p.mouse.up(); }
    await p.waitForTimeout(950);
  }
  r = await p.evaluate(() => [JSON.stringify(__T.S.wr), document.querySelector('#view').innerText.replace(/\n/g, ' ')]);
  ok(/"あ":1/.test(r[0]) && /"日":1/.test(r[0]) && /2 characters written/.test(r[1]), 'writing pad: traced, then from memory: ' + r[0]);
  await p.evaluate(() => __T.go('write', { c: '日' })); await p.waitForTimeout(100);
  { const b = await p.locator('.pad').boundingBox(); await p.mouse.move(b.x + b.width * 0.9, b.y + b.height * 0.9); await p.mouse.down(); await p.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.85, { steps: 6 }); await p.mouse.up(); }
  ok(/Not quite/.test(await p.text()), 'a wrong stroke is refused');
  await p.done('N5 look-ups and writing');

  /* ---- free talk ---- */
  p = await phone('n4', { claude: 1 });
  await p.evaluate(() => __T.go('freetalk')); await p.waitForTimeout(100); await p.evaluate(() => document.querySelector('#view .list .li').click()); await p.tap('Start the conversation'); await p.waitForTimeout(200);
  await p.fill('#ft-in', 'ふたりです'); await p.evaluate(() => document.querySelector('button[aria-label="Send"]').click()); await p.waitForTimeout(250);
  r = await p.evaluate(() => ({ them: document.querySelectorAll('.msg.them').length, me: document.querySelectorAll('.msg.me').length, fix: (document.querySelector('.msg.fix') || {}).innerText, html: !!document.querySelector('.msg.them b'), last: window.__asked[window.__asked.length - 1].content }));
  ok(r.them === 2 && r.me === 1 && /二人です/.test(r.fix || '') && !r.html && r.last === 'ふたりです', 'free talk: two turns, a correction, and markup in a reply stays text');
  await p.done('free talk');
  p = await phone('n4'); await p.evaluate(() => __T.tab('talk')); ok(!/Free talk/i.test(await p.text()), 'without Claude there is no free talk'); await p.done('talk without Claude');

  /* ---- progress from version 2 ---- */
  const v2 = fs.readFileSync(path.join(__dirname, 'v2-progress.json'), 'utf8'), old = JSON.parse(v2);
  p = await phone('n5'); await p.evaluate(t => __T.restoreProgress(t), v2); await p.waitForTimeout(300); if (await p.evaluate(() => !!document.querySelector('.sheet'))) await p.tap('Replace', '.sheet button'); await p.waitForTimeout(1200);
  r = await p.evaluate(() => { const S = __T.S; return { lv: __T.LV, gen: S.gen, xp: S.xp, les: Object.keys(S.les).length, mocks: Object.keys(S.mocks).length, old: S.hist.filter(x => x.o).length, hist: S.hist.length }; });
  ok(r.lv === old.set.lv && r.xp === old.xp && r.les === Object.keys(old.les).length && r.gen === 3 && !r.mocks && r.old === r.hist && r.hist > 0, 'a version 2 progress code opens in version 3: ' + JSON.stringify(r));
  await p.evaluate(() => { __T.tab('mocks'); }); await p.tap('History'); ok(/older set of papers/.test(await p.text()), 'old scores are listed as an older set of papers');
  await p.done('move from version 2');

  /* ---- a narrow phone ---- */
  p = await phone('n2', { w: 340 });
  for (const [v, a] of [['home'], ['mocks'], ['exam', { p: 1, s: 2, mode: 'practice' }], ['paper', { p: 1 }], ['settings'], ['lesson', null], ['readset', { type: 'joho' }]]) {
    await p.evaluate(([v, a]) => { if (['home', 'mocks'].includes(v)) __T.tab(v); else __T.go(v, a || { id: __T.LESSONS.find(l => l.kind === 'grammar').id }); }, [v, a]); await p.waitForTimeout(120);
    const wide = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(wide <= 0, v + ' fits a 340 px phone' + (wide > 0 ? ' (' + wide + ' px too wide)' : ''));
  }
  await p.done('narrow phone');
  await browser.close();
  ['test-mistakes.pdf', 'test-all.pdf'].forEach(f => { try { fs.unlinkSync(path.join(DIST, f)); } catch (e) {} });
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASHED', e.message.split('\n').slice(0, 3).join(' ')); process.exit(2); });
