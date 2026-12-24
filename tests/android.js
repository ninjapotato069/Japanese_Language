// The page side of the Android bridges, with stand-ins for the phone: progress store, voice, microphone, clipboard, saving a report.
// Run: node tests/android.js   (after python3 tools/build.py)
const { chromium } = require(process.env.PW || 'playwright'), path = require('path'), fs = require('fs');
const serve = require('./serve'); let PAGE = '';
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? '  pass ' : '  FAIL ') + m); };
(async () => {
  PAGE = await serve();
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 393, height: 851 }, reducedMotion: 'reduce' }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  const v2 = fs.readFileSync(path.join(__dirname, 'v2-progress.json'), 'utf8'); let phone = '';      // SharedPreferences: outlives the page
  await p.exposeBinding('__store', (s, j) => { phone = j; });
  await p.addInitScript(() => { window.__log = []; });
  const mocks = () => { const raw = window.__phone || ''; window.AndroidApp = { save: j => { window.__phone = j; window.__store && window.__store(j); }, load: () => window.__phone || '', open: u => window.__log.push('open ' + u), setReminders: () => {}, notifyState: () => 'on', askNotify() {}, testNotify: () => true, setBars: (c, l) => window.__log.push('bars ' + c + ' ' + l), copy: t => { window.__clip = t; }, clip: () => window.__clip || '', savePdf: (n, d) => { window.__pdf = [n, d.length, d.slice(0, 8)]; setTimeout(() => window.__pdfSaved(true, 'Downloads'), 30); }, openFile: s => window.__log.push('openFile ' + s) };
    window.AndroidTTS = { ready: () => true, speak: (t, r, q, id) => setTimeout(() => window.__ttsDone(id), 5), stop() {}, install() {} };
    window.AndroidEar = { ready: () => true, start: () => { setTimeout(() => { window.__ear('partial', 'おは'); window.__ear(window.__earAnswer[0], window.__earAnswer[1]); }, 30); }, stop: () => window.__log.push('ear stop') }; };
  await p.addInitScript(mocks);
  const text = () => p.evaluate(() => document.querySelector('#view').innerText), tap = t => p.evaluate(t => { const l = [...document.querySelectorAll('button')].filter(x => x.offsetParent && x.textContent.trim().startsWith(t)); if (!l.length) throw new Error('no button ' + t); l[l.length - 1].click(); }, t);
  await p.goto(PAGE); await p.waitForTimeout(700);
  /* a new install: the setup screen offers to bring progress over from the clipboard */
  await p.evaluate(t => { window.__clip = t; }, v2); await tap('I have progress in an older version'); await p.waitForTimeout(150); await tap('Paste the code'); await p.waitForTimeout(400);
  const want = JSON.parse(v2);
  ok(phone && JSON.parse(phone).xp === want.xp && JSON.parse(phone).set.lv === want.set.lv, 'progress pasted from the clipboard is in the phone’s own storage');
  /* the app is closed and opened again with nothing in the page's storage */
  await p.addInitScript(j => { window.__phone = j; localStorage.clear(); }, phone); await p.goto(PAGE); await p.waitForTimeout(700);
  ok(await p.evaluate(() => __T.LV + __T.S.xp) === want.set.lv + want.xp, 'progress comes back from the phone’s storage when the page has none');
  ok(await p.evaluate(() => window.__log.some(x => /^bars #/.test(x))), 'the bars take the page’s colours');
  /* save a report */
  await p.evaluate(() => { __T.recordAttempt(1, 1, 'exam', __T.model(1, 1).flat.map((q, i) => i % 3 ? q.a : 0), 600); __T.go('result', { p: 1, s: 1 }); }); await p.waitForTimeout(150); await tap('Save as PDF'); await p.waitForTimeout(100); await tap('Only the'); await p.waitForFunction(() => /Report saved/.test(document.body.innerText), null, { timeout: 20000 });
  const pdf = await p.evaluate(() => window.__pdf); ok(/\.pdf$/.test(pdf[0]) && pdf[2] === 'JVBERi0x', 'the report goes to the phone as a PDF: ' + pdf[0] + ', ' + Math.round(pdf[1] * 0.75 / 1024) + ' KB');
  await tap('Share'); ok(await p.evaluate(() => window.__log.includes('openFile true')), 'and can be shared');
  /* say it out loud */
  await p.evaluate(() => { __T.S.set.mic = true; __T.go('mission', { id: 'konbini' }); }); await p.waitForTimeout(600);
  await p.evaluate(() => { window.__earAnswer = ['final', 'はい、お願いします\nはい お願いします']; }); let heard = '';
  for (let i = 0; i < 30 && !heard; i++) { heard = await p.evaluate(() => { const m = [...document.querySelectorAll('#view button')].find(x => x.offsetParent && /speak|say|mic/i.test((x.getAttribute('aria-label') || '') + x.className) && x.closest('.pending, .msg.me')); if (m && !m.__t) { m.__t = 1; m.click(); } const h = document.querySelector('.heard, .hear'); return h ? h.innerText : ''; }); await p.waitForTimeout(150); }
  console.log('  heard line:', JSON.stringify(heard));
  await p.evaluate(() => { window.__earAnswer = ['denied', '']; });
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASHED', e.message.split('\n')[0]); process.exit(2); });
