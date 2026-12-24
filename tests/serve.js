// Serves dist/ on a local port. Over file:// a browser can lose what the page stored just before a reload; over http it does not.
const http = require('http'), fs = require('fs'), path = require('path'), DIST = path.resolve(__dirname, '..', 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
module.exports = () => new Promise(ok => {
  const s = http.createServer((q, r) => {
    const f = path.join(DIST, path.basename(q.url.split('?')[0]));
    if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  s.unref(); s.listen(0, '127.0.0.1', () => ok('http://127.0.0.1:' + s.address().port + '/test.html'));
});
