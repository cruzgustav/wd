import { createServer } from 'http';
import { readFileSync, existsSync, statSync } from 'fs';
import { extname, join } from 'path';

const DIST = './dist';
const PORT = 3001;
const BASE = '/astro-vitrine';

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const server = createServer((req, res) => {
  let url = req.url?.split('?')[0] || '/';
  
  // Strip base path for file resolution
  let fileUrl = url;
  if (fileUrl.startsWith(BASE)) {
    fileUrl = fileUrl.slice(BASE.length) || '/';
  }
  
  let filePath = join(DIST, fileUrl);
  
  // Directory -> index.html
  try {
    if (existsSync(filePath) && statSync(filePath).isDirectory()) {
      filePath = join(filePath, 'index.html');
    }
  } catch {}
  
  // SPA fallback
  if (!existsSync(filePath)) {
    filePath = join(DIST, 'index.html');
  }
  
  const ext = extname(filePath);
  const contentType = mimeTypes[ext] || 'application/octet-stream';
  
  try {
    const content = readFileSync(filePath);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
    });
    res.end(content);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html' });
    res.end('<h1>404 Not Found</h1>');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Astro vitrine running at http://localhost:${PORT}${BASE}/`);
});
