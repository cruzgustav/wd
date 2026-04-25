const http = require('http');
const fs = require('fs');
const path = require('path');
const DIST = path.join(__dirname, 'dist');
const BASE = '/astro-vitrine';
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

const s = http.createServer((q, r) => {
  let u = (q.url || '/').split('?')[0];
  if (u.startsWith(BASE)) u = u.slice(BASE.length) || '/';
  let f = path.join(DIST, u);
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch {}
  try {
    const c = fs.readFileSync(f);
    r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    r.end(c);
  } catch {
    try { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(fs.readFileSync(path.join(DIST, 'index.html'))); } catch { r.writeHead(404); r.end('404'); }
  }
});

s.listen(3000, '0.0.0.0', () => console.log('Astro vitrine running on port 3000'));
s.on('error', (e) => console.error('Server error:', e.message));
process.on('uncaughtException', (e) => console.error('Uncaught:', e.message));
