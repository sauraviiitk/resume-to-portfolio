// Sections that follow the projects must not become part of the last project.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import PDFDocument from 'pdfkit';
import { buildPortfolio } from '../src/services/pipeline.js';
import { config, quiet } from './helpers.js';

const BOLD = 'Helvetica-Bold';
const PULLS = ['https://github.com/example/alpha/pull/5081', 'https://github.com/example/beta/pull/4387'];

/** `section` is drawn after two projects. Each of its items is [text, link]. */
async function build(section, { headingSize = 12, capitals = true, titleSize = 10, projectNames = ['ParkEasy', 'Tidewatch'] } = {}) {
  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  const chunks = [];
  const done = new Promise((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));
  doc.on('data', (chunk) => chunks.push(chunk));
  const heading = (text) => doc.font(BOLD).fontSize(headingSize).text(capitals ? text.toUpperCase() : text);
  const body = (text, options) => doc.font('Helvetica').fontSize(10).text(text, options);

  doc.font(BOLD).fontSize(20).text('Ravi Nair');
  body('ravi@example.com');
  heading('Education');
  body('B.Tech Computer Science, Example University, 2022 - 2026');
  heading('Skills');
  body('Go, Rust');
  heading('Projects');
  for (const name of projectNames) {
    doc.font(BOLD).fontSize(titleSize).text(name);
    body('• Matched drivers with a spatial index and a lock, with zero double bookings under load.');
  }
  heading(section.title);
  for (const [text, link] of section.items) body(`• ${text}`, { link });
  body('Page 1 of 1');
  doc.end();
  const { profile, html, meta } = await buildPortfolio(await done, { config, logger: quiet });
  assert.equal(meta.dropped, 0);
  return { profile, html };
}

const projectsAre = (profile, names) => {
  assert.deepEqual(profile.projects.map((project) => project.name), names);
  for (const project of profile.projects) {
    assert.equal(project.bullets.length, 1);
    assert.match(project.bullets[0], /under load\.$/);
    assert.deepEqual(project.links, []);
  }
};

describe('sections after the projects', () => {
  const items = [
    ['Alpha (PR #5081, merged): TypeScript migration.', PULLS[0]],
    ['Beta (PR #4387, merged): 18 API tests.', PULLS[1]],
  ];

  for (const title of [
    'Open Source Contributions', 'Open-Source', 'Open Source (GitHub)', 'Open Source & Achievements',
    'Contributions', 'Research and Publications', 'Competitive Programming',
  ]) {
    for (const style of [{}, { capitals: false }, { headingSize: 10 }, { capitals: false, headingSize: 10 }]) {
      it(`files "${title}" under achievements ${JSON.stringify(style)}`, async () => {
        const { profile } = await build({ title, items }, style);
        projectsAre(profile, ['ParkEasy', 'Tidewatch']);
        assert.deepEqual(profile.achievements, [
          { text: items[0][0], links: [{ label: 'PR #5081', url: PULLS[0] }] },
          { text: items[1][0], links: [{ label: 'PR #4387', url: PULLS[1] }] },
        ]);
      });
    }
  }

  it('shows the links of a contribution on the page', async () => {
    const { html } = await build({ title: 'Open Source', items });
    const section = html.match(/<section id="achievements"[\s\S]*?<\/section>/)[0];
    assert.match(section, /pull\/5081"[\s\S]*PR #5081[\s\S]*pull\/4387"[\s\S]*PR #4387/);
  });

  it('keeps open source projects as projects', async () => {
    const { profile } = await build({ title: 'Open Source Projects', items: [['Extra: a tool']] });
    assert.equal(profile.projects.length >= 2, true);
    assert.deepEqual(profile.achievements, []);
  });

  for (const style of [{}, { capitals: false }, { headingSize: 10 }]) {
    it(`gives an unknown section its own place ${JSON.stringify(style)}`, async () => {
      const { profile, html } = await build({ title: 'Community Impact', items: [['Taught 40 students']] }, style);
      projectsAre(profile, ['ParkEasy', 'Tidewatch']);
      assert.deepEqual(profile.other, [
        { title: 'Community Impact', items: [{ text: 'Taught 40 students', links: [] }] },
      ]);
      assert.match(html, /<h2>Community Impact<\/h2>/);
      assert.doesNotMatch(html, /<a href="#other/);
    });
  }

  it('does not mistake project titles for headings', async () => {
    const section = { title: 'Achievements', items: [['Won a prize']] };
    const same = { capitals: false, titleSize: 12, projectNames: ['Park Easy', 'Tide Watch', 'Meal Plan'] };
    const { profile } = await build(section, same);
    projectsAre(profile, same.projectNames);
    const capitals = { headingSize: 10, projectNames: ['ParkEasy', 'NASA'] };
    projectsAre((await build(section, capitals)).profile, capitals.projectNames);
  });

  it('leaves out page numbers', async () => {
    const { html } = await build({ title: 'Achievements', items: [['Won a prize']] });
    assert.doesNotMatch(html, /Page 1 of 1/);
  });
});
