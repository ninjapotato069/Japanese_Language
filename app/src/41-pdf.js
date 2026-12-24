/* ===== 41 · Reports as PDF: a small writer that embeds only the glyphs a report uses, so the Japanese prints on any device =====
   pdffont.js (made by tools/tools_fonts.py) holds the outlines. It is loaded the first time someone saves a report. */
const pump = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const PDFFONT = {
  f: null,
  async load() {
    if (this.f) return this.f;
    if (typeof DecompressionStream !== 'function') throw new Error('old');
    if (!window.PDFFONT) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'pdffont.js'; s.onload = ok; s.onerror = () => no(new Error('font')); document.head.append(s); });
    const raw = atob(window.PDFFONT), z = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) z[i] = raw.charCodeAt(i);
    const b = await pump(z, new DecompressionStream('deflate')), v = new DataView(b.buffer), n = v.getUint32(22, true), data = 26 + n * 16, map = new Map();
    for (let i = 0, p = 26; i < n; i++, p += 16) map.set(v.getUint32(p, true), { adv: v.getUint16(p + 4, true), lsb: v.getInt16(p + 6, true), at: data + v.getUint32(p + 8, true), len: v.getUint32(p + 12, true) });
    window.PDFFONT = null;
    return (this.f = { b, map, upm: v.getUint16(4, true), asc: v.getInt16(6, true), desc: v.getInt16(8, true), box: [10, 12, 14, 16].map(p => v.getInt16(p, true)), pts: v.getUint16(18, true), cons: v.getUint16(20, true) });
  }
};
/* a TrueType file with just these glyphs, numbered in the given order */
function subsetFont(F, glyphs) {
  const n = glyphs.length, loca = new DataView(new ArrayBuffer((n + 1) * 4)), hmtx = new DataView(new ArrayBuffer(n * 4));
  let size = 0;
  glyphs.forEach((g, i) => { loca.setUint32(i * 4, size); hmtx.setUint16(i * 4, g.adv); hmtx.setInt16(i * 4 + 2, g.lsb); size += g.len; });
  loca.setUint32(n * 4, size);
  const glyf = new Uint8Array(size);
  glyphs.forEach((g, i) => glyf.set(F.b.subarray(g.at, g.at + g.len), loca.getUint32(i * 4)));
  const head = new DataView(new ArrayBuffer(54)), hhea = new DataView(new ArrayBuffer(36)), maxp = new DataView(new ArrayBuffer(32));
  head.setUint32(0, 0x10000); head.setUint32(4, 0x10000); head.setUint32(12, 0x5F0F3CF5); head.setUint16(16, 3); head.setUint16(18, F.upm);
  F.box.forEach((x, i) => head.setInt16(36 + i * 2, x)); head.setUint16(46, 8); head.setInt16(48, 2); head.setInt16(50, 1);
  hhea.setUint32(0, 0x10000); hhea.setInt16(4, F.asc); hhea.setInt16(6, F.desc); hhea.setUint16(10, Math.max(...glyphs.map(g => g.adv))); hhea.setInt16(18, 1); hhea.setUint16(34, n);
  maxp.setUint32(0, 0x10000); maxp.setUint16(4, n); maxp.setUint16(6, F.pts); maxp.setUint16(8, F.cons); maxp.setUint16(14, 2);
  const tables = [['glyf', glyf], ['head', head], ['hhea', hhea], ['hmtx', hmtx], ['loca', loca], ['maxp', maxp]].map(t => [t[0], t[1] instanceof DataView ? new Uint8Array(t[1].buffer) : t[1]]);
  const pad = x => (x + 3) & ~3, out = new Uint8Array(12 + tables.length * 16 + tables.reduce((a, t) => a + pad(t[1].length), 0)), v = new DataView(out.buffer);
  const check = (from, len) => { let c = 0; for (let i = from; i < from + pad(len); i += 4) c = (c + v.getUint32(i)) >>> 0; return c; };
  v.setUint32(0, 0x10000); v.setUint16(4, tables.length); v.setUint16(6, 64); v.setUint16(8, 2); v.setUint16(10, tables.length * 16 - 64);
  let at = 12 + tables.length * 16, headAt = 0;
  tables.forEach((t, i) => {
    out.set(t[1], at); if (t[0] === 'head') headAt = at;
    const d = 12 + i * 16; for (let k = 0; k < 4; k++) out[d + k] = t[0].charCodeAt(k);
    v.setUint32(d + 4, check(at, t[1].length)); v.setUint32(d + 8, at); v.setUint32(d + 12, t[1].length); at += pad(t[1].length);
  });
  v.setUint32(headAt + 8, (0xB1B0AFBA - check(0, out.length)) >>> 0);
  return out;
}

