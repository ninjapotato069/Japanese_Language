/* ===== 24 · Look-up: tap a word in any text for its reading and meaning =====
   N4-N1 texts arrive with marks from the content build: 漢字《かんじ》 is a reading to print above the kanji, 〔行き¦行く〕 a word with its
   dictionary form. N5 texts are written with spaces, so there each piece is matched against every form of every N5 word. */
const WORDS = window.WORDS || {};
const bare = s => String(s == null ? '' : s).replace(/《[^》]*》/g, '').replace(/¦[^〕]*/g, '').replace(/[〔〕]/g, '');
/* marks -> HTML. The input must already be escaped. */
function rb(s) {
  s = String(s == null ? '' : s);
  if (s.indexOf('《') >= 0) s = s.replace(/([一-鿿々〆]+)《([^》]+)》/g, '<ruby>$1<rt>$2</rt></ruby>');
  if (s.indexOf('〔') >= 0) s = s.replace(/〔([^〕¦]*)(?:¦([^〕]*))?〕/g, (m, w, b) => '<span class="w" data-w="' + (b || w.replace(/<rt>.*?<\/rt>|<[^>]+>/g, '')) + '">' + w + '</span>');
  return s;
}
/* plain Japanese text -> HTML with readings and look-up marks, at any level */
const jx = t => (PACK ? rb(esc(t)) : tap5(esc(t)));
const jxPlain = t => rb(esc(String(t).replace(/〔([^〕¦]*)(?:¦[^〕]*)?〕/g, '$1')));

/* ---------- N5: match a piece of text against all the forms of the course's words ---------- */
let FORMS5 = null;
function forms5() {
  if (FORMS5) return FORMS5;
  const M = FORMS5 = new Map(), put = (f, id) => { if (f && !M.has(f)) M.set(f, id); };
  VOCAB.all.forEach(w => { put(w.kana.replace(/[〜~]/g, ''), w.id); if (w.kanji) put(w.kanji.replace(/[〜~]/g, ''), w.id); });
  VERBS.forEach(v => [v.kana, v.kanji].forEach(x => { if (!x) return; CORE.FORMS.forEach(f => { let s = ''; try { s = CORE.conj(x, v.g, f[0]); } catch (e) {} if (s && !/undefined/.test(s)) { put(s, v.id); if (f[0] === 'masu') put(s.replace(/ます$/, ''), v.id); if (f[0] === 'te') { put(s + 'いる', v.id); put(s + 'います', v.id); } } }); }));
  (DECK.iadj ? DECK.iadj.words : []).forEach(w => [w.kana, w.kanji].forEach(x => { if (!x || !/い$/.test(x)) return; const st = (x === 'いい' ? 'よ' : x.slice(0, -1)); ['く', 'くて', 'かった', 'くない', 'くなかった', 'くありません', 'かったです', 'いです'].forEach(e => put(st + e, w.id)); }));
  return M;
}
const TAIL5 = /^(?:は|が|を|に|で|と|も|の|へ|や|か|から|まで|より|だけ|など|です|でした|だ|じゃ|では|ね|よ|な|さん|ぐらい|くらい|ごろ|ちゅう|じゅう|ください|ましょう)/;
function find5(c) {
  const M = forms5();
  for (let n = c.length; n > 0; n--) { const a = c.slice(0, n), r = c.slice(n); if (M.has(a) && (!r || TAIL5.test(r))) return [a, M.get(a)]; }
  return null;
}
function tap5(html) {
  if (PACK) return html;
  return String(html).split(/(<[^>]+>|&[a-z#0-9]+;|[\s　]+|[。、！？!?「」『』（）()…・／/:：]+)/).map((p, i) => {
    if (i % 2 || !p || !/[぀-ヿ一-鿿]/.test(p)) return p;
    const f = find5(p);
    return f ? '<span class="w" data-v="' + f[1] + '">' + f[0] + '</span>' + p.slice(f[0].length) : p;
  }).join('');
}

/* ---------- the little card at the bottom of the screen ---------- */
let VFORM = null;
const vocabByForm = f => { if (!VFORM) { VFORM = new Map(); VOCAB.all.forEach(w => { [w.kanji, w.kanji ? '' : w.kana].forEach(x => { if (x && !VFORM.has(x)) VFORM.set(x, w); }); }); } return VFORM.get(f); };
function hideTip() { const t = document.getElementById('wtip'); if (t) t.remove(); document.querySelectorAll('.w.on').forEach(x => x.classList.remove('on')); }
function showTip(el) {
  const again = el.classList.contains('on');
  hideTip();
  if (again) return;
  const v = el.dataset.v ? (ITEMS['v:' + el.dataset.v] || {}).w || VOCAB.all.find(w => w.id === el.dataset.v) : vocabByForm(el.dataset.w), base = el.dataset.w || (v ? v.kanji || v.kana : ''), d = WORDS[base];
  if (!v && !d) return;
  const word = el.dataset.v ? (v.kanji || v.kana) : base, read = d && el.dataset.w ? d[0] : v.kana, mean = v && !d ? v.en : d ? d[1] : v.en, key = v ? 'v:' + v.id : null;
  el.classList.add('on'); buzz(5);
  const add = key && ITEMS[key] ? h('button', { class: 'btn small', type: 'button', disabled: !!S.srs[key], onclick: e => { srsAdd(key); save(); e.currentTarget.disabled = true; e.currentTarget.textContent = 'In your reviews'; } }, S.srs[key] ? 'In your reviews' : 'Add to reviews') : null;
  document.body.append(h('div', { id: 'wtip', role: 'status' }, h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'wt' }, h('b', {}, word), read !== word ? h('span', {}, read) : null), h('div', { class: 'wm' }, mean)), add, sayBtn(read)));
}
document.addEventListener('click', e => {
  const t = e.target, w = t && t.closest ? t.closest('.w') : null;
  if (w && !w.closest('.nolook') && !w.closest('button')) showTip(w);
  else if (document.getElementById('wtip') && !(t.closest && t.closest('#wtip'))) hideTip();
});
