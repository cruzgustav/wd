#!/usr/bin/env node
// Custom Astro server entry with gzip compression
// Place this OUTSIDE the dist/ directory so it survives rebuilds

import compression from 'compression';
import { createServer } from 'http';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const SERVER_DIR = join(__dirname, 'dist', 'server');

async function main() {
  // Read entry.mjs to find the manifest filename dynamically
  const entryContent = readFileSync(join(SERVER_DIR, 'entry.mjs'), 'utf-8');
  
  // Extract manifest import path
  const manifestMatch = entryContent.match(/import\s*\{[^}]*manifest[^}]*\}\s*from\s*['"]\.\/(manifest[^'"]+)['"]/);
  if (!manifestMatch) throw new Error('Could not find manifest import in entry.mjs');
  
  // Extract chunks import path  
  const chunksMatch = entryContent.match(/import\s*\{[^}]*createExports[^}]*\}\s*from\s*['"]\.\/(chunks\/[^'"]+)['"]/);
  if (!chunksMatch) throw new Error('Could not find chunks import in entry.mjs');
  
  // Dynamic imports from the server directory
  const { c: createExports } = await import(join(SERVER_DIR, chunksMatch[1]));
  const { manifest } = await import(join(SERVER_DIR, manifestMatch[1]));
  const { renderers } = await import(join(SERVER_DIR, 'renderers.mjs'));

  const serverIslandMap = new Map();

  const pageMap = new Map([
      ["node_modules/astro/dist/assets/endpoint/node.js", () => import(join(SERVER_DIR, 'pages/_image.astro.mjs'))],
      ["src/pages/[storeId]/checkout.astro", () => import(join(SERVER_DIR, 'pages/_storeid_/checkout.astro.mjs'))],
      ["src/pages/[storeId]/sucesso.astro", () => import(join(SERVER_DIR, 'pages/_storeid_/sucesso.astro.mjs'))],
      ["src/pages/[storeId]/index.astro", () => import(join(SERVER_DIR, 'pages/_storeid_.astro.mjs'))],
      ["src/pages/index.astro", () => import(join(SERVER_DIR, 'pages/index.astro.mjs'))]
  ]);

  const _manifest = Object.assign(manifest, {
      pageMap,
      serverIslandMap,
      renderers,
      actions: () => import(join(SERVER_DIR, 'noop-entrypoint.mjs')),
      middleware: () => import(join(SERVER_DIR, '_astro-internal_middleware.mjs'))
  });

  const CLIENT_DIR = join(__dirname, 'dist', 'client');

  const _args = {
      "mode": "standalone",
      "client": `file://${CLIENT_DIR}/`,
      "server": `file://${SERVER_DIR}/`,
      "host": false,
      "port": 4321,
      "assets": "_astro",
      "experimentalStaticHeaders": false
  };

  const _exports = createExports(_manifest, _args);
  const handler = _exports['handler'];

  const PORT = parseInt(process.env.PORT || '4321', 10);
  const HOST = process.env.HOST || '0.0.0.0';

  const compress = compression({
    level: 6,
    threshold: 1024,
    filter: (req, res) => {
      const type = res.getHeader('Content-Type');
      if (type && (
        type.includes('image/') ||
        type.includes('video/') ||
        type.includes('woff') ||
        type.includes('wasm')
      )) {
        return false;
      }
      return compression.filter(req, res);
    },
  });

  const server = createServer((req, res) => {
    compress(req, res, () => {
      handler(req, res);
    });
  });

  server.listen(PORT, HOST, () => {
    console.log(`Astro server (gzip) http://${HOST}:${PORT}`);
  });
}

main().catch(err => {
  console.error('Failed to start:', err);
  process.exit(1);
});
