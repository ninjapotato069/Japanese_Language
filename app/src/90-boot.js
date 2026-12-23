/* ===== 90 · boot ===== */
function boot() {
  document.documentElement.setAttribute('lang', 'ja');
  migrate();
  applyTheme();
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) {}
  TTS.init();
  const tabs = $('#tabs');
  TABS.forEach(t => tabs.append(h('button', { type: 'button', 'data-tab': t[0], onclick: () => { if (cur().name === t[0] && NAV.stack.length === 1) window.scrollTo({ top: 0, behavior: calmMotion() ? 'auto' : 'smooth' }); else { buzz(5); tab(t[0]); } } }, h('span', { class: 'k', 'aria-hidden': 'true' }, t[1]), h('span', { class: 'l' }, t[2]))));
  $('#bar-back').onclick = back;
  $('#lvbadge').onclick = levelSheet;
  $('#bar-streak').onclick = () => { if (cur().name !== 'me') tab('me'); };
  document.addEventListener('click', e => {
    const a = e.target && e.target.closest ? e.target.closest('a[href^="http"]') : null;
    if (a && window.AndroidApp && AndroidApp.open) { e.preventDefault(); try { AndroidApp.open(a.href); } catch (x) {} }
  });
  const map = { today: 'home', route: 'route', learn: 'learn', talk: 'talk', arcade: 'arcade', mocks: 'mocks', exam: 'mocks', me: 'me' };
  const start = map[(location.hash || '').replace('#', '')] || 'home';
  NAV.stack = TABS.some(t => t[0] === start) ? [{ name: start, p: {} }] : [{ name: 'home', p: {} }, { name: start, p: {} }];
  render();
  window.__booted = true;   // the screen is up; the rescue screen in the page shell checks this flag
  Notify.sync();
  Cloud.init();
  let day = today();
  setInterval(() => { if (today() !== day) { day = today(); if (cur().name === 'home') render(true); updateChips(); } }, 60000);
}
try { boot(); }
catch (e) {
  logErr('start: ' + ((e && e.message) || e));
  if (!window.__booted && window.__rescue) window.__rescue(e);
}
