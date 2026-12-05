import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { runSmokeTests } from './smoke.spec.mjs';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const BASE = '/ai-agent-interview-guide';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.pf_meta': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_fragment': 'application/octet-stream',
  '.pagefind': 'application/octet-stream',
};

async function resolveDistFile(urlPath) {
  if (urlPath !== BASE && !urlPath.startsWith(`${BASE}/`)) {
    return null;
  }
  const rel = decodeURIComponent(urlPath.slice(BASE.length)).replace(/^\/+/, '');
  const full = path.resolve(DIST_DIR, rel);
  if (!full.startsWith(DIST_DIR)) return null;

  try {
    const st = await fs.stat(full);
    if (st.isDirectory()) {
      const idx = path.join(full, 'index.html');
      await fs.access(idx);
      return idx;
    }
    if (st.isFile()) return full;
  } catch {
    return null;
  }
  return null;
}

async function startServer() {
  try {
    await fs.access(DIST_DIR);
  } catch {
    throw new Error('dist/ does not exist. Run `npm run build` first.');
  }

  const server = http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      if (reqUrl.pathname === '/' || reqUrl.pathname === BASE) {
        res.writeHead(302, { Location: `${BASE}/` });
        res.end();
        return;
      }

      const filePath = await resolveDistFile(reqUrl.pathname);
      if (!filePath) {
        const notFoundPage = path.join(DIST_DIR, '404.html');
        try {
          const body = await fs.readFile(notFoundPage);
          res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(body);
        } catch {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not Found');
        }
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const mime = MIME_TYPES[ext] || 'application/octet-stream';
      const body = await fs.readFile(filePath);
      res.writeHead(200, { 'Content-Type': mime });
      res.end(body);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(String(err));
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  return { server, origin: `http://127.0.0.1:${port}` };
}

async function main() {
  const { server, origin } = await startServer();
  const baseUrl = `${origin}${BASE}/`;
  console.log(`Serving dist/ at ${baseUrl}`);

  try {
    await runSmokeTests({ origin, base: BASE, baseUrl });
    console.log('ALL E2E SMOKE TESTS PASSED.');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error('E2E SMOKE TEST FAILED:', err);
  process.exit(1);
});
