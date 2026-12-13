// serve.ts — play LANTERNFALL locally: `node serve.ts`, then open
// http://localhost:8080 in desktop Chrome. Serves game/ as static files
// with no dependencies, exactly as any static host would.

import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'game');
const port = Number(process.env.PORT || 8080);
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (path === '/' || path === '\\') path = 'index.html';
  const file = join(root, path);
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
}).listen(port, () => {
  console.log(`LANTERNFALL at http://localhost:${port} — keep the light.`);
});

// Screenshot staging (the maker's own renders of the game's code):
//   http://localhost:8080/?shot=combat&seed=LANTERN-1  mid-combat cover
//   http://localhost:8080/?shot=map&seed=LANTERN-1     branching room map
//   http://localhost:8080/?shot=reward&seed=LANTERN-1  card reward choice
//   http://localhost:8080/?shot=boss&seed=LANTERN-1    final boss fight
