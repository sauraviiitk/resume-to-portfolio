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
    assert.deepEqual(result.projects[1].links, [
      { label: 'GitHub', url: 'https://github.com/example-meera/ledgerly' },
    ]);
    assert.deepEqual(result.skills[2].items.at(-1), 'AWS (EC2, S3)');
    assert.equal(result.education[0].score, 'CGPA: 8.7/10');
    assert.equal(result.certifications[0].issuer, 'Amazon Web Services');
    assert.equal(result.achievements.length, 2);
    assert.equal(result.activities.length, 1);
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

  for (const [heading, section] of [
    ['Extracurricular, Achievements', 'achievements'],
    ['ACHIEVEMENTS & EXTRACURRICULARS', 'achievements'],
    ['Extra-Curricular Activities and Achievements', 'achievements'],
    ['Certifications, Achievements', 'achievements'],
    ['Scholastic Achievements', 'achievements'],
    ['Awards and Recognition', 'achievements'],
    ['Extra Curricular Activities', 'activities'],
    ['Co-curricular Activities', 'activities'],
    ['ACTIVITIES', 'activities'],
    ['Leadership and Volunteer Work', 'activities'],
  ]) {
    it(`does not file "${heading}" under skills`, () => {
      const result = parseWithRules(
        pdfOf('Asha Rao', 'Skills', 'Languages: Go, Rust', heading, '• Won a chess prize'),
      );
      assert.deepEqual(result.skills, [{ group: 'Languages', items: ['Go', 'Rust'] }]);
      assert.deepEqual(result[section], [{ text: 'Won a chess prize', links: [] }]);
    });
  }

  it('moves achievements out of the rows of a skills section', () => {
    const result = parseWithRules(
      pdfOf('Asha Rao', 'Skills', 'Languages: Go', 'Achievements: Chess champion', 'Tools: Git'),
    );
    assert.deepEqual(result.skills.map((group) => group.group), ['Languages', 'Tools']);
    assert.deepEqual(result.achievements.map((item) => item.text), ['Chess champion']);
  });

  it('keeps leadership as a skill when it is not a heading', () => {
    const result = parseWithRules(pdfOf('Asha Rao', 'Skills', 'Teamwork', 'Leadership', 'Python'));
    assert.deepEqual(result.skills[0].items, ['Teamwork', 'Leadership', 'Python']);
  });

  it('ends a list at a heading it does not know', () => {
    const pdf = pdfOf('Asha Rao', 'Skills', 'Go, Rust', 'Inventions', 'A clever hinge', 'More text here');
    pdf.lines[1].size = 14;
    pdf.lines[3].size = 14;
    assert.deepEqual(parseWithRules(pdf).skills, [{ group: '', items: ['Go', 'Rust'] }]);
  });

  it('reads bullets on both titles and details', () => {
    const result = parseWithRules(
      pdfOf(
        'Asha Rao',
        'Projects',
        '• Chat App – Messaging | Node.js, Redis',
        '◦ Sends messages to many people at once',
        '• Todo | Vue, Go',
        '◦ Tracks tasks',
      ),
    );
    assert.deepEqual(result.projects.map((item) => [item.name, item.tagline, item.bullets.length]), [
      ['Chat App', 'Messaging', 1],
      ['Todo', '', 1],
    ]);
  });

  it('separates projects that are one line each', () => {
    const result = parseWithRules(
      pdfOf('Asha Rao', 'Projects', 'Chat App – Messaging | Node.js, Redis', 'Todo – Task list | Vue, Go'),
    );
    assert.deepEqual(result.projects.map((item) => [item.name, item.technologies]), [
      ['Chat App', ['Node.js', 'Redis']],
      ['Todo', ['Vue', 'Go']],
    ]);
  });

  it('keeps a wrapped bullet that mentions a capitalised name', () => {
    const start = '• Moved the reporting jobs to background workers that run on';
    const result = parseWithRules(
      pdfOf('Asha Rao', 'Projects', 'Reports', start, 'Kubernetes every night.', '• Added tests'),
    );
    assert.deepEqual(result.projects.map((item) => item.bullets), [
      ['Moved the reporting jobs to background workers that run on Kubernetes every night.', 'Added tests'],
    ]);
  });

  it('separates jobs whose bullets have no full stops', () => {
    const result = parseWithRules(
      pdfOf(
        'Asha Rao',
        'Experience',
        'Backend Intern\tMay 2025 – Jul 2025',
        'Northwind Labs\tPune, India',
        '• Built an API',
        'Web Developer\tJan 2024 – Apr 2025',
        'Contoso',
        '• Built a site',
      ),
    );
    assert.deepEqual(result.experience.map((job) => [job.role, job.company, job.bullets.length]), [
      ['Backend Intern', 'Northwind Labs', 1],
      ['Web Developer', 'Contoso', 1],
    ]);
  });

  it('survives empty and unusual input', () => {
    for (const lines of [[], [''], ['Projects'], ['Projects', '•'], ['Skills', ',,,'], ['Experience', '2024']]) {
      assert.doesNotThrow(() => parseWithRules(pdfOf(...lines)), JSON.stringify(lines));
    }
  });

  it('accepts spaced-out headings', () => {
    const result = parseWithRules(pdfOf('Asha Rao', 'S K I L L S', 'Go, Rust'));
    assert.deepEqual(result.skills, [{ group: '', items: ['Go', 'Rust'] }]);
  });
});
