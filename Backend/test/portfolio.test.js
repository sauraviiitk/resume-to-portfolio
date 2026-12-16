import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { groundProfile } from '../src/services/grounding.js';
import { buildPortfolio } from '../src/services/pipeline.js';
import { renderPortfolio } from '../src/services/renderer.js';
import { config, pdfOf, profile, quiet, sample } from './helpers.js';

describe('grounding check', () => {
  const pdf = pdfOf('Asha Rao', 'Skills', 'Go, C++, PostgreSQL', 'github.com/asha');

  it('drops facts that are not in the PDF', () => {
    const { profile: result, dropped } = groundProfile(
      profile({
        name: 'Asha Rao',
        headline: 'Senior Google Engineer',
        skills: [{ group: '', items: ['Go', 'C++', 'C', 'Kubernetes'] }],
        experience: [{ role: 'CTO', company: 'Invented Inc' }],
      }),
      pdf,
    );
    assert.equal(result.name, 'Asha Rao');
    assert.equal(result.headline, '');
    assert.deepEqual(result.skills[0].items, ['Go', 'C++']);
    assert.deepEqual(result.experience, []);
    assert.equal(dropped, 5);
  });

  it('keeps only known web links', () => {
    const links = [
      { label: 'Anything', url: 'https://www.github.com/asha/' },
      { label: 'Bad', url: 'javascript:alert(1)' },
      { label: 'Other', url: 'https://evil.example.com' },
    ];
    const { profile: result } = groundProfile(profile({ contact: { links } }), pdf);
    assert.deepEqual(result.contact.links, [
      { label: 'GitHub', url: 'https://www.github.com/asha/' },
    ]);
  });

  it('accepts text that was wrapped or spaced differently', () => {
    const wrapped = pdfOf('Asha Rao', 'Built a fast', 'search–engine');
    const { profile: result } = groundProfile(
      profile({ about: 'Built a fast search-engine' }),
      wrapped,
    );
    assert.equal(result.about, 'Built a fast search-engine');
  });
});

describe('rendered portfolio', () => {
  it('shows only sections that have content', () => {
    const html = renderPortfolio(
      profile({ name: 'Asha Rao', skills: [{ group: '', items: ['Go'] }] }),
    );
    assert.deepEqual(
      [...html.matchAll(/<section id="(\w+)"/g)].map((match) => match[1]),
      ['skills'],
    );
    assert.doesNotMatch(html, /class="headline"|class="place"|class="actions"|undefined|null/);
  });

  it('loads nothing from other sites', () => {
    const html = renderPortfolio(profile({ name: 'Asha Rao' }));
    assert.match(html, /url\(data:font\/woff2;base64,\w{100}/);
    assert.doesNotMatch(html, /https?:/);
  });

  it('escapes HTML from the resume', () => {
    const html = renderPortfolio(
      profile({
        name: '<script>alert(1)</script>',
        projects: [{ name: '<img src=x>', bullets: ['<b>bold</b>'] }],
      }),
    );
    assert.doesNotMatch(html, /<script|<img|<b>bold/);
  });
});

describe('pipeline', () => {
  const run = (name, llmParser) => buildPortfolio(sample(name), { config, llmParser, logger: quiet });

  it('keeps everything the rule-based parser finds', async () => {
    for (const name of ['full', 'sparse', 'two-column', 'open-source']) {
      const { meta } = await run(name);
      assert.deepEqual(meta, { parser: 'rules', dropped: 0 }, name);
    }
  });

  it('keeps open source work and unknown sections out of the projects', async () => {
    const { profile: result } = await run('open-source');
    assert.deepEqual(result.projects.map((item) => [item.name, item.bullets.length]), [
      ['ParkEasy', 1],
      ['Pantry+', 1],
      ['Tidewatch', 1],
    ]);
    assert.deepEqual(result.achievements.map((item) => item.links[0].label), ['PR #1204', 'PR #87']);
    assert.equal(result.other[0].title, 'Community Impact');
  });

  it('uses the LLM answer when it matches the PDF', async () => {
    const { profile: result, meta } = await run('full', async () =>
      profile({
        name: 'Meera Iyer',
        contact: { email: 'meera.iyer@example.com' },
        projects: [{ name: 'Transit Pulse' }],
        skills: [{ group: 'Tools', items: ['Docker'] }],
      }),
    );
    assert.equal(meta.parser, 'llm');
    assert.deepEqual(result.skills, [{ group: 'Tools', items: ['Docker'] }]);
  });

  it('falls back when the LLM fails', async () => {
    const { profile: result, meta } = await run('full', async () => {
      throw new Error('quota');
    });
    assert.equal(meta.parser, 'rules');
    assert.equal(result.name, 'Meera Iyer');
  });

  it('falls back when the LLM invents too much', async () => {
    const { meta } = await run('full', async () =>
      profile({ name: 'Meera Iyer', skills: [{ items: ['Docker', 'COBOL', 'Fortran', 'Ada'] }] }),
    );
    assert.equal(meta.parser, 'rules');
  });

  it('rejects a document that is not a resume', async () => {
    await assert.rejects(run('invalid-not-a-resume'), { code: 'NOT_A_RESUME' });
  });
});
