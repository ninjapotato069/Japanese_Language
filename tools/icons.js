// Draws the app icon (合, "pass", ringed in red pencil on highlighter yellow) for Android and the web version.
// Run: PW=<path to playwright> node tools/icons.js <folder with @fontsource packages>
const { chromium } = require(process.env.PW || 'playwright'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), RES = path.join(ROOT, 'android/apkdir/res'), DOCS = path.join(ROOT, 'docs');
const font = fs.readFileSync(path.join(process.argv[2], 'line-seed-jp/files/line-seed-jp-japanese-800-normal.woff2')).toString('base64');
const art = `<text x="54" y="69.6" text-anchor="middle" font-family="LS" font-weight="800" font-size="43" fill="#111">合</text>
  <path d="M71 23.5C54 15.5 31 20.5 23.2 39.5C14.6 60.5 27 83.5 50.5 87C74 90.4 90.6 73 89 51.5C87.8 34.5 74.5 22 55 21.6C48.5 21.5 42.5 22.8 37.4 25.6" fill="none" stroke="#D4212A" stroke-width="5.2" stroke-linecap="round"/>`;
// scale: how much of the 108 unit canvas the square shows (72 is what a launcher shows of an adaptive icon)
const svg = (view, bg, radius) => { const o = (108 - view) / 2; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o} ${o} ${view} ${view}" width="100%" height="100%">${bg ? `<rect x="${o}" y="${o}" width="${view}" height="${view}" rx="${radius}" fill="#FFE600"/>${art}` : `<g transform="translate(54 54) scale(.86) translate(-54 -54)">${art}</g>`}</svg>`; };      // a launcher may cut the foreground to a circle: keep inside it
(async () => {
  const b = await chromium.launch(), jobs = [];
  for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
    jobs.push([path.join(RES, 'mipmap-' + d, 'ic_launcher.png'), 48 * k, svg(86, true, 19)], [path.join(RES, 'mipmap-' + d, 'ic_launcher_foreground.png'), 108 * k, svg(108, false, 0)]);
  }
  jobs.push([path.join(DOCS, 'icon-192.png'), 192, svg(92, true, 0)], [path.join(DOCS, 'icon-512.png'), 512, svg(100, true, 0)], [path.join(DOCS, 'favicon.png'), 96, svg(80, true, 17)]);
  for (const [file, size, s] of jobs) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<style>@font-face{font-family:LS;font-weight:800;src:url(data:font/woff2;base64,${font})}html,body{margin:0;background:transparent}svg{display:block}</style>${s}`);
    await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: file, omitBackground: true }); await p.close();
  }
  await b.close(); console.log(jobs.length + ' icons');
})();
