/*
 * Minimal zero-dependency static server for local development.
 *
 * usage:
 *   node scripts/serve.mjs [port] [rootDir]
 *
 * rootDir is resolved inside the repository root. Defaults to the repository
 * root (stand-alone R4TMAKER at /). Pass "stayawake" to serve the STAY AWAKE
 * fork hub at / (see npm run serve:fork).
 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.argv[2] || process.env.PORT || 4173);
const rootArg = process.argv[3] || '.';
const root = resolve(projectRoot, rootArg);
if (root !== projectRoot && !root.startsWith(projectRoot + sep)) {
  console.error(`Refusing to serve outside the project: ${rootArg}`);
  process.exit(1);
}
const host = '127.0.0.1';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${host}:${port}`);
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/') rel = '/index.html';
    let file = normalize(join(root, rel));
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    let info = await stat(file);
    if (info.isDirectory()) {
      if (!url.pathname.endsWith('/')) {
        res.writeHead(302, { Location: url.pathname + '/' + url.search }).end();
        return;
      }
      file = normalize(join(root, rel, 'index.html'));
      if (!file.startsWith(root + sep)) {
        res.writeHead(403).end('Forbidden');
        return;
      }
      info = await stat(file);
    }
    const data = await readFile(file);
    res.writeHead(200, {
      'Content-Type': types[extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': data.length,
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(data);
  } catch (err) {
    const code = err && err.code === 'ENOENT' ? 404 : 500;
    res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(code === 404 ? 'Not found' : 'Server error');
  }
});

server.listen(port, host, () => {
  const suffix = root === projectRoot ? '' : ` (root: ${rootArg.replace(/^\.?\/?/, '')}/)`;
  console.log(`STAY AWAKE dev server: http://${host}:${server.address().port}/${suffix}`);
});
