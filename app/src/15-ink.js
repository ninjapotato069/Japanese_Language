/* ===== 15 · ink: stroke data, glyphs that write themselves, the teacher's marks, the writing pad ===== */
const STROKES = window.STROKES || {};
const INK = (() => {
  const idx = {}; let n = 0;
  for (let c = 35; c < 127; c++) if (c !== 92 && c !== 60) idx[String.fromCharCode(c)] = n++;
  const cache = {};
  const pt = (s, i) => { const v = idx[s[i]] * 8100 + idx[s[i + 1]] * 90 + idx[s[i + 2]]; return [Math.floor(v / 850) * 109 / 849, (v % 850) * 109 / 849]; };
  /* a character's strokes: [{ d: svg path, pts: points along it, len }] or null when there is no data for it */
  function strokes(ch) {
    if (ch in cache) return cache[ch];
    const raw = STROKES[ch];
    if (!raw) return (cache[ch] = null);
    return (cache[ch] = raw.split(' ').map(s => {
      let p = pt(s, 0), d = 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
      const pts = [p];
      for (let i = 3; i < s.length; i += 9) {
        const a = pt(s, i), b = pt(s, i + 3), c = pt(s, i + 6);
        d += 'C' + [a, b, c].map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' ');
        for (let k = 1; k <= 10; k++) { const t = k / 10, u = 1 - t; pts.push([0, 1].map(j => u * u * u * p[j] + 3 * u * u * t * a[j] + 3 * u * t * t * b[j] + t * t * t * c[j])); }
        p = c;
      }
      return { d, pts, len: pathLen(pts) };
    }));
  }
  return { strokes };
})();
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pathLen = pts => { let n = 0; for (let i = 1; i < pts.length; i++) n += dist(pts[i - 1], pts[i]); return n; };
function svgEl(tag, attrs) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in (attrs || {})) if (attrs[k] != null) e.setAttribute(k, attrs[k]); return e; }
const calmMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

/* a kana or kanji drawn from its strokes. o: anim (writes itself), ghost (faint full shape underneath), nums (stroke numbers), upto (only the first n strokes) */
function Glyph(ch, o) {
  o = o || {};
  const st = INK.strokes(ch), svg = svgEl('svg', { viewBox: '0 0 109 109', class: 'gw', role: 'img', 'aria-label': ch });
  if (!st) { const t = svgEl('text', { x: 54.5, y: 76, 'text-anchor': 'middle', style: 'font:600 62px var(--f-glyph);fill:currentColor' }); t.textContent = ch; svg.append(t); return svg; }
  let at = o.delay == null ? 0.15 : o.delay;
  const list = o.upto ? st.slice(0, o.upto) : st;
  if (o.ghost) list.forEach(s => svg.append(svgEl('path', { d: s.d, class: 'ghost' })));
  list.forEach(s => {
    const p = svgEl('path', { d: s.d });
    if (o.anim) { const dur = Math.max(0.16, s.len / (o.speed || 210)); p.setAttribute('pathLength', '100'); p.setAttribute('class', 'go'); p.setAttribute('style', '--dur:' + dur.toFixed(2) + 's;--at:' + at.toFixed(2) + 's'); at += dur + 0.11; }
    svg.append(p);
  });
  if (o.nums) list.forEach((s, i) => { const q = s.pts[0], t = svgEl('text', { x: clamp(q[0] - 7, 2, 100).toFixed(1), y: clamp(q[1] - 1, 8, 107).toFixed(1) }); t.textContent = String(i + 1); svg.append(t); });
  svg.dur = at;
  return svg;
}
/* practice-notebook cell holding a glyph; tap to watch it being written again */
function GlyphCell(ch, o) {
  const cell = h('button', { class: 'cell', type: 'button', title: 'Watch it being written', 'aria-label': 'Watch ' + ch + ' being written' });
  const draw = () => { cell.innerHTML = ''; cell.append(Glyph(ch, Object.assign({ anim: true, ghost: true }, o))); };
  cell.onclick = e => { e.stopPropagation(); draw(); if (o && o.say) TTS.say(o.say); };
  draw();
  return cell;
}
/* 正 is how Japanese people keep a tally: five strokes for every five */
function Tally(n) {
  const box = h('span', { class: 'tally', role: 'img', 'aria-label': String(n) });
  for (let i = 0; i < Math.floor(n / 5) && i < 12; i++) box.append(Glyph('正'));
  if (n % 5 && n < 60) box.append(Glyph('正', { upto: n % 5 }));
  return box;
}

