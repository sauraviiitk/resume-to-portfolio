// Resumes put the same projects on the page in many ways. Every combination
// below is drawn as a real PDF and must give the same three projects.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import PDFDocument from 'pdfkit';
import { readPdf } from '../src/services/pdfReader.js';
import { buildPortfolio } from '../src/services/pipeline.js';
import { parseWithRules } from '../src/services/ruleParser.js';
import { config, quiet } from './helpers.js';

const PROJECTS = [
  {
    name: 'ParkEasy',
    tagline: 'Smart Parking Finder',
    tech: ['React.js', 'Node.js', 'Socket.IO', 'Redis', 'MongoDB'],
    links: ['https://github.com/example/parkeasy', 'https://parkeasy.example.com/'],
    bullets: [
      'Built a full-stack parking platform with a React interface and Node.js REST APIs, showing free spaces on a live map for 40 sample car parks in the city centre',
      'Designed a distributed lock with Redis that removed double bookings across 1,000+ load-test requests',
    ],
  },
  {
    name: 'Recipe+',
    tagline: 'AI Pantry Scanner (Android)',
    tech: ['React Native', 'Expo', 'JavaScript', 'Vision API'],
    links: ['https://github.com/example/recipe'],
    bullets: ['Added natural-language search, per-item editing and a weekly meal plan with local storage'],
  },
  {
    name: 'Tidewatch',
    tagline: '',
    tech: ['Python', 'Flask'],
    links: [],
    bullets: ['Charts tide levels for 12 harbours', 'Sends an alert before a high tide'],
  },
];

function drawResume({ boldTitles, bulletOffset, linkGap, fullStops, bullet }) {
  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  const chunks = [];
  const done = new Promise((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));
  doc.on('data', (chunk) => chunks.push(chunk));
  const titleFont = boldTitles ? 'Helvetica-Bold' : 'Helvetica';
  const left = 50;

  doc.font('Helvetica-Bold').fontSize(20).text('Ravi Nair', left, 40);
  doc.font('Helvetica').fontSize(10).text('ravi@example.com', left);
  doc.font('Helvetica-Bold').fontSize(12).text('PROJECTS', left);
  for (const project of PROJECTS) {
    const title = project.tagline ? `${project.name} – ${project.tagline}` : project.name;
    const text = `${title} | ${project.tech.join(', ')}`;
    const y = doc.y + 4;
    doc.font(titleFont).fontSize(10).text(text, left, y, { lineBreak: false });
    let x = linkGap === 'wide' ? 470 : left + doc.widthOfString(text) + 4;
    project.links.forEach((link, index) => {
      const label = index ? '| Live' : 'GitHub';
      doc.text(label, x, y, { link, lineBreak: false });
      x += doc.widthOfString(`${label} `);
    });
    doc.y = y + 14;
    for (const item of project.bullets) {
      const top = doc.y;
      const bulletX = left + bulletOffset;
      doc.font('Helvetica').fontSize(10);
      if (bullet) doc.text(bullet, bulletX, top, { lineBreak: false });
      doc.text(item + (fullStops ? '.' : ''), bulletX + 12, top, { width: 480 - bulletOffset });
    }
  }
  doc.font('Helvetica-Bold').fontSize(12).text('SKILLS', left);
  doc.font('Helvetica').fontSize(10).text('Go, Rust', left);
  doc.end();
  return done;
}

const options = {
  boldTitles: [true, false],
  bulletOffset: [12, 0, -8],
  linkGap: ['wide', 'tight'],
  fullStops: [true, false],
  bullet: ['•', '-', ''],
};
const combinations = Object.entries(options).reduce(
  (list, [key, values]) => list.flatMap((item) => values.map((value) => ({ ...item, [key]: value }))),
  [{}],
);

describe('project layouts', () => {
  for (const layout of combinations) {
    it(JSON.stringify(layout), async () => {
      const { projects, skills } = parseWithRules(await readPdf(await drawResume(layout), config));
      assert.deepEqual(
        projects.map(({ name, tagline, technologies }) => ({ name, tagline, technologies })),
        PROJECTS.map(({ name, tagline, tech }) => ({ name, tagline, technologies: tech })),
      );
      const end = layout.fullStops ? '.' : '';
      assert.deepEqual(
        projects.map((project) => project.bullets),
        PROJECTS.map((project) => project.bullets.map((item) => item + end)),
      );
      assert.deepEqual(
        projects.map((project) => project.links.map((link) => link.url)),
        PROJECTS.map((project) => project.links),
      );
      assert.deepEqual(skills[0].items, ['Go', 'Rust']);
    });
  }

  it('keeps every fact after the grounding check', async () => {
    const layout = { boldTitles: true, bulletOffset: 12, linkGap: 'tight', fullStops: true, bullet: '•' };
    const { meta } = await buildPortfolio(await drawResume(layout), { config, logger: quiet });
    assert.equal(meta.dropped, 0);
  });
});
