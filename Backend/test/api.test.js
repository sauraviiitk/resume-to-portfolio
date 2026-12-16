import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { config, quiet, sample } from './helpers.js';

describe('API', () => {
  let server;
  let base;

  before(async () => {
    server = createApp({ config, logger: quiet }).listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}/api`;
  });
  after(() => server.close());

  async function upload(bytes, field = 'file') {
    const form = new FormData();
    if (bytes) form.append(field, new Blob([bytes]), 'resume.pdf');
    const response = await fetch(`${base}/portfolios`, { method: 'POST', body: form });
    return { status: response.status, body: await response.json() };
  }

  it('reports health', async () => {
    const response = await fetch(`${base}/health`);
    assert.deepEqual(await response.json(), { status: 'ok', parser: 'rules' });
  });

  it('turns a PDF into a portfolio', async () => {
    const { status, body } = await upload(sample('full'));
    assert.equal(status, 200);
    assert.equal(body.profile.name, 'Meera Iyer');
    assert.match(body.html, /^\s*<!DOCTYPE html>[\s\S]*Transit Pulse/);
  });

  it('gives each bad upload its own error', async () => {
    const cases = [
      [null, 'file', 400, 'NO_FILE'],
      [sample('full'), 'wrong-field', 400, 'NO_FILE'],
      [Buffer.from('plain text'), 'file', 415, 'NOT_A_PDF'],
      [Buffer.alloc(config.maxFileBytes + 1), 'file', 413, 'FILE_TOO_LARGE'],
      [sample('invalid-encrypted'), 'file', 422, 'PDF_ENCRYPTED'],
      [sample('invalid-scanned'), 'file', 422, 'NO_TEXT_FOUND'],
    ];
    for (const [bytes, field, status, code] of cases) {
      const result = await upload(bytes, field);
      assert.deepEqual([result.status, result.body.error.code], [status, code]);
      assert.ok(result.body.error.message);
    }
  });

  it('answers unknown addresses with JSON', async () => {
    const response = await fetch(`${base}/nope`);
    assert.equal(response.status, 404);
    assert.equal((await response.json()).error.code, 'NOT_FOUND');
  });
});
