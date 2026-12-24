/* ===== 32 · Learn: the hub, lessons, kana, kanji, words, grammar, labs, cheat sheets, writing, review ===== */
function modProgress(kind, filter) { const ls = LESSONS.filter(l => l.kind === kind && (!filter || filter(l))); return [ls.filter(l => lessonDone(l.id)).length, ls.length]; }
view('learn', 'learn', () => {
  const root = h('div', { class: 'stack', style: 'gap:24px' }), n5 = LV === 'n5', nl = nextLesson(), due = dueKeys().length;
  $('#bar-title').textContent = 'Learn';
  const tile = (gl, title, sub, to, pr) => h('button', { type: 'button', onclick: () => go(to) }, h('span', { class: 'gl fill', style: '--p:' + Math.round(pr[0] / Math.max(1, pr[1]) * 100) }, gl), h('span', { class: 'tx' }, h('b', {}, title), h('span', {}, sub)));
  const top = h('div', { class: 'list' });
  if (nl) top.append(h('button', { class: 'li next', type: 'button', onclick: () => go('lesson', { id: nl.id }) }, markEl(nl.mark), h('span', { class: 'body' }, h('b', {}, nl.title), h('span', {}, 'Next lesson, ' + nl.min + ' minutes')), chev()));
  if (due) top.append(row('復', 'Review ' + plural(due, 'card'), 'Due now, most at risk first', () => go('review')));
  root.append(top);
  root.append(h('div', { class: 'subj' },
    n5 ? tile('あ', 'Kana', 'Hiragana and katakana', 'kana', modProgress('kana')) : null,
    tile('漢', 'Kanji', KANJI.length.toLocaleString('en') + ' characters', 'kanji', modProgress('kanji')),
    tile('語', 'Words', VOCAB.all.length.toLocaleString('en') + ' words', 'vocab', modProgress('vocab')),
    tile('文', 'Grammar', GPTS.length + ' patterns', 'grammar', modProgress('grammar')),
    n5 ? null : tile('書', 'Writing', Object.keys(S.wr || {}).length + ' written', 'write', [0, 1])));
  root.append(h('div', { class: 'card' }, h('h2', {}, 'Practice'), h('div', { class: 'list' },
    row('聞', 'Listening', 'Exam questions read aloud', () => go('listen')),
    row('読', 'Reading', READ_TYPES().length > 2 ? 'Short texts, passages and notices' : 'Short texts and passages', () => go('read')),
    n5 ? row('書', 'Writing', 'Stroke order: trace it, then write it from memory', () => go('write')) : null,
    row('暗', 'Cheat sheets', 'Tables to learn by heart, with the red sheet', () => go('vault')),
    row('動', 'Verbs, adjectives', 'Every form of every ' + LVNAME + ' verb', () => go('verbs')),
    row('数', 'Numbers and dates', 'Prices, clock times, counters', () => go('numbers')),
    row('助', 'Particles', n5 ? 'は が を に で decide half the grammar marks' : 'The 16 basic particles, for reference', () => go('particles')),
    row('遊', 'Games', 'One-minute drills', () => go('arcade')),
    due ? null : row('復', 'Review deck', 'Nothing due right now', () => go('review')))));
  root.append(h('div', { class: 'card' }, h('h2', {}, 'All lessons'), h('div', { class: 'list' }, row('道', 'Every lesson in order', planStats().done + ' of ' + planOrder().length + ' done', () => go('lessons')))));
  return root;
});
view('lessons', 'learn', p => {
  const root = h('div', { class: 'stack' }), all = planOrder(), kinds = uniq(all.map(l => l.kind)), k = p.k || 'all';
  root.append(head('All lessons', 'In the order your plan teaches them.'), seg([['all', 'All']].concat(kinds.map(x => [x, KINDNAME[x]])), k, v => swap('lessons', { k: v })), h('div', { class: 'list' }, all.filter(l => k === 'all' || l.kind === k).map(lessonRow)));
  return root;
});

