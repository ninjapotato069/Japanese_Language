/* ===== 40 · Exam: section model, exam engine, exam-day simulation, results, drills, listening and reading labs ===== */
const SEC = { 1: ['げんご ちしき（もじ・ごい）', 'Vocabulary', 20], 2: ['げんご ちしき（ぶんぽう）・どっかい', 'Grammar & reading', 40], 3: ['ちょうかい', 'Listening', 30] };
const INSTR = {
  kanji: ['＿＿＿の ことばは ひらがなで どう かきますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。', 'How is the underlined word read?'],
  hyoki: ['＿＿＿の ことばは どう かきますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。', 'How is the underlined word written?'],
  bunmyaku: ['（　　）に なにが はいりますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。', 'Which word fits the blank?'],
  iikae: ['＿＿＿の ぶんと だいたい おなじ いみの ぶんが あります。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。', 'Which sentence means about the same as the underlined one?'],
  bunpo: ['（　　）に 何を 入れますか。１・２・３・４から いちばん いい ものを 一つ えらんで ください。', 'Which word or form fits the blank?'],
  kumitate: ['★に 入る ものは どれですか。１・２・３・４から いちばん いい ものを 一つ えらんで ください。', 'Put the four pieces in order. Which one lands on ★?'],
  bunsho: ['ばんごうの はこに 何を 入れますか。ぶんしょうの いみを かんがえて、１・２・３・４から いちばん いい ものを 一つ えらんで ください。', 'Fill each numbered box in the passage.'],
  tanbun: ['つぎの （１）と （２）の ぶんしょうを 読んで、しつもんに こたえて ください。こたえは、１・２・３・４から いちばん いい ものを 一つ えらんで ください。', 'Read each short text and answer.'],
  chubun: ['つぎの ぶんしょうを 読んで、しつもんに こたえて ください。こたえは、１・２・３・４から いちばん いい ものを 一つ えらんで ください。', 'Read the passage and answer.'],
  joho: ['つぎの じょうほうを 見て、しつもんに こたえて ください。こたえは、１・２・３・４から いちばん いい ものを 一つ えらんで ください。', 'Find the answer in the notice or table.'],
  kadai: ['はじめに しつもんを 聞いて ください。それから 話を 聞いて、１から４の 中から、いちばん いい ものを 一つ えらんで ください。', 'Hear the question, then the talk: what will the person do or need?'],
  point: ['はじめに しつもんを 聞いて ください。それから 話を 聞いて、１から４の 中から、いちばん いい ものを 一つ えらんで ください。', 'Hear the question, then listen for the one key detail.'],
  hatsuwa: ['えを 見ながら しつもんを 聞いて ください。➡（やじるし）の 人は 何と 言いますか。１から３の 中から、いちばん いい ものを 一つ えらんで ください。', 'What does the person say in this situation? Options are spoken only.'],
  sokuji: ['えなどが ありません。ぶんを 聞いて、１から３の 中から、いちばん いい ものを 一つ えらんで ください。', 'Hear one line, then pick the best reply. Options are spoken only.']
};
if (PACK) {
  [1, 2, 3].forEach(i => { SEC[i][2] = LVINFO[LV].min[i - 1]; });
  SEC[1][0] = '言語知識（文字・語彙）'; SEC[2][0] = '言語知識（文法）・読解'; SEC[3][0] = '聴解';
  Object.assign(INSTR, {
    kanji: ['＿＿＿の言葉の読み方として最もよいものを、１・２・３・４から一つ選びなさい。', 'How is the underlined word read?'],
    hyoki: ['＿＿＿の言葉を漢字で書くとき、最もよいものを１・２・３・４から一つ選びなさい。', 'How is the underlined word written in kanji?'],
    bunmyaku: ['（　　）に入れるのに最もよいものを、１・２・３・４から一つ選びなさい。', 'Which word fits the blank?'],
    iikae: ['＿＿＿の言葉に意味が最も近いものを、１・２・３・４から一つ選びなさい。', 'Which word is closest in meaning to the underlined one?'],
    bunpo: ['次の文の（　　）に入れるのに最もよいものを、１・２・３・４から一つ選びなさい。', 'Which form fits the blank?'],
    kumitate: ['次の文の ★ に入る最もよいものを、１・２・３・４から一つ選びなさい。', 'Put the four pieces in order. Which one lands on ★?'],
    bunsho: ['次の文章を読んで、文章全体の趣旨を踏まえて、番号の箱の中に入る最もよいものを、１・２・３・４から一つ選びなさい。', 'Fill each numbered box in the passage.'],
    goi: ['（　　）に入れるのに最もよいものを、１・２・３・４から一つ選びなさい。', 'Which piece completes the word?'],
    joho: ['次のお知らせを見て、質問に答えなさい。答えは、１・２・３・４から最もよいものを一つ選びなさい。', 'Find the answers in the notice.'],
    kadai: ['まず質問を聞いてください。それから話を聞いて、１から４の中から、最もよいものを一つ選んでください。', 'Hear the question, then the talk: what will the person do?'],
    gaiyou: ['問題用紙に何も印刷されていません。まず話を聞いてください。それから、質問と選択肢を聞いて、１から４の中から、最もよいものを一つ選んでください。', 'Hear the whole talk first. Then the question and the options are spoken.'],
    hatsuwa: ['絵を見ながら質問を聞いてください。やじるしの人は何と言いますか。１から３の中から、最もよいものを一つ選んでください。', 'What does the person say in this situation? Options are spoken only.'],
    tanbun: ['次の文章を読んで、質問に答えなさい。答えは、１・２・３・４から最もよいものを一つ選びなさい。', 'Read each short text and answer.'],
    chubun: ['次の文章を読んで、質問に答えなさい。答えは、１・２・３・４から最もよいものを一つ選びなさい。', 'Read the passage and answer.'],
    point: ['まず質問を聞いてください。それから話を聞いて、１から４の中から、最もよいものを一つ選んでください。', 'Hear the question, then listen for the key point.'],
    sokuji: ['まず文を聞いてください。それから、それに対する返事を聞いて、１から３の中から、最もよいものを一つ選んでください。', 'Hear one line, then pick the best reply. Options are spoken only.']
  });
}
if (LV === 'n4') INSTR.iikae = ['＿＿＿の文とだいたい同じ意味の文があります。１・２・３・４から一番いいものを一つ選びなさい。', 'Which sentence means about the same as the underlined one?'];
INSTR.yoho = ['次の言葉の使い方として最もよいものを、１・２・３・４から一つ選びなさい。', 'Which sentence uses the word correctly?'];
const MODELS = {};
function model(P, sec) {
  const key = P + ':' + sec;
  if (MODELS[key]) return MODELS[key];
  const D = PAPERS[P - 1], groups = [], flat = [];
  const grp = (type, mn, extra) => { const g = Object.assign({ type, mn, qs: [] }, extra || {}); groups.push(g); return g; };
  const addQ = (g, q) => { q.k = flat.length; q.no = flat.length + 1; q.type = g.type; q.g = g; q.ti = g.qs.length; g.qs.push(q); flat.push(q); };
  if (sec === 1) {
    ['kanji', 'hyoki', 'goi', 'bunmyaku', 'iikae', 'yoho'].forEach(t => { const qs = D.s1.filter(q => q.t === t); if (!qs.length) return; const g = grp(t, groups.length + 1); qs.forEach(q => addQ(g, { stem: q.s, o: q.o, a: q.a, w: q.w, pts: 2 })); });
  } else if (sec === 2) {
    const s2 = D.s2;
    let g;
    if (s2.bunpo && s2.bunpo.length) { g = grp('bunpo', groups.length + 1); s2.bunpo.forEach(q => addQ(g, { stem: q.s, o: q.o, a: q.a, w: q.w, pts: 2 })); }
    if (s2.kumitate && s2.kumitate.length) { g = grp('kumitate', groups.length + 1); s2.kumitate.forEach(q => addQ(g, { stem: q.s, o: q.o, a: q.a, w: q.w, pts: 2 })); }
    if (s2.bunsho) { const at = flat.length, b = s2.bunsho; g = grp('bunsho', groups.length + 1, { passage: b.text ? { intro: '', parts: [['', b.text.map(l => esc(l).replace(/［(\d)］/g, (m, n) => '\u2060<span class="bx">' + (at + +n) + '</span>\u2060')).join('\n')]] } : b }); b.qs.forEach(q => addQ(g, { stem: '', o: q.o, a: q.a, w: q.w, pts: 2 })); }
    if (s2.tanbun && s2.tanbun.length) { g = grp('tanbun', groups.length + 1); s2.tanbun.forEach((q, i) => addQ(g, { pre: q, pn: i + 1, stem: q.q, o: q.o, a: q.a, w: q.w, pts: 8 })); }
    [].concat(s2.chubun || []).forEach(c => { g = grp('chubun', groups.length + 1, { passage: c }); c.qs.forEach(q => addQ(g, { stem: q.q, o: q.o, a: q.a, w: q.w, pts: 8 })); });
    if (s2.joho) { g = grp('joho', groups.length + 1, { passage: s2.joho }); (s2.joho.qs || [s2.joho]).forEach(q => addQ(g, { stem: q.q, o: q.o, a: q.a, w: q.w, pts: s2.joho.qs ? 8 : 12 })); }
  } else {
    ['kadai', 'point', 'gaiyou', 'hatsuwa', 'sokuji'].forEach(t => { const qs = D.s3[t] || []; if (!qs.length) return; const g = grp(t, groups.length + 1); qs.forEach((q, i) => addQ(g, { L: q, n: i + 1, stem: q.q || '', o: q.o, a: q.a, w: q.w, pts: 2.5 })); });
  }
  if (D.gen) { // generated papers vary in length: scale the points so that every paper is still marked out of 42 / 78 / 60
    const want = { 1: 42, 2: 78, 3: 60 }[sec], raw = sum(flat, q => q.pts);
    if (raw) flat.forEach(q => { q.pts = q.pts * want / raw; });
  }
  return (MODELS[key] = { P, sec, groups, flat, max: Math.round(sum(flat, q => q.pts) * 10) / 10 });
}
const fmtPts = x => Number.isInteger(x) ? String(x) : x.toFixed(1);
function passageHTML(g) { return PACK ? rb(passageRaw(g)) : tap5(passageRaw(g)); }
function passageRaw(g) {
  const ps = (arr) => arr.map(l => '<p>' + l + '</p>').join('');
  if (g.type === 'bunsho') { const b = g.passage; return '<div class="intro">' + b.intro + '</div>' + b.parts.map(pt => '<div class="pbox">' + (pt[0] ? '<div class="pt">' + pt[0] + '</div>' : '') + ps(String(pt[1]).split('\n')) + '</div>').join(''); }
  if (g.type === 'tanbun') { const d = g.passage; return (g.pn ? '<div class="lead"><b>（' + g.pn + '）</b> ' : '<div class="lead">') + (d.lead || '') + '</div><div class="pbox">' + ps(d.text) + '</div>'; }
  if (g.type === 'chubun') return '<div class="pbox">' + ps(g.passage.text) + '</div>';
  if (g.type === 'joho') { const j = g.passage; return '<div class="lead">' + (j.lead || '') + '</div><div class="jbox"><div class="jt">' + j.title + '</div><div class="table-wrap"><table class="jtab">' + j.table.map((r, i) => '<tr>' + r.map(c => (i === 0 ? '<th>' : '<td>') + c + (i === 0 ? '</th>' : '</td>')).join('') + '</tr>').join('') + '</table></div>' + (j.notes || []).map(n => '<div class="jn">' + n + '</div>').join('') + '</div>'; }
  return '';
}
const preHTML = q => q.type === 'tanbun' ? passageHTML({ type: 'tanbun', passage: q.pre, pn: q.pn }) : '';
function voiceFor(spk, order) {
  if (/^男/.test(spk)) return { p: 0.8, alt: true };
  if (/^女/.test(spk)) return { p: 1.18, alt: false };
  return order % 2 ? { p: 1.12, alt: false } : { p: 0.86, alt: true };
}
function audioSeq(q) {
  const L = q.L, t = q.type, seq = [], N = (x, gap) => seq.push({ t: x, p: 1, gap: gap == null ? 350 : gap });
  N(q.n + 'ばん。', 500);
  const talk = () => { const order = {}; let oi = 0; L.lines.forEach(l => { if (!(l[0] in order)) order[l[0]] = oi++; const v = voiceFor(l[0], order[l[0]]); seq.push({ t: l[1], p: v.p, alt: v.alt, gap: 450 }); }); };
  if (t === 'kadai' || t === 'point') {
    N(L.set, 300); N(L.q, t === 'point' ? 2200 : 900);
    talk();
    N(L.q, 0);
  } else if (t === 'gaiyou') {
    N(L.set, 500); talk(); N(L.q, 700);
    q.o.forEach((o, i) => N((i + 1) + '、' + o, 600));
  } else if (t === 'hatsuwa') {
    N(L.scene, 500); N('➡の 人は 何と 言いますか。'.replace('➡', 'やじるし'), 700);
    L.o.forEach((o, i) => N((i + 1) + '、' + o, 600));
  } else {
    const v = voiceFor(L.spk, 0), r = voiceFor(/^男/.test(L.spk) ? '女' : '男', 1);
    seq.push({ t: L.u, p: v.p, alt: v.alt, gap: 700 });
    L.o.forEach((o, i) => seq.push({ t: (i + 1) + '、' + o, p: r.p, alt: r.alt, gap: 600 }));
  }
  return seq;
}
function scriptLines(q) {
  const L = q.L, t = q.type;
  if (t === 'kadai' || t === 'point' || t === 'gaiyou') return [['', L.set], ['Q', L.q]].concat(L.lines);
  if (t === 'hatsuwa') return [['', L.scene], ['Q', 'やじるしの 人は 何と 言いますか。']].concat(L.o.map((o, i) => [String(i + 1), o]));
  return [[L.spk, L.u]].concat(L.o.map((o, i) => [String(i + 1), o]));
}
const scriptNode = q => h('div', { class: 'script' }, scriptLines(q).map(l => h('div', {}, l[0] ? h('b', {}, l[0]) : null, h('span', { html: jx(l[1]) }))));
const scriptText = q => scriptLines(q).map(l => (l[0] ? l[0] + ' ' : '') + bare(l[1])).join('\n');
function scoreOf(m, ans) {
  let score = 0;
  const byG = m.groups.map(g => ({ type: g.type, mn: g.mn, got: 0, n: g.qs.length, pts: 0, max: sum(g.qs, q => q.pts) }));
  m.flat.forEach(q => { if (ans[q.k] === q.a) { score += q.pts; const b = byG[m.groups.indexOf(q.g)]; b.got++; b.pts += q.pts; } });
  score = Math.round(score * 10) / 10;
  byG.forEach(b => { b.pts = Math.round(b.pts * 10) / 10; b.max = Math.round(b.max * 10) / 10; });
  return { score, max: m.max, pct: m.max ? score / m.max : 0, byG, right: sum(byG, b => b.got), n: m.flat.length };
}
function seenGet(type, P, i) { const s = S.seen[type] && S.seen[type][P]; return !!(s && s[i] === '1'); }
function seenSet(type, P, i) { const o = S.seen[type] || (S.seen[type] = {}); let s = o[P] || ''; while (s.length <= i) s += '0'; o[P] = s.slice(0, i) + '1' + s.slice(i + 1); }
/* Scored like the real test. N3 to N1: language knowledge, reading and listening, 60 points each, and at least 19 in every one.
   N5 and N4: language knowledge and reading together out of 120 (at least 38), listening out of 60 (at least 19). */