/* ---------- the teacher's marks ---------- */
const MARKS = {
  maru: ['M61 8C29 1 7 25 9 54c2 30 29 43 54 37 26-6 36-32 28-56C83 14 62 5 38 13'],
  batsu: ['M19 18c21 23 43 44 64 65', 'M82 17C60 40 39 60 17 85']
};
function hanamaru() {   // the flower circle a teacher draws on perfect work: a spiral, then petals
  let d = '', a = 0;
  for (let i = 0; i <= 54; i++) { a = i / 54 * Math.PI * 5.1; const r = 1.5 + i / 54 * 24; d += (i ? 'L' : 'M') + (50 + r * Math.cos(a)).toFixed(1) + ' ' + (50 + r * Math.sin(a) * 0.96).toFixed(1); }
  let p = '';
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const b = -1.3 + i / n * Math.PI * 2, x = 50 + 31 * Math.cos(b), y = 50 + 31 * Math.sin(b);
    if (!i) { p = 'M' + x.toFixed(1) + ' ' + y.toFixed(1); continue; }
    const m = b - Math.PI / n, w = 52 + (i % 3) * 1.6, e = 0.3;
    p += 'C' + [50 + w * Math.cos(m - e), 50 + w * Math.sin(m - e), 50 + w * Math.cos(m + e), 50 + w * Math.sin(m + e), x, y].map(v => v.toFixed(1)).join(' ');
  }
  return [d, p];
}
/* Mark('maru' | 'batsu' | 'hana'): ○ right, × wrong, 花丸 perfect */
function Mark(kind) {
  const svg = svgEl('svg', { viewBox: '0 0 100 100', class: 'maru ' + ({ maru: 'good', batsu: 'bad', hana: 'hana' }[kind]), 'aria-hidden': 'true' });
  (kind === 'hana' ? hanamaru() : MARKS[kind]).forEach(d => svg.append(svgEl('path', { d, pathLength: 100 })));
  return svg;
}
/* the loose circle drawn round a choice, the way you circle an option on a Japanese form */
const RINGS = ['M69 4C38 0 5 9 4 31c0 21 31 27 55 25 26-2 38-13 37-29C94 9 64 1 31 8', 'M28 6C52 0 95 3 96 28c1 24-31 30-55 28C16 54 3 45 5 27 7 11 33 3 66 6', 'M80 9C51-1 7 4 4 29c-2 22 26 28 52 28 25-1 41-11 40-28C95 12 70 4 41 5'];
let ringNo = 0;
function Ring() { const svg = svgEl('svg', { class: 'ring', viewBox: '0 0 100 60', preserveAspectRatio: 'none', 'aria-hidden': 'true' }); svg.append(svgEl('path', { d: RINGS[ringNo++ % RINGS.length], 'vector-effect': 'non-scaling-stroke' })); return svg; }
/* 済: the "done" stamp */
const Sumi = lg => h('span', { class: 'sumi' + (lg ? ' lg' : ''), title: 'Done', role: 'img', 'aria-label': 'Done' }, '済');
function buzz(p) { if (S.set.hap === false) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

/* ---------- writing pad: trace each stroke, then write from memory ----------
   A stroke counts when it starts, ends and runs close enough to the real one; it then snaps to the model stroke. */
function resample(pts, n) {
  const L = pathLen(pts), out = [pts[0]];
  if (!L) return Array.from({ length: n }, () => pts[0]);
  let acc = 0, k = 1;
  for (let i = 1; i < pts.length && k < n; i++) {
    const seg = dist(pts[i - 1], pts[i]);
    while (seg && k < n && acc + seg >= L * k / (n - 1)) { const t = (L * k / (n - 1) - acc) / seg; out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]); k++; }
    acc += seg;
  }
  while (out.length < n) out.push(pts[pts.length - 1]);
  return out;
}
function strokeOk(drawn, target, easy) {
  if (drawn.length < 2) return false;
  const a = resample(drawn, 20), b = resample(target.pts, 20), off = a.reduce((t, p, i) => t + dist(p, b[i]), 0) / 20;
  const len = pathLen(drawn), short = target.len < 22, tol = easy ? 15 : 19;
  if (off > tol || dist(a[0], b[0]) > tol * 1.7 || dist(a[19], b[19]) > tol * 1.8) return false;
  if (!short && (len < target.len * 0.45 || len > target.len * 2.1)) return false;
  const va = [a[19][0] - a[0][0], a[19][1] - a[0][1]], vb = [b[19][0] - b[0][0], b[19][1] - b[0][1]], na = Math.hypot(va[0], va[1]), nb = Math.hypot(vb[0], vb[1]);
  if (na > 5 && nb > 9 && (va[0] * vb[0] + va[1] * vb[1]) / (na * nb) < 0.35) return false;   // drawn backwards or the wrong way
  return true;
}
function WritePad(chars, o) {
  o = o || {};
  chars = chars.filter(c => INK.strokes(c.ch));
  const root = h('div', { class: 'write' });
  if (!chars.length) return root;
  let ci = 0, pass = 0, k = 0, miss = 0, live = null, pts = [], locked = false, clean = true;
  const strip = h('div', { class: 'strip' }), title = h('div', { class: 'row', style: 'justify-content:center;min-height:44px' }), msg = h('div', { class: 'small mute center' }), pad = h('div', { class: 'pad', role: 'application', 'aria-label': 'Writing pad' }), svg = svgEl('svg', { viewBox: '0 0 109 109' });
  const guide = svgEl('g'), ink = svgEl('g'), top = svgEl('g');
  svg.append(guide, ink, top); pad.append(svg);
  chars.forEach((c, i) => strip.append(h('button', { type: 'button', 'aria-label': 'Write ' + c.ch, onclick: () => { ci = i; pass = 0; load(); } }, c.ch)));
  const now = () => chars[ci], st = () => INK.strokes(now().ch);
  function load() {
    k = 0; miss = 0; locked = false; clean = true;
    pad.querySelectorAll('.maru').forEach(x => x.remove());
    guide.innerHTML = ''; ink.innerHTML = ''; top.innerHTML = '';
    if (!pass) st().forEach(s => guide.append(svgEl('path', { d: s.d, class: 'guide' })));
    strip.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i === ci); if (i === ci) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
    title.innerHTML = '';
    kid(title, [h('b', { style: 'font-size:19px' }, now().label || now().ch), now().say ? sayBtn(now().say) : null]);
    say();
  }
  const say = t => { msg.textContent = t || (pass ? 'Now from memory: ' : 'Trace the guide: ') + 'stroke ' + Math.min(k + 1, st().length) + ' of ' + st().length; };
  const xy = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 109, (e.clientY - r.top) / r.height * 109]; };
  function hint() { top.innerHTML = ''; if (st()[k]) top.append(svgEl('path', { d: st()[k].d, class: 'hint', pathLength: 100 })); }
  pad.addEventListener('pointerdown', e => { if (locked) return; e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) {} top.innerHTML = ''; pts = [xy(e)]; live = svgEl('path', { class: 'live' }); top.append(live); });
  pad.addEventListener('pointermove', e => { if (!live) return; const p = xy(e); if (dist(p, pts[pts.length - 1]) > 0.7) { pts.push(p); live.setAttribute('d', 'M' + pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L')); } });
  const up = () => {
    if (!live) return;
    live.remove(); live = null;
    const target = st()[k];
    if (strokeOk(pts, target, !pass)) {
      ink.append(svgEl('path', { d: target.d, class: 'ink' })); k++; miss = 0; buzz(8); SFX.tick();
      if (k === st().length) return finishChar();
      say();
    } else { miss++; clean = false; buzz([18, 30, 18]); say(miss > 1 ? 'Watch the red stroke, then try again.' : 'Not quite. Start where the stroke starts.'); if (miss > 1) hint(); }
  };
  pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  function finishChar() {
    locked = true; pad.append(Mark('maru')); SFX.ok();
    msg.textContent = pass ? 'Written from memory.' : 'Good. Once more without the guide.';
    later(pass ? 750 : 620, () => {
      if (!pass) { pass = 1; load(); return; }
      S.wr = S.wr || {}; S.wr[now().ch] = (S.wr[now().ch] || 0) + 1; gainXP(clean ? 3 : 2, true); save();
      strip.children[ci].classList.add('ok');
      const next = chars.findIndex((c, i) => i > ci && !strip.children[i].classList.contains('ok'));
      if (next >= 0) { ci = next; pass = 0; load(); }
      else { root.innerHTML = ''; root.append(Mark('hana'), h('h2', { class: 'center' }, plural(chars.length, 'character') + ' written'), o.onDone ? h('div', { class: 'row', style: 'justify-content:center' }, o.onDone()) : null); SFX.win(); }
    }, root);
  }
  root.append(chars.length > 1 ? strip : null, title, pad, msg,
    h('div', { class: 'row', style: 'justify-content:center' },
      h('button', { class: 'btn small', type: 'button', onclick: () => { ink.innerHTML = ''; top.innerHTML = ''; k = 0; const g = Glyph(now().ch, { anim: true, speed: 150 }); g.setAttribute('width', 109); g.setAttribute('height', 109); locked = true; ink.append(g); later(g.dur * 1000 + 500, () => { ink.innerHTML = ''; locked = false; say(); }, root); } }, ico('play'), 'Watch'),
      h('button', { class: 'btn small', type: 'button', onclick: () => { if (!locked) hint(); } }, 'Hint'),
      h('button', { class: 'btn small', type: 'button', onclick: load }, 'Clear')));
  root.addEventListener('selectstart', e => e.preventDefault());
  load();
  return root;
}