/* ---------- lesson: memorise → understand → test ---------- */
const DECK_NOTES = {
  verbs: 'The badge shows each verb’s group, which decides how it changes: group 1 (う-verbs), group 2 (る-verbs: drop る), group 3 (する, くる). The Verb lab shows every form.',
  iadj: 'い-adjectives end in い and change themselves: たかい → たかくない → たかかった. いい is the odd one: よくない, よかった.',
  naadj: 'な-adjectives take な before a noun (しずかな へや) and です / じゃ ありません at the end. きれい, きらい and ゆうめい look like い-adjectives but are な-adjectives.',
  katakana: 'Loanwords: sound out the katakana, then say it with an English accent. ー makes a long vowel: コーヒー = coffee.',
  question: 'Question words are tested head-on in listening. Know なに/なん, だれ, どこ, いつ, いくら, いくつ and どうして cold.',
  time: 'Learn these in sets: きのう / きょう / あした, せんしゅう / こんしゅう / らいしゅう. The cheat sheets have the full tables.',
  phrases: 'Set phrases are the whole of listening part 3 (what do you say?) and much of part 4 (quick reply). Say each one out loud.',
  adverbs: 'Some adverbs only go with negatives: あまり たべません (I don’t eat much), ぜんぜん わかりません (I don’t understand at all).',
  people: 'Family words have two sets: plain for your own family (はは), polite for someone else’s (おかあさん). See the Family cheat sheet.',
  places: 'Many place words end in や (shop): ほんや, はなや, パンや. Watch for えき, びょういん and ぎんこう in listening.',
  food: 'The listening test loves ordering food and drink: learn the counters つ and 杯 alongside these.'
};
function kcell(it) {
  const s = S.srs[it.s + ':' + it.k];
  return h('button', { class: 'kcell' + (s && s[0] >= 3 ? ' ok' : ''), type: 'button', title: it.h || it.r, onclick: () => { TTS.say(it.k); charSheet(it.k); } }, h('b', {}, it.k), h('span', {}, it.r));
}
/* one character up close: watch it being written, hear it, write it */
function charSheet(k) {
  const it = ITEMS['h:' + k] || ITEMS['k:' + k], kj = KANJI.find(x => x.k === k), one = Array.from(k);
  sheet(close => [h('div', { class: 'kjcard' }, h('div', { style: 'display:flex' }, one.map(c => { const g = GlyphCell(c, { nums: true, say: kj ? kj.ex[0].r : k }); if (one.length > 1) { g.style.width = '66px'; g.style.height = '66px'; } return g; })),
    kj ? h('div', { class: 'stack', style: 'gap:5px' }, h('h2', {}, kj.m), h('div', { class: 'rd' }, h('b', {}, 'On '), kj.on), h('div', { class: 'rd' }, h('b', {}, 'Kun '), kj.kun), h('div', { class: 'small mute' }, kj.hook))
      : h('div', { class: 'stack', style: 'gap:5px' }, h('h2', { style: 'font-size:30px' }, it.r), it.h ? h('div', {}, it.h) : null),
    kj ? h('div', { class: 'ex' }, kj.ex.map(e => h('div', { class: 'exl' }, sayBtn(e.r), h('b', {}, e.w), h('span', {}, e.r), h('span', { class: 'mute small' }, e.g)))) : null),
    h('div', { class: 'row' }, kj ? null : sayBtn(k), h('button', { class: 'btn primary grow', type: 'button', onclick: () => { close(); go('write', { c: k }); } }, ico('pen'), 'Practise writing it'), h('button', { class: 'btn', type: 'button', onclick: close }, 'Close'))]);
}
function kanaGrid(s, grp, onlyKeys) {
  const its = KANA_ALL[s].filter(x => x.grp === grp && (!onlyKeys || onlyKeys.indexOf(s + ':' + x.k) >= 0));
  if (grp === 'yo') return h('div', { class: 'kgrid', style: 'grid-template-columns:repeat(3,minmax(0,1fr));max-width:340px' }, its.map(kcell));
  if (grp === 'dak') return h('div', { class: 'kgrid' }, its.map(kcell));
  const grid = h('div', { class: 'kgrid' }), have = new Set(its.map(x => x.k));
  const blank = () => h('span', { class: 'kcell blank', 'aria-hidden': 'true' });
  KANA.ROWS.forEach(rw => {
    const chars = Array.from(s === 'h' ? rw : KANA.toKata(rw)), inRow = chars.filter(c => have.has(c));
    if (!inRow.length) return;
    const cell = c => have.has(c) ? kcell(ITEMS[s + ':' + c]) : blank();
    if (chars.length === 5) chars.forEach(c => grid.append(cell(c)));
    else if (chars.length === 3 && rw === 'やゆよ') { grid.append(cell(chars[0]), blank(), cell(chars[1]), blank(), cell(chars[2])); }
    else { grid.append(cell(chars[0]), blank(), blank(), blank(), cell(chars[1])); grid.append(cell(chars[2]), blank(), blank(), blank(), blank()); }
  });
  return grid;
}
const writeBtn = chars => h('button', { class: 'btn', type: 'button', style: 'justify-self:start', onclick: () => go('write', { c: chars.join('') }) }, ico('pen'), 'Write these by hand');
function underKana(L) {
  const its = L.items.map(k => ITEMS[k]), out = [];
  out.push(kanaGrid(L.s, its[0].grp, L.items), h('p', { class: 'small mute', style: 'margin:0' }, 'Tap a character to hear it and watch it being written.'), its[0].grp === 'yo' ? null : writeBtn(its.map(x => x.k)));
  if (L.s === 'k' && loveOn() && ED.nameCard) out.push(nameCard());
  const hooks = its.filter(x => x.h);
  if (hooks.length) out.push(h('div', { class: 'card stack' }, h('h2', {}, its[0].grp === 'base' ? 'Memory hooks' : 'How they are built'), h('div', { class: 'pairs' }, hooks.map(x => h('button', { class: 'pair', type: 'button', onclick: () => charSheet(x.k) }, h('span', { class: 'gl' }, x.k), h('span', { class: 'small' }, x.h))))));
  const conf = CONF[L.s].filter(p => its.some(x => x.k === p[0] || x.k === p[1]));
  if (conf.length) out.push(h('div', { class: 'card stack' }, h('h2', {}, 'Easy to mix up'), conf.map(p => h('div', { class: 'row', style: 'flex-wrap:nowrap' }, h('span', { class: 'mid-ja', style: 'white-space:nowrap' }, p[0] + ' ' + p[1]), h('span', { class: 'small grow' }, p[2])))));
  (L.rules || []).forEach(i => { const r = KANA.rules[i]; out.push(h('div', { class: 'note' }, h('b', {}, r[0] + '. '), r[1])); });
  return out;
}
function wordList(ws) {
  return h('div', { class: 'wl' }, ws.map(w => h('div', { class: 'wr' }, sayBtn(w.kana), h('div', { class: 'w' }, w.kanji || w.kana, w.kanji ? h('small', {}, w.kana) : null), h('div', { class: 'm' }, w.en, w.g ? h('span', { class: 'mute small' }, ' (group ' + w.g + ')') : null))));
}
function underVocab(L) {
  const ws = L.items.map(k => ITEMS[k]), ctx = h('div', { class: 'stack', style: 'gap:14px' }), box = h('div');
  let sheetOn = false, shown = 0;
  const draw = () => { box.innerHTML = ''; box.append(sheetOn ? RedSheet(ws.map(w => ({ a: w.kanji || w.kana, b: (w.kanji ? w.kana + ' ' : '') + w.en, say: w.kana }))) : wordList(ws)); };
  draw();
  shuffle(ws).forEach(w => { if (shown >= 6) return; const c = contextFor(w); if (c) { ctx.append(h('div', { class: 'ctx', html: c })); shown++; } });
  return [DECK_NOTES[L.deck] ? h('div', { class: 'note' }, DECK_NOTES[L.deck]) : null,
    h('div', { class: 'card stack' }, h('div', { class: 'sechead' }, h('h2', {}, 'The words'), h('button', { class: 'linkish', type: 'button', onclick: e => { sheetOn = !sheetOn; e.currentTarget.textContent = sheetOn ? 'Plain list' : 'Use the red sheet'; draw(); } }, 'Use the red sheet')), box),
    shown ? h('div', { class: 'card stack' }, h('h2', {}, PACK ? 'In real sentences' : 'Seen in your mock papers'), ctx) : null];
}
function kanjiBlock(k) {
  return h('div', { class: 'card kjcard' }, GlyphCell(k.k, { say: k.ex[0].r }),
    h('div', { class: 'stack', style: 'gap:5px' }, h('h2', {}, k.m), h('div', { class: 'rd' }, h('b', {}, 'On '), k.on), h('div', { class: 'rd' }, h('b', {}, 'Kun '), k.kun), h('div', { class: 'small mute' }, k.hook)),
    h('div', { class: 'ex' }, k.ex.map(e => h('div', { class: 'exl' }, sayBtn(e.r), h('b', {}, e.w), h('span', {}, e.r), h('span', { class: 'mute small' }, e.g)))));
}
function underKanji(L) {
  return [h('p', { style: 'margin:0' }, 'On-readings (in katakana) are used in compounds: 学校 がっこう. Kun-readings (in hiragana) are used when the kanji stands alone or has kana after it: 大きい おおきい.'), writeBtn(L.items.map(k => ITEMS[k].k)), L.items.map(k => kanjiBlock(ITEMS[k]))];
}
function gptBlock(g) {
  return h('div', { class: 'gpt' }, h('div', { class: 'gt' }, h('span', { class: 'mk' }, g.t)), h('div', { class: 'mean' }, g.m), h('div', { class: 'pat' }, g.p), g.ex.map(e => h('div', { class: 'gex' }, sayBtn(e[0]), h('div', {}, h('div', { class: 'jp', html: jx(e[0]) }), h('div', { class: 'en' }, e[1])))), g.n ? h('div', { class: 'tip' }, g.n) : null);
}
const vaultRows = set => set.rows.map(r => ({ a: r[0], b: r[1], say: jpPart(r[1]) || jpPart(r[0]) }));
const vaultTable = set => RedSheet(vaultRows(set));
function numExplorer() {
  const out = h('div', { class: 'out' }), inp = h('input', { class: 'field', id: 'num-in', type: 'number', min: '0', max: '99999', value: '3600', inputmode: 'numeric', 'aria-label': 'Number' });
  const upd = () => { const n = Math.floor(+inp.value); out.textContent = n >= 0 && n <= 99999 && inp.value !== '' ? CORE.num(n) : 'Type 0 to 99,999'; };
  inp.addEventListener('input', upd); upd();
  return h('div', { class: 'card explore' }, h('h3', {}, 'Try any number'), h('div', { class: 'row' }, inp, h('button', { class: 'btn small', type: 'button', onclick: () => TTS.say(out.textContent) }, ico('speak'), 'Hear it')), out);
}
function timeExplorer() {
  const hs = h('select', { class: 'sel', id: 'time-h', 'aria-label': 'Hour' }, Array.from({ length: 12 }, (x, i) => h('option', { value: i + 1 }, (i + 1) + ' o’clock')));
  const ms = h('select', { class: 'sel', id: 'time-m', 'aria-label': 'Minutes' }, Array.from({ length: 60 }, (x, i) => h('option', { value: i }, ':' + String(i).padStart(2, '0'))));
  hs.value = '4'; ms.value = '30';
  const out = h('div', { class: 'out' }), upd = () => { out.textContent = timeStr(+hs.value, +ms.value); };
  hs.onchange = upd; ms.onchange = upd; upd();
  return h('div', { class: 'card explore' }, h('h3', {}, 'Try any time'), h('div', { class: 'row' }, hs, ms, h('button', { class: 'btn small', type: 'button', onclick: () => TTS.say(out.textContent) }, ico('speak'), 'Hear it')), out);
}
function dateGrid() {
  const g = h('div', { class: 'kjgrid', style: 'grid-template-columns:repeat(auto-fill,minmax(96px,1fr))' });
  for (let d = 1; d <= 31; d++) { const irr = d <= 10 || d === 14 || d === 20 || d === 24; g.append(h('button', { class: 'kcell', type: 'button', onclick: () => TTS.say(CORE.DAYS[d]) }, h('b', { style: 'font-size:17px' }, d + '日'), h('span', { class: irr ? 'irr' : '' }, CORE.DAYS[d]))); }
  return g;
}
function counterCards() {
  return h('div', { class: 'grid two' }, CORE.COUNTERS.map(c => h('div', { class: 'card stack', style: 'gap:6px' }, h('div', { class: 'row' }, h('span', { class: 'mid-ja' }, c.c), h('span', { class: 'small mute grow' }, c.use)),
    h('div', { class: 'small', style: 'line-height:1.9' }, c.r.map((r, i) => h('span', { style: 'margin-right:10px;white-space:nowrap' }, h('span', { class: 'mute' }, (i + 1) + ' '), h('span', { class: r.indexOf('*') >= 0 ? 'irr' : '' }, r.replace('*', ''))))))));
}
function verbExplorer() {
  const sel = h('select', { class: 'sel', id: 'verb-sel', 'aria-label': 'Verb' }, VERBS.map((v, i) => h('option', { value: i }, v.kana + (v.kanji ? '（' + v.kanji + '）' : '') + ' ' + v.en)));
  const tbl = h('table', { class: 't formtab' });
  const upd = () => { const v = VERBS[+sel.value]; tbl.innerHTML = ''; tbl.append(h('tr', {}, h('td', {}, 'group'), h('td', {}, String(v.g))));
    CORE.FORMS.forEach(f => { const s = CORE.conj(v.kana, v.g, f[0]); tbl.append(h('tr', {}, h('td', {}, f[1]), h('td', {}, s, ' ', sayBtn(s)))); }); };
  sel.onchange = upd; upd();
  return h('div', { class: 'card explore' }, h('h3', {}, 'Verb lab: pick any ' + LVNAME + ' verb'), sel, h('div', { class: 'table-wrap' }, tbl));
}
function adjExplorer() {
  const all = IADJ.map(a => [a, 'i']).concat(NADJ.map(a => [a, 'na']));
  const sel = h('select', { class: 'sel', id: 'adj-sel', 'aria-label': 'Adjective' }, all.map((x, i) => h('option', { value: i }, x[0].kana + ' ' + x[0].en + ' (' + (x[1] === 'i' ? 'い' : 'な') + ')')));
  const tbl = h('table', { class: 't formtab' });
  const upd = () => { const x = all[+sel.value]; tbl.innerHTML = ''; ['now', 'neg', 'past', 'pastneg', 'te', 'adv'].forEach(f => { const s = CORE.adj(x[0].kana, x[1], f); tbl.append(h('tr', {}, h('td', {}, AFN[f]), h('td', {}, s, ' ', sayBtn(s)))); });
    tbl.append(h('tr', {}, h('td', {}, 'before a noun'), h('td', {}, x[1] === 'i' ? x[0].kana + ' + N' : x[0].kana + 'な + N'))); };
  sel.onchange = upd; upd();
  return h('div', { class: 'card explore' }, h('h3', {}, 'Adjective lab'), sel, h('div', { class: 'table-wrap' }, tbl));
}
function particleTable() {
  return h('div', { class: 'card stack' }, h('h3', {}, 'The 16 N5 particles'), h('div', {}, CORE.PARTICLES.map(p => h('div', { class: 'prow' }, h('div', { class: 'pk' }, h('b', {}, p[0]), h('span', {}, p[1])),
    h('div', { style: 'min-width:0' }, h('div', { class: 'small' }, p[2]), p[3].split('/').map(x => x.trim()).filter(Boolean).map(x => h('div', { class: 'gex' }, h('div', { class: 'jp grow' }, x), sayBtn(x))))))));
}
function underCore(L) {
  const sets = (L.sets || []).map(id => h('div', { class: 'card stack' }, h('h3', {}, VSET[id].title), h('p', { class: 'small mute', style: 'margin:0' }, VSET[id].why), vaultTable(VSET[id])));
  switch (L.id) {
    case 'c-part': return [h('div', { class: 'note' }, 'Read the words right before and after the blank. Place where something happens → で. Place where something is, time, destination → に. Thing acted on → を.'), particleTable()];
    case 'c-num': return [h('div', { class: 'note' }, 'Big numbers are built left to right: 3,600 = さんぜん + ろっぴゃく. Only 300, 600, 800, 3,000 and 8,000 change their sound. 10,000 is one unit: いちまん.'), numExplorer(), sets];
    case 'c-time': return [h('div', { class: 'note' }, 'Hours: watch 4 よじ, 7 しちじ, 9 くじ. Minutes switch between ふん and ぷん: 1, 3, 4, 6, 8, 10 take ぷん. Half past is はん.'), timeExplorer(), sets];
    case 'c-dates': return [h('div', { class: 'note' }, 'Days 1 to 10, 14, 20 and 24 are irregular (highlighted). Every other day is number + にち. Weekdays are the elements: 月 moon, 火 fire, 水 water, 木 tree, 金 gold, 土 earth, 日 sun.'), h('div', { class: 'card stack' }, h('h3', {}, 'Tap a date to hear it'), dateGrid()), sets];
    case 'c-count': return [h('div', { class: 'note' }, 'Counters attach to the number. The sound changes (highlighted) follow a pattern: 1, 6, 8 and 10 double up with っ; with ほん/ひき/はい, 3 turns soft: さんぼん, さんびき, さんばい.'), counterCards()];
    case 'c-verbs1': case 'c-verbs2': return [h('div', { class: 'note' }, L.id === 'c-verbs1' ? 'Find the group first, then the form follows. Group 1 swaps the final u-sound for an i-sound before ます (かう → かいます). Group 2 just drops る. する → します, くる → きます.' : 'Group 2 verbs drop る and add て. Group 1 verbs follow the song in the table: う・つ・る → って, む・ぶ・ぬ → んで, く → いて, ぐ → いで, す → して. た-form is the て-form with た/だ. The one exception: いく → いって.'), verbExplorer(), sets];
    case 'c-adj': return [h('div', { class: 'note' }, 'い-adjectives change their い: たかい → たかくない → たかかった. な-adjectives never change; the ending after them does: しずかです → しずかじゃ ありません → しずかでした.'), adjExplorer(), sets];
    default: return sets;
  }
}
function understandFor(L) {
  if (L.kind === 'kana') return underKana(L);
  if (L.kind === 'vocab') return underVocab(L);
  if (L.kind === 'kanji') return underKanji(L);
  if (L.kind === 'grammar') return L.items.map(k => gptBlock(ITEMS[k]));
  return underCore(L);
}
function cardFor(k) {
  const it = ITEM(k);
  if (!it) return null;
  const big = t => h('div', { class: 'big' }, t), mid = (t, st) => h('div', { class: 'mid', style: st || null }, t), sub = (t, st) => h('div', { class: 'sub', style: st || null }, t);
  const written = c => { const g = Glyph(c, { anim: true, ghost: true }); g.setAttribute('width', 108); g.setAttribute('height', 108); return g; };
  switch (it.kind) {
    case 'kana': return { key: k, cls: 'kana', front: h('div', { class: 'big', style: it.k.length > 1 ? 'font-size:min(33vw,140px)' : null }, it.k), back: () => [it.k.length > 1 ? null : written(it.k), mid(it.r, 'font:800 46px/1.2 var(--f-ui)'), it.h ? sub(it.h) : null], say: it.k };
    case 'vocab': return { key: k, front: [mid(it.kanji || it.kana, (it.kanji || it.kana).length > 6 ? 'font-size:32px' : null), it.kanji ? sub(it.kana) : null], back: [mid(it.en, 'font:800 26px/1.3 var(--f-ui)'), sub((it.kanji ? it.kanji + ' ' : '') + it.kana + (it.g ? ', group ' + it.g + ' verb' : '')), PACK && it.x ? h('div', { class: 'ctx', style: 'margin-top:14px;font-size:16px', html: contextFor(it) }) : null], say: it.kana };
    case 'kanji': return { key: k, cls: 'kanji', front: big(it.k), back: () => [written(it.k), mid(it.m, 'font:800 25px/1.3 var(--f-ui)'), sub('On ' + it.on + '  Kun ' + it.kun), sub(it.ex.slice(0, 2).map(e => e.w + ' ' + e.r).join('　'))], say: it.ex[0].r };
    case 'grammar': return { key: k, front: [h('div', { style: 'font-size:25px;font-weight:800;line-height:1.35' }, it.t), h('div', { class: 'sub', style: 'font-size:18px;margin-top:14px;color:var(--ink)', html: jxPlain(it.ex[0][0]) })], back: [h('div', { style: 'font-size:20px;font-weight:700;line-height:1.4' }, firstSentence(it.m)), sub(it.ex[0][1], 'margin-top:10px'), it.n ? sub(it.n, 'font-size:14px;margin-top:10px') : null], say: it.ex[0][0] };
    case 'vault': return { key: k, front: mid(it.f, 'font-size:' + (it.f.length > 12 ? 21 : 34) + 'px'), back: [mid(it.b, 'font-size:' + (it.b.length > 14 ? 19 : 28) + 'px'), sub(it.set.title, 'font-size:14px')], say: jpPart(it.b) || jpPart(it.f) };
    case 'part': return { key: k, front: big(it.p), back: [mid(it.use, 'font:700 19px/1.45 var(--f-ui)'), sub(it.ex)], say: it.ex.split('/')[0] };
    case 'freq': return freqCard(k);
    case 'count': return { key: k, front: [it.c.length > 1 ? mid(it.c) : big(it.c), sub(it.use)], back: h('div', { class: 'small', style: 'line-height:2;columns:2;text-align:left' }, it.r.map((r, i) => h('div', {}, (i + 1) + '  ', h('span', { class: r.indexOf('*') >= 0 ? 'irr' : '' }, r.replace('*', ''))))), say: it.r.slice(0, 5).map(r => r.replace('*', '')).join('、') };
  }
  return null;
}
view('lesson', 'learn', p => {
  const L = LMAP[p.id];
  if (!L) return h('div', { class: 'stack' }, head('Lesson not found'));
  const rec = () => S.les[L.id] || (S.les[L.id] = {});
  const root = h('div', { class: 'stack' }), steps = h('div', { class: 'steps', role: 'tablist' }), body = h('div', { class: 'stack' });
  root.append(head(L.title), steps, body);
  const names = [['覚える', 'Memorise'], ['わかる', 'Understand'], ['テスト', 'Test']];
  let step = p.step || (lessonDone(L.id) ? 2 : rec().m ? (rec().u ? 3 : 2) : 1);
  function drawSteps() {
    steps.innerHTML = '';
    names.forEach((nm, i) => { const n = i + 1, r = S.les[L.id] || {}, done = n === 1 ? r.m : n === 2 ? r.u : lessonDone(L.id);
      steps.append(h('button', { role: 'tab', type: 'button', class: done ? 'ok' : '', 'aria-selected': String(n === step), onclick: () => show(n) }, h('b', {}, nm[1]), h('span', {}, nm[0]))); });
  }
  function show(n) {
    step = n; TTS.stop(); drawSteps(); body.innerHTML = '';
    if (n === 1) body.append(Cards(L.items.map(cardFor).filter(Boolean), () => { show(2); window.scrollTo(0, 0); }, 'Next: understand', () => { const r = rec(); if (!r.m) { r.m = 1; gainXP(10); } save(); drawSteps(); }));
    else if (n === 2) { kid(body, understandFor(L)); body.append(h('button', { class: 'btn pink block', type: 'button', onclick: () => { const r = rec(); if (!r.u) { r.u = 1; gainXP(5); } save(); show(3); window.scrollTo(0, 0); } }, 'Got it. Test me')); }
    else body.append(Quiz(testQs(L), { pass: 80, loop: true,
      passText: res => res.pct >= 80 ? (loveOn() ? tpl(pick(PEP.pass)) : 'Lesson passed. Its cards are in your review deck.') : (loveOn() ? tpl(pick(PEP.done)) : 'Lesson complete.') + ' The ones you missed are in your review deck.',
      onFinish: res => {
        const r = rec(); r.t = Math.max(r.t || 0, res.pct);
        const first = !r.p; r.p = 1; r.m = 1; r.u = 1; r.d = today(); L.items.forEach(srsAdd); save(); if (first) gainXP(30); checkSession(); drawSteps();
        const saved = lessonDone(L.id);
        return [h('div', { class: 'small', style: 'width:100%;color:' + (saved ? 'var(--good)' : 'var(--bad)') }, saved ? 'Saved. ' + L.title + ' is complete.' : 'Could not save this result. Open Settings, then Diagnostics.')].concat(nextTaskButtons());
      } }));
  }
  show(step);
  return root;
}, FOCUS);