const READING = { tanbun: 1, chubun: 1, joho: 1 };
function partsOf(P, list) {
  const got = { l: [0, 0], r: [0, 0], c: [0, 0] };
  list.forEach(a => model(P, a.sec).flat.forEach(q => { const k = got[a.sec === 3 ? 'c' : READING[q.type] ? 'r' : 'l']; k[1] += q.pts; if (a.ans[q.k] === q.a) k[0] += q.pts; }));
  const pt = (k, max) => k[1] ? k[0] / k[1] * max : 0, c = ['Listening', pt(got.c, 60), 60, 19];
  const parts = LVN <= 3 ? [['Vocabulary and grammar', pt(got.l, 60), 60, 19], ['Reading', pt(got.r, 60), 60, 19], c]
    : [['Vocabulary, grammar and reading', pt([got.l[0] + got.r[0], got.l[1] + got.r[1]], 120), 120, 38], c];
  const tot = sum(parts, x => x[1]);
  return { parts, tot, pass: tot >= PASSMARK && parts.every(x => x[1] >= x[3]) };
}
const ansOf = (P, sec, str) => { const m = model(P, sec), a = String(str || '').split('').map(Number); while (a.length < m.flat.length) a.push(0); return a; };
/* the latest attempt at each section of a paper, as a list for reports; null until all three are done */
function latestThree(P) {
  const r = S.mocks[P] || {};
  if (![1, 2, 3].every(s => r[s] && r[s].a != null)) return null;
  return [1, 2, 3].map(s => ({ P, sec: s, ans: ansOf(P, s, r[s].a), d: r[s].d, el: r[s].el || 0, mode: r[s].m }));
}
function paperResult(P) { const l = latestThree(P); return l ? partsOf(P, l) : null; }
function recordAttempt(P, sec, mode, ans, el, full) {
  const m = model(P, sec), sc = scoreOf(m, ans);
  S.mocks[P] = S.mocks[P] || {};
  const r = S.mocks[P][sec] || { b: 0, n: 0 };
  r.n++; r.l = sc.score; r.b = Math.max(r.b, sc.score); r.pct = sc.pct; r.d = today(); r.m = mode; r.a = ans.join(''); r.el = el || 0; r.t = Date.now();
  S.mocks[P][sec] = r;
  S.hist.push(Object.assign({ p: P, s: sec, sc: sc.score, mx: m.max, d: today(), m: mode, t: r.t, a: r.a, r: sc.right, n: sc.n, el: r.el }, full ? { f: full } : null));
  m.flat.forEach(q => { const t = S.ts[q.type] || (S.ts[q.type] = [0, 0]); t[1]++; if (ans[q.k] === q.a) t[0]++; seenSet(q.type, P, q.ti); });
  delete S.drafts[P + '-' + sec];
  save();
  gainXP(10 + Math.round(sc.pct * 40));
  checkSession();
  return Object.assign(sc, { t: r.t });
}
const TAPPABLE = { bunsho: 1, tanbun: 1, chubun: 1, joho: 1 };
function groupHead(g, look) {
  const ins = INSTR[g.type];
  return h('div', { class: 'mh' }, h('div', { class: 'ja' }, h('span', { class: 'mn' }, (PACK ? '問題' : 'もんだい') + g.mn), h('span', { html: ins[0] })), h('div', { class: 'en' }, ins[1] + (look && TAPPABLE[g.type] ? ' Tap any word to look it up.' : '')));
}
function qMock(P, sec, k) {
  const m = model(P, sec), q = m.flat[k];
  if (!q) return null;
  const base = { k: MQ + P + ':' + sec + ':' + k, ask: TYPES[q.type][1], o: q.o, a: q.a - 1, fixed: true, oh: true, w: rb(esc(q.w)), wh: true, wait: true };
  if (q.L) return mk(Object.assign(base, { seq: audioSeq(q), q: q.type === 'hatsuwa' ? '<span class="scene">え</span> ' + rb(esc(q.L.scene)) : '', qh: true, qc: 'stem', hide: !!SPOKEN[q.type] && !S.set.showOpts, scriptText: scriptText(q), script: () => scriptNode(q) }));
  const pre = q.type === 'tanbun' ? preHTML(q) : q.g.passage ? passageHTML(q.g) : '';
  return mk(Object.assign(base, { pre, q: q.type === 'bunsho' ? '<span class="bx">' + q.no + '</span> に 入る ものは どれですか。' : rb(q.stem), qh: true, qc: 'stem' }));
}