/* ---------- page layout: A4, top to bottom ---------- */
const INKS = { ink: '0.08 0.08 0.08', grey: '0.42 0.42 0.4', red: '0.83 0.13 0.16', pale: '0.85 0.85 0.82', soft: '0.955 0.955 0.94', mark: '1 0.92 0.35', white: '1 1 1' };
const NOSTART = /^[、。，．・：；？！゛゜ヽヾゝゞ々ー’”）〕］｝〉》」』】〜…ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ,.:;!?)\]}%]/, NOEND = /[（〔［｛〈《「『【‘“(\[{]$/;
/* HTML of the app -> runs of text with style: { t, u: underlined, b: bold, nl: new line } */
function runsOf(html) {
  const out = [], src = String(html == null ? '' : html).replace(/¦[^〕]*〕/g, '').replace(/[〔〕\u2060]/g, '').replace(/ō/g, 'o').replace(/ū/g, 'u').replace(/～/g, '〜').replace(/―/g, '—').replace(/≈/g, '=');
  const walk = (n, st) => n.childNodes.forEach(c => {
    if (c.nodeType === 3) { c.nodeValue.split('\n').forEach((t, i) => { if (i) out.push({ nl: 1 }); if (t) out.push(Object.assign({ t }, st)); }); return; }
    if (c.nodeType !== 1) return;
    const k = ' ' + (c.className || '') + ' ', tag = c.tagName;
    if (k.indexOf(' sl ') >= 0) { out.push(Object.assign({ t: k.indexOf(' star ') >= 0 ? ' ＿★＿ ' : ' ＿＿＿ ' }, st)); return; }
    if (tag === 'BR' || ((tag === 'P' || tag === 'DIV') && out.length && !out[out.length - 1].nl)) out.push({ nl: 1 });
    walk(c, Object.assign({}, st, k.indexOf(' ul ') >= 0 ? { u: 1 } : null, tag === 'B' || k.indexOf(' bx ') >= 0 ? { b: 1 } : null));
  });
  if (/[<&]/.test(src)) walk(new DOMParser().parseFromString('<body>' + src, 'text/html').body, {});
  else src.split('\n').forEach((t, i) => { if (i) out.push({ nl: 1 }); if (t) out.push({ t }); });
  return out;
}
function pdfDoc(F, foot) {
  const W = 595.28, H = 841.89, M = 46, BOTTOM = H - 54, pages = [], gids = new Map([[0, 0]]), order = [F.map.get(0)];
  let out = null, y = 0, dry = false;
  const n = x => String(Math.round(x * 100) / 100), put = s => { if (!dry) out.push(s); };
  const code = c => { const cp = c.codePointAt(0); return F.map.has(cp) ? cp : 0x20; };
  const gid = c => { const cp = code(c); let g = gids.get(cp); if (g == null) { g = order.length; gids.set(cp, g); order.push(F.map.get(cp)); } return g; };
  const wide = (s, size) => { let w = 0; for (const c of s) w += F.map.get(code(c)).adv; return w * size / F.upm; };
  const page = () => { out = []; pages.push(out); y = M; };
  const D = {
    W, H, M, inner: W - 2 * M, get y() { return y; }, set y(v) { y = v; }, page,
    /* one run of text on the baseline yy */
    raw(s, x, yy, size, o) {
      o = o || {}; const c = INKS[o.c || 'ink'];
      if (dry) return;
      let hex = ''; for (const ch of s) hex += gid(ch).toString(16).padStart(4, '0');
      put('BT /F1 ' + n(size) + ' Tf ' + c + ' rg ' + (o.b ? c + ' RG 2 Tr ' + n(size * 0.045) + ' w ' : '0 Tr ') + '1 0 0 1 ' + n(x) + ' ' + n(H - yy) + ' Tm <' + hex + '> Tj ET');
    },
    rect(x, yy, w, h, fill, line, lw) { put('q ' + (fill ? INKS[fill] + ' rg ' : '') + (line ? INKS[line] + ' RG ' + n(lw || 0.8) + ' w ' : '') + n(x) + ' ' + n(H - yy - h) + ' ' + n(w) + ' ' + n(h) + ' re ' + (fill && line ? 'B' : fill ? 'f' : 'S') + ' Q'); },
    line(x1, y1, x2, y2, c, lw) { put('q ' + INKS[c || 'ink'] + ' RG ' + n(lw || 0.8) + ' w 1 J ' + n(x1) + ' ' + n(H - y1) + ' m ' + n(x2) + ' ' + n(H - y2) + ' l S Q'); },
    ring(cx, cy, r, c, lw) { const k = r * 0.5523, Y = H - cy, p = (a, b) => n(a) + ' ' + n(b) + ' '; put('q ' + INKS[c] + ' RG ' + n(lw || 1.4) + ' w ' + p(cx + r, Y) + 'm ' + p(cx + r, Y + k) + p(cx + k, Y + r) + p(cx, Y + r) + 'c ' + p(cx - k, Y + r) + p(cx - r, Y + k) + p(cx - r, Y) + 'c ' + p(cx - r, Y - k) + p(cx - k, Y - r) + p(cx, Y - r) + 'c ' + p(cx + k, Y - r) + p(cx + r, Y - k) + p(cx + r, Y) + 'c S Q'); },
    cross(cx, cy, r, c, lw) { this.line(cx - r, cy - r, cx + r, cy + r, c, lw || 1.6); this.line(cx - r, cy + r, cx + r, cy - r, c, lw || 1.6); },
    need(h) { if (!dry && y + h > BOTTOM) page(); },
    /* keep a block on one page when it fits on one */
    block(fn) {
      const at = y; dry = true; fn(); const h = y - at; dry = false; y = at;
      if (y + h > BOTTOM && h < BOTTOM - M) page();
      fn();
    },
    wide,
    /* draw something behind text that is already on the page */
    spot: () => [out, out.length],
    under(sp, fn) { if (dry || sp[0] !== out) return; const keep = out; out = []; fn(); const add = out; out = keep; out.splice(sp[1], 0, ...add); },
    /* wrapped text with readings above the kanji; returns the height used */
    text(html, x, w, size, o) {
      o = o || {};
      const units = [], ruby = /《/.test(html), lead = (o.lead || (ruby ? 1.95 : 1.6)) * size, from = y;
      runsOf(html).forEach(r => {
        if (r.nl) { units.push({ nl: 1 }); return; }
        const re = /([一-鿿々〆]+)《([^》]+)》|[A-Za-z0-9À-ɏ'’“"(\[$¥£+\-.,:;!?%)\]”]+|\s+|[^]/gu; let m;
        while ((m = re.exec(r.t))) { const t = m[1] || m[0], rt = m[2] || ''; units.push({ t, rt, u: r.u, b: r.b || o.b, w: Math.max(wide(t, size), rt ? wide(rt, size * 0.5) : 0), sp: /^\s+$/.test(t) }); }
      });
      let line = [], lw = 0;
      const flush = () => {
        while (line.length && line[line.length - 1].sp) lw -= line.pop().w;
        D.need(lead); y += lead;
        let cx = o.right ? x + w - lw : x; const base = y - lead * 0.26;
        line.forEach(q => {
          const tw = wide(q.t, size), tx = cx + (q.w - tw) / 2;
          if (!q.sp) D.raw(q.t, tx, base, size, { c: o.c, b: q.b });
          if (q.rt) D.raw(q.rt, cx + (q.w - wide(q.rt, size * 0.5)) / 2, base - size * 0.95, size * 0.5, { c: o.c });
          if (q.u) D.line(cx, base + size * 0.2, cx + q.w, base + size * 0.2, o.c || 'ink', 0.8);
          cx += q.w;
        });
        line = []; lw = 0;
      };
      units.forEach(q => {
        if (q.nl) { flush(); return; }
        if (!line.length && q.sp) return;
        if (lw + q.w > w && line.length && !NOSTART.test(q.t)) {
          let carry = []; if (NOEND.test(line[line.length - 1].t) && line.length > 1) { carry = [line.pop()]; lw -= carry[0].w; }
          flush(); if (q.sp) return; carry.forEach(c => { line.push(c); lw += c.w; });
        }
        line.push(q); lw += q.w;
      });
      if (line.length) flush();
      return y - from;
    },
    async bytes(title) {
      const parts = [], offs = []; let at = 0;
      const enc = new TextEncoder(), add = b => { const u = typeof b === 'string' ? enc.encode(b) : b; parts.push(u); at += u.length; };
      const zip = typeof CompressionStream === 'function' ? b => pump(b, new CompressionStream('deflate')) : null;
      const obj = (i, body) => { offs[i] = at; add(i + ' 0 obj\n' + body + '\nendobj\n'); };
      const stream = async (i, b, extra) => { const raw = typeof b === 'string' ? enc.encode(b) : b, z = zip ? await zip(raw) : raw; offs[i] = at; add(i + ' 0 obj\n<< /Length ' + z.length + (zip ? ' /Filter /FlateDecode' : '') + (extra || '') + ' >>\nstream\n'); add(z); add('\nendstream\nendobj\n'); };
      const u16 = s => '<FEFF' + Array.from({ length: s.length }, (x, i) => s.charCodeAt(i).toString(16).padStart(4, '0')).join('') + '>';
      pages.forEach((pg, i) => { out = pg; const no = (i + 1) + ' / ' + pages.length; D.raw(foot, M, H - 30, 8, { c: 'grey' }); D.raw(no, W - M - wide(no, 8), H - 30, 8, { c: 'grey' }); });
      const font = subsetFont(F, order), cps = Array.from(gids.keys()).slice(1), k = 1000 / F.upm, name = '/JLPTCC+LINESeedJP-Regular';
      add('%PDF-1.7\n'); add(new Uint8Array([37, 226, 227, 207, 211, 10]));
      obj(1, '<< /Type /Catalog /Pages 2 0 R /Lang (ja) /ViewerPreferences << /DisplayDocTitle true >> >>');
      obj(2, '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map((x, i) => (9 + i * 2) + ' 0 R').join(' ') + '] >>');
      obj(3, '<< /Type /Font /Subtype /Type0 /BaseFont ' + name + ' /Encoding /Identity-H /DescendantFonts [4 0 R] /ToUnicode 7 0 R >>');
      obj(4, '<< /Type /Font /Subtype /CIDFontType2 /BaseFont ' + name + ' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor 5 0 R /DW 1000 /CIDToGIDMap /Identity /W [0 [' + order.map(g => n(g.adv * k)).join(' ') + ']] >>');
      obj(5, '<< /Type /FontDescriptor /FontName ' + name + ' /Flags 4 /FontBBox [' + F.box.map(x => n(x * k)).join(' ') + '] /ItalicAngle 0 /Ascent ' + n(F.asc * k) + ' /Descent ' + n(F.desc * k) + ' /CapHeight 700 /StemV 80 /FontFile2 6 0 R >>');
      await stream(6, font, ' /Length1 ' + font.length);
      const hex4 = x => x.toString(16).padStart(4, '0'), rows = cps.map((cp, i) => '<' + hex4(i + 1) + '> <' + hex4(cp) + '>'); let cm = '';
      for (let i = 0; i < rows.length; i += 100) cm += Math.min(100, rows.length - i) + ' beginbfchar\n' + rows.slice(i, i + 100).join('\n') + '\nendbfchar\n';
      await stream(7, '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <ffff>\nendcodespacerange\n' + cm + 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend');
      obj(8, '<< /Title ' + u16(title) + ' /Creator ' + u16('JLPT Cheat Codes') + ' >>');
      for (let i = 0; i < pages.length; i++) {
        obj(9 + i * 2, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + n(W) + ' ' + n(H) + '] /Resources << /Font << /F1 3 0 R >> >> /Contents ' + (10 + i * 2) + ' 0 R >>');
        await stream(10 + i * 2, pages[i].join('\n'));
      }
      const xref = at, total = 9 + pages.length * 2;
      add('xref\n0 ' + total + '\n0000000000 65535 f \n' + Array.from({ length: total - 1 }, (x, i) => String(offs[i + 1]).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + total + ' /Root 1 0 R /Info 8 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
      const all = new Uint8Array(at); let p = 0; parts.forEach(u => { all.set(u, p); p += u.length; });
      return all;
    }
  };
  page();
  return D;
}

/* ---------- the report: score, results by type, answer sheet, then the questions ----------
   list: finished sections [{ P, sec, ans, d, el, mode }]; which: 'w' mistakes only, 'a' every question */
async function reportPDF(list, which) {
  const F = await PDFFONT.load(), one = list.length === 1, P = list[0].P, name = 'JLPT ' + LVNAME + ', paper ' + P + (one ? ', ' + SECSHORT[list[0].sec].toLowerCase() : '');
  const d = pdfDoc(F, name + '. Practice questions, not from a real exam.'), X = d.M, IN = d.inner;
  const day = fmtDate(list[list.length - 1].d, { day: 'numeric', month: 'long', year: 'numeric' }), used = sum(list, a => a.el || 0);
  const secs = list.map(a => ({ a, m: model(a.P, a.sec), sc: scoreOf(model(a.P, a.sec), a.ans) })), right = sum(secs, s => s.sc.right), all = sum(secs, s => s.m.flat.length), whole = one ? null : partsOf(P, list);
  /* title and score box */
  const boxW = 128, top = d.y;
  d.text('Mock exam report', X, IN - boxW - 16, 10, { c: 'grey' });
  d.text(one ? 'Paper ' + P + ', ' + SECSHORT[list[0].sec].toLowerCase() : 'Paper ' + P, X, IN - boxW - 16, 22, { b: 1, lead: 1.35 });
  d.text('JLPT ' + LVNAME + '. ' + day + (used ? ', ' + mmss(used) + ' used' : '') + '. ' + (list.some(a => a.mode === 'practice') ? 'Answers shown after each question.' : 'Marked at the end, like the real exam.'), X, IN - boxW - 16, 9.5, { c: 'grey' });
  const after = Math.max(d.y, top + 66), big = whole ? String(Math.round(whole.tot)) : String(right), of = whole ? '/180' : '/' + all, bx = X + IN - boxW;
  d.rect(bx, top + 4, boxW, 60, null, 'ink', 1.2); d.rect(bx, top + 4, 24, 60, null, 'ink', 1.2);
  ['得', '点'].forEach((c, i) => d.raw(c, bx + 6, top + 29 + i * 17, 12));
  { const w1 = d.wide(big, 30), w2 = d.wide(of, 13), sx = bx + 24 + (boxW - 24 - w1 - w2 - 3) / 2; d.raw(big, sx, top + 45, 30, { c: 'red', b: 1 }); d.raw(of, sx + w1 + 3, top + 45, 13); }
  d.y = after + 8;
  if (whole) {
    d.line(X, d.y, X + IN, d.y); d.y += 6;
    whole.parts.concat([['Total', whole.tot, 180, PASSMARK]]).forEach(p => {
      const by = d.y + 13; d.raw(p[0], X, by, 10, { b: p[0] === 'Total' }); d.raw(fmtPts(Math.round(p[1])) + ' of ' + p[2], X + 230, by, 10);
      d.rect(X + 300, by - 7, 150, 6, 'pale'); d.rect(X + 300, by - 7, 150 * clamp(p[1] / p[2], 0, 1), 6, p[1] >= p[3] ? 'ink' : 'red'); d.line(X + 300 + 150 * p[3] / p[2], by - 10, X + 300 + 150 * p[3] / p[2], by + 2, 'red', 1);
      d.raw('min. ' + p[3], X + 458, by, 8, { c: 'grey' }); d.y += 18;
    });
    d.y += 4; d.text((whole.pass ? '合格　Pass. ' : '不合格　Not a pass yet. ') + 'The red line is the lowest mark that passes.', X, IN, 10, { b: whole.pass }); d.y += 8;
  }
  /* by question type */
  d.line(X, d.y, X + IN, d.y); d.y += 4;
  secs.forEach(s => s.sc.byG.forEach(b => {
    d.need(18); const by = d.y + 13;
    d.raw((PACK ? '問題' : 'もんだい') + b.mn, X, by, 9, { c: 'grey' }); d.raw(TYPES[b.type][1], X + 58, by, 10); d.raw(b.got + ' of ' + b.n, X + 230, by, 10);
    d.rect(X + 300, by - 7, 150, 6, 'pale'); d.rect(X + 300, by - 7, 150 * b.got / b.n, 6, b.got / b.n >= 0.6 ? 'ink' : 'red'); d.y += 18;
  }));
  d.y += 8;
  /* the marked answer sheet */
  secs.forEach(s => {
    const per = 12, cw = IN / per, ch = 30;
    d.block(() => {
      d.text((one ? 'Your answer sheet' : SECSHORT[s.a.sec]) + ', ' + s.sc.right + ' of ' + s.m.flat.length + ' right', X, IN, 11, { b: 1 }); d.y += 5;
      s.m.flat.forEach((q, i) => {
        const cx = X + (i % per) * cw, cy = d.y + Math.floor(i / per) * ch, got = s.a.ans[q.k] || 0, ok = got === q.a;
        d.rect(cx, cy, cw, ch, ok ? null : 'soft', 'pale', 0.6); d.raw(String(q.no), cx + 3.5, cy + 9, 6.5, { c: 'grey' });
        const mx = cx + cw / 2 + (ok ? 2 : -6), my = cy + ch / 2 + 2, t = got ? String(got) : '–';
        d.raw(t, mx - d.wide(t, 11) / 2, my + 4, 11, { c: ok || !got ? 'ink' : 'red' });
        if (ok) d.ring(mx, my, 8.5, 'red', 1.2); else { d.raw('→', mx + 5.5, my + 3, 7, { c: 'grey' }); d.raw(String(q.a), mx + 14.5, my + 4, 11, { b: 1 }); }
      });
      d.y += Math.ceil(s.m.flat.length / per) * ch + 4;
    });
  });
  d.text('A red ring is a right answer. Otherwise: your answer → the right one.', X, IN, 8.5, { c: 'grey' });
  d.y += 14;
  /* the questions */
  const NARROW = 14;
  secs.forEach(s => {
    const show = q => which === 'a' || s.a.ans[q.k] !== q.a, count = s.m.flat.filter(show).length;
    d.need(70); d.rect(X, d.y, IN, 22, 'ink'); d.raw((which === 'a' ? 'Every question' : plural(count, 'mistake')) + (one ? '' : ', ' + SECSHORT[s.a.sec].toLowerCase()), X + 8, d.y + 15, 11, { c: 'white', b: 1 }); d.y += 32;
    if (!count) { d.text('Nothing to show here: every answer was right.', X, IN, 10); d.y += 10; }
    s.m.groups.forEach(g => {
      const qs = g.qs.filter(show); if (!qs.length) return;
      const title = () => { d.text('<b>' + (PACK ? '問題' : 'もんだい') + g.mn + '</b>　' + esc(TYPES[g.type][1]), X, IN, 11.5); d.text(esc(INSTR[g.type][1]), X, IN, 8.5, { c: 'grey' }); d.y += 6; };
      const boxed = html => { d.y += 4; d.text(html, X + 12, IN - 20, 10); d.y += 6; };
      if (g.passage) { d.block(() => { title(); passageText(g).forEach(boxed); d.line(X, d.y, X + IN, d.y, 'pale'); d.y += 8; }); }
      qs.forEach((q, qi) => d.block(() => {
        if (!qi && !g.passage) title();
        const got = s.a.ans[q.k] || 0, ok = got === q.a;
        if (q.type === 'tanbun') { passageText({ type: 'tanbun', passage: q.pre }).forEach(t => boxed(t)); d.y += 2; }
        const y1 = d.y;
        const stem = q.L ? (q.type === 'hatsuwa' ? esc(q.L.scene) : q.type === 'sokuji' ? '' : esc(q.stem || '')) : q.type === 'bunsho' ? 'Box ' + q.no : q.stem;
        if (stem) d.text(stem, X + 34, IN - 34, 11); else d.y += 18;
        const my = y1 + (/《/.test(stem) ? 13.5 : 10.5);
        if (ok) d.ring(X + 7, my, 6.5, 'red', 1.4); else d.cross(X + 7, my, 5, 'red', 1.7);
        d.raw(String(q.no), X + 18, y1 + (/《/.test(stem) ? 16.5 : 13), 10, { b: 1 });
        if (q.L) scriptLines(q).slice(q.type === 'hatsuwa' ? 1 : 0).forEach(l => { if (l[0] === 'Q' || (/^\d$/.test(l[0]) && SPOKEN[q.type])) return; const lx = X + 34; const yy = d.y; if (l[0]) d.raw(l[0], lx, yy + (/《/.test(l[1]) ? 13.6 : 10.7), 9, { b: 1 }); d.text(esc(l[1]), lx + 22, IN - 56, 9.5, { c: 'ink' }); });
        d.y += 2;
        const short = q.o.every(o => runsOf(o).reduce((a, r) => a + (r.t || '').replace(/《[^》]*》/g, '').length, 0) <= NARROW), cols = short ? 2 : 1, ow = (IN - 34) / cols;
        for (let i = 0; i < q.o.length; i += cols) {
          const oy = d.y, tall = q.o.slice(i, i + cols).some(o => /《/.test(o)), lead = tall ? 1.95 : 1.6; let low = oy;
          for (let j = i; j < Math.min(i + cols, q.o.length); j++) {
            const ox = X + 34 + (j - i) * ow, isA = j + 1 === q.a, mine = j + 1 === got;
            d.y = oy;
            if (isA) { const at = d.y, sp = d.spot(); d.text(q.o[j], ox + 20, ow - 26, 10.5, { b: 1, lead }); const hi = d.y - at; d.under(sp, () => d.rect(ox, at + 2.5, ow - 8, hi - 1, 'mark')); }
            else d.text(q.o[j], ox + 20, ow - 26, 10.5, { lead });
            d.raw(String(j + 1), ox + 5, oy + (tall ? 15.1 : 12.4), 10.5, { b: isA, c: mine && !isA ? 'red' : 'ink' });
            if (mine && !isA) d.cross(ox - 3, oy + (tall ? 11.4 : 8.7), 3.6, 'red', 1.4);
            low = Math.max(low, d.y);
          }
          d.y = low + 1;
        }
        d.y += 1; d.text((ok ? '' : got ? 'You chose ' + got + '. ' : 'Left blank. ') + esc(q.w || ''), X + 34, IN - 34, 9, { c: 'grey' });
        d.y += 11;
      }));
      d.y += 4;
    });
  });
  return { name: name.replace(/,/g, '').replace(/ /g, '-') + '-' + list[list.length - 1].d + (which === 'a' ? '' : '-mistakes') + '.pdf', bytes: await d.bytes(name + ', ' + day) };
}
/* passages as text for the report: tables become lines */
function passageText(g) {
  if (g.type === 'bunsho') return [(g.passage.intro ? g.passage.intro + '\n' : '') + g.passage.parts.map(p => (p[0] ? '<b>' + p[0] + '</b>\n' : '') + String(p[1]).replace(/<span class="bx">(\d+)<\/span>/g, '<b>［$1］</b>')).join('\n')];
  if (g.type === 'tanbun') return [(g.passage.lead ? g.passage.lead + '\n' : '') + g.passage.text.join('\n')];
  if (g.type === 'chubun') return [g.passage.text.join('\n')];
  if (g.type === 'joho') { const j = g.passage; return ['<b>' + j.title + '</b>\n' + (j.lead ? j.lead + '\n' : '') + j.table.map((r, i) => i ? r.join('　') : '<b>' + r.join('　') + '</b>').join('\n') + ((j.notes || []).length ? '\n' + j.notes.join('\n') : '')]; }
  return [];
}

/* hand a file to the person: the phone's Downloads folder, claude.ai's save dialog, or the browser */
async function saveFile(name, bytes) {
  if (window.AndroidApp && AndroidApp.savePdf) {
    let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
    AndroidApp.savePdf(name, btoa(s)); return 'phone';
  }
  const blob = new Blob([bytes], { type: 'application/pdf' });
  if (window.claude && typeof window.claude.use === 'function') {
    const dl = await Promise.race([window.claude.use('downloads'), sleep(6000).then(() => null)]);
    if (dl) { await dl.save({ filename: name, data: blob }); return 'claude'; }
    throw Object.assign(new Error('no downloads'), { code: 'unavailable' });
  }
  const a = h('a', { href: URL.createObjectURL(blob), download: name, hidden: true }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return 'web';
}
window.__pdfSaved = (ok, where) => {
  if (!ok) { toast('Could not save the PDF. Check the free space on your phone.'); return; }
  if (!AndroidApp.openFile) { toast('Saved to ' + (where || 'Downloads')); return; }
  sheet(close => [h('h2', {}, 'Report saved'), h('p', { style: 'margin:0' }, 'It is in ' + (where || 'Downloads') + '.'), h('div', { class: 'row' }, h('button', { class: 'btn pink', type: 'button', onclick: () => { close(); AndroidApp.openFile(false); } }, 'Open it'), h('button', { class: 'btn', type: 'button', onclick: () => { close(); AndroidApp.openFile(true); } }, 'Share'), h('button', { class: 'btn ghost', type: 'button', onclick: close }, 'Close'))]);
};
/* the button's sheet: which questions go in */
function pdfSheet(list) {
  const miss = sum(list, a => model(a.P, a.sec).flat.filter(q => a.ans[q.k] !== q.a).length), all = sum(list, a => model(a.P, a.sec).flat.length);
  sheet(close => {
    const note = h('p', { class: 'small mute', role: 'status', style: 'margin:0' }, 'The score, the results by question type and your answer sheet are always included.');
    const make = async (which, b) => {
      const was = b.textContent; b.disabled = true; b.textContent = 'Preparing the PDF';
      try { const f = await reportPDF(list, which), how = await saveFile(f.name, f.bytes); if (how !== 'phone') toast('PDF saved'); close(); }
      catch (e) {
        b.disabled = false; b.textContent = was; const c = e && e.code;
        note.textContent = c === 'declined' ? 'Not saved. Tap again if you change your mind.' : c === 'host_unavailable' || c === 'unavailable' ? 'This viewer cannot save files. Open the page in a browser, or use the Android app. The report itself stays in History.'
          : e && e.message === 'old' ? 'Saving a PDF needs a newer browser. On Android, update “Android System WebView” in the Play Store.' : e && e.message === 'font' ? 'The PDF needs one download the first time. Go online and try again.' : 'The PDF could not be made. The report itself stays in History.';
      }
    };
    return [h('h2', {}, 'Save as PDF'), note, miss ? h('button', { class: 'btn pink block', type: 'button', onclick: e => make('w', e.currentTarget) }, 'Only the ' + plural(miss, 'mistake')) : null,
      h('button', { class: 'btn block' + (miss ? '' : ' pink'), type: 'button', onclick: e => make('a', e.currentTarget) }, 'All ' + all + ' questions'), h('button', { class: 'btn ghost', type: 'button', onclick: close }, 'Cancel')];
  });
}