/* ---------- writing practice ---------- */
view('write', 'learn', p => {
  const root = h('div', { class: 'stack' });
  let chars;
  if (p.c) chars = Array.from(p.c).filter(c => INK.strokes(c));
  else {   // five to practise: characters you are learning but have not written yet, then the next new ones
    const known = Object.keys(S.srs).filter(k => /^(h|k|kj):/.test(k) && ITEM(k)).map(k => ITEM(k).k).filter(k => Array.from(k).length === 1);
    const pool = known.concat((LV === 'n5' ? KANA_ALL.h.filter(x => x.grp === 'base').map(x => x.k) : []), KANJI.map(k => k.k)).filter(c => INK.strokes(c));
    chars = uniq(pool).map((c, i) => [c, (S.wr || {})[c] || 0, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).slice(0, 5).map(x => x[0]);
  }
  const info = c => { const k = KANJI.find(x => x.k === c), it = ITEMS['h:' + c] || ITEMS['k:' + c]; return { ch: c, label: k ? k.m : it ? it.r : c, say: k ? k.ex[0].r : c }; };
  root.append(head('Writing', p.c ? '' : 'Trace each stroke with your finger, then write it from memory.'), WritePad(chars.map(info), { onDone: () => [p.c ? null : h('button', { class: 'btn', type: 'button', onclick: () => swap('write') }, 'Five more'), h('button', { class: 'btn pink', type: 'button', onclick: back }, 'Done')] }));
  return root;
}, FOCUS);

/* ---------- module screens ---------- */
const lessonCard = (title, ls) => h('div', { class: 'card' }, h('h2', {}, title), h('div', { class: 'list' }, ls.filter(Boolean).map(lessonRow)));
view('kana', 'learn', p => {
  const s = p.s || 'h', root = h('div', { class: 'stack' });
  root.append(head('Kana', 'Two sets of 46 sounds. Learn hiragana first. Katakana is for loanwords such as コーヒー.'), seg([['h', 'ひらがな Hiragana'], ['k', 'カタカナ Katakana']], s, v => swap('kana', { s: v })));
  if (S.set.kana === 'both' || (S.set.kana === 'hira' && s === 'h')) root.append(h('div', { class: 'note small' }, 'You said you already read these, so their lessons count as done. Kana Rush keeps them sharp.'));
  root.append(h('div', { class: 'stack' }, kanaGrid(s, 'base'), h('p', { class: 'small mute', style: 'margin:0' }, 'Tap to hear a sound and see its strokes. Yellow means you know it well.'), h('h3', {}, 'With ゛ and ゜'), kanaGrid(s, 'dak'), h('h3', {}, 'With small ゃ ゅ ょ'), kanaGrid(s, 'yo')));
  root.append(lessonCard('Lessons', LESSONS.filter(l => l.kind === 'kana' && l.s === s)));
  if (s === 'k' && loveOn() && ED.nameCard) root.append(nameCard());
  root.append(h('div', { class: 'card stack' }, h('h2', {}, 'Easy to mix up'), CONF[s].map(pp => h('div', { class: 'row', style: 'flex-wrap:nowrap' }, h('span', { class: 'mid-ja', style: 'white-space:nowrap' }, pp[0] + ' ' + pp[1]), h('span', { class: 'small grow' }, pp[2])))));
  root.append(h('button', { class: 'btn pink block', type: 'button', onclick: () => go('game', { id: 'kana' }) }, 'Play Kana Rush'));
  return root;
});
view('kanji', 'learn', () => {
  const root = h('div', { class: 'stack' }), grid = h('div', { class: 'kjgrid' });
  root.append(head('Kanji', KANJI.length.toLocaleString('en') + ' kanji for ' + LVNAME + ', each learned inside real words. Yellow means you know it well.'));
  KANJI.forEach(k => { const s = S.srs['kj:' + k.id]; grid.append(h('button', { class: 'kj' + (s ? (s[0] >= 3 ? ' ok' : ' seen') : ''), type: 'button', title: k.m, onclick: () => charSheet(k.k) }, k.k)); });
  root.append(lessonCard('Lessons', LESSONS.filter(l => l.kind === 'kanji')), h('div', { class: 'card stack' }, h('h2', {}, 'All of them'), grid));
  root.append(h('button', { class: 'btn pink block', type: 'button', onclick: () => go('game', { id: 'match' }) }, 'Play Kanji Match'));
  return root;
});
function wordRow(w) { return h('div', { class: 'li' }, sayBtn(w.kana), h('span', { class: 'body' }, h('b', {}, w.kanji ? w.kanji + '　' + w.kana : w.kana), h('span', {}, w.en + (w.g ? ' (group ' + w.g + ')' : '')))); }
view('vocab', 'learn', p => {
  const root = h('div', { class: 'stack' });
  root.append(head('Words', PACK ? 'Every deck starts with the words used most.' : 'Words decide more marks than anything else on the test.'));
  const q = h('input', { class: 'search', id: 'vocab-search', type: 'search', placeholder: 'Search ' + VOCAB.all.length.toLocaleString('en') + ' words', value: p.q || '', 'aria-label': 'Search words' });
  const res = h('div', { class: 'list' });
  const decks = h('div', { class: 'list' }, VOCAB.decks.filter(d => d.words.length).map(d => { const ls = LESSONS.filter(l => l.kind === 'vocab' && l.deck === d.id), dn = ls.filter(l => lessonDone(l.id)).length;
    return h('button', { class: 'li', type: 'button', onclick: () => go('deck', { id: d.id }) }, markEl(d.mark), h('span', { class: 'body' }, h('b', {}, d.title), h('span', {}, plural(d.words.length, 'word'))), h('span', { class: 'end' }, dn === ls.length ? Sumi() : h('span', { class: 'small mute num' }, dn + ' of ' + ls.length))); }));
  const upd = () => { const t = q.value.trim().toLowerCase(); res.innerHTML = ''; decks.hidden = !!t; if (!t) return;
    const hits = VOCAB.all.filter(w => w.kana.indexOf(t) >= 0 || (w.kanji && w.kanji.indexOf(t) >= 0) || w.en.toLowerCase().indexOf(t) >= 0 || KANA.toKata(w.kana).indexOf(t) >= 0).sort((a, b) => a.en.length - b.en.length).slice(0, 40);
    if (!hits.length) res.append(h('div', { class: 'empty' }, 'No ' + LVNAME + ' word matches “' + q.value + '”.')); hits.forEach(w => res.append(wordRow(w))); };
  q.addEventListener('input', upd);
  root.append(q, res, decks);
  upd();
  return root;
});
view('deck', 'learn', p => {
  const d = DECK[p.id], root = h('div', { class: 'stack' });
  if (!d) return root;
  root.append(head(d.title));
  if (DECK_NOTES[d.id]) root.append(h('div', { class: 'note' }, DECK_NOTES[d.id]));
  root.append(lessonCard('Lessons', LESSONS.filter(l => l.kind === 'vocab' && l.deck === d.id)), h('div', { class: 'card stack' }, h('h2', {}, 'Every word'), wordList(d.words)));
  return root;
});
view('grammar', 'learn', p => {
  const root = h('div', { class: 'stack' }), q = h('input', { class: 'search', id: 'gram-search', type: 'search', placeholder: 'Search ' + GPTS.length + ' patterns', 'aria-label': 'Search grammar' });
  const res = h('div'), units = lessonCard('Units', LESSONS.filter(l => l.kind === 'grammar'));
  const upd = () => { const t = q.value.trim().toLowerCase(); res.innerHTML = ''; units.hidden = !!t; if (!t) return; const hits = GPTS.filter(g => (g.t + ' ' + g.p + ' ' + g.m).toLowerCase().indexOf(t) >= 0).slice(0, 20); if (!hits.length) res.append(h('div', { class: 'empty' }, 'No pattern matches “' + q.value + '”.')); hits.forEach(g => res.append(gptBlock(g))); };
  q.addEventListener('input', upd);
  root.append(head('Grammar', 'Learn the pattern, see it in two sentences, then use it.'), q, res, units);
  return root;
});
view('numbers', 'learn', () => {
  const root = h('div', { class: 'stack' });
  root.append(head('Numbers and dates', 'Listening is full of prices, times and dates. Learn the sound changes by heart.'));
  if (LMAP['c-num']) root.append(lessonCard('Lessons', ['c-num', 'c-time', 'c-dates', 'c-count'].map(id => LMAP[id])));
  root.append(numExplorer(), timeExplorer(), h('div', { class: 'card stack' }, h('h2', {}, 'Dates'), dateGrid()), h('h2', {}, 'Counters'), counterCards());
  root.append(h('button', { class: 'btn pink block', type: 'button', onclick: () => go('game', { id: 'num' }) }, 'Play Number Ninja'));
  return root;
});
view('verbs', 'learn', () => {
  const root = h('div', { class: 'stack' });
  root.append(head('Verbs, adjectives', 'Pick any ' + LVNAME + ' verb or adjective and see every form the test uses.'));
  if (LMAP['c-verbs1']) root.append(lessonCard('Lessons', ['c-verbs1', 'c-verbs2', 'c-adj'].map(id => LMAP[id])));
  root.append(verbExplorer(), adjExplorer(), h('div', { class: 'card stack' }, h('h2', {}, VSET.te.title), vaultTable(VSET.te)));
  root.append(h('button', { class: 'btn pink block', type: 'button', onclick: () => go('game', { id: 'verb' }) }, 'Play Verb Forge'));
  return root;
});
view('particles', 'learn', () => {
  const root = h('div', { class: 'stack' });
  root.append(head('Particles', 'Small words that decide most of the grammar blanks.'), LMAP['c-part'] ? h('div', { class: 'list' }, lessonRow(LMAP['c-part'])) : '', particleTable());
  root.append(h('button', { class: 'btn pink block', type: 'button', onclick: () => go('game', { id: 'part' }) }, 'Play Particle Sniper'));
  return root;
});

/* ---------- cheat sheets ---------- */
view('vault', 'learn', p => {
  const root = h('div', { class: 'stack' });
  root.append(head('Cheat sheets', 'Japanese students learn tables like these with a red plastic sheet: it hides the red answers until you slide it down.'));
  root.append(h('div', { class: 'list' }, VAULT_ALL.map(v => { const learned = v.rows.filter((r, i) => { const s = S.srs['vt:' + v.id + ':' + i]; return s && s[0] >= 2; }).length;
    return h('button', { class: 'li', type: 'button', onclick: () => go('vaultset', { id: v.id, task: p.task }) }, h('span', { class: 'body' }, h('b', {}, v.title), h('span', {}, v.why)), h('span', { class: 'end small mute num' }, learned === v.rows.length ? Sumi() : learned + ' of ' + v.rows.length)); })));
  if (p.task) { dayRec().vt = 1; save(); checkSession(); }
  return root;
});
view('vaultset', 'learn', p => {
  const v = VSET[p.id], root = h('div', { class: 'stack' });
  if (!v) return root;
  root.append(head(v.title, v.why), RedSheet(vaultRows(v)), h('button', { class: 'btn pink block', type: 'button', onclick: () => { document.body.classList.add('focus'); root.innerHTML = ''; root.append(head(v.title), Quiz(shuffle(v.rows.map((r, i) => qVault(ITEMS['vt:' + v.id + ':' + i]))), { onFinish: () => { dayRec().vt = 1; save(); checkSession(); return h('button', { class: 'btn pink block', type: 'button', onclick: back }, 'Done'); } })); window.scrollTo(0, 0); } }, 'Test me'));
  if (p.task) { dayRec().vt = 1; save(); checkSession(); }
  return root;
});

/* ---------- review deck ---------- */
view('review', 'learn', p => {
  const root = h('div', { class: 'stack' }), forced = p.keys ? p.keys.split(',').filter(k => ITEM(k)) : null;
  const all = forced || dueKeys();
  root.append(head(forced ? 'Most missed' : 'Review'));
  if (!all.length) {
    const learned = Object.keys(S.srs).filter(k => ITEM(k)), t = dayNo(today()), nextDue = learned.length ? Math.min.apply(null, learned.map(k => S.srs[k][1])) - t : 0;
    root.append(h('div', { class: 'result' }, learned.length ? Sumi(true) : Glyph('復', { anim: true }), h('h2', {}, learned.length ? 'Nothing due' : 'Your deck is empty'),
      h('p', { class: 'mute', style: 'margin:0' }, learned.length ? 'Your deck holds ' + plural(learned.length, 'card') + '. The next ones come back ' + (nextDue <= 1 ? 'tomorrow.' : 'in ' + nextDue + ' days.') : 'Finish the first step of a lesson and its cards land here.'),
      learned.length ? h('button', { class: 'btn', type: 'button', onclick: () => { root.innerHTML = ''; root.append(head('Extra practice', 'Ten cards from your deck. This does not change their schedule.'), Quiz(sample(learned, 10).map(k => qFor(k)).filter(Boolean), { srs: false })); } }, 'Practise ten anyway') : h('button', { class: 'btn pink block', type: 'button', onclick: () => { const l = nextLesson(); if (l) go('lesson', { id: l.id }); } }, 'Start the next lesson')));
    if (!forced) { dayRec().rev = 1; save(); checkSession(); }
    return root;
  }
  const keys = shuffle(forced ? all.slice(0, 20) : dueSoonest(20)), qs = keys.map(k => qFor(k)).filter(Boolean);
  if (all.length > 20 && !forced) root.append(h('div', { class: 'small mute' }, 'The 20 most at risk of ' + all.length + ' due cards.'));
  root.append(Quiz(qs, { waitRight: false, onFinish: res => { dayRec().rev = 1; save(); checkSession(); const n = dueKeys().length; if (!n) loveToast(pick(PEP.review)); return [n ? h('button', { class: 'btn', type: 'button', onclick: () => swap('review') }, 'Review ' + Math.min(20, n) + ' more') : null].concat(nextTaskButtons()); } }));
  return root;
}, FOCUS);
