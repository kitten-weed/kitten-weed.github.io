import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { ROOT } from './helpers/shared-env.mjs';

function request(port, requestPath) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: requestPath, method: 'GET' }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('serve.mjs serves a fork root, resolves directory URLs and refuses traversal', async () => {
  const child = spawn(process.execPath, [path.join(ROOT, 'scripts/serve.mjs'), '0', '.'], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    const url = await new Promise((resolve, reject) => {
      let out = '';
      let err = '';
      const timer = setTimeout(() => reject(new Error(`server did not start: ${err}`)), 8000);
      child.stdout.on('data', (chunk) => {
        out += chunk;
        const match = /STAY AWAKE dev server: (http:\/\/127\.0\.0\.1:\d+)\//.exec(out);
        if (match) {
          clearTimeout(timer);
          resolve(match[1]);
        }
      });
      child.stderr.on('data', (chunk) => { err += chunk; });
      child.on('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`server exited early (${code}): ${err}`));
      });
    });
    const port = Number(new URL(url).port);

    const hub = await request(port, '/');
    assert.equal(hub.status, 200);
    assert.match(hub.body, /<title>stay awake<\/title>/);
    assert.equal(hub.headers['x-content-type-options'], 'nosniff');

    const app = await request(port, '/apps/r4tmaker/');
    assert.equal(app.status, 200);
    assert.match(app.body, /id="btn-catalog"/);

    const redirect = await request(port, '/apps/r4tmaker');
    assert.equal(redirect.status, 302);
    assert.equal(redirect.headers.location, '/apps/r4tmaker/');

    const shared = await request(port, '/apps/shared/rat-unlocks.js');
    assert.equal(shared.status, 200);

    const traversal = await request(port, '/..%2fpackage.json');
    assert.equal(traversal.status, 403);

    const missing = await request(port, '/no-such-file.txt');
    assert.equal(missing.status, 404);
  } finally {
    child.kill('SIGTERM');
  }
});