/* options that the real test only speaks, never prints */
const SPOKEN = { hatsuwa: 1, sokuji: 1, gaiyou: 1 };
const SECSHORT = { 1: 'Vocabulary', 2: 'Grammar and reading', 3: 'Listening' };

/* ---------- when the answers are shown: only after the section has been handed in (like the real exam), or after each question ---------- */
const fbNow = () => S.set.fb === 'now';
function answerToggle(redraw) {
  const now = fbNow();
  return h('div', { class: 'anstog' }, h('b', {}, 'Show the answers'),
    seg([['end', 'At the end'], ['now', 'After each question']], now ? 'now' : 'end', v => { if ((v === 'now') === now) return; S.set.fb = v; save(); redraw(); }),
    h('p', { class: 'small mute', style: 'margin:0' }, now ? 'Each answer is marked as you tap it, with the reason. No time limit.' : 'Like the real exam: the clock runs and nothing is marked. When the section ends you get the score and a report on every question.'));
}
const ANSWER_TIME = { kadai: 9, point: 9, gaiyou: 9, hatsuwa: 7, sokuji: 7 };      // seconds to mark an answer after each recording
const soundCheck = () => TTS.say('音量を確認してください。この声が、はっきり聞こえますか。');

/* ---------- exam engine ---------- */
view('exam', 'mocks', p => {
  const P = +p.p, sec = +p.s, real = !!p.full || (p.mode ? p.mode !== 'practice' : !fbNow()), mode = real ? 'exam' : 'practice', m = model(P, sec), dkey = P + '-' + sec;
  const root = h('div', { class: 'stack' });
  const draft = S.drafts[dkey];
  if (draft && !p.resume && !p.fresh) {
    const answered = draft.ans.filter(Boolean).length;
    root.append(head('Paper ' + P),
      h('div', { class: 'stack' }, h('h2', {}, SECSHORT[sec] + ', unfinished'), h('p', { class: 'mute', style: 'margin:0' }, answered + ' of ' + m.flat.length + ' answered' + (draft.mode !== 'exam' ? '. Answers shown after each question.' : sec === 3 ? '. The recording waits where you left it.' : ', ' + mmss(draft.left) + ' left on the clock.')),
        h('div', { class: 'row' }, h('button', { class: 'btn pink grow', type: 'button', onclick: () => swap('exam', Object.assign({}, p, { mode: draft.mode, resume: 1, full: p.full || draft.full || 0 })) }, 'Resume'),
          h('button', { class: 'btn', type: 'button', onclick: () => { delete S.drafts[dkey]; save(); swap('exam', Object.assign({}, p, { fresh: 1 })); } }, 'Start over'))));
    return root;
  }
  const st = { ans: m.flat.map(() => 0), left: SEC[sec][2] * 60, el: 0, played: {}, flag: {}, started: false, done: false, tape: '', now: 0, note: '' };
  if (draft && p.resume) { st.ans = draft.ans.slice(); st.left = draft.left; st.el = draft.el || 0; st.played = draft.played || {}; st.flag = draft.flag || {}; }
  const clock = h('span', { class: 'clock num' }), cnt = h('span', { class: 'small mute num' }), body = h('div', { class: 'stack' }), cards = {}, plays = {}, heads = {};
  function saveDraft() { if (st.done || !st.started) return; S.drafts[dkey] = { mode, ans: st.ans, left: st.left, el: st.el, played: st.played, flag: st.flag, ts: Date.now() }; if (p.full) S.drafts[dkey].full = p.full; save(); }
  function drawClock() { const run = st.tape === 'on' || st.tape === 'held'; clock.hidden = run; clock.textContent = real ? mmss(st.left) : mmss(st.el); clock.classList.toggle('low', real && st.left <= 120); }
  function drawCount() { cnt.textContent = st.note || st.ans.filter(Boolean).length + '/' + m.flat.length + ' answered'; }
  let ticks = 0;
  function tick() {
    if (!st.started || st.done || document.visibilityState === 'hidden') return;
    st.el++;
    if (real && st.tape !== 'on' && st.tape !== 'held') {
      st.left--;
      if (st.left <= 0) { st.left = 0; drawClock(); toast(sec === 3 ? 'Time is up. Your paper is handed in.' : '鉛筆を置いてください。 Pencils down: your paper is handed in.'); submit(); return; }
      if ((st.left === 600 || st.left === 300) && SEC[sec][2] * 60 > st.left + 300) toast('あと' + st.left / 60 + '分です。 ' + st.left / 60 + ' minutes left');
    }
    drawClock();
    if (++ticks % 5 === 0) saveDraft();
  }
  function submit() {
    if (st.done) return;
    st.done = true; run++; TTS.stop();
    const sc = recordAttempt(P, sec, mode, st.ans, st.el, p.full), nx = p.full ? daySteps(p.full, P, sec) : null;
    if (nx) swap('recess', { p: P, full: p.full, after: sec }); else swap(p.full ? 'dayresult' : 'result', { p: P, s: sec, t: sc.t, full: p.full });
  }
  function askSubmit() {
    const blank = st.ans.filter(a => !a).length, after = p.full && daySteps(p.full, P, sec);
    confirmSheet(blank ? plural(blank, 'question') + ' still blank' : real ? 'Hand in this section?' : 'Finish this section?',
      (st.tape === 'on' ? 'The recording is still running. ' : '') + (blank ? 'Wrong answers cost nothing, so mark a guess for every question. ' : '') + (after ? 'Scores come after the last section.' : 'Your score and a report on every question come next.'), real ? 'Hand in' : 'Finish', submit);
  }
  function omrSheet() {
    sheet(close => [h('h2', {}, 'Answer sheet'), h('div', { class: 'omr' }, m.flat.map(q => h('button', { type: 'button', onclick: () => { close(); const c = cards[q.k]; if (c) c.scrollIntoView({ block: 'center' }); } },
      h('span', { class: 'n' + (st.flag[q.k] ? ' flag' : '') }, String(q.no)), h('span', { class: 'bb' }, q.o.map((o, i) => h('i', { class: st.ans[q.k] === i + 1 ? 'on' : '' })))))), h('button', { class: 'btn', type: 'button', onclick: close }, 'Close')]);
  }
  function choose(q, i, opts, fb) {
    if (st.done) return;
    if (!real) {
      if (st.ans[q.k]) return;
      st.ans[q.k] = i + 1;
      const ok = i + 1 === q.a;
      opts.querySelectorAll('.opt').forEach((b, j) => { b.disabled = true; if (j + 1 === q.a) b.classList.add('ok'); else if (j === i) b.classList.add('no'); const tx = b.querySelector('.hidden-opt'); if (tx) { tx.innerHTML = rb(q.o[j]); tx.className = ''; } });
      cards[q.k].classList.add(ok ? 'right' : 'wrong');
      if (ok) SFX.ok(); else SFX.bad();
      fb.innerHTML = '';
      fb.append(h('div', { class: 'why' }, h('b', {}, ok ? 'Correct. ' : 'Answer: ' + q.a + '. '), h('span', { html: rb(esc(q.w)) })), q.L ? scriptNode(q) : '');
    } else {
      st.ans[q.k] = st.ans[q.k] === i + 1 ? 0 : i + 1;
      opts.querySelectorAll('.opt').forEach((b, j) => { b.classList.toggle('sel', st.ans[q.k] === j + 1); b.setAttribute('aria-pressed', String(st.ans[q.k] === j + 1)); });
    }
    drawCount(); saveDraft();
  }
  function playBtn(q) {
    const b = h('button', { class: 'playbtn', type: 'button' });
    const draw = () => { b.innerHTML = ''; b.append(ico('play'), st.played[q.k] ? 'Play again' : 'Play'); };
    b.onclick = async () => { st.played[q.k] = 1; saveDraft(); b.classList.add('playing'); await TTS.play(audioSeq(q)); b.classList.remove('playing'); draw(); };
    plays[q.k] = draw; draw();
    return b;
  }
  /* the question number: in an exam, tap it to circle it on the paper and come back later */
  function qnum(q) {
    if (!real) return h('span', { class: 'qn' }, String(q.no));
    const b = h('button', { class: 'qn', type: 'button' }, String(q.no)), draw = () => { const on = !!st.flag[q.k]; b.classList.toggle('flag', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', 'Question ' + q.no + (on ? ', circled' : ', tap to circle')); };
    b.onclick = () => { if (st.flag[q.k]) delete st.flag[q.k]; else st.flag[q.k] = 1; draw(); saveDraft(); }; draw();
    return b;
  }
  function qCard(q, taped) {
    const card = h('div', { class: 'qcard', id: 'eq' + q.k }), fb = h('div', { class: 'stack', style: 'gap:8px' });
    cards[q.k] = card;
    if (q.type === 'tanbun') card.append(h('div', { html: preHTML(q) }));
    if (q.L) {
      card.append(h('div', { class: 'row' }, qnum(q), taped ? '' : playBtn(q), q.type === 'hatsuwa' ? h('span', { class: 'small grow' }, h('span', { class: 'scene' }, 'え'), h('span', { html: rb(esc(q.L.scene)) })) : ''));
      if (!real && q.stem) card.append(h('div', { class: 'stem small mute', html: rb(esc(q.stem)) }));
      if (!TTS.can()) card.append(h('details', {}, h('summary', { class: 'small' }, 'No Japanese voice here: show the script'), scriptNode(q)));
    } else card.append(h('div', { class: 'stem' }, qnum(q), h('span', { html: q.type === 'bunsho' ? '' : rb(q.stem) })));
    const hide = q.L && SPOKEN[q.type] && (real || !S.set.showOpts);
    const opts = h('div', { class: 'opts' + (!hide && q.o.every(t => strip(t).length <= 8) ? ' two' : '') + (hide ? ' bubbles' : '') });
    q.o.forEach((t, i) => opts.append(h('button', { class: 'opt' + (st.ans[q.k] === i + 1 && real ? ' sel' : ''), type: 'button', onclick: () => choose(q, i, opts, fb) }, h('span', { class: 'o' }, String(i + 1)), hide ? h('span', { class: 'hidden-opt' }, real ? '' : 'Option ' + (i + 1)) : h('span', { html: rb(t) }))));
    card.append(opts, fb);
    if (!real && st.ans[q.k]) { const a = st.ans[q.k]; st.ans[q.k] = 0; choose(q, a - 1, opts, fb); }
    return card;
  }
  /* The listening section of a mock runs like the recording in the exam room: the instructions of every part, then each question once,
     with a few seconds to mark the answer. No pause, no replay. */
  let run = 0;
  const note = t => { st.note = t; drawCount(); };
  async function tapeRun() {
    const my = ++run, alive = () => my === run && root.isConnected && !st.done, calm = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
    const held = () => { if (!alive()) return; st.tape = 'held'; note('The recording has stopped'); drawClock(); hold.hidden = false; };
    st.tape = 'on'; hold.hidden = true; drawClock();
    for (const g of m.groups) {
      const todo = g.qs.filter(q => !st.played[q.k]);
      if (!todo.length) continue;
      if (todo.length === g.qs.length) {
        note('Part ' + g.mn + ', instructions'); heads[g.mn].scrollIntoView({ block: 'center', behavior: calm() });
        const ok = await TTS.play([{ t: (PACK ? '問題' : 'もんだい') + g.mn + '。' + INSTR[g.type][0].replace('➡（やじるし）', 'やじるし'), p: 1, gap: 1200 }]);
        if (!ok) { held(); return; }
      }
      for (const q of todo) {
        if (!alive()) return;
        const c = cards[q.k]; c.classList.add('hl'); c.scrollIntoView({ block: 'center', behavior: calm() }); note('Question ' + q.no + ', listen');
        const ok = await TTS.play(audioSeq(q));
        if (!ok || !alive()) { c.classList.remove('hl'); held(); return; }
        st.played[q.k] = 1; saveDraft();
        for (let i = ANSWER_TIME[q.type]; i > 0; i--) { note('Question ' + q.no + ', answer: ' + i); await sleep(1000); if (!alive()) return; }
        c.classList.remove('hl');
      }
    }
    if (!alive()) return;
    st.tape = 'done'; st.left = 60; note(''); drawClock(); toast('The recording has ended. One minute to check your answer sheet.');
  }
  const hold = h('button', { class: 'btn primary block', type: 'button', hidden: true, onclick: () => tapeRun() }, 'Continue the recording');
  let auto = false;
  async function playAll(btn) {
    if (auto) { auto = false; TTS.stop(); return; }
    auto = true; btn.innerHTML = ''; btn.append(ico('stop'), 'Stop');
    for (const q of m.flat) {
      if (!auto || !root.isConnected) break;
      if (st.ans[q.k]) continue;
      const c = cards[q.k]; c.scrollIntoView({ block: 'center', behavior: 'smooth' }); c.classList.add('hl');
      st.played[q.k] = 1; saveDraft();
      const ok = await TTS.play(audioSeq(q));
      c.classList.remove('hl'); if (plays[q.k]) plays[q.k]();
      if (!ok || !auto) break;
      const tk = TTS.token; await sleep(ANSWER_TIME[q.type] * 1000);
      if (TTS.token !== tk) break;
    }
    auto = false; btn.innerHTML = ''; btn.append(ico('play'), 'Play all');
  }
  function start() {
    st.started = true; root.innerHTML = ''; body.innerHTML = ''; root.classList.toggle('nolook', real);
    const taped = real && sec === 3 && TTS.can();
    root.append(h('div', { class: 'exambar' }, h('div', { class: 'grow', style: 'min-width:0' }, h('b', {}, SECSHORT[sec]), h('div', {}, cnt)), clock,
      h('button', { class: 'iconbtn', type: 'button', title: 'Answer sheet', 'aria-label': 'Answer sheet', onclick: omrSheet }, ico('sheet')),
      h('button', { class: 'btn small pink', type: 'button', onclick: askSubmit }, real ? 'Hand in' : 'Finish')), hold, body);
    head('Paper ' + P);
    if (sec === 3 && !real) {
      const pa = h('button', { class: 'btn primary', type: 'button' }, ico('play'), 'Play all'); pa.onclick = () => playAll(pa);
      body.append(h('div', { class: 'stack', style: 'gap:8px' }, h('div', { class: 'row' }, pa, h('label', { class: 'toggle' }, h('input', { type: 'checkbox', id: 'show-opts', checked: S.set.showOpts, onchange: e => { S.set.showOpts = e.target.checked; save(); start(); } }), 'Print the spoken options')), voiceHelp() || ''));
    } else if (sec === 3 && !taped) kid(body, voiceHelp());
    m.groups.forEach(g => { body.append(heads[g.mn] = groupHead(g, !real)); if (g.passage) body.append(h('div', { html: passageHTML(g) })); g.qs.forEach(q => body.append(qCard(q, taped))); });
    body.append(h('button', { class: 'btn pink block', type: 'button', onclick: askSubmit }, real ? 'Hand in this section' : 'Finish this section'));
    drawClock(); drawCount();
    if (taped) later(60, tapeRun, root);      // after the view is on the page: a resumed section starts before that
  }
  onLeave(() => { run++; if (!st.done && st.started) { TTS.stop(); saveDraft(); } });
  every(1000, tick, root);
  if (real && !p.resume) {
    const listen = sec === 3 && TTS.can();
    root.append(head('Paper ' + P),
      h('div', { class: 'stack' }, h('h2', { style: 'font-size:28px' }, SECSHORT[sec]), h('p', { style: 'margin:0' }, m.flat.length + ' questions, ' + (listen ? 'about ' : '') + SEC[sec][2] + ' minutes. ' + SEC[sec][0]),
        h('ul', { class: 'rules' },
          listen ? h('li', {}, 'The recording plays once, from start to finish, with a few seconds to answer after each question. No pause, no replay.') : h('li', {}, 'The clock starts when you press Start. At zero, your paper is handed in.'),
          h('li', {}, 'Tap an answer to fill its bubble. Tap again to clear it. Nothing is marked before the end.'),
          h('li', {}, 'Tap a question number to circle it and come back to it later.'),
          h('li', {}, listen ? 'If you leave, the recording waits at the question you were on.' : 'If you leave, the clock stops and your answers are kept.')),
        listen ? h('button', { class: 'btn', type: 'button', style: 'justify-self:start', onclick: soundCheck }, ico('speak'), 'Test the sound') : sec === 3 ? voiceHelp() || '' : '',
        loveOn() ? h('p', { class: 'pep', style: 'font-size:17px' }, ED.examNote()) : '',
        h('button', { class: 'btn pink block', type: 'button', onclick: () => { TTS.stop(); start(); window.scrollTo(0, 0); } }, 'Start')));
  } else start();
  return root;
}, FOCUS);

/* ---------- the report on one attempt ---------- */
/* p: { p: paper, s: section, t: time stamp of the attempt }; without t, the latest attempt */
function attemptOf(p) {
  const P = +p.p, sec = +p.s, r = S.mocks[P] && S.mocks[P][sec], x = p.t ? S.hist.find(e => e.t === +p.t) : null;
  if (x && x.a != null) return { P, sec, ans: ansOf(P, sec, x.a), d: x.d, el: x.el || 0, mode: x.m, t: x.t };
  return !p.t && r && r.a != null ? { P, sec, ans: ansOf(P, sec, r.a), d: r.d, el: r.el || 0, mode: r.m, t: r.t } : null;
}
function addMistakes(P, sec, ans) {
  const m = model(P, sec); let n = 0;
  m.flat.forEach(q => { if (ans[q.k] !== q.a) { S.srs[MQ + P + ':' + sec + ':' + q.k] = [0, dayNo(today()), 0, 1]; n++; } });
  save(); toast(plural(n, 'question') + ' added to your review deck');
}
const markOf = (q, ans) => (!ans[q.k] ? 'blank' : ans[q.k] === q.a ? 'ok' : 'no');
/* the marked answer sheet: a red ring for every right answer, a cross for a wrong one */
function markGrid(m, ans, onPick) {
  return h('div', { class: 'mgrid' }, m.groups.map(g => [h('span', { class: 'mg' }, (PACK ? '問題' : 'もんだい') + g.mn), h('div', { class: 'mr' }, g.qs.map(q => { const k = markOf(q, ans);
    return h('button', { type: 'button', class: k, 'aria-label': 'Question ' + q.no + ', ' + ({ ok: 'right', no: 'wrong', blank: 'left blank' })[k], onclick: () => onPick(q) }, String(q.no)); }))]));
}
function reviewList(m, ans, show) {
  const box = h('div', { class: 'stack' });
  m.groups.forEach(g => {
    const qs = g.qs.filter(q => show === 'a' || (show === 'r') === (ans[q.k] === q.a));
    if (!qs.length) return;
    box.append(groupHead(g, true));
    if (g.passage) box.append(h('div', { html: passageHTML(g) }));
    qs.forEach(q => {
      const chosen = ans[q.k], ok = chosen === q.a;
      const card = h('div', { class: 'qcard ' + (ok ? 'right' : 'wrong'), id: 'rv' + q.k });
      if (q.type === 'tanbun') card.append(h('div', { html: preHTML(q) }));
      if (q.L) card.append(h('div', { class: 'row' }, h('button', { class: 'playbtn', type: 'button', onclick: () => TTS.play(audioSeq(q)) }, ico('play'), 'Replay')));
      card.append(h('div', { class: 'stem' }, h('span', { class: 'qn' }, String(q.no)), h('span', { html: q.L ? rb(esc(q.stem || '')) : q.type === 'bunsho' ? '' : rb(q.stem) })));
      card.append(h('div', { class: 'opts' }, q.o.map((t, i) => h('div', { class: 'opt' + (i + 1 === q.a ? ' ok' : i + 1 === chosen ? ' no' : '') }, h('span', { class: 'o' }, String(i + 1)), h('span', { html: rb(t) })))));
      card.append(h('div', { class: 'why' }, h('b', {}, ok ? 'Correct. ' : chosen ? 'You chose ' + chosen + '. ' : 'Left blank. '), h('span', { html: rb(esc(q.w)) })));
      if (q.L) card.append(scriptNode(q));
      box.append(card);
    });
  });
  if (!box.childNodes.length) box.append(h('div', { class: 'empty' }, show === 'r' ? 'No right answers in this section yet.' : 'No mistakes in this section.'));
  return box;
}
/* right answers by question type; a row opens a drill of that type */
const typeTable = sc => h('div', { class: 'list' }, sc.byG.map(b => row(TYPES[b.type][3], TYPES[b.type][1], '', () => openDrill(b.type), h('span', { class: 'tt3' }, h('span', { class: 'num' }, b.got + ' of ' + b.n), bar(b.n ? b.got / b.n : 0)))));
const tokuten = (got, of) => h('div', { class: 'tokuten', role: 'img', 'aria-label': 'Score: ' + got + ' of ' + of }, h('span', { class: 'tk' }, '得', h('br'), '点'), h('span', { class: 'sv num' }, h('b', {}, String(got)), '/' + of));
const partBars = pr => h('div', { class: 'math' }, pr.parts.map(x => mbar(x[0], Math.round(x[1]), x[2], x[3])), mbar('Total', Math.round(pr.tot), 180, PASSMARK));
function paperTotal(P, big) {
  const pr = paperResult(P);
  if (!pr) return null;
  return h('div', { class: 'card stack' }, h('div', { class: 'row', style: 'flex-wrap:nowrap' }, h('div', { class: 'grow' }, h('h2', {}, 'Paper ' + P), h('div', { class: 'big-num' }, String(Math.round(pr.tot)), h('span', { class: 'of' }, ' of 180'))),
    h('div', { class: 'stamp pop' + (pr.pass ? '' : ' fail'), style: pr.pass ? null : 'font-size:23px' }, pr.pass ? '合格' : '不合格')), partBars(pr),
    h('div', { class: 'small mute' }, (pr.pass ? '' : pr.tot >= PASSMARK ? 'The total is enough, but every part must reach its red line. ' : 'You need ' + PASSMARK + ' in total, and every part must reach its red line. ') + (big ? '' : 'From your latest attempt at each section.')));
}
const pdfBtn = (list, label) => h('button', { class: 'btn', type: 'button', onclick: () => pdfSheet(list) }, ico('save'), label || 'Save as PDF');
view('result', 'mocks', p => {
  const A = PAPERS[+p.p - 1] && attemptOf(p), root = h('div', { class: 'stack' });
  if (!A) return h('div', { class: 'stack' }, head('No report'), h('div', { class: 'empty' }, 'The answers of this attempt were not kept. From version 3 on, every attempt keeps all its answers.'));
  const { P, sec, ans } = A, m = model(P, sec), sc = scoreOf(m, ans), miss = sc.n - sc.right, blank = m.flat.filter(q => !ans[q.k]).length, pct = Math.round(sc.right / sc.n * 100);
  root.append(head('Paper ' + P + ', ' + ['', 'vocabulary', 'grammar', 'listening'][sec]));
  root.append(h('div', { class: 'row', style: 'flex-wrap:nowrap;align-items:center' }, tokuten(sc.right, sc.n), h('div', { class: 'grow small' }, h('b', { style: 'font-size:19px;display:block' }, pct + '% right'), (A.el ? mmss(A.el) + ' used. ' : '') + fmtDate(A.d) + (blank ? '. ' + plural(blank, 'question') + ' left blank' : '')), miss === 0 ? Mark('hana') : ''));
  if (sec === 3) root.append(h('p', { style: 'margin:0' }, 'That is about ' + Math.round(sc.score) + ' of 60 points. ' + (sc.score >= 19 ? 'You need at least 19, so listening passes.' : 'Under 19, listening alone fails the whole exam.')));
  if (loveOn() && !p.t) root.append(h('p', { class: 'pep', style: 'font-size:17px' }, tpl(sec === 3 && sc.score < 19 ? PEP.listenLow : pick(sc.pct >= 0.75 ? PEP.mockHigh : sc.pct >= 0.5 ? PEP.mockMid : PEP.mockLow))));
  root.append(h('h2', {}, 'Your answer sheet'), markGrid(m, ans, q => jump(q)), h('p', { class: 'small mute', style: 'margin:0' }, 'Ringed is right, struck through is wrong, grey was left blank. Tap a number to see the question.'));
  root.append(h('h2', {}, 'By question type'), typeTable(sc));
  root.append(h('div', { class: 'row' }, pdfBtn([A]), miss ? h('button', { class: 'btn', type: 'button', onclick: e => { addMistakes(P, sec, ans); e.currentTarget.disabled = true; } }, 'Add ' + plural(miss, 'mistake') + ' to review') : '',
    h('button', { class: 'btn', type: 'button', onclick: () => swap('exam', { p: P, s: sec, fresh: 1 }) }, 'Take it again')));
  if (!p.old) { const pr = paperResult(P); if (pr) { root.append(paperTotal(P)); if (pr.pass && loveOn() && !S.lv.pp[P]) paperPassPop(P); } else root.append(h('button', { class: 'li next', type: 'button', onclick: () => swap('paper', { p: P }) }, h('span', { class: 'body' }, h('b', {}, 'Paper ' + P), h('span', {}, 'Finish all three sections for a result out of 180')), chev())); }
  let show = miss ? 'w' : 'a';
  const rl = h('div'), tabs = h('div');
  const drawRL = () => { tabs.innerHTML = ''; tabs.append(seg([['w', 'Mistakes ' + miss], ['r', 'Right ' + sc.right], ['a', 'All ' + sc.n]], show, v => { show = v; drawRL(); })); rl.innerHTML = ''; rl.append(reviewList(m, ans, show)); };
  const jump = q => { const ok = ans[q.k] === q.a; if (show !== 'a' && (show === 'r') !== ok) { show = ok ? 'r' : 'w'; drawRL(); } const c = rl.querySelector('#rv' + q.k); if (c) c.scrollIntoView({ block: 'start' }); };
  root.append(h('h2', {}, 'Question by question'), tabs, rl);
  drawRL();
  return root;
});

/* ---------- exam day: a whole paper in one sitting, in the order and with the breaks of the real thing ----------
   The NAT-TEST puts listening second. Its times come from the official December 2026 timetable (5Q and 4Q start with reception at 9:00 and 13:00);
   on papers shorter than the real exam the sections are shorter too, but the order and the breaks stay. */
const TWOSIT = LVN <= 2;      // N2 and N1: vocabulary, grammar and reading are one sitting, then listening
const DAY = TWOSIT ? { jlpt: { order: [1, 2, 3], gaps: [0, 20] }, nat: { order: [1, 2, 3], gaps: [0, 15] } } : { jlpt: { order: [1, 2, 3], gaps: [10, 15] }, nat: { order: [1, 3, 2], gaps: [15, 20] } };
const dayOf = f => DAY[f === 'nat' ? 'nat' : 'jlpt'];
function daySteps(full, P, after) { const o = dayOf(full).order, i = o.indexOf(after); return i >= 0 && i < 2 ? { next: o[i + 1], gap: dayOf(full).gaps[i] } : null; }
function timetable(kind, curSec) {
  const D = dayOf(kind), rows = []; let t = (kind === 'nat' && LVN !== 3 && LVN !== 5 ? 14 : 10) * 60;      // 1Q, 2Q and 4Q sit in the afternoon
  const at = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
  D.order.forEach((s, i) => { rows.push(['x', at(t), SECSHORT[s], SEC[s][2] + ' min', s]); t += SEC[s][2]; if (i < 2 && D.gaps[i]) { rows.push(['', at(t), 'Break', D.gaps[i] + ' min']); t += D.gaps[i]; } });
  rows.push(['', at(t), 'Pencils down', '']);
  return h('div', { class: 'tt' }, rows.map(r => h('div', { class: r[0] + (r[4] && r[4] === curSec ? ' cur' : '') }, h('span', { class: 'num' }, r[1]), h('span', {}, r[2]), h('span', { class: 'num' }, r[3]))));
}
view('examday', 'mocks', p => {
  const kind = p.k || (/^nat/.test(S.set.exam) ? 'nat' : 'jlpt'), root = h('div', { class: 'stack' });
  const fresh = PAPERS.map((x, i) => i + 1).filter(P => ![1, 2, 3].some(s => mockDone(P, s))), P = +p.p || fresh[0] || 1, mins = sum([1, 2, 3], s => SEC[s][2]);
  root.append(head('Exam day', 'A whole paper in one sitting, with real breaks and no scores until the end.'), seg([['jlpt', 'JLPT'], ['nat', 'NAT-TEST']], kind, k => swap('examday', { k, p: p.p })), timetable(kind),
    h('p', { style: 'margin:0' }, TWOSIT ? 'Vocabulary, grammar and reading run together with no break. Watch the clock: reading carries the most marks.' : kind === 'nat' ? 'The NAT-TEST puts listening second, before grammar and reading. Practise that switch.' : 'The JLPT puts listening last, when you are most tired. Keep some focus for it.'),
    h('p', { class: 'small mute', style: 'margin:0' }, 'Paper ' + P + ', ' + mins + ' minutes of exam time.' + (kind === 'nat' ? ' Order and breaks follow the official December 2026 timetable.' : ' Start times and breaks differ from one test centre to another.')),
    h('button', { class: 'btn pink block', type: 'button', onclick: () => { [1, 2, 3].forEach(s => { delete S.drafts[P + '-' + s]; }); save(); go('exam', { p: P, s: 1, mode: 'exam', full: kind, fresh: 1 }); } }, 'Start paper ' + P), h('div', { class: 'list' }, row('当', 'Exam-day script', 'What to pack and how to pace yourself', () => go('script'))));
  return root;
});
view('recess', 'mocks', p => {
  const nx = daySteps(p.full, +p.p, +p.after), root = h('div', { class: 'result' });
  if (!nx) { later(0, () => swap('dayresult', { p: p.p }), root); return root; }
  if (!nx.gap) { later(0, () => swap('exam', { p: p.p, s: nx.next, mode: 'exam', full: p.full, fresh: 1 }), root); return root; }
  const end = Date.now() + nx.gap * 60e3, clock = h('div', { class: 'score' }, mmss(nx.gap * 60)), start = () => swap('exam', { p: p.p, s: nx.next, mode: 'exam', full: p.full, fresh: 1 });
  head('Break');
  root.append(h('h2', {}, 'きゅうけい'), clock, h('p', { style: 'margin:0' }, 'Next: ' + SECSHORT[nx.next].toLowerCase() + ', ' + SEC[nx.next][2] + ' minutes.'), timetable(p.full, nx.next), h('p', { class: 'mute', style: 'margin:0' }, 'Stand up, drink some water, look at something far away.'), h('button', { class: 'btn pink block', type: 'button', onclick: start }, 'Start the next section now'));
  every(1000, () => { const left = (end - Date.now()) / 1000; clock.textContent = mmss(left); if (left <= 0) start(); }, root);
  return root;
}, FOCUS);
view('dayresult', 'mocks', p => {
  const P = +p.p, root = h('div', { class: 'stack' }), pr = paperResult(P);
  root.append(head('Exam day result'));
  if (!pr) { root.append(h('div', { class: 'empty' }, 'Finish all three sections to see the result.')); return root; }
  root.append(paperTotal(P, true), h('div', { class: 'list' }, [1, 2, 3].map(s => { const r = S.mocks[P][s]; return row(null, SECSHORT[s], scoreOf(model(P, s), ansOf(P, s, r.a)).right + ' of ' + model(P, s).flat.length + ' right. See every question', () => go('result', { p: P, s, t: r.t })); })), h('div', { class: 'row' }, pdfBtn(latestThree(P), 'Save the full report as PDF')), h('button', { class: 'btn pink block', type: 'button', onclick: () => tab('home') }, 'Back to Today'));
  if (pr.pass) { later(400, () => { celebrate(); SFX.win(); }, root); if (loveOn() && !S.lv.pp[P]) paperPassPop(P); }
  return root;
});

/* ---------- papers, paper detail, history, drills ---------- */
function secStatus(P, s) {
  const r = S.mocks[P] && S.mocks[P][s], d = S.drafts[P + '-' + s];
  if (d) return h('span', { class: 'pill gold' }, 'In progress');
  if (!r) return h('span', { class: 'pill' }, SEC[s][2] + ' min');
  const sc = scoreOf(model(P, s), ansOf(P, s, r.a));
  return h('span', { class: 'pill ' + (r.pct >= 0.6 ? 'good' : r.pct >= 0.45 ? 'warn' : 'bad') }, sc.right + ' of ' + sc.n);
}
view('paper', 'mocks', p => {
  const P = +p.p, root = h('div', { class: 'stack' }), mins = sum([1, 2, 3], s => SEC[s][2]);
  root.append(head('Paper ' + P, PACK && REAL_TOTAL - mins > 15 ? 'A shorter ' + LVNAME + ' paper: ' + mins + ' minutes, where the real exam takes ' + REAL_TOTAL + '.' : ''));
  kid(root, paperTotal(P));
  root.append(answerToggle(() => swap('paper', { p: P })));
  [1, 2, 3].forEach(s => {
    const m = model(P, s), r = S.mocks[P] && S.mocks[P][s], dr = S.drafts[P + '-' + s];
    root.append(h('div', { class: 'card stack', style: 'gap:10px' }, h('div', { class: 'sechead' }, h('h2', {}, SECSHORT[s]), secStatus(P, s)), h('div', { class: 'small mute' }, m.flat.length + ' questions, ' + SEC[s][2] + ' minutes' + (r && r.n > 1 ? '. Taken ' + r.n + ' times' : '')),
      h('div', { class: 'row' }, h('button', { class: 'btn primary small', type: 'button', onclick: () => go('exam', { p: P, s }) }, dr ? 'Resume' : r ? 'Take it again' : 'Start'),
        r ? h('button', { class: 'btn small', type: 'button', onclick: () => go('result', { p: P, s }) }, 'Report') : '')));
  });
  const three = latestThree(P); if (three) root.append(h('div', { class: 'row' }, pdfBtn(three, 'Save the full report as PDF')));
  root.append(h('button', { class: 'btn block', type: 'button', onclick: () => go('examday', { p: P }) }, 'Take it all as an exam day'));
  return root;
});
const DRILL_TYPES = ['kanji', 'hyoki', 'goi', 'bunmyaku', 'iikae', 'yoho', 'bunpo', 'kumitate', 'bunsho'];
/* which question types this level's papers contain (N5 has all the classic ones; generated levels leave a few out) */
const HAS = {};
function hasType(t) { if (!TYPES[t]) return false; if (!(t in HAS)) { let n = 0; for (let P = 1; P <= Math.min(2, PAPERS.length) && !n; P++) n = model(P, TYPES[t][0]).flat.filter(q => q.type === t).length; HAS[t] = n > 0; } return HAS[t]; }
const LISTEN_TYPES = () => ['kadai', 'point', 'gaiyou', 'hatsuwa', 'sokuji'].filter(hasType);
const READ_TYPES = () => ['tanbun', 'chubun', 'joho'].filter(hasType);
function openDrill(t) { if (DRILL_TYPES.indexOf(t) >= 0) go('drill', { type: t }); else if (TYPES[t][0] === 3) go('listenset', { type: t }); else go('readset', { type: t }); }
function poolOf(type) {
  const sec = TYPES[type][0], fresh = [], old = [];
  for (let P = PAPERS.length; P >= 1; P--) model(P, sec).flat.forEach(q => { if (q.type === type) (seenGet(type, P, q.ti) ? old : fresh).push({ P, sec, q }); });
  return { fresh, old };
}
function pickFrom(type, n) { const pl = poolOf(type); return pl.fresh.slice(0, n).concat(shuffle(pl.old)).slice(0, n); }
function labFinish(items, res) { items.forEach(x => { const t = S.ts[x.q.type] || (S.ts[x.q.type] = [0, 0]); seenSet(x.q.type, x.P, x.q.ti); }); save(); }
function labQuiz(items, kind, task) {
  const qs = items.map(x => qMock(x.P, x.sec, x.q.k)).filter(Boolean);
  return Quiz(qs, { waitRight: true, onAnswer: (Q, ok) => { const t = Q.k.split(':'), q = model(+t[1], +t[2]).flat[+t[3]], s = S.ts[q.type] || (S.ts[q.type] = [0, 0]); s[1]++; if (ok) s[0]++; seenSet(q.type, +t[1], q.ti); },
    onFinish: res => { const d = dayRec(); if (kind === 'listen') d.lis = (d.lis || 0) + 1; else if (kind === 'read') d.rd = (d.rd || 0) + 1; save(); gainXP(5); if (res.pct >= 60) loveToast(pick(PEP.lab)); checkSession();
      return [res.wrong.length ? h('button', { class: 'btn', type: 'button', onclick: ev => { ev.currentTarget.disabled = true; res.wrong.forEach(Q => { if (!S.srs[Q.k]) S.srs[Q.k] = [0, dayNo(today()), 0, 1]; }); save(); toast('Added to your review deck'); } }, 'Add misses to review') : null,
        h('button', { class: task ? 'btn' : 'btn pink', type: 'button', onclick: () => render() }, 'Another set')].concat(task ? nextTaskButtons() : []); } });
}
view('drill', 'mocks', p => {
  const t = hasType(p.type) && DRILL_TYPES.indexOf(p.type) >= 0 ? p.type : DRILL_TYPES.find(hasType), root = h('div', { class: 'stack' });
  root.append(head(TYPES[t][1]), h('p', { class: 'small mute', style: 'margin:0' }, INSTR[t][1]), labQuiz(pickFrom(t, 10), 'drill'));
  return root;
}, FOCUS);
view('mocks', 'mocks', p => {
  const v = p.v || 'papers', root = h('div', { class: 'stack', style: 'gap:20px' }), nq = mockQueue().next(), done = PAPERS.map((x, i) => i + 1).filter(P => paperResult(P)).length;
  $('#bar-title').textContent = 'Exam';
  root.append(seg([['papers', PAPERS.length + ' papers'], ['drills', 'By question type'], ['history', 'History']], v, k => swap('mocks', { v: k })));
  if (v === 'papers') {
    root.append(answerToggle(() => swap('mocks', { v })));
    root.append(h('div', { class: 'list' }, h('button', { class: 'li next', type: 'button', onclick: () => go('exam', { p: nq.p, s: nq.s }) }, markEl('試'), h('span', { class: 'body' }, h('b', {}, 'Paper ' + nq.p + ', ' + SECSHORT[nq.s].toLowerCase()), h('span', {}, 'Next section, ' + SEC[nq.s][2] + ' minutes')), chev()),
      row('当', 'Exam day', 'All three sections with real breaks. Scores only at the very end', () => go('examday'))));
    root.append(h('div', { class: 'papers' }, PAPERS.map((x, i) => { const P = i + 1, pr = paperResult(P), r = S.mocks[P] || {}; const n = [1, 2, 3].filter(s => r[s]).length;
      return h('button', { class: 'paper', type: 'button', 'aria-label': 'Paper ' + P, onclick: () => go('paper', { p: P }) }, h('span', { class: 'pn' }, String(P)),
        h('span', { class: 'sec3' }, [1, 2, 3].map(s => h('i', { class: r[s] ? 'on' : '' }))), h('span', { class: 'ps' }, pr ? Math.round(pr.tot) + ' pts' : n ? n + ' of 3' : ' '), pr && pr.pass ? h('span', { class: 'mini-stamp' }, h('span', { class: 'sumi' }, '合')) : null); })));
    root.append(h('p', { class: 'small mute', style: 'margin:0' }, done ? plural(done, 'paper') + ' finished. Each bubble is a section you have taken.' : 'Each bubble is a section: vocabulary, grammar and reading, listening.'));
  } else if (v === 'drills') {
    [1, 2, 3].forEach(s => root.append(h('div', { class: 'card' }, h('h2', {}, SECSHORT[s]), h('div', { class: 'list' }, Object.keys(TYPES).filter(t => TYPES[t][0] === s && hasType(t)).map(t => { const a = S.ts[t], pl = poolOf(t), acc = a && a[1] ? a[0] / a[1] : null;
      return row(TYPES[t][3], TYPES[t][1], pl.fresh.length + ' new of ' + (pl.fresh.length + pl.old.length) + ' questions', () => openDrill(t), acc != null ? h('span', { class: 'pill ' + (acc >= 0.7 ? 'good' : acc >= 0.5 ? 'warn' : 'bad') }, Math.round(acc * 100) + '%') : undefined); })))));
  } else {
    const hs = S.hist.slice().sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : (b.t || 0) - (a.t || 0)));
    if (!hs.length) root.append(h('div', { class: 'empty' }, 'No attempts yet. Every section you finish is kept here with all your answers.'));
    else root.append(h('p', { class: 'small mute', style: 'margin:0' }, 'Every attempt with all your answers. Tap one for its report.'), h('div', { class: 'list' }, hs.slice(0, 150).map(x => { const kept = x.a != null && !x.o;
      return row(null, 'Paper ' + x.p + ', ' + SECSHORT[x.s].toLowerCase(), fmtDate(x.d) + (x.o ? ', older set of papers' : (x.el ? ', ' + mmss(x.el) : '') + (x.f ? ', exam day' : x.m === 'practice' ? ', answers shown as you went' : '')), kept ? () => go('result', { p: x.p, s: x.s, t: x.t }) : null, h('span', { class: 'num' }, kept ? x.r + ' of ' + x.n : Math.round(x.sc / x.mx * 100) + '%')); })));
  }
  return root;
});

