/* ===== 22 · hearing you: speech recognition, and how close what you said is to the line =====
   Android uses the phone's own recogniser through the app; browsers use SpeechRecognition where they have it. Without either,
   every speaking exercise falls back to grading yourself. */
const Hear = {
  Ctor: window.SpeechRecognition || window.webkitSpeechRecognition || null, rec: null, cb: null, off: false,
  ok() { if (window.AndroidEar) { try { return !this.off && !!AndroidEar.ready(); } catch (e) { return false; } } return !!this.Ctor && !this.off; },
  /* resolves with the alternatives heard, best first; [] when nothing was understood; null when listening is not possible */
  listen(onPartial) {
    this.stop();
    return new Promise(res => {
      let done = false;
      const fin = v => { if (done) return; done = true; this.cb = null; this.rec = null; clearTimeout(t); res(v); };
      const t = setTimeout(() => { this.stop(); fin([]); }, 12000);
      if (window.AndroidEar) {
        this.cb = (type, text) => { if (type === 'partial') { if (onPartial) onPartial(text); } else if (type === 'final') fin(String(text || '').split('\n').filter(Boolean)); else { if (type === 'denied') this.off = true; fin(type === 'denied' ? null : []); } };
        try { AndroidEar.start(); } catch (e) { fin(null); }
        return;
      }
      if (!this.Ctor) return fin(null);
      const r = this.rec = new this.Ctor();
      r.lang = 'ja-JP'; r.interimResults = true; r.maxAlternatives = 4;
      r.onresult = e => { const x = e.results[e.results.length - 1]; if (x.isFinal) fin(Array.from(x).map(a => a.transcript)); else if (onPartial) onPartial(x[0].transcript); };
      r.onerror = e => { if (/not-allowed|service-not-allowed|audio-capture/.test(e.error)) { this.off = true; fin(null); } else fin([]); };
      r.onend = () => fin([]);
      try { r.start(); } catch (e) { fin(null); }
    });
  },
  stop() { const f = this.cb, r = this.rec; this.cb = null; this.rec = null; if (window.AndroidEar) { try { AndroidEar.stop(); } catch (e) {} } if (r) { try { r.abort(); } catch (e) {} } if (f) f('error'); }
};
window.__ear = (type, text) => { if (Hear.cb) Hear.cb(type, text); };
/* kanji to kana with the app's own word lists, longest match first: good enough to compare two sentences by sound */
let READMAP = null;
function toKana(s) {
  if (!READMAP) {
    READMAP = {};
    const put = (k, r) => { if (k && r && k !== r && !READMAP[k]) READMAP[k] = r; };
    FREQ.forEach(w => put(w.w, w.r)); VOCAB.all.forEach(w => put(w.kanji, w.kana));
    Object.keys(PACKS).forEach(l => (PACKS[l].vocab || []).forEach(w => put(w.k, w.r)));
    KANJI.forEach(k => k.ex.forEach(e => put(e.w, e.r)));
    'ひとり:一人 ふたり:二人 きょう:今日 あした:明日 きのう:昨日 ことし:今年 わたし:私 もう:申 き:来 い:行 た:食 み:見 の:飲 か:買 はな:話 おも:思 い:言 つか:使 ねが:願 くだ:下 いただ:頂 ござ:御座'.split(' ').forEach(x => { const a = x.split(':'); put(a[1], a[0]); });
  }
  let out = '';
  s = String(s).normalize('NFKC');
  for (let i = 0; i < s.length;) {
    const m = s.slice(i).match(/^\d{1,5}/);
    if (m) { out += CORE.num(+m[0]); i += m[0].length; continue; }
    let hit = 0;
    if (/[一-鿿々]/.test(s[i])) for (let n = Math.min(7, s.length - i); n > 0; n--) { const r = READMAP[s.slice(i, i + n)]; if (r) { out += r; hit = n; break; } }
    if (!hit) { out += s[i]; hit = 1; }
    i += hit;
  }
  return out;
}
const soundOf = s => toKana(s).replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/[^ぁ-ゖ一-鿿a-zA-Z]/g, '').replace(/[ぁぃぅぇぉっ]/g, c => ({ 'ぁ': 'あ', 'ぃ': 'い', 'ぅ': 'う', 'ぇ': 'え', 'ぉ': 'お', 'っ': 'つ' }[c])).replace(/を/g, 'お').replace(/づ/g, 'ず').replace(/ぢ/g, 'じ');
function closeness(a, b) {
  if (!a || !b) return 0;
  let p = Array.from({ length: b.length + 1 }, (x, i) => i);
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
  return 1 - p[b.length] / Math.max(a.length, b.length);
}
/* best match between what was heard and the line, 0 to 1 */
function heardScore(alts, line) {
  const want = [line.jp, line.kana, line.say].filter(Boolean).map(soundOf);
  let best = { p: 0, text: (alts || [])[0] || '' };
  (alts || []).forEach(t => want.forEach(w => { const p = Math.max(closeness(soundOf(t), w), closeness(String(t).replace(/[\s、。！？]/g, ''), String(line.jp).replace(/[\s、。！？]/g, ''))); if (p > best.p) best = { p, text: t }; }));
  return best;
}
