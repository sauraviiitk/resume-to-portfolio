import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readPdf } from '../src/services/pdfReader.js';
import { parseWithRules } from '../src/services/ruleParser.js';
import { config, pdfOf, sample } from './helpers.js';

const parseSample = async (name) => parseWithRules(await readPdf(sample(name), config));

describe('reading PDFs', () => {
  for (const [name, code] of [
    ['invalid-scanned', 'NO_TEXT_FOUND'],
    ['invalid-encrypted', 'PDF_ENCRYPTED'],
  ]) {
    it(`rejects ${name} with ${code}`, async () => {
      await assert.rejects(readPdf(sample(name), config), { code });
    });
  }

  it('rejects a text file renamed to .pdf', async () => {
    await assert.rejects(readPdf(Buffer.from('hello'), config), { code: 'NOT_A_PDF' });
  });

  it('rejects a damaged PDF', async () => {
    await assert.rejects(readPdf(Buffer.from('%PDF-1.7 broken'), config), {
      code: 'UNREADABLE_PDF',
    });
  });

  it('rejects a PDF with too many pages', async () => {
    await assert.rejects(readPdf(sample('full'), { maxPages: 0 }), { code: 'TOO_MANY_PAGES' });
  });

  it('recovers links hidden behind words', async () => {
    const pdf = await readPdf(sample('full'), config);
    assert.ok(!pdf.text.includes('github.com'));
    assert.ok(pdf.links.includes('https://github.com/example-meera'));
  });
});

describe('rule-based parser', () => {
  it('fills every section of a full resume', async () => {
    const result = await parseSample('full');
    assert.equal(result.name, 'Meera Iyer');
    assert.equal(result.headline, 'Full Stack Developer');
    assert.match(result.about, /^Final-year/);
    assert.equal(result.contact.location, 'Jaipur, India');
    assert.deepEqual(result.contact.links.map((link) => link.label), ['GitHub', 'LinkedIn']);
    assert.deepEqual(result.experience.map((job) => [job.role, job.company, job.bullets.length]), [
      ['Software Engineering Intern', 'Northwind Labs', 2],
      ['Web Developer', 'Campus Coding Club', 1],
    ]);
    assert.deepEqual(result.projects.map((item) => item.technologies), [
      ['React', 'Node.js', 'Redis'],
      ['Python', 'PostgreSQL'],
    ]);
    assert.deepEqual(result.skills[2].items.at(-1), 'AWS (EC2, S3)');
    assert.equal(result.education[0].score, 'CGPA: 8.7/10');
    assert.equal(result.certifications[0].issuer, 'Amazon Web Services');
    assert.equal(result.achievements.length, 2);
  });

  it('leaves missing sections empty', async () => {
    const result = await parseSample('sparse');
    assert.equal(result.headline, '');
    assert.equal(result.about, '');
    assert.deepEqual(result.experience, []);
    assert.deepEqual(result.projects, []);
  });

  it('reads a sidebar layout column by column', async () => {
    const result = await parseSample('two-column');
    assert.equal(result.name, 'Arjun Mehta');
    assert.equal(result.headline, 'Data Analyst');
    assert.deepEqual(result.skills.map((group) => group.items), [
      ['SQL', 'Python', 'Power BI', 'Excel', 'Tableau'],
      ['English', 'Hindi', 'Marathi'],
    ]);
    assert.deepEqual(result.experience.map((job) => job.company), ['Contoso Retail', 'Fabrikam']);
    assert.match(result.experience[0].bullets[0], /four hours a week\.$/);
  });

  it('handles projects written as bullets', () => {
    const result = parseWithRules(
      pdfOf('Asha Rao', 'PROJECTS', '• Chat App: Real-time messaging', '• Todo – Tracks tasks'),
    );
    assert.deepEqual(result.projects.map((item) => [item.name, item.bullets[0]]), [
      ['Chat App', 'Real-time messaging'],
      ['Todo', 'Tracks tasks'],
    ]);
  });

  it('separates projects that have no dates', () => {
    const result = parseWithRules(
      pdfOf('Asha Rao', 'Projects', 'Chat App', '• Sends messages', 'Todo', '• Tracks tasks'),
    );
    assert.deepEqual(result.projects.map((item) => item.name), ['Chat App', 'Todo']);
  });

  it('accepts spaced-out headings', () => {
    const result = parseWithRules(pdfOf('Asha Rao', 'S K I L L S', 'Go, Rust'));
    assert.deepEqual(result.skills, [{ group: '', items: ['Go', 'Rust'] }]);
  });
});