/* ---------- listening and reading labs ---------- */
view('listen', 'learn', () => {
  const root = h('div', { class: 'stack' });
  root.append(head('Listening', 'Exam questions, read aloud by your device’s Japanese voice. New ones come first.'));
  const vh = voiceHelp(); if (vh) root.append(vh);
  root.append(h('button', { class: 'btn pink block', type: 'button', onclick: () => go('listenset', { type: 'mix' }) }, 'Start a mixed set'));
  root.append(h('div', { class: 'list' }, LISTEN_TYPES().map(t => { const pl = poolOf(t), a = S.ts[t]; return row(TYPES[t][3], TYPES[t][1], INSTR[t][1] + ' ' + pl.fresh.length + ' new.', () => go('listenset', { type: t }), a && a[1] ? h('span', { class: 'pill' }, Math.round(a[0] / a[1] * 100) + '%') : undefined); })));
  root.append(h('div', { class: 'card stack' }, h('h2', {}, 'Playback'), h('div', { class: 'row' }, h('label', { for: 'lab-rate' }, 'Speed'), h('input', { type: 'range', id: 'lab-rate', min: '0.6', max: '1.2', step: '0.05', value: String(S.set.rate), oninput: e => { S.set.rate = +e.target.value; save(); } })),
    h('label', { class: 'toggle' }, h('input', { type: 'checkbox', id: 'lab-show', checked: S.set.showOpts, onchange: e => { S.set.showOpts = e.target.checked; save(); } }), 'Print the spoken options (easier)')));
  root.append(h('div', { class: 'card' }, h('h2', {}, 'Tactics'), h('ul', { style: 'margin:8px 0 0;padding-left:20px' }, levelSections()[2][1].map(t => h('li', {}, t)))));
  return root;
});
view('listenset', 'learn', p => {
  const t = p.type || 'mix', root = h('div', { class: 'stack' });
  const items = t === 'mix' ? (LISTEN_TYPES().length > 2 ? LISTEN_TYPES().map(x => pickFrom(x, 1)[0]) : LISTEN_TYPES().reduce((a, x) => a.concat(pickFrom(x, 2)), [])).filter(Boolean) : pickFrom(t, 5);
  root.append(head(t === 'mix' ? 'Listening drill' : TYPES[t][1]));
  const vh = voiceHelp(); if (vh) root.append(vh);
  root.append(labQuiz(items, 'listen', p.task));
  return root;
}, FOCUS);
view('read', 'learn', () => {
  const root = h('div', { class: 'stack' });
  root.append(head('Reading', 'Read the question first, then hunt for the line that answers it.'));
  root.append(h('div', { class: 'list' }, [['tanbun', 'Short notes and emails, about 4 minutes'], ['chubun', 'A longer passage, about 6 minutes'], ['joho', 'A notice or timetable, about 3 minutes']].filter(x => hasType(x[0])).map(x => row(TYPES[x[0]][3], TYPES[x[0]][1], x[1] + '. ' + poolOf(x[0]).fresh.length + ' new', () => go('readset', { type: x[0] })))));
  root.append(h('div', { class: 'card' }, h('h2', {}, 'Tactics'), h('ul', { style: 'margin:8px 0 0;padding-left:20px' }, levelSections()[1][1].map(t => h('li', {}, t)))));
  return root;
});
view('readset', 'learn', p => {
  const t = hasType(p.type || 'tanbun') ? (p.type || 'tanbun') : READ_TYPES()[0], root = h('div', { class: 'stack' }), pl = poolOf(t);
  const first = pl.fresh[0] || pick(pl.old);
  if (!first) return root;
  const items = (pl.fresh.length ? pl.fresh : pl.old).filter(x => x.P === first.P && (t !== 'chubun' || x.q.g === first.q.g)), target = { tanbun: 240, chubun: 360, joho: 180 }[t], clock = h('span', { class: 'clock num' }, '0:00');
  let el = 0;
  root.append(head(TYPES[t][1]), h('div', { class: 'exambar' }, h('span', { class: 'grow small mute' }, 'Aim for ' + mmss(target)), clock), labQuiz(items, 'read', p.task));
  every(1000, () => { el++; clock.textContent = mmss(el); clock.classList.toggle('low', el > target); }, root);
  return root;
}, FOCUS);
