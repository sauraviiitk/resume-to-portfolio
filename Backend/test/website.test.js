import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { config, quiet } from './helpers.js';

describe('single container', () => {
  const websiteDir = mkdtempSync(join(tmpdir(), 'website-'));
  let server;
  let base;

  before(async () => {
    writeFileSync(join(websiteDir, 'index.html'), '<h1>Foliate</h1>');
    const settings = { ...config, websiteDir, websiteUploadsPerMinute: 2 };
    server = createApp({ config: settings, logger: quiet }).listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => {
    server.close();
    rmSync(websiteDir, { recursive: true });
  });

  it('serves the website with security headers', async () => {
    const response = await fetch(base);
    assert.equal(await response.text(), '<h1>Foliate</h1>');
    assert.match(response.headers.get('content-security-policy'), /default-src 'self'/);
  });

  it('limits uploads, but not the health check', async () => {
    const upload = () => fetch(`${base}/api/portfolios`, { method: 'POST' });
    assert.deepEqual([(await upload()).status, (await upload()).status], [400, 400]);
    const refused = await upload();
    assert.equal(refused.status, 429);
    assert.equal((await refused.json()).error.code, 'TOO_MANY_REQUESTS');
    assert.equal((await fetch(`${base}/api/health`)).status, 200);
  });
});
