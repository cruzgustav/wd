const http = require('http');
const fs = require('fs');
const path = require('path');

const DIST = path.join(__dirname, 'dist');
const PORT = 3001;

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
};

/**
 * URL routing:
 *   /{storeId}              → index.html (home page)
 *   /{storeId}/checkout     → checkout/index.html
 *   /{storeId}/sucesso      → sucesso/index.html
 *   /_astro/*               → static assets
 *   /favicon.ico            → static assets
 *   /                       → redirect to default store or show landing
 */
const s = http.createServer((req, res) => {
  let urlPath = (req.url || '/').split('?')[0];

  // Serve static assets first (_astro/, favicon, etc.)
  if (urlPath.startsWith('/_astro/') || urlPath.startsWith('/favicon') || urlPath.match(/\.[a-zA-Z0-9]+$/)) {
    const filePath = path.join(DIST, urlPath);
    try {
      const content = fs.readFileSync(filePath);
      const ext = path.extname(filePath);
      res.writeHead(200, {
        'Content-Type': mime[ext] || 'application/octet-stream',
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(content);
      return;
    } catch {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
  }

  // Parse URL segments
  const segments = urlPath.split('/').filter(Boolean);

  // Root path - no store ID
  if (segments.length === 0) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(getLandingPage());
    return;
  }

  // Extract storeId (first segment) and page (second segment)
  const storeId = segments[0];
  const page = segments[1] || '';

  // Determine which HTML file to serve
  let htmlFile;
  if (page === '' || page === 'index') {
    htmlFile = path.join(DIST, 'index.html');
  } else if (page === 'checkout') {
    htmlFile = path.join(DIST, 'checkout', 'index.html');
  } else if (page === 'sucesso') {
    htmlFile = path.join(DIST, 'sucesso', 'index.html');
  } else {
    // Unknown page - serve index as SPA fallback
    htmlFile = path.join(DIST, 'index.html');
  }

  try {
    const content = fs.readFileSync(htmlFile);
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(content);
  } catch {
    // Fallback to index.html
    try {
      const content = fs.readFileSync(path.join(DIST, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(content);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  }
});

function getLandingPage() {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Vitrine - Loja Online</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #09090b; color: #fff; min-height: 100dvh; display: flex; align-items: center; justify-content: center; }
    .card { max-width: 400px; width: 100%; padding: 32px; background: #18181b; border-radius: 24px; margin: 16px; text-align: center; }
    h1 { font-size: 24px; font-weight: 900; text-transform: uppercase; letter-spacing: -1px; margin-bottom: 8px; }
    p { font-size: 13px; color: #a1a1aa; line-height: 1.5; margin-bottom: 24px; }
    input { width: 100%; padding: 12px 16px; border-radius: 12px; border: 1px solid #27272a; background: #09090b; color: #fff; font-size: 14px; outline: none; transition: border-color 0.2s; }
    input:focus { border-color: #fff; }
    input::placeholder { color: #52525b; }
    button { width: 100%; padding: 14px; border-radius: 16px; border: none; background: #fff; color: #000; font-size: 14px; font-weight: 700; cursor: pointer; margin-top: 12px; transition: transform 0.1s; }
    button:active { transform: scale(0.98); }
    .hint { font-size: 11px; color: #3f3f46; margin-top: 16px; }
    .hint code { color: #71717a; background: #27272a; padding: 2px 6px; border-radius: 4px; font-size: 10px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Vitrine</h1>
    <p>Digite o ID da loja para acessar a vitrine</p>
    <form id="f" onsubmit="go(event)">
      <input id="sid" type="text" placeholder="ID da loja (ex: cmnvy4hdi0007td0si0h2vc6u)" required autofocus />
      <button type="submit">Acessar Loja</button>
    </form>
    <p class="hint">A URL será <code>/{storeId}</code></p>
  </div>
  <script>
    function go(e) {
      e.preventDefault();
      const id = document.getElementById('sid').value.trim();
      if (id) window.location.href = '/' + id;
    }
  </script>
</body>
</html>`;
}

s.listen(PORT, '0.0.0.0', () => console.log(`Vitrine server on port ${PORT}`));
s.on('error', (e) => console.error('Server error:', e.message));
process.on('uncaughtException', (e) => console.error('Uncaught:', e.message));
