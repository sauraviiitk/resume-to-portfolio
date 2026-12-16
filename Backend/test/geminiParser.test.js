import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { createGeminiParser } from '../src/services/geminiParser.js';
import { config, pdfOf } from './helpers.js';

const pdf = pdfOf('Asha Rao', 'Skills', 'Go');
const parser = (timeout = 5000) =>
  createGeminiParser({ ...config, geminiApiKey: 'test', geminiModels: ['first', 'second'], geminiTimeoutMs: timeout });

describe('Gemini parser', () => {
  afterEach(() => mock.restoreAll());

  it('removes facts that the model placed twice', async () => {
    const technologies = ['React', 'Node.js'];
    const projects = ['React, Node.js', 'Tech Stack: React, Node.js', 'Maps in React'].map((tagline) => ({
      name: 'A',
      tagline,
      technologies,
    }));
    const camp = { text: 'Ran a camp', links: [] };
    const talk = { text: 'Gave a talk', links: [] };
    const answer = { projects, activities: [camp], other: [{ title: 'COMMUNITY IMPACT', items: [camp, talk] }] };
    const output = [{ type: 'model_output', content: [{ type: 'text', text: JSON.stringify(answer) }] }];
    mock.method(globalThis, 'fetch', async () =>
      Response.json({ id: '1', status: 'completed', steps: output, outputs: output[0].content }),
    );
    const result = await parser()(pdf);
    assert.deepEqual(result.projects.map((project) => project.tagline), ['', '', 'Maps in React']);
    assert.deepEqual(result.other, [{ title: 'Community Impact', items: [talk] }]);
  });

  for (const status of [404, 429, 503]) {
    it(`asks the next model after a ${status}`, async () => {
      const models = [];
      mock.method(globalThis, 'fetch', async (input, init) => {
        const { model } = JSON.parse(init?.body ?? (await input.clone().text()));
        models.push(model);
        return Response.json({ error: { code: status, message: 'no' } }, { status });
      });
      await assert.rejects(parser()(pdf), { status });
      assert.deepEqual(models, ['first', 'second']);
    });
  }

  it('does not ask again when the key is wrong', async () => {
    const fetch = mock.method(globalThis, 'fetch', async () =>
      Response.json({ error: { code: 401, message: 'key' } }, { status: 401 }),
    );
    await assert.rejects(parser()(pdf), { status: 401 });
    assert.equal(fetch.mock.callCount(), 1);
  });

  it('gives up when Gemini does not answer in time', async () => {
    mock.method(globalThis, 'fetch', async (input, init) => {
      const signal = init?.signal ?? input.signal;
      return new Promise((_, reject) => {
        const timer = setTimeout(() => reject(new Error('never stopped')), 3000);
        signal?.addEventListener('abort', () => {
          clearTimeout(timer);
          reject(signal.reason);
        });
      });
    });
    const start = Date.now();
    await assert.rejects(parser(100)(pdf), { name: 'APIConnectionTimeoutError' });
    assert.ok(Date.now() - start < 2000);
  });
});
